const phoneMode = Boolean(window.JarvisPhone);
// === Глобальная защита API-токеном ===
// Все запросы к /api/* автоматически получают X-API-Token из window.API_TOKEN,
// который подставляет сервер при отдаче index.html.
const _originalFetch = window.fetch;
window.fetch = async function (url, options = {}) {
  if (typeof url === "string" && url.startsWith("/api/") && url !== "/api/health") {
    if (phoneMode) return window.JarvisPhone.fetch(url, options, currentChatId);
    options = { ...options };
    options.headers = options.headers || {};
    if (typeof options.headers === "object" && !options.headers["X-API-Token"]) {
      options.headers["X-API-Token"] = window.API_TOKEN || "";
    }
  }
  return _originalFetch.call(this, url, options);
};

// === Элементы загрузочного экрана ===
const loadingScreen = document.getElementById("loading-screen");
const presetSetupPanel = document.getElementById("preset-setup-panel");
const presetLaunchPanel = document.getElementById("preset-launch-panel");
const presetSetupForm = document.getElementById("preset-setup-form");
const presetSetupBackBtn = document.getElementById("preset-setup-back-btn");
const presetSetupError = document.getElementById("preset-setup-error");
const presetSetupHint = document.getElementById("preset-setup-hint");
const presetNameInput = document.getElementById("preset-name-input");
const presetBackendWrap = document.getElementById("preset-backend-wrap");
const presetBackendSelect = document.getElementById("preset-backend-select");
const presetLlamaFields = document.getElementById("preset-llama-fields");
const presetLlamaInput = document.getElementById("preset-llama-input");
const presetLlamaSelect = document.getElementById("preset-llama-select");
const presetLlamaHint = document.getElementById("preset-llama-hint");
const presetModelInput = document.getElementById("preset-model-input");
const presetScanModelsBtn = document.getElementById("preset-scan-models-btn");
const presetLocalModelsSelect = document.getElementById("preset-local-models-select");
const presetHfRepoInput = document.getElementById("preset-hf-repo-input");
const presetHfTokenInput = document.getElementById("preset-hf-token-input");
const presetDownloadBtn = document.getElementById("preset-download-btn");
const downloadProgressWrap = document.getElementById("download-progress-wrap");
const downloadProgressBar = document.getElementById("download-progress-bar");
const downloadProgressText = document.getElementById("download-progress-text");
const downloadProgressMeta = document.getElementById("download-progress-meta");
const downloadProgressHint = document.getElementById("download-progress-hint");
const presetMlxFields = document.getElementById("preset-mlx-fields");
const presetMtplxFields = document.getElementById("preset-mtplx-fields");
const presetLlamaExtraFields = document.getElementById("preset-llama-extra-fields");
const presetTemperatureInput = document.getElementById("preset-temperature-input");
const presetMaxTokensInput = document.getElementById("preset-max-tokens-input");
const presetMtplxTemperatureInput = document.getElementById("preset-mtplx-temperature-input");
const presetMtplxMaxTokensInput = document.getElementById("preset-mtplx-max-tokens-input");
const presetMtplxPortInput = document.getElementById("preset-mtplx-port-input");
const presetMtplxContextInput = document.getElementById("preset-mtplx-context-input");
const presetMtplxDepthInput = document.getElementById("preset-mtplx-depth-input");
const presetMtplxMtpEnabledInput = document.getElementById("preset-mtplx-mtp-enabled-input");
const presetPortInputLlama = document.getElementById("preset-port-input-llama");
const presetMmprojInput = document.getElementById("preset-mmproj-input");
const presetMtpInput = document.getElementById("preset-mtp-input");
const presetMtpEnabledInput = document.getElementById("preset-mtp-enabled-input");
const presetContextInput = document.getElementById("preset-context-input");
const presetNglInput = document.getElementById("preset-ngl-input");
const presetPortInput = document.getElementById("preset-port-input");
const presetSaveBtn = document.getElementById("preset-save-btn");
const presetSetupLead = document.getElementById("preset-setup-lead");
const continueWithoutModelSetupBtn = document.getElementById("continue-without-model-setup-btn");
const continueWithoutModelLaunchBtn = document.getElementById("continue-without-model-launch-btn");
const presetCardList = document.getElementById("preset-card-list");
const presetAddBtn = document.getElementById("preset-add-btn");
const toolsList = document.getElementById("tools-list");
const toolsHint = document.getElementById("tools-hint");
const loadingModelSelect = document.getElementById("loading-model-select");
const loadingModelDescription = document.getElementById("loading-model-description");
const loadingAsrSelect = document.getElementById("loading-asr-select");
const loadingAsrDescription = document.getElementById("loading-asr-description");
const loadingStartBtn = document.getElementById("loading-start-btn");
const loadingStatusText = document.getElementById("loading-status-text");
const startupSubtitle = document.getElementById("startup-subtitle");
const modelBootScreen = document.getElementById("model-boot-screen");
const modelBootTitle = document.getElementById("model-boot-title");
const modelBootMessage = document.getElementById("model-boot-message");
const modelBootSteps = document.getElementById("model-boot-steps");
const modelBootError = document.getElementById("model-boot-error");
const modelBootErrorMessage = document.getElementById("model-boot-error-message");
const modelBootErrorDetails = document.getElementById("model-boot-error-details");
const modelBootErrorLog = document.getElementById("model-boot-error-log");
const modelBootRetryBtn = document.getElementById("model-boot-retry");
const modelBootBackBtn = document.getElementById("model-boot-back");

// === Элементы основного интерфейса ===
const ttsToggle = document.getElementById("tts-toggle");
const ttsToggleHint = document.getElementById("tts-toggle-hint");
const voiceToggle = document.getElementById("voice-toggle");
const voiceToggleHint = document.getElementById("voice-toggle-hint");
const voiceAsrSelect = document.getElementById("voice-asr-select");
const voiceAsrDescription = document.getElementById("voice-asr-description");
const heroBadge = document.getElementById("hero-badge");
const heroChatTitle = document.getElementById("hero-chat-title");
const chatForm = document.getElementById("chat-form");
const messageInput = document.getElementById("message-input");
const pastePreview = document.getElementById("paste-preview");
const sendBtn = document.getElementById("send-btn");
const voiceMessageBtn = document.getElementById("voice-message-btn");
const executionTargetSelect = document.getElementById("execution-target-select");
const executionTargetStatus = document.getElementById("execution-target-status");
const remotePairStartBtn = document.getElementById("remote-pair-start-btn");
const remotePairCodeWrap = document.getElementById("remote-pair-code-wrap");
const remotePairAddress = document.getElementById("remote-pair-address");
const remotePairCode = document.getElementById("remote-pair-code");
const remotePairCountdown = document.getElementById("remote-pair-countdown");
const remotePairConnectForm = document.getElementById("remote-pair-connect-form");
const remotePairHostInput = document.getElementById("remote-pair-host");
const remotePairCodeInput = document.getElementById("remote-pair-code-input");
const remotePairConnectBtn = document.getElementById("remote-pair-connect-btn");
const remoteDiscoveryRefreshBtn = document.getElementById("remote-discovery-refresh-btn");
const remoteDiscoveryStatus = document.getElementById("remote-discovery-status");
const remoteDiscoveryList = document.getElementById("remote-discovery-list");
const remoteDeviceStatus = document.getElementById("remote-device-status");
const remotePairDisconnectBtn = document.getElementById("remote-pair-disconnect-btn");
let clientModeWithoutModel = false;
let updateCheckStarted = false;
const voiceRecordingStatus = document.getElementById("voice-recording-status");
const voiceRecordingLabel = document.getElementById("voice-recording-label");
const voiceRecordingTranscript = document.getElementById("voice-recording-transcript");
const voiceRecordingMeter = document.getElementById("voice-recording-meter");
const voiceRecordingTimer = document.getElementById("voice-recording-timer");
const voiceOverlayMeter = document.getElementById("voice-overlay-meter");
const voskDownloadBanner = document.getElementById("vosk-download-banner");
const voskDownloadBtn = document.getElementById("vosk-download-btn");
const voskDownloadStatus = document.getElementById("vosk-download-status");
const contextIndicator = document.getElementById("context-indicator");
const contextIndicatorText = document.getElementById("context-indicator-text");
const chatLog = document.getElementById("chat-log");
const changesDrawer = document.getElementById("changes-drawer");
const changesBackdrop = document.getElementById("changes-backdrop");
const changesClose = document.getElementById("changes-close-btn");
const changesFileList = document.getElementById("changes-file-list");
const changesDiff = document.getElementById("changes-diff");
const changesSummary = document.getElementById("changes-summary");
const changesPath = document.getElementById("changes-path");
const changesState = document.getElementById("changes-state");
const changesStatus = document.getElementById("changes-status");
const changesAction = document.getElementById("changes-rollback-btn");
const parsedChanges = new WeakMap();
let activeChangeReview = null;

function parseChangeDiff(file) {
  const cached = parsedChanges.get(file);
  if (cached && cached.source === file.diff) return cached;

  const parsed = {source: file.diff, rows: [], added: 0, removed: 0};
  let before = 0;
  let after = 0;
  let inHunk = false;
  const lines = (file.diff || "").split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  for (const line of lines) {
    const hunk = line.match(/^@@ -(\d+)(?:,\d+)? \+(\d+)(?:,\d+)? @@/);
    if (hunk) {
      before = Number(hunk[1]);
      after = Number(hunk[2]);
      inHunk = true;
      parsed.rows.push({kind:"hunk", text:line});
    } else if (inHunk && line.startsWith("+")) {
      parsed.added += 1;
      parsed.rows.push({kind:"added", after:after++, text:line.slice(1), sign:"+"});
    } else if (inHunk && line.startsWith("-")) {
      parsed.removed += 1;
      parsed.rows.push({kind:"removed", before:before++, text:line.slice(1), sign:"−"});
    } else if (inHunk && line.startsWith(" ")) {
      parsed.rows.push({kind:"context", before:before++, after:after++, text:line.slice(1)});
    } else if (line.startsWith("\\ No newline")) {
      parsed.rows.push({kind:"note", text:"Нет перевода строки в конце файла"});
    } else if (!line.startsWith("--- ") && !line.startsWith("+++ ")) {
      parsed.rows.push({kind:"note", text:line});
    }
  }
  parsedChanges.set(file, parsed);
  return parsed;
}

function changeFileName(file) {
  return String(file.path || "").split(/[\\/]/).pop() || "Файл";
}

function changeCounts(added, removed) {
  const stats = document.createElement("span");
  stats.className = "change-counts";
  if (!added && !removed) return stats;
  for (const [kind, sign, number] of [["added", "+", added], ["removed", "−", removed]]) {
    if (!number) continue;
    const count = document.createElement("span");
    count.className = "change-" + kind;
    count.textContent = sign + number;
    stats.append(count);
  }
  return stats;
}

function renderChangeDiff(file) {
  const {rows} = parseChangeDiff(file);
  if (!rows.length) {
    changesDiff.classList.add("is-empty");
    changesDiff.textContent = file.binary ? "Изменения двоичного файла" : "Текстовых изменений нет";
    return;
  }

  changesDiff.classList.remove("is-empty");
  const fragment = document.createDocumentFragment();
  for (const {kind, before, after, text, sign} of rows) {
    const line = document.createElement("div");
    line.className = "diff-line is-" + kind;
    if (kind === "hunk" || kind === "note") {
      line.textContent = text;
    } else {
      for (const number of [before, after]) {
        const gutter = document.createElement("span");
        gutter.className = "diff-gutter";
        gutter.setAttribute("aria-hidden", "true");
        gutter.textContent = number ?? "";
        line.append(gutter);
      }
      const marker = document.createElement("span");
      marker.className = "diff-sign";
      marker.textContent = sign || " ";
      const code = document.createElement("code");
      code.textContent = text;
      line.append(marker, code);
    }
    fragment.append(line);
  }
  changesDiff.replaceChildren(fragment);
  changesDiff.scrollTop = 0;
  changesDiff.scrollLeft = 0;
}

function renderChangeReview(entry, showDiff = false) {
  const {review, selected, pending, availability} = entry;
  const file = review.files[selected];
  const focusIndex = document.activeElement?.dataset.changeFileIndex;
  changesFileList.replaceChildren();
  review.files.forEach((item, index) => {
    const button = document.createElement("button");
    const name = document.createElement("span");
    name.className = "change-file-name";
    name.textContent = changeFileName(item);
    button.type = "button";
    button.className = "changes-file";
    button.title = item.path;
    button.dataset.changeFileIndex = index;
    if (index === selected) button.setAttribute("aria-current", "true");
    const stats = parseChangeDiff(item);
    button.append(name, changeCounts(stats.added, stats.removed));
    if (item.state === "rolled_back") button.classList.add("is-rolled-back");
    button.addEventListener("click", () => {
      entry.selected = index;
      entry.message = "";
      renderChangeReview(entry, true);
    });
    changesFileList.append(button);
    if (String(index) === focusIndex) button.focus({preventScroll:true});
  });

  if (showDiff) {
    changesPath.textContent = file.path;
    changesPath.title = file.path;
    renderChangeDiff(file);
  }
  const rolledBack = file.state === "rolled_back";
  changesDrawer.classList.toggle("is-rolled-back", rolledBack);
  changesState.textContent = rolledBack ? "Отменено" : file.created ? "Создан" : file.deleted ? "Удалён" : "Изменён";
  changesAction.textContent = pending ? "Применяю…" : rolledBack ? "Вернуть правку" : "Откатить файл";
  changesAction.classList.toggle("is-restore", rolledBack);
  changesAction.disabled = pending || availability[selected] !== "available";
  changesStatus.textContent = entry.message || {
    checking:"Проверяю доступность отката…",
    archived:"Сохранённый предпросмотр. Откат доступен для последнего цикла.",
    unavailable:"Снимок недоступен или файл изменился между действиями.",
  }[availability[selected]] || "";
}

async function syncChangeAvailability(entry) {
  const {review} = entry;
  const requests = new Map();
  const results = await Promise.all(review.files.map(async (file) => {
    const sessionId = file.remote_session_id || review.id;
    const remote = Boolean(review.remote_model || file.remote_session_id);
    const reviewId = file.remote_session_id ? review.id : review.local_review_id;
    const url = (remote ? "/api/remote/changes/" : "/api/changes/") + encodeURIComponent(sessionId)
      + (reviewId ? "?review_id=" + encodeURIComponent(reviewId) : "");
    if (!requests.has(url)) {
      requests.set(url, fetch(url).then(async (response) => ({
        status: response.status, data: response.ok ? await response.json() : null,
      })).catch(() => ({status:0, data:null})));
    }
    const {status, data} = await requests.get(url);
    const liveFile = data?.files?.find((item) => item.path === file.path);
    if (liveFile) {
      Object.assign(file, liveFile);
      return liveFile.rollback_available ? "available" : "unavailable";
    }
    return status === 404 ? "archived" : "unavailable";
  }));
  entry.availability = results;
  if (activeChangeReview === entry) renderChangeReview(entry, true);
}

function showChangeReview(article, review, index, opener) {
  const entry = {article, review, selected:index, opener, pending:false, message:"", availability:review.files.map(() => "checking")};
  activeChangeReview = entry;
  changesSummary.textContent = changeFileTotal(review.files.length);
  changesDrawer.inert = false;
  changesDrawer.setAttribute("aria-hidden", "false");
  changesDrawer.classList.add("is-open");
  changesBackdrop.classList.add("is-open");
  renderChangeReview(entry, true);
  changesClose.focus();
  syncChangeAvailability(entry);
}

function closeChangeReview() {
  if (!activeChangeReview) return;
  const {article, opener, selected} = activeChangeReview;
  activeChangeReview = null;
  changesDrawer.inert = true;
  changesDrawer.setAttribute("aria-hidden", "true");
  changesDrawer.classList.remove("is-open");
  changesBackdrop.classList.remove("is-open");
  const destination = opener.isConnected ? opener
    : article.querySelector('[data-preview-index="' + selected + '"]') || article.querySelector(".view-changes-action");
  destination?.focus();
}

changesClose.addEventListener("click", closeChangeReview);
changesBackdrop.addEventListener("click", closeChangeReview);
changesDrawer.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    event.stopPropagation();
    closeChangeReview();
  }
  if (event.key === "Tab") {
    const elements = Array.from(changesDrawer.querySelectorAll("button:not(:disabled), [tabindex='0']"));
    const first = elements[0];
    const last = elements.at(-1);
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  }
});
changesAction.addEventListener("click", async () => {
  const entry = activeChangeReview;
  const {article, review, selected, availability} = entry || {};
  if (!entry || entry.pending || availability[selected] !== "available") return;

  const file = review.files[selected];
  const remote = Boolean(review.remote_model || file.remote_session_id);
  const action = file.state === "rolled_back" ? "restore" : "rollback";
  entry.pending = true;
  entry.message = "";
  renderChangeReview(entry);
  try {
    const response = await fetch(remote ? "/api/remote/changes/rollback" : "/api/changes/rollback", {
      method:"POST",
      headers:{"Content-Type":"application/json"},
      body:JSON.stringify({
        action,
        path:file.path,
        session_id:file.remote_session_id || review.id,
        review_id:file.remote_session_id ? review.id : review.local_review_id || undefined,
      }),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || "Не удалось изменить файл");
    Object.assign(file, data.file);
    entry.message = data.message;
    renderChangeReviewButton(article, review);
    if (article.isConnected) await persistCurrentChatState({immediate:true});
  } catch (error) {
    entry.message = error.message;
  } finally {
    entry.pending = false;
    if (activeChangeReview === entry) {
      renderChangeReview(entry);
      if (entry.selected === selected) changesAction.focus({preventScroll:true});
    }
  }
});
const template = document.getElementById("message-template");
const liveStatus = document.getElementById("live-status");
const liveStatusText = document.getElementById("live-status-text");
const liveStatusTimer = document.getElementById("live-status-timer");
const liveStatusProgress = document.getElementById("live-status-progress");
const liveStatusProgressBar = document.getElementById("live-status-progress-bar");
const liveStatusProgressText = document.getElementById("live-status-progress-text");
const voiceOverlay = document.getElementById("voice-overlay");
const voiceOverlayStatus = document.getElementById("voice-overlay-status");
const voiceOverlayTranscript = document.getElementById("voice-overlay-transcript");
const chatList = document.getElementById("chat-list");
const chatListEmpty = document.getElementById("chat-list-empty");
const chatActionsMenu = document.getElementById("chat-actions-menu");
const newChatBtn = document.getElementById("new-chat-btn");
const settingsToggleBtn = document.getElementById("settings-toggle-btn");
const settingsCloseBtn = document.getElementById("settings-close-btn");
const settingsDrawer = document.getElementById("settings-drawer");
const settingsBackdrop = document.getElementById("settings-backdrop");
const settingsTabs = document.getElementById("settings-tabs");
const settingsTabButtons = Array.from(settingsTabs.querySelectorAll('[role="tab"]'));
const settingsContent = settingsDrawer.querySelector(".settings-content");
const settingsMobileLayout = window.matchMedia("(max-width: 600px)");
const appShell = document.querySelector(".shell");
let activeSettingsTab = settingsTabs.querySelector('[aria-selected="true"]');
let settingsOpener = null;

const braveSearchForm = document.getElementById("brave-search-form");
const braveSearchEnabled = document.getElementById("brave-search-enabled");
const braveApiKeyInput = document.getElementById("brave-api-key-input");
const braveSearchStatus = document.getElementById("brave-search-status");
const braveSearchSaveBtn = document.getElementById("brave-search-save-btn");
const braveSearchClearBtn = document.getElementById("brave-search-clear-btn");

const nativeTitlebar = document.getElementById("native-titlebar");
if (nativeTitlebar) {
  const enableNativeWindowControls = () => {
    if (!window.pywebview?.api) return;
    document.body.classList.add("native-window");
  };
  window.addEventListener("pywebviewready", enableNativeWindowControls, { once: true });
  enableNativeWindowControls();
}

// System prompt profiles
const systemPromptList = document.getElementById("system-prompt-list");
const systemPromptHint = document.getElementById("system-prompt-hint");
const systemPromptAddBtn = document.getElementById("system-prompt-add-btn");
const systemPromptModal = document.getElementById("system-prompt-modal");
const systemPromptModalTitle = document.getElementById("system-prompt-modal-title");
const systemPromptModalCloseBtn = document.getElementById("system-prompt-modal-close-btn");
const systemPromptForm = document.getElementById("system-prompt-form");
const systemPromptNameInput = document.getElementById("system-prompt-name");
const systemPromptContentInput = document.getElementById("system-prompt-content");
const systemPromptError = document.getElementById("system-prompt-error");
const systemPromptCancelBtn = document.getElementById("system-prompt-cancel-btn");

// Telegram account settings
const telegramAccountStatus = document.getElementById("telegram-account-status");
const telegramAccountSetupBtn = document.getElementById("telegram-account-setup-btn");
const telegramAccountDisconnectBtn = document.getElementById("telegram-account-disconnect-btn");

// User prompt modal
const userPromptModal = document.getElementById("user-prompt-modal");
const userPromptQuestion = document.getElementById("user-prompt-question");
const userPromptInput = document.getElementById("user-prompt-input");
const userPromptSubmitBtn = document.getElementById("user-prompt-submit-btn");
const userPromptCancelBtn = document.getElementById("user-prompt-cancel-btn");

// Telegram setup modal
const telegramSetupModal = document.getElementById("telegram-setup-modal");
const telegramSetupCloseBtn = document.getElementById("telegram-setup-close-btn");
const telegramSetupForm = document.getElementById("telegram-setup-form");
const telegramApiIdInput = document.getElementById("telegram-api-id");
const telegramApiHashInput = document.getElementById("telegram-api-hash");
const telegramPhoneInput = document.getElementById("telegram-phone");
const telegramSetupError = document.getElementById("telegram-setup-error");
const telegramCodeForm = document.getElementById("telegram-code-form");
const telegramCodeInput = document.getElementById("telegram-code");
const telegramCodeError = document.getElementById("telegram-code-error");
const telegram2faForm = document.getElementById("telegram-2fa-form");
const telegram2faPasswordInput = document.getElementById("telegram-2fa-password");
const telegram2faError = document.getElementById("telegram-2fa-error");
const telegramSetupFinishBtn = document.getElementById("telegram-setup-finish-btn");
const telegramSetupStepCredentials = document.getElementById("telegram-setup-step-credentials");
const telegramSetupStepCode = document.getElementById("telegram-setup-step-code");
const telegramSetupStep2fa = document.getElementById("telegram-setup-step-2fa");
const telegramSetupStepSuccess = document.getElementById("telegram-setup-step-success");
const telegramSetupSuccessText = document.getElementById("telegram-setup-success-text");

// Update modal
const updateModal = document.getElementById("update-modal");
const updateCurrentVersion = document.getElementById("update-current-version");
const updateLatestVersion = document.getElementById("update-latest-version");
const updateError = document.getElementById("update-error");
const updateLaterBtn = document.getElementById("update-later-btn");
const updateNowBtn = document.getElementById("update-now-btn");

// System check banner
const systemCheckBanner = document.getElementById("system-check-banner");
const systemCheckIcon = document.getElementById("system-check-icon");
const systemCheckTitle = document.getElementById("system-check-title");
const systemCheckMessage = document.getElementById("system-check-message");
const systemCheckList = document.getElementById("system-check-list");
const systemCheckClose = document.getElementById("system-check-close");
const backgroundTaskList = document.getElementById("background-task-list");
const backgroundTaskCount = document.getElementById("background-task-count");
const activePlanPanel = document.getElementById("active-plan-panel");
const activePlanToggle = document.getElementById("active-plan-toggle");
const activePlanTitle = document.getElementById("active-plan-title");
const activePlanList = document.getElementById("active-plan-list");
const activePlanStepCount = document.getElementById("active-plan-step-count");
const activePlanProgressFill = document.getElementById("active-plan-progress-fill");
const chatWorkLight = document.getElementById("chat-work-light");

const TOOL_COLLAPSE_LIMIT = 480;
let modelsCache = [];
let configCache = null;
let toolsCache = [];
let asrBackendsCache = [];
let presetSaveInFlight = false;
let chatsCache = [];
let ttsRequestInFlight = false;
let activePlanCollapsed = false;
let voiceRequestInFlight = false;
let asrRequestInFlight = false;
let pendingImages = [];
let serverIsOnline = false;
let currentModelKey = null; // Хранит ключ текущей выбранной модели
let currentModelSupportsImages = false;
let lastVoiceCommandId = 0;
let pendingVoiceSubmit = false;
let lastVoiceEnabled = false;
let voiceSubmitRequested = false;
let liveStatusTimerId = null;
let liveStatusTimerStartedAt = 0;
let liveStatusTimerBaseText = "";
let contextRefreshTimerId = null;
let contextRefreshInFlight = false;
let isGeneratingResponse = false;
let chatWorkLightTimer = null;
let stopRequestInFlight = false;
let isRecordingVoiceMessage = false;
let voiceMessageStopInFlight = false;
let voiceMessageStartedAt = 0;
let isMacOs = false;
let downloadEventSource = null;
let localModelsCache = [];
let currentChatId = null;
let chatSaveTimerId = null;
let chatSaveInFlight = false;
let phoneBusyChat = null;
let observingSharedRun = false;
let lastSharedRun = null;
let phoneSyncInFlight = false;
let phoneUpdatesFingerprint = "";
const phoneChatRevisions = new Map();
let openChatMenuId = null;
const pendingAutoTitleChatIds = new Set();
const recentAutoTitleUpdates = new Map();
const activeImageGenPlaceholders = new Map();
const activeStreamingToolCalls = new Map();

// ─── Smart auto-scroll / follow-mode ────────────────────────────────
let streamFollowMode = true;
let streamFollowButton = null;
const STREAM_FOLLOW_THRESHOLD = 80;

function isChatLogNearBottom() {
  if (!chatLog) return true;
  const distance = chatLog.scrollHeight - chatLog.scrollTop - chatLog.clientHeight;
  return distance <= STREAM_FOLLOW_THRESHOLD;
}

// No "ignore programmatic scroll" guard: auto-scroll only happens while we are already at the bottom,
// so any scroll that moves away from it is by definition user-initiated and must disengage follow mode.
function scrollToBottomIfFollowing() {
  if (!chatLog) return;
  if (streamFollowMode && !isChatLogNearBottom()) {
    chatLog.scrollTop = chatLog.scrollHeight;
  }
}

function updateStreamFollowButton() {
  if (!streamFollowButton) return;
  const nearBottom = isChatLogNearBottom();
  if (nearBottom && streamFollowMode) {
    streamFollowButton.classList.add("hidden");
  } else {
    streamFollowButton.classList.remove("hidden");
  }
}

function createStreamFollowButton() {
  if (streamFollowButton || !document.querySelector(".chat-frame")) return;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "stream-follow-btn hidden";
  btn.setAttribute("aria-label", "Следить за генерацией");
  btn.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12l7 7 7-7"/></svg>
    <span>Следить</span>
  `;
  btn.addEventListener("click", () => {
    streamFollowMode = true;
    scrollToBottomIfFollowing();
    updateStreamFollowButton();
  });
  document.querySelector(".chat-frame").appendChild(btn);
  streamFollowButton = btn;
}

function initStreamFollow() {
  createStreamFollowButton();
  if (!chatLog) return;
  chatLog.addEventListener("scroll", () => {
    const nearBottom = isChatLogNearBottom();
    if (nearBottom) {
      streamFollowMode = true;
    } else {
      streamFollowMode = false;
    }
    updateStreamFollowButton();
  }, { passive: true });
}

let manualCompactionInFlight = false;

function isChatBusy() {
  return isGeneratingResponse || manualCompactionInFlight;
}

function setSendButtonMode(mode) {
  if (!sendBtn) {
    return;
  }

  const isStopMode = mode === "stop";
  sendBtn.classList.toggle("is-stop", isStopMode);
  sendBtn.setAttribute("aria-label", isStopMode ? "Остановить генерацию" : "Отправить");
  sendBtn.innerHTML = isStopMode
    ? `
      <span class="send-btn-stop" aria-hidden="true">
        <span class="send-btn-stop-ring"></span>
        <span class="send-btn-stop-square"></span>
      </span>
    `
    : `<svg class="send-btn-arrow" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6"/></svg>`;
}

function showChatWorkResult(result) {
  if (!chatWorkLight) return;
  // The phone can receive several tool results in one page of events.
  if (result === "success" && chatWorkLightTimer !== null && chatWorkLight.dataset.result === "error") return;
  clearTimeout(chatWorkLightTimer);
  chatWorkLight.dataset.result = result;
  chatWorkLight.classList.add("is-visible");
  chatWorkLightTimer = setTimeout(() => {
    chatWorkLightTimer = null;
    if (isGeneratingResponse) delete chatWorkLight.dataset.result;
    else chatWorkLight.classList.remove("is-visible");
  }, result === "error" ? 3000 : 2200);
}

function setGeneratingState(nextState, estimatedTokens = 0) {
  isGeneratingResponse = Boolean(nextState);
  if (chatWorkLight) {
    if (isGeneratingResponse) {
      clearTimeout(chatWorkLightTimer);
      chatWorkLightTimer = null;
      delete chatWorkLight.dataset.result;
    }
    chatWorkLight.classList.toggle("is-visible", isGeneratingResponse || chatWorkLightTimer !== null);
  }
  document.body.classList.toggle("remote-working", isGeneratingResponse && clientModeWithoutModel && executionTargetSelect?.value === "remote");
  if (!isGeneratingResponse) {
    stopRequestInFlight = false;
    stopGenerationProgress();
    stopContextRefreshTimer();
  } else {
    startGenerationProgress(estimatedTokens);
    if (!clientModeWithoutModel || executionTargetSelect?.value !== "remote") startContextRefreshTimer();
  }
  setSendButtonMode(isGeneratingResponse ? "stop" : "send");
}

function startContextRefreshTimer() {
  stopContextRefreshTimer();
  contextRefreshTimerId = setInterval(() => {
    if (contextRefreshInFlight) return;
    contextRefreshInFlight = true;
    refreshContext().finally(() => {
      contextRefreshInFlight = false;
    });
  }, 5000);
}

function stopContextRefreshTimer() {
  if (contextRefreshTimerId) {
    clearInterval(contextRefreshTimerId);
    contextRefreshTimerId = null;
  }
}

let generationProgressInterval = null;
let generationProgressPercent = 0;
let generationProgressPhase = "thinking"; // thinking | generating
let hasRealPromptProgress = false;
let lastRealPromptProgressAt = 0;
let hasRealDecodeProgress = false;
let estimatedPromptTokens = 0;
let promptProgressStartTime = 0;
let estimatedPrefillSpeed = parseFloat(localStorage.getItem("jarvis_estimated_prefill_speed")) || 150; // tokens/sec

function startGenerationProgress(estimatedTokens = 0) {
  generationProgressPercent = 0;
  generationProgressPhase = "thinking";
  hasRealPromptProgress = false;
  hasRealDecodeProgress = false;
  lastRealPromptProgressAt = 0;
  estimatedPromptTokens = Math.max(0, estimatedTokens);
  promptProgressStartTime = Date.now();
  if (liveStatusProgress) {
    liveStatusProgress.classList.remove("hidden");
  }
  updateGenerationProgressUI();
  if (generationProgressInterval) {
    clearInterval(generationProgressInterval);
  }
  generationProgressInterval = setInterval(() => {
    if (generationProgressPhase === "thinking") {
      // Prefer real prefill progress from llama-server when available.
      if (!hasRealPromptProgress && estimatedPromptTokens > 0) {
        const elapsedSec = (Date.now() - promptProgressStartTime) / 1000;
        const expectedSec = estimatedPromptTokens / Math.max(1, estimatedPrefillSpeed);
        generationProgressPercent = Math.min(99, (elapsedSec / expectedSec) * 100);
      }
    } else if (generationProgressPhase === "generating") {
      // If real decode progress arrives, don't fake-advance the bar.
      if (hasRealDecodeProgress) {
        return;
      }
      generationProgressPercent = Math.min(92, generationProgressPercent + 0.3);
    }
    updateGenerationProgressUI();
  }, 100);
}

function markGenerationProgressGenerating() {
  if (generationProgressPhase !== "generating") {
    generationProgressPhase = "generating";
    // Не сбрасываем прогресс назад; если prefill дошёл до 100%, генерация стартует с 100% и пойдёт дальше.
    generationProgressPercent = Math.max(generationProgressPercent, 0);
  }
}

function bumpGenerationProgress(delta = 2) {
  if (generationProgressPhase === "generating") {
    generationProgressPercent = Math.min(95, generationProgressPercent + delta);
    updateGenerationProgressUI();
  }
}

function finishGenerationProgress() {
  generationProgressPercent = 100;
  generationProgressPhase = "done";
  updateGenerationProgressUI();
  setTimeout(stopGenerationProgress, 600);
}

function stopGenerationProgress() {
  if (generationProgressInterval) {
    clearInterval(generationProgressInterval);
    generationProgressInterval = null;
  }
  generationProgressPercent = 0;
  generationProgressPhase = "thinking";
  hasRealPromptProgress = false;
  hasRealDecodeProgress = false;
  lastRealPromptProgressAt = 0;
  if (liveStatusProgress) {
    liveStatusProgress.classList.add("hidden");
  }
  updateGenerationProgressUI();
}

function updateGenerationProgressUI() {
  if (!liveStatusProgressBar || !liveStatusProgressText) {
    return;
  }
  const pct = Math.round(Math.max(0, Math.min(100, generationProgressPercent)));
  liveStatusProgressBar.style.width = `${pct}%`;
  liveStatusProgressText.textContent = `${pct}%`;
}

async function requestStopGeneration() {
  if (!isGeneratingResponse || stopRequestInFlight) {
    return;
  }

  // If a user prompt modal is open, treat stop as cancellation of the prompt.
  if (userPromptModal && !userPromptModal.classList.contains("hidden")) {
    cancelUserPrompt();
  }

  stopRequestInFlight = true;
  setLiveStatus("Останавливаю ответ...", true);
  const activity = Array.from(thinkingStates.values()).find((state) => state.mode !== "done");
  if (activity) updateThinkingToggle(activity);

  try {
    const useRemoteModel = clientModeWithoutModel && executionTargetSelect?.value === "remote";
    const response = await fetch(useRemoteModel ? "/api/remote/chat/stop" : "/api/chat/stop", { method: "POST" });
    if (!response.ok) throw new Error((await response.json()).detail || "Ошибка остановки");
  } catch (error) {
    stopRequestInFlight = false;
    if (activity) updateThinkingToggle(activity);
    addMessage("system", `Не удалось остановить ответ: ${error.message}`);
    setLiveStatus("Ошибка остановки", false);
  }
}

function autoResizeMessageInput() {
  if (!messageInput) {
    return;
  }
  messageInput.style.height = "auto";
  messageInput.style.height = `${Math.min(messageInput.scrollHeight, 320)}px`;
}

function selectSettingsTab(tab) {
  if (tab === activeSettingsTab) return;
  for (const button of settingsTabButtons) {
    const selected = button === tab;
    button.tabIndex = selected ? 0 : -1;
    button.setAttribute("aria-selected", String(selected));
    document.getElementById(button.getAttribute("aria-controls")).hidden = !selected;
  }
  activeSettingsTab = tab;
  settingsContent.scrollTop = 0;
}

function setSettingsDrawerOpen(open, { tab = activeSettingsTab, opener = document.activeElement } = {}) {
  if (open === !settingsDrawer.classList.contains("hidden")) {
    if (open) {
      selectSettingsTab(tab);
      activeSettingsTab.focus();
    }
    return;
  }

  if (open) {
    settingsOpener = opener;
    window.SidebarDrawer?.close();
    selectSettingsTab(tab);
  }
  settingsDrawer.classList.toggle("hidden", !open);
  settingsBackdrop.classList.toggle("hidden", !open);
  appShell.inert = open;
  if (open) {
    settingsContent.scrollTop = 0;
    activeSettingsTab.focus();
    if (!phoneMode) {
      renderToolsList();
      refreshTelegramAccountStatus();
      loadSystemPrompts();
      refreshRemoteState();
      refreshRemoteDevices();
    }
  } else {
    const mobileMenu = document.getElementById("sidebar-toggle-btn");
    const fromMobileSidebar = settingsOpener === settingsToggleBtn && !mobileMenu.classList.contains("hidden");
    (fromMobileSidebar ? mobileMenu : settingsOpener)?.focus();
    settingsOpener = null;
  }
}

function updateSettingsTabOrientation() {
  settingsTabs.setAttribute("aria-orientation", settingsMobileLayout.matches ? "horizontal" : "vertical");
}

updateSettingsTabOrientation();
settingsMobileLayout.addEventListener("change", updateSettingsTabOrientation);

settingsTabs.addEventListener("click", (event) => {
  const tab = event.target.closest(".settings-tab");
  if (tab) {
    selectSettingsTab(tab);
    tab.focus();
  }
});

settingsTabs.addEventListener("keydown", (event) => {
  const index = settingsTabButtons.indexOf(event.target);
  if (index < 0) return;
  const previous = settingsMobileLayout.matches ? "ArrowLeft" : "ArrowUp";
  const next = settingsMobileLayout.matches ? "ArrowRight" : "ArrowDown";
  const lastIndex = settingsTabButtons.length - 1;
  let destination;
  switch (event.key) {
    case "Home": destination = 0; break;
    case "End": destination = lastIndex; break;
    case previous: destination = index === 0 ? lastIndex : index - 1; break;
    case next: destination = index === lastIndex ? 0 : index + 1; break;
    default: return;
  }
  event.preventDefault();
  const tab = settingsTabButtons[destination];
  selectSettingsTab(tab);
  tab.focus();
});

settingsDrawer.addEventListener("keydown", (event) => {
  if (event.key !== "Tab") return;
  const targets = Array.from(settingsDrawer.querySelectorAll(
    'button, input, select, summary, a[href], [tabindex]',
  )).filter((element) => element.tabIndex >= 0 && !element.disabled && element.getClientRects().length);
  const first = targets[0];
  const last = targets.at(-1);
  if (event.shiftKey ? event.target === first : event.target === last) {
    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  }
});

function setVoiceOverlayVisible(visible) {
  if (!voiceOverlay) {
    return;
  }
  voiceOverlay.classList.toggle("hidden", !visible);
  voiceOverlay.setAttribute("aria-hidden", visible ? "false" : "true");
}

// === ask_user modal ===
let activeUserPromptId = null;

function setUserPromptModalOpen(open, { promptId, question } = {}) {
  if (!userPromptModal) {
    return;
  }
  if (open) {
    activeUserPromptId = promptId || null;
    if (userPromptQuestion) {
      userPromptQuestion.textContent = question || "Вопрос агента...";
    }
    if (userPromptInput) {
      userPromptInput.value = "";
      setTimeout(() => userPromptInput.focus(), 50);
    }
  }
  userPromptModal.classList.toggle("hidden", !open);
  userPromptModal.setAttribute("aria-hidden", open ? "false" : "true");
  if (!open) {
    activeUserPromptId = null;
    if (messageInput) {
      messageInput.focus();
    }
  }
}

async function submitUserPrompt(answer) {
  if (!activeUserPromptId) {
    return;
  }
  try {
    const useRemoteModel = clientModeWithoutModel && executionTargetSelect?.value === "remote";
    await fetch(useRemoteModel ? "/api/remote/user-response" : "/api/user-response", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt_id: activeUserPromptId, answer }),
    });
  } catch (error) {
    console.error("Failed to send user response:", error);
  } finally {
    setUserPromptModalOpen(false);
  }
}

