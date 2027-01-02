import {
  BOOKING_TYPES,
  GO_AGAIN_OPTIONS,
  PACKING_CATEGORIES,
  STOP_CATEGORIES,
  TRANSIT_MODES,
  VIBE_TAGS,
  addBooking,
  addHistoryItem,
  addHistoryToTrip,
  addIdea,
  addPackingItem,
  addStop,
  assignIdeaToDay,
  buildBackupPayload,
  collectReferencedPhotoIds,
  createEmptyState,
  createId,
  createSeedState,
  createTrip,
  deleteBooking,
  deleteHistoryItem,
  deleteIdea,
  deletePackingItem,
  deleteStop,
  deleteTrip,
  filterHistory,
  filterIdeas,
  formatDateRange,
  formatDayHeading,
  formatDayPill,
  formatDuration,
  formatMapsLabel,
  formatMoney,
  formatShareSpotSnippet,
  formatTimeRange,
  getDayStats,
  getHistoryCountries,
  getHistorySummary,
  getIdeaCountries,
  getMapsHref,
  getPackingCounts,
  getTripCostTotal,
  getTripDayDates,
  loadStarterPacking,
  markIdeaVisited,
  markStopVisited,
  mergeStates,
  migrateState,
  moveStopToDay,
  moveStopToIdeas,
  normalizeUrl,
  pickRandomIdea,
  reorderStop,
  setActiveTrip,
  setCommuteFromPrev,
  toIsoDate,
  togglePackingItem,
  uncheckAllPacking,
  updateBooking,
  updateHistoryItem,
  updateIdea,
  updateStop,
  updateTrip,
  validateAndNormalizeImport,
} from "./store.js";
import {
  compressImageFile,
  getPhoto,
  getPhotos,
  loadMeta,
  loadState,
  prunePhotos,
  putPhoto,
  putPhotos,
  saveMeta,
  saveState,
} from "./db.js";
import { buildTripDocx } from "./docx.js";
import {
  createCoupleSpace,
  fetchMySpace,
  getSession,
  joinCoupleSpace,
  pullStateFromCloud,
  pushStateToCloud,
  signIn,
  signOut,
  signUp,
  subscribeToSpace,
} from "./sync.js";

// --- Consistent crisp stroke icons (1.9px rounded stroke) ---
const ICONS = {
  walk: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="13" cy="4.5" r="1.5"/><path d="M9 20l2-5 3 2 1 3M11 10l-3 3M11 10l3 2 3-1M11 10l1 5"/></svg>`,
  train: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="14" height="14" rx="3"/><path d="M5 11h14M8 21l2-4M16 21l-2-4M9 14h.01M15 14h.01"/></svg>`,
  drive: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 16l1.5-5.5A2 2 0 0 1 8.4 9h7.2a2 2 0 0 1 1.9 1.5L19 16"/><path d="M3 16h18v3h-2v-1H5v1H3v-3Z"/><circle cx="7.5" cy="13.5" r=".7" fill="currentColor"/><circle cx="16.5" cy="13.5" r=".7" fill="currentColor"/></svg>`,
  bus: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="13" rx="2"/><path d="M4 11h16M7 20v-3M17 20v-3M8 14h.01M16 14h.01"/></svg>`,
  bike: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="16" r="3.5"/><circle cx="18" cy="16" r="3.5"/><path d="M6 16l4-7h5l3 7M10 9l2 7h6"/></svg>`,
  ferry: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 17l2-5h12l2 5"/><path d="M8 12V7h8v5"/><path d="M3 20c2 0 2-1.5 4.5-1.5S10 20 12 20s2-1.5 4.5-1.5S19 20 21 20"/></svg>`,
  plus: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  edit: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  trash: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/></svg>`,
  up: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 15-6-6-6 6"/></svg>`,
  down: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`,
  grip: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/></svg>`,
  pin: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s7-6.2 7-12a7 7 0 0 0-14 0c0 5.8 7 12 7 12Z"/><circle cx="12" cy="10" r="2.5"/></svg>`,
  copy: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  check: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10"/></svg>`,
  shuffle: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m18 4 3 3-3 3M18 14l3 3-3 3"/><path d="M3 7h4c3 0 4 10 8 10h6M3 17h4c1.2 0 2.1-.9 2.9-2.2M14.1 9.2C14.9 7.9 15.8 7 17 7h4"/></svg>`,
  share: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/><path d="M16 6l-4-4-4 4M12 2v13"/></svg>`,
  star: `<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 3.2 2.65 5.37 5.93.86-4.29 4.18 1.01 5.9L12 16.72l-5.3 2.79 1.01-5.9-4.29-4.18 5.93-.86L12 3.2Z"/></svg>`,
  checkCircle: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12 2.4 2.4 4.8-5"/></svg>`,
  search: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>`,
  external: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5"/></svg>`,
};

// --- Runtime UI State ---
let state = createEmptyState();
const photoCache = new Map(); // photoId -> dataUrl
let activeTab = "itinerary";
let activeDayJump = "";
let editingCommuteKey = null; // `${dayDate}::${stopId}`
let editingTripId = null;
let tripCoverDraft = null;
let pendingPhotos = new Map(); // tempPhotoId -> dataUrl for unsaved drafts
let stopDialogCtx = null; // { mode: 'add'|'edit', dayDate, stopId, category, photos }
let ideaDialogCtx = null; // { mode: 'add'|'edit', ideaId, category }
let bookingDialogCtx = null; // { mode: 'add'|'edit', bookingId, type }
let reviewDialogCtx = null; // { mode: 'add'|'edit', source, tripId, dayDate, stopId, ideaId, historyId, category, rating, goAgain, vibeTags, photos }
let pickerCtx = { ideaId: null };
let ideaFilters = { country: "All", category: "All" };
let historyFilters = { country: "All", category: "All", ratingFilter: "All", query: "" };
let lightboxCtx = { photos: [], index: 0 };
let dragCtx = null; // { dayDate, stopId }
let dayObserver = null;
let toastTimer = null;

// --- Couple Sync Runtime State ---
const SYNC_META_KEY = "syncMeta";
let syncMeta = {
  spaceId: "",
  spaceName: "",
  inviteCode: "",
  lastRevision: 1,
  dirty: false,
  uploadedPhotoIds: [],
};
let syncUser = null;
let syncPhase = "idle"; // idle | syncing | synced | offline | error
let syncAuthMode = "signin"; // signin | signup
let syncDialogNotice = null; // { kind: 'error'|'ok'|'info', text }
let syncUnsub = null;
let syncDebounceTimer = null;
let syncInFlight = false;

// --- Helpers ---
function esc(str) {
  return String(str ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function getActiveTrip() {
  if (!state.trips.length) return null;
  return state.trips.find((t) => t.id === state.activeTripId) || state.trips[0];
}

function resolvePhotoSrc(photo) {
  if (!photo) return "";
  if (photo.kind === "url") return normalizeUrl(photo.src);
  if (photo.kind === "local") return photoCache.get(photo.src) || pendingPhotos.get(photo.src) || "";
  return "";
}

function catPillClass(category) {
  const key = String(category || "").toLowerCase();
  if (key === "food") return "pill-food";
  if (key === "sightseeing") return "pill-sightseeing";
  if (key === "stay") return "pill-stay";
  if (key === "shopping") return "pill-shopping";
  if (key === "activity") return "pill-activity";
  if (key === "transit") return "pill-transit";
  if (key === "flight") return "pill-flight";
  if (key === "ticket") return "pill-ticket";
  return "pill-transit";
}

function verdictPillClass(verdict) {
  if (verdict === "Definitely") return "pill-verdict-definitely";
  if (verdict === "Maybe") return "pill-verdict-maybe";
  return "pill-verdict-once";
}

function getHistoryEntryById(id) {
  if (!id || !Array.isArray(state.history)) return null;
  return state.history.find((h) => h.id === id) || null;
}

function showToast(message) {
  const el = document.getElementById("toast");
  if (!el) return;
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.hidden = true;
  }, 2600);
}

async function persist(nextState, { skipSync = false } = {}) {
  state = nextState;
  try {
    await saveState(state);
  } catch (err) {
    console.error("Failed to save state:", err);
    showToast("Could not save changes locally.");
  }
  if (!skipSync && syncMeta.spaceId) {
    syncMeta.dirty = true;
    await saveSyncMeta();
    updateSyncIndicators();
    scheduleCloudPush();
  }
}

async function saveSyncMeta() {
  try {
    await saveMeta(SYNC_META_KEY, syncMeta);
  } catch {
    // Non-fatal: app stays usable locally.
  }
}

function getUploadedPhotoSet() {
  return new Set(Array.isArray(syncMeta.uploadedPhotoIds) ? syncMeta.uploadedPhotoIds : []);
}

function updateSyncIndicators() {
  const dot = document.getElementById("sync-dot");
  const desc = document.getElementById("settings-sync-desc");
  const online = navigator.onLine !== false;
  if (dot) {
    dot.classList.remove("is-synced", "is-dirty", "is-offline");
    if (syncMeta.spaceId) {
      if (!online) dot.classList.add("is-offline");
      else if (syncMeta.dirty) dot.classList.add("is-dirty");
      else if (syncPhase === "synced") dot.classList.add("is-synced");
    }
  }
  if (desc) {
    if (syncMeta.spaceId) {
      desc.textContent = !online
        ? `Offline · "${syncMeta.spaceName || "Shared space"}" will sync when back online.`
        : syncMeta.dirty
          ? `Pending changes · "${syncMeta.spaceName || "Shared space"}"`
          : `Connected to "${syncMeta.spaceName || "Shared space"}" · Live`;
    } else if (syncUser) {
      desc.textContent = `Signed in as ${syncUser.email}. Create or join a shared space.`;
    } else {
      desc.textContent = "Share trips, photos, and history live with your partner.";
    }
  }
}

function scheduleCloudPush() {
  if (!syncMeta.spaceId || navigator.onLine === false) return;
  clearTimeout(syncDebounceTimer);
  syncDebounceTimer = setTimeout(() => {
    flushCloudPush().catch(() => {});
  }, 600);
}

async function applyDownloadedPhotos(downloaded) {
  const entries = Object.entries(downloaded || {});
  if (!entries.length) return;
  await putPhotos(downloaded);
  for (const [id, dataUrl] of entries) photoCache.set(id, dataUrl);
}

async function flushCloudPush() {
  if (!syncMeta.spaceId || !syncUser || syncInFlight || navigator.onLine === false) return;
  syncInFlight = true;
  syncPhase = "syncing";
  updateSyncIndicators();
  try {
    const uploadedSet = getUploadedPhotoSet();
    const res = await pushStateToCloud({
      spaceId: syncMeta.spaceId,
      state,
      lastRevision: syncMeta.lastRevision,
      getLocalPhotoFn: async (id) => photoCache.get(id) || (await getPhoto(id)),
      hasLocalPhotoFn: (id) => photoCache.has(id),
      uploadedSet,
    });
    await applyDownloadedPhotos(res.downloadedPhotos);
    syncMeta = {
      ...syncMeta,
      lastRevision: res.revision,
      dirty: false,
      uploadedPhotoIds: Array.from(uploadedSet),
    };
    await saveSyncMeta();
    if (res.merged && res.state) {
      state = migrateState(res.state);
      await saveState(state);
      await hydratePhotosForState(state);
      renderApp();
      showToast("Merged partner's changes.");
    }
    syncPhase = "synced";
  } catch (err) {
    console.warn("Cloud push deferred:", err);
    syncPhase = navigator.onLine === false ? "offline" : "error";
  } finally {
    syncInFlight = false;
    updateSyncIndicators();
    if (document.getElementById("sync-dialog")?.open) renderSyncDialog();
  }
}

async function pullFromCloud({ quiet = false } = {}) {
  if (!syncMeta.spaceId || !syncUser || syncInFlight || navigator.onLine === false) return;
  syncInFlight = true;
  syncPhase = "syncing";
  updateSyncIndicators();
  try {
    const uploadedSet = getUploadedPhotoSet();
    const res = await pullStateFromCloud({
      spaceId: syncMeta.spaceId,
      localState: state,
      dirty: Boolean(syncMeta.dirty),
      getLocalPhotoFn: async (id) => photoCache.get(id) || (await getPhoto(id)),
      hasLocalPhotoFn: (id) => photoCache.has(id),
      uploadedSet,
    });
    await applyDownloadedPhotos(res.downloadedPhotos);
    const nextState = migrateState(res.state);
    const changed = JSON.stringify(nextState) !== JSON.stringify(state);
    syncMeta = {
      ...syncMeta,
      lastRevision: res.revision,
      dirty: false,
      uploadedPhotoIds: Array.from(uploadedSet),
    };
    await saveSyncMeta();
    if (changed) {
      state = nextState;
      await saveState(state);
      await hydratePhotosForState(state);
      renderApp();
      if (!quiet) showToast(res.merged ? "Synced & merged updates." : "Synced partner's update.");
    }
    syncPhase = "synced";
  } catch (err) {
    console.warn("Cloud pull failed:", err);
    syncPhase = navigator.onLine === false ? "offline" : "error";
    if (!quiet) syncDialogNotice = { kind: "error", text: err.message || "Could not sync right now." };
  } finally {
    syncInFlight = false;
    updateSyncIndicators();
    if (document.getElementById("sync-dialog")?.open) renderSyncDialog();
  }
}

async function startRealtimeSubscription() {
  if (syncUnsub) {
    syncUnsub();
    syncUnsub = null;
  }
  if (!syncMeta.spaceId || !syncUser || navigator.onLine === false) return;
  try {
    syncUnsub = await subscribeToSpace(syncMeta.spaceId, (payload) => {
      const incomingRev = Number(payload?.new?.revision || 0);
      if (incomingRev > Number(syncMeta.lastRevision || 0)) {
        pullFromCloud({ quiet: false });
      }
    });
  } catch (err) {
    console.warn("Realtime subscription skipped:", err);
  }
}

async function connectSpace(space) {
  syncMeta = {
    spaceId: space.id,
    spaceName: space.name,
    inviteCode: space.inviteCode,
    lastRevision: 1,
    dirty: false,
    uploadedPhotoIds: [],
  };
  await saveSyncMeta();
  await pullFromCloud({ quiet: true });
  await startRealtimeSubscription();
  updateSyncIndicators();
}

async function refreshSyncSession({ quiet = true } = {}) {
  if (navigator.onLine === false) {
    syncPhase = "offline";
    updateSyncIndicators();
    return;
  }
  const prevUserId = syncUser?.id || "";
  const prevSpaceId = syncMeta.spaceId || "";
  try {
    const session = await getSession();
    syncUser = session?.user || null;
    if (!syncUser) {
      if (syncUnsub) {
        syncUnsub();
        syncUnsub = null;
      }
      syncPhase = "idle";
      updateSyncIndicators();
      return;
    }
    const space = await fetchMySpace();
    if (space) {
      const changedSpace = syncMeta.spaceId !== space.id;
      syncMeta = {
        ...syncMeta,
        spaceId: space.id,
        spaceName: space.name,
        inviteCode: space.inviteCode,
        lastRevision: changedSpace ? 1 : syncMeta.lastRevision,
      };
      await saveSyncMeta();
      await pullFromCloud({ quiet });
      await startRealtimeSubscription();
    } else {
      syncMeta = { ...syncMeta, spaceId: "", spaceName: "", inviteCode: "" };
      await saveSyncMeta();
    }
  } catch (err) {
    if (!quiet) syncDialogNotice = { kind: "error", text: err.message || "Could not connect to Supabase." };
  } finally {
    const changedUser = (syncUser?.id || "") !== prevUserId;
    const changedSpace = (syncMeta.spaceId || "") !== prevSpaceId;
    updateSyncIndicators();
    if (document.getElementById("sync-dialog")?.open && (changedUser || changedSpace || !quiet)) {
      renderSyncDialog();
    }
  }
}

