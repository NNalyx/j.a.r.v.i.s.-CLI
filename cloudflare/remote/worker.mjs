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

function phoneCookie(token) {
  return `${COOKIE}=${token}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${PHONE_LIFETIME}; Expires=${new Date(Date.now() + PHONE_LIFETIME * 1000).toUTCString()}`;
}

async function importDeviceKey(key) {
  if (key?.kty !== "EC" || key.crv !== "P-256" || !/^[\w-]{43}$/.test(key.x || "") || !/^[\w-]{43}$/.test(key.y || "")) {
    throw new Error("Invalid device key");
  }
  const publicKey = { kty: key.kty, crv: key.crv, x: key.x, y: key.y };
  const verifier = await crypto.subtle.importKey("jwk", publicKey, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  return { publicKey, verifier };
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
    headers.set("Content-Security-Policy", "default-src 'self'; connect-src 'self' wss://" + url.host + "; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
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
      const { invite, key } = await body(request) || {};
      if (!TOKEN.test(invite || "")) return json({ error: "Invalid invite." }, 400);
      if (!this.ctx.getWebSockets("host").some(socket => socket.readyState === WebSocket.OPEN)) {
        return json({ error: "Jarvis is offline." }, 503);
      }
      const hash = hex(await digest(invite));
      const token = hex(crypto.getRandomValues(new Uint8Array(32)));
      const phone = { id: crypto.randomUUID(), hash: hex(await digest(token)), until: Date.now() + PHONE_LIFETIME * 1000 };
      if (key !== undefined) {
        try {
          const { publicKey } = await importDeviceKey(key);
          Object.assign(phone, { publicKey, remembered: true });
        } catch {
          return json({ code: "invalid_key" }, 400);
        }
      }
      const claimed = await this.ctx.storage.transaction(async txn => {
        const pending = await txn.get("invite");
        if (!pending || pending.until <= Date.now() || pending.hash !== hash) return false;
        await txn.delete("invite");
        await txn.put("phone", phone);
        return true;
      });
      if (!claimed) return json({ error: "Invite expired or already used." }, 403);
      for (const socket of this.ctx.getWebSockets("phone")) socket.close(4003, "Phone replaced");
      return json({ ok: true }, 200, { "Set-Cookie": phoneCookie(token) });
    }
    if (pathname === "/relay/recover" && request.method === "POST") {
      const { timestamp, signature } = await body(request) || {};
      if (!Number.isSafeInteger(timestamp) || Math.abs(Date.now() - timestamp) > 120000
          || typeof signature !== "string" || !/^[a-f0-9]{128}$/.test(signature)) {
        return json({ code: "invalid_proof" }, 400);
      }
      const phone = await this.ctx.storage.get("phone");
      if (!phone?.publicKey || (!phone.remembered && phone.until <= Date.now())) return json({ code: "pair_required" }, 403);
      const { verifier } = await importDeviceKey(phone.publicKey);
      const bytes = Uint8Array.from(signature.match(/../g), value => parseInt(value, 16));
      const proof = encoder.encode(JSON.stringify(["jarvis-phone-recover", origin, timestamp]));
      if (!await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, verifier, bytes, proof)) {
        return json({ code: "pair_required" }, 403);
      }
      const token = hex(crypto.getRandomValues(new Uint8Array(32)));
      const hash = hex(await digest(token));
      const recovered = await this.ctx.storage.transaction(async txn => {
        const current = await txn.get("phone");
        if (!current || current.id !== phone.id || (!current.remembered && current.until <= Date.now())) return 403;
        if (timestamp <= (current.recoveredAt || 0)) return 409;
        await txn.put("phone", { ...current, hash, until: Date.now() + PHONE_LIFETIME * 1000, recoveredAt: timestamp, remembered: true });
        return 200;
      });
      if (recovered === 403) return json({ code: "pair_required" }, 403);
      if (recovered === 409) return json({ code: "recovery_in_progress" }, 409);
      return json({ ok: true }, 200, { "Set-Cookie": phoneCookie(token) });
    }
    if (["/relay/phone", "/relay/session", "/relay/device"].includes(pathname)) {
      const token = (request.headers.get("Cookie") || "").split(";").map(item => item.trim())
        .find(item => item.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
      if (TOKEN.test(token || "")) {
        const hash = hex(await digest(token));
        const phone = await this.ctx.storage.get("phone");
        if (phone && phone.until > Date.now() && phone.hash === hash) {
          if (pathname === "/relay/session" && request.method === "GET") return json({ ok: true, device_saved: Boolean(phone.remembered) });
          if (pathname === "/relay/device" && request.method === "POST") {
            const { key } = await body(request) || {};
            let publicKey;
            try {
              ({ publicKey } = await importDeviceKey(key));
            } catch {
              return json({ code: "invalid_key" }, 400);
            }
            const saved = await this.ctx.storage.transaction(async txn => {
              const current = await txn.get("phone");
              if (!current || current.id !== phone.id || current.hash !== hash || current.until <= Date.now()) return false;
              if (current.publicKey && (current.publicKey.x !== publicKey.x || current.publicKey.y !== publicKey.y)) return false;
              await txn.put("phone", { ...current, publicKey, remembered: true });
              return true;
            });
            return saved ? json({ ok: true }) : json({ code: "device_conflict" }, 409);
          }
          if (pathname !== "/relay/phone" || request.method !== "GET") return json({ code: "unknown_route" }, 404);
          if (request.headers.get("Origin") !== origin) return json({ error: "Origin rejected." }, 403);
          if (request.headers.get("Upgrade")?.toLowerCase() !== "websocket") return json({ error: "WebSocket required." }, 426);
          for (const socket of this.ctx.getWebSockets("phone")) socket.close(4002, "Replaced");
          return this.upgrade(request, "phone", phone);
        }
      }
      return json({ code: "pair_required" }, 403);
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

  async webSocketMessage(socket, message) {
    const sender = socket.deserializeAttachment();
    if (typeof message !== "string" || message.length > 16000) return socket.close(1009, "Message too large");
    let frame;
    try { frame = JSON.parse(message); } catch { return socket.close(1003, "Invalid message"); }
    if (!frame || typeof frame !== "object") return socket.close(1003, "Invalid message");
    if (sender.role === "phone") {
      const session = await this.ctx.storage.get("phone");
      if (socket.readyState !== WebSocket.OPEN) return;
      if (Date.now() >= sender.until || session?.id !== sender.grant) return socket.close(4003, "Session expired");
      if (frame.type === "ping") {
        const online = this.ctx.getWebSockets("host").some(ws => ws.readyState === WebSocket.OPEN);
        return socket.send(JSON.stringify({ type: "status", online }));
      }
      if (!["chat", "stop", "sync", "answer", "ui", "ui_part"].includes(frame.type)) return socket.close(1003, "Unknown action");
      const host = this.ctx.getWebSockets("host").find(ws => ws.readyState === WebSocket.OPEN);
      if (!host) {
        socket.send(JSON.stringify({ type: "status", online: false }));
        if (frame.type === "ui") return socket.send(JSON.stringify({ type: "ui", data: {
          request: frame.request, status: 503, part: JSON.stringify({ detail: "Jarvis на Mac сейчас офлайн." }), last: true,
        } }));
        return socket.send(JSON.stringify({ type: "error", text: "Jarvis is offline." }));
      }
      const payload = { peer: sender.id, grant: sender.grant, type: frame.type };
      if (frame.type === "ui") Object.assign(payload, { request: frame.request, operation: frame.operation, args: frame.args });
      else if (frame.type === "ui_part") Object.assign(payload, { request: frame.request, text: frame.text, first: frame.first, last: frame.last });
      else Object.assign(payload, { text: frame.text, chat: frame.chat, revision: frame.revision, prompt_id: frame.prompt_id });
      host.send(JSON.stringify(payload));
      return;
    }
    for (const phone of this.ctx.getWebSockets("phone")) {
      const receiver = phone.deserializeAttachment();
      if (phone.readyState === WebSocket.OPEN && receiver.until > Date.now() && receiver.id === frame.peer) {
        phone.send(JSON.stringify({ type: frame.type, text: frame.text, data: frame.data }));
      }
    }
  }

  webSocketClose(socket) {
    const sender = socket.deserializeAttachment();
    if (sender.role === "host") {
      this.broadcastStatus(this.ctx.getWebSockets("host").some(ws => ws !== socket && ws.readyState === WebSocket.OPEN));
    } else {
      const host = this.ctx.getWebSockets("host").find(ws => ws.readyState === WebSocket.OPEN);
      if (host) host.send(JSON.stringify({ type: "disconnect", peer: sender.id }));
    }
  }

  webSocketError(socket) {
    this.webSocketClose(socket);
    socket.close(1011, "Connection failed");
  }
}