function cancelUserPrompt() {
  submitUserPrompt("__cancelled__");
}

// === Telegram account setup modal ===
function setTelegramSetupModalOpen(open) {
  if (!telegramSetupModal) {
    return;
  }
  telegramSetupModal.classList.toggle("hidden", !open);
  telegramSetupModal.setAttribute("aria-hidden", open ? "false" : "true");
  settingsDrawer.inert = open;
  if (open) {
    showTelegramSetupStep("credentials");
    if (telegramSetupForm) {
      telegramSetupForm.reset();
    }
    if (telegramCodeForm) {
      telegramCodeForm.reset();
    }
    if (telegram2faForm) {
      telegram2faForm.reset();
    }
    [telegramSetupError, telegramCodeError, telegram2faError].forEach((el) => {
      if (el) {
        el.classList.add("hidden");
        el.textContent = "";
      }
    });
    telegramApiIdInput?.focus();
  } else if (!settingsDrawer.classList.contains("hidden")) {
    (telegramAccountSetupBtn?.disabled ? activeSettingsTab : telegramAccountSetupBtn)?.focus();
  }
}

function showTelegramSetupStep(step) {
  const steps = {
    credentials: telegramSetupStepCredentials,
    code: telegramSetupStepCode,
    "2fa": telegramSetupStep2fa,
    success: telegramSetupStepSuccess,
  };
  Object.entries(steps).forEach(([key, el]) => {
    if (el) {
      el.classList.toggle("hidden", key !== step);
    }
  });
}

function showTelegramSetupError(el, message) {
  if (!el) {
    return;
  }
  el.textContent = message;
  el.classList.remove("hidden");
}

async function refreshTelegramAccountStatus() {
  if (!telegramAccountStatus) {
    return;
  }
  try {
    const response = await fetch("/api/telegram-account/status");
    const data = await response.json();
    if (!response.ok || !data.ok) {
      telegramAccountStatus.textContent = "Не удалось загрузить статус";
      telegramAccountStatus.classList.remove("is-connected");
      return;
    }
    if (!data.available) {
      telegramAccountStatus.textContent = "Telethon не установлен";
      telegramAccountStatus.classList.remove("is-connected");
      return;
    }
    if (data.connected && (data.username || data.phone)) {
      telegramAccountStatus.textContent = `Подключено: ${data.username ? "@" + data.username : data.phone}`;
      telegramAccountStatus.classList.add("is-connected");
    } else if (data.configured) {
      telegramAccountStatus.textContent = "Настроено, но не подключено";
      telegramAccountStatus.classList.remove("is-connected");
    } else {
      telegramAccountStatus.textContent = "Аккаунт не подключён";
      telegramAccountStatus.classList.remove("is-connected");
    }

    if (telegramAccountSetupBtn) {
      telegramAccountSetupBtn.classList.toggle("hidden", data.connected || data.configured);
    }
    if (telegramAccountDisconnectBtn) {
      telegramAccountDisconnectBtn.classList.toggle("hidden", !(data.connected || data.configured));
    }
  } catch (error) {
    telegramAccountStatus.textContent = "Ошибка загрузки статуса";
    telegramAccountStatus.classList.remove("is-connected");
  }
}

// === System check banner ===
async function runSystemCheck() {
  try {
    const response = await fetch("/api/system-check");
    if (!response.ok) return;
    const data = await response.json();
    const dismissed = getDismissedSystemCheckIssues();
    renderSystemCheckBanner((data.issues || []).filter((issue) => !dismissed.has(issue.id)));
  } catch (error) {
    // Тихо игнорируем: баннер — необязательная подсказка
  }
}

function getDismissedSystemCheckIssues() {
  try {
    return new Set(JSON.parse(localStorage.getItem("jarvis.dismissedSystemChecks") || "[]"));
  } catch {
    return new Set();
  }
}

function renderSystemCheckBanner(issues) {
  if (!systemCheckBanner || !systemCheckTitle || !systemCheckMessage || !systemCheckList) return;

  if (!issues.length) {
    systemCheckBanner.classList.add("hidden");
    return;
  }

  const hasError = issues.some((i) => i.severity === "error");
  systemCheckBanner.classList.remove("hidden", "warning", "error");
  systemCheckBanner.classList.add(hasError ? "error" : "warning");
  systemCheckIcon.textContent = hasError ? "🚫" : "⚠️";

  if (issues.length === 1) {
    systemCheckTitle.textContent = issues[0].title;
    systemCheckMessage.textContent = issues[0].message;
  } else {
    systemCheckTitle.textContent = hasError ? "Обнаружены критические проблемы" : "Нужно настроить несколько разрешений";
    systemCheckMessage.textContent = `Найдено проблем: ${issues.length}. Разверните карточки ниже, чтобы увидеть пошаговое решение.`;
  }

  systemCheckList.innerHTML = "";
  issues.forEach((issue) => {
    const issueEl = document.createElement("div");
    issueEl.className = `system-check-issue ${issue.severity === "error" ? "error" : "warning"}`;
    issueEl.dataset.issueId = issue.id || issue.title;

    const header = document.createElement("div");
    header.className = "system-check-issue-header";

    const title = document.createElement("div");
    title.className = "system-check-issue-title";
    title.textContent = issue.title;

    const badge = document.createElement("span");
    badge.className = `system-check-issue-badge ${issue.severity === "error" ? "error" : "warning"}`;
    badge.textContent = issue.severity === "error" ? "Критично" : "Важно";

    header.appendChild(title);
    header.appendChild(badge);
    issueEl.appendChild(header);

    const message = document.createElement("div");
    message.className = "system-check-issue-message";
    message.textContent = issue.message;
    issueEl.appendChild(message);

    const actions = document.createElement("div");
    actions.className = "system-check-issue-actions";

    const solutionBtn = document.createElement("button");
    solutionBtn.type = "button";
    solutionBtn.textContent = "Как исправить";
    actions.appendChild(solutionBtn);

    if (issue.fix_action) {
      const fixBtn = document.createElement("button");
      fixBtn.type = "button";
      fixBtn.className = "primary";
      fixBtn.textContent = issue.fix_action === "open_presets" ? "Настроить пресет" : "Исправить";
      fixBtn.addEventListener("click", () => handleSystemCheckFix(issue));
      actions.appendChild(fixBtn);
    }

    issueEl.appendChild(actions);

    const solutionEl = document.createElement("div");
    solutionEl.className = "system-check-solution hidden";

    const solutionTitle = document.createElement("div");
    solutionTitle.className = "system-check-solution-title";
    solutionTitle.textContent = "Пошаговое решение";
    solutionEl.appendChild(solutionTitle);

    const solutionSteps = issue.solution || [];
    if (solutionSteps.length) {
      const ol = document.createElement("ol");
      solutionSteps.forEach((step) => {
        const li = document.createElement("li");
        li.innerHTML = escapeHtml(step)
          .replace(/`([^`]+)`/g, '<code>$1</code>')
          .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
        ol.appendChild(li);
      });
      solutionEl.appendChild(ol);
    } else {
      const hint = document.createElement("p");
      hint.style.cssText = "margin:0;color:var(--muted);font-size:0.82rem;";
      hint.textContent = "Дополнительная информация отсутствует.";
      solutionEl.appendChild(hint);
    }

    issueEl.appendChild(solutionEl);

    solutionBtn.addEventListener("click", () => {
      solutionEl.classList.toggle("hidden");
      solutionBtn.textContent = solutionEl.classList.contains("hidden") ? "Как исправить" : "Скрыть решение";
    });
    systemCheckList.appendChild(issueEl);
  });
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

async function handleSystemCheckFix(issue) {
  if (issue.fix_action === "open_url" || issue.id === "hf_token_missing") {
    try {
      const response = await fetch("/api/system-check/fix", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ issue_id: issue.id }),
      });
      if (!response.ok) throw new Error("Не удалось открыть настройки");
      // После возврата из настроек перепроверяем разрешения.
      window.setTimeout(runSystemCheck, 1500);
    } catch (error) {
      // Запасной вариант для браузерного режима.
      if (issue.fix_url) window.open(issue.fix_url, "_blank");
    }
  } else if (issue.fix_action === "open_presets") {
    loadingScreen?.classList.remove("hidden");
    document.querySelector(".shell")?.classList.add("hidden");
    setLoadingMode("launch");
  } else if (issue.fix_action === "env_hint") {
    const steps = (issue.solution || []).join("\n");
    const text = steps ? `${issue.title}\n\n${issue.message}\n\n${steps}` : `${issue.title}\n\n${issue.message}`;
    alert(text);
  }
  // Не закрываем баннер автоматически — пусть пользователь сам закроет
}

if (systemCheckClose) {
  systemCheckClose.addEventListener("click", () => {
    try {
      const ids = getDismissedSystemCheckIssues();
      document.querySelectorAll(".system-check-issue").forEach((node) => {
        if (node.dataset.issueId) ids.add(node.dataset.issueId);
      });
      localStorage.setItem("jarvis.dismissedSystemChecks", JSON.stringify([...ids]));
    } catch {}
    systemCheckBanner.classList.add("hidden");
  });
}

// === Self-update ===
function setUpdateModalOpen(open) {
  if (!updateModal) return;
  updateModal.classList.toggle("hidden", !open);
  updateModal.setAttribute("aria-hidden", open ? "false" : "true");
}

async function checkForUpdate() {
  if (updateCheckStarted) return;
  updateCheckStarted = true;
  try {
    const response = await fetch("/api/update/check");
    const data = await response.json();
    if (!response.ok || !data.ok) return;
    if (!data.available) return;

    if (updateCurrentVersion) updateCurrentVersion.textContent = (data.current || "").slice(0, 12);
    if (updateLatestVersion) updateLatestVersion.textContent = (data.latest || "").slice(0, 12);
    if (updateError) {
      updateError.textContent = "";
      updateError.classList.add("hidden");
    }
    setUpdateModalOpen(true);
  } catch {
    // Silently ignore update check failures.
  }
}

async function applyUpdate() {
  if (!updateNowBtn || !updateError) return;
  updateNowBtn.disabled = true;
  updateNowBtn.textContent = "Обновление...";
  try {
    const response = await fetch("/api/update/apply", { method: "POST" });
    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.detail || "Не удалось обновить приложение");
    }
    if (!data.restarted) {
      setUpdateModalOpen(false);
      return;
    }
    updateNowBtn.textContent = "Перезапуск...";
    // The backend will terminate the process; the updater will relaunch the app.
  } catch (error) {
    updateError.textContent = error.message;
    updateError.classList.remove("hidden");
    updateNowBtn.disabled = false;
    updateNowBtn.textContent = "Обновить";
  }
}

if (updateLaterBtn) {
  updateLaterBtn.addEventListener("click", () => setUpdateModalOpen(false));
}
if (updateNowBtn) {
  updateNowBtn.addEventListener("click", applyUpdate);
}

async function checkLlamaServerUpdate() {
  const statusNode = document.getElementById("llama-update-status");
  const checkButton = document.getElementById("llama-update-check-btn");
  const installButton = document.getElementById("llama-update-apply-btn");
  if (!statusNode) return;
  if (checkButton) {
    checkButton.disabled = true;
    checkButton.textContent = "Проверяю…";
  }
  statusNode.textContent = "Сверяю установленный llama-server с официальными сборками GitHub…";
  try {
    const response = await fetch("/api/llama/update/check", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.detail || "Проверка не удалась");
    if (data.available) {
      statusNode.textContent = `Доступна ${data.latest_version}; сейчас ${data.current_version}. Устанавливать её можно вручную.`;
      installButton?.classList.remove("hidden");
      if (installButton) installButton.disabled = false;
    } else {
      const currentBuild = Number(data.current_build || 0);
      const latestBuild = Number(data.latest_build || 0);
      statusNode.textContent = currentBuild > latestBuild
        ? `Установлена ${data.current_version}; новее готового официального пакета для Mac пока нет (${data.latest_version}).`
        : `Установлена актуальная сборка ${data.current_version}.`;
      installButton?.classList.add("hidden");
    }
  } catch (error) {
    statusNode.textContent = error.message || "Не удалось проверить сборки llama.cpp.";
    installButton?.classList.add("hidden");
  } finally {
    if (checkButton) {
      checkButton.disabled = false;
      checkButton.textContent = "Проверить сборку";
    }
  }
}

async function installLlamaServerUpdate() {
  const statusNode = document.getElementById("llama-update-status");
  const installButton = document.getElementById("llama-update-apply-btn");
  if (!statusNode || !installButton) return;
  installButton.disabled = true;
  installButton.textContent = "Устанавливаю…";
  statusNode.textContent = "Загружаю официальный пакет и сверяю версию бинарника…";
  try {
    const response = await fetch("/api/llama/update/apply", { method: "POST" });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.detail || "Установка не удалась");
    statusNode.textContent = data.message || `${data.latest_version} установлена. Перезапустите JARVIS.`;
    installButton.classList.add("hidden");
  } catch (error) {
    statusNode.textContent = error.message || "Не удалось установить сборку llama.cpp.";
    installButton.disabled = false;
  } finally {
    installButton.textContent = "Установить";
  }
}

document.getElementById("llama-update-check-btn")?.addEventListener("click", checkLlamaServerUpdate);
document.getElementById("llama-update-apply-btn")?.addEventListener("click", installLlamaServerUpdate);

function updateVoiceOverlay(state) {
  if (!voiceOverlay || !voiceOverlayStatus || !voiceOverlayTranscript) {
    return;
  }

  const visible = Boolean(state.overlay_visible) && Boolean(state.enabled);
  setVoiceOverlayVisible(visible);
  voiceOverlayStatus.textContent = state.status || "Слушаю...";
  voiceOverlayTranscript.textContent = state.live_text || "Слушаю...";
}

async function resetVoiceOverlayState() {
  try {
    await fetch("/api/voice/reset", { method: "POST" });
  } catch {}
  setVoiceOverlayVisible(false);
}

function trySubmitQueuedVoiceCommand() {
  if (!pendingVoiceSubmit || isChatBusy()) {
    return;
  }
  pendingVoiceSubmit = false;
  chatForm.requestSubmit();
}

function queueVoiceSubmission(commandText) {
  messageInput.value = commandText;
  autoResizeMessageInput();
  messageInput.focus();
  voiceSubmitRequested = true;

  if (isChatBusy()) {
    pendingVoiceSubmit = true;
    setLiveStatus("Голосовая команда ждёт завершения текущего ответа...", true);
    return;
  }

  pendingVoiceSubmit = false;
  chatForm.requestSubmit();
}

async function toggleVoiceMessageRecording() {
  if (!voiceMessageBtn) {
    return;
  }

  if (isRecordingVoiceMessage) {
    voiceMessageStopInFlight = true;
    voiceMessageBtn.disabled = true;
    voiceMessageBtn.setAttribute("aria-label", "Расшифровываю запись...");
    voiceRecordingStatus?.classList.add("is-transcribing");
    if (voiceRecordingLabel) voiceRecordingLabel.textContent = "Расшифровываю запись…";
    setLiveStatus("📝 Расшифровываю всю запись...", true);

    try {
      const response = await fetch("/api/voice/record_message/stop", { method: "POST" });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.detail || data.error || "Ошибка расшифровки");
      }

      const text = String(data.text || "").trim();
      if (text) {
        const prefix = messageInput.value ? `${messageInput.value}\n` : "";
        messageInput.value = prefix + text;
        autoResizeMessageInput();
        messageInput.focus();
        setLiveStatus("Голосовое сообщение расшифровано", false);
      } else {
        setLiveStatus("Ничего не распознано", false);
      }
    } catch (error) {
      setLiveStatus(`Ошибка расшифровки: ${error.message}`, false);
    } finally {
      isRecordingVoiceMessage = false;
      voiceMessageStopInFlight = false;
      voiceMessageStartedAt = 0;
      voiceMessageBtn.disabled = false;
      voiceMessageBtn.classList.remove("recording");
      voiceMessageBtn.setAttribute("aria-label", "Записать голосовое сообщение");
      chatForm?.classList.remove("is-voice-recording");
      voiceRecordingStatus?.classList.add("hidden");
      voiceRecordingStatus?.classList.remove("is-transcribing");
    }
    return;
  }

  if (isChatBusy()) {
    setLiveStatus("Дождитесь окончания текущего ответа", false);
    return;
  }

  isRecordingVoiceMessage = true;
  chatForm?.classList.add("is-voice-recording");
  voiceMessageStartedAt = Date.now();
  voiceMessageBtn.classList.add("recording");
  voiceMessageBtn.setAttribute("aria-label", "Остановить запись");
  setLiveStatus("🔴 Записываю голосовое сообщение. Нажмите ещё раз для остановки", true);

  try {
    const response = await fetch("/api/voice/record_message/start", { method: "POST" });
    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.detail || "Ошибка распознавания");
    }
  } catch (error) {
    isRecordingVoiceMessage = false;
    voiceMessageStartedAt = 0;
    voiceMessageBtn.classList.remove("recording");
    voiceMessageBtn.setAttribute("aria-label", "Записать голосовое сообщение");
    chatForm?.classList.remove("is-voice-recording");
    setLiveStatus(`Ошибка записи: ${error.message}`, false);
  }
}

function updateVoiceAudioMeter(meter, level) {
  if (!meter) return;
  if (!meter.children.length) {
    const fragment = document.createDocumentFragment();
    const barCount = meter === voiceRecordingMeter ? 64 : 18;
    for (let index = 0; index < barCount; index += 1) {
      const bar = document.createElement("span");
      const height = 0.12 + Math.abs(Math.sin((index + 1) * 1.61 + performance.now() / 150)) * 0.32;
      bar.style.setProperty("--bar-height", height.toFixed(2));
      fragment.appendChild(bar);
    }
    meter.appendChild(fragment);
  }
  const normalized = Math.max(0, Math.min(1, Number(level) || 0));
  meter.style.setProperty("--meter-level", normalized.toFixed(3));
  meter.classList.toggle("is-idle", normalized < 0.015);
  if (meter === voiceRecordingMeter) {
    const phase = performance.now() / 170;
    meter.querySelectorAll("span").forEach((bar, index) => {
      const shape = 0.12 + Math.abs(Math.sin(index * 0.43 + phase)) * 0.68;
      bar.style.setProperty("--bar-height", shape.toFixed(2));
    });
  }
}

function updateVoiceRecordingIndicator(state) {
  const messageActive = Boolean(state.message_recording || state.message_transcribing);
  const wakeActive = Boolean(state.enabled && state.listening);
  const visible = messageActive || wakeActive;
  chatForm?.classList.toggle("is-voice-recording", messageActive || isRecordingVoiceMessage);
  voiceRecordingStatus?.classList.toggle("hidden", !visible);
  const transcribing = Boolean(state.message_transcribing);
  voiceRecordingStatus?.classList.toggle("is-transcribing", transcribing);

  if (messageActive) {
    if (voiceRecordingLabel) {
      const phase = state.message_phase || (transcribing ? "transcribing" : "recording");
      voiceRecordingLabel.textContent = phase === "connecting"
        ? "Подключаю микрофон…"
        : phase === "transcribing" ? "Расшифровываю запись…" : "Говорите — идёт запись";
    }
    if (voiceRecordingTranscript) voiceRecordingTranscript.textContent = state.message_text || "";
    updateVoiceAudioMeter(voiceRecordingMeter, transcribing ? 0 : state.message_audio_level);
    if (voiceRecordingTimer) {
      const elapsed = voiceMessageStartedAt ? Math.floor((Date.now() - voiceMessageStartedAt) / 1000) : 0;
      voiceRecordingTimer.textContent = `${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, "0")}`;
    }
  } else if (wakeActive) {
    if (voiceRecordingLabel) {
      voiceRecordingLabel.textContent = state.phase === "capturing" ? "Слушаю команду…" : "Слушаю wake word";
    }
    if (voiceRecordingTranscript) voiceRecordingTranscript.textContent = state.live_text || "";
    if (voiceRecordingTimer) voiceRecordingTimer.textContent = "";
    updateVoiceAudioMeter(voiceRecordingMeter, state.audio_level);
  }

  updateVoiceAudioMeter(voiceOverlayMeter, state.audio_level);
  voiceOverlayMeter?.classList.toggle("is-idle", Number(state.audio_level || 0) < 0.015);
}

async function pollVoiceState() {
  try {
    const response = await fetch("/api/voice/state", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok || !data.ok) {
      return;
    }

    lastVoiceEnabled = Boolean(data.enabled);
    updateVoiceOverlay(data);
    updateVoiceRecordingIndicator(data);

    const messageActive = Boolean(data.message_recording || data.message_transcribing);
    if (!voiceMessageStopInFlight && isRecordingVoiceMessage && !messageActive) {
      isRecordingVoiceMessage = false;
      voiceMessageStartedAt = 0;
      voiceMessageBtn?.classList.remove("recording");
      voiceMessageBtn?.setAttribute("aria-label", "Записать голосовое сообщение");
      if (data.message_error) setLiveStatus(`Ошибка записи: ${data.message_error}`, false);
    }

    if (
      data.enabled &&
      data.overlay_visible &&
      typeof data.live_text === "string" &&
      data.live_text.trim() &&
      !isChatBusy()
    ) {
      messageInput.value = data.live_text;
      autoResizeMessageInput();
    }

    if (voiceToggle) {
      voiceToggle.checked = Boolean(data.enabled);
    }
    if (voiceToggleHint) {
      const wakeWord = data.wake_word || "пятница";
      voiceToggleHint.textContent = data.enabled
        ? `Слушает wake word: "${wakeWord}"`
        : `Wake word: "${wakeWord}"`;
    }

    if (data.final_command_id && data.final_command_id > lastVoiceCommandId) {
      lastVoiceCommandId = data.final_command_id;
      const finalText = String(data.final_text || data.live_text || "").trim();
      if (finalText) {
        queueVoiceSubmission(finalText);
      }
    }

    if (voskDownloadBanner) {
      const missing = Boolean(data.model_missing) && !Boolean(data.model_downloading);
      voskDownloadBanner.classList.toggle("hidden", !missing);
      if (voskDownloadBtn) {
        voskDownloadBtn.disabled = Boolean(data.model_downloading);
      }
      if (voskDownloadStatus && data.model_downloading) {
        voskDownloadStatus.textContent = "Скачивание…";
      } else if (voskDownloadStatus) {
        voskDownloadStatus.textContent = "";
      }
    }
  } catch {}
}

function canUsePastedImages() {
  const selected = modelsCache.find((model) => model.key === currentModelKey);
  if (selected) {
    return Boolean(selected.supports_images);
  }
  return currentModelSupportsImages;
}

function renderPendingImages() {
  if (!pastePreview) {
    return;
  }

  if (!pendingImages.length) {
    pastePreview.innerHTML = "";
    pastePreview.classList.add("is-empty");
    return;
  }

  pastePreview.classList.remove("is-empty");
  pastePreview.innerHTML = pendingImages
    .map((src, index) => `
      <div class="paste-chip">
        <img src="${src}" alt="attachment ${index + 1}" class="paste-chip-image">
        <button type="button" class="paste-chip-remove" data-image-index="${index}" aria-label="Удалить изображение">x</button>
      </div>
    `)
    .join("");
}

function clearPendingImages() {
  pendingImages = [];
  renderPendingImages();
}

async function fileToDataUrl(file) {
  return await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Не удалось прочитать изображение"));
    reader.readAsDataURL(file);
  });
}

async function addClipboardImages(files) {
  if (!files.length) {
    return;
  }

  if (!canUsePastedImages()) {
    addMessage("system", "Текущая модель не поддерживает прикрепление изображений.");
    return;
  }

  const nextImages = [];
  for (const file of files) {
    const dataUrl = await fileToDataUrl(file);
    if (dataUrl.startsWith("data:image/")) {
      nextImages.push(dataUrl);
    }
  }

  if (!nextImages.length) {
    return;
  }

  pendingImages = [...pendingImages, ...nextImages].slice(0, 6);
  renderPendingImages();
  setLiveStatus(`Прикреплено изображений: ${pendingImages.length}`, false);
}

function formatContextTitle(data) {
  const used = Number(data.used || 0);
  const capacity = Number(data.capacity || 0);
  const free = Number(data.free || 0);
  const format = (value) => new Intl.NumberFormat("ru-RU").format(value);
  const source = String(data.source || "");
  const accuracy = !data.exact
    ? "Приблизительный подсчёт токенов"
    : source.startsWith("server_apply_template") || source === "edge0_count_tokens"
      ? "Точный подсчёт по шаблону и токенизатору активной модели"
      : "Фактический размер промпта по данным активной модели";
  return `${accuracy}. Занято: ${format(used)} из ${format(capacity)} токенов. Свободно: ${format(free)}.`;
}

function updateContextIndicator(data) {
  if (!contextIndicator || !contextIndicatorText) {
    return;
  }

  const capacity = Math.max(Number(data.capacity || 0), 1);
  const used = Math.max(Number(data.used || 0), 0);
  const free = Math.max(capacity - used, 0);
  const percent = Math.max(0, Math.min((used / capacity) * 100, 100));

  contextIndicator.style.setProperty("--context-fill", `${percent}%`);
  contextIndicatorText.textContent = `${data.exact ? "" : "≈"}${Math.round(percent)}%`;
  contextIndicator.classList.toggle("is-estimated", !data.exact);
  contextIndicator.title = formatContextTitle({
    used,
    capacity,
    free,
    exact: Boolean(data.exact),
    source: data.source,
  });
  contextIndicator.setAttribute("aria-label", contextIndicator.title);
}

function setLiveStatus(text, busy = false) {
  stopLiveStatusTimer();
  liveStatusText.textContent = text;
  liveStatus.classList.toggle("is-busy", busy);
  liveStatus.classList.toggle("is-idle", !busy);
  document.body.classList.toggle("is-agent-busy", !!busy);
}

function stopLiveStatusTimer() {
  if (liveStatusTimerId) {
    clearInterval(liveStatusTimerId);
    liveStatusTimerId = null;
  }
  liveStatusTimerStartedAt = 0;
  liveStatusTimerBaseText = "";
  if (liveStatusTimer) {
    liveStatusTimer.textContent = "";
    liveStatusTimer.classList.add("hidden");
  }
}

function startLiveStatusTimer(text, busy = true) {
  stopLiveStatusTimer();
  liveStatusTimerBaseText = text;
  liveStatusTimerStartedAt = Date.now();

  const render = () => {
    const elapsedSeconds = Math.max(0, Math.floor((Date.now() - liveStatusTimerStartedAt) / 1000));
    liveStatusText.textContent = liveStatusTimerBaseText;
    if (liveStatusTimer) {
      liveStatusTimer.textContent = `${elapsedSeconds}s`;
      liveStatusTimer.classList.remove("hidden");
    }
    liveStatus.classList.toggle("is-busy", busy);
    liveStatus.classList.toggle("is-idle", !busy);
  };

  render();
  liveStatusTimerId = window.setInterval(render, 1000);
}

function createEmptyChatState() {
  const node = document.createElement("div");
  node.className = "chat-empty-state";
  node.innerHTML = `
    <div class="jarvis-mark chat-empty-mark" aria-hidden="true"></div>
    <h2 class="chat-empty-brand">Что будем делать?</h2>
  `;
  return node;
}

function syncEmptyChatState() {
  if (!chatLog) {
    return;
  }

  const hasMessages = Boolean(chatLog.querySelector(".message"));
  const emptyState = chatLog.querySelector(".chat-empty-state");

  if (hasMessages) {
    emptyState?.remove();
    chatLog.classList.remove("is-empty");
    return;
  }

  if (!emptyState) {
    chatLog.appendChild(createEmptyChatState());
  }

  chatLog.classList.add("is-empty");
}

function formatRelativeChatTime(timestamp) {
  if (!timestamp) {
    return "сейчас";
  }

  const value = Date.parse(timestamp);
  if (Number.isNaN(value)) {
    return "сейчас";
  }

  const diffSeconds = Math.max(0, Math.floor((Date.now() - value) / 1000));
  if (diffSeconds < 60) {
    return "сейчас";
  }

  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) {
    return `${diffMinutes} ${pluralizeRu(diffMinutes, "минуту", "минуты", "минут")} назад`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} ${pluralizeRu(diffHours, "час", "часа", "часов")} назад`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) {
    return `${diffDays} ${pluralizeRu(diffDays, "день", "дня", "дней")} назад`;
  }

  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 5) {
    return `${diffWeeks} ${pluralizeRu(diffWeeks, "неделю", "недели", "недель")} назад`;
  }

  const date = new Date(value);
  return date.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" });
}

function pluralizeRu(value, one, few, many) {
  const abs = Math.abs(Number(value)) % 100;
  const last = abs % 10;
  if (abs > 10 && abs < 20) {
    return many;
  }
  if (last > 1 && last < 5) {
    return few;
  }
  if (last === 1) {
    return one;
  }
  return many;
}

function summarizeChatPreview(preview) {
  const normalized = String(preview || "").replace(/\s+/g, " ").trim();
  return normalized || "Пока без сообщений";
}

function getChatDisplayTitle(chat) {
  return String(chat?.title || "").trim() || summarizeChatPreview(chat?.preview) || "Новый чат";
}

function updateHeroChatTitle() {
  if (!heroChatTitle) {
    return;
  }
  const activeChat = currentChatId
    ? chatsCache.find((chat) => chat.id === currentChatId)
    : null;
  heroChatTitle.textContent = getChatDisplayTitle(activeChat);
}

function countTitleCandidateMessages(messages) {
  return (messages || []).filter((entry) => {
    const role = String(entry?.role || "").trim().toLowerCase();
    return (role === "user" || role === "assistant") && String(entry?.body || "").trim();
  }).length;
}

function shouldAttemptAutoTitle(messages) {
  return countTitleCandidateMessages(messages) > 2;
}

function markAutoTitleUpdated(chatId) {
  if (!chatId) {
    return;
  }
  recentAutoTitleUpdates.set(chatId, Date.now() + 2400);
}

function isAutoTitleRecentlyUpdated(chatId) {
  const expiresAt = recentAutoTitleUpdates.get(chatId);
  if (!expiresAt) {
    return false;
  }
  if (expiresAt <= Date.now()) {
    recentAutoTitleUpdates.delete(chatId);
    return false;
  }
  return true;
}

function renderChatList() {
  if (!chatList || !chatListEmpty) {
    return;
  }

  const sortedChats = [...chatsCache].sort((left, right) => {
    return String(right.updated_at || "").localeCompare(String(left.updated_at || ""));
  });

  chatList.innerHTML = sortedChats.map((chat) => `
    <div class="chat-list-row ${chat.id === currentChatId ? "active" : ""} ${isAutoTitleRecentlyUpdated(chat.id) ? "title-updated" : ""}" data-chat-id="${chat.id}">
      <button
        type="button"
        class="chat-list-item ${chat.id === currentChatId ? "active" : ""}"
        data-chat-id="${chat.id}"
        aria-label="Открыть чат ${escapeHtml(chat.title || "Новый чат")}"
        title="${escapeHtml(getChatDisplayTitle(chat))} · ${escapeHtml(formatRelativeChatTime(chat.last_message_at || chat.updated_at))}"
      >
        <span class="chat-list-title">
          <span class="chat-list-text">${escapeHtml((chat.title || "").trim() || summarizeChatPreview(chat.preview))}</span>
          ${(pendingAutoTitleChatIds.has(chat.id) || phoneBusyChat === chat.id) ? '<span class="chat-title-spinner" aria-hidden="true"></span>' : ""}
        </span>
        <span class="chat-list-meta">${escapeHtml(formatRelativeChatTime(chat.last_message_at || chat.updated_at))}</span>
      </button>
      <div class="chat-menu-wrap">
        <button
          type="button"
          class="chat-menu-trigger"
          data-chat-menu-trigger="${chat.id}"
          aria-controls="chat-actions-menu"
          aria-expanded="${openChatMenuId === chat.id}"
          aria-label="Действия для чата ${escapeHtml(chat.title || "Новый чат")}"
        ><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/></svg></button>
      </div>
    </div>
  `).join("");

  chatListEmpty.classList.toggle("hidden", sortedChats.length > 0);
  positionOpenChatMenu();
}

function positionOpenChatMenu() {
  const trigger = openChatMenuId && chatList.querySelector(`[data-chat-menu-trigger="${CSS.escape(openChatMenuId)}"]`);
  chatActionsMenu.classList.toggle("hidden", !trigger);
  if (!trigger) return;

  const rect = trigger.getBoundingClientRect();
  const gap = 8;
  const width = chatActionsMenu.offsetWidth;
  const height = chatActionsMenu.offsetHeight;
  const below = rect.bottom + gap + height <= innerHeight - gap;
  chatActionsMenu.style.left = `${Math.max(gap, Math.min(rect.right - width, innerWidth - width - gap))}px`;
  chatActionsMenu.style.top = `${Math.max(gap, below ? rect.bottom + gap : rect.top - gap - height)}px`;
}

function upsertChatSummary(chat) {
  if (!chat?.id) {
    return;
  }

  const index = chatsCache.findIndex((item) => item.id === chat.id);
  if (index >= 0) {
    chatsCache[index] = { ...chatsCache[index], ...chat };
  } else {
    chatsCache.push(chat);
  }
  updateHeroChatTitle();
  renderChatList();
}

async function loadChats() {
  const response = await fetch("/api/chats");
  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data.detail || "Не удалось загрузить список чатов");
  }

  chatsCache = Array.isArray(data.chats) ? data.chats : [];
  if (!currentChatId) {
    // Don't auto-select the most recent chat on startup: an empty UI must
    // mean a truly new/empty context, not a hidden long history.
    currentChatId = data.active_chat_id || null;
  }
  updateHeroChatTitle();
  renderChatList();
}

