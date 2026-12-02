"""Local credentials for the optional web search providers."""

from __future__ import annotations

import json
import os
import tempfile
from pathlib import Path
from threading import Lock
from typing import Any


BASE_DIR = Path(__file__).resolve().parent.parent
SECRET_FILE = BASE_DIR / "jarvis_web_search_secret.json"
_WRITE_LOCK = Lock()


def _read_settings() -> dict[str, Any]:
    try:
        payload = json.loads(SECRET_FILE.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    return payload if isinstance(payload, dict) else {}


def _write_settings(payload: dict[str, Any]) -> None:
    temporary_path = None
    try:
        if not payload:
            SECRET_FILE.unlink(missing_ok=True)
            return
        # NamedTemporaryFile creates a private file. Replace atomically for concurrent readers.
        with tempfile.NamedTemporaryFile(
            mode="w", encoding="utf-8", dir=SECRET_FILE.parent, delete=False
        ) as file:
            temporary_path = Path(file.name)
            json.dump(payload, file, ensure_ascii=False, indent=2)
        os.replace(temporary_path, SECRET_FILE)
    except OSError as error:
        raise ValueError("Не удалось сохранить настройки поиска.") from error
    finally:
        if temporary_path is not None:
            temporary_path.unlink(missing_ok=True)


def get_brave_search_settings() -> tuple[bool, str]:
    payload = _read_settings()
    api_key = str(payload.get("brave_api_key") or "").strip()
    return bool(api_key and payload.get("brave_enabled") is True), api_key


def set_brave_search_settings(*, enabled: bool | None, api_key: str | None, clear: bool = False) -> None:
    with _WRITE_LOCK:
        payload = _read_settings()
        payload.pop("api_key", None)  # Retire the old Google credential on the next settings save.
        if clear:
            payload.pop("brave_api_key", None)
            payload.pop("brave_enabled", None)
        else:
            if api_key:
                api_key = api_key.strip()
                if len(api_key) < 10 or not api_key.isascii() or not api_key.isprintable() or " " in api_key:
                    raise ValueError("Вставьте ключ Brave целиком, без пробелов.")
                payload["brave_api_key"] = api_key
            if enabled is not None:
                if enabled and not payload.get("brave_api_key"):
                    raise ValueError("Вставьте API-ключ, чтобы включить Brave Search.")
                payload["brave_enabled"] = enabled
        _write_settings(payload)


def mask_api_key(api_key: str) -> str:
    if len(api_key) <= 10:
        return "•" * max(len(api_key), 4)
    return f"{api_key[:6]}…{api_key[-4:]}"