function renderSyncDialog() {
  const body = document.getElementById("sync-dialog-body");
  if (!body) return;
  const online = navigator.onLine !== false;
  const noticeHtml = syncDialogNotice
    ? `<p class="sync-notice ${syncDialogNotice.kind === "error" ? "is-error" : syncDialogNotice.kind === "ok" ? "is-ok" : ""}">${esc(syncDialogNotice.text)}</p>`
    : "";

  if (!online && !syncUser && !syncMeta.spaceId) {
    body.innerHTML = `
      <p class="sync-notice is-error">You're offline. All trips, photos, and history stay saved locally—sign in once you're back online.</p>
    `;
    return;
  }

  if (syncUser && syncMeta.spaceId) {
    const pillLabel = !online
      ? "Offline · saved locally"
      : syncPhase === "syncing"
        ? "Syncing…"
        : syncMeta.dirty
          ? "Pending sync"
          : "Synced · Live";
    body.innerHTML = `
      ${noticeHtml}
      <div class="sync-space-card">
        <div class="sync-space-head">
          <h3 class="sync-space-name">${esc(syncMeta.spaceName || "Our Trips")}</h3>
          <span class="status-pill${!online || syncMeta.dirty ? " is-offline" : ""}">${esc(pillLabel)}</span>
        </div>
        <div class="field">
          <span class="field-label">Invite code (share with your partner)</span>
          <div class="code-row">
            <code class="booking-code">${esc(syncMeta.inviteCode || "—")}</code>
            <button type="button" class="btn btn-secondary btn-sm" data-sync-action="copy-invite" data-code="${esc(syncMeta.inviteCode || "")}">${ICONS.copy}<span>Copy</span></button>
          </div>
        </div>
        <p class="sync-muted">Signed in as ${esc(syncUser.email || "")}. Edits sync live and queue automatically when offline.</p>
      </div>
      <div class="sync-actions-row">
        <button type="button" class="btn btn-primary" data-sync-action="sync-now" ${!online || syncInFlight ? "disabled" : ""}>Sync now</button>
        <button type="button" class="btn btn-danger-quiet" data-sync-action="sign-out">Sign out</button>
      </div>
    `;
    return;
  }

  if (syncUser) {
    body.innerHTML = `
      ${noticeHtml}
      <p class="sync-muted" style="margin-top:0;margin-bottom:12px">Signed in as <strong>${esc(syncUser.email || "")}</strong>.</p>
      <div class="sync-section">
        <h3 class="sync-section-title">Create a shared space</h3>
        <form data-sync-create-space-form class="form-stack">
          <div class="field">
            <label for="sync-space-name-input">Space name</label>
            <input id="sync-space-name-input" type="text" maxlength="80" value="Our Trips" required placeholder="e.g., Alex & Maya Trips" />
          </div>
          <button type="submit" class="btn btn-primary" ${!online ? "disabled" : ""}>Create space &amp; get invite code</button>
        </form>
      </div>
      <div class="sync-section">
        <h3 class="sync-section-title">Join your partner's space</h3>
        <form data-sync-join-space-form class="form-stack">
          <div class="field">
            <label for="sync-invite-input">Invite code</label>
            <input id="sync-invite-input" type="text" maxlength="32" required placeholder="ROAM-XXXXXXXX" autocomplete="off" />
          </div>
          <button type="submit" class="btn btn-secondary" ${!online ? "disabled" : ""}>Join shared space</button>
        </form>
      </div>
      <div class="sync-section">
        <button type="button" class="btn btn-quiet" data-sync-action="sign-out">Sign out</button>
      </div>
    `;
    return;
  }

  body.innerHTML = `
    ${noticeHtml}
    <div class="sync-mode-tabs" role="tablist" aria-label="Account mode">
      <button type="button" class="sync-mode-btn${syncAuthMode === "signin" ? " is-active" : ""}" data-sync-mode="signin">Sign in</button>
      <button type="button" class="sync-mode-btn${syncAuthMode === "signup" ? " is-active" : ""}" data-sync-mode="signup">Create account</button>
    </div>
    <form data-sync-auth-form class="form-stack">
      <div class="field">
        <label for="sync-email-input">Email</label>
        <input id="sync-email-input" type="email" required autocomplete="email" placeholder="you@example.com" />
      </div>
      <div class="field">
        <label for="sync-password-input">Password</label>
        <input id="sync-password-input" type="password" required minlength="6" autocomplete="${syncAuthMode === "signin" ? "current-password" : "new-password"}" placeholder="At least 6 characters" />
      </div>
      <button type="submit" class="btn btn-primary" ${!online ? "disabled" : ""}>${syncAuthMode === "signin" ? "Sign in" : "Create account"}</button>
    </form>
    <p class="sync-muted">Offline-first: Roam always saves to your device first. Connecting Supabase syncs trips, photos, and History between you and your partner.</p>
  `;
}

async function openSyncDialog() {
  syncDialogNotice = null;
  renderSyncDialog();
  openDialog("sync-dialog");
  if (navigator.onLine !== false && !syncUser) {
    await refreshSyncSession({ quiet: true });
  }
}

async function hydratePhotosForState(targetState) {
  const needed = Array.from(collectReferencedPhotoIds(targetState)).filter((id) => !photoCache.has(id));
  if (!needed.length) return;
  try {
    const loaded = await getPhotos(needed);
    for (const [id, dataUrl] of Object.entries(loaded)) {
      photoCache.set(id, dataUrl);
    }
  } catch (err) {
    console.error("Failed to load photos:", err);
  }
}

function openDialog(id) {
  const dlg = document.getElementById(id);
  if (dlg && !dlg.open) dlg.showModal();
}

function closeDialog(id) {
  const dlg = document.getElementById(id);
  if (dlg && dlg.open) dlg.close();
}

// --- Rendering ---
function renderHeader() {
  const trip = getActiveTrip();
  const titleEl = document.getElementById("header-trip-title");
  const metaEl = document.getElementById("header-trip-meta");
  const sampleBanner = document.getElementById("sample-banner");
  const coverWrap = document.getElementById("trip-cover-wrap");
  const coverImg = document.getElementById("trip-cover-img");

  if (!trip) {
    titleEl.textContent = "Roam";
    metaEl.textContent = "No trips yet";
    sampleBanner.hidden = true;
    coverWrap.hidden = true;
    return;
  }

  titleEl.textContent = trip.title;
  const totalCost = getTripCostTotal(trip);
  const range = formatDateRange(trip.startDate, trip.endDate);
  metaEl.textContent = totalCost > 0 ? `${range} · ${formatMoney(totalCost, trip.currency)}` : range;
  sampleBanner.hidden = !trip.isSample;

  const coverSrc = trip.cover ? resolvePhotoSrc(trip.cover) : "";
  if (activeTab === "itinerary" && coverSrc) {
    coverImg.src = coverSrc;
    coverImg.alt = `${trip.title} cover`;
    coverWrap.hidden = false;
  } else {
    coverWrap.hidden = true;
  }
}

function renderTabButtons() {
  document.querySelectorAll("[data-tab]").forEach((btn) => {
    const isMatch = btn.dataset.tab === activeTab;
    btn.classList.toggle("is-active", isMatch);
    btn.setAttribute("aria-current", isMatch ? "page" : "false");
  });
}

function renderDayJumpBar(trip) {
  const bar = document.getElementById("day-jump-bar");
  if (!trip || activeTab !== "itinerary") {
    bar.hidden = true;
    bar.innerHTML = "";
    return;
  }
  const days = getTripDayDates(trip.startDate, trip.endDate);
  if (days.length <= 1) {
    bar.hidden = true;
    bar.innerHTML = "";
    return;
  }
  if (!activeDayJump || !days.includes(activeDayJump)) {
    activeDayJump = days[0];
  }
  bar.hidden = false;
  bar.innerHTML = days
    .map((dayDate, idx) => {
      const pill = formatDayPill(dayDate, idx);
      const isActive = dayDate === activeDayJump;
      return `
        <button type="button" class="day-pill${isActive ? " is-active" : ""}" data-jump-day="${esc(dayDate)}">
          <span class="day-pill-title">${esc(pill.title)}</span>
          <span class="day-pill-sub">${esc(pill.sub)}</span>
        </button>
      `;
    })
    .join("");
}

function renderNoTripEmptyState(panel) {
  panel.innerHTML = `
    <div class="empty-state">
      <h3>Start your next trip</h3>
      <p>Organize days, timings, commute legs, photos, bookings, and packing offline in one calm place.</p>
      <div class="empty-actions">
        <button type="button" class="btn btn-primary" data-action="open-new-trip">New trip</button>
        <button type="button" class="btn btn-secondary" data-action="load-sample">Load Kyoto sample</button>
      </div>
    </div>
  `;
}

function renderCommuteConnector(dayDate, stop) {
  const key = `${dayDate}::${stop.id}`;
  const isEditing = editingCommuteKey === key;
  const commute = stop.commuteFromPrev;
  const modeInfo = commute ? TRANSIT_MODES.find((m) => m.id === commute.mode) || TRANSIT_MODES[0] : null;

  let content = "";
  if (isEditing) {
    const currentMode = commute ? commute.mode : "walk";
    const currentMin = commute ? commute.minutes : 15;
    const currentNote = commute ? commute.note : "";
    content = `
      <form class="commute-editor" data-commute-form data-day="${esc(dayDate)}" data-stop-id="${esc(stop.id)}">
        <div class="pill-picker" role="group" aria-label="Transit mode">
          ${TRANSIT_MODES.map(
            (m) => `
              <button type="button" class="choice-pill${m.id === currentMode ? " is-selected" : ""}" data-commute-mode="${m.id}">
                ${ICONS[m.id] || ""}<span>${esc(m.label)}</span>
              </button>
            `
          ).join("")}
        </div>
        <div class="commute-editor-row">
          <input type="number" name="minutes" min="0" max="1440" inputmode="numeric" value="${esc(currentMin)}" placeholder="Min" aria-label="Minutes" />
          <input type="text" name="note" maxlength="120" value="${esc(currentNote)}" placeholder="Optional note (e.g., Exit B, JR Line)" aria-label="Transit note" />
        </div>
        <input type="hidden" name="mode" value="${esc(currentMode)}" />
        <div class="commute-editor-actions">
          <button type="button" class="btn btn-danger-quiet btn-sm" data-action="clear-commute" data-day="${esc(dayDate)}" data-stop-id="${esc(stop.id)}">Clear</button>
          <div class="footer-end">
            <button type="button" class="btn btn-quiet btn-sm" data-action="cancel-commute">Cancel</button>
            <button type="submit" class="btn btn-primary btn-sm">Save</button>
          </div>
        </div>
      </form>
    `;
  } else if (commute) {
    const label = `${formatDuration(commute.minutes)} ${modeInfo.label}`;
    content = `
      <button type="button" class="commute-btn" data-action="edit-commute" data-day="${esc(dayDate)}" data-stop-id="${esc(stop.id)}" aria-label="Edit transit time">
        ${ICONS[modeInfo.id] || ""}
        <span>${esc(label)}</span>
        ${commute.note ? `<span class="commute-note-sep">·</span><span>${esc(commute.note)}</span>` : ""}
      </button>
    `;
  } else {
    content = `
      <button type="button" class="commute-btn is-empty" data-action="edit-commute" data-day="${esc(dayDate)}" data-stop-id="${esc(stop.id)}">
        ${ICONS.plus}<span>Add transit time</span>
      </button>
    `;
  }

  return `
    <div class="commute-item">
      <div class="commute-spine" aria-hidden="true"></div>
      <div class="commute-cell">${content}</div>
    </div>
  `;
}