function clearChatLog() {
  for (const link of chatLog.querySelectorAll(".chat-attachment a[href^='blob:']")) {
    URL.revokeObjectURL(link.href);
  }
  thinkingStates.clear();
  chatLog.innerHTML = "";
  syncEmptyChatState();
}

function cloneSerializable(value, fallback) {
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return fallback;
  }
}

function serializeThinkingState(state) {
  return {
    expanded: Boolean(state?.expanded),
    buffer: String(state?.buffer || ""),
    timeline: Array.isArray(state?.timeline) ? cloneSerializable(state.timeline, []) : [],
    activeThoughtId: state?.activeThoughtId || null,
    activeToolName: String(state?.activeToolName || ""),
    toolCount: Number(state?.toolCount || 0),
    thoughtCount: Number(state?.thoughtCount || 0),
    startedAt: Number(state?.startedAt || Date.now()),
    mode: String(state?.mode || "done"),
    activityLabel: String(state?.activityLabel || ""),
    stepTokens: Number(state?.stepTokens || 0),
    stepTokensExact: Boolean(state?.stepTokensExact),
    lastEventKind: String(state?.lastEventKind || "thinking"),
  };
}

function captureChatUiState() {
  const articles = Array.from(chatLog.querySelectorAll(".message"));
  return articles.map((article) => {
    if (article.classList.contains("context-compaction")) {
      return { role: "compaction", outcome: article.dataset.outcome, detail: article.dataset.detail };
    }
    if (article.classList.contains("thinking")) {
      const thinkingStateId = article.dataset.thinkingStateId;
      const thinkingState = thinkingStateId ? thinkingStates.get(thinkingStateId) : null;
      return {
        role: "thinking",
        ...serializeThinkingState(thinkingState),
      };
    }

    const bodyNode = article.querySelector(".message-body");
    let role = "system";
    if (article.classList.contains("user")) {
      role = "user";
    } else if (article.classList.contains("assistant")) {
      role = "assistant";
    } else if (article.classList.contains("tool")) {
      role = "tool";
    }

    let images = [];
    try {
      images = JSON.parse(article.dataset.images || "[]");
    } catch {
      images = [];
    }

    let changeReview = null;
    if (article.dataset.changeReview) {
      try {
        const parsedChangeReview = JSON.parse(article.dataset.changeReview);
        if (parsedChangeReview?.files?.length) {
          changeReview = parsedChangeReview;
        }
      } catch {
        // ignore corrupted record
      }
    }

    return {
      role,
      body: String(bodyNode?.dataset?.rawText || ""),
      images,
      ...(article.dataset.attachments ? { attachments: JSON.parse(article.dataset.attachments) } : {}),
      ...(changeReview ? { change_review: changeReview } : {}),
    };
  });
}

async function persistCurrentChatState({ immediate = false } = {}) {
  if (phoneMode || observingSharedRun || !currentChatId || chatSaveInFlight) {
    return;
  }

  const save = async () => {
    chatSaveInFlight = true;
    const savingChatId = currentChatId;
    try {
      const uiMessages = captureChatUiState();
      const previousTitle = currentChatId
        ? (chatsCache.find((chat) => chat.id === currentChatId)?.title || "")
        : "";
      const shouldShowAutoTitleSpinner = shouldAttemptAutoTitle(uiMessages);
      if (shouldShowAutoTitleSpinner && currentChatId) {
        pendingAutoTitleChatIds.add(currentChatId);
        renderChatList();
      }
      const response = await fetch(`/api/chats/${encodeURIComponent(savingChatId)}/state`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ui_messages: uiMessages,
          phone_revision: phoneChatRevisions.get(savingChatId) || null,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.detail || "Не удалось сохранить чат");
      }
      if (shouldShowAutoTitleSpinner && currentChatId) {
        pendingAutoTitleChatIds.delete(currentChatId);
      }
      upsertChatSummary(data.chat);
      if (shouldShowAutoTitleSpinner && data.chat?.id && data.chat?.title && data.chat.title !== previousTitle) {
        markAutoTitleUpdated(data.chat.id);
        renderChatList();
      }
    } catch (error) {
      console.error(error);
    } finally {
      if (currentChatId && pendingAutoTitleChatIds.has(currentChatId)) {
        pendingAutoTitleChatIds.delete(currentChatId);
        renderChatList();
      }
      chatSaveInFlight = false;
    }
  };

  if (immediate) {
    if (chatSaveTimerId) {
      clearTimeout(chatSaveTimerId);
      chatSaveTimerId = null;
    }
    await save();
    return;
  }

  if (chatSaveTimerId) {
    clearTimeout(chatSaveTimerId);
  }
  chatSaveTimerId = window.setTimeout(() => {
    chatSaveTimerId = null;
    save();
  }, 260);
}

function restoreThinkingMessage(snapshot) {
  const node = createMessage("thinking", "");
  const state = node.thinkingStateId ? thinkingStates.get(node.thinkingStateId) : null;
  if (!state) {
    return;
  }

  Object.assign(state, {
    buffer: String(snapshot.buffer || ""),
    timeline: Array.isArray(snapshot.timeline) ? cloneSerializable(snapshot.timeline, []) : [],
    activeThoughtId: snapshot.activeThoughtId || null,
    activeToolName: String(snapshot.activeToolName || ""),
    toolCount: Number(snapshot.toolCount || 0),
    thoughtCount: Number(snapshot.thoughtCount || 0),
    startedAt: Number(snapshot.startedAt || Date.now()),
    mode: "done",
    activityLabel: String(snapshot.activityLabel || ""),
    stepTokens: Number(snapshot.stepTokens || 0),
    stepTokensExact: Boolean(snapshot.stepTokensExact),
    lastEventKind: String(snapshot.lastEventKind || "thinking"),
  });

  updateThinkingToggle(state);
}

function changeFileTotal(count) {
  const last = count % 10;
  const teens = count % 100 >= 11 && count % 100 <= 14;
  const unit = !teens && last === 1 ? "файл" : !teens && last >= 2 && last <= 4 ? "файла" : "файлов";
  return count + " " + unit;
}

function renderChangeReviewButton(article, review) {
  if (!article || !review?.files?.length) return;
  article.dataset.changeReview = JSON.stringify(review);
  const existing = article.querySelector(".change-review-card");
  const card = document.createElement("section");
  card.className = "change-review-card";
  card.setAttribute("aria-label", "Изменения файлов");
  const header = document.createElement("button");
  header.type = "button";
  header.className = "view-changes-action";
  header.setAttribute("aria-haspopup", "dialog");
  header.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z M13 3v7h7 M8 16h3m3 0h3m-1.5-1.5v3"/></svg><strong>Изменения файлов</strong>';
  const total = document.createElement("span");
  total.className = "change-review-total";
  total.textContent = changeFileTotal(review.files.length) + " ›";
  header.append(total);
  header.addEventListener("click", () => showChangeReview(article, review, 0, header));
  card.append(header);
  review.files.slice(0, 4).forEach((file, index) => {
    const row = document.createElement("button");
    row.type = "button";
    row.className = "change-review-row";
    row.dataset.previewIndex = index;
    row.title = file.path;
    row.setAttribute("aria-haspopup", "dialog");
    const name = document.createElement("span");
    name.className = "change-file-name";
    name.textContent = changeFileName(file);
    const stats = parseChangeDiff(file);
    const meta = file.state === "rolled_back" ? document.createElement("span") : changeCounts(stats.added, stats.removed);
    if (file.state === "rolled_back") {
      meta.className = "change-card-state";
      meta.textContent = "Отменено";
    }
    row.append(name, meta);
    row.addEventListener("click", () => showChangeReview(article, review, index, row));
    card.append(row);
  });
  if (existing) existing.replaceWith(card);
  else article.append(card);
}

const compactionLabels = {
  algorithmic: "Сокращаю контекст",
  briefing: "Готовлю краткую выжимку",
  briefingDecode: "Пишу выжимку",
  done: "Контекст сжат",
  algorithm: "Контекст сжат алгоритмически",
  error: "Сжать контекст не удалось",
  interrupted: "Сжатие прервано",
};

function updateCompactionMarker(marker, outcome, detail = "") {
  marker.dataset.outcome = outcome;
  marker.dataset.detail = detail;
  marker.title = detail;
  const label = marker.querySelector(".compaction-label");
  const title = compactionLabels[outcome] || compactionLabels.interrupted;
  if (label.textContent !== title) label.textContent = title;
  const counter = marker.querySelector(".compaction-detail");
  if (counter.textContent !== detail) counter.textContent = detail;
}

function createCompactionMarker(outcome, detail, before = null) {
  const marker = document.createElement("div");
  marker.className = "message context-compaction";
  marker.setAttribute("role", "status");
  marker.innerHTML = '<span class="compaction-label"></span><span class="compaction-detail" aria-live="off"></span><span class="compaction-track" aria-hidden="true"></span>';
  updateCompactionMarker(marker, outcome, detail);
  chatLog.insertBefore(marker, before);
  scrollToBottomIfFollowing();
  return marker;
}

function restoreChatUiState(messages = []) {
  clearChatLog();
  for (const entry of messages) {
    if (!entry || typeof entry !== "object") {
      continue;
    }

    if (entry.role === "compaction") {
      createCompactionMarker(entry.outcome, entry.detail);
      continue;
    }

    if (entry.role === "thinking") {
      restoreThinkingMessage(entry);
      continue;
    }

    createMessage(entry.role || "system", entry.body || entry.content || entry.text || "", {
      images: entry.images || [], changeReview: entry.change_review || null, attachments: entry.attachments,
    });
  }
  syncEmptyChatState();
}

async function openChat(chatId) {
  if (!chatId || isChatBusy()) {
    return;
  }

  const previousChatId = currentChatId;
  if (previousChatId && previousChatId !== chatId) {
    await persistCurrentChatState({ immediate: true });
  }

  // Skeleton loader: показываем только если история грузится дольше ~160мс,
  // чтобы не мигать при мгновенных локальных ответах.
  const skeletonHost = chatLog;
  if (skeletonHost) {
    var _skTimer = setTimeout(() => {
      skeletonHost.setAttribute("aria-busy", "true");
      skeletonHost.insertAdjacentHTML(
        "beforeend",
        '<div class="chat-skeleton" role="status" aria-label="Загрузка истории">' +
          '<div class="skeleton-row"><span class="skeleton-line w-60"></span><span class="skeleton-line w-92 h-lg"></span><span class="skeleton-line w-75"></span></div>' +
          '<div class="chat-skeleton is-user"><div class="skeleton-row"><span class="skeleton-line w-40"></span><span class="skeleton-line w-68 h-lg"></span></div></div>' +
        '</div>'
      );
    }, 160);
  }

  try {
    const response = await fetch(`/api/chats/${encodeURIComponent(chatId)}`);
    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.detail || "Не удалось открыть чат");
    }

    currentChatId = chatId;
    phoneChatRevisions.set(chatId, data.chat?.phone_revision || null);
    openChatMenuId = null;
    restoreChatUiState(data.chat?.ui_messages || []);
    upsertChatSummary(data.chat);
    updateHeroChatTitle();
    renderChatList();
  } finally {
    if (skeletonHost) {
      clearTimeout(_skTimer);
      skeletonHost.removeAttribute("aria-busy");
      // При успехе restoreChatUiState() полностью перерисовывает лог.
      // Если история не загрузилась — убираем осиротевший скелетон сами.
      if (skeletonHost.querySelector(".chat-skeleton")) {
        skeletonHost.querySelectorAll(".chat-skeleton").forEach((n) => n.remove());
      }
    }
  }

  await refreshContext();
  if (phoneMode) await refreshActivePlan();
}

const actionDialog = document.getElementById("action-dialog");

function askAction({ title, description = "", initialValue, choices = [], confirmLabel = "Подтвердить", danger = false }) {
  if (actionDialog.open) return Promise.resolve(null);
  const input = document.getElementById("action-dialog-input");
  const descriptionNode = document.getElementById("action-dialog-description");
  const submit = document.getElementById("action-dialog-submit");
  const options = document.getElementById("action-dialog-choices");
  document.getElementById("action-dialog-title").textContent = title;
  descriptionNode.textContent = description;
  descriptionNode.hidden = !description;
  input.hidden = initialValue === undefined;
  input.required = !input.hidden;
  input.value = initialValue ?? "";
  submit.textContent = confirmLabel;
  submit.hidden = choices.length > 0;
  submit.classList.toggle("is-danger", danger);
  options.replaceChildren(...choices.map(({ value, label }) => {
    const button = document.createElement("button");
    button.type = "submit";
    button.className = "surface-action";
    button.value = value;
    button.textContent = label;
    return button;
  }));
  return new Promise((resolve) => {
    actionDialog.returnValue = "";
    actionDialog.addEventListener("close", () => {
      const result = actionDialog.returnValue;
      resolve((result === "confirm" && !input.hidden ? input.value.trim() : result) || null);
    }, { once: true });
    actionDialog.showModal();
    if (!input.hidden) {
      input.focus();
      input.select();
    } else {
      (options.firstElementChild || actionDialog.querySelector('[value=""]')).focus();
    }
  });
}

async function renameChat(chatId) {
  const current = chatsCache.find((chat) => chat.id === chatId);
  const nextTitle = await askAction({ title: "Переименовать чат", initialValue: current?.title || "Новый чат", confirmLabel: "Сохранить" });
  if (nextTitle == null) {
    return;
  }

  const response = await fetch(`/api/chats/${encodeURIComponent(chatId)}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title: nextTitle }),
  });
  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data.detail || "Не удалось переименовать чат");
  }

  openChatMenuId = null;
  upsertChatSummary(data.chat);
  renderChatList();
}

async function summarizeChat(chatId) {
  if (isChatBusy()) {
    return;
  }

  const current = chatsCache.find((chat) => chat.id === chatId);
  const mode = await askAction({
    title: "Сжать контекст",
    description: current?.title || "Новый чат",
    choices: [
      { value: "smart", label: "Алгоритмически" },
      { value: "llm", label: "Активной моделью" },
    ],
  });
  if (!mode || isChatBusy()) return;

  manualCompactionInFlight = true;
  const marker = chatId === currentChatId
    ? createCompactionMarker(mode === "llm" ? "briefing" : "algorithmic")
    : null;
  try {
    const response = await fetch(`/api/chats/${encodeURIComponent(chatId)}/summarize`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ keep_last_n: 4, max_summary_tokens: 2048, mode }),
    });
    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.detail || "Не удалось сжать контекст");
    }
    upsertChatSummary(data.chat);
    if (marker) {
      updateCompactionMarker(marker, data.mode === "llm" ? "done" : "algorithm");
      await refreshContext();
    }
  } catch (error) {
    if (marker) updateCompactionMarker(marker, "error", error.message);
    else setLiveStatus(error.message, false);
  } finally {
    manualCompactionInFlight = false;
  }
}

async function deleteChat(chatId) {
  const current = chatsCache.find((chat) => chat.id === chatId);
  const ok = await askAction({ title: "Удалить чат?", description: current?.title, confirmLabel: "Удалить", danger: true });
  if (!ok) {
    return;
  }

  if (currentChatId === chatId) {
    currentChatId = null;
  }

  const response = await fetch(`/api/chats/${encodeURIComponent(chatId)}`, {
    method: "DELETE",
  });
  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data.detail || "Не удалось удалить чат");
  }

  chatsCache = chatsCache.filter((chat) => chat.id !== chatId);
  openChatMenuId = null;

  const fallbackChatId = chatsCache[0]?.id || null;
  if (fallbackChatId) {
    await openChat(fallbackChatId);
  } else {
    clearChatLog();
    updateHeroChatTitle();
    renderChatList();
    await refreshContext();
  }
}

async function createNewChat() {
  if (isChatBusy()) {
    return;
  }

  await persistCurrentChatState({ immediate: true });

  const response = await fetch("/api/chats", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({}),
  });
  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(data.detail || "Не удалось создать чат");
  }

  currentChatId = data.active_chat_id || data.chat?.id || null;
  clearChatLog();
  upsertChatSummary(data.chat);
  updateHeroChatTitle();
  renderChatList();
  await refreshContext();
  messageInput.focus();
}

const thinkingStates = new Map();
const thoughtSummaryInterval = 360;
const tokenCountFormat = new Intl.NumberFormat("ru-RU");
const streamEncoder = new TextEncoder();

function appendMessageImages(node, images = []) {
  const validImages = getValidImageSources(images);
  if (!validImages.length) {
    return;
  }

  const gallery = document.createElement("div");
  gallery.className = "message-attachments";

  for (const [index, src] of validImages.entries()) {
    const link = document.createElement("a");
    link.className = "message-attachment-link";
    link.href = src;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.setAttribute("aria-label", `Открыть изображение ${index + 1}`);

    const image = document.createElement("img");
    image.className = "message-attachment-image";
    image.src = src;
    image.alt = `attachment ${index + 1}`;
    image.loading = "lazy";

    link.appendChild(image);
    gallery.appendChild(link);
  }

  node.appendChild(gallery);
}

function addImageGenPlaceholder(toolCallId, width, height, article) {
  removeImageGenPlaceholder(toolCallId);
  const wrap = document.createElement("div");
  wrap.className = "image-gen-preview-wrap";
  wrap.dataset.imageGenId = toolCallId;

  const preview = document.createElement("div");
  preview.className = "image-gen-preview";
  const w = Math.max(64, Math.min(2048, Number(width) || 512));
  const h = Math.max(64, Math.min(2048, Number(height) || 512));
  preview.style.setProperty("--ig-width", String(w));
  preview.style.setProperty("--ig-height", String(h));

  wrap.appendChild(preview);
  article.appendChild(wrap);
  activeImageGenPlaceholders.set(toolCallId, wrap);
  scrollToBottomIfFollowing();
  return wrap;
}

function resolveImageGenPlaceholder(toolCallId, src) {
  const wrap = activeImageGenPlaceholders.get(toolCallId);
  if (!wrap) {
    return;
  }
  const preview = wrap.querySelector(".image-gen-preview");
  if (!preview) {
    return;
  }
  preview.innerHTML = "";
  const img = document.createElement("img");
  img.src = src;
  img.alt = "generated image";
  preview.appendChild(img);
  activeImageGenPlaceholders.delete(toolCallId);
  scrollToBottomIfFollowing();
}

function updateImageGenPlaceholderProgress(toolCallId, percent) {
  const pct = Math.max(0, Math.min(100, Math.round(percent || 0)));
  let wrap = activeImageGenPlaceholders.get(toolCallId);
  if (!wrap) {
    // Fallback: update the most recent placeholder if id was not provided or mismatched.
    const entries = Array.from(activeImageGenPlaceholders.entries());
    if (!entries.length) {
      return;
    }
    wrap = entries[entries.length - 1][1];
  }
  const preview = wrap.querySelector(".image-gen-preview");
  if (!preview) {
    return;
  }
  let track = preview.querySelector(".image-gen-progress-track");
  let bar = preview.querySelector(".image-gen-progress-bar");
  let label = preview.querySelector(".image-gen-progress-label");
  if (!track) {
    label = document.createElement("div");
    label.className = "image-gen-progress-label";
    label.textContent = "Генерация… ";
    const pctSpan = document.createElement("span");
    pctSpan.className = "image-gen-progress-text";
    pctSpan.textContent = `${pct}%`;
    label.appendChild(pctSpan);

    bar = document.createElement("div");
    bar.className = "image-gen-progress-bar";
    track = document.createElement("div");
    track.className = "image-gen-progress-track";
    track.appendChild(bar);

    preview.appendChild(label);
    preview.appendChild(track);
  }
  bar.style.width = `${pct}%`;
  const pctSpan = label.querySelector(".image-gen-progress-text");
  if (pctSpan) {
    pctSpan.textContent = `${pct}%`;
  }
}

function removeImageGenPlaceholder(toolCallId) {
  const wrap = activeImageGenPlaceholders.get(toolCallId);
  if (wrap) {
    wrap.remove();
    activeImageGenPlaceholders.delete(toolCallId);
  }
}

function clearImageGenPlaceholders() {
  for (const wrap of activeImageGenPlaceholders.values()) {
    wrap.remove();
  }
  activeImageGenPlaceholders.clear();
}

function getValidImageSources(images = []) {
  return images.filter((src) => typeof src === "string" && src.startsWith("data:image/"));
}

function buildImageGalleryHtml(images = [], galleryClassName = "message-attachments") {
  const validImages = getValidImageSources(images);
  if (!validImages.length) {
    return "";
  }

  return `
    <div class="${galleryClassName}">
      ${validImages.map((src, index) => `
        <a
          class="message-attachment-link"
          href="${escapeHtml(src)}"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Открыть изображение ${index + 1}"
        >
          <img
            class="message-attachment-image"
            src="${escapeHtml(src)}"
            alt="attachment ${index + 1}"
            loading="lazy"
          >
        </a>
      `).join("")}
    </div>
  `;
}

function createMessage(role, body = "", options = {}) {
  const fragment = template.content.cloneNode(true);
  const article = fragment.querySelector(".message");
  const roleNode = fragment.querySelector(".message-role");
  const bodyNode = fragment.querySelector(".message-body");
  const actionsNode = fragment.querySelector(".message-actions");
  const images = getValidImageSources(options.images || []);

  article.classList.add(role);
  article.dataset.role = role;
  article.dataset.images = JSON.stringify(images);
  roleNode.textContent =
    role === "user" ? "" :
    role === "assistant" ? "Jarvis" :
    role === "thinking" ? "" :
    role === "tool" ? "" :
    "System";

  if (actionsNode) {
    if (role === "user") {
      const copyBtn = actionsNode.querySelector(".copy-action");
      const editBtn = actionsNode.querySelector(".edit-action");
      if (copyBtn) {
        copyBtn.addEventListener("click", () => copyMessageText(article));
      }
      if (editBtn) {
        editBtn.addEventListener("click", () => editMessageText(article));
      }
    } else {
      actionsNode.style.display = "none";
    }
  }

  if (role === "thinking") {
    bodyNode.innerHTML = '';
    const stateId = `thinking-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const toggle = document.createElement('button');
    toggle.type = "button";
    toggle.className = 'thinking-toggle';
    toggle.setAttribute("aria-controls", `${stateId}-details`);
    toggle.innerHTML = `
      <span class="thinking-activity-icon" aria-hidden="true"></span>
      <span class="thinking-activity-caption">
        <span class="thinking-activity-text">Обрабатываю контекст</span>
        <span class="thinking-activity-previous" aria-hidden="true"></span>
        <span class="thinking-activity-wipe" aria-hidden="true"></span>
      </span>
      <span class="timeline-count" hidden></span>
      <svg class="thinking-chevron" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 4 4 4-4 4"/></svg>
    `;

    const details = document.createElement('div');
    details.id = `${stateId}-details`;
    details.className = 'thinking-content';
    const content = document.createElement('div');
    content.className = 'thinking-content-inner';
    details.appendChild(content);
    bodyNode.append(toggle, details);

    toggle.querySelector(".thinking-activity-wipe").addEventListener("animationend", () => {
      toggle.querySelector(".thinking-activity-caption").classList.remove("is-changing");
      toggle.querySelector(".thinking-activity-previous").textContent = "";
    });
    toggle.addEventListener("click", () => {
      const state = thinkingStates.get(stateId);
      if (!state?.timeline.length) return;
      state.expanded = !state.expanded;
      if (state.expanded) renderThinkingTimeline(state);
      updateThinkingToggle(state);
    });

    thinkingStates.set(stateId, {
      expanded: false,
      buffer: body || "",
      timeline: [],
      activeThoughtId: null,
      activeToolName: "",
      toolCount: 0,
      thoughtCount: 0,
      startedAt: Date.now(),
      mode: "prefill",
      activityLabel: "Обрабатываю контекст",
      lastEventKind: "thinking",
      stepTokens: 0,
      stepTokensExact: false,
      promptProgress: null,
      statusKey: "Обрабатываю контекст",
      expandedRows: new Set(),
      detailsNode: details,
      contentNode: content,
      toggleNode: toggle
    });

    updateThinkingToggle(thinkingStates.get(stateId));

    chatLog.appendChild(fragment);
    article.dataset.thinkingStateId = stateId;
    syncEmptyChatState();
    scrollToBottomIfFollowing();
    return { article, bodyNode, roleNode, thinkingStateId: stateId };
  }

  setMessageBody(bodyNode, body, options);
  if (role === "assistant") renderChatAttachments(article, options.attachments);
  if (role === "assistant" && options.changeReview) {
    renderChangeReviewButton(article, options.changeReview);
  }
  chatLog.appendChild(fragment);
  syncEmptyChatState();
  scrollToBottomIfFollowing();
  return { article, bodyNode, roleNode };
}

function renderChatAttachments(article, attachments) {
  if (!Array.isArray(attachments) || !attachments.length || !currentChatId || article.dataset.attachments) return;
  const chat = currentChatId;
  article.dataset.attachments = JSON.stringify(attachments);
  const list = document.createElement("div");
  list.className = "chat-attachments";
  for (const { id, name, size, mime } of attachments) {
    const path = `/api/chats/${encodeURIComponent(chat)}/attachments/${encodeURIComponent(id)}`;
    const isImage = ["image/jpeg", "image/png", "image/gif", "image/webp", "image/avif"].includes(mime);
    const nativeOpen = !phoneMode && Boolean(window.pywebview);
    const card = document.createElement("div");
    card.className = "chat-attachment";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "ghost chat-attachment-button";
    button.textContent = name;
    button.title = nativeOpen ? "Открыть файл" : isImage ? "Показать изображение" : "Подготовить файл к скачиванию";
    const status = document.createElement("span");
    status.className = "chat-attachment-status";
    status.setAttribute("role", "status");
    button.addEventListener("click", async () => {
      button.disabled = true;
      status.textContent = nativeOpen ? "Открываю…" : "Загружаю…";
      try {
        if (nativeOpen) {
          const response = await fetch(path + "/open", { method: "POST" });
          if (!response.ok) throw new Error("Не удалось открыть файл.");
          status.textContent = "";
          return;
        }
        const parts = [];
        let offset = 0;
        let received = 0;
        do {
          const response = await fetch(`${path}?offset=${offset}`);
          if (!response.ok) throw new Error("Вложение недоступно.");
          const chunk = await response.json();
          const bytes = Uint8Array.from(atob(chunk.data), char => char.charCodeAt(0));
          parts.push(bytes);
          received += bytes.length;
          offset = chunk.next;
          if (received > size || (offset !== null && offset !== received)) throw new Error("Ошибка загрузки файла.");
          if (size) status.textContent = `Загружаю… ${Math.min(100, Math.round(received / size * 100))}%`;
        } while (offset !== null && received < size && card.isConnected);
        if (!card.isConnected) return;
        if (received !== size) throw new Error("Не удалось загрузить файл целиком.");
        const link = document.createElement("a");
        link.href = URL.createObjectURL(new Blob(parts, { type: isImage ? mime : "application/octet-stream" }));
        link.download = name;
        link.className = "chat-attachment-download";
        link.textContent = "Скачать";
        if (isImage) {
          const preview = document.createElement("img");
          preview.src = link.href;
          preview.alt = name;
          card.append(preview);
        }
        card.append(link);
        button.replaceWith(document.createTextNode(name));
        status.textContent = "";
        scrollToBottomIfFollowing();
      } catch (error) {
        status.textContent = error.message || "Не удалось загрузить файл.";
      } finally {
        button.disabled = false;
      }
    });
    card.append(button, status);
    list.append(card);
  }
  article.append(list);
}

