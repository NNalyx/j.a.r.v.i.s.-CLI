"""Поиск Google через реальный установленный Chrome пользователя.

Модуль запускает бинарный `/Applications/Google Chrome.app` (а не бандловый Chromium),
используя постоянный профиль Jarvis: `~/Library/Application Support/Jarvis/ChromeProfile`.

Почему так, а не как в старом `_search_with_google_playwright`:
  - свежий headless-профиль без cookies/history — первый признак автоматизации для Google;
  - подмена user-agent и удаление navigator.webdriver сами по себе легко детектируются.
Постоянный профиль копит consent-cookie, историю и trust-сигналы и со временем выглядит
как живой браузер пользователя. Jarvis использует отдельный user_data_dir, поэтому его запуск
не мешает открытому обычному Chrome (профили не конфликтуют).

Важное ограничение: если исходящий IP самой сети помечен Google как датацентр/VPN, страница
/sorry показывается независимо от браузера и fingerprint-трюков не помогут. Тогда остаётся
интерактивная авторизация (`interactive_login`), прокси с домашним выходом или поисковый API.

Режимы подключения (по приоритету):
  1) CDP к живому Chrome пользователя — `open_user_chrome_with_debugging()`, самый высокий траст;
  2) автономный запуск постоянного профиля Jarvis (`launch_persistent_context(channel="chrome")`).

Переменные окружения:
  JARVIS_CHROME_CDP_URL     debug-эндпоинт Chrome (по умолчанию http://127.0.0.1:9223);
  JARVIS_CHROME_PROXY       --proxy-server для Chrome, например socks5://host:port;
  JARVIS_GOOGLE_VISIBLE=1   запускать видимое окно вместо headless.

Ручной тест:  venv/bin/python -m jarvis_tools.google_browser "запрос"
              ... google_browser.py --debug-chrome    поднять Chrome с debug-портом (CDP)
              ... google_browser.py --login           видимое окно для входа/капчи
"""

from __future__ import annotations

import os
import re
import sys

import subprocess  # запуск Chrome пользователя с --remote-debugging-port.
import time
from pathlib import Path
from typing import Any, Dict, List

from jarvis_core.types import ToolResult


PROFILE_DIR = Path.home() / "Library" / "Application Support" / "Jarvis" / "ChromeProfile"
_CHALLENGE_COOLDOWN_SECONDS = 90.0

_BLOCKED_MARKERS = (
    "unusual traffic",
    "not a robot",
    "/sorry/",
    "на ваш компьютер или сеть отправляется необычный трафик",
)

_last_challenge_ts: float = 0.0

# Опциональный режим "присоединиться к уже запущенному Chrome пользователя" (CDP). Если пользователь сам запустил
# свой обычный браузер с --remote-debugging-port, Jarvis использует именно его живой залогиненный профиль — это
# самый надёжный способ пройти антибот, когда отдельный запуск профиля Google блокирует по IP-репутации сети.
_CDP_URL = os.environ.get("JARVIS_CHROME_CDP_URL", "http://127.0.0.1:9223")


def _cdp_available() -> bool:
    """Быстро (<=800 мс) проверяет, поднят ли debug-эндпоинт Chrome."""
    try:
        import json as _json
        from urllib.request import urlopen

        with urlopen(f"{_CDP_URL}/json/version", timeout=0.8) as response:  # noqa: S310 — только localhost по умолчанию.
            payload = _json.loads(response.read().decode("utf-8", "ignore"))
            return bool(payload.get("webSocketDebuggerUrl") or payload.get("Browser"))
    except Exception:
        return False


def _visible_mode() -> bool:
    return os.environ.get("JARVIS_GOOGLE_VISIBLE", "").lower() in ("1", "true", "yes")


# Выходной адрес сети для Google важнее любого fingerprint-трюка: если IP помечен как датацентр/VPN,
# /sorry показывается даже в настоящем Chrome. Через прокси (домашний/residential или свой роутер) тот же
# профиль отдаёт обычную выдачу. Формат значения: http://127.0.0.1:8080 либо socks5://host:port.
_PROXY_SERVER = os.environ.get("JARVIS_CHROME_PROXY", "").strip()