function renderItinerary(trip, panel) {
  const days = getTripDayDates(trip.startDate, trip.endDate);
  if (!days.length) {
    panel.innerHTML = `<div class="empty-state"><h3>Check trip dates</h3><p>Edit this trip to set a valid start and end date.</p></div>`;
    return;
  }

  panel.innerHTML = days
    .map((dayDate, dayIdx) => {
      const stops = trip.stopsByDay[dayDate] || [];
      const stats = getDayStats(trip, dayDate);
      const summaryParts = [
        `${stats.stopCount} ${stats.stopCount === 1 ? "stop" : "stops"}`,
      ];
      if (stats.transitMinutes > 0) summaryParts.push(`${formatDuration(stats.transitMinutes)} total transit`);
      if (stats.costTotal > 0) summaryParts.push(formatMoney(stats.costTotal, trip.currency));

      const daySelectOptions = days
        .map((d, i) => {
          const p = formatDayPill(d, i);
          return `<option value="${esc(d)}"${d === dayDate ? " selected" : ""}>${esc(p.title)} · ${esc(p.sub)}</option>`;
        })
        .join("");

      const stopsHtml = stops.length
        ? stops
            .map((stop, idx) => {
              const isFirst = idx === 0;
              const isLast = idx === stops.length - 1;
              const isOnly = stops.length === 1;
              const timeStr = formatTimeRange(stop.startTime, stop.endTime);
              const mapsHref = stop.address ? getMapsHref(stop.address) : "";
              const resolvedPhotos = (stop.photos || [])
                .map((p) => ({ id: p.id, src: resolvePhotoSrc(p) }))
                .filter((p) => p.src);

              const itemClasses = [
                "timeline-item",
                isFirst ? "is-first" : "",
                isLast ? "is-last" : "",
                isOnly ? "is-only" : "",
              ]
                .filter(Boolean)
                .join(" ");

              const connector = idx > 0 ? renderCommuteConnector(dayDate, stop) : "";

              return `
                ${connector}
                <div class="${itemClasses}">
                  <div class="timeline-gutter" aria-hidden="true">
                    <span class="pin-badge">${idx + 1}</span>
                  </div>
                  <article class="stop-card" draggable="true" data-day="${esc(dayDate)}" data-stop-id="${esc(stop.id)}" data-index="${idx}">
                    <div class="stop-card-top">
                      <div class="stop-main">
                        ${
                          timeStr || stop.category || (stop.cost !== null && stop.cost > 0)
                            ? `<div class="stop-meta-row">
                                ${timeStr ? `<span class="stop-time">${esc(timeStr)}</span>` : ""}
                                ${stop.category ? `<span class="pill ${catPillClass(stop.category)}">${esc(stop.category)}</span>` : ""}
                                ${stop.cost !== null && stop.cost > 0 ? `<span class="stop-cost">${esc(formatMoney(stop.cost, trip.currency))}</span>` : ""}
                              </div>`
                            : ""
                        }
                        <h3 class="stop-name">${esc(stop.name)}</h3>
                        ${stop.notes ? `<p class="stop-notes">${esc(stop.notes)}</p>` : ""}
                        ${
                          mapsHref
                            ? `<a class="stop-address-link" href="${esc(mapsHref)}" target="_blank" rel="noopener noreferrer" title="${esc(stop.address)}">
                                ${ICONS.pin}<span>${esc(formatMapsLabel(stop.address))}</span>
                              </a>`
                            : ""
                        }
                      </div>
                      <div class="stop-actions">
                        <span class="icon-btn drag-handle" title="Drag to reorder" aria-hidden="true">${ICONS.grip}</span>
                        <button type="button" class="icon-btn" data-action="move-stop-up" data-day="${esc(dayDate)}" data-stop-id="${esc(stop.id)}" aria-label="Move stop up" ${isFirst ? "disabled" : ""}>${ICONS.up}</button>
                        <button type="button" class="icon-btn" data-action="move-stop-down" data-day="${esc(dayDate)}" data-stop-id="${esc(stop.id)}" aria-label="Move stop down" ${isLast ? "disabled" : ""}>${ICONS.down}</button>
                        <button type="button" class="icon-btn" data-action="edit-stop" data-day="${esc(dayDate)}" data-stop-id="${esc(stop.id)}" aria-label="Edit stop">${ICONS.edit}</button>
                      </div>
                    </div>
                    ${
                      resolvedPhotos.length
                        ? `<div class="stop-thumbs">
                            ${resolvedPhotos
                              .map(
                                (ph, phIdx) => `
                                  <button type="button" class="thumb-btn" data-action="open-lightbox" data-day="${esc(dayDate)}" data-stop-id="${esc(stop.id)}" data-photo-index="${phIdx}" aria-label="View photo ${phIdx + 1} of ${esc(stop.name)}">
                                    <img src="${esc(ph.src)}" alt="${esc(stop.name)}" loading="lazy" />
                                  </button>
                                `
                              )
                              .join("")}
                          </div>`
                        : ""
                    }
                    ${
                      (() => {
                        const hist = stop.historyId ? getHistoryEntryById(stop.historyId) : null;
                        const visitedLabel = hist
                          ? `${ICONS.star}<span>${hist.rating}/5</span>`
                          : `${ICONS.checkCircle}<span>Visited</span>`;
                        return `<div class="stop-card-footer">
                            <div class="footer-start">
                              ${
                                days.length > 1
                                  ? `<select class="stop-move-select" data-move-day-select data-from-day="${esc(dayDate)}" data-stop-id="${esc(stop.id)}" aria-label="Move stop to another day">
                                      ${daySelectOptions}
                                    </select>`
                                  : ""
                              }
                            </div>
                            <div class="footer-end">
                              <button type="button" class="btn ${hist ? "btn-secondary" : "btn-quiet"} btn-sm idea-visited-btn" data-action="mark-stop-visited" data-day="${esc(dayDate)}" data-stop-id="${esc(stop.id)}">
                                ${visitedLabel}
                              </button>
                              <button type="button" class="btn btn-quiet btn-sm" data-action="edit-stop" data-day="${esc(dayDate)}" data-stop-id="${esc(stop.id)}">Details</button>
                            </div>
                          </div>`;
                      })()
                    }
                  </article>
                </div>
              `;
            })
            .join("")
        : `<div class="day-empty-box"><span>No stops planned yet for this day.</span></div>`;

      return `
        <section class="day-section" id="day-${esc(dayDate)}" data-day-section="${esc(dayDate)}">
          <div class="day-header">
            <div>
              <h2 class="day-heading">${esc(formatDayHeading(dayDate, dayIdx))}</h2>
              <p class="day-summary">${esc(summaryParts.join(" · "))}</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" data-action="add-stop" data-day="${esc(dayDate)}">
              ${ICONS.plus}<span>Add stop</span>
            </button>
          </div>
          <div class="timeline">${stopsHtml}</div>
          ${
            stops.length
              ? `<div class="day-add-row">
                  <button type="button" class="add-stop-inline" data-action="add-stop" data-day="${esc(dayDate)}">
                    ${ICONS.plus}<span>Add a place to Day ${dayIdx + 1}</span>
                  </button>
                </div>`
              : ""
          }
        </section>
      `;
    })
    .join("");

  setupDayScrollObserver();
}

function renderIdeas(trip, panel) {
  const days = getTripDayDates(trip.startDate, trip.endDate);
  const allIdeas = trip.ideas || [];
  const countries = getIdeaCountries(trip);
  if (ideaFilters.country !== "All" && !countries.some((c) => c.toLowerCase() === ideaFilters.country.toLowerCase())) {
    ideaFilters.country = "All";
  }
  const filtered = filterIdeas(trip, ideaFilters);
  const unvisitedCount = filtered.filter((i) => !i.visited).length;

  const countryBarHtml = countries.length
    ? `<div class="filter-bar" role="group" aria-label="Filter ideas by country">
        ${["All", ...countries]
          .map(
            (c) =>
              `<button type="button" class="filter-pill${ideaFilters.country.toLowerCase() === c.toLowerCase() ? " is-active" : ""}" data-idea-country-filter="${esc(c)}">${esc(c)}</button>`
          )
          .join("")}
      </div>`
    : "";

  const categoryBarHtml = allIdeas.length
    ? `<div class="filter-row-compact">
        <select class="filter-select" data-idea-category-filter aria-label="Filter ideas by category">
          <option value="All"${ideaFilters.category === "All" ? " selected" : ""}>All categories</option>
          ${STOP_CATEGORIES.map((c) => `<option value="${esc(c)}"${ideaFilters.category === c ? " selected" : ""}>${esc(c)}</option>`).join("")}
        </select>
        ${
          ideaFilters.country !== "All" || ideaFilters.category !== "All"
            ? `<button type="button" class="btn btn-quiet btn-sm" data-action="reset-idea-filters">Reset</button>`
            : ""
        }
      </div>`
    : "";

  const listHtml = filtered.length
    ? `<div class="card-list">
        ${filtered
          .map((idea) => {
            const mapsHref = idea.address ? getMapsHref(idea.address) : "";
            const hist = idea.historyId ? getHistoryEntryById(idea.historyId) : null;
            const dayOptions = days
              .map((d, i) => {
                const p = formatDayPill(d, i);
                return `<option value="${esc(d)}">${esc(p.title)} · ${esc(p.sub)}</option>`;
              })
              .join("");
            return `
              <article class="item-card" data-idea-id="${esc(idea.id)}">
                <div class="item-card-head">
                  <div class="stop-main">
                    <div class="stop-meta-row">
                      ${idea.country ? `<span class="pill pill-country">${esc(idea.country)}</span>` : ""}
                      ${idea.category ? `<span class="pill ${catPillClass(idea.category)}">${esc(idea.category)}</span>` : ""}
                      ${idea.visited ? `<span class="pill pill-visited">${hist ? `Visited · ${hist.rating}/5` : "Visited"}</span>` : ""}
                      ${idea.cost !== null && idea.cost > 0 ? `<span class="stop-cost">${esc(formatMoney(idea.cost, trip.currency))}</span>` : ""}
                    </div>
                    <h3 class="item-card-title">${esc(idea.name)}</h3>
                    ${idea.notes ? `<p class="stop-notes">${esc(idea.notes)}</p>` : ""}
                    ${
                      mapsHref
                        ? `<a class="stop-address-link" href="${esc(mapsHref)}" target="_blank" rel="noopener noreferrer" title="${esc(idea.address)}">${ICONS.pin}<span>${esc(formatMapsLabel(idea.address))}</span></a>`
                        : ""
                    }
                  </div>
                  <div class="stop-actions">
                    <button type="button" class="icon-btn" data-action="share-idea" data-idea-id="${esc(idea.id)}" aria-label="Copy share snippet">${ICONS.share}</button>
                    <button type="button" class="icon-btn" data-action="edit-idea" data-idea-id="${esc(idea.id)}" aria-label="Edit idea">${ICONS.edit}</button>
                    <button type="button" class="icon-btn" data-action="delete-idea" data-idea-id="${esc(idea.id)}" aria-label="Delete idea">${ICONS.trash}</button>
                  </div>
                </div>
                <div class="assign-row">
                  ${
                    days.length
                      ? `<select data-assign-day-select="${esc(idea.id)}" aria-label="Choose day">${dayOptions}</select>
                         <button type="button" class="btn btn-primary btn-sm" data-action="assign-idea" data-idea-id="${esc(idea.id)}">Assign to day</button>`
                      : ""
                  }
                  <button type="button" class="btn ${idea.visited ? "btn-secondary" : "btn-quiet"} btn-sm idea-visited-btn" data-action="mark-idea-visited" data-idea-id="${esc(idea.id)}">
                    ${idea.visited ? `${ICONS.star}<span>Review</span>` : `${ICONS.checkCircle}<span>Visited</span>`}
                  </button>
                </div>
              </article>
            `;
          })
          .join("")}
      </div>`
    : allIdeas.length
      ? `<div class="empty-state">
          <h3>No matching ideas</h3>
          <p>Try clearing your country or category filter.</p>
          <div class="empty-actions">
            <button type="button" class="btn btn-secondary" data-action="reset-idea-filters">Show all ideas</button>
          </div>
        </div>`
      : `<div class="empty-state">
          <h3>Save spots for later</h3>
          <p>Drop cafés, viewpoints, and shops here before assigning them to a specific day.</p>
        </div>`;

  panel.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title">Ideas</h2>
        <p class="section-subtitle">${filtered.length} shown · ${unvisitedCount} unvisited</p>
      </div>
      <div class="header-actions">
        <button type="button" class="btn btn-primary btn-sm" data-action="pick-random-idea" ${unvisitedCount === 0 ? "disabled" : ""}>
          ${ICONS.shuffle}<span>Pick a Spot</span>
        </button>
        <button type="button" class="btn btn-secondary btn-sm" data-action="open-add-idea">
          ${ICONS.plus}<span>Add details</span>
        </button>
      </div>
    </div>
    ${countryBarHtml}
    ${categoryBarHtml}
    <form class="quick-add-bar" data-quick-idea-form>
      <input type="text" name="name" maxlength="100" required placeholder="Quick-add a place to visit…" aria-label="Place name" autocomplete="off" />
      <input type="text" name="country" class="quick-add-country" maxlength="60" value="${esc(trip.country || "")}" placeholder="Country" aria-label="Country" autocomplete="off" />
      <select name="category" aria-label="Category">
        <option value="">Category</option>
        ${STOP_CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
      </select>
      <button type="submit" class="btn btn-primary">Add</button>
    </form>
    ${listHtml}
  `;
}

function renderBookings(trip, panel) {
  const bookings = trip.bookings || [];
  const listHtml = bookings.length
    ? `<div class="card-list">
        ${bookings
          .map(
            (b) => `
              <article class="item-card">
                <div class="item-card-head">
                  <div>
                    <div class="stop-meta-row">
                      <span class="pill ${catPillClass(b.type)}">${esc(b.type)}</span>
                      ${b.dateTime ? `<span class="booking-datetime">${esc(b.dateTime)}</span>` : ""}
                    </div>
                    <h3 class="item-card-title">${esc(b.title)}</h3>
                  </div>
                  <div class="stop-actions">
                    <button type="button" class="icon-btn" data-action="edit-booking" data-booking-id="${esc(b.id)}" aria-label="Edit booking">${ICONS.edit}</button>
                    <button type="button" class="icon-btn" data-action="delete-booking" data-booking-id="${esc(b.id)}" aria-label="Delete booking">${ICONS.trash}</button>
                  </div>
                </div>
                ${
                  b.code
                    ? `<div class="code-row">
                        <code class="booking-code">${esc(b.code)}</code>
                        <button type="button" class="btn btn-secondary btn-sm" data-action="copy-code" data-code="${esc(b.code)}">
                          ${ICONS.copy}<span>Copy</span>
                        </button>
                      </div>`
                    : ""
                }
                ${b.notes ? `<p class="stop-notes">${esc(b.notes)}</p>` : ""}
              </article>
            `
          )
          .join("")}
      </div>`
    : `<div class="empty-state">
        <h3>Keep confirmations handy</h3>
        <p>Store flight codes, hotel check-ins, train tickets, and entry PINs for offline access.</p>
        <div class="empty-actions">
          <button type="button" class="btn btn-primary" data-action="open-add-booking">Add booking</button>
        </div>
      </div>`;

  panel.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title">Bookings</h2>
        <p class="section-subtitle">${bookings.length} ${bookings.length === 1 ? "confirmation" : "confirmations"}</p>
      </div>
      <button type="button" class="btn btn-primary btn-sm" data-action="open-add-booking">
        ${ICONS.plus}<span>Add booking</span>
      </button>
    </div>
    ${listHtml}
  `;
}

function renderPacking(trip, panel) {
  const counts = getPackingCounts(trip);
  const pct = counts.total ? Math.round((counts.packed / counts.total) * 100) : 0;

  const grouped = PACKING_CATEGORIES.map((cat) => ({
    cat,
    items: (trip.packing || []).filter((p) => (p.category || "Other") === cat),
  })).filter((g) => g.items.length > 0);

  const listHtml = grouped.length
    ? grouped
        .map(
          (g) => `
            <div class="packing-group">
              <h3 class="packing-group-title">
                <span>${esc(g.cat)}</span>
                <span class="tabular">${g.items.filter((i) => i.packed).length} / ${g.items.length}</span>
              </h3>
              <div class="packing-list">
                ${g.items
                  .map(
                    (item) => `
                      <div class="packing-row${item.packed ? " is-packed" : ""}">
                        <label class="packing-check-label">
                          <input type="checkbox" data-toggle-packing="${esc(item.id)}" ${item.packed ? "checked" : ""} />
                          <span class="packing-text">${esc(item.text)}</span>
                        </label>
                        <button type="button" class="icon-btn" data-action="delete-packing" data-item-id="${esc(item.id)}" aria-label="Remove ${esc(item.text)}">${ICONS.trash}</button>
                      </div>
                    `
                  )
                  .join("")}
              </div>
            </div>
          `
        )
        .join("")
    : `<div class="empty-state">
        <h3>No items yet</h3>
        <p>Add what you need or load the compact starter checklist in one tap.</p>
        <div class="empty-actions">
          <button type="button" class="btn btn-primary" data-action="load-starter-packing">Load starter checklist</button>
        </div>
      </div>`;

  panel.innerHTML = `
    <div class="packing-progress">
      <div class="section-header" style="margin-bottom:0">
        <div>
          <h2 class="section-title">Packing</h2>
          <p class="section-subtitle">${counts.packed} / ${counts.total} packed</p>
        </div>
        <div class="packing-toolbar" style="margin-bottom:0">
          <button type="button" class="btn btn-secondary btn-sm" data-action="load-starter-packing">Starter list</button>
          <button type="button" class="btn btn-quiet btn-sm" data-action="uncheck-all-packing" ${counts.packed === 0 ? "disabled" : ""}>Uncheck all</button>
        </div>
      </div>
      <div class="progress-track" aria-hidden="true">
        <div class="progress-fill" style="width:${pct}%"></div>
      </div>
    </div>
    <form class="quick-add-bar" data-quick-packing-form>
      <input type="text" name="text" maxlength="100" required placeholder="Add packing item (e.g., Passport, eSIM)…" aria-label="Item name" autocomplete="off" />
      <select name="category" aria-label="Category">
        ${PACKING_CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(c)}</option>`).join("")}
      </select>
      <button type="submit" class="btn btn-primary">Add</button>
    </form>
    ${listHtml}
  `;
}

function renderHistoryFeedHtml(activeTrip) {
  const allHistory = state.history || [];
  const filtered = filterHistory(state, historyFilters);
  const days = activeTrip ? getTripDayDates(activeTrip.startDate, activeTrip.endDate) : [];
  const targetOptions = activeTrip
    ? [
        `<option value="ideas">Ideas (${esc(activeTrip.title)})</option>`,
        ...days.map((d, i) => {
          const p = formatDayPill(d, i);
          return `<option value="${esc(d)}">${esc(p.title)} · ${esc(p.sub)}</option>`;
        }),
      ].join("")
    : "";

  if (!filtered.length) {
    return allHistory.length
      ? `<div class="empty-state">
          <h3>No matching places</h3>
          <p>Try a different search term or clear your filters.</p>
          <div class="empty-actions">
            <button type="button" class="btn btn-secondary" data-action="reset-history-filters">Reset filters</button>
          </div>
        </div>`
      : `<div class="empty-state">
          <h3>Build your travel journal</h3>
          <p>Mark any stop or idea as Visited—or log a past favorite here with ratings, vibes, and tips.</p>
          <div class="empty-actions">
            <button type="button" class="btn btn-primary" data-action="open-add-history">Add visited place</button>
          </div>
        </div>`;
  }

  return `<div class="card-list">
    ${filtered
      .map((item) => {
        const mapsHref = item.address
          ? getMapsHref(item.address)
          : getMapsHref([item.name, item.country].filter(Boolean).join(", "));
        const resolvedPhotos = (item.photos || [])
          .map((p) => ({ id: p.id, src: resolvePhotoSrc(p) }))
          .filter((p) => p.src);
        return `
          <article class="item-card" data-history-id="${esc(item.id)}">
            <div class="item-card-head">
              <div class="stop-main">
                <div class="stop-meta-row">
                  <span class="pill pill-rating">${ICONS.star}<span>${item.rating}/5</span></span>
                  ${item.goAgain ? `<span class="pill ${verdictPillClass(item.goAgain)}">${esc(item.goAgain)}</span>` : ""}
                  ${item.country ? `<span class="pill pill-country">${esc(item.country)}</span>` : ""}
                  ${item.category ? `<span class="pill ${catPillClass(item.category)}">${esc(item.category)}</span>` : ""}
                </div>
                <h3 class="item-card-title">${esc(item.name)}</h3>
                <span class="visit-date-label">${esc(item.visitDate)}${item.sourceTripTitle ? ` · ${esc(item.sourceTripTitle)}` : ""}</span>
              </div>
              <div class="stop-actions">
                <button type="button" class="icon-btn" data-action="share-history" data-history-id="${esc(item.id)}" aria-label="Copy share snippet">${ICONS.share}</button>
                <button type="button" class="icon-btn" data-action="edit-history" data-history-id="${esc(item.id)}" aria-label="Edit review">${ICONS.edit}</button>
                <button type="button" class="icon-btn" data-action="delete-history" data-history-id="${esc(item.id)}" aria-label="Delete review">${ICONS.trash}</button>
              </div>
            </div>
            ${
              (item.vibeTags || []).length
                ? `<div class="vibe-row">${item.vibeTags.map((tag) => `<span class="vibe-tag">${esc(tag)}</span>`).join("")}</div>`
                : ""
            }
            ${item.comments ? `<p class="stop-notes">${esc(item.comments)}</p>` : ""}
            ${item.tip ? `<p class="tip-note"><strong>Tip:</strong> ${esc(item.tip)}</p>` : ""}
            ${
              mapsHref
                ? `<a class="stop-address-link" href="${esc(mapsHref)}" target="_blank" rel="noopener noreferrer" title="${esc(item.address || "Open in Google Maps")}">${ICONS.pin}<span>${esc(formatMapsLabel(item.address) || "Open in Google Maps")}</span></a>`
                : ""
            }
            ${
              resolvedPhotos.length
                ? `<div class="stop-thumbs">
                    ${resolvedPhotos
                      .map(
                        (ph, phIdx) => `
                          <button type="button" class="thumb-btn" data-action="open-history-lightbox" data-history-id="${esc(item.id)}" data-photo-index="${phIdx}" aria-label="View photo ${phIdx + 1} of ${esc(item.name)}">
                            <img src="${esc(ph.src)}" alt="${esc(item.name)}" loading="lazy" />
                          </button>
                        `
                      )
                      .join("")}
                  </div>`
                : ""
            }
            ${
              activeTrip
                ? `<div class="assign-row">
                    <select data-history-trip-target="${esc(item.id)}" aria-label="Add to active trip">${targetOptions}</select>
                    <button type="button" class="btn btn-secondary btn-sm" data-action="add-history-to-trip" data-history-id="${esc(item.id)}">Add to trip</button>
                  </div>`
                : ""
            }
          </article>
        `;
      })
      .join("")}
  </div>`;
}

function renderHistory(activeTrip, panel) {
  const summary = getHistorySummary(state);
  const countries = getHistoryCountries(state);
  if (historyFilters.country !== "All" && !countries.some((c) => c.toLowerCase() === historyFilters.country.toLowerCase())) {
    historyFilters.country = "All";
  }

  const countryBarHtml = countries.length
    ? `<div class="filter-bar" role="group" aria-label="Filter history by country">
        ${["All", ...countries]
          .map(
            (c) =>
              `<button type="button" class="filter-pill${historyFilters.country.toLowerCase() === c.toLowerCase() ? " is-active" : ""}" data-history-country-filter="${esc(c)}">${esc(c)}</button>`
          )
          .join("")}
      </div>`
    : "";

  const ratingChips = [
    { id: "All", label: "All ratings" },
    { id: "definitely", label: "Definitely again" },
    { id: "4plus", label: "4+ stars" },
    { id: "5", label: "5 stars" },
  ];

  panel.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title">History</h2>
        <p class="section-subtitle">Visited places across all trips</p>
      </div>
      <button type="button" class="btn btn-primary btn-sm" data-action="open-add-history">
        ${ICONS.plus}<span>Add place</span>
      </button>
    </div>
    <div class="history-summary" aria-label="Travel history summary">
      <div class="summary-cell">
        <span class="summary-value">${summary.totalVisited}</span>
        <span class="summary-label">Visited</span>
      </div>
      <div class="summary-cell">
        <span class="summary-value">${summary.countriesCount}</span>
        <span class="summary-label">${summary.countriesCount === 1 ? "Country" : "Countries"}</span>
      </div>
      <div class="summary-cell">
        <span class="summary-value">${summary.definitelyCount}</span>
        <span class="summary-label">Definitely again</span>
      </div>
    </div>
    <div class="search-field">
      ${ICONS.search}
      <input type="text" id="history-search-input" value="${esc(historyFilters.query)}" placeholder="Search places, comments, vibes, tips…" aria-label="Search history" autocomplete="off" />
    </div>
    ${countryBarHtml}
    <div class="filter-row-compact">
      <select class="filter-select" data-history-category-filter aria-label="Filter history by category">
        <option value="All"${historyFilters.category === "All" ? " selected" : ""}>All categories</option>
        ${STOP_CATEGORIES.map((c) => `<option value="${esc(c)}"${historyFilters.category === c ? " selected" : ""}>${esc(c)}</option>`).join("")}
      </select>
      ${ratingChips
        .map(
          (rc) =>
            `<button type="button" class="filter-pill${historyFilters.ratingFilter === rc.id ? " is-active" : ""}" data-history-rating-filter="${rc.id}">${esc(rc.label)}</button>`
        )
        .join("")}
    </div>
    <div id="history-feed">${renderHistoryFeedHtml(activeTrip)}</div>
  `;
}

