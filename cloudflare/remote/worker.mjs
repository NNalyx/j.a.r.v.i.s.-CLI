import { DurableObject } from "cloudflare:workers";

const COOKIE = "__Host-jarvis_phone";
const TOKEN = /^[a-f0-9]{64}$/;
const PHONE_LIFETIME = 30 * 24 * 60 * 60;
const encoder = new TextEncoder();

function json(body, status = 200, headers = {}) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store", ...headers } });
}

function digest(token) {
  return crypto.subtle.digest("SHA-256", encoder.encode(token));
}

function hex(bytes) {
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function body(request) {
  const reader = request.body?.getReader();
  if (!reader) return {};
  const decoder = new TextDecoder();
  let size = 0;
  let content = "";
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(content + decoder.decode());
      size += value.byteLength;
      if (size > 1024) return null;
      content += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    await reader.cancel();
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/relay/")) {
      return env.RELAY.getByName("jarvis").fetch(request);
    }
    const response = await env.ASSETS.fetch(request);
    const headers = new Headers(response.headers);
    headers.set("Content-Security-Policy", "default-src 'self'; connect-src 'self' wss://" + url.host + "; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    headers.set("Referrer-Policy", "no-referrer");
    headers.set("X-Content-Type-Options", "nosniff");
    headers.set("Cache-Control", "no-store");
    return new Response(response.body, { status: response.status, headers });
  },
};

export class JarvisRelay extends DurableObject {
  async fetch(request) {
    const { pathname, origin } = new URL(request.url);
    const secret = this.env.JARVIS_HOST_KEY;
    if (!TOKEN.test(secret || "")) return json({ error: "Worker setup incomplete." }, 503);
    if (pathname.startsWith("/relay/host/")) {
      const authorization = request.headers.get("Authorization") || "";
      const token = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
      if (!TOKEN.test(token) || !crypto.subtle.timingSafeEqual(await digest(token), await digest(secret))) {
        return json({ error: "Host key rejected." }, 403);
      }
      if (pathname === "/relay/host/check" && request.method === "GET") return json({ ok: true, version: 1 });
      if (pathname === "/relay/host/socket" && request.method === "GET") {
        for (const socket of this.ctx.getWebSockets("host")) socket.close(4001, "Replaced");
        return this.upgrade(request, "host");
      }
      if (pathname === "/relay/host/invite" && request.method === "POST") {
        const invite = (await body(request))?.invite;
        if (!TOKEN.test(invite || "")) return json({ error: "Invalid invite." }, 400);
        await this.ctx.storage.put("invite", { hash: hex(await digest(invite)), until: Date.now() + 180000 });
        return json({ ok: true });
      }
      if (pathname === "/relay/host/revoke" && request.method === "POST") {
        await this.ctx.storage.delete(["invite", "phone"]);
        for (const socket of this.ctx.getWebSockets("phone")) socket.close(4003, "Access revoked");
        return json({ ok: true });
      }
    }
    if (request.headers.get("Origin") !== origin && pathname !== "/relay/session") {
      return json({ error: "Origin rejected." }, 403);
    }
    if (pathname === "/relay/claim" && request.method === "POST") {
      const invite = (await body(request))?.invite;
      if (!TOKEN.test(invite || "")) return json({ error: "Invalid invite." }, 400);
      if (!this.ctx.getWebSockets("host").some(socket => socket.readyState === WebSocket.OPEN)) {
        return json({ error: "Jarvis is offline." }, 503);
      }
      const hash = hex(await digest(invite));
      const token = hex(crypto.getRandomValues(new Uint8Array(32)));
      const phone = { id: crypto.randomUUID(), hash: hex(await digest(token)), until: Date.now() + PHONE_LIFETIME * 1000 };
      const claimed = await this.ctx.storage.transaction(async txn => {
        const pending = await txn.get("invite");
        if (!pending || pending.until <= Date.now() || pending.hash !== hash) return false;
        await txn.delete("invite");
        await txn.put("phone", phone);
        return true;
      });
      if (!claimed) return json({ error: "Invite expired or already used." }, 403);
      for (const socket of this.ctx.getWebSockets("phone")) socket.close(4003, "Phone replaced");
      return json({ ok: true }, 200, {
        "Set-Cookie": `${COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${PHONE_LIFETIME}`,
      });
    }
    if (["/relay/phone", "/relay/session"].includes(pathname) && request.method === "GET") {
      const token = (request.headers.get("Cookie") || "").split(";").map(item => item.trim())
        .find(item => item.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
      if (TOKEN.test(token || "")) {
        const hash = hex(await digest(token));
        const phone = await this.ctx.storage.get("phone");
        if (phone && phone.until > Date.now() && phone.hash === hash) {
          if (pathname === "/relay/session") return json({ ok: true });
          if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return json({ error: "WebSocket required." }, 426);
          for (const socket of this.ctx.getWebSockets("phone")) socket.close(4002, "Replaced");
          return this.upgrade(request, "phone", phone);
        }
      }
      return json({ error: "Pair a phone on your Mac." }, 403);
    }
    return json({ error: "Unknown route." }, 404);
  }

  upgrade(request, role, phone = null) {
    if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return json({ error: "WebSocket required." }, 426);
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [role]);
    server.serializeAttachment({ role, id: crypto.randomUUID(), grant: phone?.id, until: phone?.until });
    if (role === "phone") {
      const online = this.ctx.getWebSockets("host").some(socket => socket.readyState === WebSocket.OPEN);
      server.send(JSON.stringify({ type: "status", online }));
    } else {
      server.send(JSON.stringify({ type: "ready" }));
      this.broadcastStatus(true);
    }
    return new Response(null, { status: 101, webSocket: client });
  }

