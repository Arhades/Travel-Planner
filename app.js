import {
  BOOKING_TYPES,
  PACKING_CATEGORIES,
  STOP_CATEGORIES,
  TRANSIT_MODES,
  addBooking,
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
  deleteIdea,
  deletePackingItem,
  deleteStop,
  deleteTrip,
  formatDateRange,
  formatDayHeading,
  formatDayPill,
  formatDuration,
  formatMoney,
  formatTimeRange,
  getDayStats,
  getMapsHref,
  getPackingCounts,
  getTripCostTotal,
  getTripDayDates,
  loadStarterPacking,
  moveStopToDay,
  moveStopToIdeas,
  normalizeUrl,
  reorderStop,
  setActiveTrip,
  setCommuteFromPrev,
  toIsoDate,
  togglePackingItem,
  uncheckAllPacking,
  updateBooking,
  updateIdea,
  updateStop,
  updateTrip,
  validateAndNormalizeImport,
} from "./store.js";
import {
  compressImageFile,
  getPhotos,
  loadState,
  prunePhotos,
  putPhoto,
  putPhotos,
  saveState,
} from "./db.js";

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
let lightboxCtx = { photos: [], index: 0 };
let dragCtx = null; // { dayDate, stopId }
let dayObserver = null;
let toastTimer = null;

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

async function persist(nextState) {
  state = nextState;
  try {
    await saveState(state);
  } catch (err) {
    console.error("Failed to save state:", err);
    showToast("Could not save changes locally.");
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
                            ? `<a class="stop-address-link" href="${esc(mapsHref)}" target="_blank" rel="noopener noreferrer">
                                ${ICONS.pin}<span>${esc(stop.address)}</span>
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
                      days.length > 1
                        ? `<div class="stop-card-footer">
                            <select class="stop-move-select" data-move-day-select data-from-day="${esc(dayDate)}" data-stop-id="${esc(stop.id)}" aria-label="Move stop to another day">
                              ${daySelectOptions}
                            </select>
                            <button type="button" class="btn btn-quiet btn-sm" data-action="edit-stop" data-day="${esc(dayDate)}" data-stop-id="${esc(stop.id)}">Details</button>
                          </div>`
                        : ""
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
  const ideas = trip.ideas || [];

  const listHtml = ideas.length
    ? `<div class="card-list">
        ${ideas
          .map((idea) => {
            const mapsHref = idea.address ? getMapsHref(idea.address) : "";
            const dayOptions = days
              .map((d, i) => {
                const p = formatDayPill(d, i);
                return `<option value="${esc(d)}">${esc(p.title)} · ${esc(p.sub)}</option>`;
              })
              .join("");
            return `
              <article class="item-card" data-idea-id="${esc(idea.id)}">
                <div class="item-card-head">
                  <div>
                    ${
                      idea.category || (idea.cost !== null && idea.cost > 0)
                        ? `<div class="stop-meta-row">
                            ${idea.category ? `<span class="pill ${catPillClass(idea.category)}">${esc(idea.category)}</span>` : ""}
                            ${idea.cost !== null && idea.cost > 0 ? `<span class="stop-cost">${esc(formatMoney(idea.cost, trip.currency))}</span>` : ""}
                          </div>`
                        : ""
                    }
                    <h3 class="item-card-title">${esc(idea.name)}</h3>
                    ${idea.notes ? `<p class="stop-notes">${esc(idea.notes)}</p>` : ""}
                    ${
                      mapsHref
                        ? `<a class="stop-address-link" href="${esc(mapsHref)}" target="_blank" rel="noopener noreferrer">${ICONS.pin}<span>${esc(idea.address)}</span></a>`
                        : ""
                    }
                  </div>
                  <div class="stop-actions">
                    <button type="button" class="icon-btn" data-action="edit-idea" data-idea-id="${esc(idea.id)}" aria-label="Edit idea">${ICONS.edit}</button>
                    <button type="button" class="icon-btn" data-action="delete-idea" data-idea-id="${esc(idea.id)}" aria-label="Delete idea">${ICONS.trash}</button>
                  </div>
                </div>
                ${
                  days.length
                    ? `<div class="assign-row">
                        <select data-assign-day-select="${esc(idea.id)}" aria-label="Choose day">${dayOptions}</select>
                        <button type="button" class="btn btn-primary btn-sm" data-action="assign-idea" data-idea-id="${esc(idea.id)}">Assign to day</button>
                      </div>`
                    : ""
                }
              </article>
            `;
          })
          .join("")}
      </div>`
    : `<div class="empty-state">
        <h3>Save spots for later</h3>
        <p>Drop cafés, viewpoints, and shops here before assigning them to a specific day.</p>
      </div>`;

  panel.innerHTML = `
    <div class="section-header">
      <div>
        <h2 class="section-title">Ideas</h2>
        <p class="section-subtitle">${ideas.length} unscheduled ${ideas.length === 1 ? "place" : "places"}</p>
      </div>
      <button type="button" class="btn btn-secondary btn-sm" data-action="open-add-idea">
        ${ICONS.plus}<span>Add details</span>
      </button>
    </div>
    <form class="quick-add-bar" data-quick-idea-form>
      <input type="text" name="name" maxlength="100" required placeholder="Quick-add a place to visit…" aria-label="Place name" autocomplete="off" />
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

function renderApp() {
  renderHeader();
  renderTabButtons();
  const trip = getActiveTrip();
  renderDayJumpBar(trip);
  const panel = document.getElementById("tab-panel");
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
  document.getElementById("settings-btn").addEventListener("click", openSettings);
  document.getElementById("switcher-new-trip-btn").addEventListener("click", () => openTripForm(null));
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

  // Delegated clicks inside main tab panel
  const panel = document.getElementById("tab-panel");
  panel.addEventListener("click", async (e) => {
    const trip = getActiveTrip();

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
    if (!trip) return;

    if (action === "add-stop") {
      openStopDialog(actionEl.dataset.day, null);
    } else if (action === "edit-stop") {
      openStopDialog(actionEl.dataset.day, actionEl.dataset.stopId);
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
      const category = ideaForm.category.value;
      if (!name) return;
      await persist(addIdea(state, trip.id, { name, category }).state);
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

  // Delegated changes (move-stop-to-day select, packing checkbox)
  panel.addEventListener("change", async (e) => {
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
    state = loaded;
    await hydratePhotosForState(state);
  } catch (err) {
    console.error("IndexedDB unavailable, falling back to in-memory seed:", err);
    const seed = createSeedState();
    for (const [id, dataUrl] of Object.entries(seed.photos)) photoCache.set(id, dataUrl);
    state = seed.state;
    showToast("Local storage unavailable; changes won't persist.");
  }

  renderApp();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch((err) => {
        console.warn("Service worker registration skipped:", err);
      });
    });
  }
}

init();