def _locale_for(query: str) -> tuple[str, str]:
    """Язык/регион выдачи по алфавиту запроса (кириллица → ru/RU, иначе en-US/US)."""
    return ("ru", "RU") if any("\u0400" <= char <= "\u04ff" for char in query) else ("en-US", "US")



def search_with_user_chrome(query: str, timeout_ms: int = 15_000) -> ToolResult:
    """Ищет через реальный Chrome пользователя с постоянным профилем Jarvis.

    Формат успешного результата идентичен остальным провайдерам (`_format_search_results`),
    поэтому UI и LLM-вход не меняются. При anti-bot проверке возвращает success=False, чтобы
    вызывающий код ушёл к резервным провайдерам (Bing/DDG), а не отдавал пустую выдачу.
    """
    global _last_challenge_ts

    query = str(query or "").strip()
    if not query:
        return ToolResult(False, None, "Search query is empty.")

    # Небуферизованный спам запросами на заблокированном IP только усугубляет репутацию профиля.
    now = time.time()
    if _last_challenge_ts and (now - _last_challenge_ts) < _CHALLENGE_COOLDOWN_SECONDS:
        return ToolResult(False, None, "Google recently showed an anti-bot challenge; falling back to other providers.")

    try:
        from playwright.sync_api import sync_playwright  # ленивый импорт как в остальном коде проекта.
    except ImportError as exc:
        return ToolResult(False, None, f"Playwright не установлен в интерпретаторе приложения ({exc}).")


    PROFILE_DIR.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        page = None          # страница на которой выполняется поиск.
        close_scope = ""     # что закрывать в конце: "page" для CDP-режима (браузер пользователя не трогаем) / иначе context Jarvis.
        provider_label = "Google Chrome (профиль)"

        try:  # один общий try на весь сценарий запуска+поиска, чтобы finally всегда подчистил ресурсы.
            if _cdp_available():  # режим присоединения к живому браузеру пользователя — самый высокий шанс пройти антибот.
                browser = p.chromium.connect_over_cdp(_CDP_URL)
                context = browser.contexts[0] if browser.contexts else browser.new_context()
                page, close_scope = (context.new_page(), "page")
                provider_label = "Google Chrome (живая сессия пользователя)"

            else:  # автономный запуск отдельного постоянного профиля Jarvis.
                context = p.chromium.launch_persistent_context(  # именно установленный Google Chrome пользователя, а не бандловый Chromium.
                    str(PROFILE_DIR),
                    channel="chrome",
                    headless=not _visible_mode(),
                    args=[
                        "--disable-blink-features=AutomationControlled",  # скрывает признак автоматизации из Blink.
                        *([f"--proxy-server={_PROXY_SERVER}"] if _PROXY_SERVER else []),
                        *(["--no-sandbox"] if os.geteuid() == 0 else []),
                    ],
                )

                page, close_scope = (context.pages[0] if context.pages else context.new_page(), "context")

            language, region = _locale_for(query)  # выдача по алфавиту запроса: RU-запрос → ru/RU.
            search_url = (
                "https://www.google.com/search?q=" + query.replace(" ", "+")
                + f"&hl={language}&gl={region}&num=10"
            )
            page.goto(search_url, wait_until="domcontentloaded", timeout=timeout_ms)

            _dismiss_consent(page)

            results_ready = False
            for _ in range(8):  # выдача рендерится постепенно; ждём максимум ~4 секунды.
                if (page.query_selector("div[role='main'] div.g") or page.query_selector_all("#search .g")):
                    results_ready = True
                    break
                time.sleep(0.5)

            current_url = (page.url or "").lower()
            try:
                body_text_lower = (page.inner_text("body", timeout=3_000)[:1200] if page.query_selector("body") else "").lower()
            except Exception:
                body_text_lower = ""

            if any(marker in current_url for marker in _BLOCKED_MARKERS) or any(
                marker in body_text_lower for marker in _BLOCKED_MARKERS
            ):
                _last_challenge_ts = time.time()
                return ToolResult(
                    False, None,
                    "Google anti-bot challenge (unusual traffic / капча). Блокировка зависит от исходящего IP, а не от браузера: "
                    f"прогрейте профиль через google_browser.interactive_login() или задайте JARVIS_CHROME_PROXY с домашним/residential выходом. Профиль: {PROFILE_DIR}",
                )

            if not results_ready:  # ни результатов, ни явной капчи — ждём ещё немного или сдаёмся в пользу резервов.
                time.sleep(1)
                if not (page.query_selector("div[role='main'] div.g") or page.query_selector_all("#search .g")):
                    return ToolResult(False, None, "Google-выдача не отрисовалась (медленная сеть или изменённая разметка).")

            search_results = _parse_google_results(page)
            if not search_results:
                combined = body_text_lower + current_url
                if any(marker in combined for marker in ("did not match any documents", "ничего не найдено")):
                    return ToolResult(False, None, f"No search results found for query: {query[:200]}")
                return ToolResult(False, None, "Результаты загрузились, но разметка не распарсилась (Google поменял вёрстку?).")

            from .utils import _format_search_results  # единый формат для всех провайдеров.
            return _format_search_results(search_results, provider_label)
        except Exception as exc:
            return ToolResult(False, None, f"Поиск через Google Chrome недоступен ({str(exc)[:250]})")
        finally:
            try:  # в CDP-режиме закрываем только свою вкладку — чужой браузер пользователя не трогаем.
                if close_scope == "page" and page is not None:
                    page.close()
                elif close_scope == "context":
                    context.close()
            except Exception:  # чистим ресурсы в любом случае; ошибка закрытия не должна тонить результат поиска.
                pass