function addMessage(role, body, options = {}) {
  return createMessage(role, body, options);
}

async function copyMessageText(articleNode) {
  if (!articleNode) return;
  const bodyNode = articleNode.querySelector(".message-body");
  if (!bodyNode) return;
  const text = bodyNode.textContent || "";
  try {
    await navigator.clipboard.writeText(text);
    const copyBtn = articleNode.querySelector(".copy-action span");
    if (copyBtn) {
      const original = copyBtn.textContent;
      copyBtn.textContent = "Скопировано";
      setTimeout(() => {
        copyBtn.textContent = original;
      }, 1200);
    }
  } catch (error) {
    console.error("Failed to copy message:", error);
  }
}

function editMessageText(articleNode) {
  if (!articleNode) return;
  if (isGeneratingResponse) {
    setLiveStatus("Нельзя изменить сообщение во время генерации", false);
    return;
  }
  startMessageEdit(articleNode);
}

function startMessageEdit(articleNode) {
  if (!articleNode) return;
  const bodyNode = articleNode.querySelector(".message-body");
  const actionsNode = articleNode.querySelector(".message-actions");
  if (!bodyNode || bodyNode.querySelector(".message-edit-textarea")) return;

  const originalText = bodyNode.dataset.rawText || bodyNode.textContent || "";
  bodyNode.dataset.editOriginal = originalText;

  const wrapper = document.createElement("div");
  wrapper.className = "message-edit-wrapper";
  wrapper.innerHTML = `
    <textarea class="message-edit-textarea" rows="3">${escapeHtml(originalText)}</textarea>
    <div class="message-edit-actions">
      <button type="button" class="message-edit-btn save">Сохранить</button>
      <button type="button" class="message-edit-btn cancel">Отмена</button>
    </div>
  `;

  bodyNode.innerHTML = "";
  bodyNode.appendChild(wrapper);
  bodyNode.classList.add("is-editing");
  if (actionsNode) actionsNode.style.display = "none";

  const textarea = wrapper.querySelector(".message-edit-textarea");
  textarea.focus();
  textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  autoResizeEditTextarea(textarea);
  textarea.addEventListener("input", () => autoResizeEditTextarea(textarea));

  wrapper.querySelector(".save").addEventListener("click", () => saveMessageEdit(articleNode));
  wrapper.querySelector(".cancel").addEventListener("click", () => cancelMessageEdit(articleNode));
  textarea.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      saveMessageEdit(articleNode);
    } else if (event.key === "Escape") {
      event.preventDefault();
      cancelMessageEdit(articleNode);
    }
  });
}

function autoResizeEditTextarea(textarea) {
  if (!textarea) return;
  textarea.style.height = "auto";
  textarea.style.height = `${Math.min(Math.max(textarea.scrollHeight, 60), 320)}px`;
}

function cancelMessageEdit(articleNode) {
  if (!articleNode) return;
  const bodyNode = articleNode.querySelector(".message-body");
  const actionsNode = articleNode.querySelector(".message-actions");
  if (!bodyNode) return;
  const originalText = bodyNode.dataset.editOriginal || "";
  setMessageBody(bodyNode, originalText);
  delete bodyNode.dataset.editOriginal;
  bodyNode.classList.remove("is-editing");
  if (actionsNode) actionsNode.style.display = "";
}

async function saveMessageEdit(articleNode) {
  if (!articleNode || !currentChatId || isGeneratingResponse) return;
  const bodyNode = articleNode.querySelector(".message-body");
  const actionsNode = articleNode.querySelector(".message-actions");
  if (!bodyNode) return;

  const textarea = bodyNode.querySelector(".message-edit-textarea");
  const newText = (textarea?.value || "").trim();
  if (!newText) return;

  const originalText = bodyNode.dataset.editOriginal || "";
  if (newText === originalText) {
    cancelMessageEdit(articleNode);
    return;
  }

  const messageIndex = Array.from(chatLog.children).indexOf(articleNode);
  if (messageIndex < 0) return;

  let images = [];
  try {
    images = JSON.parse(articleNode.dataset.images || "[]");
  } catch {
    images = [];
  }

  bodyNode.classList.remove("is-editing");
  delete bodyNode.dataset.editOriginal;
  setMessageBody(bodyNode, newText);
  if (actionsNode) actionsNode.style.display = "";

  // Remove everything after the edited message from DOM.
  const children = Array.from(chatLog.children);
  for (let i = messageIndex + 1; i < children.length; i++) {
    const child = children[i];
    const stateId = child.dataset.thinkingStateId;
    if (stateId && thinkingStates.has(stateId)) {
      thinkingStates.delete(stateId);
    }
    child.remove();
  }
  syncEmptyChatState();

  await persistCurrentChatState({ immediate: true });

  try {
    const response = await fetch(`/api/chats/${encodeURIComponent(currentChatId)}/edit-message`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message_index: messageIndex, new_text: newText }),
    });
    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.detail || "Не удалось изменить сообщение");
    }
    upsertChatSummary(data.chat);
  } catch (error) {
    addMessage("system", `Ошибка изменения сообщения: ${error.message}`);
    setLiveStatus("Ошибка изменения сообщения", false);
    return;
  }

  // Start a new response for the edited message.
  messageInput.value = "";
  autoResizeMessageInput();
  clearPendingImages();
  setGeneratingState(true, 0);
  startLiveStatusTimer("Обработка контекста...");
  await runChatStream(newText, images, { skipUserAppend: true });
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

const CODE_BLOCK_PLACEHOLDER = "§§CODE_BLOCK_";

function extractCodeBlocks(text) {
  const lines = String(text || "").replace(/\r\n/g, "\n").split("\n");
  const blocks = [];
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const openMatch = lines[i].match(/^(\s*)(`{3,}|~{3,})\s*(.*)$/);
    if (!openMatch) {
      out.push(lines[i]);
      i += 1;
      continue;
    }

    const fence = openMatch[2];
    const info = openMatch[3].trim();
    const lang = info.split(/\s+/)[0] || "";
    const codeLines = [];
    i += 1;

    while (i < lines.length) {
      const closeMatch = lines[i].match(/^(\s*)(`{3,}|~{3,})\s*$/);
      if (
        closeMatch &&
        closeMatch[2].startsWith(fence[0]) &&
        closeMatch[2].length >= fence.length
      ) {
        i += 1;
        break;
      }
      codeLines.push(lines[i]);
      i += 1;
    }

    blocks.push({ lang, code: codeLines.join("\n") });
    out.push(`${CODE_BLOCK_PLACEHOLDER}${blocks.length - 1}§§`);
  }

  return { text: out.join("\n"), blocks };
}

function renderCodeBlock(block) {
  const langClass = block.lang ? ` class="language-${escapeHtml(block.lang)}"` : "";
  return `<pre class="code-block"><code${langClass}>${escapeHtml(block.code)}</code></pre>`;
}

function renderTable(block) {
  const lines = block.trim().split("\n").map((line) => line.trim()).filter(Boolean);
  if (lines.length < 2 || !lines[1].includes("---")) {
    return null;
  }

  const parseRow = (line) =>
    line
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());

  const headers = parseRow(lines[0]);
  const rows = lines.slice(2).map(parseRow);

  const headHtml = headers.map((cell) => `<th>${renderInline(cell)}</th>`).join("");
  const bodyHtml = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${renderInline(cell)}</td>`).join("")}</tr>`)
    .join("");

  return `<table><thead><tr>${headHtml}</tr></thead><tbody>${bodyHtml}</tbody></table>`;
}

function renderTablesInText(text) {
  const lines = String(text || "").replace(/\r\n/g, "\n").split("\n");
  const chunks = [];
  let index = 0;

  while (index < lines.length) {
    const current = lines[index].trim();
    const nextNonEmptyIndex = (() => {
      let probe = index + 1;
      while (probe < lines.length && !lines[probe].trim()) {
        probe += 1;
      }
      return probe;
    })();

    const nextLine = nextNonEmptyIndex < lines.length ? lines[nextNonEmptyIndex].trim() : "";
    const looksLikeTableStart =
      current.startsWith("|") &&
      nextLine.startsWith("|") &&
      nextLine.includes("---");

    if (!looksLikeTableStart) {
      chunks.push(lines[index]);
      index += 1;
      continue;
    }

    const tableLines = [current, nextLine];
    index = nextNonEmptyIndex + 1;

    while (index < lines.length) {
      const candidate = lines[index].trim();
      if (!candidate) {
        index += 1;
        continue;
      }
      if (!candidate.startsWith("|")) {
        break;
      }
      tableLines.push(candidate);
      index += 1;
    }

    const tableHtml = renderTable(tableLines.join("\n"));
    chunks.push(tableHtml || tableLines.join("\n"));
  }

  return chunks.join("\n");
}

function createTokenStore() {
  const tokens = [];
  return {
    stash(html) {
      const marker = `@@JARVIS_TOKEN_${tokens.length}@@`;
      tokens.push(html);
      return marker;
    },
    restore(text) {
      return text.replace(/@@JARVIS_TOKEN_(\d+)@@/g, (_, index) => tokens[Number(index)] ?? "");
    }
  };
}

function applyInlineFormatting(text) {
  let html = text;
  html = html.replace(/\*\*\*([^*]+?)\*\*\*/g, "<strong><em>$1</em></strong>");
  html = html.replace(/\*\*([^*]+?)\*\*/g, "<strong>$1</strong>");
  html = html.replace(/__([^_]+?)__/g, "<strong>$1</strong>");
  html = html.replace(/(^|[^\w])\*([^*\n]+?)\*(?=[^\w]|$)/g, "$1<em>$2</em>");
  html = html.replace(/(^|[^\w])_([^_\n]+?)_(?=[^\w]|$)/g, "$1<em>$2</em>");
  return html;
}

function skipMathWhitespace(source, startIndex) {
  let index = startIndex;
  while (index < source.length && /\s/.test(source[index])) {
    index += 1;
  }
  return index;
}

function readBalancedMathToken(source, startIndex) {
  const pairs = {
    "{": "}",
    "(": ")",
    "[": "]",
  };
  const opening = source[startIndex];
  const closing = pairs[opening];
  if (!closing) {
    return null;
  }

  let depth = 0;
  for (let index = startIndex; index < source.length; index += 1) {
    const char = source[index];
    if (char === opening) {
      depth += 1;
    } else if (char === closing) {
      depth -= 1;
      if (depth === 0) {
        return {
          value: source.slice(startIndex, index + 1),
          end: index + 1,
        };
      }
    }
  }

  return null;
}

function readMathToken(source, startIndex) {
  const index = skipMathWhitespace(source, startIndex);
  if (index >= source.length) {
    return null;
  }

  const char = source[index];

  if ("{([".includes(char)) {
    return readBalancedMathToken(source, index);
  }

  if (char === "\\") {
    const commandMatch = source.slice(index).match(/^\\[a-zA-Z]+/);
    if (commandMatch) {
      return {
        value: commandMatch[0],
        end: index + commandMatch[0].length,
      };
    }
  }

  if (char === "^" || char === "_") {
    const nextToken = readMathToken(source, index + 1);
    if (!nextToken) {
      return {
        value: char,
        end: index + 1,
      };
    }
    return {
      value: `${char}${nextToken.value}`,
      end: nextToken.end,
    };
  }

  const tokenMatch = source.slice(index).match(/^[^\s\\{}()[\]^_+=\-*/<>≤≥≠±×·,.;:!?|]+/);
  if (!tokenMatch) {
    return {
      value: char,
      end: index + 1,
    };
  }

  return {
    value: tokenMatch[0],
    end: index + tokenMatch[0].length,
  };
}

function shouldJoinMathTokens(parts, nextValue) {
  if (!parts.length) {
    return false;
  }

  const lastPart = parts[parts.length - 1];
  if (!nextValue) {
    return false;
  }

  if (/^[_^]/.test(nextValue) || /^[{([]/.test(nextValue)) {
    return true;
  }

  if (parts.length === 1 && /^[A-Za-zА-Яа-я]$/.test(lastPart) && /^[0-9]/.test(nextValue)) {
    return true;
  }

  return false;
}

function readMathAtom(source, startIndex) {
  const firstToken = readMathToken(source, startIndex);
  if (!firstToken) {
    return null;
  }

  const parts = [firstToken.value];
  let end = firstToken.end;

  while (true) {
    const nextStart = skipMathWhitespace(source, end);
    const nextToken = readMathToken(source, nextStart);
    if (!nextToken || !shouldJoinMathTokens(parts, nextToken.value)) {
      break;
    }
    parts.push(nextToken.value);
    end = nextToken.end;
  }

  return {
    value: parts.join(" ").trim(),
    end,
  };
}

function normalizeBareFracCommands(source) {
  let normalized = "";
  let index = 0;

  while (index < source.length) {
    if (!source.startsWith("\\frac", index)) {
      normalized += source[index];
      index += 1;
      continue;
    }

    const fracStart = index;
    const afterFrac = skipMathWhitespace(source, index + 5);
    if (afterFrac >= source.length || "{([".includes(source[afterFrac])) {
      normalized += "\\frac";
      index += 5;
      continue;
    }

    const numerator = readMathAtom(source, afterFrac);
    const denominator = numerator ? readMathAtom(source, numerator.end) : null;
    if (!numerator || !denominator) {
      normalized += "\\frac";
      index += 5;
      continue;
    }

    normalized += `\\frac{${numerator.value}}{${denominator.value}}`;
    index = denominator.end;

    if (index <= fracStart) {
      normalized += source[index] || "";
      index += 1;
    }
  }

  return normalized;
}

function normalizeMathSource(source) {
  let normalized = normalizeBareFracCommands(String(source || "").trim());

  const malformedFracPattern = /\\frac\s*[\(\[]\s*(.+?)\s*([XxHh\/])\s*(.+?)\s*[\)\}]/g;
  let previous = "";
  while (normalized !== previous) {
    previous = normalized;
    normalized = normalized.replace(malformedFracPattern, (_, numerator, separator, denominator) => {
      const cleanNumerator = String(numerator || "").trim();
      const cleanDenominator = String(denominator || "").trim();
      if (!cleanNumerator || !cleanDenominator) {
        return `\\frac{${cleanNumerator}}{${cleanDenominator}}`;
      }
      return `\\frac{${cleanNumerator}}{${cleanDenominator}}`;
    });
  }

  normalized = normalized
    .replace(/\\text\s*\{([^{}]*)\}/g, "$1")
    .replace(/\\text\s+([A-Za-zА-Яа-яЁё]+)/g, "$1")
    .replace(/\\text([A-Za-zА-Яа-яЁё]+)/g, "$1")
    .replace(/\\,/g, " ")
    .replace(/\\left/g, "")
    .replace(/\\right/g, "")
    .replace(/([A-Za-zА-Яа-я0-9)\]}])\s*X\s*(?=[A-Za-zА-Яа-я0-9(\\[{])/g, "$1 \\times ")
    .replace(/([A-Za-zА-Яа-я0-9)\]}])\s*H\s*(?=[A-Za-zА-Яа-я0-9(\\[{])/g, "$1 / ")
    .replace(/\s+/g, " ")
    .trim();

  return normalized;
}

function renderMathExpression(source) {
  const greekMap = {
    alpha: "α",
    beta: "β",
    gamma: "γ",
    delta: "δ",
    eta: "η",
    theta: "θ",
    lambda: "λ",
    mu: "μ",
    pi: "π",
    rho: "ρ",
    sigma: "σ",
    tau: "τ",
    phi: "φ",
    psi: "ψ",
    omega: "ω",
  };

  let html = escapeHtml(normalizeMathSource(source));

  const renderFracHtml = (numerator, denominator) => {
    return `<span class="math-frac"><span class="math-frac-top">${renderMathExpression(numerator)}</span><span class="math-frac-bottom">${renderMathExpression(denominator)}</span></span>`;
  };

  let previous = "";
  while (html !== previous) {
    previous = html;
    html = html.replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, (_, numerator, denominator) => {
      return renderFracHtml(numerator, denominator);
    });
  }

  html = html.replace(/\\([a-zA-Z]+)/g, (match, command) => {
    if (greekMap[command]) {
      return greekMap[command];
    }

    const commandMap = {
      approx: "≈",
      cdot: "·",
      circ: "°",
      times: "×",
      pm: "±",
      neq: "≠",
      leq: "≤",
      geq: "≥",
      to: "→",
      infty: "∞",
    };

    return commandMap[command] ?? match;
  });

  html = html.replace(/\^(\{([^{}]+)\}|([A-Za-zА-Яа-я0-9+\-]))/g, (_, _token, grouped, single) => {
    return `<sup>${grouped ?? single ?? ""}</sup>`;
  });

  html = html.replace(/_(\{([^{}]+)\}|([A-Za-zА-Яа-я0-9+\-]))/g, (_, _token, grouped, single) => {
    return `<sub>${grouped ?? single ?? ""}</sub>`;
  });

  html = html
    .replace(/\\?([=+\-*/<>≤≥≠±×·]+)/g, "$1")
    .replace(/[{}]/g, "");

  return html;
}

function renderInlineMathSegments(text, tokenStore) {
  const delimiters = /\\\[([^\n]+?)\\\]|\\\(([^\n]+?)\\\)|(?<![\\$])\$\$([^$\n]+?)\$\$(?!\$)|(?<![\\$])\$(?![\s$])([^$\n]+?)(?<!\s)\$(?![\d$])/g;
  return text.replace(delimiters, (match, latexBlock, latexInline, dollarBlock, dollarInline) => {
    const source = latexBlock ?? latexInline ?? dollarBlock ?? dollarInline;
    if (!source.trim() || /@@JARVIS_TOKEN_\d+@@/.test(source)) return match;
    const className = latexBlock != null || dollarBlock != null ? "math-block" : "math-inline";
    return tokenStore.stash(`<span class="${className}">${renderMathExpression(source)}</span>`);
  });
}

function normalizeLooseLatexText(text) {
  return String(text || "")
    .replace(/\\text\s*\{([^{}]*)\}/g, "$1")
    .replace(/\\text\s+([A-Za-zА-Яа-яЁё]+)/g, "$1")
    .replace(/\\text([A-Za-zА-Яа-яЁё]+)/g, "$1")
    .replace(/\\,/g, " ")
    .replace(/\\\^/g, "^")
    .replace(/\^?\\circ(?=\s|[)}\].,;:!?]|[A-Za-zА-Яа-яЁё]|$)/g, "°")
    .replace(/\\([()])/g, "$1");
}

