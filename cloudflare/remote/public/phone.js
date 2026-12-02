const status = document.querySelector("#status");
const composer = document.querySelector("#composer");
const input = document.querySelector("#message");
const conversation = document.querySelector("#conversation");
const send = document.querySelector("#send");
const stop = document.querySelector("#stop");
const chatMenu = document.querySelector("#chat-menu");
const chatList = document.querySelector("#chat-list");
const desktop = document.querySelector("#desktop-chat");
const chatTitle = document.querySelector("#chat-title");
const contextMeter = document.querySelector("#context-meter");
const contextCaption = document.querySelector("#context-caption");
const contextCounts = document.querySelector("#context-counts");
const activity = document.querySelector("#activity");
const plan = document.querySelector("#plan");
const planTitle = document.querySelector("#plan-title");
const planSteps = document.querySelector("#plan-steps");
const desktopMessages = document.querySelector("#desktop-messages");
const desktopLive = document.querySelector("#desktop-live");
const phases = {
  starting: "Запускает задачу", prefill: "Обрабатывает контекст", thinking: "Готовит следующий шаг",
  tool: "Использует инструмент", answer: "Пишет ответ", compaction: "Сжимает контекст", finishing: "Завершает задачу",
};
const number = new Intl.NumberFormat("ru");
let shared = false;
let active = false;
let busy = false;
let agentEnabled = false;
let synced = false;
let noticeUntil = 0;
let activePrompt = null;
const answerForm = document.querySelector("#answer-form");
const answerText = document.querySelector("#answer-text");
const answerQuestion = document.querySelector("#answer-question");
let selection = "";
let loaded = null;
let revision = null;
let syncTimer;
let chatListKey = "";

let socket;
let online = false;
let pending = false;
let reply;
let retry = 1000;
let retryTimer;
let heartbeatTimer;
let probeTimer;
let connecting = false;

function controls() {
  send.disabled = !online || pending || (shared && (busy || !agentEnabled || (selection !== null && !loaded)));
  stop.hidden = !online || !pending;
  input.placeholder = shared && !agentEnabled ? "Разрешите запуск агента на Mac" : shared && busy ? "Jarvis выполняет задачу…" : "Напишите Jarvis…";
}

function turn(role, text) {
  const element = document.createElement("div");
  element.className = "turn " + role;
  element.textContent = text;
  conversation.append(element);
  return element;
}

function selectChat(id) {
  selection = id;
  revision = loaded = null;
  desktopMessages.replaceChildren();
  chatList.hidden = true;
  chatMenu.setAttribute("aria-expanded", "false");
  if (id === null) {
    desktop.hidden = true;
    conversation.hidden = composer.hidden = false;
  } else {
    conversation.hidden = true;
    composer.hidden = false;
    chatTitle.textContent = "Открываю чат…";
    contextCaption.textContent = "";
    contextMeter.hidden = contextCounts.hidden = activity.hidden = plan.hidden = desktopLive.hidden = answerForm.hidden = true;
    desktop.hidden = false;
  }
  controls();
  requestSync();
}

function requestSync() {
  clearTimeout(syncTimer);
  if (!online || socket?.readyState !== WebSocket.OPEN) return;
  if (document.visibilityState === "visible") {
    socket.send(JSON.stringify({ type: "sync", chat: selection, revision }));
  }
  syncTimer = setTimeout(requestSync, active ? 2500 : shared ? 8000 : 15000);
}

function renderChatList(data) {
  const key = JSON.stringify([data.chats, data.working_chat, loaded, selection]);
  if (key === chatListKey) return;
  chatListKey = key;
  const entries = [{ id: null, title: "Новый чат" }, ...(data.chats || [])];
  chatList.replaceChildren(...entries.map(({ id, title }) => {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = title;
    button.setAttribute("aria-current", String(id === (selection === null ? null : loaded)));
    if (id && id === data.working_chat) {
      const spinner = document.createElement("span");
      spinner.className = "spinner";
      spinner.setAttribute("aria-hidden", "true");
      button.prepend(spinner);
      button.setAttribute("aria-label", title + " · Jarvis работает");
    }
    button.addEventListener("click", () => selectChat(id));
    return button;
  }));
}