  broadcastStatus(online) {
    for (const phone of this.ctx.getWebSockets("phone")) {
      if (phone.readyState === WebSocket.OPEN) phone.send(JSON.stringify({ type: "status", online }));
    }
  }

  webSocketMessage(socket, message) {
    const sender = socket.deserializeAttachment();
    if (typeof message !== "string" || message.length > 16000) return socket.close(1009, "Message too large");
    let frame;
    try { frame = JSON.parse(message); } catch { return socket.close(1003, "Invalid message"); }
    if (!frame || typeof frame !== "object") return socket.close(1003, "Invalid message");
    if (sender.role === "phone") {
      if (Date.now() >= sender.until) return socket.close(4003, "Session expired");
      if (!["chat", "stop"].includes(frame.type)) return socket.close(1003, "Unknown action");
      const host = this.ctx.getWebSockets("host").find(ws => ws.readyState === WebSocket.OPEN);
      if (!host) return socket.send(JSON.stringify({ type: "error", text: "Jarvis is offline." }));
      host.send(JSON.stringify({ peer: sender.id, grant: sender.grant, type: frame.type, text: frame.text }));
      return;
    }
    for (const phone of this.ctx.getWebSockets("phone")) {
      const receiver = phone.deserializeAttachment();
      if (phone.readyState === WebSocket.OPEN && receiver.until > Date.now() && receiver.id === frame.peer) {
        phone.send(JSON.stringify({ type: frame.type, text: frame.text }));
      }
    }
  }

  webSocketClose(socket) {
    const sender = socket.deserializeAttachment();
    if (sender.role === "host") {
      this.broadcastStatus(this.ctx.getWebSockets("host").some(ws => ws !== socket && ws.readyState === WebSocket.OPEN));
    } else {
      const host = this.ctx.getWebSockets("host").find(ws => ws.readyState === WebSocket.OPEN);
      if (host) host.send(JSON.stringify({ type: "stop", peer: sender.id }));
    }
  }

  webSocketError(socket) {
    this.webSocketClose(socket);
    socket.close(1011, "Connection failed");
  }
}