function renderApp() {
  renderHeader();
  renderTabButtons();
  const trip = getActiveTrip();
  renderDayJumpBar(trip);
  const panel = document.getElementById("tab-panel");
  if (activeTab === "history") {
    renderHistory(trip, panel);
    return;
  }
  if (!trip) {
    renderNoTripEmptyState(panel);
    return;
  }
  if (activeTab === "itinerary") renderItinerary(trip, panel);
  else if (activeTab === "ideas") renderIdeas(trip, panel);
  else if (activeTab === "bookings") renderBookings(trip, panel);
  else if (activeTab === "packing") renderPacking(trip, panel);
}

function setupDayScrollObserver() {
  if (dayObserver) {
    dayObserver.disconnect();
    dayObserver = null;
  }
  const sections = document.querySelectorAll("[data-day-section]");
  if (!sections.length || typeof IntersectionObserver === "undefined") return;
  dayObserver = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((e) => e.isIntersecting)
        .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (visible.length) {
        const day = visible[0].target.dataset.daySection;
        if (day && day !== activeDayJump) {
          activeDayJump = day;
          document.querySelectorAll("[data-jump-day]").forEach((btn) => {
            btn.classList.toggle("is-active", btn.dataset.jumpDay === day);
          });
        }
      }
    },
    { rootMargin: "-140px 0px -60% 0px", threshold: 0 }
  );
  sections.forEach((sec) => dayObserver.observe(sec));
}

// --- Dialog Openers & Form Helpers ---
function renderChoicePicker(containerId, items, selectedValue, dataAttr) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = items
    .map(
      (item) =>
        `<button type="button" class="choice-pill${item === selectedValue ? " is-selected" : ""}" data-${dataAttr}="${esc(item)}">${esc(item)}</button>`
    )
    .join("");
}

function openTripSwitcher() {
  const listEl = document.getElementById("trip-switcher-list");
  const editBtn = document.getElementById("switcher-edit-trip-btn");
  const active = getActiveTrip();
  editBtn.disabled = !active;

  if (!state.trips.length) {
    listEl.innerHTML = `<p class="settings-desc">No trips yet. Create your first trip to get started.</p>`;
  } else {
    listEl.innerHTML = state.trips
      .map((t) => {
        const isActive = active && t.id === active.id;
        return `
          <div class="switcher-trip-row">
            <button type="button" class="switcher-trip-btn${isActive ? " is-active" : ""}" data-select-trip="${esc(t.id)}">
              <span>
                <span class="switcher-trip-name">${esc(t.title)}</span><br/>
                <span class="switcher-trip-dates">${esc(formatDateRange(t.startDate, t.endDate))}</span>
              </span>
              ${isActive ? `<span class="pill pill-sightseeing">Active</span>` : ""}
            </button>
            <button type="button" class="icon-btn" data-edit-trip-id="${esc(t.id)}" aria-label="Edit ${esc(t.title)}">${ICONS.edit}</button>
          </div>
        `;
      })
      .join("");
  }
  openDialog("trip-switcher-dialog");
}

function updateTripCoverPreview() {
  const wrap = document.getElementById("trip-cover-preview");
  const img = document.getElementById("trip-cover-preview-img");
  const src = tripCoverDraft ? resolvePhotoSrc(tripCoverDraft) : "";
  if (src) {
    img.src = src;
    wrap.hidden = false;
  } else {
    img.src = "";
    wrap.hidden = true;
  }
}

function openTripForm(tripId = null) {
  editingTripId = tripId;
  pendingPhotos.clear();
  const titleHeading = document.getElementById("trip-form-title");
  const titleInput = document.getElementById("trip-title-input");
  const startInput = document.getElementById("trip-start-input");
  const endInput = document.getElementById("trip-end-input");
  const countryInput = document.getElementById("trip-country-input");
  const currencyInput = document.getElementById("trip-currency-input");
  const coverUrlInput = document.getElementById("trip-cover-url-input");
  const deleteBtn = document.getElementById("trip-delete-btn");
  const saveBtn = document.getElementById("trip-save-btn");

  const existing = tripId ? state.trips.find((t) => t.id === tripId) : null;
  if (existing) {
    titleHeading.textContent = "Edit trip";
    saveBtn.textContent = "Save changes";
    titleInput.value = existing.title;
    startInput.value = existing.startDate;
    endInput.value = existing.endDate;
    countryInput.value = existing.country || "";
    currencyInput.value = existing.currency || "$";
    coverUrlInput.value = existing.cover && existing.cover.kind === "url" ? existing.cover.src : "";
    tripCoverDraft = existing.cover ? { ...existing.cover } : null;
    deleteBtn.hidden = false;
  } else {
    const today = toIsoDate(new Date());
    titleHeading.textContent = "New trip";
    saveBtn.textContent = "Create trip";
    titleInput.value = "";
    startInput.value = today;
    endInput.value = today;
    countryInput.value = "";
    currencyInput.value = "$";
    coverUrlInput.value = "";
    tripCoverDraft = null;
    deleteBtn.hidden = true;
  }
  updateTripCoverPreview();
  closeDialog("trip-switcher-dialog");
  openDialog("trip-form-dialog");
}

function renderStopPhotoDrafts() {
  const grid = document.getElementById("stop-photos-draft");
  if (!stopDialogCtx) {
    grid.innerHTML = "";
    return;
  }
  grid.innerHTML = stopDialogCtx.photos
    .map((p, idx) => {
      const src = resolvePhotoSrc(p);
      if (!src) return "";
      return `
        <div class="photo-draft-item">
          <img src="${esc(src)}" alt="Draft photo ${idx + 1}" />
          <button type="button" class="photo-draft-remove" data-remove-draft-photo="${idx}" aria-label="Remove photo">&times;</button>
        </div>
      `;
    })
    .join("");
}

function openStopDialog(dayDate, stopId = null) {
  const trip = getActiveTrip();
  if (!trip) return;
  pendingPhotos.clear();
  const days = getTripDayDates(trip.startDate, trip.endDate);
  const select = document.getElementById("stop-day-select");
  select.innerHTML = days
    .map((d, i) => `<option value="${esc(d)}"${d === dayDate ? " selected" : ""}>${esc(formatDayHeading(d, i))}</option>`)
    .join("");

  const existing = stopId ? (trip.stopsByDay[dayDate] || []).find((s) => s.id === stopId) : null;
  stopDialogCtx = {
    mode: existing ? "edit" : "add",
    dayDate,
    stopId: existing ? existing.id : null,
    category: existing ? existing.category || "" : "",
    photos: existing ? (existing.photos || []).map((p) => ({ ...p })) : [],
  };

  document.getElementById("stop-dialog-title").textContent = existing ? "Edit stop" : "Add stop";
  document.getElementById("stop-save-btn").textContent = existing ? "Save stop" : "Add stop";
  document.getElementById("stop-name-input").value = existing ? existing.name : "";
  document.getElementById("stop-cost-input").value = existing && existing.cost !== null ? String(existing.cost) : "";
  document.getElementById("stop-start-input").value = existing ? existing.startTime || "" : "";
  document.getElementById("stop-end-input").value = existing ? existing.endTime || "" : "";
  document.getElementById("stop-country-input").value = existing ? existing.country || trip.country || "" : trip.country || "";
  document.getElementById("stop-address-input").value = existing ? existing.address || "" : "";
  document.getElementById("stop-notes-input").value = existing ? existing.notes || "" : "";
  document.getElementById("stop-photo-url-input").value = "";
  document.getElementById("stop-delete-btn").hidden = !existing;
  document.getElementById("stop-to-ideas-btn").hidden = !existing;

  renderChoicePicker("stop-category-picker", STOP_CATEGORIES, stopDialogCtx.category, "stop-cat");
  renderStopPhotoDrafts();
  openDialog("stop-dialog");
}