def _dismiss_consent(page: Any) -> bool:
    """Закрывает первозапусковый consent-диалог Google (обычное согласие, не обход капчи)."""
    for selector in ('button[aria-label*="Принять все"]', "form#L2AGLb button", 'button[aria-label*="Accept all"]'):
        try:
            button = page.query_selector(selector)
            if button and (not hasattr(button, "is_visible") or button.is_visible()):
                button.click(timeout=1_500)
                return True
        except Exception:
            continue
    return False


def _parse_google_results(page: Any) -> List[Dict[str, str]]:
    """Извлекает title/link/snippet; селекторы покрывают несколько поколений разметки."""
    from .utils import _extract_real_search_url

    results: List[Dict[str, str]] = []
    seen_links = set()
    for selector in ("#search .g", "div[role='main'] div.g"):
        try:
            blocks = page.query_selector_all(selector)
        except Exception:
            continue
        if not blocks:
            continue

        for block in blocks[:15]:  # ограничиваем выдачу чтобы не собрать мусор из каруселей "похожие запросы".
            try:
                link_elem = block.query_selector("a[href]")
                if not link_elem:
                    continue
                url = _extract_real_search_url(link_elem.get_attribute("href") or "")
                host_match = re.match(r"https?://([^/]+)", url)
                host = (host_match.group(1).lower() if host_match else "")
                if not url.startswith(("http", "https")) or any(bad in host for bad in ("google.com", "gstatic.com", "youtube.com")):
                    continue

                title_elem = block.query_selector("h3")
                title = re.sub(r"\s+", " ", (title_elem.inner_text() if title_elem else "").strip())
                snippet = ""
                for snip_sel in ("div.VwiC3b", "span.aCOpRe", ".text-search-result"):  # перебор до первого непустого.
                    elem = block.query_selector(snip_sel)
                    if elem and (snippet := re.sub(r"\s+", " ", elem.inner_text().strip())):
                        break

                key = url.split("#", 1)[0].rstrip("/")
                if len(title) < 4 or not key or key in seen_links:
                    continue
                seen_links.add(key)
                results.append({"title": title, "link": url, "snippet": snippet[:280]})
            except Exception:
                continue

        if results:  # первый сработавший селектор — победа; дублировать через остальные не нужно.
            break
    return results