function renderInline(text) {
  const tokenStore = createTokenStore();
  let html = text.replace(/`([^`]+)`/g, (_, code) => tokenStore.stash(`<code>${escapeHtml(code)}</code>`));
  html = renderInlineMathSegments(html, tokenStore);
  html = normalizeLooseLatexText(html).replace(/---/g, "—");
  html = escapeHtml(html);
  html = applyInlineFormatting(html);

  return tokenStore.restore(html);
}

function renderImageTags(text) {
  if (typeof text !== "string") return text;
  return text.replace(/\(image\)\[([^\]]+)\]/g, (_, rawPath) => {
    const path = rawPath.trim();
    const filename = path.split("/").pop() || path.split("\\").pop() || path;
    const safeFilename = encodeURIComponent(filename);
    return `\n<img src="/images/${safeFilename}" class="chat-image" alt="image" loading="lazy">\n`;
  });
}

function renderRichText(text) {
  text = renderImageTags(text);
  const { text: textWithoutCode, blocks: codeBlocks } = extractCodeBlocks(text);
  const normalized = renderTablesInText(textWithoutCode);

  if (normalized.includes("<table>")) {
    return normalized
      .split("\n")
      .map((line) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return "";
        }
        if (trimmed.startsWith("<table>")) {
          return trimmed;
        }
        const codeMatch = trimmed.match(/^§§CODE_BLOCK_(\d+)§§$/);
        if (codeMatch) {
          return renderCodeBlock(codeBlocks[Number(codeMatch[1])]);
        }
        return `<p>${renderInline(trimmed)}</p>`;
      })
      .filter(Boolean)
      .join("");
  }

  const lines = normalized.split("\n");
  let html = "";
  let inList = false;
  for (let index = 0; index < lines.length; index++) {
    const trimmed = lines[index].trim();

    const codeMatch = trimmed.match(/^§§CODE_BLOCK_(\d+)§§$/);
    if (codeMatch) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      html += renderCodeBlock(codeBlocks[Number(codeMatch[1])]);
      continue;
    }

    const displayMath = trimmed.match(/^\$\$([^$]+)\$\$$|^\\\[(.+)\\\]$/);
    let formula = displayMath?.[1] ?? displayMath?.[2];
    if (trimmed === "$$" || trimmed === "\\[") {
      const closing = trimmed === "$$" ? "$$" : "\\]";
      let end = index + 1;
      while (end < lines.length && lines[end].trim() !== closing && !/^§§CODE_BLOCK_\d+§§$/.test(lines[end].trim())) {
        end++;
      }
      if (lines[end]?.trim() === closing) {
        formula = lines.slice(index + 1, end).join(" ");
        index = end;
      }
    }
    if (formula?.trim()) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      html += `<div class="math-display">${renderMathExpression(formula)}</div>`;
      continue;
    }

    if (!trimmed) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      continue;
    }

    const thematicBreakMatch = trimmed.match(/^(?:#{3,}|-{3,}|\*{3,}|_{3,})$/);
    if (thematicBreakMatch) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      html += "<hr>";
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,3})(?:\s+|$)(.*)$/);
    if (headingMatch) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }

      const level = Math.min(headingMatch[1].length, 3);
      const headingText = headingMatch[2].trim();
      if (!headingText) {
        html += "<hr>";
        continue;
      }
      html += `<h${level}>${renderInline(headingText)}</h${level}>`;
      continue;
    }

    if (/^[-•·]$/.test(trimmed)) {
      if (inList) {
        html += "</ul>";
        inList = false;
      }
      continue;
    }

    const bulletMatch = trimmed.match(/^[-•·]\s+(.*)$/);
    if (bulletMatch) {
      if (!inList) {
        html += "<ul>";
        inList = true;
      }
      html += `<li>${renderInline(bulletMatch[1])}</li>`;
      continue;
    }

    if (inList) {
      html += "</ul>";
      inList = false;
    }

    html += `<p>${renderInline(trimmed)}</p>`;
  }

  if (inList) {
    html += "</ul>";
  }

  return html || "<p></p>";
}

const streamRevealTime = 285;
const streamBlocks = new WeakMap();

function revealStreamWords(block, previousBirths, now) {
  const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      return /\S/.test(node.nodeValue) && !node.parentElement.closest("code, pre, table, .math-inline, .math-block, .math-display")
        ? NodeFilter.FILTER_ACCEPT
        : NodeFilter.FILTER_REJECT;
    }
  });
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);
  const births = [];
  let newWords = 0;

  for (const node of textNodes) {
    const fragment = document.createDocumentFragment();
    for (const piece of node.nodeValue.match(/\s+|\S+/g) || []) {
      if (!piece.trim()) {
        fragment.append(piece);
        continue;
      }

      const birth = previousBirths[births.length] ?? now + Math.min(newWords++ * 16, 64);
      births.push(birth);
      if (now - birth >= streamRevealTime) {
        fragment.append(piece);
        continue;
      }
      const span = document.createElement("span");
      span.className = "stream-token";
      span.style.animationDelay = (birth - now) + "ms";
      span.textContent = piece;
      span.addEventListener("animationend", () => span.replaceWith(document.createTextNode(piece)), { once: true });
      fragment.append(span);
    }
    node.replaceWith(fragment);
  }
  return births;
}

function patchStreamingRichText(node, text) {
  const rendered = document.createElement("div");
  rendered.innerHTML = renderRichText(text);
  const current = Array.from(node.children);
  const incoming = Array.from(rendered.children);
  const now = performance.now();

  let prefix = 0;
  while (prefix < current.length && prefix < incoming.length) {
    const markup = streamBlocks.get(current[prefix])?.markup ?? current[prefix].outerHTML;
    if (markup !== incoming[prefix].outerHTML) break;
    prefix += 1;
  }

  const births = streamBlocks.get(current[prefix])?.births || [];
  for (const block of current.slice(prefix)) block.remove();
  for (let index = prefix; index < incoming.length; index += 1) {
    const block = incoming[index];
    const markup = block.outerHTML;
    const wordBirths = revealStreamWords(block, index === prefix ? births : [], now);
    streamBlocks.set(block, { markup, births: wordBirths });
    node.append(block);
  }
}

function highlightCodeBlocks(root) {
  if (!window.hljs || !root) {
    return;
  }
  root.querySelectorAll("pre.code-block code").forEach((block) => {
    if (block.dataset.highlighted) return;
    try {
      hljs.highlightElement(block);
    } catch {
      // Подсветка не критична — оставляем как есть.
    }
  });
}

function setMessageBody(node, text, options = {}) {
  node.dataset.rawText = String(text ?? "");
  if (options.stream) {
    patchStreamingRichText(node, text);
  } else {
    node.innerHTML = renderRichText(text);
    appendMessageImages(node, options.images || []);
    highlightCodeBlocks(node);
  }
  node.dataset.renderedVisibleText = node.textContent || "";
}

function renderMessageSpeed(articleNode, timings) {
  const existing = articleNode?.querySelector(".message-speed");
  if (existing) {
    existing.remove();
  }
  if (!timings || !timings.predicted_per_second) {
    return;
  }
  const tps = parseFloat(timings.predicted_per_second);
  if (!Number.isFinite(tps) || tps <= 0) {
    return;
  }
  const el = document.createElement("div");
  el.className = "message-speed";
  el.textContent = `${tps.toFixed(1)} ток./с`;

  const promptN = Number(timings.prompt_n) || 0;
  const promptMs = Number(timings.prompt_ms) || 0;
  const promptSpeed = Number(timings.prompt_per_second) || 0;
  const predictedN = Number(timings.predicted_n) || 0;
  const predictedMs = Number(timings.predicted_ms) || 0;
  const lines = [
    `decode: ${predictedN} tok / ${(predictedMs / 1000).toFixed(2)} s = ${tps.toFixed(1)} tok/s`,
  ];
  if (promptN > 0 && promptMs > 0) {
    lines.push(
      `prefill: ${promptN} tok / ${(promptMs / 1000).toFixed(2)} s = ${promptSpeed.toFixed(1)} tok/s`
    );
  }
  if (timings.cache_n) {
    lines.push(`cache: ${timings.cache_n} tok`);
  }
  el.title = lines.join("\n");

  articleNode.appendChild(el);
}

function setServerState(isOnline) {
  serverIsOnline = isOnline;
  heroBadge.textContent = isOnline ? "Модель готова" : "Модель выключена";
  heroBadge.classList.toggle("online", isOnline);
}

function updateModelDescription(selectEl, descEl) {
  const selected = modelsCache.find((model) => model.key === selectEl.value);
  descEl.textContent = selected ? selected.description : "";
  if (!canUsePastedImages() && pendingImages.length) {
    clearPendingImages();
  }
}

function updateAsrDescription(selectEl, descEl) {
  if (!selectEl || !descEl) {
    return;
  }
  const selected = asrBackendsCache.find((backend) => backend.key === selectEl.value);
  if (!selected) {
    descEl.textContent = "";
    return;
  }
  const suffix = selected.available ? "" : ` Недоступно: ${selected.reason || "нет данных"}`;
  descEl.textContent = `${selected.description || ""}${suffix}`.trim();
}

function formatToolPayload(payload) {
  if (payload == null) {
    return "";
  }
  if (typeof payload === "string") {
    return payload;
  }
  try {
    return JSON.stringify(payload, null, 2);
  } catch {
    return String(payload);
  }
}

function createTimelineId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const TOOL_ACTIVITY_META = {
  run_cmd: ["terminal", "Выполняю команду"], run_command: ["terminal", "Выполняю команду"],
  run_python: ["code", "Запускаю Python-код"], search_web: ["search", "Ищу в интернете"],
  web_search: ["search", "Ищу в интернете"], read_url: ["globe", "Читаю веб-страницу"],
  fetch_url: ["globe", "Читаю веб-страницу"], find_person: ["compass", "Ищу публичные профили"],
  generate_image: ["image", "Создаю изображение"], read_file: ["file", "Читаю файл"],
  read_code: ["file", "Читаю код"], search_text_in_file: ["search", "Ищу в коде"],
  grep_code: ["search", "Ищу в коде"], list_directory: ["folder", "Просматриваю файлы"],
  write_file: ["edit", "Записываю файл"], edit_code: ["tools", "Редактирую код"],
  take_screenshot: ["camera", "Делаю снимок экрана"], click: ["pointer", "Нажимаю на элемент"],
  type_text: ["keyboard", "Ввожу текст"], ask_user: ["chat", "Готовлю вопрос"],
  run_background_task: ["settings", "Запускаю фоновую задачу"]
};

const TOOL_SUBJECT_KEYS = {
  read_code: ["path", "file_path"], list_file: ["path"], search_text_in_file: ["path"], check_syntax: ["path"],
  edit_code: ["path"], write_file: ["path"], grep_code: ["pattern", "path"], glob_files: ["pattern"],
  run_cmd: ["command"], execute_command: ["command"], run_shell: ["command"], shell_exec: ["command"],
  read_url: ["url"], web_fetch: ["url"], fetch_url: ["url"], search_web: ["query"], web_search: ["query"], find_person: ["username", "query"], generate_image: ["prompt"], ask_user: ["question"], type_text: ["text"]
};

function parseMaybeJsonArgs(raw) {
  if (raw == null || typeof raw === "object") return raw && typeof raw === "object" ? raw : {};
  const str = String(raw).trim();
  if (!str.startsWith("{")) return null;
  try { return JSON.parse(str); } catch { return null; }
}

function clipSubject(value, maxLen) {
  let text = String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  if (text.length > maxLen) text = `${text.slice(0, Math.max(12, maxLen - 3)).trimEnd()}…`;
  return text;
}

function getToolSubject(toolName, argsOrJson) {
  const name = String(toolName || "").toLowerCase();
  const parsed = parseMaybeJsonArgs(argsOrJson);
  const rawStr = typeof argsOrJson === "string" ? argsOrJson : "";
  const keys = TOOL_SUBJECT_KEYS[name] || ["path", "file_path", "command", "query", "url", "entity", "text"];

  const readValue = (key) => {
    if (!parsed) return null;
    const direct = parsed[key];
    if (typeof direct === "string" && direct.trim()) return direct.trim();
    for (const [k, v] of Object.entries(parsed)) {
      if (v && typeof v === "object") {
        const nested = parseMaybeJsonArgs(v);
        if (!nested) continue;
        const matchKey = Object.keys(nested).find((nk) => nk.toLowerCase() === key && typeof nested[nk] === "string" && String(nested[nk]).trim());
        if (matchKey) return String(nested[matchKey]).trim();
      }
    }
    return null;
  };

  for (const key of keys) {
    let value = readValue(key);
    if (!value && rawStr) {
      const match = new RegExp(`"${key}"\\s*:\\s*"([^"]+)`).exec(rawStr);
      if (match) { try { value = JSON.parse(`"${match[1]}"`); } catch { value = match[1]; } }
    }
    if (!value || !String(value).trim()) continue;

    const isUrlKey = /url/.test(key);
    const isPathKey = /^(path|file_path)$/.test(key) && parsed?.command === undefined;
    let display = null;
    if (isUrlKey) {
      try { const u = new URL(value.trim()); display = `${u.hostname.replace(/^www\./, "")}${(u.pathname || "").replace(/\/$/, "").slice(0, 40)}`; } catch { display = value.slice(0, 56); }
    } else if (isPathKey && /[\\/]/.test(value.trim())) {
      const clean = String(value).trim().replace(/[\\/]+$/g, "");
      display = clean.split(/[\\/]/).filter(Boolean).pop(); // show file/dir name only — compact and recognizable
    } else if (/^(command|prompt|text|question)$/.test(key)) {
      display = clipSubject(String(value).split("\n")[0], 56);
    } else {
      display = clipSubject(value, parsed ? 48 : 24); // streaming partials: keep short to avoid flicker spam
    }

    if (!display) continue;
    return display; // Priority order reflects the tool's main argument — first match wins.
  }

  return null;
}


const ACTIVITY_ICON_PATHS = {
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3m6 0h4"/>',
  code: '<path d="m8 8-4 4 4 4m8-8 4 4-4 4m-3-10-2 12"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a15 15 0 0 1 0 18M12 3a15 15 0 0 0 0 18"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2.2 4.8-4.8 2.2 2.2-4.8z"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9" r="1.5"/><path d="m21 15-5-5L5 20"/>',
  file: '<path d="M13 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10z"/><path d="M13 3v7h7"/>',
  folder: '<path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  edit: '<path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z"/>',
  tools: '<path d="M14.5 6.5a5 5 0 0 0-6 6L3 18l3 3 5.5-5.5a5 5 0 0 0 6-6L14 13l-3-3z"/>',
  camera: '<path d="M4 7h4l1.5-2h5L16 7h4v12H4z"/><circle cx="12" cy="13" r="3.5"/>',
  pointer: '<path d="m5 3 14 10-7 1-3 6z"/>',
  keyboard: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M10 10h.01M13 10h.01M16 10h.01M7 13h.01M10 13h.01M13 13h.01M16 13h.01M8 16h8"/>',
  chat: '<path d="M20 11.5a7.5 7.5 0 0 1-8 7.5 8 8 0 0 1-3.5-.8L4 20l1.5-4A7 7 0 0 1 4 11.5 7.5 7.5 0 0 1 12 4a7.5 7.5 0 0 1 8 7.5Z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.6-.9l-1.7.7-1.4-2.4 1.4-1.1a7 7 0 0 1 0-1.9l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.6.9l1.7-.7 1.4 2.4-1.4 1.1a7 7 0 0 1-.1 1.8Z"/>',
  user: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
  brain: '<path d="M12 5a3 3 0 0 0-5.8 1.1A3.5 3.5 0 0 0 5 12a3.5 3.5 0 0 0 1.2 5.9A3 3 0 0 0 12 19zm0 0a3 3 0 0 1 5.8 1.1A3.5 3.5 0 0 1 19 12a3.5 3.5 0 0 1-1.2 5.9A3 3 0 0 1 12 19M8 9h4m-5 5h5m0-7v12"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  tool: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4l3 2"/>'
};

function activityIconSvg(iconName) {
  const paths = ACTIVITY_ICON_PATHS[iconName] || ACTIVITY_ICON_PATHS.tool;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}

function getToolActivityMeta(toolName, argsOrJson = undefined) {
  const name = String(toolName || "").trim();
  const normalized = name.toLowerCase();
  let icon = "tool";
  let label = null;
  if (TOOL_ACTIVITY_META[normalized]) {
    [icon, label] = TOOL_ACTIVITY_META[normalized];
  } else if (/telegram|social|profile/.test(normalized)) {
    icon = "search"; label = "Ищу публичную информацию";
  } else if (/search|browser|web/.test(normalized)) {
    icon = "globe"; label = "Ищу в интернете";
  } else if (/file|directory|folder/.test(normalized)) {
    icon = "folder"; label = "Работаю с файлами";
  } else if (/terminal|command|shell/.test(normalized)) {
    icon = "terminal"; label = "Выполняю команду";
  }

  let friendly;
  if (label) {
    friendly = label;
  } else {
    const spelled = name.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
    icon = "tool";
    friendly = spelled ? `Выполняю: ${spelled}` : "Выполняю инструмент";
  }

  let subject = null;
  try { subject = getToolSubject(normalized, argsOrJson); } catch { /* malformed streaming args — fall back to plain label */ }
  if (subject) friendly = `${friendly}: ${clipSubject(subject, 60)}`;
  const text = clipSubject(friendly || "Инструмент", 95);
  return { icon, label: text, name: text };
}

function updateThinkingToggle(state) {
  const { toggleNode: toggle, detailsNode: details } = state;
  const active = state.mode !== "done";
  const hasDetails = state.timeline.length > 0;
  toggle.classList.toggle("still-thinking", active);
  toggle.classList.toggle("has-details", hasDetails);
  toggle.setAttribute("aria-expanded", String(state.expanded && hasDetails));
  toggle.setAttribute("aria-disabled", String(!hasDetails));
  details.inert = !state.expanded;
  details.classList.toggle("is-open", state.expanded && hasDetails);

  const label = active
    ? stopRequestInFlight ? "Останавливаю генерацию" : state.activityLabel
    : hasDetails ? "Ход работы" : "Генерация завершена";
  const activity = toggle.querySelector(".thinking-activity-text");
  const statusKey = active ? label : "done";
  const statusChanged = state.statusKey !== statusKey;
  state.statusKey = statusKey;
  const progress = active && !stopRequestInFlight && state.mode === "prefill" ? state.promptProgress : null;
  const compactPrefill = progress?.processed != null && matchMedia("(max-width: 420px)").matches;
  const percentText = progress?.percent != null ? ` · ${progress.percent}%` : "";
  const displayLabel = (compactPrefill ? "Контекст" : label) + percentText;
  const caption = activity.parentElement;
  if (statusChanged && !caption.classList.contains("is-changing") &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    caption.querySelector(".thinking-activity-previous").textContent = activity.textContent;
    caption.classList.add("is-changing");
  }
  if (activity.textContent !== displayLabel) activity.textContent = displayLabel;

  const icon = !active ? "check" : state.activeToolName ? getToolActivityMeta(state.activeToolName).icon : "brain";
  if (toggle.dataset.icon !== icon) {
    toggle.dataset.icon = icon;
    toggle.querySelector(".thinking-activity-icon").innerHTML = activityIconSvg(icon);
  }

  const count = toggle.querySelector(".timeline-count");
  const processed = progress?.processed;
  const promptCount = processed != null
    ? tokenCountFormat.format(processed) + (progress.total ? "/" + tokenCountFormat.format(progress.total) : "") + " ток."
    : "";
  const generatedCount = state.stepTokens
    ? (state.stepTokensExact ? "" : "≈") + tokenCountFormat.format(state.stepTokens) + " ток."
    : "";
  const countText = promptCount || (state.mode !== "prefill" || !active ? generatedCount : "");
  count.hidden = !countText || (state.expanded && !promptCount);
  if (count.textContent !== countText) count.textContent = countText;
  count.title = promptCount
    ? progress.cached > 0
      ? `Токены контекста · из кеша: ${tokenCountFormat.format(progress.cached)}`
      : "Обработанные токены контекста"
    : state.stepTokensExact
      ? "Токены, сгенерированные моделью за последний шаг"
      : "Оценка токенов по тексту текущего шага";
}

function ensureThoughtTimelineEntry(state) {
  const existing = state.timeline.find((entry) => entry.id === state.activeThoughtId);
  if (existing) {
    return existing;
  }

  const entry = {
    id: createTimelineId("thought"),
    type: "thought",
    content: state.buffer || "",
    completed: false
  };
  state.activeThoughtId = entry.id;
  state.timeline.push(entry);
  return entry;
}

function syncThoughtTimeline(state, content) {
  state.buffer = content || "";
  if (!state.buffer.trim()) return;

  state.mode = "thinking";
  state.activeToolName = "";
  state.activeToolArgs = null;
  state.lastEventKind = "thinking";
  const entry = ensureThoughtTimelineEntry(state);
  entry.content = state.buffer;
  const now = performance.now();
  if (now - (entry.summaryUpdatedAt ?? -Infinity) >= thoughtSummaryInterval) {
    updateThoughtSummary(entry);
    entry.summaryUpdatedAt = now;
  }
  state.activityLabel = entry.summary || "Обдумываю следующий шаг";
  updateThinkingToggle(state);

  if (!state.expanded) return;
  const row = state.contentNode.querySelector('.timeline-row[data-entry-id="' + CSS.escape(entry.id) + '"]');
  if (!row) {
    renderThinkingTimeline(state);
    return;
  }
  const preview = row.querySelector(".timeline-row-preview");
  if (preview.textContent !== state.activityLabel) preview.textContent = state.activityLabel;
  if (state.expandedRows.has(entry.id)) {
    patchStreamingRichText(row.querySelector(".timeline-thought-body"), entry.content);
  }
}

function completeThoughtTimelineEntry(state) {
  if (!state.activeThoughtId) return;
  const entry = state.timeline.find((item) => item.id === state.activeThoughtId);
  state.activeThoughtId = null;
  if (!entry || entry.completed) return;

  entry.completed = true;
  updateThoughtSummary(entry, true);
  state.thoughtCount += 1;
  if (state.expanded) renderThinkingTimeline(state);
}

function addToolTimelineEntry(state, toolName, args, toolCallId) {
  completeThoughtTimelineEntry(state);
  state.mode = "tool";
  state.activeToolName = toolName || "";
  state.lastEventKind = "tool_call";

  state.activeToolArgs = args || {};
  state.activityLabel = `${getToolActivityMeta(toolName, args).label}…`;

  const entry = {
    id: toolCallId || createTimelineId(`tool-${toolName || "call"}`),
    type: "tool",
    name: toolName || "tool",
    argsFormatted: formatToolPayload(args || {}),
    resultFormatted: "",
    images: [],
    success: null,
    status: "working"
  };
  state.timeline.push(entry);
  state.toolCount += 1;
  updateThinkingToggle(state);
  if (state.expanded) {
    renderThinkingTimeline(state);
  }
}

function updateToolTimelineEntry(state, toolCallId, result, success, images = []) {
  const entry = state.timeline.find((item) => item.type === "tool" && item.id === toolCallId);
  if (!entry) {
    return;
  }

  entry.success = Boolean(success);
  entry.status = success ? "success" : "error";
  entry.resultFormatted = formatToolPayload(result);
  entry.images = getValidImageSources(images);
  state.mode = "thinking";
  state.activeToolName = "";
  state.activeToolArgs = null;
  state.lastEventKind = "tool_result";
  state.activityLabel = entry.success ? "Проверяю результат инструмента" : "Разбираю ошибку инструмента";
  updateThinkingToggle(state);
  if (state.expanded) {
    renderThinkingTimeline(state);
  }
}

function formatStreamingToolArgs(argumentsJson) {
  if (!argumentsJson) {
    return "";
  }
  try {
    const parsed = JSON.parse(argumentsJson);
    return JSON.stringify(parsed, null, 2);
  } catch {
    return String(argumentsJson);
  }
}

function upsertStreamingToolTimelineEntry(state, toolCallId, toolName, argumentsJson, stage) {
  completeThoughtTimelineEntry(state);
  state.mode = "tool_writing";
  state.activeToolName = toolName || "";
  state.lastEventKind = "tool_call";
  state.activityLabel = `${getToolActivityMeta(toolName, argumentsJson).label}…`;

  if (argumentsJson) {
    state.activeToolArgs = argumentsJson; // Partial JSON is handled by regex in getToolSubject.
  }

  const existing = state.timeline.find((item) => item.type === "tool_streaming" && item.id === toolCallId);
  if (existing) {

    existing.name = toolName || existing.name || "tool";
    existing.argsFormatted = formatStreamingToolArgs(argumentsJson);
    existing.stage = stage;
  } else {
    state.timeline.push({
      id: toolCallId,
      type: "tool_streaming",
      name: toolName || "tool",
      argsFormatted: formatStreamingToolArgs(argumentsJson),
      resultFormatted: "",
      images: [],
      success: null,
      status: "streaming",
      stage: stage,
    });
    state.toolCount += 1;
  }
  updateThinkingToggle(state);
  if (state.expanded) {
    const row = state.contentNode?.querySelector(
      `.timeline-row[data-entry-id="${CSS.escape(toolCallId)}"]`
    );
    if (existing && row) {
      const nameNode = row.querySelector(".timeline-row-name");
      const argsNode = row.querySelector(".tool-args");
      const streamMeta = getToolActivityMeta(existing.name, existing.argsFormatted);
      if (nameNode) nameNode.textContent = streamMeta.name;
      const techNameNode = row.querySelector(".timeline-row-tech-name");
      if (techNameNode) techNameNode.textContent = existing.name;
      const iconNode = row.querySelector(".timeline-row-tool-icon");
      if (iconNode) iconNode.innerHTML = activityIconSvg(streamMeta.icon);
      if (argsNode) argsNode.textContent = existing.argsFormatted;
    } else {
      renderThinkingTimeline(state);
    }
  }
}

function finalizeStreamingToolTimelineEntry(state, toolCallId) {
  const entry = state.timeline.find((item) => item.type === "tool_streaming" && item.id === toolCallId);
  if (!entry) {
    return;
  }
  entry.stage = "finish";
  entry.status = "queued";
  state.activityLabel = getToolActivityMeta(entry.name, entry.argsFormatted).name;
  updateThinkingToggle(state);
  if (state.expanded) {
    renderThinkingTimeline(state);
  }
}

function cancelStreamingToolTimelineEntry(state, toolCallId, reason = "Поток вызова инструмента прерван") {
  const entry = state.timeline.find((item) => item.id === toolCallId);
  if (!entry) {
    return;
  }

  entry.type = "tool";
  entry.status = "error";


  entry.resultFormatted = reason || "Поток вызова инструмента прерван";
  state.mode = "thinking";
  state.activeToolName = "";
  state.activeToolArgs = null;
  state.activityLabel = "Модель продолжает после ошибки инструмента…";
  updateThinkingToggle(state);
  if (state.expanded) {
    renderThinkingTimeline(state);
  }
}

function promoteStreamingToolToWorking(state, toolCallId, toolName, args) {
  const index = state.timeline.findIndex((item) => item.type === "tool_streaming" && item.id === toolCallId);
  if (index >= 0) {
    const wasExpanded = Boolean(state.timeline[index].expanded);
    state.timeline[index] = {
      id: toolCallId,
      type: "tool",
      name: toolName || state.timeline[index].name || "tool",
      argsFormatted: formatToolPayload(args || {}),
      resultFormatted: "",
      images: [],
      success: null,
      status: "working",
      expanded: wasExpanded,
    };
  } else {
    addToolTimelineEntry(state, toolName, args, toolCallId);
    return;
  }
  state.mode = "tool";
  state.activeToolName = toolName || "";
  state.lastEventKind = "tool_call";
  state.activeToolArgs = args || {};
  state.activityLabel = `${getToolActivityMeta(toolName, args).label}…`;
  updateThinkingToggle(state);
  if (state.expanded) {
    renderThinkingTimeline(state);
  }
}

function getTimelineRowStatus(entry) {
  if (entry.type === "tool_streaming") {
    const isFinished = entry.stage === "finish" || entry.status === "queued";
    return {
      class: isFinished ? "queued" : "streaming",
      text: isFinished ? "готов" : "пишет",
      dotClass: isFinished ? "queued" : "streaming",
    };
  }
  if (entry.type === "tool") {
    const map = {
      working: { class: "working", text: "выполняется", dotClass: "working" },
      success: { class: "success", text: "готово", dotClass: "success" },
      error:   { class: "error",   text: "ошибка",    dotClass: "error" },
    };
    return map[entry.status] || { class: entry.status, text: entry.status, dotClass: entry.status };
  }
  // thought
  return {
    class: "thought",
    text: entry.completed ? "завершена" : "пишет",
    dotClass: entry.completed ? "completed" : "streaming",
  };
}

const thoughtActions = [
  ["check", /^(?:провер(?:ить|ю|яю|яем)|(?:double-)?check|verify|validate|confirm)\s+/i, "Проверяю"],
  ["find", /^(?:найти|найду|поищу|ищу|find|search for|look for|locate)\s+/i, "Ищу"],
  ["read", /^(?:прочитать|прочитаю|посмотреть|посмотрю|изучить|изучаю|разобрать|read|inspect|review|examine|look at)\s+/i, "Изучаю"],
  ["add", /^(?:внести|добавить|добавлю|добавляю|add|implement|introduce)\s+/i, "Добавляю"],
  ["fix", /^(?:исправить|исправлю|исправляю|обновить|обновлю|изменить|изменю|fix|update|change|adjust|replace)\s+/i, "Правлю"],
  ["compare", /^(?:сравнить|сравню|сравниваю|compare|evaluate)\s+/i, "Сравниваю"],
  ["run", /^(?:запустить|запущу|запускаю|run|test|execute|reproduce)\s+/i, "Запускаю"],
  ["prepare", /^(?:подготовить|подготовлю|подготавливаю|собрать|составить|prepare|build|collect|draft)\s+/i, "Готовлю"],
];
const thoughtTopicShift = /^(?:(?:сначала|теперь|далее|следом|затем|перехожу к|next|now|then|first|moving on to)[,:\s]+)+/i;
const thoughtIntent = /^(?:(?:мне нужно|нужно|стоит|надо|я собираюсь|давайте|let me|i need to|i should|i will|i'll|we should|we need to)\s+)+/i;
const thoughtFiller = /^(?:(?:котор\p{L}*)|это|этот|эту|эти|того|такой|данные|просто|нужно|ещё|еще|раз|заново|the|this|that|with|for|and|how|whether|from|into|again)$/iu;

function thoughtTopic(subject) {
  return (subject.toLowerCase().match(/[\p{L}\p{N}]+(?:[_.-][\p{L}\p{N}]+)*/gu) || [])
    .filter((word) => word.length > 2 && !thoughtFiller.test(word))
    .map((word) => /[а-яё]/i.test(word) && word.length > 5 ? word.slice(0, -2) : word);
}

function relatedThoughtTopics(left, right) {
  return left.some((word) => right.includes(word));
}

function updateThoughtSummary(entry, completed = false) {
  const content = String(entry.content || "");
  // Retain a bounded tail of unprocessed text and wait for sentence boundaries.
  const cursor = entry.summaryCursor || 0;
  const start = Math.max(cursor, content.length - 2400);
  const clipped = start > cursor;
  const sentences = /[^\n]+?(?:[.!?]+(?=\s|$)|(?=\r?\n)|$)/g;
  const tail = content.slice(start);
  for (const match of tail.matchAll(sentences)) {
    const end = match.index + match[0].length;
    if (end === tail.length && !completed) break;
    entry.summaryCursor = start + end;
    const fenced = (match[0].match(/\x60{3}/g) || []).length;
    const inCode = entry.summaryInCode;
    if (fenced % 2) entry.summaryInCode = !inCode;
    if (inCode || fenced || (clipped && match.index === 0)) continue;

    const sentence = match[0].trim()
      .replace(/^(?:[#>*-]+|\d+[.)])\s*/, "")
      .replace(/^(?:черновик|анализ|план|reasoning|analysis)\s*:\s*/i, "");
    const pivot = thoughtTopicShift.test(sentence);
    const intent = sentence.replace(thoughtTopicShift, "").replace(thoughtIntent, "");
    const action = thoughtActions.find(([, pattern]) => pattern.test(intent));
    if (!action) continue;
    const [kind, pattern, label] = action;
    const subject = intent.replace(pattern, "").replace(/[.!?]+$/, "").trim();
    if (subject.length < 5 || !/\p{L}{3}/u.test(subject)) continue;
    const topic = thoughtTopic(subject);
    if (!topic.length) continue;
    if (entry.summaryKind === kind) {
      if (relatedThoughtTopics(entry.summaryTopic, topic)) {
        entry.summaryCandidate = null;
        continue;
      }
      if (!pivot && !(entry.summaryCandidate && relatedThoughtTopics(entry.summaryCandidate, topic))) {
        entry.summaryCandidate = topic;
        continue;
      }
    }
    entry.summary = clipSubject(`${label} ${subject.replace(/[\x60*]/g, "")}`, 105);
    entry.summaryKind = kind;
    entry.summaryTopic = topic;
    entry.summaryCandidate = null;
  }
  return entry.summary || "";
}

function renderThinkingTimeline(state) {
  const focusedRowId = state.contentNode.contains(document.activeElement)
    ? document.activeElement.closest(".timeline-row")?.dataset.entryId
    : null;
  const timelineHtml = state.timeline
    .map((entry) => {
      const status = getTimelineRowStatus(entry);
      const entryId = escapeHtml(entry.id || "");
      const expanded = state.expandedRows.has(entry.id);
      const expandState = expanded ? "expanded" : "collapsed";

      if (entry.type === "tool_streaming") {
        const streamMeta = getToolActivityMeta(entry.name, entry.argsFormatted);
        return `
          <div class="timeline-row tool-row ${status.class} ${expandState}" data-entry-id="${entryId}" data-entry-type="tool_streaming">
            <button type="button" class="timeline-row-header" aria-expanded="${expanded}">
              <span class="timeline-row-chevron" aria-hidden="true">▸</span>
              <span class="timeline-row-dot ${status.dotClass}"></span>
              <span class="timeline-row-tool-icon" aria-hidden="true">${activityIconSvg(streamMeta.icon)}</span>
              <span class="timeline-row-name">${escapeHtml(streamMeta.name)}</span>
              <span class="timeline-row-tech-name">${escapeHtml(entry.name)}</span>
              <span class="timeline-row-status ${status.class}">${escapeHtml(status.text)}</span>
            </button>
            <div class="timeline-row-body">
              <pre class="tool-block tool-args">${escapeHtml(entry.argsFormatted)}</pre>
            </div>
          </div>
        `;
      }

      if (entry.type === "tool") {
        const resultImagesHtml = buildImageGalleryHtml(entry.images || [], "timeline-tool-images");
        return `
          <div class="timeline-row tool-row ${entry.status} ${expandState}" data-entry-id="${entryId}" data-entry-type="tool">
            <button type="button" class="timeline-row-header" aria-expanded="${expanded}">
              <span class="timeline-row-chevron" aria-hidden="true">▸</span>
              <span class="timeline-row-dot ${status.dotClass}"></span>
              <span class="timeline-row-tool-icon" aria-hidden="true">${activityIconSvg(getToolActivityMeta(entry.name, entry.argsFormatted).icon)}</span>
              <span class="timeline-row-name">${escapeHtml(getToolActivityMeta(entry.name, entry.argsFormatted).name)}</span>
              <span class="timeline-row-tech-name">${escapeHtml(entry.name)}</span>
              <span class="timeline-row-status ${status.class}">${escapeHtml(status.text)}</span>
            </button>
            <div class="timeline-row-body">
              <pre class="tool-block tool-args">${escapeHtml(entry.argsFormatted)}</pre>
              ${entry.resultFormatted ? `
                <pre class="tool-block tool-result ${entry.status}">${escapeHtml(entry.resultFormatted)}</pre>
                ${resultImagesHtml}
              ` : ""}
            </div>
          </div>
        `;
      }

      const thoughtHtml = renderRichText(entry.content || "");
      const thoughtPreview = entry.summary || updateThoughtSummary(entry, entry.completed) || "Обдумываю следующий шаг";
      return `
        <div class="timeline-row thought-row ${entry.completed ? "completed" : "streaming"} ${expandState}" data-entry-id="${entryId}" data-entry-type="thought">
          <button type="button" class="timeline-row-header" aria-expanded="${expanded}">
            <span class="timeline-row-chevron" aria-hidden="true">▸</span>
            <span class="timeline-row-dot ${status.dotClass}"></span>
            <span class="timeline-row-preview">${escapeHtml(thoughtPreview)}</span>
          </button>
          <div class="timeline-row-body" data-entry-id="${entryId}">
            <div class="timeline-thought-body">${thoughtHtml || "<p>(пусто)</p>"}</div>
          </div>
        </div>
      `;
    })
    .join("");

  state.contentNode.innerHTML = `<div class="thinking-timeline activity-timeline">${timelineHtml}</div>`;

  for (const row of state.contentNode.querySelectorAll(".timeline-row")) {
    const header = row.querySelector(".timeline-row-header");
    const id = row.dataset.entryId;
    if (id === focusedRowId) header.focus({ preventScroll: true });
    header.addEventListener("click", () => {
      const expanded = row.classList.toggle("expanded");
      row.classList.toggle("collapsed", !expanded);
      header.setAttribute("aria-expanded", String(expanded));
      if (!expanded) {
        state.expandedRows.delete(id);
        return;
      }
      state.expandedRows.add(id);
      const entry = state.timeline.find((item) => item.id === id);
      if (entry?.type === "thought" && !entry.completed) {
        const thoughtBody = row.querySelector(".timeline-thought-body");
        thoughtBody.innerHTML = renderRichText(entry.content);
      }
    });
  }
}

function finalizeThinkingState(state, interrupted = false) {
  if (state.mode === "done") return;
  completeThoughtTimelineEntry(state);
  state.mode = "done";
  state.activeToolName = "";
  state.activityLabel = "";
  for (const entry of state.timeline) {
    if (entry.type === "tool_streaming" || entry.status === "working") {
      entry.type = "tool";
      entry.status = "error";
      entry.resultFormatted ||= interrupted ? "Действие прервано" : "Результат не получен";
    }
  }
  updateThinkingToggle(state);
  if (state.expanded) renderThinkingTimeline(state);
}

function shouldSuppressSystemErrorMessage(message) {
  const normalized = String(message || "").trim().toLowerCase();
  return (
    normalized.includes("http ошибка: 400") ||
    normalized.includes("htтр ошибка: 400")
  );
}

function showSetupError(message) {
  if (!presetSetupError) {
    return;
  }
  if (!message) {
    presetSetupError.textContent = "";
    presetSetupError.classList.add("hidden");
    return;
  }
  presetSetupError.textContent = message;
  presetSetupError.classList.remove("hidden");
}

function setLoadingMode(mode) {
  const isSetup = mode === "setup";
  presetSetupPanel?.classList.toggle("hidden", !isSetup);
  presetLaunchPanel?.classList.toggle("hidden", isSetup);
  presetSetupBackBtn?.classList.toggle("hidden", !configCache || configCache.needs_setup);
}

function fillPresetSetupDefaults(status) {
  if (!status) {
    return;
  }
  isMacOs = Boolean(status.is_macos);
  if (presetBackendWrap) {
    presetBackendWrap.classList.toggle("hidden", !isMacOs);
  }
  if (isMacOs) {
    if (presetBackendSelect) {
      presetBackendSelect.value = "mtplx";
    }
    updatePresetFormVisibility();
    if (presetSetupLead) {
      presetSetupLead.innerHTML = `Укажите параметры MTPLX-пресета. Native multi-token speculative decoding на Apple Silicon. Пресет сохранится в <code>jarvis_config.json</code>.`;
    }
    if (presetSetupHint) {
      const configPath = status.config_path || "jarvis_config.json";
      presetSetupHint.textContent = `Конфиг: ${configPath}. MTPLX-модели: huggingface.co/Youssofal`;
    }
  } else {
    updatePresetFormVisibility();
    if (presetLlamaInput && !presetLlamaInput.value && status.detected_llama_server) {
      presetLlamaInput.value = status.detected_llama_server;
    }
    if (presetSetupHint) {
      const configPath = status.config_path || "jarvis_config.json";
      presetSetupHint.textContent = `Конфиг: ${configPath}. llama-server: github.com/ggerganov/llama.cpp/releases`;
    }
  }
}

function updatePresetFormVisibility() {
  const backend = presetBackendSelect?.value || "llama-server";
  const isMlx = backend === "mlx-vlm";
  const isMtplx = backend === "mtplx";
  const isLlama = !isMlx && !isMtplx;

  if (presetLlamaFields) {
    presetLlamaFields.classList.toggle("hidden", !isLlama);
  }
  if (presetLlamaExtraFields) {
    presetLlamaExtraFields.classList.toggle("hidden", !isLlama);
  }
  if (presetMlxFields) {
    presetMlxFields.classList.toggle("hidden", !isMlx);
  }
  if (presetMtplxFields) {
    presetMtplxFields.classList.toggle("hidden", !isMtplx);
  }

  const llamaPort = presetPortInputLlama?.value || "8080";
  const mlxPort = presetPortInput?.value || "8080";
  const mtplxPort = presetMtplxPortInput?.value || "8080";
  if (isMlx && presetPortInput && !presetPortInput.value) {
    presetPortInput.value = llamaPort || mtplxPort;
  } else if (isMtplx && presetMtplxPortInput && !presetMtplxPortInput.value) {
    presetMtplxPortInput.value = llamaPort || mlxPort;
  } else if (isLlama && presetPortInputLlama && !presetPortInputLlama.value) {
    presetPortInputLlama.value = mlxPort || mtplxPort;
  }

  if (presetModelInput) {
    presetModelInput.placeholder = isMlx
      ? "/Users/roma/Models/mlx-community/Qwen2.5-0.5B-Instruct-MLX-8bit"
      : (isMtplx
        ? "/Users/roma/models/Qwen3.6-27B-MTPLX-Optimized-Speed"
        : "C:\\models\\qwen.gguf");
  }
  if (presetLlamaInput) {
    presetLlamaInput.required = isLlama;
  }

  if (isMacOs && presetSetupLead) {
    if (isMlx) {
      presetSetupLead.innerHTML = `Укажите параметры MLX-пресета. На macOS сервер поднимается через <strong>mlx-vlm</strong>. Пресет сохранится в <code>jarvis_config.json</code>.`;
    } else if (isMtplx) {
      presetSetupLead.innerHTML = `Укажите параметры MTPLX-пресета. Native multi-token speculative decoding на Apple Silicon. Пресет сохранится в <code>jarvis_config.json</code>.`;
    } else {
      presetSetupLead.innerHTML = `Укажите параметры пресета <strong>llama-server</strong>. Поля mmproj/MTP ниже — опциональные. Пресет сохранится в <code>jarvis_config.json</code>.`;
    }
  }
  if (presetSetupHint) {
    const configPath = configCache?.config_path || "jarvis_config.json";
    if (isMlx) {
      presetSetupHint.textContent = `Конфиг: ${configPath}. MLX-модели: huggingface.co/mlx-community`;
    } else if (isMtplx) {
      presetSetupHint.textContent = `Конфиг: ${configPath}. MTPLX-модели: huggingface.co/Youssofal`;
    } else {
      presetSetupHint.textContent = `Конфиг: ${configPath}. llama-server: github.com/ggerganov/llama.cpp/releases`;
    }
  }
  loadPresetOptions();
}

function formatBytes(value) {
  const bytes = Number(value) || 0;
  if (bytes === 0) {
    return "0 B";
  }
  const units = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** i).toFixed(i === 0 ? 0 : 1)} ${units[i]}`;
}

function formatEta(seconds) {
  const s = Math.max(0, Math.ceil(Number(seconds) || 0));
  if (s < 60) {
    return `${s} с`;
  }
  if (s < 3600) {
    return `${Math.ceil(s / 60)} мин`;
  }
  return `${Math.floor(s / 3600)} ч ${Math.ceil((s % 3600) / 60)} мин`;
}

async function loadLocalModels() {
  if (!presetLocalModelsSelect) {
    return;
  }
  try {
    const isLlama = !isMacOs || (presetBackendSelect?.value || "llama-server") === "llama-server";
    const response = await fetch(isLlama ? "/api/config/preset-options" : "/api/models/local");
    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.detail || "Не удалось загрузить список локальных моделей");
    }
    if (isLlama) {
      const llamaServer = String(data.llama_server || "").trim();
      if (llamaServer && presetLlamaInput && !presetLlamaInput.value.trim()) {
        presetLlamaInput.value = llamaServer;
      }
      if (presetLlamaSelect) {
        presetLlamaSelect.innerHTML = '<option value="">— выберите найденный сервер —</option>';
        if (llamaServer) {
          const option = document.createElement("option");
          option.value = llamaServer;
          option.textContent = llamaServer;
          presetLlamaSelect.appendChild(option);
          presetLlamaSelect.value = llamaServer;
        }
        presetLlamaSelect.classList.toggle("hidden", !llamaServer);
      }
      localModelsCache = (Array.isArray(data.models) ? data.models : [])
        .filter((model) => model.role === "model");
      if (localModelsCache.length && presetModelInput && !presetModelInput.value.trim()) {
        presetModelInput.value = localModelsCache[0].path;
      }
      const mmproj = (Array.isArray(data.models) ? data.models : []).find((model) => model.role === "mmproj");
      const mtp = (Array.isArray(data.models) ? data.models : []).find((model) => model.role === "mtp");
      if (mmproj && presetMmprojInput && !presetMmprojInput.value.trim()) {
        presetMmprojInput.value = mmproj.path;
      }
      if (mtp && presetMtpInput && !presetMtpInput.value.trim()) {
        presetMtpInput.value = mtp.path;
      }
    } else {
      localModelsCache = Array.isArray(data.models) ? data.models : [];
    }
    presetLocalModelsSelect.innerHTML = '<option value="">— выберите найденную модель —</option>';
    for (const model of localModelsCache) {
      const option = document.createElement("option");
      option.value = model.path;
      option.textContent = model.name;
      presetLocalModelsSelect.appendChild(option);
    }
    if (presetModelInput?.value) {
      presetLocalModelsSelect.value = presetModelInput.value;
    }
    presetLocalModelsSelect.classList.toggle("hidden", localModelsCache.length === 0);
  } catch (error) {
    console.error("Failed to load local models:", error);
    if (presetLocalModelsSelect) {
      presetLocalModelsSelect.classList.add("hidden");
    }
  }
}

function loadPresetOptions() {
  return loadLocalModels();
}

function stopDownload() {
  if (downloadEventSource) {
    downloadEventSource.close();
    downloadEventSource = null;
  }
}

