const status = document.querySelector("#status");
const composer = document.querySelector("#composer");
const input = document.querySelector("#message");
const conversation = document.querySelector("#conversation");
const send = document.querySelector("#send");
const stop = document.querySelector("#stop");
let socket;
let online = false;
let pending = false;
let reply;
let retry = 1000;

function controls() {
  send.disabled = !online || pending;
  stop.hidden = !online || !pending;
}

function turn(role, text) {
  const element = document.createElement("div");
  element.className = "turn " + role;
  element.textContent = text;
  conversation.append(element);
  return element;
}

function receive({ type, text, online: connected }) {
  if (type === "status") {
    online = connected;
    retry = 1000;
    status.textContent = online ? "Подключено к Jarvis" : "Jarvis на Mac сейчас офлайн";
    if (!online) pending = false;
  } else if (type === "delta" && pending) {
    reply ??= turn("jarvis", "");
    reply.append(text);
    window.scrollTo(0, document.body.scrollHeight);
  } else if (type === "done" || type === "error") {
    if (type === "error") turn("jarvis", text);
    else if (pending && !reply) turn("jarvis", "Ответ не получен.");
    pending = false;
    reply = null;
  }
  controls();
}

async function connect() {
  try {
    const session = await fetch("/relay/session", { cache: "no-store" });
    if (session.status === 403) {
      status.textContent = "Отсканируйте новый QR-код в настройках Jarvis на Mac.";
      composer.hidden = true;
      return;
    }
    if (!session.ok) throw new Error();
    composer.hidden = false;
    const endpoint = new URL("/relay/phone", location.href);
    endpoint.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    socket = new WebSocket(endpoint);
    socket.onmessage = event => receive(JSON.parse(event.data));
    socket.onclose = ({ code }) => {
      online = pending = false;
      reply = null;
      controls();
      if ([4002, 4003].includes(code)) {
        composer.hidden = true;
        status.textContent = code === 4002 ? "Jarvis открыт в другой вкладке." : "Доступ отозван. Отсканируйте новый QR-код.";
      } else {
        reconnect();
      }
    };
  } catch {
    reconnect();
  }
}

function reconnect() {
  status.textContent = "Восстанавливаю связь…";
  setTimeout(connect, retry);
  retry = Math.min(retry * 2, 30000);
}

composer.addEventListener("submit", event => {
  event.preventDefault();
  const text = input.value.trim();
  if (send.disabled || !text || socket?.readyState !== WebSocket.OPEN) return;
  socket.send(JSON.stringify({ type: "chat", text }));
  turn("user", text);
  input.value = "";
  pending = true;
  reply = null;
  controls();
});
stop.addEventListener("click", () => {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "stop" }));
});

const invite = new URLSearchParams(location.hash.slice(1)).get("pair");
if (invite) {
  try {
    const response = await fetch("/relay/claim", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ invite }),
    });
    if (!response.ok) {
      status.textContent = response.status === 503
        ? "Jarvis офлайн. Запустите его на Mac и обновите страницу."
        : "Код недействителен. Создайте новый QR-код на Mac.";
    } else {
      history.replaceState(null, "", location.pathname);
      connect();
    }
  } catch {
    status.textContent = "Не удалось связаться с Worker. Обновите страницу.";
  }
} else {
  connect();
}
