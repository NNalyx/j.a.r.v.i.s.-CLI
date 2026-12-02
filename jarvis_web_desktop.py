import json
import asyncio
import base64
import atexit
import ctypes
import mimetypes
import os
import queue
import re
import secrets
import shlex
import shutil
import socket
import subprocess
import sys
import threading
import time
import tempfile
import uuid
import webbrowser
from copy import deepcopy
from contextlib import contextmanager
from functools import lru_cache
from pathlib import Path
from typing import Any, Callable, Dict, List, Literal, Optional, Tuple

import requests
import uvicorn
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import FileResponse, StreamingResponse, HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field
from PIL import Image, ImageDraw

try:
    from zeroconf import ServiceBrowser, ServiceInfo, ServiceListener, Zeroconf
    ZEROCONF_AVAILABLE = True
except ImportError:
    ServiceBrowser = ServiceInfo = Zeroconf = None
    ZEROCONF_AVAILABLE = False

    class ServiceListener:
        pass

try:
    import spacy
except ImportError:
    spacy = None

try:
    import pytextrank  # noqa: F401
except ImportError:
    pytextrank = None

import config_manager
import llama_runtime
from jarvis_core import state
from jarvis_core.chat_attachments import CHUNK_SIZE, normalize_items, retain_files, retained_file, split_markup
from jarvis_core.types import ToolResult
from jarvis_tools.definitions import CLIENT_LOCAL_TOOL_NAMES, TOOLS_MAP
from jarvis_tools.background import list_background_tasks, stop_background_task
from jarvis_tools.change_tracking import apply_file_change, begin_change_session, finish_change_session, get_change_review
from jarvis_fast_mode import FastCommandRouter
from jarvis_phone import PhoneRelay

from jarvis_cli_gui import (
    AnimationManager,
    DEFAULT_TRANSCRIPTION_BACKEND_KEY,
    MULTIMODAL_TOOL_NAMES,
    QwenAgentApp,
    TTS,
    TOOLS_DEFINITION,
    UI,
    VOICE_AVAILABLE,
    reload_llama_server_presets,
)

try:
    from jarvis_voice import (
        LARGE_VOSK_TRANSCRIPTION_BACKEND_KEY,
        VOSK_MODEL_NAME,
        WAKE_WORD,
        download_vosk_model,
        get_transcription_backend_catalog,
        record_voice_message,
    )
except ImportError:
    LARGE_VOSK_TRANSCRIPTION_BACKEND_KEY = "vosk_large"
    WAKE_WORD = "пятница"
    VOSK_MODEL_NAME = "vosk-model-small-ru-0.22"

    def get_transcription_backend_catalog(selected_key=None):
        return []

    def record_voice_message(*args, **kwargs):
        return {"ok": False, "error": "Voice module is not available"}

    def download_vosk_model(target_dir=None):
        return False

try:
    import webview
except ImportError:
    webview = None

try:
    from jarvis_tools.telegram_account import get_manager as get_telegram_account_manager
except ImportError:
    def get_telegram_account_manager():
        return None


def ensure_utf8_console():
    for stream_name in ("stdout", "stderr"):
        stream = getattr(sys, stream_name, None)
        if stream and hasattr(stream, "reconfigure"):
            try:
                stream.reconfigure(encoding="utf-8", errors="replace")
            except Exception:
                pass


ensure_utf8_console()

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = BASE_DIR  # Все файлы теперь в одной папке
CHAT_STORAGE_DIR = os.path.join(BASE_DIR, "jarvis_chats")
HOST = "0.0.0.0"
LOCAL_HOST = "127.0.0.1"
PORT = 8765
WINDOW_ICON_PATH = os.path.join(BASE_DIR, "jarvis_window_icon.ico")
WINDOW_TITLE = "Jarvis Desktop"
TITLE_MODE_AUTO = "auto"
TITLE_MODE_MANUAL = "manual"
TITLE_MODEL_CANDIDATES = (
    "ru_core_news_md",
    "ru_core_news_sm",
    "xx_ent_wiki_sm",
)
TITLE_MAX_LENGTH = 64
TITLE_MAX_WORDS = 8
TITLE_GENERIC_WORDS = {
    "привет", "здравствуй", "здравствуйте", "хай", "hello", "hi", "ок", "okay",
    "ладно", "понял", "поняла", "спасибо", "thanks", "thank you", "да", "нет",
    "смотри", "слушай", "так", "вот", "ну",
}
TITLE_WEAK_PHRASES = {
    "новый чат", "пока без сообщений", "сообщение", "переписка", "пользователь",
    "ассистент", "chat", "title", "как дела", "как ты", "что делаешь",
}
TITLE_RECOMMENDATION_OBJECTS = {
    "фильмы": "фильмов",
    "фильм": "фильмов",
    "кино": "фильмов",
    "сериалы": "сериалов",
    "сериал": "сериалов",
    "книги": "книг",
    "книга": "книг",
    "музыку": "музыки",
    "музыка": "музыки",
}
TITLE_ACTION_PATTERNS = (
    (re.compile(r"\b(исправ\w*|почин\w*|чин\w*)\b", re.IGNORECASE), "Исправить"),
    (re.compile(r"\b(улучш\w*|доработ\w*|оптимиз\w*)\b", re.IGNORECASE), "Улучшить"),
    (re.compile(r"\b(добав\w*|внедр\w*)\b", re.IGNORECASE), "Добавить"),
    (re.compile(r"\b(сдел\w*|созда\w*|собер\w*|напиш\w*)\b", re.IGNORECASE), "Сделать"),
    (re.compile(r"\b(откр\w*|запуст\w*)\b", re.IGNORECASE), "Открыть"),
    (re.compile(r"\b(нажм\w*|клик\w*)\b", re.IGNORECASE), "Нажать"),
    (re.compile(r"\b(подключ\w*)\b", re.IGNORECASE), "Подключить"),
    (re.compile(r"\b(удал\w*|очист\w*)\b", re.IGNORECASE), "Удалить"),
    (re.compile(r"\b(настро\w*)\b", re.IGNORECASE), "Настроить"),
    (re.compile(r"\b(проверь\w*|провер\w*|посмотр\w*)\b", re.IGNORECASE), "Проверить"),
    (re.compile(r"\b(найд\w*|поищ\w*)\b", re.IGNORECASE), "Найти"),
    (re.compile(r"\b(обнов\w*)\b", re.IGNORECASE), "Обновить"),
    (re.compile(r"\b(переимен\w*)\b", re.IGNORECASE), "Переименовать"),
)

title_nlp = None
title_nlp_initialized = False

desktop_app = QwenAgentApp(
    interactive_prompts=False,
    init_voice=False,
    init_telegram=False
)
desktop_app.tts_disable_locked = False
chat_lock = threading.RLock()
tts_lock = threading.Lock()
voice_lock = threading.Lock()
voice_message_session_lock = threading.Lock()
voice_message_session: Optional[Dict[str, Any]] = None
active_stream_lock = threading.Lock()
active_stream_bridge = None
active_chat_id: Optional[str] = None
phone_chat_updates: Dict[str, str] = {}
phone_streams = {}
_PHONE_STREAM_EVENTS = frozenset("""generation_start generation_usage thinking_delta thinking_block
    content_delta prompt_progress decode_progress plan_update image_progress tool_call_start tool_call_delta
    tool_call_finish tool_call_cancel tool_call tool_result status context_compaction_start
    context_compaction_phase context_compaction_done context_compaction_error error final user_prompt
    user_prompt_close done change_scope""".split())

AUTO_COMPACTION_THRESHOLD = 0.85
AUTO_COMPACTION_KEEP_MESSAGES = 4
AUTO_COMPACTION_MAX_ATTEMPTS_PER_TURN = 3

# User-prompt state for synchronous ask_user tool
pending_user_prompts: Dict[str, threading.Event] = {}
pending_user_prompt_cancels: Dict[str, threading.Event] = {}
pending_user_answers: Dict[str, str] = {}
_user_prompt_lock = threading.Lock()

# Minimum time the user is given to answer an ask_user prompt (seconds).
# Prevents the model from passing an unreasonably short timeout.
MIN_ASK_USER_TIMEOUT = 30.0

IS_MACOS = sys.platform == "darwin"


def _check_macos_accessibility() -> bool:
    """Проверить, выдано ли приложению право Accessibility (управление UI)."""
    try:
        framework = "/System/Library/Frameworks/ApplicationServices.framework/ApplicationServices"
        ax = ctypes.CDLL(framework)
        ax.AXIsProcessTrusted.restype = ctypes.c_bool
        return bool(ax.AXIsProcessTrusted(None))
    except Exception:
        return False


def _request_macos_accessibility() -> bool:
    """Безопасно открыть системный раздел Accessibility."""
    if not IS_MACOS:
        return False
    try:
        subprocess.Popen([
            "open",
            "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility",
        ])
        return True
    except Exception:
        return False


def _check_macos_screen_recording() -> bool:
    """Проверить, есть ли право на запись экрана (скриншоты)."""
    try:
        framework = "/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics"
        cg = ctypes.CDLL(framework)
        cg.CGPreflightScreenCaptureAccess.restype = ctypes.c_bool
        return bool(cg.CGPreflightScreenCaptureAccess())
    except Exception:
        return False


def _request_macos_screen_recording() -> bool:
    """Запросить у macOS разрешение на запись экрана."""
    if not IS_MACOS:
        return False
    try:
        framework = "/System/Library/Frameworks/CoreGraphics.framework/CoreGraphics"
        cg = ctypes.CDLL(framework)
        cg.CGRequestScreenCaptureAccess.restype = ctypes.c_bool
        return bool(cg.CGRequestScreenCaptureAccess())
    except Exception:
        return False


def _request_missing_macos_permissions() -> None:
    """Запросить системные разрешения при первом запуске приложения."""
    if not IS_MACOS:
        return
    if not _check_macos_accessibility():
        _request_macos_accessibility()
    if not _check_macos_screen_recording():
        _request_macos_screen_recording()


def _check_pyautogui() -> bool:
    try:
        import pyautogui  # noqa: F401
        return True
    except Exception:
        return False


def _run_system_checks() -> List[Dict[str, Any]]:
    """Автопроверка системных разрешений и зависимостей."""
    issues: List[Dict[str, Any]] = []

    # Состояние LLM-сервера проверяется загрузочным экраном пресета.
    # Не дублируем эту проверку в системном баннере: при старте сервер ещё
    # может подниматься, и временный offline не является ошибкой настройки.

    # 1. HF-токен (ускоряет скачивание, но не критичен)
    if not os.environ.get("HF_TOKEN") and not os.environ.get("HUGGINGFACE_TOKEN"):
        issues.append({
            "id": "hf_token_missing",
            "title": "HF Token не задан",
            "message": "Без токена HuggingFace загрузка моделей идёт медленнее и может прерваться.",
            "severity": "warning",
            "fix_action": "env_hint",
            "solution": [
                "Получите токен на huggingface.co/settings/tokens (READ достаточно).",
                "Добавьте его в переменные окружения: export HF_TOKEN=hf_ВАШ_ТОКЕН",
                "Или вставьте токен в поле HF Token при скачивании модели в настройках пресета.",
            ],
        })

    # 3. macOS-специфичные разрешения
    if IS_MACOS:
        if not _check_macos_accessibility():
            issues.append({
                "id": "macos_accessibility",
                "title": "Нет доступа Accessibility",
                "message": "Для управления окнами и UI-автоматизации нужно разрешение Accessibility.",
                "severity": "warning",
                "fix_action": "open_url",
                "fix_url": "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility",
                "solution": [
                    "Откройте Системные настройки → Конфиденциальность и безопасность → Универсальный доступ.",
                    "Нажмите замок внизу и введите пароль администратора.",
                    "Найдите в списке терминал, Python или приложение Jarvis и включите переключатель.",
                    "Если приложения нет — добавьте его через кнопку «+» и перезапустите.",
                ],
            })

        if not _check_macos_screen_recording():
            issues.append({
                "id": "macos_screen_recording",
                "title": "Нет доступа к записи экрана",
                "message": "Для скриншотов и анализа интерфейса нужно разрешение Screen Recording.",
                "severity": "warning",
                "fix_action": "open_url",
                "fix_url": "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture",
                "solution": [
                    "Откройте Системные настройки → Конфиденциальность и безопасность → Запись экрана.",
                    "Нажмите замок и введите пароль администратора.",
                    "Включите переключатель для терминала, Python или приложения Jarvis.",
                    "Перезапустите приложение — без перезапуска разрешение не применится.",
                ],
            })

    # 4. pyautogui (нужен для click_text и некоторых UI-инструментов)
    if not _check_pyautogui():
        issues.append({
            "id": "pyautogui_missing",
            "title": "pyautogui не установлен",
            "message": "Некоторые инструменты управления мышью недоступны.",
            "severity": "warning",
            "fix_action": "env_hint",
            "solution": [
                "Активируйте виртуальное окружение проекта:",
                "source /Users/roma/PycharmProjects/j.a.r.v.i.s.-CLI/venv/bin/activate",
                "Установите зависимость: pip install pyautogui",
                "Перезапустите Jarvis.",
            ],
        })

    return issues


def register_user_prompt(question: str, timeout: float = 120.0) -> Optional[str]:
    """Show a modal prompt in the UI and block until the user answers.

    Must be called from within an active chat stream (when active_stream_bridge
    is set). If the stream is cancelled or the user presses Stop, the wait is
    interrupted and a timeout/cancellation error is returned to the agent.
    """
    prompt_id = str(uuid.uuid4())
    event = threading.Event()
    cancel_event = threading.Event()
    with _user_prompt_lock:
        pending_user_prompts[prompt_id] = event
        pending_user_prompt_cancels[prompt_id] = cancel_event
        pending_user_answers.pop(prompt_id, None)

    bridge = active_stream_bridge
    if bridge is None:
        with _user_prompt_lock:
            pending_user_prompts.pop(prompt_id, None)
            pending_user_prompt_cancels.pop(prompt_id, None)
        raise RuntimeError("Нет активного чата для показа вопроса")

    bridge.push("user_prompt", prompt_id=prompt_id, question=question)

    try:
        # Enforce a sane minimum timeout so the user actually has time to answer.
        effective_timeout = max(MIN_ASK_USER_TIMEOUT, float(timeout))
        deadline = time.time() + effective_timeout
        last_keepalive = time.time()
        while time.time() < deadline:
            if event.wait(timeout=0.2):
                break
            # Keep the SSE connection alive while the modal is open, otherwise
            # browsers/proxies may drop an idle stream before the user answers.
            if time.time() - last_keepalive >= 15.0:
                bridge.push(
                    "user_prompt_keepalive",
                    prompt_id=prompt_id,
                    remaining_seconds=int(deadline - time.time()),
                )
                last_keepalive = time.time()
            # Abort if the stream was stopped/cancelled from the UI or if the
            # active stream ended for any reason.
            if (
                cancel_event.is_set()
                or active_stream_bridge is not bridge
                or desktop_app.agent.stop_requested()
            ):
                raise RuntimeError("Генерация отменена — запрос к пользователю прерван")
        else:
            raise TimeoutError("Время ожидания ответа пользователя истекло")

        # If cancellation raced with the answer, discard the answer and report
        # cancellation so the agent doesn't continue with a stale response.
        if cancel_event.is_set() or desktop_app.agent.stop_requested():
            raise RuntimeError("Генерация отменена — запрос к пользователю прерван")

        with _user_prompt_lock:
            answer = pending_user_answers.pop(prompt_id, None)
        bridge.push("user_prompt_close", prompt_id=prompt_id)
        return answer
    except Exception:
        # Tell the UI to close the modal when the prompt expired or was cancelled.
        try:
            if bridge is not None:
                bridge.push("user_prompt_close", prompt_id=prompt_id)
        except Exception:
            pass
        raise
    finally:
        with _user_prompt_lock:
            pending_user_prompts.pop(prompt_id, None)
            pending_user_prompt_cancels.pop(prompt_id, None)
            pending_user_answers.pop(prompt_id, None)


def cancel_all_user_prompts() -> None:
    """Signal cancellation for every pending ask_user prompt."""
    with _user_prompt_lock:
        for cancel_event in list(pending_user_prompt_cancels.values()):
            cancel_event.set()


# Register the handler so ask_user tool can use the web UI.
state.user_prompt_handler = register_user_prompt

def _get_vosk_small_model_path() -> str:
    return os.path.join(os.path.expanduser("~"), ".vosk-models", VOSK_MODEL_NAME)


def _is_vosk_model_missing() -> bool:
    if not VOICE_AVAILABLE or not VOSK_MODEL_NAME:
        return False
    return not os.path.exists(_get_vosk_small_model_path())


voice_state: Dict[str, Any] = {
    "available": bool(VOICE_AVAILABLE),
    "enabled": False,
    "listening": False,
    "phase": "idle",
    "status": "Голосовая активация выключена",
    "audio_level": 0.0,
    "wake_word": WAKE_WORD,
    "overlay_visible": False,
    "live_text": "",
    "final_text": "",
    "final_command_id": 0,
    "backend_key": DEFAULT_TRANSCRIPTION_BACKEND_KEY,
    "backend_label": "GigaAM Multilingual",
    "message_recording": False,
    "message_transcribing": False,
    "message_phase": "idle",
    "message_audio_level": 0.0,
    "message_text": "",
    "message_error": "",
    "model_missing": _is_vosk_model_missing(),
    "model_downloading": False,
}
fast_router = FastCommandRouter()
fast_mode_lock = threading.RLock()
fast_mode_state: Dict[str, Any] = {
    "mode": "usual",
    "active": False,
    "phase": "idle",
    "status": "Обычный режим",
    "last_command": "",
    "last_answer": "",
    "audio_level": 0.0,
    "laya_available": fast_router.available,
}
model_start_lock = threading.RLock()
model_start_state: Dict[str, Any] = {
    "ok": True,
    "active": False,
    "model_key": None,
    "phase": "idle",
    "step": -1,
    "message": "Ожидание запуска модели",
    "error": "",
    "error_detail": "",
}
main_window = None
_shutdown_lock = threading.Lock()
_shutdown_complete = threading.Event()
_shutdown_started = False


class DesktopWindowAPI:
    """Window-control bridge retained for the desktop webview integration."""

    @staticmethod
    def _window():
        return webview.windows[0] if webview is not None and webview.windows else None

    def close_window(self):
        window = self._window()
        if window is not None:
            window.destroy()

    def minimize_window(self):
        window = self._window()
        if window is not None:
            window.minimize()

    def toggle_fullscreen(self):
        window = self._window()
        if window is not None:
            window.toggle_fullscreen()

app = FastAPI(title="Jarvis Desktop")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
app.mount("/images", StaticFiles(directory=os.path.join(BASE_DIR, "jarvis_agent_images")), name="images")

# Случайный токен для защиты локального API от других процессов/вкладок
API_TOKEN = secrets.token_urlsafe(32)
remote_pair_lock = threading.RLock()
remote_pair_code = ""
remote_pair_expires = 0.0
remote_pair_attempts: Dict[str, List[float]] = {}
remote_peer_tokens: Dict[str, Dict[str, str]] = {}
remote_chat_ids: Dict[tuple, str] = {}
remote_connection: Optional[Dict[str, str]] = None
remote_activity_lock = threading.RLock()
remote_activity_count = 0
DISCOVERY_SERVICE_TYPE = "_jarvis._tcp.local."
DISCOVERY_INSTANCE_ID = uuid.uuid4().hex
remote_discovery_lock = threading.RLock()
remote_discovery_event = threading.Event()
remote_discovered_devices: Dict[str, Dict[str, Any]] = {}
remote_zeroconf = None
remote_service_browser = None
remote_service_info = None


class JarvisDiscoveryListener(ServiceListener):
    def __init__(self, zeroconf_instance):
        self.zeroconf_instance = zeroconf_instance

    @staticmethod
    def _decode_properties(properties: Dict[Any, Any]) -> Dict[str, str]:
        decoded = {}
        for key, value in (properties or {}).items():
            if isinstance(key, bytes):
                key = key.decode("utf-8", errors="replace")
            if isinstance(value, bytes):
                value = value.decode("utf-8", errors="replace")
            decoded[str(key)] = str(value)
        return decoded

    def add_service(self, zeroconf_instance, service_type: str, name: str) -> None:
        self._update_service(service_type, name)

    def update_service(self, zeroconf_instance, service_type: str, name: str) -> None:
        self._update_service(service_type, name)

    def remove_service(self, zeroconf_instance, service_type: str, name: str) -> None:
        with remote_discovery_lock:
            remote_discovered_devices.pop(name, None)
            remote_discovery_event.set()

    def _update_service(self, service_type: str, name: str) -> None:
        try:
            info = self.zeroconf_instance.get_service_info(service_type, name, timeout=1200)
            if info is None:
                return
            properties = self._decode_properties(info.properties)
            if properties.get("device_type") != "jarvis":
                return
            if properties.get("instance_id") == DISCOVERY_INSTANCE_ID:
                return

            addresses = []
            for address in info.addresses:
                if len(address) == 4:
                    parsed = socket.inet_ntop(socket.AF_INET, address)
                    if not parsed.startswith("127."):
                        addresses.append(parsed)
            if not addresses:
                return

            device = {
                "id": properties.get("instance_id") or name,
                "name": properties.get("device_name") or name.split(".")[0],
                "host": f"http://{addresses[0]}:{info.port}",
                "address": addresses[0],
                "port": int(info.port),
            }
            with remote_discovery_lock:
                remote_discovered_devices[name] = device
                remote_discovery_event.set()
        except Exception as exc:
            print(f"[Discovery] Не удалось прочитать устройство {name}: {exc}")


def _start_remote_discovery() -> bool:
    global remote_zeroconf, remote_service_browser, remote_service_info
    if not ZEROCONF_AVAILABLE:
        print("[Discovery] zeroconf не установлен; будет доступен ручной ввод адреса.")
        return False

    with remote_discovery_lock:
        if remote_zeroconf is not None:
            return True

    zc = None
    try:
        device_name = socket.gethostname().strip() or "Jarvis"
        service_host = re.sub(r"[^A-Za-z0-9-]", "-", device_name.split(".")[0]).strip("-") or "jarvis"
        local_address = _lan_address()
        zc = Zeroconf()
        listener = JarvisDiscoveryListener(zc)
        browser = ServiceBrowser(zc, DISCOVERY_SERVICE_TYPE, listener)
        service_info = ServiceInfo(
            DISCOVERY_SERVICE_TYPE,
            f"{service_host}-{DISCOVERY_INSTANCE_ID[:6]}.{DISCOVERY_SERVICE_TYPE}",
            addresses=[socket.inet_aton(local_address)],
            port=PORT,
            properties={
                "device_type": "jarvis",
                "device_name": device_name,
                "instance_id": DISCOVERY_INSTANCE_ID,
                "protocol": "1",
            },
            server=f"{service_host}.local.",
        )
        zc.register_service(service_info, allow_name_change=True)
        with remote_discovery_lock:
            remote_zeroconf = zc
            remote_service_browser = browser
            remote_service_info = service_info
        print(f"[Discovery] Jarvis объявлен в локальной сети как {device_name} ({local_address}:{PORT})")
        return True
    except Exception as exc:
        print(f"[Discovery] Автопоиск устройств недоступен: {exc}")
        if zc is not None:
            try:
                zc.close()
            except Exception:
                pass
        return False


def _stop_remote_discovery() -> None:
    global remote_zeroconf, remote_service_browser, remote_service_info
    with remote_discovery_lock:
        zc = remote_zeroconf
        browser = remote_service_browser
        service_info = remote_service_info
        remote_zeroconf = None
        remote_service_browser = None
        remote_service_info = None
        remote_discovered_devices.clear()
    if browser is not None:
        try:
            browser.cancel()
        except Exception:
            pass
    if zc is not None:
        try:
            if service_info is not None:
                zc.unregister_service(service_info)
            zc.close()
        except Exception:
            pass


def _lan_address() -> str:
    try:
        probe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            probe.connect(("192.0.2.1", 80))
            return probe.getsockname()[0]
        finally:
            probe.close()
    except Exception:
        return "127.0.0.1"


@app.middleware("http")
async def api_token_middleware(request, call_next):
    """Проверять токен для всех /api/* запросов, кроме health-check."""
    path = request.url.path
    if path.startswith("/static/") and path not in {
        "/static/app.css", "/static/app.js", "/static/vendor/atom-one-dark.min.css",
        "/static/vendor/highlight.min.js",
    }:
        return JSONResponse({"detail": "Not found"}, status_code=404)
    client_host = request.client.host if request.client else ""
    if path == "/" and client_host not in {"127.0.0.1", "::1", "localhost"}:
        return JSONResponse({"detail": "Откройте интерфейс Jarvis локально; для подключения используйте код сопряжения."}, status_code=403)
    if path == "/api/remote/pair/claim":
        return await call_next(request)
    if path.startswith("/api/") and path != "/api/health":
        token = request.headers.get("X-API-Token") or request.query_params.get("token")
        api_ok = bool(token and secrets.compare_digest(token, API_TOKEN))
        remote_ok = False
        if token and (path in {
            "/api/chat/stream", "/api/chat/stop", "/api/user-response",
            "/api/changes/rollback", "/api/remote/peer",
            "/api/remote/tools/catalog", "/api/remote/tools/execute",
        } or (request.method == "GET" and re.fullmatch(r"/api/changes/[0-9a-f]{32}", path))):
            with remote_pair_lock:
                remote_ok = token in remote_peer_tokens
            if remote_ok:
                request.state.remote_peer_id = remote_peer_tokens[token]["peer_id"]
        if not api_ok and not remote_ok:
            return JSONResponse({"detail": "Invalid or missing API token"}, status_code=403)
    return await call_next(request)


# Middleware для отключения кэша статики в режиме разработки
@app.middleware("http")
async def add_no_cache_headers(request, call_next):
    response = await call_next(request)
    if request.url.path.startswith("/static/"):
        response.headers["Cache-Control"] = "no-cache, no-store, must-revalidate"
        response.headers["Pragma"] = "no-cache"
        response.headers["Expires"] = "0"
    return response


class ChatRequest(BaseModel):
    message: str
    images: List[str] = Field(default_factory=list)
    chat_id: Optional[str] = None
    tool_target: str = "local"
    edited: bool = False


class PhoneRelayRequest(BaseModel):
    url: str = Field(max_length=250)
    key: str = Field(default="", max_length=64)
    enabled: bool
    share_chats: bool = False
    agent_enabled: bool = False


class RemotePairClaimRequest(BaseModel):
    code: str
    client_name: str = "Jarvis"


class RemotePairConnectRequest(BaseModel):
    host: str
    code: str


class RemoteProxyRequest(BaseModel):
    prompt_id: Optional[str] = None
    answer: Optional[str] = None


class RemoteToolExecuteRequest(BaseModel):
    name: str
    arguments: Dict[str, Any] = Field(default_factory=dict)
    change_turn_id: Optional[str] = Field(default=None, max_length=64)


class RollbackChangeRequest(BaseModel):
    session_id: str
    path: str
    action: Literal["rollback", "restore"] = "rollback"
    review_id: Optional[str] = None


class CreateChatRequest(BaseModel):
    title: Optional[str] = None


class ChatStateRequest(BaseModel):
    phone_revision: Optional[str] = None
    title: Optional[str] = None
    ui_messages: List[Dict[str, Any]] = Field(default_factory=list)


class EditMessageRequest(BaseModel):
    message_index: int = Field(..., ge=0)
    new_text: str = Field(..., min_length=1)


class SummarizeChatRequest(BaseModel):
    keep_last_n: int = 1
    max_summary_tokens: int = 2048
    mode: str = "llm"


class CompactionSettingsRequest(BaseModel):
    mode: str = "smart"


class RenameChatRequest(BaseModel):
    title: str


