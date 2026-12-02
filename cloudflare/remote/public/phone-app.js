(() => {
  const viewport = window.visualViewport;
  if (viewport) {
    const page = document.documentElement;
    const updateViewport = () => {
      // Keep pinch zoom available. At normal scale Safari may pan the visual
      // viewport when the keyboard opens, without resizing the layout viewport.
      if (viewport.scale !== 1 || viewport.height <= 0) return;
      page.style.setProperty("--phone-height", `${viewport.height}px`);
      page.style.setProperty("--phone-top", `${viewport.offsetTop}px`);
    };
    viewport.addEventListener("resize", updateViewport, { passive: true });
    viewport.addEventListener("scroll", updateViewport, { passive: true });
    window.addEventListener("pageshow", updateViewport);
    updateViewport();
  }

  const nativeFetch = window.fetch.bind(window);
  const pending = new Map();
  let socket;
  let online = false;
  let enabled = false;
  let initialized = false;
  let retry = 1000;
  let retryTimer;
  let connectionAttempt = 0;
  let resumeTimer;
  let heartbeatTimer;
  let preparation = 0;
  let prepareTimer;
  const retryButton = document.querySelector("#phone-retry");
  const loadingStatus = document.querySelector("#loading-status-text");
  const loadingSpinner = loadingStatus.parentElement.querySelector(".spinner");

  const json = (data, status = 200) => new Response(JSON.stringify(data), {
    status, headers: { "Content-Type": "application/json" },
  });

  function request(operation, args = {}) {
    if (!online || socket?.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error("Jarvis на Mac сейчас офлайн."));
    }
    const id = crypto.randomUUID();
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        pending.delete(id);
        reject(new Error("Mac не ответил вовремя."));
      }, operation === "summarize" ? 360000 : ["start", "attachment"].includes(operation) ? 30000 : 12000);
      pending.set(id, { resolve, reject, timeout, parts: [] });
      try {
        const payload = JSON.stringify({ type: "ui", request: id, operation, args });
        if (operation === "start" && payload.length > 12000) {
          const upload = JSON.stringify(args);
          if (upload.length > 4000000) throw new Error("Вложения превышают 4 МБ для отправки с телефона.");
          for (let offset = 0; offset < upload.length; offset += 2000) {
            socket.send(JSON.stringify({ type: "ui_part", request: id, text: upload.slice(offset, offset + 2000),
              first: offset === 0, last: offset + 2000 >= upload.length }));
          }
        } else {
          if (payload.length > 12000) throw new Error("Запрос слишком длинный.");
          socket.send(payload);
        }
      } catch (error) {
        clearTimeout(timeout);
        pending.delete(id);
        reject(error);
      }
    });
  }

  async function apiFetch(path, options, selected) {
    const url = new URL(path, location.origin);
    const method = options.method || "GET";
    const body = options.body ? JSON.parse(options.body) : {};
    const chatMatch = url.pathname.match(/^\/api\/chats\/([\w-]+)(?:\/(state|edit-message|summarize))?$/);
      const attachmentMatch = url.pathname.match(/^\/api\/chats\/([\w-]+)\/attachments\/([a-f0-9]{32})$/);
    const changesMatch = url.pathname.match(/^\/api\/changes\/([\w-]+)$/);
    try {
      if (attachmentMatch && method === "GET") {
        const [, chat, id] = attachmentMatch;
        return request("attachment", { chat, id, offset: url.searchParams.get("offset") });
      }
      if (chatMatch) {
        const [, chat, resource] = chatMatch;
        if (resource === "state") return json({ ok: true });
        if (resource === "edit-message") return request("edit", { ...body, chat });
        if (resource === "summarize") return request("summarize", { ...body, chat });
        const operation = { GET: "read", PATCH: "rename", DELETE: "delete" }[method];
        if (operation) return request(operation, { ...body, chat });
      }
      if (url.pathname === "/api/chats") return request(method === "POST" ? "create" : "chats");
      if (url.pathname === "/api/context") return request("context", { chat: selected });
      if (url.pathname === "/api/active-plan") return request("plan", { chat: selected });
      if (url.pathname === "/api/changes/rollback") return request("rollback", { ...body, chat: selected });
      if (changesMatch) return request("changes", { session: changesMatch[1] });
      if (url.pathname === "/api/chat/stop") return request("stop", { chat: selected });
      if (url.pathname === "/api/user-response") return request("answer", { ...body, chat: selected });
      if (url.pathname === "/api/settings/phone-relay/updates") {
        return request("updates", { chat: selected, revision: url.searchParams.get("revision") });
      }
      if (url.pathname === "/api/settings/phone-relay/events") {
        return request("events", { run: url.searchParams.get("run"), cursor: url.searchParams.get("cursor") });
      }
      if (url.pathname === "/api/chat/stream") {
        const response = await request("start", { message: body.message, images: body.images,
          edited: body.edited, chat: body.chat_id });
        if (!response.ok) return response;
        const { run } = await response.json();
        lastSharedRun = run;
        return sharedRunResponse(run, async cursor => {
          const page = await request("events", { run, cursor });
          if (!page.ok) throw new Error((await page.json()).detail);
          return page.json();
        });
      }
      if (url.pathname === "/api/log_frontend_perf") return json({ ok: true });
      return json({ detail: "Доступно в Jarvis на Mac." }, 403);
    } catch (error) {
      return json({ detail: error.message }, 503);
    }
  }

  function status(text, showLoader = !initialized, busy = false) {
    loadingStatus.textContent = text;
    loadingSpinner.classList.toggle("hidden", !busy);
    retryButton.classList.toggle("hidden", !showLoader || busy);
    if (showLoader) {
      document.querySelector("#loading-screen").classList.remove("hidden");
      document.querySelector(".shell").classList.add("hidden");
    } else {
      setLiveStatus(text, false);
    }
  }

  async function prepare(attempt) {
    const run = ++preparation;
    const current = () => attempt === connectionAttempt && run === preparation && online;
    try {
      const response = await request("chats");
      const data = await response.json();
      if (!current()) return;
      if (response.status === 403) {
        location.replace("/legacy.html");
        return;
      }
      if (response.status >= 500 || response.status === 429) throw new Error(data.detail);
      if (!response.ok) return status(data.detail, !initialized);
      enabled = data.agent_enabled;
      setServerState(Boolean(data.llama_server_online));
      currentModelSupportsImages = Boolean(data.selected_model_supports_images);
      document.querySelector("#phone-attach-btn")?.classList.toggle("hidden", !currentModelSupportsImages || !enabled);
      const model = document.querySelector("#phone-model-label");
      if (model) model.textContent = data.selected_model_label || "Модель на Mac";
      await loadChats();
      if (currentChatId && !isGeneratingResponse) await openChat(currentChatId);
      if (!current()) return;
      initialized = true;
      document.querySelector("#loading-screen").classList.add("hidden");
      document.querySelector(".shell").classList.remove("hidden");
      status(enabled ? "Подключено к Jarvis" : "Просмотр чатов · запуск агента отключён");
      await refreshActivePlan();
      await syncPhoneChats();
    } catch {
      if (!current()) return;
      status("Жду ответа от Jarvis на Mac…", !initialized, true);
      prepareTimer = setTimeout(() => {
        if (current()) prepare(attempt);
      }, retry);
      retry = Math.min(retry * 2, 15000);
      if (!initialized) document.querySelector("#phone-legacy-link")?.classList.remove("hidden");
    }
  }

  async function connect() {
    const attempt = ++connectionAttempt;
    clearTimeout(retryTimer);
    retryTimer = undefined;
    clearTimeout(prepareTimer);
    clearTimeout(resumeTimer);
    resumeTimer = undefined;
    clearInterval(heartbeatTimer);
    const previousSocket = socket;
    socket = undefined;
    online = false;
    previousSocket?.close();
    rejectPendingRequests();
    const invite = new URLSearchParams(location.hash.slice(1)).get("pair");
    status(invite !== null ? "Подключаю телефон по QR-коду…" : "Подключаюсь к Jarvis на Mac…", !initialized, true);
    try {
      const result = await JarvisPhoneSession.authenticate(invite);
      if (attempt !== connectionAttempt) return;
      if (result === "host_offline") {
        status("Жду запуска Jarvis на Mac…", !initialized, true);
        retryTimer = setTimeout(connect, retry);
        retry = Math.min(retry * 2, 15000);
        return;
      }
      if (result !== "authenticated") {
        initialized = false;
        clearChatLog();
        return status(JarvisPhoneSession.message(result), true);
      }
      if (invite !== null) history.replaceState(null, "", location.pathname + location.search);
      const endpoint = new URL("/relay/phone", location.href);
      endpoint.protocol = location.protocol === "https:" ? "wss:" : "ws:";
      const connection = new WebSocket(endpoint);
      socket = connection;
      const statusTimeout = setTimeout(() => connection.close(), 10000);
      connection.addEventListener("message", ({ data: raw }) => {
        if (socket !== connection) return;
        const frame = JSON.parse(raw);
        if (frame.type === "status") {
          clearTimeout(statusTimeout);
          clearTimeout(resumeTimer);
          resumeTimer = undefined;
          const wasOnline = online;
          online = Boolean(frame.online);
          if (online) {
            if (!wasOnline) {
              retry = 1000;
              prepare(attempt);
            }
          } else {
            preparation++;
            clearTimeout(prepareTimer);
            rejectPendingRequests();
            setServerState(false);
            heroBadge.textContent = "Mac офлайн";
            status("Jarvis на Mac сейчас офлайн.");
          }
        } else if (frame.type === "ui") {
          const { request: id, part, last, status: code } = frame.data;
          const entry = pending.get(id);
          if (!entry) return;
          entry.parts.push(part);
          if (last) {
            pending.delete(id);
            clearTimeout(entry.timeout);
            entry.resolve(new Response(entry.parts.join(""), {
              status: code, headers: { "Content-Type": "application/json" },
            }));
          }
        }
      });
      connection.addEventListener("close", ({ code }) => {
        clearTimeout(statusTimeout);
        if (socket !== connection) return;
        clearInterval(heartbeatTimer);
        clearTimeout(prepareTimer);
        clearTimeout(resumeTimer);
        resumeTimer = undefined;
        online = false;
        lastSharedRun = null;
        rejectPendingRequests();
        if (code === 4002) {
          initialized = false;
          clearChatLog();
          return status("Jarvis открыт в другой вкладке.", true);
        }
        reconnect();
      });
      heartbeatTimer = setInterval(probeConnection, 30000);
    } catch {
      if (attempt === connectionAttempt) {
        if (invite) status("Не удалось связаться с Worker. Повторите подключение.", true);
        else reconnect();
      }
    }
  }

  function rejectPendingRequests() {
    for (const entry of pending.values()) {
      clearTimeout(entry.timeout);
      entry.reject(new Error("Связь с Jarvis прервалась."));
    }
    pending.clear();
  }

  function reconnect() {
    status("Восстанавливаю связь с Jarvis…", !initialized, true);
    retryTimer = setTimeout(connect, retry);
    retry = Math.min(retry * 2, 15000);
  }

  function probeConnection() {
    if (document.visibilityState !== "visible" || socket?.readyState !== WebSocket.OPEN) return;
    if (resumeTimer) return;
    socket.send(JSON.stringify({ type: "ping" }));
    resumeTimer = setTimeout(() => {
      resumeTimer = undefined;
      connect();
    }, 5000);
  }

  function resumeConnection() {
    if (document.visibilityState !== "visible") return;
    if (socket?.readyState === WebSocket.OPEN) probeConnection();
    else if (retryTimer) connect();
  }

  window.addEventListener("online", resumeConnection);
  window.addEventListener("pageshow", event => { if (event.persisted) resumeConnection(); });
  document.addEventListener("visibilitychange", resumeConnection);

  retryButton.addEventListener("click", connect);
  window.addEventListener("hashchange", () => {
    if (new URLSearchParams(location.hash.slice(1)).has("pair")) connect();
  });

  const attachment = document.querySelector("#phone-attachment");
  document.querySelector("#phone-attach-btn")?.addEventListener("click", () => attachment.click());
  attachment?.addEventListener("change", async () => {
    try {
      await addClipboardImages(Array.from(attachment.files));
    } catch (error) {
      setLiveStatus(error.message, false);
    } finally {
      attachment.value = "";
    }
  });

  window.JarvisPhone = { connect, fetch: apiFetch, canRun: () => online && enabled };
})();
