"""Настройки поиска через Google API (Gemini grounding).

Ключ хранится в отдельном файле `jarvis_web_search_secret.json` рядом с проектом — по той же схеме,
что и секрет Telegram-аккаунта (`telegram_account.py`): вне основного конфига, файл добавлен в .gitignore.

Если ключ задан — все запросы search_web идут через Google Search (grounding Gemini API).
Ключ пустой/файла нет — поиск работает по прежней цепочке провайдеров (Chrome/Bing/DDG/RSS).
"""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, Dict


BASE_DIR = Path(__file__).resolve().parent.parent  # корень проекта j.a.r.v.i.s.-CLI.
SECRET_FILE = BASE_DIR / "jarvis_web_search_secret.json"


def get_google_api_key() -> str:
    """Сохранённый API-ключ Google (Gemini API), пустая строка если не настроено."""
    try:
        with open(SECRET_FILE, "r", encoding="utf-8") as file:  # noqa: S201 — локальный файл настроек приложения.
            payload = json.load(file)
        return str(payload.get("api_key") or "").strip() if isinstance(payload, dict) else ""
    except Exception:
        return ""


def set_google_api_key(api_key: str | None) -> Dict[str, Any]:
    """Сохранить ключ (пустая строка/None — удалить). Возвращает актуальный статус."""
    api_key = str(api_key or "").strip() if api_key is not None else ""

    try:
        if not api_key:  # Явная очистка настройки.
            SECRET_FILE.unlink(missing_ok=True)
            return {"configured": False}

        fd = os.open(SECRET_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as file:
            json.dump({"api_key": api_key}, file, ensure_ascii=False, indent=2)
        return {"configured": True}
    except Exception as error:
        raise ValueError(f"Не удалось сохранить ключ: {error}") from error


def mask_api_key(api_key: str) -> str:
    """Ключ для отображения в UI без полного раскрытия (AIza…abc)."""
    if len(api_key) <= 10:
        return "•" * max(len(api_key), 4)
    return f"{api_key[:6]}…{api_key[-4:]}"