async function startModelDownload(repoId) {
  if (!repoId) {
    return;
  }
  stopDownload();
  if (downloadProgressWrap) {
    downloadProgressWrap.classList.remove("hidden");
  }
  if (downloadProgressBar) {
    downloadProgressBar.style.width = "0%";
  }
  if (downloadProgressText) {
    downloadProgressText.textContent = "0%";
  }
  if (downloadProgressMeta) {
    downloadProgressMeta.textContent = "—";
  }
  if (downloadProgressHint) {
    downloadProgressHint.textContent = "Подключение к HuggingFace...";
  }
  if (presetDownloadBtn) {
    presetDownloadBtn.disabled = true;
    presetDownloadBtn.textContent = "Скачивается...";
  }

  try {
    const hfToken = presetHfTokenInput?.value?.trim() || "";
    const response = await fetch("/api/models/download", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ repo_id: repoId, local_dir: "", hf_token: hfToken }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.detail || "Не удалось начать скачивание");
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";

    while (true) {
      const { value, done } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });
      const chunks = buffer.split("\n\n");
      buffer = chunks.pop() || "";

      for (const chunk of chunks) {
        const line = chunk.split("\n").find((entry) => entry.startsWith("data: "));
        if (!line) {
          continue;
        }
        try {
          const data = JSON.parse(line.slice(6));
          if (data.type === "progress") {
            const percent = Math.max(0, Math.min(100, Number(data.percent) || 0));
            if (downloadProgressBar) {
              downloadProgressBar.style.width = `${percent}%`;
            }
            if (downloadProgressText) {
              downloadProgressText.textContent = `${percent.toFixed(1)}%`;
            }
            const speed = data.speed ? `${formatBytes(data.speed)}/с` : "—";
            const eta = data.eta ? `≈ ${formatEta(data.eta)}` : "—";
            const downloaded = formatBytes(data.downloaded || 0);
            const total = formatBytes(data.total || 0);
            if (downloadProgressMeta) {
              downloadProgressMeta.textContent = `${downloaded} / ${total} · ${speed} · ${eta}`;
            }
            if (downloadProgressHint) {
              downloadProgressHint.textContent = data.message || "Скачивание...";
            }
          } else if (data.type === "done") {
            if (presetModelInput && data.path) {
              presetModelInput.value = data.path;
            }
            if (downloadProgressHint) {
              downloadProgressHint.textContent = `Готово: ${data.path || ""}`;
            }
          } else if (data.type === "error") {
            throw new Error(data.error || "Ошибка скачивания");
          }
        } catch (parseError) {
          console.error("Invalid download progress event:", parseError);
        }
      }
    }
  } catch (error) {
    if (downloadProgressHint) {
      downloadProgressHint.textContent = `Ошибка: ${error.message}`;
    }
  } finally {
    if (presetDownloadBtn) {
      presetDownloadBtn.disabled = false;
      presetDownloadBtn.textContent = "Скачать";
    }
  }
}

function renderPresetCards() {
  if (!presetCardList || !configCache) {
    return;
  }

  presetCardList.innerHTML = "";
  for (const preset of configCache.presets || []) {
    const backendBadge = preset.backend === "edge0-strata"
      ? '<span class="preset-card-badge">EDGE0</span>'
      : (preset.backend === "mlx-vlm"
        ? '<span class="preset-card-badge">MLX</span>'
        : (preset.backend === "mtplx"
          ? '<span class="preset-card-badge">MTPLX</span>'
          : ""));
    const card = document.createElement("div");
    card.className = `preset-card${preset.selected ? " is-selected" : ""}`;
    card.dataset.presetIndex = String(preset.index);
    card.innerHTML = `
      <button type="button" class="preset-card-body" aria-label="Выбрать пресет ${escapeHtml(preset.name)}">
        <div class="preset-card-title">${escapeHtml(preset.name)} ${backendBadge}</div>
        <div class="preset-card-meta">${escapeHtml(preset.description)}</div>
        <div class="preset-card-path">${escapeHtml(preset.model_path)}</div>
      </button>
      <button type="button" class="preset-card-delete" aria-label="Удалить пресет ${escapeHtml(preset.name)}">×</button>
    `;

    const selectBtn = card.querySelector(".preset-card-body");
    selectBtn.addEventListener("click", async () => {
      try {
        await selectPresetByIndex(preset.index);
      } catch (error) {
        loadingStatusText.textContent = `Ошибка выбора пресета: ${error.message}`;
      }
    });

    const deleteBtn = card.querySelector(".preset-card-delete");
    deleteBtn.addEventListener("click", async (event) => {
      event.stopPropagation();
      await deletePresetByIndex(preset.index);
    });

    presetCardList.appendChild(card);
  }
}

async function loadConfigStatus() {
  const response = await fetch("/api/config");
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || "Не удалось загрузить конфигурацию");
  }
  configCache = data;
  return data;
}

async function loadToolsCatalog() {
  try {
    const response = await fetch("/api/tools");
    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.detail || "Не удалось загрузить список инструментов");
    }
    toolsCache = Array.isArray(data.tools) ? data.tools : [];
  } catch (error) {
    toolsCache = [];
    console.error(error);
  }
}

let renderedPlanKey = "";
const expandedPlanSteps = new Set();

function renderActivePlan(plan) {
  if (!activePlanPanel || !activePlanToggle || !activePlanTitle || !activePlanList || !activePlanStepCount || !activePlanProgressFill) {
    return;
  }
  const planKey = JSON.stringify(Array.isArray(plan?.steps) ? plan.steps.map(({ description, status }) => [description, status]) : []);
  const displayKey = `${plan?.title || ""}:${planKey}`;
  if (displayKey === renderedPlanKey) return;
  if (activePlanTitle.textContent !== (plan?.title || "")) expandedPlanSteps.clear();
  renderedPlanKey = displayKey;
  if (!plan || !plan.title || !Array.isArray(plan.steps) || !plan.steps.length) {
    activePlanPanel.classList.add("hidden");
    activePlanPanel.classList.add("is-collapsed");
    activePlanToggle.setAttribute("aria-expanded", "false");
    activePlanTitle.textContent = "";
    activePlanList.innerHTML = '<div class="active-plan-empty">Нет активного плана</div>';
    activePlanStepCount.textContent = "0";
    activePlanProgressFill.style.width = "0%";
    return;
  }

  activePlanPanel.classList.remove("hidden");
  activePlanPanel.classList.toggle("is-collapsed", activePlanCollapsed);
  activePlanToggle.setAttribute("aria-expanded", String(!activePlanCollapsed));
  activePlanTitle.textContent = plan.title;
  const doneCount = plan.steps.filter((step) => step.status === "done").length;
  const progress = Math.round((doneCount / plan.steps.length) * 100);
  activePlanStepCount.textContent = `${doneCount}/${plan.steps.length}`;
  activePlanProgressFill.style.width = `${progress}%`;

  const statusSvgs = {
    done: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6 9 17l-5-5"/></svg>`,
    in_progress: `<svg class="plan-spinner" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4"/><path d="M12 18v4"/><path d="M4.93 4.93 7.76 7.76"/><path d="M16.24 16.24 19.07 19.07"/><path d="M2 12h4"/><path d="M18 12h4"/><path d="M4.93 19.07 7.76 16.24"/><path d="M16.24 7.76 19.07 4.93"/></svg>`,
    pending: `<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="5"/></svg>`,
  };

  const focusedStep = activePlanList.contains(document.activeElement) ? document.activeElement.dataset.stepKey : null;
  const scroll = activePlanList.scrollTop;
  activePlanList.innerHTML = plan.steps.map((step, index) => {
    const status = step.status || "pending";
    const markerClass = status === "done" ? "done" : status === "in_progress" ? "in-progress" : "pending";
    const statusLabel = status === "done" ? "Готово" : status === "in_progress" ? "В работе" : "Не сделано";
    const desc = String(step.description || "").trim();
    const markerSvg = statusSvgs[status] || statusSvgs.pending;
    const key = `${index}:${desc}`;
    const expanded = expandedPlanSteps.has(key);
    return `
      <button class="active-plan-step surface-action ${markerClass}${expanded ? " expanded" : ""}" data-step-key="${escapeHtml(key)}" type="button" aria-expanded="${expanded}">
        <span class="active-plan-step-marker" aria-hidden="true">${markerSvg}</span>
        <span class="active-plan-step-text" title="${escapeHtml(statusLabel)}: ${escapeHtml(desc)}">${escapeHtml(desc)}</span>
      </button>
    `;
  }).join("");
  activePlanList.scrollTop = scroll;
  activePlanList.querySelectorAll(".active-plan-step").forEach((stepEl) => {
    if (stepEl.dataset.stepKey === focusedStep) stepEl.focus({ preventScroll: true });
    stepEl.addEventListener("click", () => {
      const expanded = stepEl.classList.toggle("expanded");
      if (expanded) expandedPlanSteps.add(stepEl.dataset.stepKey);
      else expandedPlanSteps.delete(stepEl.dataset.stepKey);
      stepEl.setAttribute("aria-expanded", String(expanded));
    });
  });
}

if (activePlanToggle && activePlanPanel) {
  activePlanToggle.addEventListener("click", () => {
    activePlanCollapsed = !activePlanCollapsed;
    activePlanPanel.classList.toggle("is-collapsed", activePlanCollapsed);
    activePlanToggle.setAttribute("aria-expanded", String(!activePlanCollapsed));
  });
}

async function refreshActivePlan() {
  try {
    const response = await fetch("/api/active-plan");
    const data = await response.json();
    if (response.ok && data.ok) {
      renderActivePlan(data.active_plan);
    }
  } catch (error) {
    console.debug("Active plan unavailable", error);
  }
}

function renderBackgroundTasks(tasks) {
  if (!backgroundTaskList || !backgroundTaskCount) {
    return;
  }
  const activeTasks = tasks.filter((task) => task.status === "running");
  backgroundTaskCount.textContent = String(activeTasks.length);
  if (!tasks.length) {
    backgroundTaskList.innerHTML = '<div class="background-task-empty">Нет запущенных задач</div>';
    return;
  }
  backgroundTaskList.innerHTML = tasks.slice(0, 8).map((task) => {
    const taskId = escapeHtml(task.task_id || "");
    const status = escapeHtml(task.status || "unknown");
    const label = escapeHtml(task.label || task.command || "Background task");
    const command = escapeHtml(task.command || "");
    const stopButton = task.status === "running"
      ? `<button class="background-task-stop" type="button" data-stop-background-task="${taskId}">Остановить</button>`
      : "";
    return `<div class="background-task">
      <div class="background-task-top"><span class="background-task-label" title="${command}">${label}</span>${stopButton}</div>
      <div class="background-task-command" title="${command}">${command}</div>
      <div class="background-task-meta"><span class="background-task-status ${status}">${status}</span><span>PID ${escapeHtml(task.pid)}</span></div>
    </div>`;
  }).join("");
  backgroundTaskList.querySelectorAll("[data-stop-background-task]").forEach((button) => {
    button.addEventListener("click", async () => {
      button.disabled = true;
      try {
        const response = await fetch("/api/background-tasks/stop", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ task_id: button.dataset.stopBackgroundTask })
        });
        if (!response.ok) {
          throw new Error("Не удалось остановить задачу");
        }
        await refreshBackgroundTasks();
      } catch (error) {
        button.disabled = false;
        console.error(error);
      }
    });
  });
}

async function refreshBackgroundTasks() {
  try {
    const response = await fetch("/api/background-tasks");
    const data = await response.json();
    if (response.ok && data.ok) {
      renderBackgroundTasks(Array.isArray(data.tasks) ? data.tasks : []);
    }
  } catch (error) {
    console.debug("Background task status unavailable", error);
  }
}

function getActivePreset() {
  if (!configCache) {
    return null;
  }
  const activeIndex = configCache.active_preset_index;
  return configCache.presets?.find((preset) => preset.index === activeIndex) || null;
}

function isToolEnabled(preset, tool) {
  const enabledTools = preset?.enabled_tools;
  if (!Array.isArray(enabledTools)) {
    return true;
  }
  return enabledTools.includes(tool.name);
}

function renderToolsList() {
  if (!toolsList || !toolsHint) {
    return;
  }

  const preset = getActivePreset();
  if (!preset) {
    toolsList.innerHTML = "";
    toolsHint.textContent = "Сначала создайте и выберите пресет.";
    return;
  }

  const supportsImages = Boolean(preset.supports_images);
  toolsHint.textContent = supportsImages
    ? `Инструменты для пресета "${escapeHtml(preset.name)}". Мультимодальные инструменты доступны.`
    : `Инструменты для пресета "${escapeHtml(preset.name)}". Мультимодальные инструменты отключены, т.к. в пресете не указан mmproj.`;

  toolsList.innerHTML = toolsCache.map((tool) => {
    const isMultimodal = Boolean(tool.multimodal);
    const disabled = isMultimodal && !supportsImages;
    const checked = disabled ? false : isToolEnabled(preset, tool);
    const checkboxId = `tool-toggle-${tool.name}`;
    return `
      <label class="tool-item ${disabled ? "is-disabled" : ""}" for="${checkboxId}">
        <span class="tool-info">
          <span class="tool-name">${escapeHtml(tool.name)}</span>
          <span class="tool-description">${escapeHtml(tool.description)}</span>
          ${isMultimodal ? '<span class="tool-badge">vision</span>' : ""}
        </span>
        <span class="toggle-switch">
          <input id="${checkboxId}" type="checkbox" data-tool-name="${escapeHtml(tool.name)}" ${checked ? "checked" : ""} ${disabled ? "disabled" : ""}>
          <span class="toggle-slider"></span>
        </span>
      </label>
    `;
  }).join("");

  toolsList.querySelectorAll("input[type=checkbox][data-tool-name]").forEach((checkbox) => {
    checkbox.addEventListener("change", async () => {
      await saveEnabledToolsFromUI();
    });
  });
}

async function saveEnabledToolsFromUI() {
  const preset = getActivePreset();
  if (!preset || !toolsList) {
    return;
  }

  const enabledTools = Array.from(toolsList.querySelectorAll("input[type=checkbox][data-tool-name]:checked"))
    .map((checkbox) => checkbox.dataset.toolName)
    .filter(Boolean);

  try {
    const response = await fetch("/api/config/presets/tools", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preset_index: preset.index, enabled_tools: enabledTools }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || "Не удалось сохранить инструменты");
    }
    configCache = data;
    renderToolsList();
  } catch (error) {
    if (toolsHint) {
      toolsHint.textContent = `Ошибка сохранения инструментов: ${error.message}`;
    }
  }
}

// === Системные промты ===
let systemPromptProfiles = [];
let editingSystemPromptId = null;