function openIdeaDialog(ideaId = null) {
  const trip = getActiveTrip();
  if (!trip) return;
  const existing = ideaId ? trip.ideas.find((i) => i.id === ideaId) : null;
  ideaDialogCtx = {
    mode: existing ? "edit" : "add",
    ideaId: existing ? existing.id : null,
    category: existing ? existing.category || "" : "",
  };
  document.getElementById("idea-dialog-title").textContent = existing ? "Edit idea" : "Add idea";
  document.getElementById("idea-save-btn").textContent = existing ? "Save idea" : "Add idea";
  document.getElementById("idea-name-input").value = existing ? existing.name : "";
  document.getElementById("idea-country-input").value = existing ? existing.country || trip.country || "" : trip.country || "";
  document.getElementById("idea-address-input").value = existing ? existing.address || "" : "";
  document.getElementById("idea-cost-input").value = existing && existing.cost !== null ? String(existing.cost) : "";
  document.getElementById("idea-notes-input").value = existing ? existing.notes || "" : "";
  document.getElementById("idea-delete-btn").hidden = !existing;
  renderChoicePicker("idea-category-picker", STOP_CATEGORIES, ideaDialogCtx.category, "idea-cat");
  openDialog("idea-dialog");
}

function openBookingDialog(bookingId = null) {
  const trip = getActiveTrip();
  if (!trip) return;
  const existing = bookingId ? trip.bookings.find((b) => b.id === bookingId) : null;
  bookingDialogCtx = {
    mode: existing ? "edit" : "add",
    bookingId: existing ? existing.id : null,
    type: existing ? existing.type : "Flight",
  };
  document.getElementById("booking-dialog-title").textContent = existing ? "Edit booking" : "Add booking";
  document.getElementById("booking-save-btn").textContent = existing ? "Save booking" : "Add booking";
  document.getElementById("booking-title-input").value = existing ? existing.title : "";
  document.getElementById("booking-datetime-input").value = existing ? existing.dateTime || "" : "";
  document.getElementById("booking-code-input").value = existing ? existing.code || "" : "";
  document.getElementById("booking-notes-input").value = existing ? existing.notes || "" : "";
  document.getElementById("booking-delete-btn").hidden = !existing;
  renderChoicePicker("booking-type-picker", BOOKING_TYPES, bookingDialogCtx.type, "booking-type");
  openDialog("booking-dialog");
}

function openSettings() {
  const badge = document.getElementById("connection-badge");
  const online = navigator.onLine !== false;
  badge.textContent = online ? "Online · Cached" : "Offline mode";
  badge.classList.toggle("is-offline", !online);

  const select = document.getElementById("export-docx-trip-select");
  const btn = document.getElementById("export-docx-btn");
  if (select && btn) {
    const active = getActiveTrip();
    if (!state.trips.length) {
      select.innerHTML = `<option value="">No trips to export</option>`;
      select.disabled = true;
      btn.disabled = true;
    } else {
      select.innerHTML = state.trips
        .map((t) => {
          const range = formatDateRange(t.startDate, t.endDate);
          const label = range ? `${t.title} · ${range}` : t.title;
          return `<option value="${esc(t.id)}"${active && t.id === active.id ? " selected" : ""}>${esc(label)}</option>`;
        })
        .join("");
      select.disabled = false;
      btn.disabled = false;
    }
  }
  updateSyncIndicators();
  openDialog("settings-dialog");
}

// --- Lightbox ---
function renderLightbox() {
  const { photos, index } = lightboxCtx;
  if (!photos.length) return;
  const clamped = ((index % photos.length) + photos.length) % photos.length;
  lightboxCtx.index = clamped;
  document.getElementById("lightbox-img").src = photos[clamped].src;
  document.getElementById("lightbox-img").alt = photos[clamped].caption || "Stop photo";
  const showNav = photos.length > 1;
  document.getElementById("lightbox-prev-btn").hidden = !showNav;
  document.getElementById("lightbox-next-btn").hidden = !showNav;
  document.getElementById("lightbox-caption").textContent = showNav
    ? `${photos[clamped].caption || ""} · ${clamped + 1} / ${photos.length}`
    : photos[clamped].caption || "";
}

function openPickerDialog(idea) {
  const trip = getActiveTrip();
  if (!trip || !idea) return;
  pickerCtx = { ideaId: idea.id };
  const days = getTripDayDates(trip.startDate, trip.endDate);
  const mapsHref = idea.address
    ? getMapsHref(idea.address)
    : getMapsHref([idea.name, idea.country].filter(Boolean).join(", "));
  const dayOptions = days
    .map((d, i) => {
      const p = formatDayPill(d, i);
      return `<option value="${esc(d)}">${esc(p.title)} · ${esc(p.sub)}</option>`;
    })
    .join("");

  document.getElementById("picker-body").innerHTML = `
    <div class="picker-card">
      <div class="stop-meta-row">
        ${idea.country ? `<span class="pill pill-country">${esc(idea.country)}</span>` : ""}
        ${idea.category ? `<span class="pill ${catPillClass(idea.category)}">${esc(idea.category)}</span>` : ""}
      </div>
      <h3 class="picker-title">${esc(idea.name)}</h3>
      ${idea.notes ? `<p class="stop-notes">${esc(idea.notes)}</p>` : ""}
      <div class="picker-actions">
        ${
          days.length
            ? `<div class="picker-assign-row">
                <select id="picker-day-select" aria-label="Choose day">${dayOptions}</select>
                <button type="button" class="btn btn-primary" id="picker-assign-btn">Assign to day</button>
              </div>`
            : ""
        }
        <div class="picker-btn-grid">
          <button type="button" class="btn btn-secondary" id="picker-reroll-btn">${ICONS.shuffle}<span>Re-roll</span></button>
          <button type="button" class="btn btn-secondary" id="picker-visited-btn">${ICONS.checkCircle}<span>Mark visited</span></button>
          <button type="button" class="btn btn-secondary" id="picker-share-btn">${ICONS.share}<span>Share</span></button>
          <a class="btn btn-secondary" href="${esc(mapsHref)}" target="_blank" rel="noopener noreferrer">${ICONS.external}<span>Open Maps</span></a>
        </div>
      </div>
    </div>
  `;
  openDialog("picker-dialog");
}

function renderReviewRatingPicker() {
  const el = document.getElementById("review-rating-picker");
  if (!el || !reviewDialogCtx) return;
  el.innerHTML = [1, 2, 3, 4, 5]
    .map(
      (n) =>
        `<button type="button" class="rating-btn${reviewDialogCtx.rating === n ? " is-selected" : ""}" data-review-rating="${n}" aria-pressed="${reviewDialogCtx.rating === n}">${ICONS.star}<span>${n}</span></button>`
    )
    .join("");
}

function renderReviewVibesPicker() {
  const el = document.getElementById("review-vibes-picker");
  if (!el || !reviewDialogCtx) return;
  const selected = new Set(reviewDialogCtx.vibeTags);
  el.innerHTML = VIBE_TAGS.map(
    (tag) =>
      `<button type="button" class="choice-pill${selected.has(tag) ? " is-selected" : ""}" data-review-vibe="${esc(tag)}" aria-pressed="${selected.has(tag)}">${esc(tag)}</button>`
  ).join("");
}

function renderReviewPhotoDrafts() {
  const grid = document.getElementById("review-photos-draft");
  if (!grid || !reviewDialogCtx) return;
  grid.innerHTML = reviewDialogCtx.photos
    .map((p, idx) => {
      const src = resolvePhotoSrc(p);
      if (!src) return "";
      return `
        <div class="photo-draft-item">
          <img src="${esc(src)}" alt="Review photo ${idx + 1}" />
          <button type="button" class="photo-draft-remove" data-remove-review-photo="${idx}" aria-label="Remove photo">&times;</button>
        </div>
      `;
    })
    .join("");
}

function openReviewDialog(opts) {
  pendingPhotos.clear();
  const trip = opts.tripId ? state.trips.find((t) => t.id === opts.tripId) : getActiveTrip();
  let existing = opts.historyId ? getHistoryEntryById(opts.historyId) : null;
  let prefill = {
    name: "",
    country: trip?.country || "",
    category: "",
    address: "",
    visitDate: opts.dayDate || toIsoDate(new Date()),
    rating: 5,
    goAgain: "Definitely",
    vibeTags: [],
    comments: "",
    tip: "",
    photos: [],
  };

  if (opts.source === "stop" && trip) {
    const stop = (trip.stopsByDay[opts.dayDate] || []).find((s) => s.id === opts.stopId);
    if (stop) {
      if (!existing && stop.historyId) existing = getHistoryEntryById(stop.historyId);
      prefill = {
        ...prefill,
        name: stop.name,
        country: stop.country || trip.country || "",
        category: stop.category || "",
        address: stop.address || "",
        visitDate: opts.dayDate || toIsoDate(new Date()),
        photos: (stop.photos || []).map((p) => ({ ...p })),
      };
    }
  } else if (opts.source === "idea" && trip) {
    const idea = (trip.ideas || []).find((i) => i.id === opts.ideaId);
    if (idea) {
      if (!existing && idea.historyId) existing = getHistoryEntryById(idea.historyId);
      prefill = {
        ...prefill,
        name: idea.name,
        country: idea.country || trip.country || "",
        category: idea.category || "",
        address: idea.address || "",
        photos: (idea.photos || []).map((p) => ({ ...p })),
      };
    }
  }

  if (existing) {
    prefill = {
      name: existing.name,
      country: existing.country || "",
      category: existing.category || "",
      address: existing.address || "",
      visitDate: existing.visitDate || toIsoDate(new Date()),
      rating: existing.rating || 5,
      goAgain: existing.goAgain || "Definitely",
      vibeTags: Array.isArray(existing.vibeTags) ? existing.vibeTags.slice() : [],
      comments: existing.comments || "",
      tip: existing.tip || "",
      photos: (existing.photos || []).map((p) => ({ ...p })),
    };
  }

  reviewDialogCtx = {
    mode: existing ? "edit" : "add",
    source: opts.source || "history",
    tripId: opts.tripId || trip?.id || "",
    dayDate: opts.dayDate || "",
    stopId: opts.stopId || "",
    ideaId: opts.ideaId || "",
    historyId: existing ? existing.id : "",
    category: prefill.category,
    rating: prefill.rating,
    goAgain: prefill.goAgain,
    vibeTags: prefill.vibeTags,
    photos: prefill.photos,
  };

  document.getElementById("review-dialog-title").textContent = existing ? "Edit review" : "Mark as visited";
  document.getElementById("review-save-btn").textContent = existing ? "Save review" : "Save to history";
  document.getElementById("review-name-input").value = prefill.name;
  document.getElementById("review-country-input").value = prefill.country;
  document.getElementById("review-date-input").value = prefill.visitDate;
  document.getElementById("review-comments-input").value = prefill.comments;
  document.getElementById("review-tip-input").value = prefill.tip;
  document.getElementById("review-address-input").value = prefill.address;
  document.getElementById("review-photo-url-input").value = "";
  document.getElementById("review-delete-btn").hidden = !existing;

  renderChoicePicker("review-category-picker", STOP_CATEGORIES, reviewDialogCtx.category, "review-cat");
  renderReviewRatingPicker();
  renderChoicePicker("review-goagain-picker", GO_AGAIN_OPTIONS, reviewDialogCtx.goAgain, "review-goagain");
  renderReviewVibesPicker();
  renderReviewPhotoDrafts();
  openDialog("review-dialog");
}

function openLightbox(dayDate, stopId, startIndex = 0) {
  const trip = getActiveTrip();
  if (!trip) return;
  const stop = (trip.stopsByDay[dayDate] || []).find((s) => s.id === stopId);
  if (!stop) return;
  const photos = (stop.photos || [])
    .map((p) => ({ src: resolvePhotoSrc(p), caption: stop.name }))
    .filter((p) => p.src);
  if (!photos.length) return;
  lightboxCtx = { photos, index: startIndex };
  renderLightbox();
  openDialog("lightbox-dialog");
}

function openHistoryLightbox(historyId, startIndex = 0) {
  const item = getHistoryEntryById(historyId);
  if (!item) return;
  const photos = (item.photos || [])
    .map((p) => ({ src: resolvePhotoSrc(p), caption: item.name }))
    .filter((p) => p.src);
  if (!photos.length) return;
  lightboxCtx = { photos, index: startIndex };
  renderLightbox();
  openDialog("lightbox-dialog");
}

