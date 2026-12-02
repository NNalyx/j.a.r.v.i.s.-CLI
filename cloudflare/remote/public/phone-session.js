window.JarvisPhoneSession = (() => {
  const nativeFetch = window.fetch.bind(window);

  async function deviceKey(mode, value) {
    const database = await new Promise((resolve, reject) => {
      const open = indexedDB.open("jarvis-phone-pairing", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("device");
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
      open.onblocked = () => reject(new Error("Хранилище Safari занято."));
    });
    try {
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction("device", mode);
        const store = transaction.objectStore("device");
        const operation = store.get("key");
        if (value) operation.onsuccess = () => {
          if (!operation.result) store.add(value, "key");
        };
        transaction.oncomplete = () => resolve(operation.result || value);
        transaction.onabort = () => reject(transaction.error);
      });
    } finally {
      database.close();
    }
  }

  async function devicePublicKey() {
    let keys = await deviceKey("readonly");
    if (!keys) {
      const generated = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, false, ["sign", "verify"]);
      keys = await deviceKey("readwrite", generated);
    }
    return crypto.subtle.exportKey("jwk", keys.publicKey);
  }

  function postPairing(path, data) {
    return nativeFetch(path, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data), credentials: "same-origin", signal: AbortSignal.timeout(10000),
    });
  }

  async function rememberDevice() {
    try {
      await postPairing("/relay/device", { key: await devicePublicKey() });
    } catch {
      // Normal cookie authentication still works when storage is unavailable.
    }
  }

  async function recoverSession() {
    const keys = await deviceKey("readonly");
    if (!keys) return false;
    const timestamp = Date.now();
    const proof = new TextEncoder().encode(JSON.stringify(["jarvis-phone-recover", location.origin, timestamp]));
    const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, keys.privateKey, proof);
    const hex = Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, "0")).join("");
    const response = await postPairing("/relay/recover", { timestamp, signature: hex });
    if (response.status === 403 && await needsPairing(response)) return false;
    if (response.status === 409) return true;
    if (!response.ok) throw new Error("Не удалось восстановить сеанс.");
    return true;
  }

  function checkSession() {
    return nativeFetch("/relay/session", {
      cache: "no-store", credentials: "same-origin", signal: AbortSignal.timeout(10000),
    });
  }

  async function needsPairing(response) {
    try {
      return (await response.json()).code === "pair_required";
    } catch {
      return false;
    }
  }

  async function authenticate(invite) {
    let claim;
    if (invite !== null) {
      if (!/^[a-f0-9]{64}$/.test(invite)) return "invalid_invite";
      let key;
      try {
        key = await devicePublicKey();
      } catch {
        return "storage_unavailable";
      }
      claim = await postPairing("/relay/claim", { invite, key });
    }

    let session = await checkSession();
    if (session.status === 403 && await needsPairing(session)) {
      if (await recoverSession()) {
        session = await checkSession();
      } else {
        if (claim?.status === 503) return "host_offline";
        if (claim?.status === 403) return "invite_expired";
        if (claim && !claim.ok) throw new Error("Не удалось подключить телефон.");
        if (claim?.ok) throw new Error("Браузер ещё не сохранил сеанс.");
        return "pair_required";
      }
    }
    if (!session.ok) throw new Error("Не удалось проверить сеанс.");
    if (!(await session.json()).device_saved) await rememberDevice();
    return "authenticated";
  }

    const messages = {
      invalid_invite: "Ссылка неполная. Создайте новый QR-код на Mac.",
      storage_unavailable: "Safari не смог сохранить ключ телефона. Откройте QR-код в обычной вкладке Safari.",
      invite_expired: "QR-код истёк или уже использован. Создайте новый код на Mac.",
      pair_required: "Отсканируйте QR-код в настройках Jarvis на Mac.",
    };

  return { authenticate, message: result => messages[result] };
})();