const SYSTEM_PROMPT_ICONS = {
  check: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 5-5.5"/></svg>`,
  circle: `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>`,
  pencil: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>`,
  trash: `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`,
};

async function loadSystemPrompts() {
  if (!systemPromptList) {
    return;
  }
  try {
    const response = await fetch("/api/system-prompts");
    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.detail || "Не удалось загрузить промты");
    }
    systemPromptProfiles = Array.isArray(data.profiles) ? data.profiles : [];
    renderSystemPromptList();
  } catch (error) {
    systemPromptProfiles = [];
    if (systemPromptList) {
      systemPromptList.innerHTML = `<div class="system-prompt-empty">${escapeHtml(error.message || "Ошибка загрузки")}</div>`;
    }
  }
}

function renderSystemPromptList() {
  if (!systemPromptList) {
    return;
  }
  if (!systemPromptProfiles.length) {
    systemPromptList.innerHTML = '<div class="system-prompt-empty">Нет профилей</div>';
    return;
  }

  systemPromptList.innerHTML = systemPromptProfiles.map((profile) => {
    const profileId = escapeHtml(profile.id || "");
    const name = escapeHtml(profile.name || "Без названия");
    const isActive = Boolean(profile.is_active);
    const isDefault = Boolean(profile.is_default);
    const statusIcon = isActive ? SYSTEM_PROMPT_ICONS.check : SYSTEM_PROMPT_ICONS.circle;
    const badge = isDefault
      ? `<span class="system-prompt-badge">${SYSTEM_PROMPT_ICONS.lock}<span>встроенный</span></span>`
      : '<span class="system-prompt-badge is-custom"><span>свой</span></span>';
    const actions = isDefault
      ? ""
      : `<span class="system-prompt-actions">
          <button type="button" class="system-prompt-action" data-edit-prompt="${profileId}" aria-label="Изменить" title="Изменить">${SYSTEM_PROMPT_ICONS.pencil}</button>
          <button type="button" class="system-prompt-action is-danger" data-delete-prompt="${profileId}" aria-label="Удалить" title="Удалить">${SYSTEM_PROMPT_ICONS.trash}</button>
        </span>`;
    return `
      <div class="system-prompt-item ${isActive ? "is-active" : ""}" data-prompt-id="${profileId}" role="button" tabindex="0">
        <span class="system-prompt-radio ${isActive ? "is-active" : ""}" aria-hidden="true">${statusIcon}</span>
        <span class="system-prompt-info">
          <span class="system-prompt-name">${name}</span>
          ${badge}
        </span>
        ${actions}
      </div>
    `;
  }).join("");

  systemPromptList.querySelectorAll(".system-prompt-item").forEach((item) => {
    const selectProfile = () => selectSystemPrompt(item.dataset.promptId);
    item.addEventListener("click", (event) => {
      if (event.target.closest(".system-prompt-action")) {
        return;
      }
      selectProfile();
    });
    item.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        selectProfile();
      }
    });
  });

  systemPromptList.querySelectorAll("[data-edit-prompt]").forEach((button) => {
    button.addEventListener("click", () => openSystemPromptModal(button.dataset.editPrompt));
  });
  systemPromptList.querySelectorAll("[data-delete-prompt]").forEach((button) => {
    button.addEventListener("click", () => deleteSystemPrompt(button.dataset.deletePrompt));
  });
}

async function selectSystemPrompt(profileId) {
  const profile = systemPromptProfiles.find((entry) => entry.id === profileId);
  if (!profile || profile.is_active) {
    return;
  }
  try {
    const response = await fetch("/api/system-prompts/active", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profile_id: profileId }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || "Не удалось переключить промт");
    }
    systemPromptProfiles = Array.isArray(data.profiles) ? data.profiles : systemPromptProfiles;
    renderSystemPromptList();
    if (systemPromptHint) {
      systemPromptHint.textContent = `Активен промт: ${profile.name}. Применяется к новым сообщениям.`;
    }
  } catch (error) {
    if (systemPromptHint) {
      systemPromptHint.textContent = error.message || "Не удалось переключить промт";
    }
  }
}

function setSystemPromptModalOpen(open) {
  if (!systemPromptModal) {
    return;
  }
  systemPromptModal.classList.toggle("hidden", !open);
  systemPromptModal.setAttribute("aria-hidden", open ? "false" : "true");
  settingsDrawer.inert = open;
  if (!open) {
    if (!settingsDrawer.classList.contains("hidden")) activeSettingsTab.focus();
    editingSystemPromptId = null;
    if (systemPromptForm) {
      systemPromptForm.reset();
    }
    if (systemPromptError) {
      systemPromptError.classList.add("hidden");
      systemPromptError.textContent = "";
    }
  }
}

async function openSystemPromptModal(profileId) {
  if (!systemPromptModal || !systemPromptNameInput || !systemPromptContentInput) {
    return;
  }
  editingSystemPromptId = profileId || null;
  if (systemPromptError) {
    systemPromptError.classList.add("hidden");
    systemPromptError.textContent = "";
  }
  if (systemPromptModalTitle) {
    systemPromptModalTitle.textContent = profileId ? "Изменить промт" : "Новый промт";
  }
  systemPromptNameInput.value = "";
  systemPromptContentInput.value = "";
  if (profileId) {
    const profile = systemPromptProfiles.find((entry) => entry.id === profileId);
    if (profile) {
      systemPromptNameInput.value = profile.name || "";
    }
    try {
      const response = await fetch(`/api/system-prompts/${encodeURIComponent(profileId)}`);
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Не удалось загрузить промт");
      }
      systemPromptContentInput.value = data.content || "";
    } catch (error) {
      if (systemPromptHint) {
        systemPromptHint.textContent = error.message || "Не удалось загрузить промт";
      }
      return;
    }
  }
  setSystemPromptModalOpen(true);
  systemPromptNameInput.focus();
}

async function deleteSystemPrompt(profileId) {
  const profile = systemPromptProfiles.find((entry) => entry.id === profileId);
  if (!profile) {
    return;
  }
  if (!await askAction({ title: "Удалить промт?", description: profile.name, confirmLabel: "Удалить", danger: true })) {
    return;
  }
  try {
    const response = await fetch(`/api/system-prompts/${encodeURIComponent(profileId)}`, {
      method: "DELETE",
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || "Не удалось удалить промт");
    }
    systemPromptProfiles = Array.isArray(data.profiles) ? data.profiles : [];
    renderSystemPromptList();
    if (systemPromptHint) {
      systemPromptHint.textContent = `Промт "${profile.name}" удалён.`;
    }
  } catch (error) {
    if (systemPromptHint) {
      systemPromptHint.textContent = error.message || "Не удалось удалить промт";
    }
  }
}

if (systemPromptForm) {
  systemPromptForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!systemPromptNameInput || !systemPromptContentInput) {
      return;
    }
    const name = systemPromptNameInput.value.trim();
    const content = systemPromptContentInput.value;
    if (systemPromptError) {
      systemPromptError.classList.add("hidden");
      systemPromptError.textContent = "";
    }
    try {
      const isEdit = Boolean(editingSystemPromptId);
      const response = await fetch(isEdit
        ? `/api/system-prompts/${encodeURIComponent(editingSystemPromptId)}`
        : "/api/system-prompts", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, content }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.detail || "Не удалось сохранить промт");
      }
      systemPromptProfiles = Array.isArray(data.profiles) ? data.profiles : [];
      renderSystemPromptList();
      setSystemPromptModalOpen(false);
      if (systemPromptHint) {
        systemPromptHint.textContent = isEdit
          ? `Промт "${name}" обновлён.`
          : `Промт "${name}" добавлен. Выберите его в списке, чтобы применить.`;
      }
    } catch (error) {
      if (systemPromptError) {
        systemPromptError.textContent = error.message || "Не удалось сохранить промт";
        systemPromptError.classList.remove("hidden");
      }
    }
  });
}

if (systemPromptModalCloseBtn) {
  systemPromptModalCloseBtn.addEventListener("click", () => setSystemPromptModalOpen(false));
}
if (systemPromptAddBtn) {
  systemPromptAddBtn.addEventListener("click", () => openSystemPromptModal());
}
if (systemPromptCancelBtn) {
  systemPromptCancelBtn.addEventListener("click", () => setSystemPromptModalOpen(false));
}
if (systemPromptModal) {
  systemPromptModal.querySelector(".system-prompt-backdrop")?.addEventListener("click", () => setSystemPromptModalOpen(false));
}

async function selectPresetByIndex(presetIndex) {
  const response = await fetch("/api/config/presets/select", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ preset_index: presetIndex }),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.detail || "Не удалось выбрать пресет");
  }
  configCache = data;
  await loadModels();
  renderPresetCards();
  renderToolsList();
  return data;
}

async function deletePresetByIndex(presetIndex) {
  const preset = configCache?.presets?.find((item) => item.index === presetIndex);
  const name = preset?.name || "этот пресет";
  if (!await askAction({ title: "Удалить пресет?", description: name, confirmLabel: "Удалить", danger: true })) {
    return;
  }

  try {
    const response = await fetch("/api/config/presets/delete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ preset_index: presetIndex }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || "Не удалось удалить пресет");
    }

    configCache = data;
    if (configCache.needs_setup) {
      setLoadingMode("setup");
      loadingStatusText.textContent = "Создайте первый пресет, чтобы начать работу.";
      renderPresetCards();
      renderToolsList();
    } else {
      await loadModels();
      renderPresetCards();
      renderToolsList();
      setLoadingMode("launch");
      loadingStatusText.textContent = "Пресет удалён.";
    }
  } catch (error) {
    loadingStatusText.textContent = `Ошибка удаления пресета: ${error.message}`;
  }
}

async function savePresetFromForm(event) {
  event?.preventDefault();
  if (presetSaveInFlight) {
    return;
  }

  showSetupError("");
  presetSaveInFlight = true;
  if (presetSaveBtn) {
    presetSaveBtn.disabled = true;
  }
  loadingStatusText.textContent = "Сохраняю пресет...";

  try {
    const backend = isMacOs ? (presetBackendSelect?.value || "llama-server") : "llama-server";
    const isMlx = backend === "mlx-vlm";
    const isMtplx = backend === "mtplx";
    const isLlama = !isMlx && !isMtplx;

    let port;
    if (isMlx) {
      port = Number(presetPortInput?.value || 8080);
    } else if (isMtplx) {
      port = Number(presetMtplxPortInput?.value || 8080);
    } else {
      port = Number(presetPortInputLlama?.value || 8080);
    }

    const payload = {
      name: presetNameInput?.value?.trim() || "Default",
      backend,
      llama_server_path: isLlama ? (presetLlamaInput?.value?.trim() || "") : "",
      model_path: presetModelInput?.value?.trim() || "",
      mmproj_path: isLlama ? (presetMmprojInput?.value?.trim() || "") : "",
      mtp_path: isLlama ? (presetMtpInput?.value?.trim() || "") : "",
      mtp_enabled: isLlama ? Boolean(presetMtpEnabledInput?.checked) : (isMtplx ? Boolean(presetMtplxMtpEnabledInput?.checked) : false),
      mtp_n_max: isMtplx ? Number(presetMtplxDepthInput?.value || 3) : 0,
      context_size: isLlama ? Number(presetContextInput?.value || 18432) : (isMtplx ? Number(presetMtplxContextInput?.value || 32768) : 0),
      ngl: isLlama ? Number(presetNglInput?.value || 99) : 0,
      port,
      temperature: isMlx ? Number(presetTemperatureInput?.value || 0.7) : (isMtplx ? Number(presetMtplxTemperatureInput?.value || 0.6) : 0.7),
      max_tokens: isMlx ? Number(presetMaxTokensInput?.value || 512) : (isMtplx ? Number(presetMtplxMaxTokensInput?.value || 8192) : 512),
      make_active: true,
    };

    const response = await fetch("/api/config/presets", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || "Не удалось сохранить пресет");
    }

    configCache = data;
    await loadModels();
    await loadAsrBackends();
    await loadChats();
    await loadToolsCatalog();
    renderPresetCards();
    renderToolsList();
    setLoadingMode("launch");
    loadingStatusText.textContent = "Пресет сохранён. Теперь можно запустить сервер модели.";
  } catch (error) {
    showSetupError(error.message);
    loadingStatusText.textContent = "Проверьте пути и попробуйте снова.";
  } finally {
    presetSaveInFlight = false;
    if (presetSaveBtn) {
      presetSaveBtn.disabled = false;
    }
  }
}

async function loadModels() {
  const response = await fetch("/api/models");
  const data = await response.json();
  modelsCache = data.models || [];

  for (const selectEl of [loadingModelSelect].filter(Boolean)) {
    selectEl.innerHTML = "";
    for (const model of modelsCache) {
      const option = document.createElement("option");
      option.value = model.key;
      option.textContent = model.label;
      option.selected = Boolean(model.selected);
      selectEl.appendChild(option);
    }
  }

  if (loadingModelSelect && loadingModelDescription) {
    updateModelDescription(loadingModelSelect, loadingModelDescription);
  }
}

async function loadAsrBackends() {
  const response = await fetch("/api/asr/backends");
  const data = await response.json();
  asrBackendsCache = data.backends || [];

  for (const selectEl of [loadingAsrSelect, voiceAsrSelect].filter(Boolean)) {
    const previousValue = selectEl.value;
    selectEl.innerHTML = "";
    for (const backend of asrBackendsCache) {
      const option = document.createElement("option");
      option.value = backend.key;
      option.textContent = backend.label;
      option.selected = Boolean(backend.selected);
      option.disabled = !backend.available;
      selectEl.appendChild(option);
    }
    if (previousValue && [...selectEl.options].some((option) => option.value === previousValue)) {
      selectEl.value = previousValue;
    }
  }

  updateAsrDescription(loadingAsrSelect, loadingAsrDescription);
  updateAsrDescription(voiceAsrSelect, voiceAsrDescription);
}

async function refreshHealth() {
  const response = await fetch("/api/health");
  const data = await response.json();
  const isOnline = Boolean(data.llama_server_online);
  setServerState(isOnline);

  if (ttsToggle) {
    const ttsAvailable = Boolean(data.tts_available);
    const ttsEnabled = Boolean(data.tts_enabled);
    const ttsLoaded = Boolean(data.tts_model_loaded);
    const ttsDisableLocked = Boolean(data.tts_disable_locked);
    const ttsDevice = data.tts_device ? ` (${data.tts_device})` : "";
    const disableHint = "Перезапустите для отключения";

    ttsToggle.checked = ttsEnabled && ttsLoaded;
    ttsToggle.disabled = !ttsAvailable || ttsRequestInFlight || (ttsEnabled && ttsDisableLocked);

    if (ttsToggleHint) {
      if (!ttsAvailable) {
        ttsToggleHint.textContent = "Supertonic недоступен в этой сборке";
      } else if (ttsEnabled && ttsDisableLocked) {
        ttsToggleHint.textContent = disableHint;
      } else if (ttsLoaded) {
        ttsToggleHint.textContent = `Модель озвучки загружена${ttsDevice}`;
      } else {
        ttsToggleHint.textContent = "Supertonic 3: ускоренная озвучка (CPU; GPU-провайдер недоступен)";
      }
    }

    ttsToggle.title = ttsEnabled && ttsDisableLocked ? disableHint : "";
  }

  if (voiceToggle) {
    const voiceAvailable = Boolean(data.voice_available);
    const voiceEnabled = Boolean(data.voice_enabled);
    const wakeWord = data.voice_wake_word || "пятница";
    voiceToggle.checked = voiceEnabled;
    voiceToggle.disabled = !voiceAvailable || voiceRequestInFlight;

    if (voiceToggleHint) {
      const backendLabel = data.voice_backend_label ? ` | STT: ${data.voice_backend_label}` : "";
      voiceToggleHint.textContent = voiceAvailable
        ? (voiceEnabled ? `Слушает wake word: "${wakeWord}"${backendLabel}` : `Wake word: "${wakeWord}"${backendLabel}`)
        : "GigaAM или микрофон недоступны";
    }
  }

  if (loadingAsrSelect && data.voice_backend_key) {
    loadingAsrSelect.value = data.voice_backend_key;
    loadingAsrSelect.disabled = asrRequestInFlight;
    if (loadingAsrDescription) {
      updateAsrDescription(loadingAsrSelect, loadingAsrDescription);
    }
  }

  if (voiceAsrSelect && data.voice_backend_key) {
    voiceAsrSelect.value = data.voice_backend_key;
    voiceAsrSelect.disabled = asrRequestInFlight || Boolean(data.voice_enabled);
    if (voiceAsrDescription) {
      updateAsrDescription(voiceAsrSelect, voiceAsrDescription);
    }
  }

  // Синхронизируем выбранные модели в обоих селектах, если они существуют
  if (loadingModelSelect && data.selected_model_key) {
    loadingModelSelect.value = data.selected_model_key;
    currentModelKey = data.selected_model_key; // Синхронизируем глобальную переменную
    currentModelSupportsImages = Boolean(data.selected_model_supports_images);
    if (loadingModelDescription) {
      updateModelDescription(loadingModelSelect, loadingModelDescription);
    }
  }

  return isOnline;
}

async function refreshContext() {
  if (!contextIndicator) {
    return null;
  }

  try {
    const response = await fetch("/api/context");
    const data = await response.json();
    if (!response.ok || !data.ok || !data.capacity) {
      throw new Error(data.detail || "Context unavailable");
    }
    updateContextIndicator(data);
    return data;
  } catch {
    return null;
  }
}

async function updateTtsSetting(enabled) {
  if (!ttsToggle || ttsRequestInFlight) {
    return;
  }

  ttsRequestInFlight = true;
  ttsToggle.disabled = true;
  setLiveStatus(
    enabled ? "Загружаю модель озвучки на CPU..." : "Выгружаю модель озвучки из памяти...",
    true
  );

  try {
    const response = await fetch("/api/settings/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled }),
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Не удалось обновить озвучку");
    }

    const ttsLoaded = Boolean(data.tts_model_loaded);
    const ttsDevice = data.tts_device ? ` (${data.tts_device})` : "";
    ttsToggle.checked = Boolean(data.tts_enabled) && ttsLoaded;

    if (ttsToggleHint) {
      ttsToggleHint.textContent = ttsLoaded
        ? "Перезапустите для отключения"
        : "Supertonic 3: ускоренная озвучка (CPU; GPU-провайдер недоступен)";
    }

    ttsToggle.title = ttsLoaded ? "Перезапустите для отключения" : "";
    setLiveStatus(enabled ? "Озвучка готова" : "Озвучка отключена", false);
  } catch (error) {
    ttsToggle.checked = !enabled;
    addMessage("system", `Ошибка переключения озвучки: ${error.message}`);
    setLiveStatus("Ошибка настройки озвучки", false);
  } finally {
    ttsRequestInFlight = false;
    await refreshHealth();
  }
}

async function updateAsrSetting(engineKey) {
  if (!engineKey || asrRequestInFlight) {
    return;
  }

  asrRequestInFlight = true;
  if (loadingAsrSelect) {
    loadingAsrSelect.disabled = true;
  }
  if (voiceAsrSelect) {
    voiceAsrSelect.disabled = true;
  }

  setLiveStatus(
    "Загружаю GigaAM для распознавания команд...",
    true
  );

  try {
    const response = await fetch("/api/settings/asr", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ engine_key: engineKey }),
    });
    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.detail || "Не удалось переключить backend распознавания");
    }

    await loadAsrBackends();
    await refreshHealth();
    setLiveStatus(`Распознавание команд: ${data.backend?.label || engineKey}`, false);
  } catch (error) {
    addMessage("system", `Ошибка переключения ASR: ${error.message}`);
    setLiveStatus("Ошибка настройки распознавания команд", false);
    await loadAsrBackends();
    await refreshHealth();
  } finally {
    asrRequestInFlight = false;
  }
}

async function updateVoiceSetting(enabled) {
  if (!voiceToggle || voiceRequestInFlight) {
    return;
  }

  voiceRequestInFlight = true;
  voiceToggle.disabled = true;
  setLiveStatus(
    enabled ? "Включаю голосовую активацию..." : "Выключаю голосовую активацию...",
    true
  );

  try {
    const response = await fetch("/api/settings/voice", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled }),
    });
    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || "Не удалось обновить голосовую активацию");
    }

    voiceToggle.checked = Boolean(data.enabled);
    updateVoiceOverlay(data);
    setLiveStatus(
      enabled ? `Жду фразу "${data.wake_word || "пятница"}"` : "Голосовая активация выключена",
      false
    );
  } catch (error) {
    voiceToggle.checked = !enabled;
    addMessage("system", `Ошибка голосовой активации: ${error.message}`);
    setLiveStatus("Ошибка голосовой активации", false);
  } finally {
    voiceRequestInFlight = false;
    await refreshHealth();
  }
}

const MODEL_BOOT_STEPS = {
  queued: 0,
  validating: 0,
  starting: 1,
  loading: 2,
  checking: 3,
  ready: 3,
};

function setModelBootStep(phase, message = "", stepOverride = null) {
  const activeIndex = Number.isInteger(stepOverride) ? stepOverride : (MODEL_BOOT_STEPS[phase] ?? 0);
  modelBootScreen?.classList.toggle("is-error", phase === "error");
  modelBootScreen?.classList.toggle("is-ready", phase === "ready");
  modelBootSteps?.querySelectorAll("[data-boot-step]").forEach((step) => {
    const index = Number(step.dataset.bootStep);
    step.classList.toggle("is-complete", phase === "ready" || index < activeIndex);
    step.classList.toggle("is-active", phase !== "error" && phase !== "ready" && index === activeIndex);
    step.classList.toggle("is-failed", phase === "error" && index === activeIndex);
  });
  if (modelBootMessage && message) modelBootMessage.textContent = message;
}

function openModelBootScreen(modelLabel = "") {
  modelBootScreen?.classList.remove("hidden", "is-error", "is-ready");
  loadingScreen?.classList.add("is-model-booting");
  if (modelBootTitle) modelBootTitle.textContent = modelLabel ? `Запускаю ${modelLabel}` : "Запуск модели";
  if (modelBootError) modelBootError.classList.add("hidden");
  if (modelBootErrorDetails) modelBootErrorDetails.classList.add("hidden");
  if (modelBootErrorLog) modelBootErrorLog.textContent = "";
  modelBootSteps?.querySelectorAll("[data-boot-step]").forEach((step) => step.classList.remove("is-complete", "is-active", "is-failed"));
  setModelBootStep("validating", "Проверяю пресет и подготавливаю запуск…");
}

function showModelBootError(message, details = "", stepIndex = null) {
  setModelBootStep("error", "Модель не запустилась. Проверьте сообщение и попробуйте ещё раз.", stepIndex);
  if (modelBootErrorMessage) modelBootErrorMessage.textContent = message || "Не удалось запустить модель.";
  if (modelBootErrorLog) modelBootErrorLog.textContent = details;
  modelBootErrorDetails?.classList.toggle("hidden", !details);
  modelBootError?.classList.remove("hidden");
  if (loadingStartBtn) loadingStartBtn.disabled = false;
}

async function enterMainInterface() {
  modelBootScreen?.classList.add("hidden");
  loadingScreen?.classList.add("is-ready");
  await new Promise((resolve) => setTimeout(resolve, 500));
  loadingScreen?.classList.add("hidden");
  loadingScreen?.classList.remove("is-ready", "is-model-booting");
  document.querySelector(".shell")?.classList.remove("hidden");
  await refreshContext();
  setLiveStatus("Готов к работе", false);
  syncEmptyChatState();
}

async function startClientModeWithoutModel() {
  const buttons = [continueWithoutModelSetupBtn, continueWithoutModelLaunchBtn].filter(Boolean);
  if (buttons.some((button) => button.disabled)) return;
  buttons.forEach((button) => { button.disabled = true; });
  clientModeWithoutModel = true;
  try {
    if (startupSubtitle) startupSubtitle.textContent = "Запускаю режим клиентского устройства…";
    loadingStatusText.textContent = "Готовлю Jarvis без локальной модели…";
    await loadModels();
    await loadAsrBackends();
    await loadChats();
    await pollVoiceState();
    await loadToolsCatalog();
    await refreshBackgroundTasks();
    await refreshActivePlan();
    await refreshTelegramAccountStatus();
    renderPresetCards();
    renderToolsList();
    if (executionTargetSelect) executionTargetSelect.value = "local";
    if (executionTargetStatus) executionTargetStatus.textContent = "Нет локальной модели · подключитесь к хозяину";
    setLoadingMode("launch");
    loadingScreen?.classList.remove("hidden");
    await enterMainInterface();
    if (currentChatId) await openChat(currentChatId);
    else clearChatLog();
  } catch (error) {
    clientModeWithoutModel = false;
    loadingScreen?.classList.remove("hidden");
    if (startupSubtitle) startupSubtitle.textContent = "Не удалось запустить клиентский режим";
    loadingStatusText.textContent = error.message || "Ошибка запуска";
  } finally {
    buttons.forEach((button) => { button.disabled = false; });
  }
}

async function startModelFromLoadingScreen() {
  if (!loadingStartBtn || !loadingModelSelect) return;

  const selectedModelKey = loadingModelSelect.value;
  const selectedPreset = modelsCache.find((model) => model.key === selectedModelKey);
  currentModelKey = selectedModelKey;
  openModelBootScreen(selectedPreset?.label || "");
  loadingStartBtn.disabled = true;

  try {
    if (selectedPreset?.config_index !== undefined) {
      await selectPresetByIndex(selectedPreset.config_index);
    }
    if (loadingAsrSelect && loadingAsrSelect.value) {
      await updateAsrSetting(loadingAsrSelect.value);
    }

    const response = await fetch("/api/server/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model_key: selectedModelKey }),
    });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.detail || "Не удалось начать запуск модели.");

    const deadline = Date.now() + 330_000;
    while (Date.now() < deadline) {
      const statusResponse = await fetch("/api/server/start/status", { cache: "no-store" });
      const status = await statusResponse.json();
      if (!statusResponse.ok || !status.ok) throw new Error(status.detail || "Не удалось получить состояние запуска.");

      setModelBootStep(status.phase, status.message);
      if (status.phase === "error") {
        showModelBootError(status.error || status.message, status.error_detail || "", status.step);
        return;
      }
      if (status.phase === "ready") {
        await refreshHealth();
        await enterMainInterface();
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
    throw new Error("Истекло время ожидания запуска. Проверьте лог сервера и попробуйте ещё раз.");
  } catch (error) {
    showModelBootError(error.message || "Не удалось запустить модель.");
  } finally {
    loadingStartBtn.disabled = false;
  }
}

async function readEventStream(response, handlers) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let lastTokenTs = performance.now();
  let lastPerfLogTs = -Infinity;

  function logPerf(event, data) {
    try {
      fetch("/api/log_frontend_perf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ts: performance.now(), event, data }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // ignore
    }
  }

  while (true) {
    const readStart = performance.now();
    const { value, done } = await reader.read();
    const readMs = performance.now() - readStart;
    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split("\n\n");
    buffer = chunks.pop() || "";

    for (const chunk of chunks) {
      const line = chunk
        .split("\n")
        .find((entry) => entry.startsWith("data: "));

      if (!line) {
        continue;
      }

      const payload = JSON.parse(line.slice(6));
      const handler = handlers[payload.event];
      if (handler) {
        const handlerStart = performance.now();
        handler(payload);
        const handlerMs = performance.now() - handlerStart;
        const now = performance.now();
        const sinceLastToken = now - lastTokenTs;
        if (["content_delta", "thinking_delta"].includes(payload.event)) {
          if (now - lastPerfLogTs >= 200) {
            logPerf("stream_event", {
              event_type: payload.event,
              read_ms: Math.round(readMs * 100) / 100,
              handler_ms: Math.round(handlerMs * 100) / 100,
              since_last_token_ms: Math.round(sinceLastToken * 100) / 100,
              delta_len: (payload.delta || "").length,
              total_len: (payload.content || "").length,
            });
            lastPerfLogTs = now;
          }
          lastTokenTs = now;
        }
      }
    }
  }
}

async function runChatStream(message, images, options = {}) {

  const { observedResponse } = options;

  let assistantNode = null;
  const activityNode = createMessage("thinking", "");
  const state = thinkingStates.get(activityNode.thinkingStateId);
  const stepBytes = new Map();
  let streamPhase = "activity";
  let frame = 0;
  let pendingThought = null;
  let pendingAnswer = null;
  let receivedDone = false;
  let localChangeReviewId = "";
  let contextCompactionNotice = null;
  let compactionOutputCount = "";

  function trackGeneratedText(key, content) {
    stepBytes.set(key, streamEncoder.encode(String(content || "")).length);
    if (!state.stepTokensExact) {
      const bytes = Array.from(stepBytes.values()).reduce((total, length) => total + length, 0);
      state.stepTokens = Math.ceil(bytes / 4);
    }
  }

  function flushStreamFrame() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (pendingThought !== null) {
      trackGeneratedText("thought", pendingThought);
      syncThoughtTimeline(state, pendingThought);
      pendingThought = null;
    }
    if (pendingAnswer !== null) {
      const node = ensureAssistantNode();
      trackGeneratedText("answer", pendingAnswer);
      setMessageBody(node.bodyNode, pendingAnswer, { stream: true });
      pendingAnswer = null;
    }
    updateThinkingToggle(state);
    scrollToBottomIfFollowing();
  }

  function requestStreamFrame() {
    if (!frame) frame = requestAnimationFrame(flushStreamFrame);
  }

  function ensureAssistantNode() {
    if (streamPhase !== "assistant") {
      completeThoughtTimelineEntry(state);
      state.mode = "answer";
      state.activeToolName = "";
      state.activityLabel = "Пишу ответ";
      assistantNode = createMessage("assistant", "");
      streamPhase = "assistant";
    }
    return assistantNode;
  }

  function currentThinkingState() {
    flushStreamFrame();
    if (streamPhase === "assistant") {
      highlightCodeBlocks(assistantNode.bodyNode);
      chatLog.append(activityNode.article);
      streamPhase = "activity";
    }
    return state;
  }

  function finishActivity(interrupted = false) {
    flushStreamFrame();
    if (assistantNode) highlightCodeBlocks(assistantNode.bodyNode);
    activityNode.article.classList.remove("compaction-active");
    finalizeThinkingState(state, interrupted);
    if (!state.timeline.length && !state.stepTokens) {
      thinkingStates.delete(activityNode.thinkingStateId);
      activityNode.article.remove();
    }
  }

  function beginGenerationStep() {
    currentThinkingState();
    activityNode.article.classList.remove("compaction-active");
    completeThoughtTimelineEntry(state);
    stepBytes.clear();
    state.stepTokens = 0;
    state.stepTokensExact = false;
    state.promptProgress = null;
    state.mode = "prefill";
    state.lastEventKind = "generation_start";
    state.activeToolName = "";
    state.activityLabel = "Обрабатываю контекст";
    updateThinkingToggle(state);
  }

  document.body.classList.add("is-chat-streaming");
  try {
    const useRemoteModel = clientModeWithoutModel && executionTargetSelect?.value === "remote";
    const delegateToolsToRemote = !clientModeWithoutModel && executionTargetSelect?.value === "remote";
    const response = observedResponse || await fetch(useRemoteModel ? "/api/remote/chat/stream" : "/api/chat/stream", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, images, chat_id: currentChatId, edited: Boolean(options.skipUserAppend), tool_target: delegateToolsToRemote ? "remote" : "local" }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.detail || "Ошибка ответа");
    }

    await readEventStream(response, {
      change_scope: ({ review_id }) => { localChangeReviewId = review_id || ""; },
      generation_start: beginGenerationStep,
      generation_usage: ({ tokens }) => {
        flushStreamFrame();
        if (Number.isInteger(tokens) && tokens > 0) {
          state.stepTokens = tokens;
          state.stepTokensExact = true;
          updateThinkingToggle(state);
        }
      },
      thinking_delta: (payload) => {
        if (state.lastEventKind === "tool_result") beginGenerationStep();
        if (streamPhase === "assistant" || pendingAnswer !== null) currentThinkingState();
        pendingThought = payload.content ?? "";
        requestStreamFrame();
      },
      thinking_block: (payload) => {
        if (state.lastEventKind === "tool_result") beginGenerationStep();
        currentThinkingState();
        pendingThought = payload.content ?? "";
        flushStreamFrame();
        completeThoughtTimelineEntry(state);
      },
      content_delta: (payload) => {
        if (state.lastEventKind === "tool_result") beginGenerationStep();
        if (streamPhase !== "assistant" && pendingAnswer === null) {
          stopLiveStatusTimer();
          markGenerationProgressGenerating();
          setLiveStatus("Пишу ответ…", true);
        }
        bumpGenerationProgress(1.5);
        pendingAnswer = payload.content ?? "";
        requestStreamFrame();
      },
      prompt_progress: ({ percent, processed, total, cached }) => {
        if (state.mode !== "prefill" || state.activityLabel !== "Обрабатываю контекст" ||
            pendingThought !== null || pendingAnswer !== null) return;
        const previous = state.promptProgress;
        if (previous?.processed != null && Number.isInteger(processed) && processed < previous.processed) return;
        state.promptProgress = {
          percent: Number.isFinite(percent) ? Math.round(percent) : (previous?.percent ?? null),
          processed: Number.isInteger(processed) && processed >= 0 ? processed : (previous?.processed ?? null),
          total: Number.isInteger(total) && total > 0 ? total : (previous?.total ?? null),
          cached,
        };
        if (Number.isFinite(percent)) {
          hasRealPromptProgress = true;
          lastRealPromptProgressAt = Date.now();
          generationProgressPercent = percent;
          generationProgressPhase = "thinking";
          updateGenerationProgressUI();
        }
        updateThinkingToggle(state);
      },
      decode_progress: (payload) => {
        if (typeof payload.percent === "number") {
          hasRealDecodeProgress = true;
          markGenerationProgressGenerating();
          generationProgressPercent = payload.percent;
          updateGenerationProgressUI();
          setLiveStatus(`Генерация ответа: ${Math.round(payload.percent)}%`, true);
          if (payload.percent >= 100) {
            finishGenerationProgress();
          }
        }
      },
      plan_update: (payload) => {
        renderActivePlan(payload.plan);
      },
      image_progress: (payload) => {
        const pct = Math.round(payload.percent || 0);
        setLiveStatus(`Генерация изображения: ${pct}%`, true);
        updateImageGenPlaceholderProgress(payload.tool_call_id, pct);
      },
      tool_call_start: (payload) => {
        stopLiveStatusTimer();
        const toolId = payload.tool_call_id;
        const state = currentThinkingState();
        if (!toolId || !state) {
          return;
        }
        activeStreamingToolCalls.set(toolId, { toolName: payload.tool_name || "", stage: "start" });
        upsertStreamingToolTimelineEntry(state, toolId, payload.tool_name || "", "", "start");
        scrollToBottomIfFollowing();
      },
      tool_call_delta: (payload) => {
        const toolId = payload.tool_call_id;
        const state = currentThinkingState();
        if (!toolId || !state) {
          return;
        }
        activeStreamingToolCalls.set(toolId, { toolName: payload.tool_name || "", stage: "delta" });
        trackGeneratedText(toolId, (payload.tool_name || "") + (payload.arguments_json || ""));
        upsertStreamingToolTimelineEntry(state, toolId, payload.tool_name || "", payload.arguments_json || "", "delta");
        scrollToBottomIfFollowing();
      },
      tool_call_finish: (payload) => {
        const toolId = payload.tool_call_id;
        const state = currentThinkingState();
        if (!toolId || !state) {
          return;
        }
        activeStreamingToolCalls.set(toolId, { toolName: payload.tool_name || "", stage: "finish" });
        trackGeneratedText(toolId, (payload.tool_name || "") + (payload.arguments_json || ""));
        upsertStreamingToolTimelineEntry(state, toolId, payload.tool_name || "", payload.arguments_json || "", "finish");
        finalizeStreamingToolTimelineEntry(state, toolId);
        scrollToBottomIfFollowing();
      },
      tool_call_cancel: (payload) => {
        const toolId = payload.tool_call_id;
        const state = currentThinkingState();
        if (!toolId || !state) {
          return;
        }
        cancelStreamingToolTimelineEntry(
          state,
          toolId,
          payload.reason || "Поток вызова инструмента прерван сервером"
        );
        scrollToBottomIfFollowing();
      },
      tool_call: (payload) => {
        stopLiveStatusTimer();
        const statusText = `${getToolActivityMeta(payload.tool_name, payload.args || {}).label}…`;
        setLiveStatus(statusText, true);
        const state = currentThinkingState();
        const iter = payload.iteration ?? 0;
        const toolId = payload.tool_call_id || `tool-${payload.tool_name}-${iter}`;
        if (!stepBytes.has(toolId)) {
          trackGeneratedText(toolId, (payload.tool_name || "") + formatToolPayload(payload.args));
        }
        if (payload.tool_name === "generate_image") {
          const args = payload.args || {};
          const placeholderMessage = createMessage("assistant", "");
          addImageGenPlaceholder(toolId, args.width, args.height, placeholderMessage.article);
        }
        if (state) {
          promoteStreamingToolToWorking(state, toolId, payload.tool_name, payload.args || {});
          scrollToBottomIfFollowing();
        }
        activeStreamingToolCalls.delete(toolId);
      },
      tool_result: (payload) => {
        stopLiveStatusTimer();
        if (typeof payload.success === "boolean") showChatWorkResult(payload.success ? "success" : "error");
        setLiveStatus("Ожидаем следующий шаг агента...", true);
        const iter = payload.iteration ?? 0;
        const toolId = payload.tool_call_id || `tool-${payload.tool_name}-${iter}`;
        const state = currentThinkingState();
        if (payload.tool_name === "generate_image") {
          if (payload.success) {
            const images = payload.images || [];
            if (images.length) {
              resolveImageGenPlaceholder(toolId, images[0]);
            } else {
              // Backend reported success but no preview image arrived (file missing or unreadable).
              removeImageGenPlaceholder(toolId);
              addMessage("system", `Ошибка генерации изображения: ${payload.error || "файл не создан или недоступен"}`);
            }
          } else {
            removeImageGenPlaceholder(toolId);
            if (payload.error) {
              addMessage("system", `Ошибка генерации изображения: ${payload.error}`);
            }
          }
        }
        if (state) {
          updateToolTimelineEntry(state, toolId, payload.success ? payload.data : payload.error, payload.success, payload.images || []);
          scrollToBottomIfFollowing();
        }
        activeStreamingToolCalls.delete(toolId);
      },
      status: (payload) => {
        if (payload.message) {
          addMessage("system", payload.message);
        }
      },
      context_compaction_start: ({ used, exact }) => {
        compactionOutputCount = "";
        currentThinkingState();
        state.mode = "compacting";
        state.activityLabel = "Сжимаю контекст";
        activityNode.article.classList.add("compaction-active");
        const detail = Number.isInteger(used) && used > 0
          ? `В контексте ${exact ? "" : "≈"}${tokenCountFormat.format(used)} ток.`
          : "";
        contextCompactionNotice = createCompactionMarker("algorithmic", detail, activityNode.article);
        stopLiveStatusTimer();
        stopGenerationProgress();
      },
      context_compaction_phase: ({ phase, processed, total, generated, generated_exact }) => {
        if (!contextCompactionNotice) return;
        const decoding = phase === "decode";
        const parts = [];
        if (Number.isInteger(total) && Number.isInteger(processed) && total > 0) {
          const ready = Math.max(0, Math.min(processed, total));
          parts.push(`${tokenCountFormat.format(ready)}/${tokenCountFormat.format(total)} ток.`);
          if (!decoding) parts.push(`осталось ${tokenCountFormat.format(total - ready)}`);
        }
        compactionOutputCount = decoding && Number.isInteger(generated) && generated >= 0
          ? `выход ${generated_exact ? "" : "≈"}${tokenCountFormat.format(generated)} ток.`
          : "";
        if (compactionOutputCount) parts.push(compactionOutputCount);
        updateCompactionMarker(contextCompactionNotice, decoding ? "briefingDecode" : "briefing", parts.join(" · "));
      },
      context_compaction_done: (payload) => {
        if (contextCompactionNotice) {
          const before = Number(payload.previous_used);
          const after = Number(payload.used);
          const detail = payload.exact && after > 0 && before > after
            ? `${tokenCountFormat.format(before)} → ${tokenCountFormat.format(after)} ток.`
            : "";
          const summary = payload.briefed ? [detail, compactionOutputCount].filter(Boolean).join(" · ") : detail;
          updateCompactionMarker(contextCompactionNotice, payload.briefed ? "done" : "algorithm", summary);
        }
        if (payload.capacity) updateContextIndicator(payload);
      },
      context_compaction_error: (payload) => {
        if (contextCompactionNotice) {
          updateCompactionMarker(contextCompactionNotice, "error", payload.message || "");
        }
        activityNode.article.classList.remove("compaction-active");
      },
      error: (payload) => {
        showChatWorkResult("error");
        stopLiveStatusTimer();
        stopGenerationProgress();
        clearImageGenPlaceholders();
        const errorMessage = payload.message || "Неизвестная ошибка";
        if (contextCompactionNotice && errorMessage.includes("превышают окно контекста")) {
          updateCompactionMarker(contextCompactionNotice, "error", errorMessage);
          setLiveStatus("Ответ прерван", false);
        } else if (!shouldSuppressSystemErrorMessage(errorMessage)) {
          addMessage("system", `Ошибка: ${errorMessage}`);
          setLiveStatus("Ошибка ответа", false);
        }
      },
      final: (payload) => {
        flushStreamFrame();
        stopLiveStatusTimer();
        finishGenerationProgress();

        // Learn real prefill speed from server timings to improve the next
        // estimated progress bar.
        const timings = payload.timings || {};
        let promptSpeed = null;
        if (typeof timings.prompt_per_second === "number" && timings.prompt_per_second > 0) {
          promptSpeed = timings.prompt_per_second;
        } else if (timings.prompt_n && timings.prompt_ms) {
          promptSpeed = (timings.prompt_n / (timings.prompt_ms / 1000));
        }
        if (promptSpeed && isFinite(promptSpeed)) {
          estimatedPrefillSpeed = Math.max(10, Math.min(2000, promptSpeed));
          localStorage.setItem("jarvis_estimated_prefill_speed", String(estimatedPrefillSpeed));
        }

        const rawFinalContent = payload.content ?? "";
        const finalText = String(rawFinalContent).trim();
        const currentRawText = String(assistantNode?.bodyNode?.dataset?.rawText || "").trim();

        // Если сервер прислал пустой final, но ответ уже отрисован — не затираем
        // накопленный текст и не портим markdown-форматирование.
        if ((finalText || payload.attachments?.length) && (streamPhase !== "assistant" || currentRawText !== finalText)) {
          const node = ensureAssistantNode();
          trackGeneratedText("answer", rawFinalContent);
          setMessageBody(node.bodyNode, rawFinalContent);
        }
        if (payload.attachments?.length) renderChatAttachments(ensureAssistantNode().article, payload.attachments);

        finishActivity();

        if (assistantNode) renderMessageSpeed(assistantNode.article, payload.timings);
        const changedFiles = payload.changes?.files || [];
        if (changedFiles.length) {
          if (!assistantNode) assistantNode = createMessage("assistant", "");
          renderChangeReviewButton(assistantNode.article, {
            ...payload.changes,
            remote_model: useRemoteModel,
            local_review_id: localChangeReviewId,
          });
        }
      },
      user_prompt: (payload) => {
        setUserPromptModalOpen(true, {
          promptId: payload.prompt_id,
          question: payload.question,
        });
      },
      user_prompt_close: () => {
        setUserPromptModalOpen(false);
      },
      user_prompt_keepalive: () => {
        // No-op: the event keeps the SSE stream alive while the modal is open.
      },
      done: (payload) => {
        receivedDone = true;
        finishActivity();
        stopLiveStatusTimer();
        clearImageGenPlaceholders();
        if (payload.changes?.files?.length) {
          if (!assistantNode) assistantNode = createMessage("assistant", "");
          renderChangeReviewButton(assistantNode.article, {
            ...payload.changes,
            remote_model: useRemoteModel,
            local_review_id: localChangeReviewId,
          });
        }
        setLiveStatus("Готов к работе", false);
        persistCurrentChatState();
      },
    });
  } catch (error) {
    showChatWorkResult("error");
    stopLiveStatusTimer();
    addMessage("system", `Ошибка чата: ${error.message}`);
    setLiveStatus("Ошибка чата", false);
    await persistCurrentChatState({ immediate: true });
  } finally {
    if (contextCompactionNotice?.matches('[data-outcome="algorithmic"], [data-outcome="briefing"], [data-outcome="briefingDecode"]')) {
      updateCompactionMarker(contextCompactionNotice, "interrupted");
    }
    if (!receivedDone) finishActivity(true);
    document.body.classList.remove("is-chat-streaming");
    setGeneratingState(false);
    await persistCurrentChatState({ immediate: true });
    refreshContext();
    if (!observedResponse) messageInput.focus();
    autoResizeMessageInput();
    trySubmitQueuedVoiceCommand();
  }
}

async function sendMessage(event) {
  event.preventDefault();
  if (userPromptModal && !userPromptModal.classList.contains("hidden")) {
    return;
  }
  if (isGeneratingResponse) {
    await requestStopGeneration();
    return;
  }

  await syncPhoneChats();
  if (phoneBusyChat) return;
  if (phoneMode && !window.JarvisPhone.canRun()) {
    setLiveStatus("Разрешите запуск агента с телефона в настройках Jarvis на Mac.", false);
    return;
  }
  const message = messageInput.value.trim();
  const images = [...pendingImages];
  const isVoiceSubmission = voiceSubmitRequested && !images.length;
  voiceSubmitRequested = false;
  if (!message && !images.length) {
    return;
  }
  if (clientModeWithoutModel && executionTargetSelect?.value !== "remote") {
    addMessage("system", "Сначала подключите компьютер-хозяин в Настройки → Другие устройства Jarvis или выберите удалённое устройство.");
    return;
  }

  // In the model-less client mode, the paired host handles the whole request.
  // Otherwise the local model runs here and only tool calls go to the target.
  if (!phoneMode && (!clientModeWithoutModel || executionTargetSelect?.value !== "remote")) runSystemCheck();

  if (!currentChatId) {
    await createNewChat();
  }

  // Estimate prompt size so the prefill progress bar can advance even when
  // llama-server does not stream real slot progress.
  const contextData = clientModeWithoutModel && executionTargetSelect?.value === "remote" ? null : await refreshContext();
  const estimatedTokens = contextData?.used || 0;

  addMessage("user", message, { images });
  await persistCurrentChatState({ immediate: true });
  messageInput.value = "";
  autoResizeMessageInput();
  clearPendingImages();
  setGeneratingState(true, estimatedTokens);
  startLiveStatusTimer("Обработка контекста...");
  if (isVoiceSubmission) {
    await resetVoiceOverlayState();
  }

  await runChatStream(message, images, { isVoiceSubmission });
}

// Обработчики для загрузочного экрана (если элементы существуют)
if (loadingModelSelect && loadingModelDescription) {
  loadingModelSelect.addEventListener("change", async () => {
    updateModelDescription(loadingModelSelect, loadingModelDescription);
    const selected = modelsCache.find((model) => model.key === loadingModelSelect.value);
    if (selected?.config_index !== undefined) {
      try {
        await selectPresetByIndex(selected.config_index);
      } catch (error) {
        loadingStatusText.textContent = `Ошибка выбора пресета: ${error.message}`;
      }
    }
  });
}
if (loadingAsrSelect && loadingAsrDescription) {
  loadingAsrSelect.addEventListener("change", () => {
    updateAsrDescription(loadingAsrSelect, loadingAsrDescription);
  });
}
if (presetBackendSelect) {
  presetBackendSelect.addEventListener("change", () => {
    updatePresetFormVisibility();
    loadPresetOptions();
  });
}
if (presetLlamaSelect) {
  presetLlamaSelect.addEventListener("change", () => {
    if (presetLlamaSelect.value && presetLlamaInput) {
      presetLlamaInput.value = presetLlamaSelect.value;
    }
  });
}
if (presetScanModelsBtn) {
  presetScanModelsBtn.addEventListener("click", () => {
    loadLocalModels();
  });
}
if (presetLocalModelsSelect) {
  presetLocalModelsSelect.addEventListener("change", () => {
    if (presetLocalModelsSelect.value && presetModelInput) {
      presetModelInput.value = presetLocalModelsSelect.value;
    }
  });
}
if (presetDownloadBtn) {
  presetDownloadBtn.addEventListener("click", () => {
    const repoId = presetHfRepoInput?.value?.trim();
    if (!repoId) {
      showSetupError("Введите repo_id модели с HuggingFace.");
      return;
    }
    showSetupError("");
    startModelDownload(repoId);
  });
}
if (loadingStartBtn) {
  loadingStartBtn.addEventListener("click", startModelFromLoadingScreen);
}
if (presetSetupForm) {
  presetSetupForm.addEventListener("submit", savePresetFromForm);
}
if (presetAddBtn) {
  presetAddBtn.addEventListener("click", () => {
    showSetupError("");
    stopDownload();
    if (presetBackendSelect && isMacOs) {
      presetBackendSelect.value = "mlx-vlm";
    } else if (presetBackendSelect) {
      presetBackendSelect.value = "llama-server";
    }
    updatePresetFormVisibility();
    loadPresetOptions();
    setLoadingMode("setup");
    loadingStatusText.textContent = "Создайте новый пресет.";
  });
}
if (presetSetupBackBtn) {
  presetSetupBackBtn.addEventListener("click", () => {
    showSetupError("");
    stopDownload();
    if (configCache?.needs_setup) {
      loadingStatusText.textContent = "Сначала создайте хотя бы один пресет.";
      return;
    }
    setLoadingMode("launch");
    loadingStatusText.textContent = "Выберите пресет и запустите сервер модели.";
  });
}

chatForm.addEventListener("submit", sendMessage);
if (voiceMessageBtn) {
  voiceMessageBtn.addEventListener("click", toggleVoiceMessageRecording);
}
if (voskDownloadBtn) {
  voskDownloadBtn.addEventListener("click", async () => {
    voskDownloadBtn.disabled = true;
    if (voskDownloadStatus) voskDownloadStatus.textContent = "Скачивание…";
    try {
      const response = await fetch("/api/voice/download_model", { method: "POST" });
      const data = await response.json();
      if (response.ok && data.ok) {
        if (voskDownloadStatus) voskDownloadStatus.textContent = "Готово!";
        if (voskDownloadBanner) voskDownloadBanner.classList.add("hidden");
      } else {
        throw new Error(data.detail || "Ошибка скачивания");
      }
    } catch (err) {
      if (voskDownloadStatus) voskDownloadStatus.textContent = `Ошибка: ${err.message}`;
    } finally {
      voskDownloadBtn.disabled = false;
    }
  });
}
if (newChatBtn) {
  newChatBtn.addEventListener("click", async () => {
    try {
      await createNewChat();
    } catch (error) {
      addMessage("system", `Ошибка создания чата: ${error.message}`);
    }
  });
}
chatActionsMenu.addEventListener("click", async (event) => {
  const actionButton = event.target.closest("[data-chat-action]");
  const chatId = openChatMenuId;
  if (!actionButton || !chatId) return;
  closeChatActionsMenu({ restoreFocus: true });
  try {
    switch (actionButton.dataset.chatAction) {
      case "rename": await renameChat(chatId); break;
      case "delete": await deleteChat(chatId); break;
      case "summarize": await summarizeChat(chatId); break;
    }
  } catch (error) {
    setLiveStatus(error.message, false);
  }
});

chatActionsMenu.addEventListener("keydown", (event) => {
  const buttons = [...chatActionsMenu.querySelectorAll("button")];
  const current = buttons.indexOf(event.target);
  if (current < 0) return;
  let next;
  switch (event.key) {
    case "ArrowDown": next = (current + 1) % buttons.length; break;
    case "ArrowUp": next = (current - 1 + buttons.length) % buttons.length; break;
    case "Home": next = 0; break;
    case "End": next = buttons.length - 1; break;
    default: return;
  }
  event.preventDefault();
  buttons[next].focus();
});

function closeChatActionsMenu({ restoreFocus = false } = {}) {
  if (!openChatMenuId) return;
  const chatId = openChatMenuId;
  openChatMenuId = null;
  renderChatList();
  if (restoreFocus) {
    chatList.querySelector(`[data-chat-menu-trigger="${CSS.escape(chatId)}"]`)?.focus({ preventScroll: true });
  }
}

if (chatList) {
  chatList.addEventListener("click", async (event) => {
    const menuTrigger = event.target.closest("[data-chat-menu-trigger]");
    if (menuTrigger) {
      const chatId = menuTrigger.getAttribute("data-chat-menu-trigger");
      openChatMenuId = openChatMenuId === chatId ? null : chatId;
      renderChatList();
      const trigger = chatList.querySelector(`[data-chat-menu-trigger="${CSS.escape(chatId)}"]`);
      (openChatMenuId ? chatActionsMenu.querySelector("button") : trigger)?.focus({ preventScroll: true });
      return;
    }

    const button = event.target.closest(".chat-list-item[data-chat-id]");
    if (!button) {
      return;
    }

    try {
      await openChat(button.getAttribute("data-chat-id"));
    } catch (error) {
      addMessage("system", `Ошибка открытия чата: ${error.message}`);
    }
  });
}
document.addEventListener("click", (event) => {
  if (!event.target.closest(".chat-menu-wrap, #chat-actions-menu")) closeChatActionsMenu();
});

window.addEventListener("resize", () => {
  requestAnimationFrame(positionOpenChatMenu);
});

if (chatList) {
  chatList.addEventListener("scroll", () => {
    requestAnimationFrame(positionOpenChatMenu);
  }, { passive: true });
}
settingsToggleBtn.addEventListener("click", () => {
  setSettingsDrawerOpen(true, { opener: settingsToggleBtn });
});

let remotePairCountdownTimer = null;

async function refreshRemoteState() {
  try {
    const response = await fetch("/api/remote/state", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok || !data.ok) return;
    const remoteOption = [...(executionTargetSelect?.options || [])].find((option) => option.value === "remote");
    if (data.connected) {
      if (!remoteOption && executionTargetSelect) {
        const option = document.createElement("option");
        option.value = "remote";
        const addOption = [...executionTargetSelect.options].find((entry) => entry.value === "add");
        executionTargetSelect.insertBefore(option, addOption || null);
      }
      const option = [...executionTargetSelect.options].find((entry) => entry.value === "remote");
      if (option) option.textContent = data.device_name || "Подключённый Jarvis";
      const hostClients = Array.isArray(data.paired_clients) && data.paired_clients.length
        ? ` · Подключены к этому Jarvis: ${data.paired_clients.join(", ")}` : "";
      if (remoteDeviceStatus) remoteDeviceStatus.textContent = clientModeWithoutModel
        ? `Подключено к ${data.device_name || "Jarvis"}. Можно использовать его модель и инструменты.${hostClients}`
        : `Подключено к ${data.device_name || "Jarvis"}. Файлы и модель остаются здесь, команды и управление рабочим столом выполняются на выбранном устройстве.${hostClients}`;
      remotePairDisconnectBtn?.classList.remove("hidden");
    } else {
      remoteOption?.remove();
      if (executionTargetSelect?.value === "remote") executionTargetSelect.value = "local";
      if (remoteDeviceStatus) {
        remoteDeviceStatus.textContent = data.paired_clients?.length
          ? `К этому Jarvis подключены: ${data.paired_clients.join(", ")}`
          : "Устройство не подключено";
      }
      remotePairDisconnectBtn?.classList.add("hidden");
    }
    if (executionTargetStatus) {
      executionTargetStatus.textContent = executionTargetSelect?.value === "remote"
        ? `Удалённо · ${data.device_name || "Jarvis"}`
        : (clientModeWithoutModel
          ? "Нет локальной модели · подключитесь к хозяину"
          : "Локальная модель");
    }
  } catch (error) {
    if (remoteDeviceStatus) remoteDeviceStatus.textContent = `Не удалось проверить подключение: ${error.message}`;
  }
}

refreshRemoteState();

let remoteActivityRefreshInFlight = false;
async function refreshRemoteActivity() {
  if (remoteActivityRefreshInFlight) return;
  remoteActivityRefreshInFlight = true;
  try {
    const response = await fetch("/api/remote/activity", { cache: "no-store" });
    const data = await response.json();
    if (response.ok && data.ok) document.body.classList.toggle("remote-being-controlled", Boolean(data.active));
  } catch (_) {
    // The activity indicator is best-effort and must not interrupt the chat UI.
  } finally {
    remoteActivityRefreshInFlight = false;
  }
}

refreshRemoteActivity();
setInterval(refreshRemoteActivity, 500);

async function refreshRemoteDevices() {
  if (!remoteDiscoveryList || !remoteDiscoveryStatus) return;
  if (remoteDiscoveryRefreshBtn) {
    remoteDiscoveryRefreshBtn.disabled = true;
    remoteDiscoveryRefreshBtn.textContent = "Ищу…";
  }
  remoteDiscoveryStatus.textContent = "Ищу Jarvis в локальной сети…";
  try {
    const response = await fetch("/api/remote/discovery", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok || !data.ok) throw new Error(data.detail || "Не удалось выполнить поиск");
    remoteDiscoveryList.replaceChildren();
    if (!data.available) {
      remoteDiscoveryStatus.textContent = data.message || "Автопоиск недоступен. Укажите адрес вручную.";
      return;
    }
    const devices = Array.isArray(data.devices) ? data.devices : [];
    if (!devices.length) {
      remoteDiscoveryStatus.textContent = "Jarvis не найден. Проверьте, что оба устройства в одной сети, затем попробуйте снова.";
      return;
    }
    remoteDiscoveryStatus.textContent = `Найдено устройств: ${devices.length}. Выберите компьютер-хозяин:`;
    devices.forEach((device) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "remote-discovery-device";
      button.classList.toggle("is-selected", remotePairHostInput?.value === device.host);
      const name = document.createElement("strong");
      name.textContent = device.name || "Jarvis";
      const address = document.createElement("span");
      address.textContent = `${device.address}:${device.port}`;
      button.append(name, address);
      button.addEventListener("click", () => {
        if (remotePairHostInput) remotePairHostInput.value = device.host || "";
        remoteDiscoveryList.querySelectorAll(".remote-discovery-device").forEach((item) => item.classList.remove("is-selected"));
        button.classList.add("is-selected");
        if (remoteDeviceStatus) remoteDeviceStatus.textContent = `Выбрано ${device.name || "Jarvis"}. Введите код, показанный на этом устройстве.`;
      });
      remoteDiscoveryList.appendChild(button);
    });
  } catch (error) {
    remoteDiscoveryStatus.textContent = `Ошибка поиска устройств: ${error.message}`;
  } finally {
    if (remoteDiscoveryRefreshBtn) {
      remoteDiscoveryRefreshBtn.disabled = false;
      remoteDiscoveryRefreshBtn.textContent = "Обновить";
    }
  }
}

async function requestWebSearchSettings(changes) {
  const response = await fetch("/api/settings/web-search", changes ? {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(changes),
  } : undefined);
  const payload = await response.json();
  if (!response.ok || !payload.ok) throw new Error(payload.detail || "HTTP " + response.status);
  return payload;
}

function renderBraveSearchSettings(settings) {
  if (!braveSearchForm || !settings) return;
  braveSearchEnabled.checked = settings.enabled;
  braveApiKeyInput.placeholder = settings.configured
    ? `Ключ сохранён (${settings.api_key_masked})`
    : "Вставьте ключ Brave Search";
  braveSearchClearBtn.classList.toggle("hidden", !settings.configured);
  braveSearchStatus.textContent = settings.enabled
    ? "Brave включён. Если он недоступен, Jarvis использует другие поисковики."
    : "Brave выключен.";
}

function setBraveSearchControlsDisabled(disabled) {
  if (!braveSearchForm) return;
  for (const control of [braveSearchEnabled, braveApiKeyInput, braveSearchSaveBtn, braveSearchClearBtn]) {
    control.disabled = disabled;
  }
}

async function loadWebSearchSettings() {
  if (!braveSearchForm) return;
  try {
    const payload = await requestWebSearchSettings();
    renderBraveSearchSettings(payload.brave);
    if (payload.brave) setBraveSearchControlsDisabled(false);
  } catch (error) {
    braveSearchStatus.textContent = `Не удалось загрузить настройку: ${String(error.message || error).slice(0, 160)}`;
  }
}

async function saveBraveSearchSettings(clearKey) {
  const changes = { provider: "brave" };
  if (clearKey) {
    changes.clear = true;
  } else {
    changes.enabled = braveSearchEnabled.checked;
    const apiKey = braveApiKeyInput.value.trim();
    if (apiKey) changes.api_key = apiKey;
  }
  setBraveSearchControlsDisabled(true);
  try {
    const payload = await requestWebSearchSettings(changes);
    braveApiKeyInput.value = "";
    renderBraveSearchSettings(payload.brave);
  } catch (error) {
    braveSearchStatus.textContent = `Ошибка сохранения: ${String(error.message || error).slice(0, 200)}`;
  } finally {
    setBraveSearchControlsDisabled(false);
  }
}

braveSearchForm?.addEventListener("submit", (event) => {
  event.preventDefault();
  saveBraveSearchSettings(false);
});
braveSearchClearBtn?.addEventListener("click", () => saveBraveSearchSettings(true));

if (!phoneMode) loadWebSearchSettings();

async function syncPhoneChats() {
  if (phoneSyncInFlight || isGeneratingResponse || chatSaveInFlight || document.visibilityState !== "visible") return;
  const chatId = currentChatId;
  const params = new URLSearchParams();
  if (chatId) params.set("chat_id", chatId);
  const revision = phoneChatRevisions.get(chatId);
  if (revision) params.set("revision", revision);
  phoneSyncInFlight = true;
  try {
    const response = await fetch("/api/settings/phone-relay/updates?" + params);
    if (!response.ok) return;
    const data = await response.json();
    if (isGeneratingResponse || chatSaveInFlight || chatId !== currentChatId) return;
    const fingerprint = JSON.stringify(data.updates || {});
    const busyChanged = phoneBusyChat !== data.working_chat;
    phoneBusyChat = data.working_chat || null;
    if (data.chat && chatId === currentChatId) {
      clearTimeout(chatSaveTimerId);
      phoneChatRevisions.set(chatId, data.chat.revision);
      restoreChatUiState(data.chat.ui_messages || []);
      upsertChatSummary(data.chat);
      refreshContext();
    }
    if (data.deleted && chatId === currentChatId) {
      currentChatId = null;
      clearChatLog();
      await loadChats();
      if (currentChatId) await openChat(currentChatId);
    }
    if (phoneMode && data.chats && JSON.stringify(data.chats) !== JSON.stringify(chatsCache)) {
      chatsCache = data.chats;
      updateHeroChatTitle();
      renderChatList();
    }
    if (data.run && chatId === currentChatId && data.run !== lastSharedRun) {
      lastSharedRun = data.run;
      observingSharedRun = true;
      setGeneratingState(true);
      const response = sharedRunResponse(data.run);
      runChatStream("", [], { observedResponse: response }).finally(() => {
        observingSharedRun = false;
        syncPhoneChats();
      });
    }
    if (fingerprint !== phoneUpdatesFingerprint) {
      phoneUpdatesFingerprint = fingerprint;
      if (Object.keys(data.updates || {}).length) await loadChats();
    }
    if (busyChanged) renderChatList();
  } catch {
    // The desktop may be shutting down.
  } finally {
    phoneSyncInFlight = false;
  }
}

function sharedRunResponse(run, readPage = async (cursor) => {
  const response = await fetch(`/api/settings/phone-relay/events?run=${encodeURIComponent(run)}&cursor=${cursor}`);
  if (!response.ok) throw new Error("Не удалось получить ход работы.");
  return response.json();
}) {
  let cursor = 0;
  let lastPage = Date.now();
  let closed = false;
  return new Response(new ReadableStream({
    async pull(controller) {
      try {
        while (!closed) {
          const page = await readPage(cursor);
          if (closed) return;
          if (page.events.length) {
            cursor = page.cursor;
            lastPage = Date.now();
            controller.enqueue(streamEncoder.encode(page.events.map(event => `data: ${JSON.stringify(event)}\n\n`).join("")));
            if (page.events.some(event => event.event === "done")) controller.close();
            return;
          }
          if (page.waiting && Date.now() - lastPage > 8000) throw new Error("Ход работы больше недоступен.");
          await new Promise(resolve => setTimeout(resolve, 275));
        }
      } catch (error) {
        if (!closed) controller.error(error);
      }
    },
    cancel() { closed = true; },
  }), { headers: { "Content-Type": "text/event-stream" } });
}

setInterval(syncPhoneChats, phoneMode ? 1000 : 1500);
window.addEventListener("focus", syncPhoneChats);

function initPhoneRelaySettings() {
  const form = document.getElementById("phone-relay-form");
  if (!form) return;
  const status = document.getElementById("phone-relay-status");
  const copyStatus = document.getElementById("phone-relay-copy-status");
  const url = document.getElementById("phone-relay-url");
  const key = document.getElementById("phone-relay-key");
  const enabled = document.getElementById("phone-relay-enabled");
  const share = document.getElementById("phone-relay-share");
  const agent = document.getElementById("phone-relay-agent");
  const invite = document.getElementById("phone-relay-invite");
  const revoke = document.getElementById("phone-relay-revoke");
  const code = document.getElementById("phone-relay-code");
  const qr = document.getElementById("phone-relay-qr");
  let inviteUrl = "";
  let feedbackUntil = 0;
  let timer;
  let operation = false;

  async function request(action = "", changes) {
    const response = await fetch("/api/settings/phone-relay" + action, changes ? {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(changes),
    } : undefined);
    const result = await response.json();
    if (!response.ok) throw new Error(typeof result.detail === "string" ? result.detail : "Проверьте данные подключения.");
    return result;
  }

  function render(data, fields = false) {
    if (fields) {
      url.value = data.url || "";
      enabled.checked = data.enabled;
      share.checked = data.share_chats;
      agent.checked = data.agent_enabled;
      agent.disabled = !share.checked;
      key.placeholder = data.configured ? "Ключ сохранён" : "64 символа";
    }
    invite.disabled = !data.online;
    revoke.disabled = !data.configured;
    if (Date.now() < feedbackUntil) return;
    status.textContent = data.online ? (data.agent_enabled ? "Worker подключён. Чаты и агент доступны с телефона." : data.share_chats ? "Worker подключён. Чаты синхронизируются." : "Worker подключён. Синхронизация чатов выключена.")
      : data.enabled ? "Подключаюсь к Worker…"
      : data.configured ? "Удалённый доступ выключен." : "Worker ещё не настроен.";
  }

  function clearInvite() {
    clearTimeout(timer);
    inviteUrl = "";
    code.hidden = true;
    qr.removeAttribute("src");
  }

  async function run(action) {
    if (operation) return;
    operation = true;
    try {
      await action();
    } catch (error) {
      status.textContent = error.message;
      feedbackUntil = Date.now() + 6000;
    } finally {
      operation = false;
    }
  }

  function save() {
    return run(async () => {
      const result = await request("", { url: url.value.trim(), key: key.value.trim(), enabled: enabled.checked, share_chats: share.checked, agent_enabled: agent.checked });
      key.value = "";
      clearInvite();
      feedbackUntil = 0;
      render(result, true);
    });
  }
  form.addEventListener("submit", event => {
    event.preventDefault();
    save();
  });
  async function saveAccess() {
    agent.disabled = !share.checked;
    if (!share.checked) agent.checked = false;
    if (key.placeholder !== "Ключ сохранён" || key.value || !url.value) return;
    await save();
    if (Date.now() < feedbackUntil) {
      try { render(await request(), true); } catch {}
    }
  }
  share.addEventListener("change", saveAccess);
  agent.addEventListener("change", saveAccess);
  document.getElementById("phone-relay-generate").addEventListener("click", async () => {
    const token = Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, "0")).join("");
    key.value = token;
    enabled.checked = true;
    try {
      await navigator.clipboard.writeText(token);
      copyStatus.textContent = "Ключ скопирован.";
    } catch {
      key.focus();
      key.select();
      copyStatus.textContent = "Скопируйте выделенный ключ.";
    }
  });
  invite.addEventListener("click", () => run(async () => {
    const result = await request("/invite", {});
    clearInvite();
    inviteUrl = result.url;
    qr.src = result.qr;
    code.hidden = false;
    timer = setTimeout(clearInvite, result.expires_in * 1000);
  }));
  revoke.addEventListener("click", () => run(async () => {
    await request("/revoke", {});
    clearInvite();
    status.textContent = "Доступ телефона отозван.";
    feedbackUntil = Date.now() + 6000;
  }));
  document.getElementById("phone-relay-copy-link").addEventListener("click", () => run(async () => {
    if (inviteUrl) {
      await navigator.clipboard.writeText(inviteUrl);
      status.textContent = "Ссылка скопирована.";
      feedbackUntil = Date.now() + 6000;
    }
  }));

  run(async () => render(await request(), true));
  setInterval(() => {
    if (!operation && form.getBoundingClientRect().width) run(async () => render(await request()));
  }, 4000);
}

if (!phoneMode) initPhoneRelaySettings();

refreshRemoteDevices();

remoteDiscoveryRefreshBtn?.addEventListener("click", refreshRemoteDevices);

if (executionTargetSelect) {
  executionTargetSelect.addEventListener("change", () => {
    if (executionTargetSelect.value === "add") {
      executionTargetSelect.value = "local";
      setSettingsDrawerOpen(true, { tab: document.getElementById("settings-tab-devices"), opener: executionTargetSelect });
      return;
    }
    if (executionTargetStatus) {
      const option = executionTargetSelect.selectedOptions[0];
      executionTargetStatus.textContent = executionTargetSelect.value === "remote"
        ? `Удалённо · ${option?.textContent || "Jarvis"}`
        : (clientModeWithoutModel
          ? "Нет локальной модели · подключитесь к хозяину"
          : "Локальная модель");
    }
    document.body.classList.toggle("remote-working", isGeneratingResponse && clientModeWithoutModel && executionTargetSelect.value === "remote");
    if (clientModeWithoutModel && executionTargetSelect.value === "remote") stopContextRefreshTimer();
    else if (isGeneratingResponse) startContextRefreshTimer();
  });
}

if (remotePairStartBtn) {
  remotePairStartBtn.addEventListener("click", async () => {
    remotePairStartBtn.disabled = true;
    remotePairStartBtn.textContent = "Создаю код…";
    remotePairCodeWrap?.classList.add("hidden");
    if (remoteDeviceStatus) remoteDeviceStatus.textContent = "Создаю код подключения для этого устройства…";
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);
    try {
      const response = await fetch("/api/remote/pair/start", { method: "POST", signal: controller.signal });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.detail || "Не удалось создать код");
      if (remotePairAddress) remotePairAddress.textContent = `Адрес: ${data.address}`;
      if (remotePairCode) remotePairCode.textContent = data.code;
      remotePairCodeWrap?.classList.remove("hidden");
      if (remoteDeviceStatus) remoteDeviceStatus.textContent = "Покажите код компьютеру, с которого подключаетесь. Код действует три минуты.";
      let remaining = Number(data.expires_in) || 180;
      clearInterval(remotePairCountdownTimer);
      const tick = () => {
        if (remotePairCountdown) remotePairCountdown.textContent = `Код действует ещё ${remaining} сек.`;
        remaining -= 1;
        if (remaining < 0) {
          clearInterval(remotePairCountdownTimer);
          remotePairCodeWrap?.classList.add("hidden");
        }
      };
      tick();
      remotePairCountdownTimer = setInterval(tick, 1000);
    } catch (error) {
      const message = error.name === "AbortError"
        ? "Не дождался ответа Jarvis. Проверьте, что приложение запущено, затем попробуйте снова."
        : error.message;
      if (remoteDeviceStatus) remoteDeviceStatus.textContent = message;
    } finally {
      clearTimeout(timeoutId);
      remotePairStartBtn.disabled = false;
      remotePairStartBtn.textContent = "Показать код подключения";
    }
  });
}

if (remotePairConnectForm) {
  remotePairConnectForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    remotePairConnectBtn.disabled = true;
    remotePairConnectBtn.textContent = "Подключаю…";
    if (remoteDeviceStatus) remoteDeviceStatus.textContent = "Выполняю сопряжение…";
    try {
      const host = remotePairHostInput.value.trim();
      if (!host) throw new Error("Выберите найденное устройство или укажите адрес вручную.");
      const response = await fetch("/api/remote/pair/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ host, code: remotePairCodeInput.value.trim() }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) throw new Error(data.detail || "Не удалось подключиться");
      remotePairCodeInput.value = "";
      await refreshRemoteState();
      if (executionTargetSelect) executionTargetSelect.value = "remote";
      executionTargetSelect?.dispatchEvent(new Event("change"));
      if (remoteDeviceStatus) remoteDeviceStatus.textContent = clientModeWithoutModel
        ? `Подключено к ${data.device_name}. Теперь можно пользоваться его моделью.`
        : `Подключено к ${data.device_name}. Файлы и модель остаются здесь; команды и управление рабочим столом запускаются на выбранном устройстве.`;
    } catch (error) {
      if (remoteDeviceStatus) remoteDeviceStatus.textContent = error.message;
    } finally {
      remotePairConnectBtn.disabled = false;
      remotePairConnectBtn.textContent = "Подключить Jarvis";
    }
  });
}

if (remotePairDisconnectBtn) {
  remotePairDisconnectBtn.addEventListener("click", async () => {
    try {
      await fetch("/api/remote/pair", { method: "DELETE" });
      await refreshRemoteState();
    } catch (error) {
      if (remoteDeviceStatus) remoteDeviceStatus.textContent = `Не удалось отключить устройство: ${error.message}`;
    }
  });
}
if (settingsCloseBtn) {
  settingsCloseBtn.addEventListener("click", () => setSettingsDrawerOpen(false));
}
if (settingsBackdrop) {
  settingsBackdrop.addEventListener("click", () => setSettingsDrawerOpen(false));
}
window.addEventListener("keydown", (event) => {
  const keyTarget = event.target;
  if (actionDialog.open) return;
  const typing = keyTarget && (keyTarget.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(keyTarget.tagName));
  const settingsOpen = !settingsDrawer.classList.contains("hidden");
  if (!settingsOpen && !typing && event.shiftKey && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    if (currentChatId) summarizeChat(currentChatId);
    return;
  }
  if (event.key === "Escape") {
    if (openChatMenuId) {
      closeChatActionsMenu({ restoreFocus: true });
      return;
    }
    if (activeChangeReview) {
      closeChangeReview();
      return;
    }
    if (userPromptModal && !userPromptModal.classList.contains("hidden")) {
      cancelUserPrompt();
    } else if (telegramSetupModal && !telegramSetupModal.classList.contains("hidden")) {
      setTelegramSetupModalOpen(false);
    } else if (systemPromptModal && !systemPromptModal.classList.contains("hidden")) {
      setSystemPromptModalOpen(false);
    } else if (settingsOpen) {
      setSettingsDrawerOpen(false);
    } else {
      window.SidebarDrawer?.close();
    }
  }
});

// === ask_user modal events ===
if (userPromptSubmitBtn) {
  userPromptSubmitBtn.addEventListener("click", () => {
    const answer = userPromptInput?.value || "";
    submitUserPrompt(answer.trim());
  });
}
if (userPromptCancelBtn) {
  userPromptCancelBtn.addEventListener("click", cancelUserPrompt);
}
if (userPromptInput) {
  userPromptInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      const answer = userPromptInput.value || "";
      submitUserPrompt(answer.trim());
    }
  });
}

// === Telegram account setup events ===
if (telegramAccountSetupBtn) {
  telegramAccountSetupBtn.addEventListener("click", () => setTelegramSetupModalOpen(true));
}
if (telegramAccountDisconnectBtn) {
  telegramAccountDisconnectBtn.addEventListener("click", async () => {
    if (!await askAction({ title: "Отключить Telegram?", description: "Сохранённые данные подключения будут удалены.", confirmLabel: "Отключить", danger: true })) {
      return;
    }
    try {
      const response = await fetch("/api/telegram-account/disconnect", { method: "POST" });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.detail || "Ошибка");
      }
      await refreshTelegramAccountStatus();
    } catch (error) {
      addMessage("system", `Ошибка отключения Telegram: ${error.message}`);
    }
  });
}
if (telegramSetupCloseBtn) {
  telegramSetupCloseBtn.addEventListener("click", () => setTelegramSetupModalOpen(false));
}
if (telegramSetupFinishBtn) {
  telegramSetupFinishBtn.addEventListener("click", () => {
    setTelegramSetupModalOpen(false);
    refreshTelegramAccountStatus();
  });
}

if (telegramSetupForm) {
  telegramSetupForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const apiId = Number(telegramApiIdInput?.value);
    const apiHash = telegramApiHashInput?.value?.trim();
    const phone = telegramPhoneInput?.value?.trim();
    if (!apiId || !apiHash || !phone) {
      showTelegramSetupError(telegramSetupError, "Заполните все поля");
      return;
    }
    try {
      const response = await fetch("/api/telegram-account/start-setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ api_id: apiId, api_hash: apiHash, phone }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.detail || "Ошибка отправки кода");
      }
      showTelegramSetupStep("code");
      setTimeout(() => telegramCodeInput?.focus(), 50);
    } catch (error) {
      showTelegramSetupError(telegramSetupError, error.message);
    }
  });
}

if (telegramCodeForm) {
  telegramCodeForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const code = telegramCodeInput?.value?.trim();
    if (!code) {
      showTelegramSetupError(telegramCodeError, "Введите код");
      return;
    }
    try {
      const response = await fetch("/api/telegram-account/confirm-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.detail || "Ошибка подтверждения кода");
      }
      if (data.needs_2fa) {
        showTelegramSetupStep("2fa");
        setTimeout(() => telegram2faPasswordInput?.focus(), 50);
      } else {
        await saveTelegramSession();
      }
    } catch (error) {
      showTelegramSetupError(telegramCodeError, error.message);
    }
  });
}

if (telegram2faForm) {
  telegram2faForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const password = telegram2faPasswordInput?.value || "";
    try {
      const response = await fetch("/api/telegram-account/confirm-2fa", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.detail || "Ошибка подтверждения 2FA");
      }
      await saveTelegramSession();
    } catch (error) {
      showTelegramSetupError(telegram2faError, error.message);
    }
  });
}

async function saveTelegramSession() {
  try {
    const response = await fetch("/api/telegram-account/save-session", { method: "POST" });
    const data = await response.json();
    if (!response.ok || !data.ok) {
      throw new Error(data.detail || "Ошибка сохранения сессии");
    }
    if (telegramSetupSuccessText) {
      telegramSetupSuccessText.textContent = `Аккаунт подключён: ${data.username ? "@" + data.username : data.phone}`;
    }
    showTelegramSetupStep("success");
  } catch (error) {
    showTelegramSetupError(telegram2faError, error.message);
  }
}
async function startUsualMode(status) {
  if (!status) {
    status = await loadConfigStatus();
  }
  checkForUpdate();
  if (status?.needs_setup) {
    loadingScreen?.classList.remove("hidden");
    setLoadingMode("setup");
    if (startupSubtitle) startupSubtitle.textContent = "Сначала настройте пресет модели";
    loadingStatusText.textContent = "Укажите сервер и модель, чтобы начать работу.";
    return;
  }
  if (startupSubtitle) startupSubtitle.textContent = "Подготавливаю рабочее пространство…";
  loadingStatusText.textContent = "Загружаю список моделей…";
  loadingScreen?.classList.remove("hidden");
  await loadModels();
  loadingStatusText.textContent = "Восстанавливаю чаты и настройки…";
  await loadAsrBackends();
  await loadChats();
  await pollVoiceState();
  await loadToolsCatalog();
  loadingStatusText.textContent = "Подготавливаю инструменты и проверяю сервер…";
  await refreshBackgroundTasks();
  await refreshActivePlan();
  await refreshTelegramAccountStatus();
  renderPresetCards();
  renderToolsList();
  setLoadingMode("launch");
  if (startupSubtitle) startupSubtitle.textContent = "Выберите модель и запустите Jarvis";
  checkLlamaServerUpdate();
  const isOnline = await refreshHealth();
  if (isOnline) {
    await enterMainInterface();
    if (currentChatId) await openChat(currentChatId);
    else clearChatLog();
    runSystemCheck();
  } else {
    loadingScreen?.classList.remove("hidden");
    document.querySelector(".shell")?.classList.add("hidden");
    runSystemCheck();
    loadingStatusText.textContent = "Выберите пресет и запустите llama-server.";
  }
}

if (modelBootRetryBtn) modelBootRetryBtn.addEventListener("click", startModelFromLoadingScreen);
continueWithoutModelSetupBtn?.addEventListener("click", startClientModeWithoutModel);
continueWithoutModelLaunchBtn?.addEventListener("click", startClientModeWithoutModel);
if (modelBootBackBtn) {
  modelBootBackBtn.addEventListener("click", () => {
    modelBootScreen?.classList.add("hidden");
    modelBootScreen?.classList.remove("is-error", "is-ready");
    loadingScreen?.classList.remove("is-model-booting");
    if (loadingStartBtn) loadingStartBtn.disabled = false;
    if (loadingStatusText) loadingStatusText.textContent = "Выберите модель и запустите Jarvis.";
  });
}

if (ttsToggle) {
  ttsToggle.addEventListener("change", () => updateTtsSetting(ttsToggle.checked));
}
if (voiceToggle) {
  voiceToggle.addEventListener("change", () => updateVoiceSetting(voiceToggle.checked));
}
if (voiceAsrSelect) {
  voiceAsrSelect.addEventListener("change", () => updateAsrSetting(voiceAsrSelect.value));
}

messageInput.addEventListener("keydown", (event) => {
  if (event.key !== "Enter" || event.shiftKey) {
    return;
  }
  event.preventDefault();
  if (!isChatBusy()) {
    chatForm.requestSubmit();
  }
});

messageInput.addEventListener("input", autoResizeMessageInput);

setLiveStatus("Готов к работе", false);
syncEmptyChatState();
autoResizeMessageInput();
setSendButtonMode("send");

messageInput.addEventListener("paste", async (event) => {
  const clipboardItems = Array.from(event.clipboardData?.items || []);
  const imageFiles = clipboardItems
    .filter((item) => item.type.startsWith("image/"))
    .map((item) => item.getAsFile())
    .filter(Boolean);

  if (!imageFiles.length) {
    return;
  }

  event.preventDefault();

  try {
    await addClipboardImages(imageFiles);
  } catch (error) {
    addMessage("system", `Ошибка вставки изображения: ${error.message}`);
  }
});
if (pastePreview) {
  pastePreview.addEventListener("click", (event) => {
    const button = event.target.closest("[data-image-index]");
    if (!button) {
      return;
    }

    const index = Number(button.getAttribute("data-image-index"));
    if (Number.isNaN(index)) {
      return;
    }

    pendingImages = pendingImages.filter((_, itemIndex) => itemIndex !== index);
    renderPendingImages();
  });
}

// === Инициализация при загрузке ===
async function initApp() {
  // Visual-test mode: ?vtest renders the shell UI without the backend (for style screenshots).
  const vparams = new URLSearchParams(location.search);
  if (vparams.has("vtest")) {
    loadingScreen?.classList.add("hidden");
    document.querySelector(".shell")?.classList.remove("hidden");
    if (window.SidebarDrawer && window.matchMedia("(max-width: 900px)").matches) return; // drawer closed by default in vtest
    const sidebar = document.querySelector(".sidebar"), overlay = document.getElementById("sidebar-overlay");
    if (vparams.get("open") === "1" && sidebar) {
      sidebar.classList.add("is-open");
      overlay?.classList.remove("hidden");
    }
    return;
  }
  if (phoneMode) {
    await window.JarvisPhone.connect();
    return;
  }
  try {
    if (startupSubtitle) startupSubtitle.textContent = "Запускаю рабочее пространство Jarvis…";
    if (loadingStatusText) loadingStatusText.textContent = "Читаю настройки и ищу пресеты…";
    const status = await loadConfigStatus();
    fillPresetSetupDefaults(status);
    updatePresetFormVisibility();
    loadLocalModels();
    await startUsualMode(status);
  } catch (error) {
    loadingScreen?.classList.remove("hidden");
    document.querySelector(".shell")?.classList.add("hidden");
    setLoadingMode(configCache?.needs_setup ? "setup" : "launch");
    if (startupSubtitle) startupSubtitle.textContent = "Не удалось подготовить Jarvis";
    loadingStatusText.textContent = `Ошибка инициализации: ${error.message}`;
  }
}

initStreamFollow();
initApp();
if (!phoneMode) {
  setInterval(pollVoiceState, 250);
  setInterval(refreshBackgroundTasks, 2000);
}
setInterval(renderChatList, 60000);

// === Responsive sidebar drawer (<=900px): burger toggle, overlay, auto-close ===
(function initSidebarDrawer() {
  const sidebar = document.querySelector(".sidebar");
  const toggleBtn = document.getElementById("sidebar-toggle-btn");
  const overlay = document.getElementById("sidebar-overlay");
  if (!sidebar || !toggleBtn) return;

  const isNarrow = () => window.matchMedia("(max-width: 900px)").matches;

  function setSidebarOpen(open) {
    if (!open) closeChatActionsMenu();
    sidebar.classList.toggle("is-open", open);
    overlay?.classList.toggle("hidden", !open);
    toggleBtn.setAttribute("aria-expanded", String(open));
  }
  const closeSidebar = () => isNarrow() && setSidebarOpen(false);

  window.addEventListener("resize", () => {
    const narrow = isNarrow();
    toggleBtn.classList.toggle("hidden", !narrow);
    if (!narrow) setSidebarOpen(false);
  });

  toggleBtn.classList.toggle("hidden", !isNarrow());
  toggleBtn.setAttribute("aria-expanded", String(sidebar.classList.contains("is-open")));
  toggleBtn.addEventListener("click", (event) => {
    event.stopPropagation();
    setSidebarOpen(!sidebar.classList.contains("is-open"));
  });
  overlay?.addEventListener("click", () => setSidebarOpen(false));

  // Close after picking a chat / using sidebar actions, and on Escape.
  sidebar.addEventListener(
    "click",
    (event) => {
      const target = event.target;
      if (!target.closest(".chat-list-item, .sidebar-new-chat")) return;
      setTimeout(closeSidebar, 160); // let the chat switch animation start first
    },
    true,
  );

  window.SidebarDrawer = { close: closeSidebar };
})();

setInterval(refreshActivePlan, 2000);