// --- Print View ---
function buildPrintSheet(trip) {
  const el = document.getElementById("print-sheet");
  if (!trip) {
    el.innerHTML = "";
    return;
  }
  const days = getTripDayDates(trip.startDate, trip.endDate);
  const totalCost = getTripCostTotal(trip);
  const metaParts = [formatDateRange(trip.startDate, trip.endDate), `${days.length} ${days.length === 1 ? "day" : "days"}`];
  if (totalCost > 0) metaParts.push(`Est. total: ${formatMoney(totalCost, trip.currency)}`);

  const daysHtml = days
    .map((dayDate, dayIdx) => {
      const stops = trip.stopsByDay[dayDate] || [];
      const stats = getDayStats(trip, dayDate);
      const summary = [
        `${stats.stopCount} ${stats.stopCount === 1 ? "stop" : "stops"}`,
        stats.transitMinutes > 0 ? `${formatDuration(stats.transitMinutes)} transit` : "",
        stats.costTotal > 0 ? formatMoney(stats.costTotal, trip.currency) : "",
      ]
        .filter(Boolean)
        .join(" · ");

      const body = stops.length
        ? stops
            .map((stop, idx) => {
              const modeInfo =
                idx > 0 && stop.commuteFromPrev
                  ? TRANSIT_MODES.find((m) => m.id === stop.commuteFromPrev.mode) || TRANSIT_MODES[0]
                  : null;
              const commuteHtml =
                idx > 0 && stop.commuteFromPrev
                  ? `<p class="print-commute">${esc(formatDuration(stop.commuteFromPrev.minutes))} ${esc(modeInfo.label)}${stop.commuteFromPrev.note ? ` · ${esc(stop.commuteFromPrev.note)}` : ""}</p>`
                  : "";
              const time = formatTimeRange(stop.startTime, stop.endTime);
              const imgs = (stop.photos || [])
                .map((p) => resolvePhotoSrc(p))
                .filter(Boolean)
                .map((src) => `<img src="${esc(src)}" alt="" />`)
                .join("");

              return `
                ${commuteHtml}
                <div class="print-stop">
                  <div class="print-stop-head">
                    <span>${idx + 1}. ${esc(stop.name)}${stop.category ? ` (${esc(stop.category)})` : ""}</span>
                    <span>${esc([time, stop.cost !== null && stop.cost > 0 ? formatMoney(stop.cost, trip.currency) : ""].filter(Boolean).join(" · "))}</span>
                  </div>
                  ${stop.address ? `<p class="print-stop-detail">${esc(stop.address)}</p>` : ""}
                  ${stop.notes ? `<p class="print-stop-detail">${esc(stop.notes)}</p>` : ""}
                  ${imgs ? `<div class="print-thumbs">${imgs}</div>` : ""}
                </div>
              `;
            })
            .join("")
        : `<p class="print-stop-detail">No stops planned.</p>`;

      return `
        <section class="print-day">
          <h2>${esc(formatDayHeading(dayDate, dayIdx))}</h2>
          <p class="print-day-summary">${esc(summary)}</p>
          ${body}
        </section>
      `;
    })
    .join("");

  const bookingsHtml = (trip.bookings || []).length
    ? `<section class="print-bookings">
        <h2>Bookings &amp; Confirmations</h2>
        <table class="print-table">
          <thead><tr><th>Type</th><th>Title</th><th>Date / Time</th><th>Code</th><th>Notes</th></tr></thead>
          <tbody>
            ${trip.bookings
              .map(
                (b) => `<tr>
                  <td>${esc(b.type)}</td>
                  <td>${esc(b.title)}</td>
                  <td>${esc(b.dateTime || "")}</td>
                  <td>${esc(b.code || "")}</td>
                  <td>${esc(b.notes || "")}</td>
                </tr>`
              )
              .join("")}
          </tbody>
        </table>
      </section>`
    : "";

  el.innerHTML = `
    <div class="print-header">
      <h1>${esc(trip.title)}</h1>
      <p class="print-meta">${esc(metaParts.join(" · "))}</p>
    </div>
    ${daysHtml}
    ${bookingsHtml}
  `;
}

// --- Actions ---
async function copyText(text, btn) {
  let ok = false;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = false;
    }
  }
  if (!ok) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    ta.remove();
  }
  if (ok) {
    showToast(`Copied ${text}`);
    if (btn) {
      const prev = btn.innerHTML;
      btn.innerHTML = `${ICONS.check}<span>Copied</span>`;
      setTimeout(() => {
        btn.innerHTML = prev;
      }, 1500);
    }
  } else {
    showToast("Could not copy automatically.");
  }
}

async function loadKyotoSample() {
  const { state: seedState, photos } = createSeedState();
  const sample = seedState.trips[0];
  const exists = state.trips.some((t) => t.id === sample.id);
  const nextSample = exists ? { ...sample, id: createId("trip"), title: "Kyoto Mini-Escape (Sample)" } : sample;
  await putPhotos(photos);
  for (const [id, dataUrl] of Object.entries(photos)) photoCache.set(id, dataUrl);
  const nextState = {
    ...state,
    activeTripId: nextSample.id,
    trips: [...state.trips, nextSample],
  };
  await persist(nextState);
  activeTab = "itinerary";
  activeDayJump = nextSample.startDate;
  renderApp();
  showToast("Loaded Kyoto sample trip.");
}