function renderSnapshot(data) {
  if (data.unavailable) return;
  synced = true;
  shared = data.shared;
  agentEnabled = Boolean(data.agent_enabled);
  active = Boolean(data.working_chat);
  busy = Boolean(data.busy);
  if (online && Date.now() >= noticeUntil) status.textContent = shared ? "Чаты синхронизируются с Mac" : "На Mac выключен показ чатов. Включите его и сохраните настройки.";
  answerForm.hidden = true;
  chatMenu.hidden = !shared;
  if (!shared) {
    chatList.hidden = desktop.hidden = true;
    chatMenu.setAttribute("aria-expanded", "false");
    chatList.replaceChildren();
    desktopMessages.replaceChildren();
    chatTitle.textContent = contextCaption.textContent = contextCounts.textContent = activity.textContent = desktopLive.textContent = planTitle.textContent = "";
    planSteps.replaceChildren();
    chatListKey = "";
    revision = loaded = null;
    conversation.hidden = composer.hidden = false;
  } else {
    const showDesktop = Boolean(data.chat_id && selection !== null && (!selection || selection === data.chat_id));
    if (!showDesktop && selection && !data.chats?.some(chat => chat.id === selection)) selection = null;
    if (showDesktop) {
      if (loaded !== data.chat_id) {
        desktopMessages.replaceChildren();
        loaded = data.chat_id;
      }
      chatTitle.textContent = data.title;
      if (Array.isArray(data.messages)) {
        desktopMessages.replaceChildren(...data.messages.map(({ role, text }) => {
          const message = document.createElement("div");
          message.className = "turn " + ({ user: "user", assistant: "jarvis", compaction: "compaction" }[role] || "jarvis");
          message.textContent = text;
          return message;
        }));
        revision = data.revision;
      }
      const context = data.context;
      contextMeter.hidden = contextCounts.hidden = !context?.capacity;
      contextCaption.textContent = context?.capacity
        ? `${context.exact ? "" : "≈"}${Math.round(100 * context.used / context.capacity)}% контекста` : "";
      if (context?.capacity) {
        contextMeter.max = context.capacity;
        contextMeter.value = context.used;
        contextMeter.setAttribute("aria-valuetext", `${number.format(context.used)} из ${number.format(context.capacity)} токенов`);
        contextCounts.textContent = `${number.format(context.used)} из ${number.format(context.capacity)} токенов · свободно ${number.format(context.free)}`;
      } else {
        contextCounts.textContent = "";
      }
      if (data.prompt) {
        if (activePrompt !== data.prompt.id) answerText.value = "";
        activePrompt = data.prompt.id;
        answerQuestion.textContent = data.prompt.question;
        answerForm.hidden = false;
      } else {
        activePrompt = null;
      }
      const step = data.working_chat === data.chat_id ? data.activity : null;
      activity.hidden = !step;
      activity.textContent = step ? [
        phases[step.phase], step.tool, step.task,
        Number.isInteger(step.processed) && step.total ? `${number.format(step.processed)} / ${number.format(step.total)} ток.` : null,
        Number.isInteger(step.tokens) ? `${number.format(step.tokens)} ток.` : null,
      ].filter(Boolean).join(" · ") : "";
      desktopLive.hidden = !data.live;
      desktopLive.textContent = data.live || "";
      plan.hidden = !data.plan?.steps?.length;
      if (!plan.hidden) {
        const done = data.plan.steps.filter(item => item.done).length;
        planTitle.textContent = `${data.plan.title} · ${done}/${data.plan.steps.length}`;
        planSteps.replaceChildren(...data.plan.steps.map(item => {
          const row = document.createElement("li");
          row.dataset.done = item.done;
          row.textContent = (item.done ? "✓ " : "") + item.text;
          return row;
        }));
      }
    }
    desktop.hidden = !showDesktop;
    conversation.hidden = showDesktop;
    composer.hidden = false;
    renderChatList(data);
  }
  controls();
  clearTimeout(syncTimer);
  syncTimer = setTimeout(requestSync, active ? 2500 : shared ? 8000 : 15000);
}

chatMenu.addEventListener("click", () => {
  chatList.hidden = !chatList.hidden;
  chatMenu.setAttribute("aria-expanded", String(!chatList.hidden));
});
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") requestSync(); });

function clearDesktop() {
  renderSnapshot({ shared: false });
  clearTimeout(syncTimer);
  selection = "";
  plan.open = false;
}

