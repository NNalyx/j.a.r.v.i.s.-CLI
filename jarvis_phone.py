"""Outbound bridge to a user-owned Cloudflare Worker for a paired phone."""

import base64
import io
import json
import logging
import os
import re
import secrets
import sys
import tempfile
import threading
import time
from pathlib import Path

import requests

_SETTINGS = Path(os.environ.get("LOCALAPPDATA") or Path.home() / ".config") / "jarvis" / "phone-relay.json"
_WORKER_URL = re.compile(r"https://[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev")
_KEY = re.compile(r"[a-f0-9]{64}")
_LOGGER = logging.getLogger(__name__)


class _RelaySocketLogger(logging.LoggerAdapter):
    def log(self, level, msg, *args, **kwargs):
        exc_info = kwargs.get("exc_info")
        if msg == "keepalive ping failed" and exc_info:
            error = sys.exc_info()[1] if exc_info is True else exc_info[1]
            close = getattr(error, "sent", None)
            if close is not None and close.code == 1011 and close.reason == "keepalive ping timeout":
                super().log(logging.WARNING, "Phone relay timed out waiting for a pong. Reconnecting.")
                return
        super().log(level, msg, *args, **kwargs)


class PhoneRelay:
    def __init__(self, agent, chat_lock, snapshot=None, run_agent=None, agent_action=None, *, ui_action=None):
        self.agent = agent
        self.snapshot = snapshot
        self.run_agent = run_agent
        self.agent_action = agent_action
        self.ui_action = ui_action
        self.chat_lock = chat_lock
        self.lock = threading.RLock()
        self.shutdown = threading.Event()
        self.thread = None
        self.online = False

    def settings(self):
        try:
            data = json.loads(_SETTINGS.read_text(encoding="utf-8"))
            if _WORKER_URL.fullmatch(data["url"]) and _KEY.fullmatch(data["key"]) and isinstance(data["enabled"], bool):
                return data
        except (OSError, ValueError, KeyError, TypeError):
            pass
        return {"url": "", "key": "", "enabled": False}

    def status(self):
        with self.lock:
            data = self.settings()
            return {
                "url": data["url"], "configured": bool(data["key"]), "enabled": data["enabled"],
                "online": self.online, "share_chats": data.get("share_chats") is True,
                "agent_enabled": data.get("agent_enabled") is True,
            }

    def _request(self, data, action, **payload):
        if not data["key"]:
            raise ValueError("Сначала настройте Cloudflare Worker.")
        try:
            response = requests.request(
                "GET" if action == "check" else "POST",
                f'{data["url"]}/relay/host/{action}',
                headers={"Authorization": f'Bearer {data["key"]}'},
                json=payload or None,
                timeout=(4, 6),
                allow_redirects=False,
            )
            result = response.json()
        except (requests.RequestException, ValueError) as error:
            raise ValueError("Не удалось связаться с Worker. Проверьте адрес и статус Cloudflare.") from error
        if response.status_code != 200 or not isinstance(result, dict) or not result.get("ok"):
            raise ValueError(f"Worker отклонил запрос (HTTP {response.status_code}). Проверьте адрес и ключ.")
        return result

    def configure(self, url, key, enabled, share_chats=False, agent_enabled=False):
        with self.lock:
            previous = self.settings()
            url = url.strip().rstrip("/")
            key = key.strip() or (previous["key"] if url == previous["url"] else "")
            if not _WORKER_URL.fullmatch(url) or not _KEY.fullmatch(key):
                raise ValueError("Укажите HTTPS-адрес workers.dev и ключ из 64 строчных шестнадцатеричных символов.")
            data = {"url": url, "key": key, "enabled": enabled, "share_chats": share_chats, "agent_enabled": share_chats and agent_enabled}
            if enabled and (not previous["enabled"] or url != previous["url"] or key != previous["key"] or not self.online):
                if self._request(data, "check").get("version") != 1:
                    raise ValueError("Этот Worker использует другую версию Jarvis Remote.")
            _SETTINGS.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
            path = None
            try:
                with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=_SETTINGS.parent, delete=False) as output:
                    path = Path(output.name)
                    json.dump(data, output)
                os.replace(path, _SETTINGS)
            finally:
                if path is not None:
                    path.unlink(missing_ok=True)
            self.stop()
            self.start()

    def invite(self):
        import qrcode

        with self.lock:
            data = self.settings()
            if not data["enabled"] or not self.online:
                raise ValueError("Дождитесь подключения Jarvis к Worker.")
            token = secrets.token_hex(32)
            self._request(data, "invite", invite=token)
            url = f'{data["url"]}/#pair={token}'
            image = qrcode.make(url)
            buffer = io.BytesIO()
            image.save(buffer, format="PNG")
            return {"url": url, "qr": "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode(), "expires_in": 180}

    def revoke(self):
        with self.lock:
            self._request(self.settings(), "revoke")

    def start(self):
        with self.lock:
            data = self.settings()
            if data["enabled"] and (self.thread is None or not self.thread.is_alive()):
                self.shutdown = threading.Event()
                self.thread = threading.Thread(target=self._listen, args=(data, self.shutdown), daemon=True)
                self.thread.start()

    def stop(self):
        with self.lock:
            self.shutdown.set()
            self.online = False
            self.thread = None

    def _set_online(self, shutdown, value):
        with self.lock:
            if self.shutdown is shutdown and not shutdown.is_set():
                self.online = value

    def _listen(self, data, shutdown):
        from websockets.exceptions import WebSocketException
        from websockets.sync.client import connect

        url = "wss://" + data["url"][8:] + "/relay/host/socket"
        delay = 1
        while not shutdown.is_set():
            try:
                with connect(url, additional_headers={"Authorization": f'Bearer {data["key"]}'},
                             open_timeout=6, close_timeout=1, max_size=32_000,
                             ping_interval=20, ping_timeout=45,
                             logger=_RelaySocketLogger(_LOGGER, {})) as socket:
                    delay = 1
                    self._receive(socket, shutdown, data.get("share_chats") is True, data.get("agent_enabled") is True)
            except (OSError, WebSocketException, TimeoutError, ValueError):
                pass
            finally:
                self._set_online(shutdown, False)
            shutdown.wait(delay)
            delay = min(delay * 2, 30)

    def _receive(self, socket, shutdown, share_chats=False, agent_enabled=False):
        stop_reply = threading.Event()
        reply = None
        active_peer = None
        active_grant = None
        messages = []
        last_sync = 0.0
        upload = None
        ui_slots = threading.BoundedSemaphore(4)
        try:
            while not shutdown.is_set():
                try:
                    frame = json.loads(socket.recv(timeout=1))
                except TimeoutError:
                    continue
                if not isinstance(frame, dict):
                    continue
                action = frame.get("type")
                if action == "ready":
                    self._set_online(shutdown, True)
                    continue
                peer = frame.get("peer")
                if not isinstance(peer, str) or len(peer) != 36:
                    continue
                grant = frame.get("grant")
                if action == "ui_part":
                    request_id, part = frame.get("request"), frame.get("text")
                    if not isinstance(request_id, str) or not isinstance(part, str) or len(part) > 4500:
                        continue
                    if frame.get("first") is True:
                        upload = (peer, request_id, io.StringIO(), time.monotonic())
                    if (not upload or upload[:2] != (peer, request_id)
                            or time.monotonic() - upload[3] > 60):
                        continue
                    upload[2].write(part)
                    if upload[2].tell() > 4_000_000:
                        upload = None
                        continue
                    if frame.get("last") is not True:
                        continue
                    try:
                        args = json.loads(upload[2].getvalue())
                    except ValueError:
                        upload = None
                        continue
                    upload = None
                    frame = {**frame, "operation": "start", "args": args}
                    action = "ui"
                if action == "ui" and self.ui_action:
                    request_id = frame.get("request")
                    if not isinstance(grant, str) or not isinstance(request_id, str) or not re.fullmatch(r"[a-z0-9-]{1,40}", request_id):
                        continue
                    if ui_slots.acquire(blocking=False):
                        threading.Thread(target=self._handle_ui, args=(socket, peer, grant, request_id,
                                         frame, share_chats, agent_enabled, ui_slots), daemon=True).start()
                    else:
                        self._send_ui(socket, peer, request_id, 429, {"detail": "Jarvis занят, повторите запрос."})
                    continue
                if action == "sync":
                    now = time.monotonic()
                    if now - last_sync >= 0.8:
                        last_sync = now
                        self._send_snapshot(socket, peer, frame, share_chats, agent_enabled)
                    continue
                if action in {"stop", "answer"} and share_chats and agent_enabled and isinstance(grant, str) and self.agent_action:
                    answer, prompt_id = frame.get("text"), frame.get("prompt_id")
                    if action == "stop" or (isinstance(prompt_id, str) and isinstance(answer, str) and 0 < len(answer) <= 3000):
                        try:
                            self.agent_action(grant, action, prompt_id, answer)
                        except Exception:
                            socket.send(json.dumps({"peer": peer, "type": "error", "text": "Действие больше недоступно."}))
                    continue
                if action in {"stop", "disconnect"} and peer == active_peer and not share_chats:
                    stop_reply.set()
                if action != "chat":
                    continue
                message, grant = frame.get("text"), frame.get("grant")
                if not isinstance(grant, str) or len(grant) != 36:
                    continue
                if not isinstance(message, str) or not 0 < len(message.strip()) <= 3000:
                    socket.send(json.dumps({"peer": peer, "type": "error", "text": "Введите до 3000 символов."}))
                    continue
                if reply and reply.is_alive():
                    socket.send(json.dumps({"peer": peer, "type": "error", "text": "Предыдущий запрос ещё обрабатывается."}))
                    continue
                active_peer = peer
                if grant != active_grant:
                    active_grant = grant
                    messages = []
                stop_reply = threading.Event()
                if share_chats and not agent_enabled:
                    socket.send(json.dumps({"peer": peer, "type": "error", "text": "Разрешите запуск агента с телефона в настройках на Mac."}))
                    continue
                if share_chats and self.run_agent:
                    chat = frame.get("chat")
                    if chat is not None and (not isinstance(chat, str) or not re.fullmatch(r"[A-Za-z0-9_-]{6,64}", chat)):
                        socket.send(json.dumps({"peer": peer, "type": "error", "text": "Чат не найден."}))
                        continue
                    reply = threading.Thread(
                        target=self._agent_reply, args=(socket, peer, grant, chat, message.strip()), daemon=True,
                    )
                else:
                    reply = threading.Thread(
                        target=self._reply, args=(socket, peer, message.strip(), messages, stop_reply, shutdown), daemon=True,
                    )
                reply.start()
        finally:
            stop_reply.set()

    @staticmethod
    def _send_ui(socket, peer, request_id, status, data, *, part_size=2000):
        from websockets.exceptions import WebSocketException

        payload = json.dumps(data, ensure_ascii=False, separators=(",", ":"))
        try:
            for offset in range(0, len(payload), part_size):
                socket.send(json.dumps({"peer": peer, "type": "ui", "data": {
                    "request": request_id, "status": status,
                    "part": payload[offset:offset + part_size], "last": offset + part_size >= len(payload),
                }}, ensure_ascii=False))
        except (OSError, WebSocketException):
            pass

    def _handle_ui(self, socket, peer, grant, request_id, frame, shared, enabled, slots):
        from fastapi import HTTPException

        try:
            if not shared:
                raise HTTPException(403, "Включите синхронизацию чатов в настройках Jarvis на Mac.")
            args = frame.get("args")
            if not isinstance(args, dict):
                raise HTTPException(400, "Некорректный запрос.")
            operation = frame.get("operation")
            result = self.ui_action(grant, operation, args, enabled)
            self._send_ui(socket, peer, request_id, 200, result, part_size=12000 if operation == "attachment" else 2000)
        except HTTPException as error:
            self._send_ui(socket, peer, request_id, error.status_code, {"detail": error.detail})
        except (TypeError, ValueError, KeyError):
            self._send_ui(socket, peer, request_id, 400, {"detail": "Некорректные параметры."})
        except Exception:
            self._send_ui(socket, peer, request_id, 500, {"detail": "Ошибка обработки запроса на Mac."})
        finally:
            slots.release()

    def _send_snapshot(self, socket, peer, frame, share_chats, agent_enabled=False):
        data = {"shared": False}
        if share_chats and self.snapshot:
            try:
                data = {"shared": True, "agent_enabled": agent_enabled, **self.snapshot(frame.get("chat"), frame.get("revision"), frame.get("grant"))}
            except (RuntimeError, OSError, ValueError):
                data = {"shared": True, "unavailable": True}
        packet = {"peer": peer, "type": "snapshot", "data": data}
        payload = json.dumps(packet, ensure_ascii=False)
        if len(payload.encode("utf-8")) > 24000:
            data.pop("plan", None)
            data.pop("live", None)
            data.pop("messages", None)
            data.pop("revision", None)
            payload = json.dumps(packet, ensure_ascii=False)
        socket.send(payload)

    def _agent_reply(self, socket, peer, grant, chat, message):
        from websockets.exceptions import WebSocketException

        def send(kind, text=""):
            try:
                socket.send(json.dumps({"peer": peer, "type": kind, "text": text}, ensure_ascii=False))
            except (OSError, WebSocketException):
                # The Mac task can finish and save even if the phone goes offline.
                pass

        try:
            self.run_agent(grant, chat, message, send)
        except Exception:
            send("error", "Не удалось выполнить задачу на Mac.")

    def _reply(self, socket, peer, message, messages, stop_reply, shutdown):
        from websockets.exceptions import WebSocketException

        def send(kind, text=""):
            if not shutdown.is_set():
                socket.send(json.dumps({"peer": peer, "type": kind, "text": text}, ensure_ascii=False))

        try:
            if not self.chat_lock.acquire(blocking=False):
                send("error", "Jarvis занят на Mac. Повторите запрос позже.")
                return
            try:
                agent = self.agent()
                turn = {"role": "user", "content": message}
                payload = agent._prepare_payload_for_backend({
                    "stream": True,
                    "max_tokens": min(2048, agent.max_tokens),
                    "messages": [*messages, turn],
                })
                if stop_reply.is_set() or shutdown.is_set():
                    send("done")
                    return
                answer = []
                with requests.post(agent.api_url, json=payload, timeout=(5, 90), stream=True) as response:
                    response.raise_for_status()
                    for line in response.iter_lines(chunk_size=64):
                        if stop_reply.is_set() or shutdown.is_set():
                            break
                        if not line.startswith(b"data:"):
                            continue
                        raw = line[5:].strip()
                        if raw == b"[DONE]":
                            break
                        choice = (json.loads(raw).get("choices") or [{}])[0]
                        text = (choice.get("delta") or {}).get("content")
                        if isinstance(text, str) and text:
                            answer.append(text)
                            for start in range(0, len(text), 3000):
                                send("delta", text[start:start + 3000])
                if answer and not stop_reply.is_set():
                    messages.extend([turn, {"role": "assistant", "content": "".join(answer)[:4000]}])
                    del messages[:-6]
                send("done")
            finally:
                self.chat_lock.release()
        except (requests.RequestException, ValueError):
            try:
                send("error", "Локальная модель недоступна или не ответила. Проверьте её на Mac.")
            except (OSError, WebSocketException):
                pass
        except (OSError, WebSocketException):
            pass