async function handleExportJson() {
  await hydratePhotosForState(state);
  const photoMap = {};
  for (const id of collectReferencedPhotoIds(state)) {
    if (photoCache.has(id)) photoMap[id] = photoCache.get(id);
  }
  const payload = buildBackupPayload(state, photoMap);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `roam-trips-backup-${toIsoDate(new Date())}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast("Backup exported.");
}

async function handleImportJson(file) {
  if (!file) return;
  try {
    const text = await file.text();
    const { state: importedState, photos } = validateAndNormalizeImport(text);
    await putPhotos(photos);
    for (const [id, dataUrl] of Object.entries(photos)) photoCache.set(id, dataUrl);
    await persist(importedState);
    await prunePhotos(collectReferencedPhotoIds(importedState));
    activeTab = "itinerary";
    activeDayJump = "";
    closeDialog("settings-dialog");
    renderApp();
    showToast(`Imported ${importedState.trips.length} ${importedState.trips.length === 1 ? "trip" : "trips"}.`);
  } catch (err) {
    showToast(err.message || "Could not import that backup file.");
  }
}

// --- Event Wiring ---
function bindEvents() {
  // Header buttons
  document.getElementById("trip-switcher-btn").addEventListener("click", openTripSwitcher);
  document.getElementById("sync-btn").addEventListener("click", openSyncDialog);
  document.getElementById("settings-btn").addEventListener("click", openSettings);
  document.getElementById("open-sync-from-settings-btn").addEventListener("click", () => {
    closeDialog("settings-dialog");
    openSyncDialog();
  });
  document.getElementById("switcher-new-trip-btn").addEventListener("click", () => openTripForm(null));

  // Couple Sync dialog delegated events
  const syncBody = document.getElementById("sync-dialog-body");
  syncBody.addEventListener("click", async (e) => {
    const modeBtn = e.target.closest("[data-sync-mode]");
    if (modeBtn) {
      syncAuthMode = modeBtn.dataset.syncMode;
      syncDialogNotice = null;
      renderSyncDialog();
      return;
    }
    const actBtn = e.target.closest("[data-sync-action]");
    if (!actBtn) return;
    const act = actBtn.dataset.syncAction;
    if (act === "copy-invite") {
      await copyText(actBtn.dataset.code || "", actBtn);
    } else if (act === "sync-now") {
      syncDialogNotice = null;
      await pullFromCloud({ quiet: false });
      renderSyncDialog();
    } else if (act === "sign-out") {
      try {
        await signOut();
      } catch {
        // Proceed with clearing local session pointers even if offline.
      }
      if (syncUnsub) {
        syncUnsub();
        syncUnsub = null;
      }
      syncUser = null;
      syncMeta = { spaceId: "", spaceName: "", inviteCode: "", lastRevision: 1, dirty: false, uploadedPhotoIds: [] };
      await saveSyncMeta();
      syncPhase = "idle";
      syncDialogNotice = { kind: "ok", text: "Signed out. Your local trips stay saved on this device." };
      updateSyncIndicators();
      renderSyncDialog();
    }
  });

  syncBody.addEventListener("submit", async (e) => {
    const authForm = e.target.closest("[data-sync-auth-form]");
    if (authForm) {
      e.preventDefault();
      const email = document.getElementById("sync-email-input").value.trim();
      const password = document.getElementById("sync-password-input").value;
      const submitBtn = authForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = syncAuthMode === "signup" ? "Creating account…" : "Signing in…";
      }
      syncDialogNotice = null;
      try {
        if (syncAuthMode === "signup") {
          const data = await signUp(email, password);
          if (Array.isArray(data?.user?.identities) && data.user.identities.length === 0) {
            syncDialogNotice = {
              kind: "error",
              text: "An account with this email already exists. Try Sign in instead.",
            };
          } else if (data?.session?.user) {
            syncUser = data.session.user;
            syncDialogNotice = { kind: "ok", text: "Account created! Create or join a shared space." };
            await refreshSyncSession({ quiet: true });
          } else {
            syncAuthMode = "signin";
            syncDialogNotice = {
              kind: "ok",
              text: "Check your email to confirm your account, then sign in here.",
            };
          }
        } else {
          const data = await signIn(email, password);
          syncUser = data?.user || data?.session?.user || null;
          await refreshSyncSession({ quiet: false });
        }
      } catch (err) {
        syncDialogNotice = { kind: "error", text: err.message || "Authentication failed." };
      } finally {
        renderSyncDialog();
      }
      return;
    }

    const createForm = e.target.closest("[data-sync-create-space-form]");
    if (createForm) {
      e.preventDefault();
      const name = document.getElementById("sync-space-name-input").value.trim() || "Our Trips";
      const submitBtn = createForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      try {
        const space = await createCoupleSpace(name);
        await connectSpace(space);
        syncDialogNotice = { kind: "ok", text: "Shared space created! Share the invite code with your partner." };
      } catch (err) {
        syncDialogNotice = { kind: "error", text: err.message || "Could not create space." };
      } finally {
        renderSyncDialog();
      }
      return;
    }

    const joinForm = e.target.closest("[data-sync-join-space-form]");
    if (joinForm) {
      e.preventDefault();
      const code = document.getElementById("sync-invite-input").value.trim();
      const submitBtn = joinForm.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      try {
        const space = await joinCoupleSpace(code);
        await connectSpace(space);
        syncDialogNotice = { kind: "ok", text: `Joined "${space.name}"! Synced your shared trips.` };
        renderApp();
      } catch (err) {
        syncDialogNotice = { kind: "error", text: err.message || "Invalid invite code." };
      } finally {
        renderSyncDialog();
      }
    }
  });

  // Auto-sync when connectivity returns
  window.addEventListener("online", () => {
    updateSyncIndicators();
    if (syncMeta.spaceId && syncUser) {
      pullFromCloud({ quiet: true }).then(() => startRealtimeSubscription());
    } else {
      refreshSyncSession({ quiet: true });
    }
  });
  window.addEventListener("offline", () => {
    syncPhase = "offline";
    updateSyncIndicators();
    if (document.getElementById("sync-dialog")?.open) renderSyncDialog();
  });
  document.getElementById("switcher-edit-trip-btn").addEventListener("click", () => {
    const active = getActiveTrip();
    if (active) openTripForm(active.id);
  });

  // Sample banner
  document.getElementById("new-trip-from-banner-btn").addEventListener("click", () => openTripForm(null));
  document.getElementById("delete-sample-btn").addEventListener("click", async () => {
    const active = getActiveTrip();
    if (!active || !active.isSample) return;
    await persist(deleteTrip(state, active.id));
    await prunePhotos(collectReferencedPhotoIds(state));
    renderApp();
    showToast("Sample trip deleted.");
  });

  // Close dialogs by button or backdrop click
  document.querySelectorAll("[data-close-dialog]").forEach((btn) => {
    btn.addEventListener("click", () => closeDialog(btn.dataset.closeDialog));
  });
  document.querySelectorAll("dialog").forEach((dlg) => {
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) dlg.close();
    });
  });

  // Tab switching (desktop & mobile)
  document.querySelectorAll("[data-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.tab;
      editingCommuteKey = null;
      renderApp();
      window.scrollTo({ top: 0, behavior: "auto" });
    });
  });

  // Day jump bar click
  document.getElementById("day-jump-bar").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-jump-day]");
    if (!btn) return;
    const dayDate = btn.dataset.jumpDay;
    activeDayJump = dayDate;
    document.querySelectorAll("[data-jump-day]").forEach((b) => b.classList.toggle("is-active", b === btn));
    const sec = document.getElementById(`day-${dayDate}`);
    if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  // Trip switcher list click
  document.getElementById("trip-switcher-list").addEventListener("click", async (e) => {
    const editBtn = e.target.closest("[data-edit-trip-id]");
    if (editBtn) {
      openTripForm(editBtn.dataset.editTripId);
      return;
    }
    const selBtn = e.target.closest("[data-select-trip]");
    if (selBtn) {
      await persist(setActiveTrip(state, selBtn.dataset.selectTrip));
      activeDayJump = "";
      editingCommuteKey = null;
      closeDialog("trip-switcher-dialog");
      renderApp();
    }
  });

  // Trip cover file & URL inside trip form
  document.getElementById("trip-cover-file-input").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const dataUrl = await compressImageFile(file, 1400, 0.78);
      const id = createId("cover");
      pendingPhotos.set(id, dataUrl);
      tripCoverDraft = { kind: "local", src: id };
      document.getElementById("trip-cover-url-input").value = "";
      updateTripCoverPreview();
    } catch (err) {
      showToast(err.message || "Could not process image.");
    }
  });

  document.getElementById("trip-cover-url-input").addEventListener("change", (e) => {
    const url = normalizeUrl(e.target.value);
    if (e.target.value.trim() && !url) {
      showToast("Enter a valid http(s) image URL.");
      return;
    }
    tripCoverDraft = url ? { kind: "url", src: url } : null;
    updateTripCoverPreview();
  });

  document.getElementById("trip-cover-remove-btn").addEventListener("click", () => {
    tripCoverDraft = null;
    document.getElementById("trip-cover-url-input").value = "";
    updateTripCoverPreview();
  });

  // Trip form submit & delete
  document.getElementById("trip-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const title = document.getElementById("trip-title-input").value.trim();
    const startDate = document.getElementById("trip-start-input").value;
    const endDate = document.getElementById("trip-end-input").value;
    const country = document.getElementById("trip-country-input").value.trim();
    const currency = document.getElementById("trip-currency-input").value.trim() || "$";
    if (!title) return;
    if (endDate < startDate) {
      showToast("End date must be on or after the start date.");
      return;
    }

    if (tripCoverDraft && tripCoverDraft.kind === "local" && pendingPhotos.has(tripCoverDraft.src)) {
      const dataUrl = pendingPhotos.get(tripCoverDraft.src);
      await putPhoto(tripCoverDraft.src, dataUrl);
      photoCache.set(tripCoverDraft.src, dataUrl);
    }

    if (editingTripId) {
      const { state: nextState, rescuedCount } = updateTrip(state, editingTripId, {
        title,
        country,
        startDate,
        endDate,
        currency,
        cover: tripCoverDraft,
        isSample: false,
      });
      await persist(nextState);
      await prunePhotos(collectReferencedPhotoIds(state));
      closeDialog("trip-form-dialog");
      renderApp();
      if (rescuedCount > 0) {
        showToast(`Saved. Moved ${rescuedCount} out-of-range ${rescuedCount === 1 ? "stop" : "stops"} to Ideas.`);
      } else {
        showToast("Trip updated.");
      }
    } else {
      const { state: nextState, trip } = createTrip(state, {
        title,
        country,
        startDate,
        endDate,
        currency,
        cover: tripCoverDraft,
      });
      await persist(nextState);
      activeTab = "itinerary";
      activeDayJump = trip.startDate;
      closeDialog("trip-form-dialog");
      renderApp();
      showToast(`Created "${trip.title}".`);
    }
  });

  document.getElementById("trip-delete-btn").addEventListener("click", async () => {
    if (!editingTripId) return;
    const target = state.trips.find((t) => t.id === editingTripId);
    if (!target || !confirm(`Delete "${target.title}" and all its stops, bookings, and packing items?`)) return;
    await persist(deleteTrip(state, editingTripId));
    await prunePhotos(collectReferencedPhotoIds(state));
    closeDialog("trip-form-dialog");
    activeDayJump = "";
    renderApp();
    showToast("Trip deleted.");
  });

  // Stop dialog category picker & photo handling
  document.getElementById("stop-category-picker").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-stop-cat]");
    if (!btn || !stopDialogCtx) return;
    const val = btn.dataset.stopCat;
    stopDialogCtx.category = stopDialogCtx.category === val ? "" : val;
    renderChoicePicker("stop-category-picker", STOP_CATEGORIES, stopDialogCtx.category, "stop-cat");
  });

  document.getElementById("stop-photo-file-input").addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length || !stopDialogCtx) return;
    let added = 0;
    for (const file of files) {
      try {
        const dataUrl = await compressImageFile(file, 1280, 0.78);
        const id = createId("ph");
        pendingPhotos.set(id, dataUrl);
        stopDialogCtx.photos.push({ id, kind: "local", src: id });
        added += 1;
      } catch (err) {
        showToast(err.message || "Could not add photo.");
      }
    }
    if (added) renderStopPhotoDrafts();
  });

  document.getElementById("stop-photo-url-add-btn").addEventListener("click", () => {
    const input = document.getElementById("stop-photo-url-input");
    const url = normalizeUrl(input.value);
    if (!url) {
      showToast("Paste a valid http(s) image URL.");
      return;
    }
    stopDialogCtx.photos.push({ id: createId("ph"), kind: "url", src: url });
    input.value = "";
    renderStopPhotoDrafts();
  });

  document.getElementById("stop-photos-draft").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove-draft-photo]");
    if (!btn || !stopDialogCtx) return;
    stopDialogCtx.photos.splice(Number(btn.dataset.removeDraftPhoto), 1);
    renderStopPhotoDrafts();
  });

  document.getElementById("stop-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const trip = getActiveTrip();
    if (!trip || !stopDialogCtx) return;
    const name = document.getElementById("stop-name-input").value.trim();
    if (!name) return;
    const targetDay = document.getElementById("stop-day-select").value;
    const costRaw = document.getElementById("stop-cost-input").value;
    const startTime = document.getElementById("stop-start-input").value;
    const endTime = document.getElementById("stop-end-input").value;
    const country = document.getElementById("stop-country-input").value.trim();
    const address = document.getElementById("stop-address-input").value.trim();
    const notes = document.getElementById("stop-notes-input").value.trim();

    // Persist newly uploaded draft photos into IndexedDB
    const newPhotos = {};
    for (const p of stopDialogCtx.photos) {
      if (p.kind === "local" && pendingPhotos.has(p.src)) {
        newPhotos[p.src] = pendingPhotos.get(p.src);
      }
    }
    if (Object.keys(newPhotos).length) {
      await putPhotos(newPhotos);
      for (const [id, dataUrl] of Object.entries(newPhotos)) photoCache.set(id, dataUrl);
    }

    const payload = {
      name,
      country,
      category: stopDialogCtx.category,
      startTime,
      endTime,
      address,
      notes,
      cost: costRaw === "" ? null : Number(costRaw),
      photos: stopDialogCtx.photos,
    };

    if (stopDialogCtx.mode === "edit") {
      let nextState = updateStop(state, trip.id, stopDialogCtx.dayDate, stopDialogCtx.stopId, payload);
      if (targetDay !== stopDialogCtx.dayDate) {
        nextState = moveStopToDay(nextState, trip.id, stopDialogCtx.dayDate, stopDialogCtx.stopId, targetDay);
      }
      await persist(nextState);
      await prunePhotos(collectReferencedPhotoIds(state));
      showToast("Stop saved.");
    } else {
      const { state: nextState } = addStop(state, trip.id, targetDay, payload);
      await persist(nextState);
      showToast(`Added "${name}".`);
    }
    pendingPhotos.clear();
    closeDialog("stop-dialog");
    renderApp();
  });

  document.getElementById("stop-delete-btn").addEventListener("click", async () => {
    const trip = getActiveTrip();
    if (!trip || !stopDialogCtx || stopDialogCtx.mode !== "edit") return;
    await persist(deleteStop(state, trip.id, stopDialogCtx.dayDate, stopDialogCtx.stopId));
    await prunePhotos(collectReferencedPhotoIds(state));
    closeDialog("stop-dialog");
    renderApp();
    showToast("Stop removed.");
  });

  document.getElementById("stop-to-ideas-btn").addEventListener("click", async () => {
    const trip = getActiveTrip();
    if (!trip || !stopDialogCtx || stopDialogCtx.mode !== "edit") return;
    await persist(moveStopToIdeas(state, trip.id, stopDialogCtx.dayDate, stopDialogCtx.stopId));
    closeDialog("stop-dialog");
    renderApp();
    showToast("Moved to Ideas.");
  });

  // Idea dialog events
  document.getElementById("idea-category-picker").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-idea-cat]");
    if (!btn || !ideaDialogCtx) return;
    const val = btn.dataset.ideaCat;
    ideaDialogCtx.category = ideaDialogCtx.category === val ? "" : val;
    renderChoicePicker("idea-category-picker", STOP_CATEGORIES, ideaDialogCtx.category, "idea-cat");
  });

  document.getElementById("idea-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const trip = getActiveTrip();
    if (!trip || !ideaDialogCtx) return;
    const name = document.getElementById("idea-name-input").value.trim();
    if (!name) return;
    const costRaw = document.getElementById("idea-cost-input").value;
    const payload = {
      name,
      country: document.getElementById("idea-country-input").value.trim(),
      category: ideaDialogCtx.category,
      address: document.getElementById("idea-address-input").value.trim(),
      cost: costRaw === "" ? null : Number(costRaw),
      notes: document.getElementById("idea-notes-input").value.trim(),
    };
    if (ideaDialogCtx.mode === "edit") {
      await persist(updateIdea(state, trip.id, ideaDialogCtx.ideaId, payload));
      showToast("Idea updated.");
    } else {
      await persist(addIdea(state, trip.id, payload).state);
      showToast("Idea saved.");
    }
    closeDialog("idea-dialog");
    renderApp();
  });

  document.getElementById("idea-delete-btn").addEventListener("click", async () => {
    const trip = getActiveTrip();
    if (!trip || !ideaDialogCtx || ideaDialogCtx.mode !== "edit") return;
    await persist(deleteIdea(state, trip.id, ideaDialogCtx.ideaId));
    closeDialog("idea-dialog");
    renderApp();
    showToast("Idea removed.");
  });

  // Booking dialog events
  document.getElementById("booking-type-picker").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-booking-type]");
    if (!btn || !bookingDialogCtx) return;
    bookingDialogCtx.type = btn.dataset.bookingType;
    renderChoicePicker("booking-type-picker", BOOKING_TYPES, bookingDialogCtx.type, "booking-type");
  });

  document.getElementById("booking-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const trip = getActiveTrip();
    if (!trip || !bookingDialogCtx) return;
    const title = document.getElementById("booking-title-input").value.trim();
    if (!title) return;
    const payload = {
      type: bookingDialogCtx.type,
      title,
      dateTime: document.getElementById("booking-datetime-input").value.trim(),
      code: document.getElementById("booking-code-input").value.trim(),
      notes: document.getElementById("booking-notes-input").value.trim(),
    };
    if (bookingDialogCtx.mode === "edit") {
      await persist(updateBooking(state, trip.id, bookingDialogCtx.bookingId, payload));
      showToast("Booking updated.");
    } else {
      await persist(addBooking(state, trip.id, payload).state);
      showToast("Booking added.");
    }
    closeDialog("booking-dialog");
    renderApp();
  });

  document.getElementById("booking-delete-btn").addEventListener("click", async () => {
    const trip = getActiveTrip();
    if (!trip || !bookingDialogCtx || bookingDialogCtx.mode !== "edit") return;
    await persist(deleteBooking(state, trip.id, bookingDialogCtx.bookingId));
    closeDialog("booking-dialog");
    renderApp();
    showToast("Booking removed.");
  });

  // Settings events
  document.getElementById("export-docx-btn").addEventListener("click", () => {
    const select = document.getElementById("export-docx-trip-select");
    const tripId = select?.value;
    const trip = state.trips.find((t) => t.id === tripId) || getActiveTrip();
    if (!trip) {
      showToast("Create a trip first to export.");
      return;
    }
    try {
      const { bytes, filename, mimeType } = buildTripDocx(trip, state.history || []);
      const blob = new Blob([bytes], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast(`Exported "${trip.title}" (.docx).`);
    } catch (err) {
      showToast(err.message || "Could not export trip document.");
    }
  });
  document.getElementById("export-json-btn").addEventListener("click", handleExportJson);
  document.getElementById("import-json-input").addEventListener("change", (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    handleImportJson(file);
  });
  document.getElementById("print-trip-btn").addEventListener("click", async () => {
    const trip = getActiveTrip();
    if (!trip) {
      showToast("Create a trip first to print.");
      return;
    }
    await hydratePhotosForState(state);
    buildPrintSheet(trip);
    closeDialog("settings-dialog");
    setTimeout(() => window.print(), 80);
  });
  document.getElementById("load-sample-btn").addEventListener("click", async () => {
    closeDialog("settings-dialog");
    await loadKyotoSample();
  });

  // Lightbox navigation
  document.getElementById("lightbox-prev-btn").addEventListener("click", () => {
    lightboxCtx.index -= 1;
    renderLightbox();
  });
  document.getElementById("lightbox-next-btn").addEventListener("click", () => {
    lightboxCtx.index += 1;
    renderLightbox();
  });
  document.getElementById("lightbox-dialog").addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      lightboxCtx.index -= 1;
      renderLightbox();
    } else if (e.key === "ArrowRight") {
      lightboxCtx.index += 1;
      renderLightbox();
    }
  });

  // Picker dialog delegated actions
  document.getElementById("picker-body").addEventListener("click", async (e) => {
    const trip = getActiveTrip();
    if (!trip || !pickerCtx.ideaId) return;
    const idea = (trip.ideas || []).find((i) => i.id === pickerCtx.ideaId);

    if (e.target.closest("#picker-reroll-btn")) {
      const next = pickRandomIdea(trip, { ...ideaFilters, excludeId: pickerCtx.ideaId });
      if (!next) return showToast("No other unvisited spots match this filter.");
      openPickerDialog(next);
    } else if (e.target.closest("#picker-assign-btn") && idea) {
      const sel = document.getElementById("picker-day-select");
      const targetDay = sel ? sel.value : getTripDayDates(trip.startDate, trip.endDate)[0];
      if (!targetDay) return;
      const dayIdx = getTripDayDates(trip.startDate, trip.endDate).indexOf(targetDay);
      await persist(assignIdeaToDay(state, trip.id, idea.id, targetDay));
      closeDialog("picker-dialog");
      renderApp();
      showToast(`Assigned to Day ${dayIdx + 1}.`);
    } else if (e.target.closest("#picker-visited-btn") && idea) {
      closeDialog("picker-dialog");
      openReviewDialog({ source: "idea", tripId: trip.id, ideaId: idea.id });
    } else if (e.target.closest("#picker-share-btn") && idea) {
      await copyText(formatShareSpotSnippet(idea), e.target.closest("#picker-share-btn"));
    }
  });

  // Review dialog events
  document.getElementById("review-category-picker").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-review-cat]");
    if (!btn || !reviewDialogCtx) return;
    const val = btn.dataset.reviewCat;
    reviewDialogCtx.category = reviewDialogCtx.category === val ? "" : val;
    renderChoicePicker("review-category-picker", STOP_CATEGORIES, reviewDialogCtx.category, "review-cat");
  });

  document.getElementById("review-rating-picker").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-review-rating]");
    if (!btn || !reviewDialogCtx) return;
    reviewDialogCtx.rating = Number(btn.dataset.reviewRating);
    renderReviewRatingPicker();
  });

  document.getElementById("review-goagain-picker").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-review-goagain]");
    if (!btn || !reviewDialogCtx) return;
    reviewDialogCtx.goAgain = btn.dataset.reviewGoagain;
    renderChoicePicker("review-goagain-picker", GO_AGAIN_OPTIONS, reviewDialogCtx.goAgain, "review-goagain");
  });

  document.getElementById("review-vibes-picker").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-review-vibe]");
    if (!btn || !reviewDialogCtx) return;
    const tag = btn.dataset.reviewVibe;
    const idx = reviewDialogCtx.vibeTags.indexOf(tag);
    if (idx >= 0) reviewDialogCtx.vibeTags.splice(idx, 1);
    else reviewDialogCtx.vibeTags.push(tag);
    renderReviewVibesPicker();
  });

  document.getElementById("review-photo-file-input").addEventListener("change", async (e) => {
    const files = Array.from(e.target.files || []);
    e.target.value = "";
    if (!files.length || !reviewDialogCtx) return;
    let added = 0;
    for (const file of files) {
      try {
        const dataUrl = await compressImageFile(file, 1280, 0.78);
        const id = createId("ph");
        pendingPhotos.set(id, dataUrl);
        reviewDialogCtx.photos.push({ id, kind: "local", src: id });
        added += 1;
      } catch (err) {
        showToast(err.message || "Could not add photo.");
      }
    }
    if (added) renderReviewPhotoDrafts();
  });

  document.getElementById("review-photo-url-add-btn").addEventListener("click", () => {
    const input = document.getElementById("review-photo-url-input");
    const url = normalizeUrl(input.value);
    if (!url || !reviewDialogCtx) {
      showToast("Paste a valid http(s) image URL.");
      return;
    }
    reviewDialogCtx.photos.push({ id: createId("ph"), kind: "url", src: url });
    input.value = "";
    renderReviewPhotoDrafts();
  });

  document.getElementById("review-photos-draft").addEventListener("click", (e) => {
    const btn = e.target.closest("[data-remove-review-photo]");
    if (!btn || !reviewDialogCtx) return;
    reviewDialogCtx.photos.splice(Number(btn.dataset.removeReviewPhoto), 1);
    renderReviewPhotoDrafts();
  });

  document.getElementById("review-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!reviewDialogCtx) return;
    const name = document.getElementById("review-name-input").value.trim();
    if (!name) return;

    const newPhotos = {};
    for (const p of reviewDialogCtx.photos) {
      if (p.kind === "local" && pendingPhotos.has(p.src)) {
        newPhotos[p.src] = pendingPhotos.get(p.src);
      }
    }
    if (Object.keys(newPhotos).length) {
      await putPhotos(newPhotos);
      for (const [id, dataUrl] of Object.entries(newPhotos)) photoCache.set(id, dataUrl);
    }

    const reviewInput = {
      name,
      country: document.getElementById("review-country-input").value.trim(),
      visitDate: document.getElementById("review-date-input").value || toIsoDate(new Date()),
      category: reviewDialogCtx.category,
      rating: reviewDialogCtx.rating,
      goAgain: reviewDialogCtx.goAgain,
      vibeTags: reviewDialogCtx.vibeTags,
      comments: document.getElementById("review-comments-input").value.trim(),
      tip: document.getElementById("review-tip-input").value.trim(),
      address: document.getElementById("review-address-input").value.trim(),
      photos: reviewDialogCtx.photos,
    };

    if (reviewDialogCtx.source === "stop" && reviewDialogCtx.tripId && reviewDialogCtx.stopId) {
      await persist(markStopVisited(state, reviewDialogCtx.tripId, reviewDialogCtx.dayDate, reviewDialogCtx.stopId, reviewInput).state);
      showToast("Marked stop as visited.");
    } else if (reviewDialogCtx.source === "idea" && reviewDialogCtx.tripId && reviewDialogCtx.ideaId) {
      await persist(markIdeaVisited(state, reviewDialogCtx.tripId, reviewDialogCtx.ideaId, reviewInput).state);
      showToast("Marked idea as visited.");
    } else if (reviewDialogCtx.mode === "edit" && reviewDialogCtx.historyId) {
      await persist(updateHistoryItem(state, reviewDialogCtx.historyId, reviewInput));
      showToast("Review updated.");
    } else {
      await persist(addHistoryItem(state, reviewInput).state);
      showToast("Saved to History.");
    }
    await prunePhotos(collectReferencedPhotoIds(state));
    pendingPhotos.clear();
    closeDialog("review-dialog");
    renderApp();
  });

  document.getElementById("review-delete-btn").addEventListener("click", async () => {
    if (!reviewDialogCtx || !reviewDialogCtx.historyId) return;
    await persist(deleteHistoryItem(state, reviewDialogCtx.historyId));
    await prunePhotos(collectReferencedPhotoIds(state));
    closeDialog("review-dialog");
    renderApp();
    showToast("Review removed.");
  });

  // Delegated clicks inside main tab panel
  const panel = document.getElementById("tab-panel");
  panel.addEventListener("click", async (e) => {
    const trip = getActiveTrip();

    // Country & rating filter pills
    const ideaCountryBtn = e.target.closest("[data-idea-country-filter]");
    if (ideaCountryBtn) {
      ideaFilters.country = ideaCountryBtn.dataset.ideaCountryFilter;
      renderApp();
      return;
    }
    const histCountryBtn = e.target.closest("[data-history-country-filter]");
    if (histCountryBtn) {
      historyFilters.country = histCountryBtn.dataset.historyCountryFilter;
      renderApp();
      return;
    }
    const histRatingBtn = e.target.closest("[data-history-rating-filter]");
    if (histRatingBtn) {
      historyFilters.ratingFilter = histRatingBtn.dataset.historyRatingFilter;
      renderApp();
      return;
    }

    // Commute mode pill selection inside inline editor
    const modeBtn = e.target.closest("[data-commute-mode]");
    if (modeBtn) {
      const form = modeBtn.closest("[data-commute-form]");
      if (form) {
        form.querySelector('input[name="mode"]').value = modeBtn.dataset.commuteMode;
        form.querySelectorAll("[data-commute-mode]").forEach((b) =>
          b.classList.toggle("is-selected", b === modeBtn)
        );
      }
      return;
    }

    const actionEl = e.target.closest("[data-action]");
    if (!actionEl) return;
    const action = actionEl.dataset.action;

    if (action === "open-new-trip") return openTripForm(null);
    if (action === "load-sample") return loadKyotoSample();

    // History actions work even when there is no active trip
    if (action === "open-add-history") {
      return openReviewDialog({ source: "history" });
    } else if (action === "edit-history") {
      return openReviewDialog({ source: "history", historyId: actionEl.dataset.historyId });
    } else if (action === "delete-history") {
      await persist(deleteHistoryItem(state, actionEl.dataset.historyId));
      await prunePhotos(collectReferencedPhotoIds(state));
      renderApp();
      return showToast("Review deleted.");
    } else if (action === "share-history") {
      const item = getHistoryEntryById(actionEl.dataset.historyId);
      if (item) await copyText(formatShareSpotSnippet(item), actionEl);
      return;
    } else if (action === "open-history-lightbox") {
      return openHistoryLightbox(actionEl.dataset.historyId, Number(actionEl.dataset.photoIndex || 0));
    } else if (action === "reset-history-filters") {
      historyFilters = { country: "All", category: "All", ratingFilter: "All", query: "" };
      return renderApp();
    } else if (action === "add-history-to-trip" && trip) {
      const histId = actionEl.dataset.historyId;
      const sel = panel.querySelector(`[data-history-trip-target="${CSS.escape(histId)}"]`);
      const target = sel ? sel.value : "ideas";
      await persist(addHistoryToTrip(state, histId, trip.id, target));
      if (target === "ideas") {
        showToast(`Added to ${trip.title} Ideas.`);
      } else {
        const dayIdx = getTripDayDates(trip.startDate, trip.endDate).indexOf(target);
        showToast(`Added to Day ${dayIdx + 1}.`);
      }
      return;
    }

    if (!trip) return;

    if (action === "add-stop") {
      openStopDialog(actionEl.dataset.day, null);
    } else if (action === "edit-stop") {
      openStopDialog(actionEl.dataset.day, actionEl.dataset.stopId);
    } else if (action === "mark-stop-visited") {
      openReviewDialog({
        source: "stop",
        tripId: trip.id,
        dayDate: actionEl.dataset.day,
        stopId: actionEl.dataset.stopId,
      });
    } else if (action === "move-stop-up" || action === "move-stop-down") {
      const day = actionEl.dataset.day;
      const stopId = actionEl.dataset.stopId;
      const list = trip.stopsByDay[day] || [];
      const idx = list.findIndex((s) => s.id === stopId);
      if (idx === -1) return;
      const target = action === "move-stop-up" ? idx - 1 : idx + 1;
      await persist(reorderStop(state, trip.id, day, stopId, target));
      renderApp();
    } else if (action === "edit-commute") {
      editingCommuteKey = `${actionEl.dataset.day}::${actionEl.dataset.stopId}`;
      renderApp();
      const input = panel.querySelector('[data-commute-form] input[name="minutes"]');
      if (input) input.focus();
    } else if (action === "cancel-commute") {
      editingCommuteKey = null;
      renderApp();
    } else if (action === "clear-commute") {
      await persist(setCommuteFromPrev(state, trip.id, actionEl.dataset.day, actionEl.dataset.stopId, null));
      editingCommuteKey = null;
      renderApp();
    } else if (action === "open-lightbox") {
      openLightbox(actionEl.dataset.day, actionEl.dataset.stopId, Number(actionEl.dataset.photoIndex || 0));
    } else if (action === "open-add-idea") {
      openIdeaDialog(null);
    } else if (action === "edit-idea") {
      openIdeaDialog(actionEl.dataset.ideaId);
    } else if (action === "delete-idea") {
      await persist(deleteIdea(state, trip.id, actionEl.dataset.ideaId));
      renderApp();
      showToast("Idea deleted.");
    } else if (action === "share-idea") {
      const idea = (trip.ideas || []).find((i) => i.id === actionEl.dataset.ideaId);
      if (idea) await copyText(formatShareSpotSnippet(idea), actionEl);
    } else if (action === "mark-idea-visited") {
      openReviewDialog({ source: "idea", tripId: trip.id, ideaId: actionEl.dataset.ideaId });
    } else if (action === "reset-idea-filters") {
      ideaFilters = { country: "All", category: "All" };
      renderApp();
    } else if (action === "pick-random-idea") {
      const picked = pickRandomIdea(trip, ideaFilters);
      if (!picked) {
        showToast("No unvisited ideas match this filter.");
      } else {
        openPickerDialog(picked);
      }
    } else if (action === "assign-idea") {
      const ideaId = actionEl.dataset.ideaId;
      const sel = panel.querySelector(`[data-assign-day-select="${CSS.escape(ideaId)}"]`);
      const targetDay = sel ? sel.value : getTripDayDates(trip.startDate, trip.endDate)[0];
      if (!targetDay) return;
      const dayIdx = getTripDayDates(trip.startDate, trip.endDate).indexOf(targetDay);
      await persist(assignIdeaToDay(state, trip.id, ideaId, targetDay));
      renderApp();
      showToast(`Moved to Day ${dayIdx + 1}.`);
    } else if (action === "open-add-booking") {
      openBookingDialog(null);
    } else if (action === "edit-booking") {
      openBookingDialog(actionEl.dataset.bookingId);
    } else if (action === "delete-booking") {
      await persist(deleteBooking(state, trip.id, actionEl.dataset.bookingId));
      renderApp();
      showToast("Booking deleted.");
    } else if (action === "copy-code") {
      await copyText(actionEl.dataset.code || "", actionEl);
    } else if (action === "delete-packing") {
      await persist(deletePackingItem(state, trip.id, actionEl.dataset.itemId));
      renderApp();
    } else if (action === "uncheck-all-packing") {
      await persist(uncheckAllPacking(state, trip.id));
      renderApp();
      showToast("Unchecked all items.");
    } else if (action === "load-starter-packing") {
      const { state: nextState, added } = loadStarterPacking(state, trip.id);
      await persist(nextState);
      renderApp();
      showToast(added ? `Added ${added} starter items.` : "All starter items are already on your list.");
    }
  });

  // Delegated form submits inside tab panel (commute editor, quick idea, quick packing)
  panel.addEventListener("submit", async (e) => {
    const trip = getActiveTrip();
    if (!trip) return;

    const commuteForm = e.target.closest("[data-commute-form]");
    if (commuteForm) {
      e.preventDefault();
      const day = commuteForm.dataset.day;
      const stopId = commuteForm.dataset.stopId;
      const mode = commuteForm.querySelector('input[name="mode"]').value;
      const minutes = Number(commuteForm.querySelector('input[name="minutes"]').value);
      const note = commuteForm.querySelector('input[name="note"]').value.trim();
      await persist(setCommuteFromPrev(state, trip.id, day, stopId, { mode, minutes, note }));
      editingCommuteKey = null;
      renderApp();
      return;
    }

    const ideaForm = e.target.closest("[data-quick-idea-form]");
    if (ideaForm) {
      e.preventDefault();
      const name = ideaForm.name.value.trim();
      const country = ideaForm.country ? ideaForm.country.value.trim() : trip.country || "";
      const category = ideaForm.category.value;
      if (!name) return;
      await persist(addIdea(state, trip.id, { name, country, category }).state);
      renderApp();
      showToast("Idea added.");
      return;
    }

    const packForm = e.target.closest("[data-quick-packing-form]");
    if (packForm) {
      e.preventDefault();
      const text = packForm.text.value.trim();
      const category = packForm.category.value;
      if (!text) return;
      await persist(addPackingItem(state, trip.id, text, category));
      renderApp();
      const input = panel.querySelector('[data-quick-packing-form] input[name="text"]');
      if (input) input.focus();
    }
  });

  // Live search input inside History (updates feed only to preserve focus & caret)
  panel.addEventListener("input", (e) => {
    if (e.target.id === "history-search-input") {
      historyFilters.query = e.target.value;
      const feed = document.getElementById("history-feed");
      if (feed) feed.innerHTML = renderHistoryFeedHtml(getActiveTrip());
    }
  });

  // Delegated changes (filters, move-stop-to-day select, packing checkbox)
  panel.addEventListener("change", async (e) => {
    if (e.target.matches("[data-idea-category-filter]")) {
      ideaFilters.category = e.target.value;
      renderApp();
      return;
    }
    if (e.target.matches("[data-history-category-filter]")) {
      historyFilters.category = e.target.value;
      renderApp();
      return;
    }

    const trip = getActiveTrip();
    if (!trip) return;

    const moveSel = e.target.closest("[data-move-day-select]");
    if (moveSel) {
      const fromDay = moveSel.dataset.fromDay;
      const toDay = moveSel.value;
      const stopId = moveSel.dataset.stopId;
      if (fromDay !== toDay) {
        const dayIdx = getTripDayDates(trip.startDate, trip.endDate).indexOf(toDay);
        await persist(moveStopToDay(state, trip.id, fromDay, stopId, toDay));
        renderApp();
        showToast(`Moved to Day ${dayIdx + 1}.`);
      }
      return;
    }

    const packToggle = e.target.closest("[data-toggle-packing]");
    if (packToggle) {
      await persist(togglePackingItem(state, trip.id, packToggle.dataset.togglePacking));
      renderApp();
    }
  });

  // Desktop drag-and-drop reordering within a day
  panel.addEventListener("dragstart", (e) => {
    const card = e.target.closest(".stop-card[draggable='true']");
    if (!card) return;
    dragCtx = { dayDate: card.dataset.day, stopId: card.dataset.stopId };
    card.classList.add("is-dragging");
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", card.dataset.stopId);
  });

  panel.addEventListener("dragover", (e) => {
    if (!dragCtx) return;
    const card = e.target.closest(".stop-card[draggable='true']");
    if (!card || card.dataset.day !== dragCtx.dayDate || card.dataset.stopId === dragCtx.stopId) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    panel.querySelectorAll(".stop-card.drag-over").forEach((el) => el.classList.remove("drag-over"));
    card.classList.add("drag-over");
  });

  panel.addEventListener("dragleave", (e) => {
    const card = e.target.closest(".stop-card");
    if (card) card.classList.remove("drag-over");
  });

  panel.addEventListener("drop", async (e) => {
    if (!dragCtx) return;
    const card = e.target.closest(".stop-card[draggable='true']");
    panel.querySelectorAll(".stop-card.drag-over, .stop-card.is-dragging").forEach((el) =>
      el.classList.remove("drag-over", "is-dragging")
    );
    if (!card || card.dataset.day !== dragCtx.dayDate || card.dataset.stopId === dragCtx.stopId) {
      dragCtx = null;
      return;
    }
    e.preventDefault();
    const trip = getActiveTrip();
    if (trip) {
      const targetIndex = Number(card.dataset.index);
      await persist(reorderStop(state, trip.id, dragCtx.dayDate, dragCtx.stopId, targetIndex));
      renderApp();
    }
    dragCtx = null;
  });

  panel.addEventListener("dragend", () => {
    panel.querySelectorAll(".stop-card.drag-over, .stop-card.is-dragging").forEach((el) =>
      el.classList.remove("drag-over", "is-dragging")
    );
    dragCtx = null;
  });

  window.addEventListener("beforeprint", () => {
    buildPrintSheet(getActiveTrip());
  });
}

// --- Bootstrap ---
async function init() {
  bindEvents();
  try {
    let loaded = await loadState();
    if (!loaded || !Array.isArray(loaded.trips)) {
      const seed = createSeedState();
      await putPhotos(seed.photos);
      for (const [id, dataUrl] of Object.entries(seed.photos)) photoCache.set(id, dataUrl);
      await saveState(seed.state);
      loaded = seed.state;
    }
    state = migrateState(loaded);
    const savedMeta = await loadMeta(SYNC_META_KEY);
    if (savedMeta && typeof savedMeta === "object") {
      syncMeta = { ...syncMeta, ...savedMeta };
    }
    await hydratePhotosForState(state);
  } catch (err) {
    console.error("IndexedDB unavailable, falling back to in-memory seed:", err);
    const seed = createSeedState();
    for (const [id, dataUrl] of Object.entries(seed.photos)) photoCache.set(id, dataUrl);
    state = seed.state;
    showToast("Local storage unavailable; changes won't persist.");
  }

  updateSyncIndicators();
  renderApp();

  // Connect to Supabase non-blockingly after local render so offline startup stays instant.
  if (navigator.onLine !== false) {
    refreshSyncSession({ quiet: true });
  }

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch((err) => {
        console.warn("Service worker registration skipped:", err);
      });
    });
  }
}

init();