function receive({ type, text, online: connected, data }) {
  if (type === "status") {
    clearTimeout(probeTimer);
    probeTimer = undefined;
    if (connected === online && synced) return;
    online = connected;
    retry = 1000;
    status.textContent = online ? "Подключено к Jarvis" : "Jarvis на Mac сейчас офлайн";
    if (online) {
      synced = false;
      requestSync();
      setTimeout(() => {
        if (online && !synced) status.textContent = "Нет ответа от синхронизации. Проверьте версии Worker и Jarvis на Mac.";
      }, 4500);
    }
    else {
      pending = false;
      reply = null;
      clearDesktop();
    }
  } else if (type === "snapshot") {
    renderSnapshot(data);
  } else if (type === "started" && shared) {
    selectChat(text);
  } else if (type === "delta" && pending) {
    reply ??= turn("jarvis", "");
    reply.append(text);
    window.scrollTo(0, document.body.scrollHeight);
  } else if (type === "done" || type === "error") {
    if (type === "error" && shared) {
      status.textContent = text;
      noticeUntil = Date.now() + 6000;
    }
    else if (type === "error") turn("jarvis", text);
    else if (!shared && pending && !reply) turn("jarvis", "Ответ не получен.");
    pending = false;
    reply = null;
    if (shared) requestSync();
  }
  controls();
}

async function connect() {
  if (connecting || socket?.readyState === WebSocket.OPEN) return;
  clearTimeout(retryTimer);
  retryTimer = undefined;
  connecting = true;
  try {
    const invite = new URLSearchParams(location.hash.slice(1)).get("pair");
    const result = await JarvisPhoneSession.authenticate(invite);
    if (result === "host_offline") return reconnect();
    if (result !== "authenticated") {
      status.textContent = JarvisPhoneSession.message(result);
      composer.hidden = true;
      return;
    }
    if (invite !== null) history.replaceState(null, "", location.pathname + location.search);
    const endpoint = new URL("/relay/phone", location.href);
    endpoint.protocol = location.protocol === "https:" ? "wss:" : "ws:";
    const connection = new WebSocket(endpoint);
    socket = connection;
    const statusTimeout = setTimeout(() => connection.close(), 10000);
    connection.onmessage = event => {
      clearTimeout(statusTimeout);
      composer.hidden = false;
      receive(JSON.parse(event.data));
    };
    connection.onclose = ({ code }) => {
      clearTimeout(statusTimeout);
      clearInterval(heartbeatTimer);
      clearTimeout(probeTimer);
      probeTimer = undefined;
      online = pending = false;
      reply = null;
      clearDesktop();
      controls();
      if (code === 4002) {
        composer.hidden = true;
        status.textContent = "Jarvis открыт в другой вкладке.";
      } else {
        reconnect();
      }
    };
    heartbeatTimer = setInterval(probeConnection, 30000);
  } catch {
    reconnect();
  } finally {
    connecting = false;
  }
}

function reconnect() {
  status.textContent = "Восстанавливаю связь…";
  clearTimeout(retryTimer);
  retryTimer = setTimeout(connect, retry);
  retry = Math.min(retry * 2, 15000);
}

function probeConnection() {
  if (document.visibilityState !== "visible") return;
  if (socket?.readyState === WebSocket.OPEN && !probeTimer) {
    socket.send(JSON.stringify({ type: "ping" }));
    probeTimer = setTimeout(() => socket.close(), 5000);
  } else if (retryTimer) {
    connect();
  }
}

window.addEventListener("online", probeConnection);
window.addEventListener("pageshow", event => { if (event.persisted) probeConnection(); });
document.addEventListener("visibilitychange", probeConnection);
window.addEventListener("hashchange", () => {
  if (!new URLSearchParams(location.hash.slice(1)).has("pair")) return;
  if (socket?.readyState === WebSocket.OPEN) socket.close();
  else connect();
});

composer.addEventListener("submit", event => {
  event.preventDefault();
  const text = input.value.trim();
  if (send.disabled || !text || socket?.readyState !== WebSocket.OPEN) return;
  socket.send(JSON.stringify({ type: "chat", text, chat: shared ? loaded : null }));
  if (!shared) turn("user", text);
  input.value = "";
  pending = true;
  reply = null;
  controls();
});
stop.addEventListener("click", () => {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ type: "stop" }));
});

answerForm.addEventListener("submit", event => {
  event.preventDefault();
  const text = answerText.value.trim();
  if (!activePrompt || !text || socket?.readyState !== WebSocket.OPEN) return;
  socket.send(JSON.stringify({ type: "answer", prompt_id: activePrompt, text }));
  answerForm.hidden = true;
});

connect();