def interactive_login() -> ToolResult:
    """Один раз открывает видимый Chrome с профилем Jarvis, чтобы войти в аккаунт/решить капчу вручную."""
    try:
        from playwright.sync_api import sync_playwright  # noqa: WPS433
    except ImportError as exc:
        return ToolResult(False, None, f"Playwright не установлен ({exc}).")

    PROFILE_DIR.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        try:
            context = p.chromium.launch_persistent_context(str(PROFILE_DIR), channel="chrome", headless=False)
        except Exception as exc:
            return ToolResult(False, None, f"Не удалось запустить Chrome для входа ({str(exc)[:250]})")

        page = context.pages[0] if context.pages else context.new_page()
        try:
            page.goto("https://www.google.com/", wait_until="domcontentloaded", timeout=30_000)
            print(f"[google_browser] Окно Chrome открыто (профиль {PROFILE_DIR}). Войдите/решите проверку и закройте окно — ожидание до 5 минут.")
            page.wait_for_timeout(300_000)
        except Exception:
            pass
        finally:
            try:
                context.close()
            except Exception:
                pass

    return ToolResult(True, {"profile_dir": str(PROFILE_DIR)}, "Профиль прогрет — повторите поиск.")


def open_user_chrome_with_debugging(port: int = 9223) -> ToolResult:
    """Запускает обычный Chrome пользователя с debug-портом для CDP-подключения Jarvis.

    Самый надёжный обход антибота: Jarvis подключается к живому браузеру, где уже есть logged-in
    Google-сессия и история профиля. Обязательное условие — других окон Chrome быть не должно, иначе
    macOS поднимет новую вкладку в существующем процессе без debug-порта (и профиль будет заблокирован).
    """
    chrome_bin = Path("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    if not chrome_bin.exists():  # pragma: no cover — зависит от установки пользователя.
        return ToolResult(False, None, "Google Chrome не найден по стандартному пути /Applications.")

    running_chrome = subprocess.run(  # другой процесс Chrome помешает: профиль блокируется, флаг игнорируется.
        ["pgrep", "-f", f"{chrome_bin.parent}/Google Chrome"], capture_output=True)

    if _cdp_available():  # pragma: no cover — зависит от внешних процессов.
        return ToolResult(True, {"cdp_url": _CDP_URL}, "Chrome со debug-портом уже запущен — Jarvis подключится сам.")
    if running_chrome.returncode == 0:
        return ToolResult(
            False, None,
            f"Chrome открыт без debug-порта ({port}). Закройте все его окна и повторите команду "
            "`venv/bin/python -m jarvis_tools.google_browser --debug-chrome`.",
        )

    subprocess.Popen(  # noqa: S108 — штатный запуск приложения пользователя (профиль по умолчанию).
        [str(chrome_bin), f"--remote-debugging-port={port}", "--remote-allow-origins=*"],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, start_new_session=True)

    for _ in range(20):  # ждём появления debug-эндпоинта максимум ~4 секунды.
        if _cdp_available():
            return ToolResult(True, {"cdp_url": _CDP_URL}, f"Chrome с профилем пользователя слушает {port} — поиск пойдёт через него.")
        time.sleep(0.2)

    return ToolResult(False, None, f"Debug-порт {port} не появился: проверьте, что Chrome запущен без других окон.")



if __name__ == "__main__":  # ручной тест из терминала.
    arguments = sys.argv[1:]

    if "--debug-chrome" in arguments:  # поднять Chrome пользователя с debug-портом (CDP-режим).
        outcome = open_user_chrome_with_debugging()
    elif "--login" in arguments:  # видимое окно для ручного входа/решения капчи.
        outcome = interactive_login()
    else:
        target_query = " ".join(arg for arg in arguments if not arg.startswith("--")) or "playwright persistent context"
        outcome = search_with_user_chrome(target_query)

    print(outcome.data["formatted"] if outcome.success else f"[ошибка] {outcome.error}")