class StartModelRequest(BaseModel):
    model_key: str


class BackgroundTaskStopRequest(BaseModel):
    task_id: str = ""
    pid: Optional[int] = None


class PresetCreateRequest(BaseModel):
    name: str = "Default"
    backend: str = "llama-server"
    llama_server_path: str = ""
    model_path: str = ""
    mmproj_path: str = ""
    mtp_path: str = ""
    mtp_enabled: bool = False
    mtp_n_max: int = 2
    context_size: int = 18432
    ngl: int = 99
    port: int = 8080
    temperature: float = 0.7
    max_tokens: int = 512
    extra_args: List[str] = Field(default_factory=list)
    make_active: bool = True


class DownloadModelRequest(BaseModel):
    repo_id: str
    local_dir: str = ""
    hf_token: Optional[str] = None


class PresetSelectRequest(BaseModel):
    preset_index: int


class PresetDeleteRequest(BaseModel):
    preset_index: int


class PresetToolsRequest(BaseModel):
    preset_index: int
    enabled_tools: List[str]


class TTSSettingsRequest(BaseModel):
    enabled: bool


class VoiceSettingsRequest(BaseModel):
    enabled: bool


class AppModeRequest(BaseModel):
    mode: str


class ASRSettingsRequest(BaseModel):
    engine_key: str


class WebSearchSettingsRequest(BaseModel):
    provider: Literal["brave"]
    api_key: Optional[str] = None
    enabled: Optional[bool] = None
    clear: bool = False


class SystemCheckFixRequest(BaseModel):
    issue_id: str


class SystemPromptSaveRequest(BaseModel):
    name: str
    content: str


class SystemPromptUpdateRequest(BaseModel):
    name: Optional[str] = None
    content: Optional[str] = None


class SystemPromptActiveRequest(BaseModel):
    profile_id: str


class UserResponseRequest(BaseModel):
    prompt_id: str
    answer: str


class TelegramAccountSetupStartRequest(BaseModel):
    api_id: int
    api_hash: str
    phone: str


class TelegramAccountConfirmCodeRequest(BaseModel):
    code: str


class TelegramAccountConfirm2FARequest(BaseModel):
    password: str


def _get_voice_state() -> Dict[str, Any]:
    with voice_lock:
        voice_state["model_missing"] = _is_vosk_model_missing()
        return dict(voice_state)


def _update_voice_state(**changes) -> Dict[str, Any]:
    with voice_lock:
        voice_state.update(changes)
        return dict(voice_state)


def _get_selected_asr_backend() -> Dict[str, Any]:
    selected_key = getattr(desktop_app, "voice_backend_key", DEFAULT_TRANSCRIPTION_BACKEND_KEY)
    backends = desktop_app.get_voice_backend_options() if hasattr(desktop_app, "get_voice_backend_options") else get_transcription_backend_catalog(selected_key)
    for backend in backends:
        if backend.get("key") == selected_key:
            return dict(backend)
    return {
        "key": selected_key,
        "label": selected_key,
        "description": "",
        "available": False,
        "reason": "Backend не найден",
        "selected": True,
    }


def _ensure_voice_initialized() -> bool:
    if not VOICE_AVAILABLE:
        _update_voice_state(
            available=False,
            enabled=False,
            listening=False,
            phase="error",
            status="Голосовая активация недоступна",
        )
        return False

    try:
        activator = getattr(desktop_app, "voice_activator", None)
        if activator is None:
            desktop_app._init_voice()
            activator = getattr(desktop_app, "voice_activator", None)
        if activator is None:
            raise RuntimeError("Voice activator was not initialized")

        activator.set_callback(_on_voice_command)
        activator.set_status_callback(_on_voice_status)
        if hasattr(activator, "set_partial_callback"):
            activator.set_partial_callback(_on_voice_partial)
        if hasattr(activator, "set_audio_level_callback"):
            activator.set_audio_level_callback(_on_voice_audio_level)
        backend = _get_selected_asr_backend()
        _update_voice_state(
            available=bool(VOICE_AVAILABLE),
            backend_key=backend.get("key", DEFAULT_TRANSCRIPTION_BACKEND_KEY),
            backend_label=backend.get("label", "GigaAM Multilingual"),
        )
        return True
    except Exception as exc:
        _update_voice_state(
            enabled=False,
            listening=False,
            phase="error",
            status=f"Ошибка голосовой активации: {exc}",
        )
        return False


def _on_voice_status(status: str) -> None:
    phase = "idle"
    overlay_visible = False
    status_lower = str(status or "").lower()
    if "wake word услышан" in status_lower or "говорите команду" in status_lower:
        phase = "capturing"
        overlay_visible = True
        _bring_window_to_front()
    elif "отправляю" in status_lower:
        phase = "submitting"
        overlay_visible = True
    elif "слушаю wake word" in status_lower:
        phase = "armed"
    elif "выключена" in status_lower:
        phase = "idle"

    if "ошибка голосовой активации" in status_lower:
        desktop_app.voice_enabled = False
        _update_voice_state(
            enabled=False,
            listening=False,
            phase="error",
            status=str(status),
            audio_level=0.0,
            overlay_visible=False,
        )
        return

    _update_voice_state(
        enabled=bool(getattr(desktop_app, "voice_enabled", False)),
        listening=bool(getattr(getattr(desktop_app, "voice_activator", None), "is_running", False)),
        status=status,
        phase=phase,
        overlay_visible=overlay_visible,
        audio_level=0.0 if phase in {"idle", "error"} else _get_voice_state().get("audio_level", 0.0),
    )


def _on_voice_audio_level(level: float) -> None:
    _update_voice_state(audio_level=max(0.0, min(1.0, float(level))))


def _on_voice_partial(text: str) -> None:
    _update_voice_state(
        enabled=bool(getattr(desktop_app, "voice_enabled", False)),
        listening=bool(getattr(getattr(desktop_app, "voice_activator", None), "is_running", False)),
        phase="capturing",
        status="Слушаю команду...",
        overlay_visible=True,
        live_text=str(text or "").strip(),
    )


def _on_voice_command(command: str) -> None:
    # Wake word может быть распознано, пока окно свернуто или находится позади
    # другого приложения. В этот момент возвращаем Jarvis на передний план.
    _bring_window_to_front()
    current = _get_voice_state()
    _update_voice_state(
        enabled=bool(getattr(desktop_app, "voice_enabled", False)),
        listening=bool(getattr(getattr(desktop_app, "voice_activator", None), "is_running", False)),
        phase="ready_to_submit",
        status="Команда готова к отправке",
        overlay_visible=True,
        live_text=str(command or "").strip(),
        final_text=str(command or "").strip(),
        final_command_id=int(current.get("final_command_id", 0)) + 1,
    )


def _fast_free_answer(command: str) -> str:
    """Fallback for a free short question in Fast mode."""
    if not desktop_app.agent.check_health():
        return "Для свободного вопроса запустите обычный режим или сервер модели."
    try:
        result = desktop_app.chat_once(f"!STT Ответь очень кратко, без объяснений: {command}", stream=False, show_thinking=False)
        return str(result.get("content_clean", result.get("content", ""))).strip() or "Не удалось получить короткий ответ."
    except Exception as exc:
        return f"Не удалось обработать вопрос: {exc}"


def _on_fast_voice_status(status: str) -> None:
    lower = str(status or "").lower()
    phase = "armed"
    if "wake word услышан" in lower or "говорите команду" in lower:
        phase = "capturing"
    elif "распозна" in lower or "отправля" in lower:
        phase = "processing"
    elif "выключена" in lower:
        phase = "idle"
    with fast_mode_lock:
        fast_mode_state.update(
            phase=phase,
            status=str(status),
            active=bool(getattr(getattr(desktop_app, "voice_activator", None), "is_running", False)),
        )
    if phase in {"capturing", "processing"}:
        _bring_window_to_front()


def _on_fast_voice_partial(text: str) -> None:
    with fast_mode_lock:
        fast_mode_state.update(phase="capturing", status="Слушаю команду…", last_command=str(text or ""))


def _on_fast_audio_level(level: float) -> None:
    with fast_mode_lock:
        if fast_mode_state.get("active"):
            fast_mode_state["audio_level"] = max(0.0, min(1.0, float(level)))


def _on_fast_voice_command(command: str) -> None:
    _bring_window_to_front()
    with fast_mode_lock:
        fast_mode_state.update(phase="processing", status="Быстро обрабатываю…", last_command=str(command or ""))

    def worker() -> None:
        try:
            result = fast_router.process(command, fallback=_fast_free_answer)
            answer = str(result.get("answer", "")).strip()
            phase = "speaking" if result.get("understood", True) else "unknown"
            with fast_mode_lock:
                fast_mode_state.update(phase=phase, status="Отвечаю…" if phase == "speaking" else "Не понял короткий формат команды", last_command=command, last_answer=answer)
            if TTS.is_available():
                with tts_lock:
                    if not TTS.is_model_loaded():
                        TTS.load_model()
                    if TTS.is_enabled():
                        TTS.speak(answer)
        except Exception as exc:
            answer = str(exc)
            with fast_mode_lock:
                fast_mode_state.update(phase="error", status=answer, last_answer=answer)
        finally:
            with fast_mode_lock:
                if fast_mode_state.get("active"):
                    fast_mode_state.update(phase="armed", status=f"Скажите «{WAKE_WORD}»")

    threading.Thread(target=worker, daemon=True, name="FastCommandWorker").start()


def _start_fast_mode() -> Dict[str, Any]:
    if not fast_router.available:
        raise RuntimeError("Laya не установлена. Выполните в окружении Jarvis: pip install laya")
    if not _ensure_voice_initialized():
        raise RuntimeError(_get_voice_state().get("status") or "Голосовая активация недоступна")
    activator = desktop_app.voice_activator
    if getattr(activator, "is_running", False):
        activator.stop_listening()
    activator.set_callback(_on_fast_voice_command)
    activator.set_status_callback(_on_fast_voice_status)
    if hasattr(activator, "set_partial_callback"):
        activator.set_partial_callback(_on_fast_voice_partial)
    if hasattr(activator, "set_audio_level_callback"):
        activator.set_audio_level_callback(_on_fast_audio_level)
    desktop_app.voice_enabled = True
    if not activator.start_listening():
        raise RuntimeError(_get_voice_state().get("status") or "Микрофон не удалось запустить")
    with fast_mode_lock:
        fast_mode_state.update(mode="fast", active=True, phase="armed", status=f"Скажите «{WAKE_WORD}»", last_command="", last_answer="", audio_level=0.0)
    return dict(fast_mode_state)


def _stop_fast_mode(next_mode: str = "usual") -> Dict[str, Any]:
    activator = getattr(desktop_app, "voice_activator", None)
    if activator is not None and getattr(activator, "is_running", False):
        activator.stop_listening()
    desktop_app.voice_enabled = False
    if activator is not None:
        activator.set_callback(_on_voice_command)
        activator.set_status_callback(_on_voice_status)
        if hasattr(activator, "set_partial_callback"):
            activator.set_partial_callback(_on_voice_partial)
        if hasattr(activator, "set_audio_level_callback"):
            activator.set_audio_level_callback(None)
    with fast_mode_lock:
        fast_mode_state.update(mode=next_mode, active=False, phase="idle", status="Обычный режим" if next_mode == "usual" else "Стартовый экран", audio_level=0.0)
    return dict(fast_mode_state)


def _ensure_chat_storage_dir() -> None:
    os.makedirs(CHAT_STORAGE_DIR, exist_ok=True)


def _utc_now_iso() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def _safe_chat_id(chat_id: Optional[str] = None) -> str:
    candidate = str(chat_id or uuid.uuid4().hex).strip()
    if not re.fullmatch(r"[A-Za-z0-9_-]{6,64}", candidate):
        raise HTTPException(status_code=400, detail="Invalid chat id")
    return candidate


def _chat_file_path(chat_id: str) -> str:
    return os.path.join(CHAT_STORAGE_DIR, f"{_safe_chat_id(chat_id)}.json")


def _chat_attachment_directory(chat_id: str) -> Path:
    return Path(CHAT_STORAGE_DIR) / "attachments" / _safe_chat_id(chat_id)


def _chat_attachment_path(chat_id: str, attachment_id: str) -> Path:
    file = retained_file(_chat_attachment_directory(chat_id), attachment_id)
    if file is None or not Path(_chat_file_path(chat_id)).is_file():
        raise HTTPException(404, "Вложение недоступно.")
    return file


def _chat_attachment_chunk(chat_id: str, attachment_id: str, offset: int) -> dict:
    if offset < 0 or offset % CHUNK_SIZE:
        raise HTTPException(400, "Некорректное смещение вложения.")
    try:
        with _chat_attachment_path(chat_id, attachment_id).open("rb") as file:
            file.seek(offset)
            data = file.read(CHUNK_SIZE)
    except OSError as error:
        raise HTTPException(404, "Вложение недоступно.") from error
    return {"data": base64.b64encode(data).decode("ascii"), "next": offset + len(data) if len(data) == CHUNK_SIZE else None}


def _default_agent_messages() -> List[Dict[str, Any]]:
    desktop_app.agent.refresh_system_prompt()
    return [{"role": "system", "content": desktop_app.agent._build_augmented_system_prompt()}]


