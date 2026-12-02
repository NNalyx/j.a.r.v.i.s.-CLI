"""Package the responsive desktop chat UI for a standalone Cloudflare deploy."""

from hashlib import sha256
from pathlib import Path
from shutil import copyfile

relay = Path(__file__).resolve().parent
root = relay.parents[1]
public = relay / "public"
assets = ["app.js", "app.css", "vendor/highlight.min.js", "vendor/atom-one-dark.min.css", "vendor/HLJS-LICENSE.txt"]
digest = sha256()
for name in assets:
    source = root / name
    target = public / "static" / name
    target.parent.mkdir(parents=True, exist_ok=True)
    copyfile(source, target)
    digest.update(source.read_bytes())
for name in ("phone-session.js", "phone-app.js", "phone-app.css"):
    digest.update((public / name).read_bytes())
version = digest.hexdigest()[:16]
html = (root / "index.html").read_text(encoding="utf-8")
html = html.replace('  <script>window.API_TOKEN = "{{API_TOKEN}}";</script>\n', "")
html = html.replace('<html lang="ru">', '<html lang="ru" class="phone-relay-page">')
html = html.replace('width=device-width, initial-scale=1.0', 'width=device-width, initial-scale=1.0, viewport-fit=cover')
html = html.replace("<body>", '<body class="phone-relay-ui">')
html = html.replace('<h1>Jarvis</h1>', '<h1>Jarvis</h1>\n        <a id="phone-legacy-link" class="hint hidden" href="/legacy.html">Открыть прежний интерфейс</a>')
html = html.replace(
    '<span id="loading-status-text">Ожидание запуска...</span>',
    '<span id="loading-status-text" role="status">Подключаюсь к Jarvis на Mac…</span>',
)
html = html.replace(
    'role="status">Подключаюсь к Jarvis на Mac…</span>\n      </div>',
    'role="status">Подключаюсь к Jarvis на Mac…</span>\n      </div>\n'
    '      <button id="phone-retry" class="ghost hidden" type="button">Повторить подключение</button>',
)
html = html.replace('<head>', f'<head>\n  <link rel="stylesheet" href="/phone-app.css?v={version}">')
html = html.replace('<button id="voice-message-btn"', '''
              <input id="phone-attachment" type="file" accept="image/*" multiple hidden>
              <button id="phone-attach-btn" class="icon-action hidden" type="button" aria-label="Прикрепить изображение">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">
                  <path d="M21 11.5l-8.7 8.7a5 5 0 0 1-7.1-7.1l9.4-9.4a3 3 0 0 1 4.2 4.2l-9.4 9.4a1 1 0 0 1-1.4-1.4l8.7-8.7"/>
                </svg>
              </button>
              <button id="voice-message-btn"''')
html = html.replace('  <script src="/static/app.js', f'  <script src="/phone-session.js?v={version}"></script>\n  <script src="/phone-app.js?v={version}"></script>\n  <script src="/static/app.js')
panel = html.index('>', html.index('id="settings-model"')) + 1
html = html[:panel] + '''
          <section class="settings-panel" id="phone-model-panel">
            <h3 id="phone-model-label">Модель на Mac</h3>
            <p class="hint">Jarvis использует выбранную на Mac модель и её инструменты.</p>
          </section>''' + html[panel:]
html = "\n".join(line.rstrip() for line in html.splitlines()) + "\n"
(public / "index.html").write_text(html.replace("{{ASSET_VERSION}}", version), encoding="utf-8")