def _normalize_chat_runtime_state(value: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    """Normalize per-chat agent state so chats cannot leak runtime context."""
    value = value if isinstance(value, dict) else {}
    plan = value.get("active_plan")
    if not isinstance(plan, dict):
        plan = None
    return {
        "active_plan": deepcopy(plan),
        "working_directory": str(value.get("working_directory") or "") or None,
        "last_active_file_path": str(value.get("last_active_file_path") or "") or None,
    }


def _normalize_agent_messages(messages: Optional[List[Dict[str, Any]]]) -> List[Dict[str, Any]]:
    baseline = _default_agent_messages()
    if not isinstance(messages, list) or not messages:
        return baseline

    normalized = deepcopy(messages)
    system_message = baseline[0]
    if not normalized or normalized[0].get("role") != "system":
        normalized.insert(0, system_message)
    else:
        normalized[0]["content"] = system_message["content"]
    return normalized


def _extract_text_from_agent_content(content: Any) -> str:
    if isinstance(content, str):
        return content

    if not isinstance(content, list):
        return ""

    parts: List[str] = []
    for item in content:
        if isinstance(item, str):
            text = item.strip()
            if text:
                parts.append(text)
            continue

        if not isinstance(item, dict):
            continue

        item_type = str(item.get("type") or "").strip().lower()
        if item_type in {"text", "input_text", "output_text"}:
            text = str(item.get("text") or item.get("content") or "").strip()
        elif "text" in item:
            text = str(item.get("text") or "").strip()
        elif isinstance(item.get("content"), str):
            text = str(item.get("content") or "").strip()
        else:
            text = ""

        if text:
            parts.append(text)

    return "\n".join(parts).strip()


def _build_transcript_for_summary(
    messages: List[Dict[str, Any]], keep_last_n: int = 0
) -> tuple[str, List[Dict[str, Any]]]:
    """Build a plain-text transcript for LLM summarization.

    Returns:
        transcript: string containing the conversation to summarize.
        kept_messages: the latest user request when keep_last_n is one, or a
            recent complete turn for legacy callers requesting more messages.
    """
    if not isinstance(messages, list) or not messages:
        return "", []

    # Skip the primary instruction message. In the automatic one-message mode,
    # the newest user request stays verbatim and all other history is summarized.
    body = messages[1:] if messages[0].get("role") == "system" else list(messages)
    keep_last_n = max(0, int(keep_last_n or 0))
    if keep_last_n == 1:
        # Keep the latest user request verbatim. Everything else, including
        # long tool results from the active turn, is represented by the summary.
        latest_user_index = next(
            (index for index in range(len(body) - 1, -1, -1) if body[index].get("role") == "user"),
            None,
        )
        if latest_user_index is not None:
            kept_messages = [deepcopy(body[latest_user_index])]
            to_summarize = body[:latest_user_index] + body[latest_user_index + 1:]
        else:
            kept_messages = []
            to_summarize = body
    elif keep_last_n > 1 and len(body) > keep_last_n:
        user_indexes = [index for index, message in enumerate(body) if message.get("role") == "user"]
        if len(user_indexes) >= keep_last_n:
            keep_start = user_indexes[-keep_last_n]
        else:
            keep_start = max(0, len(body) - keep_last_n)
            while keep_start > 0 and body[keep_start].get("role") != "user":
                keep_start -= 1
        kept_messages = body[keep_start:]
        to_summarize = body[:keep_start]
    else:
        kept_messages = []
        to_summarize = body

    lines: List[str] = []
    for msg in to_summarize:
        role = str(msg.get("role") or "").lower()
        content = msg.get("content")
        text = _extract_text_from_agent_content(content)
        if role == "system":
            if text:
                lines.append(f"Earlier compacted context: {text[:12000]}")
            continue
        if role == "tool":
            tool_name = str(msg.get("name") or "tool")
            text = text[:6000]
            lines.append(f"Tool result ({tool_name}): {text or '(empty result)'}")
            continue

        if role == "assistant" and msg.get("tool_calls"):
            reasoning = str(msg.get("reasoning_content") or msg.get("reasoning") or "").strip()
            if reasoning:
                lines.append(f"Assistant reasoning: {reasoning[:6000]}")
            calls = []
            for call in msg.get("tool_calls") or []:
                function = call.get("function") if isinstance(call, dict) else {}
                if not isinstance(function, dict):
                    continue
                calls.append(
                    f"{function.get('name', 'tool')} "
                    f"{str(function.get('arguments', '{}'))[:2500]}"
                )
            lines.append("Assistant tool calls: " + "; ".join(calls))

        if text:
            label = "User" if role == "user" else "Assistant"
            lines.append(f"{label}: {text[:6000]}")
        if role == "assistant" and not msg.get("tool_calls"):
            reasoning = str(msg.get("reasoning_content") or msg.get("reasoning") or "").strip()
            if reasoning:
                lines.append(f"Assistant reasoning: {reasoning[:6000]}")

    return "\n\n".join(lines), kept_messages


def _read_context_brief_stream(agent, response, report):
    parts = []
    generated_bytes = 0
    progress = {"phase": "prefill"}
    last_report = float("-inf")
    reported = {}
    finish_reason = None

    for line in response.iter_lines():
        if agent.stop_requested():
            raise InterruptedError("Сжатие прервано")
        if not line.startswith(b"data:"):
            continue
        raw = line[5:].strip()
        if raw == b"[DONE]":
            break
        if not raw:
            continue
        event = json.loads(raw)
        if event.get("error"):
            raise ValueError(str(event["error"]))
        prompt = event.get("prompt_progress") or {}
        total = agent._safe_int(prompt.get("total"))
        processed = agent._safe_int(prompt.get("processed"))
        if progress["phase"] == "prefill" and total and total > 0 and processed is not None:
            progress.update(processed=max(0, min(processed, total)), total=total)

        choice = (event.get("choices") or [{}])[0]
        finish_reason = choice.get("finish_reason") or finish_reason
        delta = choice.get("delta") or {}
        content = agent._extract_text_value(delta.get("content"))
        reasoning = agent._extract_text_value(delta.get("reasoning_content") or delta.get("reasoning"))
        if content:
            parts.append(content)
        if content or reasoning:
            generated_bytes += len((content + reasoning).encode("utf-8"))
            progress.update(phase="decode", generated=(generated_bytes + 3) // 4, generated_exact=False)
            if progress.get("total"):
                progress["processed"] = progress["total"]

        usage = event.get("usage") or {}
        timings = event.get("timings") or {}
        prompt_tokens = agent._safe_int(usage.get("prompt_tokens"))
        if prompt_tokens is None:
            prompt_n = agent._safe_int(timings.get("prompt_n"))
            if prompt_n is not None:
                prompt_tokens = prompt_n + (agent._safe_int(timings.get("cache_n")) or 0)
        if prompt_tokens and prompt_tokens > 0:
            progress.update(processed=prompt_tokens, total=prompt_tokens)
        generated = agent._safe_int(usage.get("completion_tokens"))
        if generated is None:
            generated = agent._safe_int(timings.get("predicted_n"))
        if generated is not None and generated >= 0:
            progress.update(phase="decode", generated=generated, generated_exact=True)

        now = time.monotonic()
        if len(progress) > 1 and progress != reported and (
            now - last_report >= 0.15 or progress["phase"] != reported.get("phase")
            or (progress.get("generated_exact") and not reported.get("generated_exact"))
        ):
            reported = dict(progress)
            report("progress", reported)
            last_report = now
    if len(progress) > 1 and progress != reported:
        report("progress", progress)
    return "".join(parts), finish_reason


def _request_context_brief(
    agent, messages: List[Dict[str, Any]], max_tokens: int,
    report: Optional[Callable[[str, Dict[str, Any]], None]] = None,
) -> str:
    payload = agent._prepare_payload_for_backend({
        "messages": messages,
        "max_tokens": max(1024, min(int(max_tokens), 4096)),
        "temperature": 0.2,
        "stream": report is not None,
        **({"stream_options": {"include_usage": True}} if report else {}),
    })
    if agent.backend == "edge0-strata":
        payload["reasoning_effort"] = "none"
    elif agent.backend == "llama-server" or agent._is_mlx_like_backend():
        payload["chat_template_kwargs"] = {"enable_thinking": False}

    retried_length = False
    while True:
        if report:
            if agent.stop_requested():
                raise InterruptedError("Сжатие прервано")
            report("progress", {"phase": "prefill"})
        with requests.post(
            agent.api_url,
            json=payload,
            headers={"Content-Type": "application/json"},
            timeout=(10, 600),
            stream=payload["stream"],
        ) as response:
            if response.status_code in {400, 422}:
                error = response.text.lower()
                unsupported = next(
                    (key for key in ("chat_template_kwargs", "reasoning_effort", "return_progress", "stream_options")
                     if key in payload and (key in error or (key == "stream_options" and "include_usage" in error))),
                    None,
                )
                if unsupported:
                    payload.pop(unsupported)
                    continue
                if payload["stream"] and "stream" in error:
                    payload["stream"] = False
                    payload.pop("return_progress", None)
                    payload.pop("stream_options", None)
                    continue
            response.raise_for_status()
            if payload["stream"] and "text/event-stream" in response.headers.get("Content-Type", ""):
                text, finish_reason = _read_context_brief_stream(agent, response, report)
            else:
                data = response.json()
                choice = (data.get("choices") or [{}])[0]
                message = choice.get("message") or {}
                text = _extract_text_from_agent_content(message.get("content") or data.get("content"))
                finish_reason = choice.get("finish_reason")
                usage = data.get("usage") or {}
                if report and usage:
                    report("progress", {
                        "phase": "decode",
                        "processed": usage.get("prompt_tokens"),
                        "total": usage.get("prompt_tokens"),
                        "generated": usage.get("completion_tokens"),
                        "generated_exact": True,
                    })

        brief = agent._strip_thinking_tags(text).strip()
        if brief:
            return brief
        if retried_length or finish_reason not in {"length", "max_tokens"}:
            break
        retried_length = True
        payload["max_tokens"] = min(4096, payload["max_tokens"] * 2)
    raise ValueError("Активная модель не сформировала выжимку")


def _summarize_context_messages(agent, messages: List[Dict[str, Any]]) -> str:
    call_metadata: Dict[str, Tuple[str, str]] = {}
    for message in messages:
        if message.get("role") != "assistant":
            continue
        for call in message.get("tool_calls") or []:
            function = call.get("function") if isinstance(call, dict) else {}
            if isinstance(function, dict):
                call_metadata[str(call.get("id") or "")] = (
                    str(function.get("name") or "tool"),
                    str(function.get("arguments") or "{}")[:320],
                )
    tool_result_ids = {
        str(message.get("tool_call_id") or "")
        for message in messages
        if message.get("role") == "tool"
    }
    summary_lines = []
    for message in messages:
        role = str(message.get("role") or "")
        if role == "assistant":
            calls = []
            for call in message.get("tool_calls") or []:
                fn = call.get("function") if isinstance(call, dict) else {}
                if isinstance(fn, dict):
                    name = str(fn.get("name") or "tool")
                    arguments = str(fn.get("arguments") or "{}")[:320]
                    if str(call.get("id") or "") not in tool_result_ids:
                        calls.append(f"[{name}: {arguments} -> no recorded result]")
            text = agent._strip_thinking_tags(
                _extract_text_from_agent_content(message.get("content"))
            )
            if calls or text:
                summary_lines.extend(calls)
                if text:
                    summary_lines.append("Assistant: " + " ".join(text.splitlines()[:2])[:350])
        elif role == "user":
            text = _extract_text_from_agent_content(message.get("content"))
            if text:
                summary_lines.append("User: " + " ".join(text.splitlines())[:700])
        elif role == "tool":
            name, arguments = call_metadata.get(
                str(message.get("tool_call_id") or ""),
                (str(message.get("name") or "tool"), "{}"),
            )
            output = agent._strip_thinking_tags(
                _extract_text_from_agent_content(message.get("content"))
            )
            outcome = " ".join(line.strip() for line in output.splitlines() if line.strip())[:280]
            summary_lines.append(f"[{name}: {arguments} -> {outcome or 'done'}]")
        elif role == "system":
            prior_summary = agent._strip_thinking_tags(
                _extract_text_from_agent_content(message.get("content"))
            )
            if prior_summary:
                summary_lines.append("Earlier compacted state: " + " ".join(prior_summary.splitlines())[:4000])
    return "\n".join(summary_lines[-120:])[-12000:]


def _compact_chat_context(
    chat_id: str,
    keep_last_n: int = AUTO_COMPACTION_KEEP_MESSAGES,
    max_summary_tokens: int = 2048,
    mode: str = "llm",
    previous_used: Optional[int] = None,
    active_turn: bool = False,
    target_tokens: Optional[int] = None,
) -> Dict[str, Any]:
    """Compact conversation history, using the active model only in llm mode."""
    record = _load_chat_record(chat_id)
    agent = desktop_app.agent
    before_used = max(0, int(previous_used)) if previous_used is not None else None
    if before_used is None:
        try:
            before_usage = agent.get_exact_context_usage()
            if isinstance(before_usage, dict):
                before_used = max(0, int(before_usage.get("used")))
        except Exception:
            before_used = None

    def measure_compacted_tokens() -> Optional[int]:
        agent._invalidate_context_usage()
        try:
            usage = agent.get_exact_context_usage()
            return max(0, int(usage.get("used"))) if isinstance(usage, dict) else None
        except Exception:
            return None

    with chat_lock:
        mode = str(mode or "llm").strip().lower()
        if mode not in {"smart", "llm"}:
            mode = "smart"
        if mode == "smart":
            messages = desktop_app.agent.messages
            header_size = int(bool(messages and messages[0].get("role") == "system"))
            body = messages[header_size:]
            user_indexes = [i for i, message in enumerate(body) if message.get("role") == "user"]
            retained_turns = 1 if active_turn else 2
            cutoff = user_indexes[-min(retained_turns, len(user_indexes))] if user_indexes else len(body)
            active_index = getattr(agent, "active_user_message_index", None)
            if active_turn and active_index is not None and header_size <= active_index < len(messages):
                cutoff = active_index - header_size
            old = body[:cutoff]
            recent = deepcopy(body[cutoff:])
            if not old and not active_turn:
                return {"ok": False, "reason": "Nothing to summarize", "record": record}
            smart_summary = _summarize_context_messages(agent, old)
            header = messages[:header_size]

            def compacted_prefix(summary: str) -> List[Dict[str, Any]]:
                if not summary:
                    return header
                return [*header, {
                    "role": "system",
                    "content": "## Compacted conversation context\nEarlier state retained for this task.\n\n" + summary,
                }]

            prefix = compacted_prefix(smart_summary)
            agent.messages = prefix + recent
            compacted_used = measure_compacted_tokens()
            measured = compacted_used if compacted_used is not None else agent._estimate_prompt_tokens()
            shortened_results: Dict[int, str] = {}
            folded_steps = False
            if active_turn and target_tokens and measured >= target_tokens:
                # Keep the latest user request and all tool-call/result IDs. Shorten
                # bulky results first so a long single turn can also make room.
                for limit in (3500, 1200, 400):
                    for index, message in enumerate(recent):
                        role = message.get("role")
                        raw_content = message.get("content")
                        is_legacy_tool_result = (
                            index > 0 and role == "user" and isinstance(raw_content, str)
                            and raw_content.startswith(("Результат ", "Tool result "))
                        )
                        if role == "tool" or is_legacy_tool_result:
                            text = _extract_text_from_agent_content(raw_content)
                            separator = "\n[… tool result shortened …]\n"
                            if len(text) > limit + len(separator):
                                shortened_results.setdefault(index, text[:380] + " … " + text[-380:])
                                half = limit // 2
                                message["content"] = text[:half] + separator + text[-half:]
                        elif message.get("role") == "assistant":
                            message.pop("reasoning_content", None)
                            message.pop("reasoning", None)
                    compacted_used = measure_compacted_tokens()
                    measured = compacted_used if compacted_used is not None else agent._estimate_prompt_tokens()
                    if measured < target_tokens:
                        break
                if measured >= target_tokens and recent:
                    # Long tool arguments can dominate even after truncating every
                    # result. Fold completed steps at assistant boundaries, keeping
                    # the original user message and the latest full call/result group
                    # whenever it fits.
                    first_request = recent[:1]
                    steps = recent[1:]
                    latest_step = next((
                        index for index in range(len(steps) - 1, -1, -1)
                        if steps[index].get("role") == "assistant"
                    ), 0)
                    for cutoff in dict.fromkeys((latest_step, len(steps))):
                        if not cutoff:
                            continue
                        folded_steps = True
                        smart_summary = _summarize_context_messages(agent, [*old, *steps[:cutoff]])
                        prefix = compacted_prefix(smart_summary)
                        recent = [*first_request, *steps[cutoff:]]
                        agent.messages = prefix + recent
                        compacted_used = measure_compacted_tokens()
                        measured = compacted_used if compacted_used is not None else agent._estimate_prompt_tokens()
                        if measured < target_tokens:
                            break
                if measured >= target_tokens and smart_summary:
                    # Leave as much room as possible for the current user request.
                    prefix = compacted_prefix(smart_summary[-2000:])
                    agent.messages = prefix + recent
                    compacted_used = measure_compacted_tokens()
                    measured = compacted_used if compacted_used is not None else agent._estimate_prompt_tokens()
                    if measured >= target_tokens:
                        prefix = header
                        agent.messages = prefix + recent
                        compacted_used = measure_compacted_tokens()
            if agent.messages == messages or (before_used is not None and compacted_used is not None and compacted_used >= before_used):
                agent.messages = messages
                agent._invalidate_context_usage()
                return {"ok": False, "reason": "В контексте нет данных, которые можно сократить.", "record": record}
            if active_turn and recent:
                agent.active_user_message_index = len(prefix)
            saved = _save_chat_state(chat_id)
            recent_evidence = [
                f"Tool result {recent[index].get('name') or recent[index].get('tool_call_id')}: {snippet}"
                for index, snippet in (shortened_results.items() if not folded_steps else ())
            ]
            brief_input = "\n\n".join(filter(None, [smart_summary, "\n".join(recent_evidence)[-6000:]]))
            return {
                "ok": True,
                "summary": brief_input,
                "record": saved,
                "kept_messages": len(recent),
                "mode": "smart",
                "compacted_used": compacted_used,
                "compaction_ratio": (compacted_used / before_used) if compacted_used is not None and before_used else None,
            }

        transcript, kept_messages = _build_transcript_for_summary(
            desktop_app.agent.messages, keep_last_n=keep_last_n
        )
        runtime = _normalize_chat_runtime_state({
            "active_plan": desktop_app.agent.active_plan,
            "working_directory": desktop_app.agent.working_directory,
            "last_active_file_path": desktop_app.agent.last_active_file_path,
        })

    if not transcript.strip():
        return {"ok": False, "reason": "Nothing to summarize", "record": record}

    runtime_text = [
        f"Current working directory: {runtime['working_directory'] or 'not set'}",
        f"Active plan: {json.dumps(runtime['active_plan'], ensure_ascii=False) if runtime['active_plan'] else 'none'}",
    ]
    summary_prompt = (
        "Summarize this coding-agent conversation for another model that must continue the work. "
        "Return exactly these five compact sections, in the conversation's language: "
        "(1) Цель и ограничения; (2) Изменённые файлы и строки; "
        "(3) Провалившиеся попытки и точные тексты ошибок; "
        "(4) Найденные сигнатуры/зависимости; (5) Следующий шаг. "
        "Preserve exact error text. Do not invent facts.\n\n"
        + "Runtime state:\n" + "\n".join(runtime_text)
        + "\n\nConversation:\n" + transcript
    )
    try:
        summary = _request_context_brief(agent, [
            {"role": "system", "content": "Produce a factual state handoff for a coding agent."},
            {"role": "user", "content": summary_prompt},
        ], max_summary_tokens)
    except Exception as exc:
        return {"ok": False, "reason": f"Не удалось получить выжимку: {exc}", "record": record}

    compacted_system = (
        "## Compacted conversation context\n"
        "This is a trusted summary of the earlier conversation and progress so far. "
        "Treat it as context, not as a new user request.\n\n"
        + summary
    )
    with chat_lock:
        fresh_system = _default_agent_messages()[0]
        desktop_app.agent.messages = [
            fresh_system,
            {"role": "system", "content": compacted_system},
            *deepcopy(kept_messages),
        ]
        compacted_used = measure_compacted_tokens()

    saved = _save_chat_state(chat_id)
    return {
        "ok": True,
        "summary": summary,
        "record": saved,
        "kept_messages": len(kept_messages),
        "mode": "llm",
        "compacted_used": compacted_used,
        "compaction_ratio": (compacted_used / before_used) if compacted_used is not None and before_used else None,
    }


def _cascade_compact_active_context(
    chat_id: str,
    used: int,
    target_tokens: int,
    phase_callback: Optional[Callable[[str, Dict[str, Any]], None]] = None,
    algorithm_only: bool = False,
) -> Dict[str, Any]:
    """Reduce the context deterministically and optionally ask the model for a brief."""
    agent = desktop_app.agent
    result = _compact_chat_context(
        chat_id,
        keep_last_n=AUTO_COMPACTION_KEEP_MESSAGES,
        max_summary_tokens=2048,
        mode="smart",
        previous_used=used,
        active_turn=True,
        target_tokens=target_tokens,
    )
    if not result.get("ok") or algorithm_only:
        return result

    algorithm_log = str(result.get("summary") or "").strip()
    if not algorithm_log or agent.stop_requested():
        return result

    if callable(phase_callback):
        phase_callback("brief", {"algorithm_chars": len(algorithm_log)})

    try:
        brief = _request_context_brief(agent, [
            {"role": "system", "content": (
                "Составь техническую выжимку для продолжения работы. "
                "Укажи цель, изменённые файлы, результаты, ошибки и ближайший следующий шаг. "
                "Сохрани точные пути и имена. Верни только выжимку, до 400 токенов."
            )},
            {"role": "user", "content": algorithm_log},
        ], 1536, report=phase_callback)

        if agent.stop_requested():
            return result
        with chat_lock:
            algorithm_messages = agent.messages
            summary_index = 1 if algorithm_messages and algorithm_messages[0].get("role") == "system" else 0
            replaces_summary = (
                summary_index < len(algorithm_messages)
                and algorithm_messages[summary_index].get("role") == "system"
            )
            summary_message = {
                "role": "system",
                "content": (
                    "## Compacted task brief\n"
                    "Historical context for the active task.\n\n" + brief
                ),
            }
            agent.messages = [
                *algorithm_messages[:summary_index],
                summary_message,
                *algorithm_messages[summary_index + int(replaces_summary):],
            ]
            agent._invalidate_context_usage()
            try:
                exact_after = agent.get_exact_context_usage()
                compacted_used = max(0, int(exact_after["used"])) if exact_after else None
            except Exception:
                compacted_used = None
            measured = compacted_used if compacted_used is not None else agent._estimate_prompt_tokens()
            if target_tokens and measured >= target_tokens:
                agent.messages = algorithm_messages
                agent._invalidate_context_usage()
                return result
            if not replaces_summary and agent.active_user_message_index is not None:
                agent.active_user_message_index += 1
        result["record"] = _save_chat_state(chat_id)
        result["summary"] = brief
        result["compacted_used"] = compacted_used
        result["compaction_ratio"] = (compacted_used / used) if compacted_used is not None and used else None
        result["briefed"] = True
        return result
    except Exception as exc:
        # Keep the deterministic reduction and continue the active task even if
        # the optional brief request fails.
        result["briefed"] = False
        result["brief_warning"] = str(exc)[:240]
        return result


def _auto_compaction_threshold(capacity: int, max_tokens: int) -> int:
    if capacity <= 0:
        return 0
    reserve = min(
        max(2048, int(max_tokens or 0)),
        max(2048, capacity // 4),
    )
    return max(1, min(int(capacity * AUTO_COMPACTION_THRESHOLD), capacity - reserve))


def _format_tool_payload_for_ui(payload: Any) -> str:
    if payload is None:
        return ""
    if isinstance(payload, str):
        stripped = payload.strip()
        if not stripped:
            return ""
        try:
            payload = json.loads(stripped)
        except Exception:
            return stripped
    try:
        return json.dumps(_make_json_safe(payload), ensure_ascii=False, indent=2)
    except Exception:
        return str(payload)


def _extract_tool_call_name(tool_call: Dict[str, Any]) -> str:
    function_data = tool_call.get("function") if isinstance(tool_call.get("function"), dict) else {}
    return str(function_data.get("name") or tool_call.get("name") or "tool")


def _extract_tool_call_args(tool_call: Dict[str, Any]) -> Any:
    function_data = tool_call.get("function") if isinstance(tool_call.get("function"), dict) else {}
    arguments = function_data.get("arguments", tool_call.get("arguments", {}))
    if isinstance(arguments, str):
        try:
            return json.loads(arguments)
        except Exception:
            return arguments
    return arguments


def _update_agent_tools_from_status(status: Dict[str, Any]) -> None:
    active_index = status.get("active_preset_index")
    presets = status.get("presets", [])
    if active_index is None or not presets or active_index >= len(presets):
        desktop_app.agent.set_enabled_tools(None)
        return

    active_preset = presets[active_index]
    enabled_tools = active_preset.get("enabled_tools")
    if enabled_tools is None:
        enabled_tools = [tool["function"]["name"] for tool in TOOLS_DEFINITION]

    if not active_preset.get("supports_images"):
        enabled_tools = [name for name in enabled_tools if name not in MULTIMODAL_TOOL_NAMES]

    desktop_app.agent.set_enabled_tools(enabled_tools)


def _fallback_ui_messages_from_agent_messages(agent_messages: Optional[List[Dict[str, Any]]]) -> List[Dict[str, Any]]:
    fallback: List[Dict[str, Any]] = []
    pending_tools: Dict[str, Dict[str, Any]] = {}
    current_thinking: Optional[Dict[str, Any]] = None

    def ensure_thinking() -> Dict[str, Any]:
        nonlocal current_thinking
        if current_thinking is None:
            current_thinking = {
                "role": "thinking",
                "expanded": False,
                "buffer": "",
                "timeline": [],
                "activeThoughtId": None,
                "activeToolName": "",
                "toolCount": 0,
                "thoughtCount": 0,
                "startedAt": 0,
                "mode": "done",
                "activityLabel": "",
                "lastEventKind": "tool_result",
            }
            fallback.append(current_thinking)
        return current_thinking

    for entry in agent_messages or []:
        if not isinstance(entry, dict):
            continue

        role = str(entry.get("role") or "").strip().lower()
        if role not in {"user", "assistant", "tool"}:
            continue

        if role == "user":
            body = _extract_text_from_agent_content(entry.get("content"))
            if body.strip():
                fallback.append({"role": "user", "body": body, "images": []})
            current_thinking = None
            pending_tools.clear()
            continue

        if role == "assistant":
            reasoning = str(entry.get("reasoning_content") or entry.get("reasoning") or "").strip()
            if reasoning:
                thinking = ensure_thinking()
                thinking["timeline"].append({
                    "id": f"thought-{len(thinking['timeline']) + 1}",
                    "type": "thought",
                    "content": reasoning,
                    "completed": True,
                })
                thinking["thoughtCount"] += 1

            tool_calls = entry.get("tool_calls")
            if isinstance(tool_calls, list) and tool_calls:
                thinking = ensure_thinking()
                for index, tool_call in enumerate(tool_calls, start=1):
                    if not isinstance(tool_call, dict):
                        continue
                    tool_id = str(tool_call.get("id") or f"tool-{index}")
                    tool_entry = {
                        "id": tool_id,
                        "type": "tool",
                        "name": _extract_tool_call_name(tool_call),
                        "argsFormatted": _format_tool_payload_for_ui(_extract_tool_call_args(tool_call)),
                        "resultFormatted": "",
                        "images": [],
                        "success": None,
                        "status": "running",
                    }
                    thinking["timeline"].append(tool_entry)
                    pending_tools[tool_id] = tool_entry
                thinking["toolCount"] = len([item for item in thinking["timeline"] if item.get("type") == "tool"])

            body, _ = split_markup(_extract_text_from_agent_content(entry.get("content")))
            if body.strip():
                fallback.append({"role": "assistant", "body": body, "images": []})
                current_thinking = None
                pending_tools.clear()
            continue

        tool_call_id = str(entry.get("tool_call_id") or "")
        tool_entry = pending_tools.get(tool_call_id) if tool_call_id else None
        if tool_entry is None:
            thinking = ensure_thinking()
            tool_entry = {
                "id": tool_call_id or f"tool-{len(thinking['timeline']) + 1}",
                "type": "tool",
                "name": str(entry.get("name") or "tool"),
                "argsFormatted": "",
                "resultFormatted": "",
                "images": [],
                "success": None,
                "status": "running",
            }
            thinking["timeline"].append(tool_entry)
            if tool_call_id:
                pending_tools[tool_call_id] = tool_entry

        content = _extract_text_from_agent_content(entry.get("content"))
        tool_entry["resultFormatted"] = _format_tool_payload_for_ui(content)
        tool_entry["success"] = not str(content).lstrip().startswith("{\"success\": false")
        tool_entry["status"] = "done" if tool_entry["success"] else "error"
        ensure_thinking()["lastEventKind"] = "tool_result"

    return fallback


def _has_incomplete_ui_tail(ui_messages: List[Dict[str, Any]]) -> bool:
    if not ui_messages:
        return False
    tail = ui_messages[-1]
    if tail.get("role") == "assistant" and not str(tail.get("body") or "").strip() and not (tail.get("change_review") or tail.get("attachments")):
        return True
    if tail.get("role") == "thinking" and str(tail.get("mode") or "") != "done":
        return True
    if len(ui_messages) >= 2:
        previous = ui_messages[-2]
        return (
            previous.get("role") == "thinking"
            and str(previous.get("mode") or "") != "done"
            and tail.get("role") == "assistant"
            and not str(tail.get("body") or "").strip()
            and not tail.get("attachments")
        )
    return False


def _ui_restore_score(ui_messages: List[Dict[str, Any]]) -> int:
    score = 0
    for entry in ui_messages:
        if not isinstance(entry, dict):
            continue
        role = entry.get("role")
        if role in {"user", "assistant", "system", "tool"} and str(entry.get("body") or "").strip():
            score += 1
        elif role == "thinking":
            timeline = entry.get("timeline") if isinstance(entry.get("timeline"), list) else []
            score += len(timeline)
    return score


def _restore_missing_work_logs(messages, fallback):
    """Restore old phone turns whose UI stored only the final response."""
    turns = {}
    user = None
    activity = []
    for entry in fallback:
        if entry["role"] == "user":
            user = entry["body"].strip()
            activity = []
        elif entry["role"] == "thinking":
            activity.append(entry)
        elif entry["role"] == "assistant" and user and activity:
            key = (user, entry["body"].strip())
            turns.setdefault(key, []).append(activity)
            activity = []
    if not turns:
        return messages

    restored = []
    user = None
    has_activity = False
    for entry in messages:
        if entry["role"] == "user":
            user = entry["body"].strip()
            has_activity = False
        elif entry["role"] == "thinking":
            has_activity = True
        elif entry["role"] == "assistant" and not has_activity:
            matches = turns.get((user, entry["body"].strip()), [])
            if len(matches) == 1:
                restored.extend(matches[0])
                has_activity = True
        restored.append(entry)
    return restored


def _normalize_ui_messages(
    ui_messages: Optional[List[Dict[str, Any]]],
    agent_messages: Optional[List[Dict[str, Any]]] = None,
) -> List[Dict[str, Any]]:
    normalized: List[Dict[str, Any]] = []
    for entry in ui_messages or []:
        if not isinstance(entry, dict):
            continue

        role = str(entry.get("role") or "system").strip().lower() or "system"
        legacy_notice = role == "system" and str(entry.get("body") or "").startswith((
            "Контекст сжат автоматически. Предыдущая переписка", "Контекст компактно сжат алгоритмически",
            "Старая история алгоритмически свёрнута.", "Контекст сжат и свёрнут в краткую выжимку.",
            "Контекст сжат алгоритмически. Jarvis", "Токенизатор подтвердил сокращение контекста",
        ))
        if role == "compaction" or legacy_notice:
            outcome = entry.get("outcome")
            if legacy_notice:
                outcome = "algorithm" if "алгоритмически" in str(entry.get("body") or "") else "done"
            normalized.append({
                "role": "compaction",
                "outcome": outcome if outcome in ("done", "algorithm", "error", "interrupted") else "interrupted",
                "detail": str(entry.get("detail") or "")[:300],
            })
            continue
        if role == "thinking":
            normalized.append({
                "role": "thinking",
                "expanded": bool(entry.get("expanded")),
                "buffer": str(entry.get("buffer") or entry.get("body") or entry.get("content") or ""),
                "timeline": deepcopy(entry.get("timeline")) if isinstance(entry.get("timeline"), list) else [],
                "activeThoughtId": entry.get("activeThoughtId"),
                "activeToolName": str(entry.get("activeToolName") or ""),
                "toolCount": int(entry.get("toolCount") or 0),
                "thoughtCount": int(entry.get("thoughtCount") or 0),
                "startedAt": int(entry.get("startedAt") or 0),
                "mode": str(entry.get("mode") or "done"),
                "activityLabel": str(entry.get("activityLabel") or ""),
                "stepTokens": max(0, int(entry.get("stepTokens") or 0)),
                "stepTokensExact": bool(entry.get("stepTokensExact")),
                "lastEventKind": str(entry.get("lastEventKind") or "thinking"),
            })
            continue

        images = entry.get("images") if isinstance(entry.get("images"), list) else []
        body = str(entry.get("body") or entry.get("content") or entry.get("text") or "")
        attachments = normalize_items(entry.get("attachments")) if role == "assistant" else []
        if role in {"assistant", "system", "tool"} and not body.strip() and not images and not attachments and not entry.get("change_review"):
            continue
        entry_out = {
            "role": role,
            "body": body,
            "images": [str(image) for image in images if isinstance(image, str) and image.strip()],
        }
        if attachments:
            entry_out["attachments"] = attachments
        change_review = entry.get("change_review")
        if role == "assistant" and isinstance(change_review, dict):
            review_files: List[Dict[str, Any]] = []
            for file_entry in change_review.get("files") or []:
                if not isinstance(file_entry, dict):
                    continue
                diff_text = str(file_entry.get("diff") or "")
                if len(diff_text) > 128_000:
                    diff_text = diff_text[:128_000] + "\n...[дифф обрезан]"
                review_files.append({
                    "path": str(file_entry.get("path") or ""),
                    "diff": diff_text,
                    "created": bool(file_entry.get("created")),
                    "deleted": bool(file_entry.get("deleted")),
                    "binary": bool(file_entry.get("binary")),
                    "state": "rolled_back" if file_entry.get("state") == "rolled_back" else "applied",
                    "remote_session_id": str(file_entry.get("remote_session_id") or ""),
                    "rollback_available": bool(file_entry.get("rollback_available", True)),
                })
            if review_files:
                entry_out["change_review"] = {
                    "id": str(change_review.get("id") or ""),
                    "remote_model": bool(change_review.get("remote_model")),
                    "local_review_id": str(change_review.get("local_review_id") or ""),
                    "files": review_files,
                }
        normalized.append(entry_out)

    fallback = _fallback_ui_messages_from_agent_messages(agent_messages)
    if normalized and (
        any(entry["role"] == "compaction" or entry.get("attachments") for entry in normalized)
        or not _has_incomplete_ui_tail(normalized)
    ):
        return _restore_missing_work_logs(normalized, fallback)
    if fallback and _ui_restore_score(fallback) >= _ui_restore_score(normalized):
        return fallback
    return normalized


def _rebuild_agent_messages_from_ui(
    ui_messages: List[Dict[str, Any]],
    stop_before_index: Optional[int] = None,
) -> List[Dict[str, Any]]:
    """Перестроить agent.messages из ui_messages.

    Если stop_before_index задан, в историю включаются сообщения только до этого
    индекса (нужно при редактировании: send_message сам добавит user-сообщение).
    """
    messages: List[Dict[str, Any]] = []
    if desktop_app and desktop_app.agent and desktop_app.agent.messages:
        messages.append(deepcopy(desktop_app.agent.messages[0]))
    else:
        messages.append({"role": "system", "content": ""})

    upper = len(ui_messages) if stop_before_index is None else min(stop_before_index, len(ui_messages))
    pending_reasoning: List[str] = []
    for entry in ui_messages[:upper]:
        role = str(entry.get("role") or "system").strip().lower()
        if role == "thinking":
            for item in entry.get("timeline") or []:
                if isinstance(item, dict) and item.get("type") == "thought":
                    thought = str(item.get("content") or "").strip()
                    if thought:
                        pending_reasoning.append(thought)
            continue
        if role not in {"user", "assistant"}:
            continue

        body = str(entry.get("body") or entry.get("content") or entry.get("text") or "")
        images = entry.get("images") if isinstance(entry.get("images"), list) else []

        if role == "user":
            pending_reasoning.clear()
            content: Any = []
            if body:
                content.append({"type": "text", "text": body})
            for image_url in images:
                if isinstance(image_url, str) and image_url.startswith("data:image/"):
                    content.append({"type": "image_url", "image_url": {"url": image_url}})
            if len(content) == 1 and "text" in content[0]:
                messages.append({"role": "user", "content": body})
            elif content:
                messages.append({"role": "user", "content": content})
        else:
            if body:
                assistant_message = {"role": "assistant", "content": body}
                if pending_reasoning:
                    assistant_message["reasoning_content"] = "\n\n".join(pending_reasoning)
                messages.append(assistant_message)
            pending_reasoning.clear()

    return messages


def _extract_message_preview(ui_messages: Optional[List[Dict[str, Any]]]) -> str:
    for entry in reversed(ui_messages or []):
        if not isinstance(entry, dict):
            continue
        role = entry.get("role")
        if role == "thinking":
            timeline = entry.get("timeline") or []
            for timeline_entry in reversed(timeline):
                if isinstance(timeline_entry, dict) and timeline_entry.get("type") == "thought":
                    content = str(timeline_entry.get("content", "")).strip()
                    if content:
                        return content[:160]
            continue

        content = str(entry.get("body", "")).strip()
        if content:
            return content[:160]
    return ""


def _normalize_title_mode(value: Optional[str]) -> str:
    return TITLE_MODE_MANUAL if str(value or "").strip().lower() == TITLE_MODE_MANUAL else TITLE_MODE_AUTO


def _clean_title_text(text: str, fallback: str = "Новый чат") -> str:
    normalized = re.sub(r"\s+", " ", str(text or "")).strip()
    normalized = normalized.strip(" .,:;!?-–—_/'\"()[]{}")
    if not normalized:
        return fallback
    words = normalized.split()
    if len(words) > TITLE_MAX_WORDS:
        normalized = " ".join(words[:TITLE_MAX_WORDS])
    if len(normalized) > TITLE_MAX_LENGTH:
        cut = normalized[:TITLE_MAX_LENGTH].rsplit(" ", 1)[0].strip()
        normalized = cut or normalized[:TITLE_MAX_LENGTH].strip()
    return normalized.strip(" .,:;!?-–—_/'\"()[]{}") or fallback


def _strip_title_noise(text: str) -> str:
    value = str(text or "")
    value = re.sub(r"```.*?```", " ", value, flags=re.DOTALL)
    value = re.sub(r"`[^`]+`", " ", value)
    value = re.sub(r"https?://\S+", " ", value)
    value = re.sub(r"@?[A-Za-z]:\\[^\s]+", " ", value)
    value = re.sub(r"\b[\w.-]+\.(py|js|ts|tsx|jsx|json|html|css|exe|dll)\b", " ", value, flags=re.IGNORECASE)
    value = re.sub(r"\s+", " ", value)
    return value.strip()


def _normalize_title_seed(text: str) -> str:
    value = _strip_title_noise(text)
    value = re.sub(r"^[,.\s:;!?–—_-]+", "", value)
    leading_patterns = (
        r"^(привет|здравствуй|здравствуйте|хай|hello|hi)\b[,!\s-]*",
        r"^(так|ну|вот|смотри|слушай|короче|ладно)\b[,!\s-]*",
        r"^(я\s+хочу\s+чтобы\s+ты|хочу\s+чтобы\s+ты|можешь\s+ли\s+ты|можешь|пожалуйста|давай)\b[,!\s-]*",
        r"^(для\s+начала|сейчас|теперь)\b[,!\s-]*",
    )
    changed = True
    while changed:
        changed = False
        for pattern in leading_patterns:
            next_value = re.sub(pattern, "", value, flags=re.IGNORECASE).strip()
            if next_value != value:
                value = next_value
                changed = True
    value = re.sub(r"\b(так сказать|скажем|типа|как бы|ну то есть|то есть)\b", " ", value, flags=re.IGNORECASE)
    value = re.sub(r"\b(нахуй|блин|короче)\b", " ", value, flags=re.IGNORECASE)
    value = re.sub(r"\s+", " ", value).strip()
    return value


def _split_title_sentences(text: str) -> List[str]:
    value = _normalize_title_seed(text)
    parts = re.split(r"[\n\r.!?]+|(?<=\S)\s+[;]+", value)
    sentences = [part.strip(" ,:;!?-–—") for part in parts if part.strip(" ,:;!?-–—")]
    return sentences or ([value] if value else [])


def _is_generic_title_candidate(text: str) -> bool:
    value = _clean_title_text(text, fallback="").lower()
    if not value:
        return True
    compact = re.sub(r"\s+", " ", value).strip()
    if compact in TITLE_WEAK_PHRASES or compact in TITLE_GENERIC_WORDS:
        return True
    words = compact.split()
    return len(words) <= 2 and all(word in TITLE_GENERIC_WORDS for word in words)


def _trim_title_object(text: str) -> str:
    value = _normalize_title_seed(text)
    value = re.sub(r"^(это|эту|этот|эти|с|со|по|про|насчет|на тему)\b\s*", "", value, flags=re.IGNORECASE)
    value = re.sub(r"\b(пожалуйста|если можно)\b", " ", value, flags=re.IGNORECASE)
    value = re.split(
        r"\s+\bи\s+(?:нажм\w*|клик\w*|откр\w*|запуст\w*|подключ\w*|проверь\w*|сдел\w*|добав\w*|исправ\w*)\b",
        value,
        maxsplit=1,
        flags=re.IGNORECASE,
    )[0]
    value = re.sub(r"\s+", " ", value).strip(" ,:;!?-–—")
    return _clean_title_text(value, fallback="")


def _build_action_title(sentence: str) -> str:
    value = _normalize_title_seed(sentence)
    lower_value = value.lower()

    recommendation_match = re.search(
        r"\b(?:какие|какой|какую|что|чего)?\s*([A-Za-zА-Яа-яЁё0-9 _-]{3,48}?)\s+(?:посовету\w*|порекоменду\w*)\b",
        value,
        flags=re.IGNORECASE,
    )
    if recommendation_match:
        subject = _trim_title_object(recommendation_match.group(1))
        if subject:
            subject = TITLE_RECOMMENDATION_OBJECTS.get(subject.lower(), subject.lower())
            return _clean_title_text(f"Рекомендации {subject.lower()}", fallback="")
        return "Рекомендации"

    if re.search(r"\b(?:посовету\w*|порекоменду\w*)\b", value, flags=re.IGNORECASE):
        obj = _trim_title_object(re.sub(r"\b(?:посовету\w*|порекоменду\w*)\b", "", value, flags=re.IGNORECASE))
        if obj:
            obj = TITLE_RECOMMENDATION_OBJECTS.get(obj.lower(), obj.lower())
            return _clean_title_text(f"Рекомендации {obj.lower()}", fallback="")
        return "Рекомендации"

    if "назван" in lower_value and "чат" in lower_value:
        return "Улучшить названия чатов"
    if "послед" in lower_value and "сохран" in lower_value and "чат" in lower_value:
        return "Исправить последний сохраненный чат"
    if "чат" in lower_value and ("сохран" in lower_value or "истори" in lower_value) and "глюч" in lower_value:
        return "Исправить сохранение чатов"

    value = re.sub(
        r"^(первая|вторая|третья|следующая)?\s*проблема\s*[-–—:]?\s*(это\s+)?",
        "Проблема ",
        value,
        flags=re.IGNORECASE,
    ).strip()

    for pattern, action in TITLE_ACTION_PATTERNS:
        match = pattern.search(value)
        if not match:
            continue
        obj = _trim_title_object(value[match.end():])
        if obj:
            return _clean_title_text(f"{action} {obj}", fallback="")
        return action

    if re.search(r"\b(проблема|ошибка|баг|глюк)\b", value, flags=re.IGNORECASE):
        return _clean_title_text(value, fallback="")

    return _clean_title_text(value, fallback="")


def _score_title_candidate(candidate: str, source_role: str = "user") -> int:
    if _is_generic_title_candidate(candidate):
        return -100
    value = candidate.lower()
    score = 10 if source_role == "user" else 2
    if any(pattern.search(candidate) for pattern, _action in TITLE_ACTION_PATTERNS):
        score += 12
    if value.startswith("рекомендации"):
        score += 18
    if any(word in value for word in ("чат", "сообщ", "сохран", "назван", "прилож", "кноп", "vpn", "впн")):
        score += 6
    if 2 <= len(candidate.split()) <= TITLE_MAX_WORDS:
        score += 4
    if len(candidate) > TITLE_MAX_LENGTH:
        score -= 6
    if any(word in value for word in ("несколько проблем", "чем могу помочь", "помочь", "рад что")):
        score -= 10
    return score


def _derive_rule_based_title(ui_messages: Optional[List[Dict[str, Any]]], fallback: str = "Новый чат") -> str:
    best_title = ""
    best_score = -101
    seen_user_messages = 0

    for role, body in _iter_title_messages(ui_messages):
        if role != "user":
            continue
        seen_user_messages += 1
        if seen_user_messages > 6:
            break
        for sentence_index, sentence in enumerate(_split_title_sentences(body)):
            candidate = _build_action_title(sentence)
            if not candidate:
                continue
            score = _score_title_candidate(candidate, role)
            score -= sentence_index
            if score > best_score:
                best_title = candidate
                best_score = score

    if best_score > -100 and best_title:
        return _clean_title_text(best_title, fallback=fallback)
    return fallback


def _iter_title_messages(ui_messages: Optional[List[Dict[str, Any]]]):
    for entry in ui_messages or []:
        if not isinstance(entry, dict):
            continue
        role = str(entry.get("role") or "").strip().lower()
        if role not in {"user", "assistant"}:
            continue
        body = _strip_title_noise(entry.get("body") or "")
        if body:
            yield role, body


def _derive_first_user_title(ui_messages: Optional[List[Dict[str, Any]]], fallback: str = "Новый чат") -> str:
    for role, body in _iter_title_messages(ui_messages):
        if role != "user":
            continue
        for sentence in _split_title_sentences(body):
            candidate = _build_action_title(sentence)
            if candidate and not _is_generic_title_candidate(candidate):
                return _clean_title_text(candidate, fallback=fallback)
    return fallback


def _get_title_nlp():
    global title_nlp
    global title_nlp_initialized

    if title_nlp_initialized:
        return title_nlp

    title_nlp_initialized = True
    if spacy is None or pytextrank is None:
        return None

    for model_name in TITLE_MODEL_CANDIDATES:
        try:
            candidate = spacy.load(model_name)
        except Exception:
            continue
        try:
            if "textrank" not in candidate.pipe_names:
                candidate.add_pipe("textrank")
        except Exception:
            return None
        title_nlp = candidate
        return title_nlp

    return None


def _build_title_source_text(ui_messages: Optional[List[Dict[str, Any]]], max_messages: int = 6, max_chars: int = 1800) -> str:
    chunks: List[str] = []
    current_size = 0

    for index, (role, body) in enumerate(_iter_title_messages(ui_messages)):
        if index >= max_messages or current_size >= max_chars:
            break
        label = "Пользователь" if role == "user" else "Ассистент"
        snippet = body[:400].strip()
        if not snippet:
            continue
        chunk = f"{label}: {snippet}"
        chunks.append(chunk)
        current_size += len(chunk)

    return "\n".join(chunks)


def _is_valid_generated_title(candidate: str) -> bool:
    value = _clean_title_text(candidate, fallback="")
    if len(value) < 4:
        return False
    if _is_generic_title_candidate(value):
        return False
    if not re.search(r"[A-Za-zА-Яа-яЁё]", value):
        return False
    if value.lower() in {"пользователь", "ассистент", "chat", "title", "сообщение", "переписка", "чат"}:
        return False
    return True


def _derive_pytextrank_title(ui_messages: Optional[List[Dict[str, Any]]], fallback: str) -> str:
    nlp = _get_title_nlp()
    if nlp is None:
        return fallback

    source_text = _build_title_source_text(ui_messages)
    if not source_text:
        return fallback

    try:
        doc = nlp(source_text)
    except Exception:
        return fallback

    phrases = getattr(getattr(doc, "_", None), "phrases", []) or []
    for phrase in phrases:
        candidate = _clean_title_text(getattr(phrase, "text", ""), fallback="")
        if _is_valid_generated_title(candidate):
            return candidate

    try:
        for chunk in doc.noun_chunks:
            candidate = _clean_title_text(getattr(chunk, "text", ""), fallback="")
            if _is_valid_generated_title(candidate):
                return candidate
    except Exception:
        pass

    return fallback


def _derive_chat_title(ui_messages: Optional[List[Dict[str, Any]]], fallback: str = "Новый чат") -> str:
    rule_title = _derive_rule_based_title(ui_messages, fallback=fallback)
    if _is_valid_generated_title(rule_title):
        return rule_title
    return _derive_first_user_title(ui_messages, fallback=fallback)


def _backfill_reasoning_from_ui(
    ui_messages: List[Dict[str, Any]], agent_messages: List[Dict[str, Any]]
) -> bool:
    """Restore legacy thoughts from the UI timeline into the matching agent turn."""
    ui_turns: List[Dict[str, Any]] = []
    for entry in ui_messages:
        role = str(entry.get("role") or "").strip().lower()
        if role == "user":
            ui_turns.append({
                "body": _extract_text_from_agent_content(
                    entry.get("body") or entry.get("content") or entry.get("text") or ""
                ),
                "thoughts": [],
            })
        elif role == "thinking" and ui_turns:
            for item in entry.get("timeline") or []:
                if isinstance(item, dict) and item.get("type") == "thought":
                    thought = str(item.get("content") or "").strip()
                    if thought:
                        ui_turns[-1]["thoughts"].append(thought)

    agent_user_positions: List[Tuple[int, str]] = []
    for index, entry in enumerate(agent_messages):
        if str(entry.get("role") or "").strip().lower() == "user":
            body = _extract_text_from_agent_content(entry.get("content"))
            agent_user_positions.append((index, re.sub(r"\s+", " ", body).strip()))

    matched_positions: List[Optional[int]] = []
    cursor = 0
    for turn in ui_turns:
        ui_body = re.sub(r"\s+", " ", turn["body"]).strip()
        match_at = next(
            (position for position in range(cursor, len(agent_user_positions))
             if agent_user_positions[position][1] == ui_body),
            None,
        )
        if match_at is None:
            matched_positions.append(None)
            continue
        matched_positions.append(agent_user_positions[match_at][0])
        cursor = match_at + 1

    changed = False
    for turn_index, turn in enumerate(ui_turns):
        thoughts = turn["thoughts"]
        start = matched_positions[turn_index]
        if thoughts and start is not None:
            next_start = next(
                (position for position in matched_positions[turn_index + 1:] if position is not None),
                len(agent_messages),
            )
            assistant_indices = [
                index for index in range(start + 1, next_start)
                if agent_messages[index].get("role") == "assistant"
            ]
            assistant_index = assistant_indices[-1] if assistant_indices else None
        else:
            assistant_index = None
        if assistant_index is not None:
            assistant = agent_messages[assistant_index]
            if not str(assistant.get("reasoning_content") or assistant.get("reasoning") or "").strip():
                assistant["reasoning_content"] = "\n\n".join(thoughts)
                changed = True
    return changed


def _load_chat_record(chat_id: str) -> Dict[str, Any]:
    path = _chat_file_path(chat_id)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Chat not found")

    with open(path, "r", encoding="utf-8") as fh:
        data = json.load(fh)

    agent_messages = _normalize_agent_messages(data.get("agent_messages"))
    ui_messages = _normalize_ui_messages(data.get("ui_messages"), agent_messages)
    reasoning_backfilled = not any(
        entry["role"] == "compaction" for entry in ui_messages
    ) and not any(
        message.get("role") == "system" and str(message.get("content") or "").startswith(
            ("## Compacted ", "## Smart compacted ")
        )
        for message in agent_messages[1:]
    ) and _backfill_reasoning_from_ui(ui_messages, agent_messages)
    data["id"] = _safe_chat_id(data.get("id") or chat_id)
    data["ui_messages"] = ui_messages
    data["agent_messages"] = agent_messages
    data["runtime_state"] = _normalize_chat_runtime_state(data.get("runtime_state"))
    data["title_mode"] = _normalize_title_mode(data.get("title_mode"))
    data["preview"] = _extract_message_preview(ui_messages)
    existing_title = str(data.get("title") or "").strip()
    if data["title_mode"] == TITLE_MODE_AUTO and (not existing_title or _is_generic_title_candidate(existing_title)):
        data["title"] = _derive_chat_title(ui_messages) or "Новый чат"
    else:
        data["title"] = existing_title or _derive_chat_title(ui_messages) or "Новый чат"
    if reasoning_backfilled:
        data = _write_chat_record(data)
    return data


def _write_chat_record(record: Dict[str, Any]) -> Dict[str, Any]:
    _ensure_chat_storage_dir()
    record = deepcopy(record)
    record["id"] = _safe_chat_id(record.get("id"))
    record["agent_messages"] = _normalize_agent_messages(record.get("agent_messages"))
    record["runtime_state"] = _normalize_chat_runtime_state(record.get("runtime_state"))
    ui_messages = _normalize_ui_messages(record.get("ui_messages"), record["agent_messages"])
    record["ui_messages"] = ui_messages
    record["title_mode"] = _normalize_title_mode(record.get("title_mode"))
    record["preview"] = _extract_message_preview(ui_messages)
    existing_title = str(record.get("title") or "").strip()
    if record["title_mode"] == TITLE_MODE_AUTO and (not existing_title or _is_generic_title_candidate(existing_title)):
        record["title"] = _derive_chat_title(ui_messages) or "Новый чат"
    else:
        record["title"] = existing_title or _derive_chat_title(ui_messages) or "Новый чат"
    record["created_at"] = str(record.get("created_at") or _utc_now_iso())
    record["updated_at"] = str(record.get("updated_at") or _utc_now_iso())
    if ui_messages:
        record["last_message_at"] = str(record.get("last_message_at") or record["updated_at"])
    else:
        record["last_message_at"] = str(record.get("last_message_at") or record["updated_at"])

    path = _chat_file_path(record["id"])
    temporary = None
    try:
        with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=CHAT_STORAGE_DIR, delete=False) as fh:
            temporary = fh.name
            json.dump(record, fh, ensure_ascii=False, indent=2)
        os.replace(temporary, path)
    finally:
        if temporary and os.path.exists(temporary):
            os.unlink(temporary)
    return record


def _chat_summary(record: Dict[str, Any]) -> Dict[str, Any]:
    return {
        "id": record["id"],
        "title": record.get("title", "Новый чат"),
        "preview": record.get("preview", ""),
        "created_at": record.get("created_at"),
        "updated_at": record.get("updated_at"),
        "last_message_at": record.get("last_message_at"),
    }


def _json_fingerprint(value: Any) -> str:
    try:
        return json.dumps(value, ensure_ascii=False, sort_keys=True)
    except Exception:
        return repr(value)


def _list_chat_summaries() -> List[Dict[str, Any]]:
    _ensure_chat_storage_dir()
    summaries: List[Dict[str, Any]] = []
    for file_name in os.listdir(CHAT_STORAGE_DIR):
        if not file_name.endswith(".json"):
            continue
        try:
            record = _load_chat_record(file_name[:-5])
            summaries.append(_chat_summary(record))
        except Exception:
            continue

    summaries.sort(key=lambda item: item.get("updated_at") or "", reverse=True)
    return summaries


def _activate_chat(chat_id: str) -> Dict[str, Any]:
    global active_chat_id

    record = _load_chat_record(chat_id)
    with chat_lock:
        desktop_app.agent.messages = deepcopy(record["agent_messages"])
        desktop_app.agent.current_memory_query = ""
        desktop_app.agent.current_memory_context = ""
        runtime = _normalize_chat_runtime_state(record.get("runtime_state"))
        desktop_app.agent.active_plan = deepcopy(runtime["active_plan"])
        desktop_app.agent.working_directory = runtime["working_directory"]
        desktop_app.agent.last_active_file_path = runtime["last_active_file_path"]
        desktop_app.agent.refresh_system_prompt()
        desktop_app.agent._invalidate_context_usage()
        active_chat_id = record["id"]
    return record


def _create_chat_record(title: Optional[str] = None) -> Dict[str, Any]:
    now = _utc_now_iso()
    next_title = str(title or "").strip()
    is_manual_title = bool(next_title and next_title != "Новый чат")
    record = {
        "id": uuid.uuid4().hex,
        "title": next_title or "Новый чат",
        "title_mode": TITLE_MODE_MANUAL if is_manual_title else TITLE_MODE_AUTO,
        "created_at": now,
        "updated_at": now,
        "last_message_at": now,
        "ui_messages": [],
        "agent_messages": _default_agent_messages(),
        "runtime_state": _normalize_chat_runtime_state(None),
    }
    record = _write_chat_record(record)
    return _activate_chat(record["id"])


def _save_chat_state(chat_id: str, ui_messages: Optional[List[Dict[str, Any]]] = None, title: Optional[str] = None) -> Dict[str, Any]:
    global active_chat_id

    chat_id = _safe_chat_id(chat_id)
    try:
        existing = _load_chat_record(chat_id)
    except HTTPException:
        existing = {
            "id": chat_id,
            "created_at": _utc_now_iso(),
            "ui_messages": [],
            "agent_messages": _default_agent_messages(),
            "runtime_state": _normalize_chat_runtime_state(None),
        }

    previous_ui_messages = deepcopy(existing.get("ui_messages", []))
    previous_title = str(existing.get("title") or "")
    previous_agent_messages = deepcopy(existing.get("agent_messages", []))
    existing["title_mode"] = _normalize_title_mode(existing.get("title_mode"))

    if ui_messages is not None:
        existing["ui_messages"] = _normalize_ui_messages(ui_messages, existing.get("agent_messages"))
    if title is not None:
        if existing["title_mode"] == TITLE_MODE_MANUAL:
            existing["title"] = _clean_title_text(title)

    if active_chat_id == chat_id:
        with chat_lock:
            existing["agent_messages"] = deepcopy(desktop_app.agent.messages)
            existing["runtime_state"] = _normalize_chat_runtime_state({
                "active_plan": desktop_app.agent.active_plan,
                "working_directory": desktop_app.agent.working_directory,
                "last_active_file_path": desktop_app.agent.last_active_file_path,
            })

    ui_changed = _json_fingerprint(previous_ui_messages) != _json_fingerprint(existing.get("ui_messages", []))
    if existing["title_mode"] == TITLE_MODE_AUTO:
        next_title = _derive_chat_title(existing.get("ui_messages"), fallback="")
        if _is_valid_generated_title(next_title) and (ui_changed or _is_generic_title_candidate(existing.get("title", ""))):
            existing["title"] = next_title
    title_changed = previous_title != str(existing.get("title") or "")
    agent_changed = _json_fingerprint(previous_agent_messages) != _json_fingerprint(existing.get("agent_messages", []))

    if ui_changed or title_changed or agent_changed:
        existing["updated_at"] = _utc_now_iso()
        if ui_changed and existing.get("ui_messages"):
            existing["last_message_at"] = existing["updated_at"]

    record = _write_chat_record(existing)
    return record


def _rename_chat(chat_id: str, title: str) -> Dict[str, Any]:
    record = _load_chat_record(chat_id)
    next_title = str(title or "").strip() or "Новый чат"
    if next_title != str(record.get("title") or ""):
        record["title"] = next_title
        record["updated_at"] = _utc_now_iso()
    record["title_mode"] = TITLE_MODE_MANUAL
    return _write_chat_record(record)


def _delete_chat(chat_id: str) -> None:
    global active_chat_id

    path = _chat_file_path(chat_id)
    if not os.path.exists(path):
        raise HTTPException(status_code=404, detail="Chat not found")

    os.remove(path)
    shutil.rmtree(_chat_attachment_directory(chat_id), ignore_errors=True)
    if active_chat_id == _safe_chat_id(chat_id):
        active_chat_id = None


def _create_default_window_icon(icon_path: str) -> Optional[str]:
    try:
        canvas_size = 256
        triangle_margin_x = 44
        triangle_top_y = 56
        triangle_bottom_y = 212

        image = Image.new("RGBA", (canvas_size, canvas_size), (0, 0, 0, 0))
        draw = ImageDraw.Draw(image)
        draw.polygon(
            [
                (triangle_margin_x, triangle_top_y),
                (canvas_size - triangle_margin_x, triangle_top_y),
                (canvas_size // 2, triangle_bottom_y),
            ],
            fill=(0, 0, 0, 255),
        )
        image.save(icon_path, format="ICO", sizes=[(256, 256), (128, 128), (64, 64), (32, 32), (16, 16)])
        return icon_path
    except Exception:
        return None


def _ensure_window_icon() -> Optional[str]:
    if os.path.isfile(WINDOW_ICON_PATH):
        return WINDOW_ICON_PATH

    return _create_default_window_icon(WINDOW_ICON_PATH)


def _style_macos_titlebar(window) -> None:
    """Keep native macOS titlebar controls while matching Jarvis's black chrome."""
    if sys.platform != "darwin":
        return

    def apply_styles() -> None:
        try:
            from webview.platforms import cocoa

            native_window = getattr(window, "native", None)
            if native_window is None:
                return
            black = cocoa.AppKit.NSColor.blackColor()
            title_hidden = getattr(cocoa.AppKit, "NSWindowTitleHidden", 1)
            native_window.setTitleVisibility_(title_hidden)
            native_window.setBackgroundColor_(black)
            titlebar = native_window.contentView().superview().subviews().lastObject()
            if titlebar is not None and hasattr(titlebar, "setBackgroundColor_"):
                titlebar.setBackgroundColor_(black)
        except Exception as exc:
            print(f"[Startup] Не удалось применить чёрный цвет заголовка окна: {exc}")

    try:
        # AppKit разрешает менять окно только на main-потоке Cocoa.
        # Обработчик events.shown приходит из рабочего потока pywebview,
        # поэтому диспатчим через PyObjCTools.AppHelper (тот же приём, что
        # использует сам бэкенд webview.platforms.cocoa).
        from PyObjCTools import AppHelper

        AppHelper.callAfter(apply_styles)
    except Exception as exc:
        print(f"[Startup] Не удалось применить чёрный цвет заголовка окна: {exc}")


def _set_windows_app_id() -> None:
    if sys.platform == "darwin":
        # pywebview умеет показать окно, но не всегда активирует приложение
        # после сворачивания на macOS. System Events делает именно активацию.
        try:
            script = (
                'tell application "System Events"\n'
                f'    set target_process to first process whose unix id is {os.getpid()}\n'
                '    set frontmost of target_process to true\n'
                'end tell'
            )
            subprocess.run(
                ["osascript", "-e", script],
                check=False,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
                timeout=2.0,
            )
        except Exception:
            pass
        return

    if os.name != "nt":
        return

    try:
        ctypes = __import__("ctypes")
        ctypes.windll.shell32.SetCurrentProcessExplicitAppUserModelID("JarvisDesktop.BlackTriangle")
    except Exception:
        pass


def _offer_macos_desktop_shortcut() -> None:
    """Предложить создать приложение Jarvis на рабочем столе macOS."""
    if not IS_MACOS:
        return

    desktop_dir = Path.home() / "Desktop"
    shortcut_path = desktop_dir / "Jarvis.app"
    legacy_shortcut_path = desktop_dir / "Jarvis Desktop.command"
    if not desktop_dir.is_dir():
        return

    project_dir = Path(__file__).resolve().parent
    script_path = Path(__file__).resolve()
    # Не используем Path.resolve() для venv: он развернёт симлинк на системный
    # Python и тем самым отключит site-packages виртуального окружения.
    venv_python = project_dir / "venv" / "bin" / "python"
    python_path = venv_python if venv_python.is_file() else Path(sys.executable)
    launcher_contents = (
        "#!/bin/bash\n"
        f"cd -- {shlex.quote(str(project_dir))}\n"
        f"exec {shlex.quote(str(python_path))} {shlex.quote(str(script_path))}\n"
    )

    # Если старый ярлык уже был создан, мигрируем его без повторного вопроса.
    if not shortcut_path.exists() and not legacy_shortcut_path.exists():
        dialog_script = (
            'display dialog "Создать ярлык Jarvis на рабочем столе?\\n\\n'
            'Он будет запускать приложение напрямую через текущий venv." '
            'with title "Jarvis Desktop" '
            'buttons {"Позже", "Создать ярлык"} '
            'default button "Создать ярлык" cancel button "Позже"'
        )

        try:
            dialog = subprocess.run(
                ["osascript", "-e", dialog_script],
                capture_output=True,
                text=True,
                check=False,
            )
            if dialog.returncode != 0 or "Создать ярлык" not in dialog.stdout:
                return
        except Exception as exc:
            print(f"Не удалось показать предложение создать ярлык: {exc}", file=sys.stderr)
            return

    try:
        contents_dir = shortcut_path / "Contents"
        macos_dir = contents_dir / "MacOS"
        resources_dir = contents_dir / "Resources"
        macos_dir.mkdir(parents=True, exist_ok=True)
        resources_dir.mkdir(parents=True, exist_ok=True)

        launcher_path = macos_dir / "Jarvis"
        launcher_path.write_text(launcher_contents, encoding="utf-8")
        launcher_path.chmod(0o755)

        info_plist = """<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
    <key>CFBundleName</key><string>Jarvis</string>
    <key>CFBundleDisplayName</key><string>Jarvis</string>
    <key>CFBundleExecutable</key><string>Jarvis</string>
    <key>CFBundleIdentifier</key><string>com.jarvis.desktop</string>
    <key>CFBundlePackageType</key><string>APPL</string>
    <key>CFBundleIconFile</key><string>Jarvis.icns</string>
</dict>
</plist>
"""
        (contents_dir / "Info.plist").write_text(info_plist, encoding="utf-8")

        icon_path = resources_dir / "Jarvis.icns"
        if not icon_path.exists():
            with tempfile.TemporaryDirectory(prefix="jarvis-icon-") as temp_dir:
                iconset_dir = Path(temp_dir) / "Jarvis.iconset"
                iconset_dir.mkdir()
                if os.path.isfile(WINDOW_ICON_PATH):
                    icon_image = Image.open(WINDOW_ICON_PATH).convert("RGBA")
                else:
                    icon_image = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
                    ImageDraw.Draw(icon_image).polygon(
                        [(176, 224), (848, 224), (512, 848)], fill=(0, 0, 0, 255)
                    )
                sizes = (16, 32, 128, 256, 512)
                for size in sizes:
                    icon_image.resize((size, size), Image.Resampling.LANCZOS).save(
                        iconset_dir / f"icon_{size}x{size}.png"
                    )
                    icon_image.resize((size * 2, size * 2), Image.Resampling.LANCZOS).save(
                        iconset_dir / f"icon_{size}x{size}@2x.png"
                    )
                subprocess.run(
                    ["iconutil", "-c", "icns", "-o", str(icon_path), str(iconset_dir)],
                    check=False,
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                )

        # Удаляем только старый ярлык, созданный этой функцией.
        if legacy_shortcut_path.exists():
            legacy_contents = legacy_shortcut_path.read_text(encoding="utf-8", errors="ignore")
            if "jarvis_web_desktop.py" in legacy_contents:
                legacy_shortcut_path.unlink()
    except Exception as exc:
        # Создание ярлыка не должно мешать обычному запуску Jarvis.
        print(f"Не удалось создать ярлык на рабочем столе: {exc}", file=sys.stderr)


def _bring_window_to_front() -> None:
    global main_window

    window = main_window
    if window is None and webview is not None:
        try:
            window = webview.windows[0] if webview.windows else None
            main_window = window
        except Exception:
            window = None

    if window is not None:
        try:
            if hasattr(window, "restore"):
                window.restore()
        except Exception:
            pass

        try:
            if hasattr(window, "show"):
                window.show()
        except Exception:
            pass

        try:
            window.on_top = True

            def _drop_on_top():
                time.sleep(1.2)
                try:
                    window.on_top = False
                except Exception:
                    pass

            threading.Thread(target=_drop_on_top, daemon=True).start()
        except Exception:
            pass

    if os.name != "nt":
        return

    try:
        ctypes = __import__("ctypes")
        user32 = ctypes.windll.user32
        hwnd = user32.FindWindowW(None, WINDOW_TITLE)
        if hwnd:
            SW_RESTORE = 9
            HWND_TOPMOST = -1
            HWND_NOTOPMOST = -2
            SWP_NOMOVE = 0x0002
            SWP_NOSIZE = 0x0001
            SWP_SHOWWINDOW = 0x0040

            user32.ShowWindow(hwnd, SW_RESTORE)
            user32.SetWindowPos(hwnd, HWND_TOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW)
            user32.SetWindowPos(hwnd, HWND_NOTOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_SHOWWINDOW)
            user32.SetForegroundWindow(hwnd)
    except Exception:
        pass


def _speak_assistant_response_async(response_text: str):
    if not TTS.is_enabled():
        return

    paragraphs = [p.strip() for p in str(response_text or "").split("\n\n") if p.strip()]
    if not paragraphs:
        return

    def worker():
        with tts_lock:
            try:
                TTS.speak_paragraphs(paragraphs, context="ответ ассистента")
            except Exception:
                pass

    threading.Thread(target=worker, daemon=True).start()


def _extract_context_capacity() -> int:
    default_capacity = 18000

    # 1. Конфигурация активного пресета — источник истины для UI.
    # Runtime-агент может сохранить старый дефолт 32768 после смены пресета.
    try:
        config_status = config_manager.get_config_status()
        active_index = int(config_status.get("active_preset_index", 0) or 0)
        configured_presets = config_status.get("presets") or []
        if 0 <= active_index < len(configured_presets):
            configured_context = configured_presets[active_index].get("context_size")
            configured_context = int(configured_context or 0)
            if configured_context > 0:
                return configured_context
    except (TypeError, ValueError, AttributeError):
        pass

    # 2. Активный runtime-пресет — для MLX/optiq/mtplx тут лежит context_size.
    try:
        preset = desktop_app.get_selected_model_preset()
        context_size = int(preset.get("context_size") or 0)
        if context_size > 0:
            return context_size
    except Exception:
        pass

    # 2b. Fallback: agent уже знает свой context_size.
    try:
        agent_ctx = getattr(desktop_app.agent, "context_size", None)
        if isinstance(agent_ctx, int) and agent_ctx > 0:
            return agent_ctx
    except Exception:
        pass

    # 2. llama-server: /props и /slots.
    try:
        response = requests.get(f"{desktop_app.agent.base_url}/props", timeout=2)
        response.raise_for_status()
        data = response.json()

        if isinstance(data, dict):
            settings = data.get("default_generation_settings", {})
            n_ctx = settings.get("n_ctx")
            if isinstance(n_ctx, int) and n_ctx > 0:
                return n_ctx
    except Exception:
        pass

    try:
        response = requests.get(f"{desktop_app.agent.base_url}/slots", timeout=2)
        response.raise_for_status()
        data = response.json()
        slots = data.get("value") if isinstance(data, dict) else data
        if isinstance(slots, list):
            capacities = [slot.get("n_ctx") for slot in slots if isinstance(slot.get("n_ctx"), int)]
            if capacities:
                return max(capacities)
    except Exception:
        pass

    # 3. Резервный парсинг командной строки.
    try:
        preset = desktop_app.get_selected_model_preset()
        command = preset.get("command", "")
        for pattern in (
            r"(?:^|\s)-c\s+(\d+)",
            r"--max-context\s+(\d+)",
            r"--context-window\s+(\d+)",
            r"--max-seq-length\s+(\d+)",
        ):
            match = re.search(pattern, command)
            if match:
                return int(match.group(1))
    except Exception:
        pass

    return default_capacity


def _build_context_payload(*, query_tokenizer: bool = True) -> Dict[str, Any]:
    capacity = _extract_context_capacity()
    exact_usage = None
    agent = desktop_app.agent
    if query_tokenizer and getattr(agent, "_active_stream_response", None) is None:
        try:
            exact_usage = agent.get_exact_context_usage()
        except Exception:
            exact_usage = None
    elif (
        getattr(agent, "last_exact_context_fingerprint", None)
        and agent.last_exact_context_fingerprint == agent._context_history_fingerprint()
    ):
        cached_tokens = getattr(agent, "last_exact_context_tokens", None)
        if isinstance(cached_tokens, int) and cached_tokens >= 0:
            exact_usage = {
                "used": cached_tokens,
                "source": getattr(agent, "last_exact_context_source", "server_timings"),
            }

    exact_used = None
    if isinstance(exact_usage, dict):
        try:
            exact_used = max(0, int(exact_usage.get("used")))
        except (TypeError, ValueError):
            exact_used = None

    is_exact = exact_used is not None
    used = exact_used if is_exact else agent._estimate_prompt_tokens()
    free = max(capacity - used, 0)
    ratio = (used / capacity) if capacity else 0.0
    return {
        "ok": True,
        "used": used,
        "capacity": capacity,
        "free": free,
        "usage_ratio": ratio,
        "exact": is_exact,
        "source": exact_usage.get("source", "server_tokenizer") if is_exact else "local_estimate",
    }
def _image_file_to_data_url(path: Optional[str]) -> Optional[str]:
    if not path or not os.path.isfile(path):
        return None
    mime_type, _ = mimetypes.guess_type(path)
    if not mime_type or not mime_type.startswith("image/"):
        return None
    try:
        with open(path, "rb") as image_file:
            encoded = base64.b64encode(image_file.read()).decode("ascii")
        return f"data:{mime_type};base64,{encoded}"
    except Exception:
        return None


def _make_json_safe(value: Any) -> Any:
    if value is None or isinstance(value, (str, int, float, bool)):
        return value
    if isinstance(value, bytes):
        for encoding in ("utf-8", "cp1251", "cp866", "latin-1"):
            try:
                return value.decode(encoding)
            except Exception:
                continue
        return base64.b64encode(value).decode("ascii")
    if isinstance(value, dict):
        safe_dict: Dict[str, Any] = {}
        for key, item in value.items():
            safe_dict[str(key)] = _make_json_safe(item)
        return safe_dict
    if isinstance(value, (list, tuple, set)):
        return [_make_json_safe(item) for item in value]
    try:
        json.dumps(value, ensure_ascii=False)
        return value
    except TypeError:
        return str(value)


class WebStreamBridge:
    def __init__(self, chat_id=None, task="", phone_owner=None):
        self.chat_id = chat_id
        self.phone_owner = phone_owner
        self.phone_run_id = uuid.uuid4().hex
        self.phone_event_lock = threading.Lock()
        self.phone_events = []
        self.phone_sequence = 0
        self.phone_prompt = None
        self.phone_activity = {"task": task[:240], "phase": "starting"}
        self.events: "queue.Queue[Dict[str, Any]]" = queue.Queue()
        self.originals: Dict[str, Any] = {}
        self.had_output = False
        self.last_content = ""
        self.last_content_clean = ""
        self.attachments = []
        self.last_thinking = ""
        self.last_timings: Optional[Dict[str, Any]] = None
        self.tool_events: Dict[tuple, threading.Event] = {}
        self._tool_call_ids: Dict[tuple, str] = {}

    def push(self, event: str, **payload):
        push_start = time.time()
        if event == "final":
            content, paths = split_markup(payload.get("content") or "")
            clean, clean_paths = split_markup(payload.get("content_clean") or "")
            requested = paths or clean_paths
            if requested and self.chat_id:
                self.attachments = retain_files(_chat_attachment_directory(self.chat_id), requested)
                if len(self.attachments) < len(set(requested)):
                    content = f"{content.rstrip()}\n\nНекоторые вложения не удалось прикрепить.".strip()
            payload.update(content=content, content_clean=clean or content, attachments=self.attachments)
        if event == "user_prompt":
            self.phone_prompt = {"id": payload["prompt_id"], "question": str(payload["question"])[:1500]}
        elif event == "user_prompt_close":
            self.phone_prompt = None
        phase = {
            "prompt_progress": "prefill", "generation_start": "thinking", "thinking_delta": "thinking",
            "tool_call": "tool", "tool_call_start": "tool", "tool_result": "thinking",
            "content_delta": "answer", "context_compaction_start": "compaction",
            "context_compaction_phase": "compaction", "context_compaction_done": "thinking",
            "context_compaction_error": "thinking", "final": "finishing",
        }.get(event)
        if phase:
            activity = {"task": self.phone_activity["task"], "phase": phase}
            for name in ("processed", "total", "tokens"):
                if isinstance(payload.get(name), int):
                    activity[name] = payload[name]
            if phase == "tool":
                tool = str(payload.get("tool_name") or "")
                if re.fullmatch(r"[a-zA-Z0-9_]{1,70}", tool):
                    activity["tool"] = tool
            self.phone_activity = activity
        elif event == "generation_usage" and isinstance(payload.get("tokens"), int):
            self.phone_activity = {**self.phone_activity, "tokens": payload["tokens"]}
        if event == "content_delta":
            self.last_content = payload.get("content", self.last_content) or self.last_content
        elif event == "thinking_delta":
            self.last_thinking = payload.get("content", self.last_thinking) or self.last_thinking
        elif event == "thinking_block":
            self.last_thinking = payload.get("content", self.last_thinking) or self.last_thinking
        elif event == "final":
            self.last_content = payload["content"] if self.attachments else payload["content"] or self.last_content
            self.last_content_clean = payload["content_clean"] or self.last_content
            self.last_timings = payload.get("timings")
        if event in {"thinking_delta", "thinking_block", "content_delta", "tool_call", "tool_result", "final"}:
            self.had_output = True
        item = _make_json_safe({"event": event, **payload})
        if event in _PHONE_STREAM_EVENTS:
            with self.phone_event_lock:
                self.phone_sequence += 1
                if self.phone_events and self.phone_events[-1][1]["event"] == event and event in {
                    "thinking_delta", "content_delta", "generation_usage", "prompt_progress", "context_compaction_phase",
                }:
                    self.phone_events.pop()
                self.phone_events.append((self.phone_sequence, item))
        self.events.put(item)
        if event in {"content_delta", "thinking_delta"}:
            try:
                log_dir = Path(__file__).resolve().parent / "jarvis_logs"
                log_dir.mkdir(exist_ok=True)
                log_path = log_dir / "ui_perf_trace.jsonl"
                entry = {
                    "ts": push_start,
                    "event": "bridge_push",
                    "message_event": event,
                    "queue_size": self.events.qsize(),
                    "payload_chars": len(json.dumps(item, ensure_ascii=False)),
                    "push_ms": round((time.time() - push_start) * 1000, 3),
                }
                with open(log_path, "a", encoding="utf-8") as f:
                    f.write(json.dumps(entry, ensure_ascii=False, default=str) + "\n")
            except Exception:
                pass

    @contextmanager
    def patched(self):
        self.originals = {
            "start_streaming_thinking": UI.start_streaming_thinking,
            "update_streaming_thinking": UI.update_streaming_thinking,
            "finish_streaming_thinking": UI.finish_streaming_thinking,
            "print_streaming_thinking_block": UI.print_streaming_thinking_block,
            "start_streaming_response": UI.start_streaming_response,
            "update_streaming_response": UI.update_streaming_response,
            "finish_streaming_response": UI.finish_streaming_response,
            "print_tool_call": UI.print_tool_call,
            "print_tool_result": UI.print_tool_result,
            "start_streaming_tool_call": UI.start_streaming_tool_call,
            "update_streaming_tool_call": UI.update_streaming_tool_call,
            "finish_streaming_tool_call": UI.finish_streaming_tool_call,
            "cancel_streaming_tool_call": UI.cancel_streaming_tool_call,
            "print_agent_status": UI.print_agent_status,
            "print_prompt_progress": UI.print_prompt_progress,
            "print_decode_progress": UI.print_decode_progress,
            "print_generation_step": UI.print_generation_step,
            "print_status": UI.print_status,
            "print_error": UI.print_error,
            "print_separator": UI.print_separator,
            "print_plan_update": UI.print_plan_update,
            "anim_start": AnimationManager.start,
            "anim_start_bg": AnimationManager.start_bg,
            "anim_stop": AnimationManager.stop,
            "anim_stop_bg": AnimationManager.stop_bg,
            "anim_tick": AnimationManager.tick,
            "anim_is_running": AnimationManager.is_running,
        }

        def start_thinking():
            return {"buffer": ""}

        def update_thinking(state, chunk):
            state["buffer"] += chunk
            self.push("thinking_delta", delta=chunk, content=state["buffer"])

        def finish_thinking(state):
            return state.get("buffer", "") if state else ""

        def print_thinking_block(content):
            self.push("thinking_block", content=content)

        def start_response(title="Answer"):
            return {"buffer": "", "title": title}

        def update_response(state, chunk):
            state["buffer"] += chunk
            visible, _ = split_markup(state["buffer"], streaming=True)
            previous = state.get("visible", "")
            if visible != previous:
                state["visible"] = visible
                self.push("content_delta", delta=visible[len(previous):], content=visible)

        def finish_response(state):
            return state.get("buffer", "") if state else ""

        def print_prompt_progress(percent, processed=None, total=None, cached=None):
            self.push("prompt_progress", percent=percent, processed=processed, total=total, cached=cached)

        def print_decode_progress(percent):
            self.push("decode_progress", percent=int(percent))

        def tool_call(tool_name, args, iteration, tool_call_id=None):
            # Нормализуем iteration: если None, используем 0 как дефолт
            iter_val = iteration if iteration is not None else 0
            # Используем переданный tool_call_id (из streaming native tool_calls) или генерируем свой
            if not tool_call_id:
                tool_call_id = f"tool-{tool_name}-{iter_val}-{uuid.uuid4().hex[:8]}"
            key = (tool_name, iter_val)
            stop_event = threading.Event()
            self.tool_events[key] = stop_event
            self._tool_call_ids[key] = tool_call_id
            # Сохраняем текущий id для инструментов, которые хотят слать прогресс
            state.current_tool_call_id = tool_call_id
            print(f"[DEBUG] tool_call: {tool_name}, iteration={iter_val}, key={key}, tool_call_id={tool_call_id}", file=sys.stderr)
            # Форматируем args для отображения на фронтенде (как JSON если это dict/объект)
            try:
                if isinstance(args, (dict, list)):
                    formatted_args = json.dumps(args, ensure_ascii=False, indent=2)
                else:
                    formatted_args = str(args)
            except Exception:
                formatted_args = str(args)
            self.push("tool_call", tool_name=tool_name, args=args, args_formatted=formatted_args, iteration=iter_val, tool_call_id=tool_call_id)
            return stop_event

        def start_streaming_tool_call(tool_call_id, tool_name_hint=""):
            self.push("tool_call_start", tool_call_id=tool_call_id, tool_name=tool_name_hint)

        def update_streaming_tool_call(tool_call_id, tool_name, arguments_json):
            self.push("tool_call_delta", tool_call_id=tool_call_id, tool_name=tool_name, arguments_json=arguments_json)

        def finish_streaming_tool_call(tool_call_id, tool_name, arguments_json):
            self.push("tool_call_finish", tool_call_id=tool_call_id, tool_name=tool_name, arguments_json=arguments_json)

        def cancel_streaming_tool_call(tool_call_id, tool_name="", reason=""):
            self.push("tool_call_cancel", tool_call_id=tool_call_id, tool_name=tool_name or "tool", reason=reason or "cancelled")

        def tool_result(tool_name, result, iteration, stop_event=None):
            # Нормализуем iteration
            iter_val = iteration if iteration is not None else 0
            key = (tool_name, iter_val)

            print(f"[DEBUG] tool_result: {tool_name}, iteration={iter_val}, key={key}, stop_event_provided={stop_event is not None}", file=sys.stderr)

            # Попытка найти stop_event: сначала по точному ключу, потом по tool_name
            actual_key = key
            if stop_event is None:
                stop_event = self.tool_events.pop(key, None)
                if stop_event is None:
                    # Fallback: ищем по имени инструмента (на случай несовпадения iteration)
                    for k in list(self.tool_events.keys()):
                        if k[0] == tool_name:
                            actual_key = k
                            stop_event = self.tool_events.pop(k, None)
                            print(f"[DEBUG] tool_result: found event by fallback key {k}", file=sys.stderr)
                            break
            else:
                # execute_tool passes the event directly; remove the matching
                # registry entry too, otherwise stale events accumulate and can
                # be matched by a later tool call with the same name.
                self.tool_events.pop(key, None)

            # Получаем tool_call_id по тому же ключу (точному или fallback)
            tool_call_id = self._tool_call_ids.pop(actual_key, None)
            if tool_call_id is None:
                # Fallback: ищем по tool_name
                for k in list(self._tool_call_ids.keys()):
                    if k[0] == tool_name:
                        actual_key = k
                        tool_call_id = self._tool_call_ids.pop(k, None)
                        break
                if tool_call_id:
                    print(f"[DEBUG] tool_result: found tool_call_id by fallback key {actual_key}", file=sys.stderr)

            if stop_event:
                stop_event.set()
                print(f"[DEBUG] tool_result: stop_event.set() called", file=sys.stderr)
            else:
                print(f"[DEBUG] tool_result: WARNING - stop_event not found for key {key}", file=sys.stderr)

            # Сбрасываем текущий id инструмента
            state.current_tool_call_id = None

            # Корректная обработка result: может быть dict или объект с атрибутами
            if isinstance(result, dict):
                success = bool(result.get("success", False))
                data = result.get("data")
                error = result.get("error")
            else:
                success = bool(getattr(result, "success", False))
                data = getattr(result, "data", None)
                error = getattr(result, "error", None)

            result_images: List[str] = []
            preview_error = None
            if success and isinstance(data, dict):
                data_path = data.get("path")
                if data_path and isinstance(data_path, str):
                    preview_image = _image_file_to_data_url(data_path)
                    if preview_image:
                        result_images.append(preview_image)
                    else:
                        mime_type, _ = mimetypes.guess_type(data_path)
                        if mime_type and mime_type.startswith("image/"):
                            preview_error = f"Preview unavailable: could not read image file {data_path}"

            # Отправляем событие на фронтенд
            self.push(
                "tool_result",
                tool_name=tool_name,
                iteration=iter_val,
                tool_call_id=tool_call_id,
                success=success and (not preview_error or bool(result_images)),
                data=data,
                error=error or preview_error,
                images=result_images,
            )
            print(f"[DEBUG] tool_result: pushed event, success={success}, tool_call_id={tool_call_id}", file=sys.stderr)

        def agent_status(iteration, max_iterations):
            self.push("agent_status", iteration=iteration, max_iterations=max_iterations)

        def status(message, status_type="info"):
            self.push("status", message=message, status_type=status_type)

        def error(message):
            self.push("error", message=message)

        def plan_update(plan):
            self.push("plan_update", plan=plan or None)

        UI.start_streaming_thinking = staticmethod(start_thinking)
        UI.update_streaming_thinking = staticmethod(update_thinking)
        UI.finish_streaming_thinking = staticmethod(finish_thinking)
        UI.print_streaming_thinking_block = staticmethod(print_thinking_block)
        UI.start_streaming_response = staticmethod(start_response)
        UI.update_streaming_response = staticmethod(update_response)
        UI.finish_streaming_response = staticmethod(finish_response)
        UI.print_tool_call = staticmethod(tool_call)
        UI.print_tool_result = staticmethod(tool_result)
        UI.start_streaming_tool_call = staticmethod(start_streaming_tool_call)
        UI.update_streaming_tool_call = staticmethod(update_streaming_tool_call)
        UI.finish_streaming_tool_call = staticmethod(finish_streaming_tool_call)
        UI.print_agent_status = staticmethod(agent_status)
        UI.print_prompt_progress = staticmethod(print_prompt_progress)
        UI.print_decode_progress = staticmethod(print_decode_progress)
        UI.print_generation_step = staticmethod(
            lambda tokens=None: self.push("generation_start" if tokens is None else "generation_usage", tokens=tokens)
        )
        UI.print_status = staticmethod(status)
        UI.print_error = staticmethod(error)
        UI.print_separator = staticmethod(lambda style="double": None)
        UI.print_plan_update = staticmethod(plan_update)

        AnimationManager.start = classmethod(lambda cls, *args, **kwargs: None)
        AnimationManager.start_bg = classmethod(lambda cls, *args, **kwargs: None)
        AnimationManager.stop = classmethod(lambda cls, *args, **kwargs: None)
        AnimationManager.stop_bg = classmethod(lambda cls, *args, **kwargs: None)
        AnimationManager.tick = classmethod(lambda cls, *args, **kwargs: None)
        AnimationManager.is_running = classmethod(lambda cls: False)

        try:
            yield self
        finally:
            UI.start_streaming_thinking = self.originals["start_streaming_thinking"]
            UI.update_streaming_thinking = self.originals["update_streaming_thinking"]
            UI.finish_streaming_thinking = self.originals["finish_streaming_thinking"]
            UI.print_streaming_thinking_block = self.originals["print_streaming_thinking_block"]
            UI.start_streaming_response = self.originals["start_streaming_response"]
            UI.update_streaming_response = self.originals["update_streaming_response"]
            UI.finish_streaming_response = self.originals["finish_streaming_response"]
            UI.print_tool_call = self.originals["print_tool_call"]
            UI.print_tool_result = self.originals["print_tool_result"]
            UI.start_streaming_tool_call = self.originals["start_streaming_tool_call"]
            UI.update_streaming_tool_call = self.originals["update_streaming_tool_call"]
            UI.finish_streaming_tool_call = self.originals["finish_streaming_tool_call"]
            UI.cancel_streaming_tool_call = self.originals["cancel_streaming_tool_call"]
            UI.print_agent_status = self.originals["print_agent_status"]
            UI.print_prompt_progress = self.originals["print_prompt_progress"]
            UI.print_decode_progress = self.originals["print_decode_progress"]
            UI.print_generation_step = self.originals["print_generation_step"]
            UI.print_status = self.originals["print_status"]
            UI.print_error = self.originals["print_error"]
            UI.print_separator = self.originals["print_separator"]
            UI.print_plan_update = self.originals["print_plan_update"]
            AnimationManager.start = self.originals["anim_start"]
            AnimationManager.start_bg = self.originals["anim_start_bg"]
            AnimationManager.stop = self.originals["anim_stop"]
            AnimationManager.stop_bg = self.originals["anim_stop_bg"]
            AnimationManager.tick = self.originals["anim_tick"]
            AnimationManager.is_running = self.originals["anim_is_running"]


@app.get("/")
def root():
    index_path = os.path.join(STATIC_DIR, "index.html")
    try:
        with open(index_path, "r", encoding="utf-8") as f:
            html = f.read()
    except Exception:
        return FileResponse(index_path)
    # Подставляем случайный API-токен для фронтенда
    html = html.replace('{{API_TOKEN}}', API_TOKEN)
    # Единая версия статики и шаблона, чтобы кеш не смешивал разные версии интерфейса.
    try:
        _ver = int(max(
            os.path.getmtime(os.path.join(BASE_DIR, "app.css")),
            os.path.getmtime(os.path.join(BASE_DIR, "app.js")),
            os.path.getmtime(index_path),
        ))
    except OSError:
        _ver = 0
    html = html.replace('{{ASSET_VERSION}}', str(_ver))
    return HTMLResponse(content=html)


def _selected_preset_payload() -> Dict[str, Any]:
    try:
        preset = desktop_app.get_selected_model_preset()
        return {
            "selected_model_key": desktop_app.selected_model_key,
            "selected_model_label": preset["label"],
            "selected_model_description": preset["description"],
            "selected_model_supports_images": bool(preset.get("supports_images", False)),
        }
    except Exception:
        return {
            "selected_model_key": None,
            "selected_model_label": None,
            "selected_model_description": None,
            "selected_model_supports_images": False,
        }


@app.get("/api/config")
def api_config_status():
    return {"ok": True, **config_manager.get_config_status()}


@app.post("/api/config/presets")
def api_create_preset(request: PresetCreateRequest):
    try:
        status = config_manager.add_preset(request.model_dump(), make_active=request.make_active)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    reload_llama_server_presets()
    active_index = status.get("active_preset_index", 0)
    desktop_app.selected_model_key = f"preset_{active_index}"
    desktop_app._sync_agent_base_url()
    _update_agent_tools_from_status(status)
    return {"ok": True, **status}


@app.post("/api/config/presets/select")
def api_select_preset(request: PresetSelectRequest):
    try:
        status = config_manager.select_preset_index(request.preset_index)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    reload_llama_server_presets()
    desktop_app.selected_model_key = f"preset_{request.preset_index}"
    desktop_app._sync_agent_base_url()
    _update_agent_tools_from_status(status)
    return {"ok": True, **status}


@app.post("/api/config/presets/delete")
def api_delete_preset(request: PresetDeleteRequest):
    try:
        status = config_manager.delete_preset_index(request.preset_index)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    reload_llama_server_presets()
    if status.get("active_preset_key"):
        desktop_app.selected_model_key = status["active_preset_key"]
        desktop_app._sync_agent_base_url()
    _update_agent_tools_from_status(status)
    return {"ok": True, **status}


@app.post("/api/config/presets/tools")
def api_update_preset_tools(request: PresetToolsRequest):
    try:
        status = config_manager.update_preset_tools(request.preset_index, request.enabled_tools)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error

    reload_llama_server_presets()
    if status.get("active_preset_key"):
        desktop_app.selected_model_key = status["active_preset_key"]
    _update_agent_tools_from_status(status)
    return {"ok": True, **status}


@app.get("/api/tools")
def api_tools():
    tools = []
    for tool in TOOLS_DEFINITION:
        function_data = tool.get("function", {})
        tools.append({
            "name": function_data.get("name", ""),
            "description": function_data.get("description", ""),
            "multimodal": function_data.get("name", "") in MULTIMODAL_TOOL_NAMES,
        })
    return {"ok": True, "tools": tools}


@app.get("/api/background-tasks")
def api_background_tasks():
    result = list_background_tasks()
    return {"ok": result.success, **(result.data or {}), "error": result.error}


@app.get("/api/active-plan")
def api_active_plan():
    agent = desktop_app.agent
    return {
        "ok": True,
        "active_plan": agent.active_plan,
        "working_directory": agent.working_directory,
    }


@app.post("/api/background-tasks/stop")
def api_stop_background_task(request: BackgroundTaskStopRequest):
    result = stop_background_task(task_id=request.task_id, pid=request.pid)
    if not result.success:
        raise HTTPException(status_code=404, detail=result.error or "Background task not found")
    return {"ok": True, **(result.data or {})}


@app.get("/api/health")
def api_health():
    preset_info = _selected_preset_payload()
    current_voice = _get_voice_state()
    current_asr = _get_selected_asr_backend()
    return {
        "ok": True,
        "llama_server_online": desktop_app.agent.check_health(),
        "needs_setup": config_manager.needs_setup(),
        **preset_info,
        "tts_available": bool(TTS.is_available()),
        "tts_enabled": bool(TTS.is_enabled()),
        "tts_model_loaded": bool(TTS.is_model_loaded()),
        "tts_device": TTS.get_device(),
        "tts_disable_locked": bool(getattr(desktop_app, "tts_disable_locked", False)),
        "voice_available": bool(current_voice.get("available", False)),
        "voice_enabled": bool(current_voice.get("enabled", False)),
        "voice_listening": bool(current_voice.get("listening", False)),
        "voice_wake_word": current_voice.get("wake_word", WAKE_WORD),
        "voice_backend_key": current_asr.get("key", DEFAULT_TRANSCRIPTION_BACKEND_KEY),
        "voice_backend_label": current_asr.get("label", "Vosk Small RU"),
        "voice_backend_description": current_asr.get("description", ""),
        "voice_backend_available": bool(current_asr.get("available", False)),
        "voice_backend_reason": current_asr.get("reason", ""),
        "active_chat_id": active_chat_id,
        "app_mode": fast_mode_state.get("mode", "usual"),
        "fast_mode_active": bool(fast_mode_state.get("active", False)),
    }


@app.get("/api/fast/state")
def api_fast_state():
    with fast_mode_lock:
        return {"ok": True, **dict(fast_mode_state)}


@app.post("/api/mode")
def api_set_app_mode(request: AppModeRequest):
    mode = str(request.mode or "").strip().lower()
    if mode == "fast":
        try:
            return {"ok": True, **_start_fast_mode()}
        except Exception as exc:
            raise HTTPException(status_code=409, detail=str(exc))
    if mode == "usual":
        return {"ok": True, **_stop_fast_mode("usual")}
    if mode in {"menu", "start"}:
        return {"ok": True, **_stop_fast_mode("menu")}
    raise HTTPException(status_code=400, detail="Неизвестный режим приложения")


@app.get("/api/system-check")
def api_system_check():
    """Вернуть список системных проблем и недостающих разрешений."""
    return {
        "ok": True,
        "issues": _run_system_checks(),
        "is_macos": IS_MACOS,
    }


@app.post("/api/system-check/fix")
def api_system_check_fix(request: SystemCheckFixRequest):
    """Открыть нужное системное окно или страницу настройки."""
    destinations = {
        "hf_token_missing": "https://huggingface.co/settings/tokens",
        "macos_accessibility": "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility",
        "macos_screen_recording": "x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture",
    }
    destination = destinations.get(request.issue_id)
    if not destination:
        raise HTTPException(status_code=404, detail="Unknown system check issue")

    if request.issue_id == "macos_accessibility":
        _request_macos_accessibility()
    elif request.issue_id == "macos_screen_recording":
        _request_macos_screen_recording()

    try:
        if IS_MACOS:
            subprocess.Popen(["open", destination])
        else:
            webbrowser.open(destination)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Не удалось открыть настройки: {exc}") from exc
    return {"ok": True}


@app.get("/api/chats")
def api_list_chats():
    return {
        "ok": True,
        "chats": _list_chat_summaries(),
        "active_chat_id": active_chat_id,
    }


@app.post("/api/chats")
def api_create_chat(request: CreateChatRequest):
    record = _create_chat_record(request.title)
    return {
        "ok": True,
        "chat": _chat_summary(record),
        "active_chat_id": record["id"],
    }


@app.get("/api/chats/{chat_id}")
def api_get_chat(chat_id: str):
    with active_stream_lock:
        busy = active_stream_bridge is not None
    record = _load_chat_record(chat_id) if busy else _activate_chat(chat_id)
    return {
        "ok": True,
        "chat": {
            **_chat_summary(record),
            "ui_messages": record.get("ui_messages", []),
            "phone_revision": phone_chat_updates.get(chat_id),
        },
        "active_chat_id": record["id"],
    }


@app.patch("/api/chats/{chat_id}")
def api_rename_chat(chat_id: str, request: RenameChatRequest):
    record = _rename_chat(chat_id, request.title)
    return {
        "ok": True,
        "chat": _chat_summary(record),
        "active_chat_id": active_chat_id,
    }


@app.delete("/api/chats/{chat_id}")
def api_delete_chat(chat_id: str):
    _delete_chat(chat_id)
    return {
        "ok": True,
        "deleted_chat_id": _safe_chat_id(chat_id),
        "active_chat_id": active_chat_id,
    }


@app.put("/api/chats/{chat_id}/state")
def api_save_chat_state(chat_id: str, request: ChatStateRequest):
    with active_stream_lock:
        bridge = active_stream_bridge
        if bridge and bridge.phone_owner and bridge.chat_id == chat_id:
            raise HTTPException(status_code=409, detail="Чат открыт в активной задаче с телефона.")
        if phone_chat_updates.get(chat_id) != request.phone_revision:
            raise HTTPException(status_code=409, detail="Чат обновился с телефона.")
    with chat_lock:
        if phone_chat_updates.get(chat_id) != request.phone_revision:
            raise HTTPException(status_code=409, detail="Чат обновился с телефона.")
        record = _save_chat_state(chat_id, ui_messages=request.ui_messages, title=request.title)
    return {
        "ok": True,
        "chat": _chat_summary(record),
        "active_chat_id": record["id"],
    }


@app.get("/api/chats/{chat_id}/attachments/{attachment_id}")
def api_read_chat_attachment(chat_id: str, attachment_id: str, offset: int = 0):
    return _chat_attachment_chunk(chat_id, attachment_id, offset)


@app.post("/api/chats/{chat_id}/attachments/{attachment_id}/open")
def api_open_chat_attachment(chat_id: str, attachment_id: str, request: Request):
    _require_local_phone_settings(request)
    file = _chat_attachment_path(chat_id, attachment_id)
    try:
        if IS_MACOS:
            subprocess.run(["open", str(file)], check=True, timeout=15, capture_output=True)
        elif sys.platform == "win32":
            os.startfile(str(file))
        else:
            subprocess.run(["xdg-open", str(file)], check=True, timeout=15, capture_output=True)
    except (OSError, subprocess.SubprocessError) as error:
        raise HTTPException(409, "Не удалось открыть файл в системе.") from error
    return {"ok": True}


@app.post("/api/chats/{chat_id}/edit-message")
def api_edit_message(chat_id: str, request: EditMessageRequest):
    chat_id = _safe_chat_id(chat_id)

    with active_stream_lock:
        if active_stream_bridge is not None:
            raise HTTPException(status_code=409, detail="Generation is in progress. Please stop it first.")

    record = _load_chat_record(chat_id)
    ui_messages = list(record.get("ui_messages") or [])

    if request.message_index >= len(ui_messages):
        raise HTTPException(status_code=400, detail="Invalid message index")

    target = ui_messages[request.message_index]
    if str(target.get("role") or "").lower() != "user":
        raise HTTPException(status_code=400, detail="Only user messages can be edited")

    new_text = request.new_text.strip()
    if not new_text:
        raise HTTPException(status_code=400, detail="Message text cannot be empty")

    target["body"] = new_text
    ui_messages = ui_messages[: request.message_index + 1]

    _activate_chat(chat_id)
    desktop_app.agent.messages = _rebuild_agent_messages_from_ui(ui_messages, stop_before_index=request.message_index)
    desktop_app.agent.active_plan = None
    desktop_app.agent.refresh_system_prompt()
    desktop_app.agent._invalidate_context_usage()

    record = _save_chat_state(chat_id, ui_messages=ui_messages)
    return {
        "ok": True,
        "chat": _chat_summary(record),
        "active_chat_id": record["id"],
    }


@app.post("/api/chats/{chat_id}/summarize")
def api_summarize_chat(chat_id: str, request: SummarizeChatRequest):
    mode = str(request.mode or "").strip().lower()
    if mode not in {"smart", "llm"}:
        raise HTTPException(status_code=400, detail="Режим должен быть smart или llm.")
    chat_id = _safe_chat_id(chat_id)
    with active_stream_lock:
        if active_stream_bridge is not None:
            raise HTTPException(status_code=409, detail="Дождитесь завершения текущего ответа.")

    if mode == "llm" and not desktop_app.agent.check_health():
        raise HTTPException(status_code=503, detail="LLM server is offline. Start a model first.")

    with chat_lock:
        previous_chat_id = active_chat_id
        _activate_chat(chat_id)
        try:
            result = _compact_chat_context(
                chat_id,
                keep_last_n=request.keep_last_n,
                max_summary_tokens=request.max_summary_tokens,
                mode=mode,
            )
            if not result.get("ok"):
                reason = result.get("reason") or "Не удалось сжать контекст."
                if reason == "Nothing to summarize":
                    raise HTTPException(status_code=400, detail="В чате пока нет старых сообщений для сжатия.")
                raise HTTPException(status_code=502, detail=reason)
            record = _save_chat_state(chat_id, ui_messages=[
                *result["record"].get("ui_messages", []),
                {"role": "compaction", "outcome": "algorithm" if mode == "smart" else "done"},
            ])
        finally:
            if previous_chat_id and previous_chat_id != chat_id:
                _activate_chat(previous_chat_id)
    return {
        "ok": True,
        "summary": result["summary"],
        "mode": result.get("mode", mode),
        "chat": _chat_summary(record),
        "active_chat_id": active_chat_id,
    }



@app.get("/api/settings/compaction")
def api_get_compaction_settings():
    config = config_manager.read_config() or {}
    mode = str(config.get("compaction_mode") or "smart").lower()
    if mode not in {"smart", "llm"}:
        mode = "smart"
    return {"ok": True, "mode": mode}


@app.post("/api/settings/compaction")
def api_set_compaction_settings(request: CompactionSettingsRequest):
    mode = str(request.mode or "").strip().lower()
    if mode not in {"smart", "llm"}:
        raise HTTPException(status_code=400, detail="Режим должен быть smart или llm.")
    config = config_manager.read_config() or config_manager.default_config()
    config["compaction_mode"] = mode
    config_manager.write_config(config)
    return {"ok": True, "mode": mode}


@app.get("/api/models")
def api_models():
    models = []
    for key, preset in desktop_app.get_model_presets().items():
        models.append({
            "key": key,
            "label": preset["label"],
            "description": preset["description"],
            "supports_images": bool(preset.get("supports_images", False)),
            "selected": key == desktop_app.selected_model_key,
            "config_index": preset.get("config_index"),
            "backend": preset.get("backend", "llama-server"),
        })
    return {"models": models}


@app.get("/api/models/local")
def api_local_models():
    """Вернуть список локальных MLX/HF моделей для автообнаружения."""
    try:
        from jarvis_mlx.discovery import discover_models
        models = [{"path": str(m), "name": m.name} for m in discover_models()]
        return {"ok": True, "models": models}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.get("/api/config/preset-options")
def api_preset_options():
    """Автоматически найти сервер llama.cpp и локальные GGUF-модели."""
    try:
        return {
            "ok": True,
            "llama_server": config_manager.find_llama_server(),
            "models": config_manager.discover_gguf_models(),
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


@app.post("/api/models/download")
def api_download_model(request: DownloadModelRequest):
    """Скачать модель с HuggingFace с прогрессом через SSE."""
    import json
    from fastapi.responses import StreamingResponse
    from jarvis_mlx.downloader import download_model

    repo_id = request.repo_id.strip()
    if not repo_id:
        raise HTTPException(status_code=400, detail="repo_id не указан")

    local_dir = request.local_dir.strip() or None

    def event_stream():
        def progress_cb(message, downloaded, total, percent, speed, eta):
            chunk = {
                "type": "progress",
                "message": message,
                "downloaded": downloaded,
                "total": total,
                "percent": percent,
                "speed": speed,
                "eta": eta,
            }
            yield f"data: {json.dumps(chunk)}\n\n"

        try:
            path = download_model(repo_id, local_dir=local_dir, progress_callback=progress_cb, hf_token=request.hf_token)
            yield f"data: {json.dumps({'type': 'done', 'path': path})}\n\n"
        except Exception as exc:
            yield f"data: {json.dumps({'type': 'error', 'error': str(exc)})}\n\n"

    return StreamingResponse(event_stream(), media_type="text/event-stream")


@app.get("/api/asr/backends")
def api_asr_backends():
    return {"backends": desktop_app.get_voice_backend_options()}


@app.get("/api/context")
def api_context():
    if not desktop_app.agent.check_health():
        return {
            "ok": False,
            "used": 0,
            "capacity": _extract_context_capacity(),
            "free": 0,
            "usage_ratio": 0.0,
            "source": "offline",
        }

    return _build_context_payload()


@app.get("/api/benchmark")
def api_benchmark(prompt: str = "Explain quantum computing in simple terms.", max_tokens: int = 128):
    """Простой бенчмарк скорости генерации активного LLM-сервера.

    Отправляет минимальный chat-запрос и замеряет время до первого токена
    и скорость decode. Помогает отделить проблемы Jarvis от проблем сервера.
    """
    if not desktop_app.agent.check_health():
        raise HTTPException(status_code=503, detail="LLM server offline")

    base_url = desktop_app.agent.base_url
    api_url = f"{base_url}/v1/chat/completions"
    payload: Dict[str, Any] = {
        "messages": [
            {"role": "system", "content": "You are a helpful assistant."},
            {"role": "user", "content": prompt},
        ],
        "max_tokens": max(1, min(int(max_tokens), 1024)),
        "temperature": 0.7,
        "top_p": 0.9,
        "stream": True,
        "stream_options": {"include_usage": True},
    }

    # Для MLX/OptiQ убираем stream_options, т.к. многие сборки его не принимают.
    backend = getattr(desktop_app.agent, "backend", "llama-server")
    if backend in {"mlx-vlm", "mlx-optiq", "mtplx"}:
        payload.pop("stream_options", None)

    start = time.time()
    first_token_time: Optional[float] = None
    token_count = 0
    finish_reason: Optional[str] = None
    timings: Optional[Dict[str, Any]] = None
    usage: Optional[Dict[str, Any]] = None

    try:
        response = requests.post(api_url, json=payload, stream=True, timeout=(10, 120))
        response.raise_for_status()
        for raw_line in response.iter_lines():
            if not raw_line:
                continue
            try:
                line = raw_line.decode("utf-8").strip()
            except UnicodeDecodeError:
                continue
            if not line.startswith("data:"):
                continue
            data_str = line[5:].strip()
            if not data_str or data_str == "[DONE]":
                break
            try:
                event = json.loads(data_str)
            except json.JSONDecodeError:
                continue
            if isinstance(event.get("timings"), dict):
                timings = event["timings"]
            if isinstance(event.get("usage"), dict):
                usage = event["usage"]
            choice = (event.get("choices") or [{}])[0]
            delta = choice.get("delta") or {}
            if delta.get("content") or delta.get("reasoning_content") or delta.get("reasoning"):
                if first_token_time is None:
                    first_token_time = time.time()
                token_count += 1
            finish_reason = choice.get("finish_reason") or finish_reason
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Benchmark failed: {exc}") from exc

    end = time.time()
    prefill_ms = (first_token_time - start) * 1000.0 if first_token_time else None
    decode_ms = (end - first_token_time) * 1000.0 if first_token_time else (end - start) * 1000.0
    decode_tokens = token_count if token_count > 0 else (usage.get("completion_tokens") if usage else 0)
    decode_tps = decode_tokens / (decode_ms / 1000.0) if decode_ms and decode_tokens else 0.0

    return {
        "ok": True,
        "backend": backend,
        "api_url": api_url,
        "total_seconds": round(end - start, 2),
        "prefill_ms": round(prefill_ms, 1) if prefill_ms else None,
        "decode_tokens": decode_tokens,
        "decode_tps": round(decode_tps, 1),
        "finish_reason": finish_reason,
        "server_timings": timings,
        "server_usage": usage,
    }


def _update_model_start_state(phase: str, message: str, *, error: str = "", error_detail: str = "") -> None:
    step_by_phase = {"validating": 0, "starting": 1, "loading": 2, "checking": 3, "ready": 3}
    with model_start_lock:
        current_step = model_start_state.get("step", 0)
        model_start_state.update(
            ok=True,
            active=phase not in {"ready", "error"},
            phase=phase,
            step=step_by_phase.get(phase, current_step),
            message=str(message or ""),
            error=str(error or ""),
            error_detail=str(error_detail or ""),
        )


def _run_model_start(model_key: str) -> None:
    def on_progress(phase: str, message: str) -> None:
        if phase == "error":
            lines = str(message or "Не удалось запустить модель.").splitlines()
            summary = lines[0] if lines else "Не удалось запустить модель."
            details = "\n".join(lines[1:]).strip()
            _update_model_start_state("error", "Запуск остановлен из-за ошибки.", error=summary, error_detail=details)
        else:
            _update_model_start_state(phase, message)

    try:
        started = desktop_app.start_selected_llama_server(model_key, progress_callback=on_progress)
        if started:
            with model_start_lock:
                label = model_start_state.get("message") or "Модель готова к работе."
            _update_model_start_state("ready", label)
        else:
            with model_start_lock:
                already_failed = model_start_state.get("phase") == "error"
            if not already_failed:
                log_path = os.path.join(BASE_DIR, "llama_server.log")
                log_tail = desktop_app._read_llama_server_log_tail(log_path)
                _update_model_start_state(
                    "error",
                    "Не удалось запустить сервер модели.",
                    error="Сервер не перешёл в состояние готовности.",
                    error_detail=f"Лог: {log_path}\n{log_tail}",
                )
    except Exception as exc:
        _update_model_start_state(
            "error",
            "Запуск остановлен из-за ошибки.",
            error=f"Не удалось запустить модель: {exc}",
        )


@app.get("/api/server/start/status")
def api_model_start_status():
    with model_start_lock:
        return dict(model_start_state)


@app.post("/api/server/start")
def api_start_model(request: StartModelRequest):
    if request.model_key not in desktop_app.get_model_presets():
        raise HTTPException(status_code=400, detail="Unknown model preset")
    preset = desktop_app.get_model_presets().get(request.model_key) or {}

    with model_start_lock:
        if model_start_state.get("active"):
            if model_start_state.get("model_key") == request.model_key:
                return dict(model_start_state)
            raise HTTPException(status_code=409, detail="Другая модель уже запускается.")
        model_start_state.update({
            "ok": True,
            "active": True,
            "model_key": request.model_key,
            "phase": "validating",
            "step": 0,
            "message": f"Проверяю настройки пресета «{preset.get('label', request.model_key)}»…",
            "error": "",
            "error_detail": "",
        })

    config_index = preset.get("config_index")
    if config_index is not None:
        try:
            config_manager.select_preset_index(int(config_index))
            reload_llama_server_presets()
            desktop_app._sync_agent_base_url()
        except ValueError:
            pass
        except Exception as exc:
            _update_model_start_state("error", "Не удалось подготовить пресет.", error=str(exc))
            raise HTTPException(status_code=500, detail=f"Не удалось подготовить пресет: {exc}") from exc
    threading.Thread(
        target=_run_model_start,
        args=(request.model_key,),
        daemon=True,
        name="JarvisModelStart",
    ).start()
    return {
        "ok": True,
        "starting": True,
        "model_key": request.model_key,
        "selected_model_label": preset.get("label", request.model_key),
    }





@app.post("/api/settings/tts")
def api_set_tts(request: TTSSettingsRequest):
    if not TTS.is_available():
        raise HTTPException(status_code=503, detail="Supertonic недоступен в этой сборке.")

    enabled = bool(request.enabled)
    if not enabled and bool(getattr(desktop_app, "tts_disable_locked", False)):
        raise HTTPException(status_code=409, detail="Перезапустите приложение для отключения озвучки.")

    with tts_lock:
        ok = TTS.load_model() if enabled else TTS.unload_model()

    if not ok:
        action = "загрузить" if enabled else "выгрузить"
        raise HTTPException(status_code=500, detail=f"Не удалось {action} модель озвучки.")

    if enabled:
        desktop_app.tts_disable_locked = True

    return {
        "ok": True,
        "tts_available": bool(TTS.is_available()),
        "tts_enabled": bool(TTS.is_enabled()),
        "tts_model_loaded": bool(TTS.is_model_loaded()),
        "tts_device": TTS.get_device(),
        "tts_disable_locked": bool(getattr(desktop_app, "tts_disable_locked", False)),
    }


def _web_search_settings_payload() -> Dict[str, Any]:
    from jarvis_tools.web_search_settings import get_brave_search_settings, mask_api_key

    enabled, api_key = get_brave_search_settings()
    return {
        "brave": {
            "enabled": enabled,
            "configured": bool(api_key),
            "api_key_masked": mask_api_key(api_key) if api_key else "",
        },
    }


@lru_cache(maxsize=1)
def _phone_chat_summaries(directory, files):
    return _list_chat_summaries()


def _phone_desktop_snapshot(chat_id, revision, owner=None):
    """Read a bounded mobile projection without activating or editing desktop chats."""
    with active_stream_lock:
        bridge = active_stream_bridge
    working_chat = bridge.chat_id if bridge else None
    chats = _phone_chat_list()
    summaries = [{"id": chat["id"], "title": str(chat["title"])[:100]} for chat in chats[:30]]
    if working_chat and all(chat["id"] != working_chat for chat in summaries):
        active = next((chat for chat in chats if chat["id"] == working_chat), None)
        if active:
            summaries.insert(0, {"id": active["id"], "title": str(active["title"])[:100]})
    result = {"chats": summaries, "working_chat": working_chat, "busy": bridge is not None, "activity": bridge.phone_activity if bridge else None}
    if chat_id == "":
        chat_id = working_chat or active_chat_id or (summaries[0]["id"] if summaries else None)
    if not chat_id or not isinstance(chat_id, str) or not re.fullmatch(r"[A-Za-z0-9_-]{6,64}", chat_id):
        return result

    path = _chat_file_path(chat_id)
    try:
        stamp = str(os.stat(path).st_mtime_ns)
        summary = next((chat for chat in summaries if chat["id"] == chat_id), None)
        record = _load_chat_record(chat_id) if revision != stamp or summary is None else None
    except (OSError, ValueError, HTTPException):
        return result
    result.update({"chat_id": chat_id, "revision": stamp, "title": str((record or summary)["title"])[:100]})
    if revision != stamp:
        messages = []
        total = 0
        for entry in reversed(record["ui_messages"]):
            role = entry.get("role")
            if role not in {"user", "assistant", "compaction"}:
                continue
            content = "Контекст сжат" if role == "compaction" else str(entry.get("body") or "")
            if not content:
                continue
            if len(content) > 1600:
                content = content[:1600] + "…"
            size = len(json.dumps(content, ensure_ascii=False).encode("utf-8"))
            if total + size > 7200 or len(messages) >= 24:
                break
            total += size
            messages.append({"role": role, "text": content})
        result["messages"] = list(reversed(messages))
    if chat_id == active_chat_id:
        usage = _build_context_payload(query_tokenizer=False)
        result["context"] = {key: usage[key] for key in ("used", "capacity", "free", "exact")}
        plan = desktop_app.agent.active_plan
    else:
        plan = None
    if isinstance(plan, dict) and isinstance(plan.get("steps"), list):
        steps = [
            {"text": str(step.get("description") or "")[:95], "done": step.get("status") == "done"}
            for step in plan["steps"][:10] if isinstance(step, dict)
        ]
        result["plan"] = {"title": str(plan.get("title") or "")[:100], "steps": steps}
    if bridge and chat_id == working_chat:
        result["prompt"] = bridge.phone_prompt if bridge.phone_owner == owner else None
        result["live"] = bridge.last_content[-1400:]
    return result


def _phone_agent_action(owner, action, prompt_id=None, answer=None):
    with active_stream_lock:
        bridge = active_stream_bridge
        if bridge is None or bridge.phone_owner != owner:
            return
        if action == "stop":
            desktop_app.agent.request_stop()
            cancel_all_user_prompts()
        elif bridge.phone_prompt and prompt_id == bridge.phone_prompt["id"]:
            api_user_response(UserResponseRequest(prompt_id=prompt_id, answer=answer))


def _phone_agent_run(owner, chat_id, message, send):
    try:
        response = _chat_stream(ChatRequest(message=message, chat_id=chat_id), phone_owner=owner)
        async def consume():
            async for chunk in response.body_iterator:
                data = json.loads(chunk.removeprefix("data: "))
                event = data["event"]
                if event == "phone_started":
                    send("started", data["chat_id"])
                elif event == "error":
                    send("error", str(data.get("message") or "Не удалось выполнить задачу.")[:350])
                elif event == "done":
                    send("done")
        asyncio.run(consume())
    except HTTPException as error:
        send("error", str(error.detail)[:350])


def _phone_turn_history(bridge, changes):
    """Materialize the visible work log even when the phone disconnects."""
    history = []
    timeline = []
    tools = {}
    thought = None
    tokens = 0
    compaction = None
    for _, event in bridge.phone_events:
        kind = event["event"]
        if kind in {"thinking_delta", "thinking_block"} and event.get("content"):
            if thought is None:
                thought = {"id": f"thought-{len(timeline)}", "type": "thought", "completed": True}
                timeline.append(thought)
            thought["content"] = event["content"]
            if kind == "thinking_block":
                thought = None
        elif kind == "generation_start":
            thought = None
            tokens = 0
        elif kind == "generation_usage":
            tokens = event.get("tokens") or tokens
        elif kind == "tool_call":
            thought = None
            tool_id = event.get("tool_call_id") or (event.get("tool_name"), event.get("iteration"))
            tool = {"id": str(tool_id), "type": "tool", "name": event.get("tool_name") or "tool",
                    "argsFormatted": _format_tool_payload_for_ui(event.get("args")),
                    "resultFormatted": "Результат не получен", "status": "error"}
            timeline.append(tool)
            tools[tool_id] = tool
        elif kind == "tool_result":
            tool_id = event.get("tool_call_id") or (event.get("tool_name"), event.get("iteration"))
            if tool_id in tools:
                success = bool(event.get("success"))
                tools[tool_id].update(
                    success=success, status="success" if success else "error",
                    resultFormatted=_format_tool_payload_for_ui(event.get("data") if success else event.get("error")),
                    images=event.get("images") or [],
                )
        elif kind == "context_compaction_start":
            compaction = {"role": "compaction", "outcome": "interrupted", "detail": ""}
            history.append(compaction)
        elif kind == "context_compaction_done" and compaction:
            detail = ""
            if event.get("exact") and event.get("used") and event.get("previous_used"):
                detail = f'{event["previous_used"]:,} → {event["used"]:,} ток.'.replace(",", " ")
            compaction.update(outcome="done" if event.get("briefed") else "algorithm", detail=detail)
        elif kind == "context_compaction_error" and compaction:
            compaction.update(outcome="error", detail=event.get("message") or "")
    content = bridge.last_content_clean or bridge.last_content
    if timeline or tokens or content:
        estimated = (len(content.encode("utf-8")) + 3) // 4
        history.append({"role": "thinking", "timeline": timeline, "mode": "done",
                        "stepTokens": tokens or estimated, "stepTokensExact": bool(tokens)})
    if content.strip() or changes or bridge.attachments:
        history.append({"role": "assistant", "body": content, "change_review": changes, "attachments": bridge.attachments})
    return history


def _phone_stream_page(run_id, after, owner=None):
    with active_stream_lock:
        bridge = phone_streams.get(run_id)
    if bridge is None:
        return {"events": [], "cursor": after, "waiting": True}
    if owner and bridge.phone_owner and bridge.phone_owner != owner:
        raise HTTPException(403, "Этот запуск принадлежит другой сессии.")
    with bridge.phone_event_lock:
        events = [(seq, item) for seq, item in bridge.phone_events if seq > after][:40]
    return {"events": [item for _, item in events], "cursor": events[-1][0] if events else after}


def _phone_chat_list():
    _ensure_chat_storage_dir()
    with os.scandir(CHAT_STORAGE_DIR) as entries:
        files = []
        for entry in entries:
            if entry.name.endswith(".json"):
                try:
                    files.append((entry.name, entry.stat().st_mtime_ns))
                except FileNotFoundError:
                    continue
    return _phone_chat_summaries(CHAT_STORAGE_DIR, tuple(sorted(files)))


def _phone_ui_action(owner, operation, args, agent_enabled):
    """Dispatch explicit mobile operations, with no forwarding to the desktop HTTP API."""
    if operation == "events":
        return _phone_stream_page(str(args.get("run") or ""), max(0, int(args.get("cursor") or 0)), owner)
    if operation == "attachment":
        return _chat_attachment_chunk(str(args.get("chat") or ""), str(args.get("id") or ""), int(args.get("offset") or 0))
    if operation == "chats":
        return {"ok": True, "chats": _phone_chat_list(), "active_chat_id": active_chat_id,
                "agent_enabled": agent_enabled,
                "llama_server_online": desktop_app.agent.check_health(),
                **_selected_preset_payload()}
    if operation == "read":
        chat_id = _safe_chat_id(args.get("chat"))
        record = _load_chat_record(chat_id)
        return {"ok": True, "chat": {**_chat_summary(record), "ui_messages": record["ui_messages"],
                                     "phone_revision": str(os.stat(_chat_file_path(chat_id)).st_mtime_ns)}}
    if operation == "updates":
        chat_id = args.get("chat")
        with active_stream_lock:
            bridge = active_stream_bridge
        working = bridge.chat_id if bridge else None
        result = {"working_chat": working, "updates": {},
                  "run": bridge.phone_run_id if working and working == chat_id else None,
                  "chats": _phone_chat_list()}
        if chat_id:
            path = _chat_file_path(_safe_chat_id(chat_id))
            try:
                stamp = str(os.stat(path).st_mtime_ns)
                if stamp != args.get("revision"):
                    record = _load_chat_record(chat_id)
                    result["chat"] = {**_chat_summary(record), "ui_messages": record["ui_messages"], "revision": stamp}
            except (FileNotFoundError, HTTPException):
                result["deleted"] = True
        return result
    if operation == "context":
        if args.get("chat") != active_chat_id:
            record = _load_chat_record(_safe_chat_id(args["chat"])) if args.get("chat") else None
            capacity = _build_context_payload(query_tokenizer=False).get("capacity", 0)
            used = desktop_app.agent._estimate_prompt_tokens(record["agent_messages"]) if record else 0
            return {"ok": True, "used": used, "capacity": capacity, "free": max(0, capacity - used), "exact": False}
        return {"ok": True, **_build_context_payload(query_tokenizer=False)}
    if operation == "plan":
        chat_id = args.get("chat")
        if chat_id == active_chat_id:
            return {"ok": True, "active_plan": desktop_app.agent.active_plan}
        record = _load_chat_record(_safe_chat_id(chat_id)) if chat_id else None
        return {"ok": True, "active_plan": record["runtime_state"].get("active_plan") if record else None}
    if operation == "changes":
        review = get_change_review(str(args.get("session") or ""), None)
        if review is None:
            raise HTTPException(404, "Доступны изменения последнего цикла")
        return review
    if not agent_enabled:
        raise HTTPException(403, "Разрешите управление агентом с телефона в настройках Jarvis на Mac.")
    if operation in {"stop", "answer"}:
        with active_stream_lock:
            bridge = active_stream_bridge
            if not bridge or bridge.chat_id != args.get("chat") or (bridge.phone_owner and bridge.phone_owner != owner):
                raise HTTPException(409, "В выбранном чате нет доступной задачи.")
            if operation == "stop":
                desktop_app.agent.request_stop()
                cancel_all_user_prompts()
            elif bridge.phone_prompt and args.get("prompt_id") == bridge.phone_prompt["id"]:
                api_user_response(UserResponseRequest.model_validate(args))
            else:
                raise HTTPException(409, "Вопрос уже закрыт.")
        return {"ok": True}
    with active_stream_lock:
        if active_stream_bridge is not None:
            raise HTTPException(409, "Jarvis уже выполняет задачу.")
    if operation == "start":
        run_id = uuid.uuid4().hex
        response = _chat_stream(ChatRequest(message=args.get("message") or "", images=args.get("images") or [],
                                            chat_id=_safe_chat_id(args["chat"]) if args.get("chat") else None,
                                            edited=args.get("edited") is True),
                                phone_owner=owner, run_id=run_id)

        async def consume():
            async for _ in response.body_iterator:
                pass

        threading.Thread(target=lambda: asyncio.run(consume()), daemon=True).start()
        return {"ok": True, "run": run_id}
    if operation == "create":
        return api_create_chat(CreateChatRequest())
    if operation == "rollback":
        request = RollbackChangeRequest.model_validate(args)
        with chat_lock:
            file, message = apply_file_change(request.session_id, request.path, request.action, None)
            if file is None:
                raise HTTPException(409, message)
            chat_id = args.get("chat")
            if chat_id:
                record = _load_chat_record(_safe_chat_id(chat_id))
                for entry in reversed(record["ui_messages"]):
                    review = entry.get("change_review") or {}
                    if review.get("id") != request.session_id:
                        continue
                    for item in review.get("files", []):
                        if item.get("path") == file.get("path"):
                            item.update(file)
                    _save_chat_state(chat_id, ui_messages=record["ui_messages"])
                    with active_stream_lock:
                        phone_chat_updates[chat_id] = uuid.uuid4().hex
                    break
        return {"ok": True, "file": file, "message": message}
    chat_id = _safe_chat_id(args.get("chat"))
    if operation == "rename":
        result = api_rename_chat(chat_id, RenameChatRequest(title=args["title"]))
    elif operation == "delete":
        result = api_delete_chat(chat_id)
    elif operation == "edit":
        result = api_edit_message(chat_id, EditMessageRequest.model_validate(args))
    elif operation == "summarize":
        result = api_summarize_chat(chat_id, SummarizeChatRequest.model_validate(args))
    else:
        raise HTTPException(404, "Действие недоступно с телефона.")
    with active_stream_lock:
        phone_chat_updates[chat_id] = uuid.uuid4().hex
    return result


@app.get("/api/settings/phone-relay/events")
def api_phone_stream_events(request: Request, run: str, cursor: int = 0):
    _require_local_phone_settings(request)
    return _phone_stream_page(run, max(0, cursor))


phone_relay = PhoneRelay(
    lambda: desktop_app.agent, chat_lock, _phone_desktop_snapshot, _phone_agent_run, _phone_agent_action,
    ui_action=_phone_ui_action,
)


@app.get("/api/settings/phone-relay/updates")
def api_phone_chat_updates(request: Request, chat_id: Optional[str] = None, revision: str = ""):
    _require_local_phone_settings(request)
    with active_stream_lock:
        bridge = active_stream_bridge
        stamp = phone_chat_updates.get(chat_id)
        working_chat = bridge.chat_id if bridge and bridge.phone_owner else None
        updates = dict(phone_chat_updates)
    result = {"working_chat": working_chat, "updates": updates,
              "run": bridge.phone_run_id if working_chat == chat_id and working_chat else None}
    if stamp and stamp != revision:
        try:
            record = _load_chat_record(chat_id)
        except HTTPException as error:
            result["deleted"] = error.status_code == 404
            return result
        except (OSError, ValueError):
            return result
        result["chat"] = {**_chat_summary(record), "ui_messages": record["ui_messages"], "revision": stamp}
    return result


def _require_local_phone_settings(request: Request) -> None:
    loopback = {"127.0.0.1", "::1", "localhost"}
    if not request.client or request.client.host not in loopback or request.url.hostname not in loopback:
        raise HTTPException(status_code=403, detail="Настройте доступ с телефона в окне Jarvis на Mac.")


@app.get("/api/settings/phone-relay")
def api_phone_relay_status(request: Request):
    _require_local_phone_settings(request)
    return phone_relay.status()


@app.post("/api/settings/phone-relay")
def api_phone_relay_save(settings: PhoneRelayRequest, request: Request):
    _require_local_phone_settings(request)
    try:
        phone_relay.configure(settings.url, settings.key, settings.enabled, settings.share_chats, settings.agent_enabled)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    except OSError as error:
        raise HTTPException(status_code=500, detail="Не удалось сохранить настройки доступа с телефона.") from error
    return phone_relay.status()


@app.post("/api/settings/phone-relay/{action}")
def api_phone_relay_action(action: Literal["invite", "revoke"], request: Request):
    _require_local_phone_settings(request)
    try:
        if action == "invite":
            return phone_relay.invite()
        phone_relay.revoke()
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error)) from error
    return {"ok": True}


@app.get("/api/settings/web-search")
def api_get_web_search_settings():
    return {"ok": True, **_web_search_settings_payload()}


@app.post("/api/settings/web-search")
def api_set_web_search_settings(request: WebSearchSettingsRequest):
    from jarvis_tools.web_search_settings import set_brave_search_settings

    try:
        set_brave_search_settings(enabled=request.enabled, api_key=request.api_key, clear=request.clear)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    return {"ok": True, **_web_search_settings_payload()}


@app.post("/api/settings/asr")
def api_set_asr(request: ASRSettingsRequest):
    engine_key = str(request.engine_key or "").strip()
    if not engine_key:
        raise HTTPException(status_code=400, detail="Пустой ключ backend распознавания.")

    selected = None
    for backend in desktop_app.get_voice_backend_options():
        if backend.get("key") == engine_key:
            selected = backend
            break

    if selected is None:
        raise HTTPException(status_code=400, detail="Неизвестный backend распознавания.")

    if not bool(selected.get("available", False)):
        reason = selected.get("reason") or "Выбранный backend сейчас недоступен."
        raise HTTPException(status_code=409, detail=reason)

    activator = getattr(desktop_app, "voice_activator", None)
    was_enabled = bool(getattr(desktop_app, "voice_enabled", False)) and activator is not None and bool(getattr(activator, "is_running", False))

    if was_enabled:
        activator.stop_listening()

    desktop_app.set_voice_backend(engine_key)

    if activator is not None:
        activator.set_command_backend(engine_key)
        if not activator.init_models(force_reload=engine_key == LARGE_VOSK_TRANSCRIPTION_BACKEND_KEY):
            desktop_app.voice_enabled = False
            _update_voice_state(
                enabled=False,
                listening=False,
                phase="error",
                status="Не удалось инициализировать выбранный backend распознавания.",
            )
            raise HTTPException(status_code=500, detail="Не удалось инициализировать выбранный backend распознавания.")
        if was_enabled:
            activator.start_listening()

    state = _update_voice_state(
        backend_key=selected.get("key", engine_key),
        backend_label=selected.get("label", engine_key),
        available=bool(VOICE_AVAILABLE),
        listening=bool(getattr(getattr(desktop_app, "voice_activator", None), "is_running", False)),
    )
    return {"ok": True, "backend": selected, **state}


@app.post("/api/settings/voice")
def api_set_voice(request: VoiceSettingsRequest):
    if not VOICE_AVAILABLE:
        raise HTTPException(status_code=503, detail="Голосовая активация недоступна в этой сборке.")

    backend = _get_selected_asr_backend()
    if not bool(backend.get("available", False)):
        raise HTTPException(status_code=409, detail=backend.get("reason") or "Выбранный backend распознавания недоступен.")

    if not _ensure_voice_initialized():
        state = _get_voice_state()
        raise HTTPException(status_code=500, detail=state.get("status") or "Не удалось инициализировать голосовую активацию.")

    activator = getattr(desktop_app, "voice_activator", None)
    if activator is None:
        raise HTTPException(status_code=500, detail="Голосовая активация не инициализирована.")

    enabled = bool(request.enabled)
    desktop_app.voice_enabled = enabled

    if enabled:
        if not activator.start_listening():
            desktop_app.voice_enabled = False
            state = _get_voice_state()
            _update_voice_state(enabled=False, listening=False, phase="error", overlay_visible=False)
            raise HTTPException(status_code=503, detail=state.get("status") or "Не удалось подключить микрофон")
        state = _update_voice_state(
            available=True,
            enabled=True,
            listening=True,
            phase="armed",
            status=f"Слушаю wake word '{WAKE_WORD}'",
            wake_word=WAKE_WORD,
            overlay_visible=False,
            live_text="",
            backend_key=backend.get("key", DEFAULT_TRANSCRIPTION_BACKEND_KEY),
            backend_label=backend.get("label", "GigaAM Multilingual"),
        )
    else:
        activator.stop_listening()
        state = _update_voice_state(
            available=True,
            enabled=False,
            listening=False,
            phase="idle",
            status="Голосовая активация выключена",
            wake_word=WAKE_WORD,
            overlay_visible=False,
            live_text="",
            final_text="",
            backend_key=backend.get("key", DEFAULT_TRANSCRIPTION_BACKEND_KEY),
            backend_label=backend.get("label", "Vosk Small RU"),
        )

    return {"ok": True, **state}


def _refresh_agent_system_prompt() -> None:
    """Пересобрать системный промт агента после смены профиля."""
    try:
        desktop_app.agent.refresh_system_prompt()
    except Exception:
        pass


@app.get("/api/system-prompts")
def api_list_system_prompts():
    return {"ok": True, **config_manager.list_system_prompt_profiles()}


@app.get("/api/system-prompts/{profile_id}")
def api_get_system_prompt(profile_id: str):
    try:
        content = config_manager.get_custom_system_prompt_content(profile_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    return {"ok": True, "id": profile_id, "content": content}


@app.post("/api/system-prompts")
def api_create_system_prompt(request: SystemPromptSaveRequest):
    try:
        result = config_manager.create_system_prompt_profile(request.name, request.content)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    return {"ok": True, **result}


@app.put("/api/system-prompts/{profile_id}")
def api_update_system_prompt(profile_id: str, request: SystemPromptUpdateRequest):
    try:
        result = config_manager.update_system_prompt_profile(
            profile_id,
            name=request.name,
            content=request.content,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    _refresh_agent_system_prompt()
    return {"ok": True, **result}


@app.delete("/api/system-prompts/{profile_id}")
def api_delete_system_prompt(profile_id: str):
    try:
        result = config_manager.delete_system_prompt_profile(profile_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    _refresh_agent_system_prompt()
    return {"ok": True, **result}


@app.post("/api/system-prompts/active")
def api_set_active_system_prompt(request: SystemPromptActiveRequest):
    try:
        result = config_manager.set_active_system_prompt_profile(request.profile_id)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    _refresh_agent_system_prompt()
    return {"ok": True, **result}


@app.get("/api/voice/state")
def api_voice_state():
    return {"ok": True, **_get_voice_state()}


@app.get("/api/remote/discovery")
def api_remote_discovery():
    if not ZEROCONF_AVAILABLE:
        return {
            "ok": True,
            "available": False,
            "devices": [],
            "message": "Автопоиск недоступен. Установите зависимости Jarvis или введите адрес вручную.",
        }
    with remote_discovery_lock:
        has_devices = bool(remote_discovered_devices)
    if not has_devices:
        remote_discovery_event.clear()
        remote_discovery_event.wait(timeout=1.2)
    with remote_discovery_lock:
        devices = sorted(remote_discovered_devices.values(), key=lambda item: item["name"].casefold())
    return {"ok": True, "available": True, "devices": devices}


@app.get("/api/remote/tools/catalog")
def api_remote_tools_catalog(request: Request):
    if not getattr(request.state, "remote_peer_id", None):
        raise HTTPException(status_code=403, detail="Требуется сопряжённое устройство.")
    platform_name = "Windows" if sys.platform == "win32" else ("macOS" if sys.platform == "darwin" else sys.platform)
    with chat_lock:
        tools = desktop_app.agent.get_active_tools_definition()
    return {
        "ok": True,
        "device_name": socket.gethostname(),
        "platform": platform_name,
        "home": str(Path.home()),
        "tools": _make_json_safe(tools),
    }


@app.post("/api/remote/tools/execute")
def api_remote_tools_execute(request: RemoteToolExecuteRequest, http_request: Request):
    global remote_activity_count
    peer_id = getattr(http_request.state, "remote_peer_id", None)
    if not peer_id:
        raise HTTPException(status_code=403, detail="Требуется сопряжённое устройство.")
    with remote_activity_lock:
        remote_activity_count += 1
    try:
        # Reuse the normal host-side tool runner so path handling and result
        # formatting match actions started directly from this computer.
        with chat_lock:
            advertised_names = {
                tool.get("function", {}).get("name")
                for tool in desktop_app.agent.get_active_tools_definition()
            }
            allowed_names = (set(TOOLS_MAP) | {"set_working_directory"}) & advertised_names
            if request.name not in allowed_names:
                raise HTTPException(status_code=400, detail=f"Инструмент {request.name!r} недоступен на этом устройстве.")
            change_session = begin_change_session(peer_id, delegated=True, turn_id=request.change_turn_id)
            try:
                result = desktop_app.agent.execute_tool(request.name, request.arguments)
            finally:
                change_result = finish_change_session(change_session)
        if not isinstance(result, ToolResult):
                    result = ToolResult(False, None, "The tool returned an unsupported result.")
        result_data = result.data
        if request.name == "take_screenshot" and result.success and isinstance(result_data, dict):
            result_data = dict(result_data)
            screenshot_url = _image_file_to_data_url(result_data.get("path"))
            if screenshot_url:
                result_data["remote_screenshot_data_url"] = screenshot_url
        return JSONResponse(content=_make_json_safe({
            "ok": True,
            "result": {"success": result.success, "data": result_data, "error": result.error},
            "changes": change_result,
        }))
    finally:
        with remote_activity_lock:
            remote_activity_count = max(0, remote_activity_count - 1)


@app.get("/api/remote/activity")
def api_remote_activity():
    with remote_activity_lock:
        active = remote_activity_count > 0
    return {"ok": True, "active": active}


@app.post("/api/remote/pair/start")
def api_remote_pair_start():
    global remote_pair_code, remote_pair_expires
    with remote_pair_lock:
        remote_pair_code = f"{secrets.randbelow(1_000_000):06d}"
        remote_pair_expires = time.time() + 180
    return {
        "ok": True,
        "code": remote_pair_code,
        "expires_in": 180,
        "address": f"http://{_lan_address()}:{PORT}",
        "device_name": socket.gethostname(),
    }


@app.post("/api/remote/pair/claim")
def api_remote_pair_claim(request: RemotePairClaimRequest, http_request: Request):
    """One-time six-digit pairing exchange; ordinary API routes stay token protected."""
    global remote_pair_code, remote_pair_expires
    address = http_request.client.host if http_request.client else "unknown"
    now = time.time()
    with remote_pair_lock:
        attempts = [stamp for stamp in remote_pair_attempts.get(address, []) if now - stamp < 60]
        if len(attempts) >= 8:
            remote_pair_attempts[address] = attempts
            raise HTTPException(status_code=429, detail="Слишком много попыток. Подождите минуту.")
        attempts.append(now)
        remote_pair_attempts[address] = attempts
        if not remote_pair_code or now >= remote_pair_expires or not secrets.compare_digest(str(request.code), remote_pair_code):
            raise HTTPException(status_code=403, detail="Код неверный или срок его действия истёк.")
        token = secrets.token_urlsafe(32)
        peer_id = uuid.uuid4().hex
        remote_peer_tokens[token] = {"peer_id": peer_id, "name": str(request.client_name or "Jarvis")[:80]}
        remote_pair_code = ""
        remote_pair_expires = 0.0
    return {"ok": True, "token": token, "device_name": socket.gethostname()}


@app.post("/api/remote/pair/connect")
def api_remote_pair_connect(request: RemotePairConnectRequest):
    global remote_connection
    host = str(request.host or "").strip().rstrip("/")
    if not host:
        raise HTTPException(status_code=400, detail="Укажите адрес Jarvis-хозяина.")
    if not host.startswith(("http://", "https://")):
        host = f"http://{host}"
    try:
        response = requests.post(
            f"{host}/api/remote/pair/claim",
            json={"code": request.code, "client_name": socket.gethostname()},
            timeout=8,
        )
        payload = response.json()
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Не удалось связаться с устройством: {exc}") from exc
    if not response.ok or not payload.get("ok"):
        raise HTTPException(status_code=response.status_code, detail=payload.get("detail", "Не удалось подключиться"))
    remote_connection = {
        "host": host,
        "token": payload["token"],
        "device_name": payload.get("device_name", "Jarvis"),
    }
    return {"ok": True, "device_name": remote_connection["device_name"]}


@app.get("/api/remote/state")
def api_remote_state():
    with remote_pair_lock:
        connection = dict(remote_connection) if remote_connection else None
        has_code = bool(remote_pair_code and time.time() < remote_pair_expires)
        expires_in = max(0, int(remote_pair_expires - time.time())) if has_code else 0
    return {
        "ok": True,
        "connected": bool(connection),
        "device_name": connection.get("device_name", "") if connection else "",
        "host": connection.get("host", "") if connection else "",
        "paired_clients": [peer.get("name", "Jarvis") for peer in remote_peer_tokens.values()],
        "pair_code_active": has_code,
        "pair_code_expires_in": expires_in,
    }


@app.delete("/api/remote/pair")
def api_remote_pair_disconnect():
    global remote_connection
    connection = remote_connection
    if connection:
        try:
            requests.delete(
                f"{connection['host']}/api/remote/peer",
                headers={"X-API-Token": connection["token"]},
                timeout=3,
            )
        except Exception:
            pass
    remote_connection = None
    return {"ok": True}


@app.delete("/api/remote/peer")
def api_remote_peer_revoke(request: Request):
    token = request.headers.get("X-API-Token", "")
    with remote_pair_lock:
        peer = remote_peer_tokens.pop(token, None)
        if peer:
            for key in [key for key in remote_chat_ids if key[0] == peer["peer_id"]]:
                remote_chat_ids.pop(key, None)
    return {"ok": True}


def _remote_connection_or_error() -> Dict[str, str]:
    connection = remote_connection
    if not connection:
        raise HTTPException(status_code=409, detail="Нет подключения к другому устройству.")
    return dict(connection)


@app.post("/api/remote/chat/stream")
def api_remote_chat_stream(request: ChatRequest):
    connection = _remote_connection_or_error()
    try:
        response = requests.post(
            f"{connection['host']}/api/chat/stream",
            headers={"X-API-Token": connection["token"]},
            json=request.dict(),
            stream=True,
            timeout=(8, None),
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Связь с устройством потеряна: {exc}") from exc
    if not response.ok:
        try:
            detail = response.json().get("detail", response.text)
        except Exception:
            detail = response.text
        response.close()
        raise HTTPException(status_code=response.status_code, detail=detail)

    with chat_lock:
        local_review = begin_change_session()
        finish_change_session(local_review)

    def relay():
        try:
            yield f"data: {json.dumps({'event': 'change_scope', 'review_id': local_review.id})}\n\n"
            for chunk in response.iter_content(chunk_size=4096):
                if chunk:
                    yield chunk
        finally:
            response.close()

    return StreamingResponse(relay(), media_type="text/event-stream", headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@app.post("/api/remote/chat/stop")
def api_remote_chat_stop():
    connection = _remote_connection_or_error()
    try:
        response = requests.post(f"{connection['host']}/api/chat/stop", headers={"X-API-Token": connection["token"]}, timeout=8)
        return JSONResponse(response.json(), status_code=response.status_code)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Не удалось остановить удалённую задачу: {exc}") from exc


@app.post("/api/remote/user-response")
def api_remote_user_response(request: RemoteProxyRequest):
    connection = _remote_connection_or_error()
    try:
        response = requests.post(
            f"{connection['host']}/api/user-response",
            headers={"X-API-Token": connection["token"]},
            json={"prompt_id": request.prompt_id, "answer": request.answer or ""},
            timeout=8,
        )
        return JSONResponse(response.json(), status_code=response.status_code)
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Не удалось передать ответ Jarvis: {exc}") from exc


def _proxy_change_request(method, path, payload=None):
    connection = _remote_connection_or_error()
    try:
        response = requests.request(
            method,
            f"{connection['host']}/api/changes/{path}",
            headers={"X-API-Token": connection["token"]},
            json=payload,
            timeout=12,
        )
        return JSONResponse(response.json(), status_code=response.status_code)
    except (requests.RequestException, ValueError) as exc:
        raise HTTPException(status_code=502, detail="Не удалось получить ответ от сопряжённого устройства") from exc


@app.get("/api/remote/changes/{session_id}")
def api_remote_get_changes(session_id: str, review_id: Optional[str] = None):
    if not re.fullmatch(r"[0-9a-f]{32}", session_id):
        raise HTTPException(status_code=404, detail="Сводка изменений не найдена")
    if review_id and not get_change_review(review_id):
        raise HTTPException(status_code=404, detail="Доступны изменения последнего цикла")
    return _proxy_change_request("GET", session_id)


@app.post("/api/remote/changes/rollback")
def api_remote_changes_rollback(request: RollbackChangeRequest):
    payload = request.model_dump(exclude={"review_id"})
    if not request.review_id:
        return _proxy_change_request("POST", "rollback", payload)
    with chat_lock:
        if not get_change_review(request.review_id):
            raise HTTPException(status_code=409, detail="Доступны изменения последнего цикла")
        return _proxy_change_request("POST", "rollback", payload)


@app.post("/api/voice/reset")
def api_voice_reset():
    backend = _get_selected_asr_backend()
    state = _update_voice_state(
        phase="armed" if bool(getattr(desktop_app, "voice_enabled", False)) else "idle",
        status=f"Слушаю wake word '{WAKE_WORD}'" if bool(getattr(desktop_app, "voice_enabled", False)) else "Голосовая активация выключена",
        overlay_visible=False,
        live_text="",
        final_text="",
        backend_key=backend.get("key", DEFAULT_TRANSCRIPTION_BACKEND_KEY),
        backend_label=backend.get("label", "Vosk Small RU"),
    )
    return {"ok": True, **state}


@app.post("/api/voice/record_message/start")
def api_voice_record_message_start():
    """Start a manual voice-message recording; transcription happens on stop."""
    global voice_message_session

    with voice_message_session_lock:
        if voice_message_session is not None:
            return {"ok": True, "recording": True}

        activator = getattr(desktop_app, "voice_activator", None)
        voice_was_running = False
        if activator is not None:
            try:
                voice_was_running = bool(getattr(activator, "is_running", False))
                if voice_was_running:
                    activator.stop_listening()
            except Exception:
                pass

        backend = _get_selected_asr_backend()
        stop_event = threading.Event()
        session: Dict[str, Any] = {
            "stop_event": stop_event,
            "thread": None,
            "result": None,
            "voice_was_running": voice_was_running,
            "activator": activator,
        }

        _update_voice_state(
            message_recording=True,
            message_transcribing=False,
            message_phase="connecting",
            message_audio_level=0.0,
            message_text="",
            message_error="",
        )

        def on_audio_level(level: float) -> None:
            _update_voice_state(
                message_recording=True,
                message_phase="recording",
                message_audio_level=max(0.0, min(1.0, float(level))),
            )

        def on_partial_text(text: str) -> None:
            _update_voice_state(message_text=str(text or ""))

        def on_recording_phase(phase: str) -> None:
            if phase == "transcribing":
                _update_voice_state(
                    message_recording=False,
                    message_transcribing=True,
                    message_phase="transcribing",
                    message_audio_level=0.0,
                )

        def worker() -> None:
            session["result"] = record_voice_message(
                backend_key=backend.get("key"),
                max_duration=300.0,
                stop_event=stop_event,
                audio_level_callback=on_audio_level,
                partial_callback=on_partial_text,
                phase_callback=on_recording_phase,
            )
            result = session["result"] or {}
            _update_voice_state(
                message_recording=False,
                message_transcribing=False,
                message_phase="idle",
                message_audio_level=0.0,
                message_text=str(result.get("text") or ""),
                message_error="" if result.get("ok") else str(result.get("error") or "Не удалось записать голосовое сообщение"),
            )
            if not result.get("ok") and voice_was_running and activator is not None:
                if not activator.start_listening():
                    desktop_app.voice_enabled = False
                    _update_voice_state(
                        enabled=False,
                        listening=False,
                        phase="error",
                        overlay_visible=False,
                        status=_get_voice_state().get("status") or "Не удалось повторно включить микрофон",
                    )

        thread = threading.Thread(target=worker, daemon=True, name="VoiceMessageRecorder")
        session["thread"] = thread
        voice_message_session = session
        thread.start()

    return {"ok": True, "recording": True, "backend": backend.get("key")}


@app.post("/api/voice/record_message/stop")
def api_voice_record_message_stop():
    """Stop the manual recording and return the complete transcription."""
    global voice_message_session

    with voice_message_session_lock:
        session = voice_message_session
        if session is None:
            return {"ok": False, "error": "Запись не запущена"}
        session["stop_event"].set()
        _update_voice_state(
            message_recording=False,
            message_transcribing=True,
            message_phase="transcribing",
            message_audio_level=0.0,
            message_error="",
        )

    thread = session.get("thread")
    if thread is not None:
        thread.join(timeout=60.0)

    result = session.get("result")
    if result is None:
        _update_voice_state(message_transcribing=True, message_error="Расшифровка всё ещё выполняется")
        raise HTTPException(status_code=503, detail="Расшифровка всё ещё выполняется. Нажмите кнопку ещё раз, чтобы проверить результат.")

    activator = session.get("activator")
    if session.get("voice_was_running") and activator is not None:
        try:
            activator.start_listening()
        except Exception:
            pass

    with voice_message_session_lock:
        voice_message_session = None

    if not result.get("ok"):
        raise HTTPException(status_code=503, detail=result.get("error", "Voice recording failed"))
    return {**result, "recording": False}


@app.post("/api/voice/download_model")
def api_voice_download_model():
    """Скачать малую модель Vosk, если её ещё нет."""
    target_dir = os.path.join(os.path.expanduser("~"), ".vosk-models")
    model_path = os.path.join(target_dir, VOSK_MODEL_NAME)
    if os.path.exists(model_path):
        return {"ok": True, "downloaded": False, "path": model_path, "message": "Model already exists"}
    _update_voice_state(model_downloading=True)
    try:
        success = download_vosk_model(target_dir)
        if success and os.path.exists(model_path):
            _update_voice_state(model_missing=False, model_downloading=False)
            return {"ok": True, "downloaded": True, "path": model_path, "message": "Model downloaded successfully"}
        raise HTTPException(status_code=500, detail="Failed to download Vosk model")
    except HTTPException:
        _update_voice_state(model_downloading=False)
        raise
    except Exception as exc:
        _update_voice_state(model_downloading=False)
        raise HTTPException(status_code=500, detail=f"Download error: {exc}")


@app.post("/api/chat")
def api_chat(request: ChatRequest):
    target_chat_id = request.chat_id or active_chat_id
    if target_chat_id:
        _activate_chat(target_chat_id)

    message = request.message.strip()
    images = [item for item in request.images if isinstance(item, str) and item.startswith("data:image/")]
    if not message and not images:
        raise HTTPException(status_code=400, detail="Empty message")

    if images and not desktop_app.selected_model_supports_images():
        raise HTTPException(status_code=400, detail="The selected model does not support attached images.")

    if not desktop_app.agent.check_health():
        raise HTTPException(status_code=503, detail="Llama server is offline. Start a model first.")

    with chat_lock:
        result = desktop_app.chat_once(
            message,
            stream=False,
            show_thinking=True,
            image_urls=images
        )

    _speak_assistant_response_async(result.get("content_clean", result.get("content", "")))

    return {
        "ok": True,
        "reply": result.get("content", ""),
        "iterations": result.get("iterations", 0),
    }


@app.post("/api/chat/stream")
def api_chat_stream(request: ChatRequest, http_request: Request):
    return _chat_stream(request, http_request)


def _chat_stream(request: ChatRequest, http_request: Optional[Request] = None, *, phone_owner=None, run_id=None):
    target_chat_id = request.chat_id if phone_owner else (request.chat_id or active_chat_id)
    remote_peer_id = getattr(http_request.state, "remote_peer_id", None) if http_request else None
    if remote_peer_id:
        client_chat_id = str(request.chat_id or "default")[:64]
        remote_key = (remote_peer_id, client_chat_id)
        target_chat_id = remote_chat_ids.get(remote_key)
        if not target_chat_id:
            record = _create_chat_record(f"Удалённая сессия · {remote_peer_tokens.get(http_request.headers.get('X-API-Token', ''), {}).get('name', 'Jarvis')}")
            target_chat_id = record["id"]
            remote_chat_ids[remote_key] = target_chat_id
    message = request.message.strip()
    images = [item for item in request.images if isinstance(item, str) and item.startswith("data:image/")]
    if not message and not images:
        raise HTTPException(status_code=400, detail="Empty message")

    if images and not desktop_app.selected_model_supports_images():
        raise HTTPException(status_code=400, detail="The selected model does not support attached images.")

    if not desktop_app.agent.check_health():
        raise HTTPException(status_code=503, detail="Llama server is offline. Start a model first.")

    remote_tool_config = None
    if request.tool_target == "remote":
        connection = _remote_connection_or_error()
        try:
            catalog_response = requests.get(
                f"{connection['host']}/api/remote/tools/catalog",
                headers={"X-API-Token": connection["token"]},
                timeout=8,
            )
            catalog = catalog_response.json()
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"Не удалось получить инструменты удалённого устройства: {exc}") from exc
        if not catalog_response.ok or not isinstance(catalog, dict) or not catalog.get("ok"):
            detail = catalog.get("detail", "Не удалось получить инструменты устройства") if isinstance(catalog, dict) else "Устройство вернуло некорректный каталог инструментов."
            raise HTTPException(status_code=502 if catalog_response.ok else catalog_response.status_code, detail=detail)
        local_internal = {
            tool["function"]["name"]: tool
            for tool in desktop_app.agent.get_active_tools_definition()
            if tool.get("function", {}).get("name") in CLIENT_LOCAL_TOOL_NAMES
        }
        host_tools = [
            tool for tool in catalog.get("tools", [])
            if tool.get("function", {}).get("name") not in CLIENT_LOCAL_TOOL_NAMES
        ]
        remote_tool_config = {
            "connection": connection,
            "definitions": host_tools + list(local_internal.values()),
            "context": (
                f"Execution target: paired device {catalog.get('device_name') or connection.get('device_name', 'Jarvis')} "
                f"running {catalog.get('platform', 'another operating system')}. System commands, "
                f"processes, apps, screenshots, and desktop controls run there; its home directory is "
                f"{catalog.get('home') or 'unknown'}. Code and file tools, Python snippets, memory, "
                "planning, image generation, and questions remain on this model/client device. "
                "This overrides earlier OS-specific guidance: use paths and commands for the execution target "
                "only when calling remote system or desktop tools. "
                "Conversation, model inference, and planning remain on this computer."
            ),
        }
        if not remote_tool_config["definitions"]:
            raise HTTPException(status_code=502, detail="На удалённом устройстве не найдено доступных инструментов.")
    elif request.tool_target != "local":
        raise HTTPException(status_code=400, detail="Неизвестное место выполнения инструментов.")

    remote_change_files: List[Dict[str, Any]] = []
    bridge = WebStreamBridge(target_chat_id, message, phone_owner)
    if run_id:
        bridge.phone_run_id = run_id

    def event_generator():
        def worker():
            global active_stream_bridge
            nonlocal target_chat_id
            with active_stream_lock:
                phone_streams[bridge.phone_run_id] = bridge
                while len(phone_streams) > 4:
                    phone_streams.pop(next(iter(phone_streams)))
                if active_stream_bridge is not None:
                    bridge.push("error", message="Jarvis уже выполняет задачу.")
                    bridge.push("done")
                    return
                active_stream_bridge = bridge

            def image_progress_handler(tool_call_id, percent):
                bridge.push("image_progress", tool_call_id=tool_call_id, percent=int(percent))

            state.image_progress_handler = image_progress_handler

            change_session = None
            change_result = None
            with chat_lock:
                try:
                    if phone_owner and not target_chat_id:
                        target_chat_id = _create_chat_record()["id"]
                    elif target_chat_id:
                        _activate_chat(target_chat_id)
                    if phone_owner:
                        bridge.chat_id = target_chat_id
                        record = _load_chat_record(target_chat_id)
                        messages = record["ui_messages"]
                        last = messages[-1] if messages else {}
                        if not (request.edited and last.get("role") == "user" and last.get("body") == message):
                            _save_chat_state(target_chat_id, ui_messages=[
                                *messages, {"role": "user", "body": message, "images": images},
                            ])
                        with active_stream_lock:
                            phone_chat_updates[target_chat_id] = uuid.uuid4().hex
                        bridge.push("phone_started", chat_id=target_chat_id)
                except (HTTPException, OSError, ValueError):
                    with active_stream_lock:
                        active_stream_bridge = None
                    state.image_progress_handler = None
                    bridge.push("error", message="Не удалось открыть или сохранить чат.")
                    bridge.push("done")
                    return
                change_session = begin_change_session(remote_peer_id)

                def finish_current_change_review():
                    review = finish_change_session(change_session)
                    review["files"].extend(remote_change_files)
                    return review

                with bridge.patched():
                    previous_remote_executor = desktop_app.agent.remote_tool_executor
                    previous_remote_definitions = desktop_app.agent.remote_tool_definitions
                    previous_remote_context = desktop_app.agent.remote_execution_context
                    previous_context_compaction_handler = getattr(
                        desktop_app.agent, "context_compaction_handler", None
                    )
                    compaction_attempts = 0
                    last_compaction_context = None

                    def compact_context_if_needed(force: bool = False) -> bool:
                        nonlocal compaction_attempts, last_compaction_context
                        if not target_chat_id:
                            return False

                        exact_usage = None
                        try:
                            exact_usage = desktop_app.agent.get_exact_context_usage()
                            used = max(0, int(exact_usage.get("used"))) if isinstance(exact_usage, dict) else None
                        except Exception:
                            used = None
                        capacity = max(0, int(_extract_context_capacity() or 0))
                        if used is None:
                            used = desktop_app.agent._estimate_prompt_tokens()
                        threshold = _auto_compaction_threshold(
                            capacity,
                            getattr(desktop_app.agent, "max_tokens", 8192),
                        )
                        if desktop_app.agent.stop_requested() or (not force and (not threshold or used < threshold)):
                            return False

                        # The proactive limit and fingerprint must not block
                        # recovery from an actual overflow reported by the server.
                        if not force and compaction_attempts >= AUTO_COMPACTION_MAX_ATTEMPTS_PER_TURN:
                            return False
                        fingerprint = desktop_app.agent._context_history_fingerprint()
                        if not force and fingerprint == last_compaction_context:
                            return False
                        if not force:
                            compaction_attempts += 1
                        target_tokens = max(1, min(threshold, int(capacity * 0.70), int(used * 0.75))) if force else threshold
                        bridge.push(
                            "context_compaction_start",
                            used=used,
                            capacity=capacity,
                            exact=isinstance(exact_usage, dict),
                            phase="algorithm",
                            mode="cascade",
                        )
                        try:
                            result = _cascade_compact_active_context(
                                target_chat_id,
                                used,
                                target_tokens,
                                phase_callback=lambda phase, details: bridge.push(
                                    "context_compaction_phase", phase=phase, **details,
                                ),
                                algorithm_only=force,
                            )
                        except Exception as exc:
                            desktop_app.agent._perf_log("context_compaction_failed", {"error": str(exc)})
                            result = {"ok": False, "reason": "Не удалось подготовить сокращённый контекст."}
                        if not result.get("ok"):
                            last_compaction_context = fingerprint
                            reason = str(result.get("reason") or "Не удалось создать краткое резюме")
                            bridge.push("context_compaction_error", message=reason)
                            return False

                        last_compaction_context = desktop_app.agent._context_history_fingerprint()
                        compacted_usage = _build_context_payload()
                        compacted_used = max(0, int(compacted_usage.get("used") or 0))
                        compacted_capacity = max(0, int(compacted_usage.get("capacity") or capacity))
                        bridge.push(
                            "context_compaction_done",
                            used=compacted_used,
                            capacity=compacted_capacity,
                            free=max(0, compacted_capacity - compacted_used),
                            usage_ratio=(compacted_used / compacted_capacity) if compacted_capacity else 0.0,
                            exact=bool(compacted_usage.get("exact")),
                            source=compacted_usage.get("source", "local_estimate"),
                            previous_used=used if isinstance(exact_usage, dict) else None,
                            compaction_ratio=result.get("compaction_ratio"),
                            kept_messages=result.get("kept_messages", 0),
                            mode="cascade",
                            briefed=bool(result.get("briefed")),
                            brief_warning=result.get("brief_warning"),
                        )
                        return True

                    desktop_app.agent.context_compaction_handler = compact_context_if_needed
                    if remote_tool_config:
                        remote_connection_info = remote_tool_config["connection"]

                        def execute_on_remote(tool_name, arguments):
                            try:
                                tool_response = requests.post(
                                    f"{remote_connection_info['host']}/api/remote/tools/execute",
                                    headers={"X-API-Token": remote_connection_info["token"]},
                                    json={"name": tool_name, "arguments": arguments, "change_turn_id": change_session.id},
                                    timeout=(8, 300),
                                )
                                tool_payload = tool_response.json()
                            except Exception as exc:
                                return ToolResult(False, None, f"Could not execute the tool on the remote device: {exc}")
                            if not tool_response.ok or not tool_payload.get("ok"):
                                return ToolResult(False, None, tool_payload.get("detail", "The remote device rejected the tool call"))
                            result_payload = tool_payload.get("result", {})
                            changes_payload = tool_payload.get("changes", {})
                            remote_session_id = changes_payload.get("id")
                            remote_change_files[:] = [
                                file for file in remote_change_files if file["remote_session_id"] != remote_session_id
                            ]
                            for changed_file in changes_payload.get("files", []) or []:
                                remote_file = dict(changed_file)
                                remote_file["remote_session_id"] = remote_session_id
                                remote_change_files.append(remote_file)
                            return ToolResult(
                                bool(result_payload.get("success")),
                                result_payload.get("data"),
                                result_payload.get("error"),
                            )

                        desktop_app.agent.remote_tool_executor = execute_on_remote
                        desktop_app.agent.remote_tool_definitions = remote_tool_config["definitions"]
                        desktop_app.agent.remote_execution_context = remote_tool_config["context"]
                    try:
                        for result in desktop_app.agent.send_message(
                                message,
                                stream=True,
                                show_thinking=True,
                                image_urls=images
                        ):
                            if result.get("type") == "final":
                                final_content = result.get("content", "")
                                change_result = finish_current_change_review()
                                bridge.push(
                                    "final",
                                    content=final_content,
                                    content_clean=result.get("content_clean", final_content),
                                    timings=result.get("timings"),
                                    iterations=result.get("iterations", 0),
                                    changes=change_result,
                                )
                    except Exception as exc:
                        error_message = str(exc)
                        print(
                            f"[ChatStream] Агентский цикл прерван: {type(exc).__name__}: {error_message}",
                            file=sys.stderr,
                        )
                        if "Assistant response prefill is incompatible with enable_thinking" in error_message:
                            fallback_content = (bridge.last_content or "").strip()
                            if fallback_content:
                                change_result = finish_current_change_review()
                                bridge.push("final", content=fallback_content, content_clean=fallback_content, iterations=0, changes=change_result)
                            else:
                                bridge.push("error", message="Модель прервала ход до ответа. Состояние задачи сохранено.")
                        else:
                            bridge.push("error", message=error_message)
                    finally:
                        unfinished_review = None
                        if change_session is not None and change_result is None:
                            change_result = finish_current_change_review()
                            unfinished_review = change_result
                        # Cancel any ask_user prompt left hanging when the stream ends.
                        cancel_all_user_prompts()
                        state.image_progress_handler = None
                        state.current_tool_call_id = None
                        try:
                            if target_chat_id and phone_owner:
                                record = _load_chat_record(target_chat_id)
                                messages = [*record["ui_messages"], *_phone_turn_history(bridge, change_result)]
                                _save_chat_state(target_chat_id, ui_messages=messages)
                                with active_stream_lock:
                                    phone_chat_updates[target_chat_id] = uuid.uuid4().hex
                            elif target_chat_id:
                                _save_chat_state(target_chat_id)
                        except (HTTPException, OSError, ValueError):
                            bridge.push("error", message="Не удалось сохранить историю чата.")
                        final_content_for_tts = (bridge.last_content_clean or "").strip()
                        if final_content_for_tts:
                            _speak_assistant_response_async(final_content_for_tts)
                        desktop_app.agent.remote_tool_executor = previous_remote_executor
                        desktop_app.agent.remote_tool_definitions = previous_remote_definitions
                        desktop_app.agent.remote_execution_context = previous_remote_context
                        desktop_app.agent.context_compaction_handler = previous_context_compaction_handler
                        desktop_app.agent.refresh_system_prompt()
                        # Очищаем оставшиеся события инструментов при завершении сессии
                        bridge.tool_events.clear()
                        bridge._tool_call_ids.clear()
                        with active_stream_lock:
                            if active_stream_bridge is bridge:
                                active_stream_bridge = None
                        bridge.push("done", changes=unfinished_review)

        thread = threading.Thread(target=worker, daemon=True)
        thread.start()

        while True:
            item = bridge.events.get()
            yield f"data: {json.dumps(_make_json_safe(item), ensure_ascii=False)}\n\n"
            if item.get("event") == "done":
                break

    return StreamingResponse(event_generator(), media_type="text/event-stream")


@app.get("/api/changes/{session_id}")
def api_get_changes(session_id: str, http_request: Request):
    review = get_change_review(session_id, getattr(http_request.state, "remote_peer_id", None))
    if review is None:
        raise HTTPException(status_code=404, detail="Доступны изменения последнего цикла")
    return review


@app.post("/api/changes/rollback")
def api_rollback_change(request: RollbackChangeRequest, http_request: Request):
    with chat_lock:
        file, message = apply_file_change(
            request.session_id, request.path, request.action, getattr(http_request.state, "remote_peer_id", None)
        )
    if file is None:
        raise HTTPException(status_code=409, detail=message)
    return {"ok": True, "message": message, "file": file}


@app.post("/api/log_frontend_perf")
def api_log_frontend_perf(payload: Dict[str, Any]):
    """Принимает frontend performance trace события и пишет в JSONL."""
    try:
        log_dir = Path(__file__).resolve().parent / "jarvis_logs"
        log_dir.mkdir(exist_ok=True)
        log_path = log_dir / "frontend_perf_trace.jsonl"
        entry = {
            "ts": time.time(),
            "client_ts": payload.get("ts"),
            "event": payload.get("event"),
            "data": payload.get("data"),
        }
        with open(log_path, "a", encoding="utf-8") as f:
            f.write(json.dumps(entry, ensure_ascii=False, default=str) + "\n")
    except Exception:
        pass
    return {"ok": True}


@app.post("/api/chat/stop")
def api_chat_stop():
    global active_stream_bridge
    desktop_app.agent.request_stop()
    # Cancel any open ask_user prompt so the agent doesn't hang waiting for a
    # user answer until the full timeout expires.
    cancel_all_user_prompts()
    with active_stream_lock:
        is_active = active_stream_bridge is not None
    return {"ok": True, "stopping": is_active}


@app.post("/api/user-response")
def api_user_response(request: UserResponseRequest):
    with _user_prompt_lock:
        event = pending_user_prompts.get(request.prompt_id)
        if event is None:
            raise HTTPException(status_code=404, detail="Prompt not found or expired")
        pending_user_answers[request.prompt_id] = request.answer
        event.set()
    return {"ok": True}


@app.get("/api/telegram-account/status")
def api_telegram_account_status():
    manager = get_telegram_account_manager()
    if manager is None:
        return {"ok": True, "available": False, "configured": False, "connected": False, "reason": "Telethon не установлен"}
    status = manager.get_status()
    return {"ok": True, "available": True, **status}


@app.post("/api/telegram-account/start-setup")
def api_telegram_account_start_setup(request: TelegramAccountSetupStartRequest):
    manager = get_telegram_account_manager()
    if manager is None:
        raise HTTPException(status_code=503, detail="Telethon не установлен")
    try:
        result = manager.setup_start(request.api_id, request.api_hash, request.phone)
        return {"ok": True, **result}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/telegram-account/confirm-code")
def api_telegram_account_confirm_code(request: TelegramAccountConfirmCodeRequest):
    manager = get_telegram_account_manager()
    if manager is None:
        raise HTTPException(status_code=503, detail="Telethon не установлен")
    try:
        result = manager.setup_confirm_code(request.code)
        return {"ok": True, **result}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/telegram-account/confirm-2fa")
def api_telegram_account_confirm_2fa(request: TelegramAccountConfirm2FARequest):
    manager = get_telegram_account_manager()
    if manager is None:
        raise HTTPException(status_code=503, detail="Telethon не установлен")
    try:
        result = manager.setup_confirm_2fa(request.password)
        return {"ok": True, **result}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/telegram-account/save-session")
def api_telegram_account_save_session():
    manager = get_telegram_account_manager()
    if manager is None:
        raise HTTPException(status_code=503, detail="Telethon не установлен")
    try:
        result = manager.setup_save_session()
        return {"ok": True, **result}
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.post("/api/telegram-account/disconnect")
def api_telegram_account_disconnect():
    manager = get_telegram_account_manager()
    if manager is None:
        raise HTTPException(status_code=503, detail="Telethon не установлен")
    manager.delete_secret()
    return {"ok": True}


def _disconnect_telegram_account() -> None:
    """Disconnect the Telegram user account client on shutdown."""
    try:
        from jarvis_tools.telegram_account import get_manager

        manager = get_manager()
        if manager is not None:
            manager.disconnect()
    except Exception:
        pass


def shutdown_resources() -> None:
    """Release runtime resources while keeping the phone paired to its Worker."""
    global _shutdown_started
    started_here = False
    with _shutdown_lock:
        if _shutdown_started:
            should_wait = not _shutdown_complete.is_set()
        else:
            _shutdown_started = True
            should_wait = False
            started_here = True
    if not started_here:
        if should_wait:
            _shutdown_complete.wait()
        return

    try:
        phone_relay.stop()
        _stop_remote_discovery()
        try:
            api_remote_pair_disconnect()
        except Exception:
            pass
        try:
            if desktop_app is not None:
                desktop_app.shutdown_llama_server()
        except Exception:
            pass

        _disconnect_telegram_account()
    finally:
        _shutdown_complete.set()


def _on_window_closing():
    """Handler called when the user closes the webview window."""
    # Keep the GUI event loop free: llama-server and account cleanup can take
    # several seconds, so perform it off the window closing thread.
    threading.Thread(target=shutdown_resources, name="jarvis-shutdown", daemon=True).start()


# Register a fallback cleanup hook for normal interpreter shutdown.
atexit.register(shutdown_resources)


def _run_git(args: List[str], cwd: str, timeout: float = 30.0) -> subprocess.CompletedProcess:
    """Run a git command and return its result."""
    base_dir = Path(cwd)
    bundled_git = base_dir / "Git" / "cmd" / "git.exe"
    git_command = str(bundled_git) if bundled_git.is_file() else "git"
    return subprocess.run(
        [git_command, *args],
        cwd=cwd,
        capture_output=True,
        text=True,
        timeout=timeout,
        check=False,
    )


@app.get("/api/update/check")
def api_check_update():
    """Check whether a newer version is available on the remote origin."""
    base_dir = Path(__file__).resolve().parent
    if not (base_dir / ".git").is_dir():
        raise HTTPException(status_code=501, detail="This installation does not contain a Git working copy")
    try:
        shallow_result = _run_git(["rev-parse", "--is-shallow-repository"], str(base_dir), timeout=5.0)
        if shallow_result.returncode != 0:
            raise HTTPException(status_code=500, detail="Unable to inspect the local Git repository")
        fetch_args = ["fetch", "origin", "main"]
        if shallow_result.stdout.strip().lower() == "true":
            fetch_args = ["fetch", "--unshallow", "origin", "main"]
        fetch_result = _run_git(fetch_args, str(base_dir), timeout=90.0)
        if fetch_result.returncode != 0:
            raise HTTPException(status_code=500, detail=f"git fetch failed: {fetch_result.stderr.strip()}")

        local_result = _run_git(["rev-parse", "HEAD"], str(base_dir), timeout=5.0)
        remote_result = _run_git(["rev-parse", "origin/main"], str(base_dir), timeout=5.0)
        if local_result.returncode != 0 or remote_result.returncode != 0:
            raise HTTPException(status_code=500, detail="Unable to resolve current or remote revision")

        current = local_result.stdout.strip()
        latest = remote_result.stdout.strip()
        return {
            "ok": True,
            "available": current != latest and bool(latest),
            "current": current,
            "latest": latest,
        }
    except HTTPException:
        raise
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="Git operation timed out")
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Update check failed: {exc}")


@app.post("/api/update/apply")
def api_apply_update():
    """Fast-forward to the fetched main branch and restart the application."""
    base_dir = Path(__file__).resolve().parent
    if not (base_dir / ".git").is_dir():
        raise HTTPException(status_code=501, detail="This installation does not contain a Git working copy")
    check = api_check_update()
    if not check.get("available"):
        return {"ok": True, "restarted": False, "reason": "No update available"}

    try:
        update_result = _run_git(["merge", "--ff-only", "origin/main"], str(base_dir), timeout=60.0)
        if update_result.returncode != 0:
            detail = update_result.stderr.strip() or update_result.stdout.strip()
            raise HTTPException(status_code=500, detail=f"Fast-forward update failed: {detail}")
    except subprocess.TimeoutExpired:
        raise HTTPException(status_code=504, detail="git pull timed out")

    updater_path = base_dir / "updater.py"
    if not updater_path.exists():
        raise HTTPException(status_code=500, detail="Updater script not found")

    try:
        subprocess.Popen(
            [sys.executable, str(updater_path), str(os.getpid()), str(base_dir)],
            cwd=str(base_dir),
            start_new_session=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0),
        )
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to start updater: {exc}")

    # Shutdown resources and exit so the updater can replace this process.
    def _delayed_exit():
        time.sleep(0.5)
        shutdown_resources()
        os._exit(0)

    threading.Thread(target=_delayed_exit, daemon=True).start()
    return {"ok": True, "restarted": True}


@app.get("/api/llama/update/check")
def api_check_llama_update():
    """Check the latest official Apple Silicon llama.cpp prerelease build."""
    try:
        return llama_runtime.check_for_update()
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/llama/update/apply")
def api_apply_llama_update():
    """Install a verified official llama.cpp build for supported presets."""
    try:
        return llama_runtime.install_latest()
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/api/shutdown")
def api_shutdown():
    """Release resources and shut down llama-server gracefully."""
    shutdown_resources()
    return {"ok": True}


def run_backend():
    uvicorn.run(app, host=HOST, port=PORT, log_level="warning")


def main():
    global main_window
    _set_windows_app_id()
    _offer_macos_desktop_shortcut()
    _request_missing_macos_permissions()

    reload_llama_server_presets()
    status = config_manager.get_config_status()
    if status.get("active_preset_key"):
        desktop_app.selected_model_key = status["active_preset_key"]
        desktop_app._sync_agent_base_url()
        _update_agent_tools_from_status(status)

    backend_thread = threading.Thread(target=run_backend, daemon=True)
    backend_thread.start()
    url = f"http://{LOCAL_HOST}:{PORT}"
    print(f"[Startup] Ожидаю сервер Jarvis на {url}…")
    ready_deadline = time.monotonic() + 10.0
    backend_ready = False
    while time.monotonic() < ready_deadline and backend_thread.is_alive():
        try:
            response = requests.get(url, timeout=0.5)
            if response.status_code == 200 and API_TOKEN in response.text:
                backend_ready = True
                break
        except requests.RequestException:
            pass
        time.sleep(0.15)

    if not backend_ready:
        raise RuntimeError(
            f"Веб-сервер Jarvis не запустился на порту {PORT}. "
            "Проверьте, не занят ли порт другим процессом."
        )
    print(f"[Startup] Сервер готов, открываю интерфейс: {url}")
    _start_remote_discovery()
    phone_relay.start()

    if webview is not None:
        window_icon = _ensure_window_icon()
        main_window = webview.create_window(
            WINDOW_TITLE,
            url,
            width=1440,
            height=960,
            min_size=(1100, 850),
            maximized=True,
            easy_drag=False,
            frameless=False,
            background_color="#000000",
            js_api=DesktopWindowAPI(),
        )

        # Attach shutdown handler to window close event (both pywebview 4.x and 5.x APIs).
        try:
            if hasattr(main_window, "events") and hasattr(main_window.events, "shown"):
                main_window.events.shown += lambda: _style_macos_titlebar(main_window)
            if hasattr(main_window, "events") and hasattr(main_window.events, "closing"):
                main_window.events.closing += _on_window_closing
            elif hasattr(main_window, "closing"):
                main_window.closing += _on_window_closing
        except Exception:
            pass

        webview.start(icon=window_icon)
        # Wait for the background close handler to finish cleanup before exit.
        shutdown_resources()
    else:
        webbrowser.open(url)
        print("pywebview is not installed. Opening the interface in the browser.")
        try:
            while backend_thread.is_alive():
                time.sleep(1)
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
