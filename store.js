export const SCHEMA_VERSION = 1;
export const MAX_TRIP_DAYS = 90;

export const STOP_CATEGORIES = [
  "Food",
  "Sightseeing",
  "Stay",
  "Shopping",
  "Activity",
  "Transit",
];

export const TRANSIT_MODES = [
  { id: "walk", label: "walk" },
  { id: "train", label: "train" },
  { id: "drive", label: "drive" },
  { id: "bus", label: "bus" },
  { id: "bike", label: "bike" },
  { id: "ferry", label: "ferry" },
];

export const BOOKING_TYPES = ["Flight", "Stay", "Transit", "Ticket"];

export const PACKING_CATEGORIES = [
  "Essentials",
  "Tech",
  "Clothes",
  "Toiletries",
  "Other",
];

export const STARTER_PACKING = [
  { text: "Passport", category: "Essentials" },
  { text: "Travel insurance & ID", category: "Essentials" },
  { text: "Offline maps & eSIM", category: "Essentials" },
  { text: "Phone charger & cable", category: "Tech" },
  { text: "Universal power adapter", category: "Tech" },
  { text: "Power bank", category: "Tech" },
  { text: "Comfortable walking shoes", category: "Clothes" },
  { text: "Weather layer / jacket", category: "Clothes" },
  { text: "Daily outfits", category: "Clothes" },
  { text: "Toothbrush & toiletries", category: "Toiletries" },
  { text: "Medications", category: "Toiletries" },
  { text: "Reusable water bottle", category: "Other" },
];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

let idCounter = 0;
export function createId(prefix = "id") {
  idCounter += 1;
  const rand =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}${rand}`;
}

export function parseLocalDate(iso) {
  if (typeof iso !== "string") return null;
  const m = ISO_DATE_RE.exec(iso.trim());
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const date = new Date(y, mo - 1, d);
  if (date.getFullYear() !== y || date.getMonth() !== mo - 1 || date.getDate() !== d) return null;
  return date;
}

export function toIsoDate(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getTripDayDates(startDate, endDate) {
  const start = parseLocalDate(startDate);
  const end = parseLocalDate(endDate);
  if (!start || !end || end < start) return [];
  const days = [];
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  while (cursor <= end && days.length < MAX_TRIP_DAYS) {
    days.push(toIsoDate(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return days;
}

export function formatDayHeading(iso, dayIndex) {
  const d = parseLocalDate(iso);
  if (!d) return `Day ${dayIndex + 1}`;
  return `Day ${dayIndex + 1} · ${WEEKDAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}`;
}

export function formatDayPill(iso, dayIndex) {
  const d = parseLocalDate(iso);
  if (!d) return { title: `Day ${dayIndex + 1}`, sub: "" };
  return { title: `Day ${dayIndex + 1}`, sub: `${MONTHS[d.getMonth()]} ${d.getDate()}` };
}

export function formatDateRange(startDate, endDate) {
  const s = parseLocalDate(startDate);
  const e = parseLocalDate(endDate);
  if (!s) return "";
  if (!e || startDate === endDate) return `${MONTHS[s.getMonth()]} ${s.getDate()}, ${s.getFullYear()}`;
  if (s.getFullYear() === e.getFullYear()) {
    return `${MONTHS[s.getMonth()]} ${s.getDate()} – ${MONTHS[e.getMonth()]} ${e.getDate()}, ${s.getFullYear()}`;
  }
  return `${MONTHS[s.getMonth()]} ${s.getDate()}, ${s.getFullYear()} – ${MONTHS[e.getMonth()]} ${e.getDate()}, ${e.getFullYear()}`;
}

export function sanitizeTime(raw) {
  if (typeof raw !== "string") return "";
  const t = raw.trim();
  return TIME_RE.test(t) ? t : "";
}

export function formatTimeRange(startTime, endTime) {
  const s = sanitizeTime(startTime);
  const e = sanitizeTime(endTime);
  if (s && e) return `${s} – ${e}`;
  return s || e || "";
}

export function formatDuration(minutes) {
  const m = Math.max(0, Math.round(Number(minutes) || 0));
  if (m === 0) return "0 min";
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem === 0 ? `${h}h` : `${h}h ${rem}m`;
}

export function sanitizeCost(raw) {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.round(n * 100) / 100;
}

export function formatMoney(amount, currency = "$") {
  const n = Number(amount);
  if (!Number.isFinite(n)) return "";
  const rounded = Math.round(n * 100) / 100;
  const isWhole = Math.abs(rounded - Math.round(rounded)) < 0.001;
  const numStr = isWhole
    ? Math.round(rounded).toLocaleString("en-US")
    : rounded.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `${currency || "$"}${numStr}`;
}

export function normalizeUrl(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) return "";
  const withScheme = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-z0-9.-]+\.[a-z]{2,}(\/|$|\?|#)/i.test(trimmed)
      ? `https://${trimmed}`
      : "";
  if (!withScheme) return "";
  try {
    const u = new URL(withScheme);
    if (u.protocol !== "http:" && u.protocol !== "https:") return "";
    return u.toString();
  } catch {
    return "";
  }
}

export function getMapsHref(addressOrUrl) {
  if (typeof addressOrUrl !== "string") return "";
  const trimmed = addressOrUrl.trim();
  if (!trimmed) return "";
  const direct = normalizeUrl(trimmed);
  if (direct) return direct;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(trimmed)}`;
}

function sanitizePhoto(p) {
  if (!p || typeof p !== "object") return null;
  if (p.kind === "local" && typeof p.src === "string" && p.src.trim()) {
    return { id: typeof p.id === "string" && p.id ? p.id : createId("ph"), kind: "local", src: p.src.trim() };
  }
  if (p.kind === "url" && typeof p.src === "string") {
    const url = normalizeUrl(p.src);
    if (!url) return null;
    return { id: typeof p.id === "string" && p.id ? p.id : createId("ph"), kind: "url", src: url };
  }
  return null;
}

function sanitizeCover(c) {
  if (!c || typeof c !== "object") return null;
  if (c.kind === "local" && typeof c.src === "string" && c.src.trim()) {
    return { kind: "local", src: c.src.trim() };
  }
  if (c.kind === "url" && typeof c.src === "string") {
    const url = normalizeUrl(c.src);
    return url ? { kind: "url", src: url } : null;
  }
  return null;
}

function sanitizeCommute(c) {
  if (!c || typeof c !== "object") return null;
  const mode = TRANSIT_MODES.some((t) => t.id === c.mode) ? c.mode : "walk";
  const minutes = Math.round(Number(c.minutes));
  const note = typeof c.note === "string" ? c.note.trim().slice(0, 120) : "";
  if (!Number.isFinite(minutes) || minutes < 0) return null;
  if (minutes === 0 && !note) return null;
  return { mode, minutes: Math.min(minutes, 1440), note };
}

function updateTripById(state, tripId, updater) {
  const idx = state.trips.findIndex((t) => t.id === tripId);
  if (idx === -1) return state;
  const nextTrips = state.trips.slice();
  nextTrips[idx] = updater(state.trips[idx]);
  return { ...state, trips: nextTrips };
}

function getActiveOrById(state, tripId) {
  const id = tripId || state.activeTripId;
  return state.trips.find((t) => t.id === id) || null;
}

// --- Trip CRUD ---

export function createEmptyState() {
  return { version: SCHEMA_VERSION, activeTripId: null, trips: [] };
}

export function setActiveTrip(state, tripId) {
  if (!state.trips.some((t) => t.id === tripId)) return state;
  return { ...state, activeTripId: tripId };
}

export function createTrip(state, input) {
  const title = (input.title || "").trim();
  const startDate = parseLocalDate(input.startDate) ? input.startDate.trim() : toIsoDate(new Date());
  const endDate =
    parseLocalDate(input.endDate) && input.endDate.trim() >= startDate ? input.endDate.trim() : startDate;
  if (!title) throw new Error("Trip title is required.");
  const trip = {
    id: createId("trip"),
    title: title.slice(0, 80),
    startDate,
    endDate,
    currency: typeof input.currency === "string" && input.currency.trim() ? input.currency.trim().slice(0, 4) : "$",
    isSample: Boolean(input.isSample),
    cover: sanitizeCover(input.cover),
    stopsByDay: {},
    ideas: [],
    bookings: [],
    packing: [],
  };
  return {
    state: {
      ...state,
      activeTripId: trip.id,
      trips: [...state.trips, trip],
    },
    trip,
  };
}

export function updateTrip(state, tripId, patch) {
  let rescuedCount = 0;
  const nextState = updateTripById(state, tripId, (trip) => {
    const title = patch.title !== undefined ? patch.title.trim().slice(0, 80) : trip.title;
    if (!title) return trip;
    const startDate =
      patch.startDate !== undefined && parseLocalDate(patch.startDate) ? patch.startDate.trim() : trip.startDate;
    const rawEnd =
      patch.endDate !== undefined && parseLocalDate(patch.endDate) ? patch.endDate.trim() : trip.endDate;
    const endDate = rawEnd >= startDate ? rawEnd : startDate;
    const validDays = new Set(getTripDayDates(startDate, endDate));

    // Rescue any stops whose date falls outside the updated range into Ideas so nothing is lost.
    const nextStopsByDay = {};
    const rescuedIdeas = [];
    for (const [dayKey, stops] of Object.entries(trip.stopsByDay)) {
      if (validDays.has(dayKey)) {
        nextStopsByDay[dayKey] = stops;
      } else if (Array.isArray(stops) && stops.length > 0) {
        for (const s of stops) {
          rescuedIdeas.push({
            id: s.id,
            name: s.name,
            category: s.category || "",
            address: s.address || "",
            notes: s.notes || "",
            cost: sanitizeCost(s.cost),
            photos: Array.isArray(s.photos) ? s.photos : [],
          });
        }
      }
    }
    rescuedCount = rescuedIdeas.length;

    return {
      ...trip,
      title,
      startDate,
      endDate,
      currency:
        patch.currency !== undefined && patch.currency.trim()
          ? patch.currency.trim().slice(0, 4)
          : trip.currency,
      cover: patch.cover !== undefined ? sanitizeCover(patch.cover) : trip.cover,
      isSample: patch.isSample !== undefined ? Boolean(patch.isSample) : trip.isSample,
      stopsByDay: nextStopsByDay,
      ideas: rescuedIdeas.length ? [...trip.ideas, ...rescuedIdeas] : trip.ideas,
    };
  });
  return { state: nextState, rescuedCount };
}

export function deleteTrip(state, tripId) {
  const nextTrips = state.trips.filter((t) => t.id !== tripId);
  if (nextTrips.length === state.trips.length) return state;
  const activeTripId =
    state.activeTripId === tripId ? (nextTrips.length ? nextTrips[0].id : null) : state.activeTripId;
  return { ...state, activeTripId, trips: nextTrips };
}

// --- Stop CRUD ---

function normalizeDayStops(stops) {
  return stops.map((s, i) => (i === 0 && s.commuteFromPrev ? { ...s, commuteFromPrev: null } : s));
}

export function addStop(state, tripId, dayDate, input) {
  const name = (input.name || "").trim();
  if (!name) throw new Error("Place name is required.");
  const stop = {
    id: createId("stop"),
    name: name.slice(0, 100),
    category: STOP_CATEGORIES.includes(input.category) ? input.category : "",
    address: typeof input.address === "string" ? input.address.trim().slice(0, 300) : "",
    startTime: sanitizeTime(input.startTime),
    endTime: sanitizeTime(input.endTime),
    notes: typeof input.notes === "string" ? input.notes.trim().slice(0, 600) : "",
    cost: sanitizeCost(input.cost),
    photos: Array.isArray(input.photos) ? input.photos.map(sanitizePhoto).filter(Boolean) : [],
    commuteFromPrev: sanitizeCommute(input.commuteFromPrev),
  };
  const nextState = updateTripById(state, tripId, (trip) => {
    const existing = trip.stopsByDay[dayDate] || [];
    const nextStops = normalizeDayStops([...existing, stop]);
    return {
      ...trip,
      isSample: false,
      stopsByDay: { ...trip.stopsByDay, [dayDate]: nextStops },
    };
  });
  return { state: nextState, stop };
}

export function updateStop(state, tripId, dayDate, stopId, patch) {
  return updateTripById(state, tripId, (trip) => {
    const existing = trip.stopsByDay[dayDate];
    if (!existing) return trip;
    const idx = existing.findIndex((s) => s.id === stopId);
    if (idx === -1) return trip;
    const prev = existing[idx];
    const nextName = patch.name !== undefined ? patch.name.trim().slice(0, 100) : prev.name;
    if (!nextName) return trip;
    const updated = {
      ...prev,
      name: nextName,
      category:
        patch.category !== undefined
          ? STOP_CATEGORIES.includes(patch.category)
            ? patch.category
            : ""
          : prev.category,
      address: patch.address !== undefined ? patch.address.trim().slice(0, 300) : prev.address,
      startTime: patch.startTime !== undefined ? sanitizeTime(patch.startTime) : prev.startTime,
      endTime: patch.endTime !== undefined ? sanitizeTime(patch.endTime) : prev.endTime,
      notes: patch.notes !== undefined ? patch.notes.trim().slice(0, 600) : prev.notes,
      cost: patch.cost !== undefined ? sanitizeCost(patch.cost) : prev.cost,
      photos:
        patch.photos !== undefined
          ? (Array.isArray(patch.photos) ? patch.photos.map(sanitizePhoto).filter(Boolean) : [])
          : prev.photos,
    };
    const nextStops = existing.slice();
    nextStops[idx] = updated;
    return {
      ...trip,
      stopsByDay: { ...trip.stopsByDay, [dayDate]: nextStops },
    };
  });
}

export function deleteStop(state, tripId, dayDate, stopId) {
  return updateTripById(state, tripId, (trip) => {
    const existing = trip.stopsByDay[dayDate];
    if (!existing) return trip;
    const nextStops = normalizeDayStops(existing.filter((s) => s.id !== stopId));
    return {
      ...trip,
      stopsByDay: { ...trip.stopsByDay, [dayDate]: nextStops },
    };
  });
}

export function reorderStop(state, tripId, dayDate, stopId, targetIndex) {
  return updateTripById(state, tripId, (trip) => {
    const existing = trip.stopsByDay[dayDate];
    if (!existing || existing.length < 2) return trip;
    const fromIdx = existing.findIndex((s) => s.id === stopId);
    if (fromIdx === -1) return trip;
    const clampedTarget = Math.max(0, Math.min(existing.length - 1, targetIndex));
    if (fromIdx === clampedTarget) return trip;
    const next = existing.slice();
    const [item] = next.splice(fromIdx, 1);
    next.splice(clampedTarget, 0, item);
    return {
      ...trip,
      stopsByDay: { ...trip.stopsByDay, [dayDate]: normalizeDayStops(next) },
    };
  });
}

export function moveStopToDay(state, tripId, fromDate, stopId, toDate) {
  if (fromDate === toDate) return state;
  return updateTripById(state, tripId, (trip) => {
    const fromStops = trip.stopsByDay[fromDate];
    if (!fromStops) return trip;
    const idx = fromStops.findIndex((s) => s.id === stopId);
    if (idx === -1) return trip;
    const item = { ...fromStops[idx], commuteFromPrev: null };
    const nextFrom = normalizeDayStops(fromStops.filter((s) => s.id !== stopId));
    const nextTo = normalizeDayStops([...(trip.stopsByDay[toDate] || []), item]);
    return {
      ...trip,
      stopsByDay: { ...trip.stopsByDay, [fromDate]: nextFrom, [toDate]: nextTo },
    };
  });
}

export function moveStopToIdeas(state, tripId, fromDate, stopId) {
  return updateTripById(state, tripId, (trip) => {
    const fromStops = trip.stopsByDay[fromDate];
    if (!fromStops) return trip;
    const stop = fromStops.find((s) => s.id === stopId);
    if (!stop) return trip;
    const idea = {
      id: createId("idea"),
      name: stop.name,
      category: stop.category || "",
      address: stop.address || "",
      notes: stop.notes || "",
      cost: sanitizeCost(stop.cost),
      photos: Array.isArray(stop.photos) ? stop.photos : [],
    };
    const nextFrom = normalizeDayStops(fromStops.filter((s) => s.id !== stopId));
    return {
      ...trip,
      stopsByDay: { ...trip.stopsByDay, [fromDate]: nextFrom },
      ideas: [...trip.ideas, idea],
    };
  });
}

export function setCommuteFromPrev(state, tripId, dayDate, stopId, commuteOrNull) {
  return updateTripById(state, tripId, (trip) => {
    const existing = trip.stopsByDay[dayDate];
    if (!existing) return trip;
    const idx = existing.findIndex((s) => s.id === stopId);
    if (idx <= 0) return trip;
    const next = existing.slice();
    next[idx] = { ...next[idx], commuteFromPrev: commuteOrNull ? sanitizeCommute(commuteOrNull) : null };
    return {
      ...trip,
      stopsByDay: { ...trip.stopsByDay, [dayDate]: next },
    };
  });
}

// --- Stats ---

export function getDayStats(trip, dayDate) {
  if (!trip) return { stopCount: 0, transitMinutes: 0, costTotal: 0 };
  const stops = trip.stopsByDay[dayDate] || [];
  let transitMinutes = 0;
  let costTotal = 0;
  for (let i = 0; i < stops.length; i++) {
    const s = stops[i];
    if (i > 0 && s.commuteFromPrev && Number.isFinite(s.commuteFromPrev.minutes)) {
      transitMinutes += s.commuteFromPrev.minutes;
    }
    if (Number.isFinite(s.cost)) costTotal += s.cost;
  }
  return {
    stopCount: stops.length,
    transitMinutes,
    costTotal: Math.round(costTotal * 100) / 100,
  };
}

export function getTripCostTotal(trip) {
  if (!trip) return 0;
  let total = 0;
  for (const dayDate of getTripDayDates(trip.startDate, trip.endDate)) {
    total += getDayStats(trip, dayDate).costTotal;
  }
  return Math.round(total * 100) / 100;
}

// --- Ideas CRUD ---

export function addIdea(state, tripId, input) {
  const name = (input.name || "").trim();
  if (!name) throw new Error("Idea name is required.");
  const idea = {
    id: createId("idea"),
    name: name.slice(0, 100),
    category: STOP_CATEGORIES.includes(input.category) ? input.category : "",
    address: typeof input.address === "string" ? input.address.trim().slice(0, 300) : "",
    notes: typeof input.notes === "string" ? input.notes.trim().slice(0, 600) : "",
    cost: sanitizeCost(input.cost),
    photos: Array.isArray(input.photos) ? input.photos.map(sanitizePhoto).filter(Boolean) : [],
  };
  const nextState = updateTripById(state, tripId, (trip) => ({
    ...trip,
    ideas: [...trip.ideas, idea],
  }));
  return { state: nextState, idea };
}

export function updateIdea(state, tripId, ideaId, patch) {
  return updateTripById(state, tripId, (trip) => {
    const idx = trip.ideas.findIndex((i) => i.id === ideaId);
    if (idx === -1) return trip;
    const prev = trip.ideas[idx];
    const nextName = patch.name !== undefined ? patch.name.trim().slice(0, 100) : prev.name;
    if (!nextName) return trip;
    const nextIdeas = trip.ideas.slice();
    nextIdeas[idx] = {
      ...prev,
      name: nextName,
      category:
        patch.category !== undefined
          ? STOP_CATEGORIES.includes(patch.category)
            ? patch.category
            : ""
          : prev.category,
      address: patch.address !== undefined ? patch.address.trim().slice(0, 300) : prev.address,
      notes: patch.notes !== undefined ? patch.notes.trim().slice(0, 600) : prev.notes,
      cost: patch.cost !== undefined ? sanitizeCost(patch.cost) : prev.cost,
      photos:
        patch.photos !== undefined
          ? (Array.isArray(patch.photos) ? patch.photos.map(sanitizePhoto).filter(Boolean) : [])
          : prev.photos,
    };
    return { ...trip, ideas: nextIdeas };
  });
}

export function deleteIdea(state, tripId, ideaId) {
  return updateTripById(state, tripId, (trip) => ({
    ...trip,
    ideas: trip.ideas.filter((i) => i.id !== ideaId),
  }));
}

export function assignIdeaToDay(state, tripId, ideaId, dayDate) {
  const trip = getActiveOrById(state, tripId);
  if (!trip) return state;
  const idea = trip.ideas.find((i) => i.id === ideaId);
  if (!idea) return state;
  const stop = {
    id: createId("stop"),
    name: idea.name,
    category: idea.category || "",
    address: idea.address || "",
    startTime: "",
    endTime: "",
    notes: idea.notes || "",
    cost: sanitizeCost(idea.cost),
    photos: Array.isArray(idea.photos) ? idea.photos : [],
    commuteFromPrev: null,
  };
  return updateTripById(state, tripId, (t) => ({
    ...t,
    ideas: t.ideas.filter((i) => i.id !== ideaId),
    stopsByDay: {
      ...t.stopsByDay,
      [dayDate]: normalizeDayStops([...(t.stopsByDay[dayDate] || []), stop]),
    },
  }));
}

// --- Bookings CRUD ---

export function addBooking(state, tripId, input) {
  const title = (input.title || "").trim();
  if (!title) throw new Error("Booking title is required.");
  const booking = {
    id: createId("bk"),
    type: BOOKING_TYPES.includes(input.type) ? input.type : "Ticket",
    title: title.slice(0, 120),
    dateTime: typeof input.dateTime === "string" ? input.dateTime.trim().slice(0, 120) : "",
    code: typeof input.code === "string" ? input.code.trim().slice(0, 80) : "",
    notes: typeof input.notes === "string" ? input.notes.trim().slice(0, 600) : "",
  };
  const nextState = updateTripById(state, tripId, (trip) => ({
    ...trip,
    bookings: [...trip.bookings, booking],
  }));
  return { state: nextState, booking };
}

export function updateBooking(state, tripId, bookingId, patch) {
  return updateTripById(state, tripId, (trip) => {
    const idx = trip.bookings.findIndex((b) => b.id === bookingId);
    if (idx === -1) return trip;
    const prev = trip.bookings[idx];
    const nextTitle = patch.title !== undefined ? patch.title.trim().slice(0, 120) : prev.title;
    if (!nextTitle) return trip;
    const nextBookings = trip.bookings.slice();
    nextBookings[idx] = {
      ...prev,
      type:
        patch.type !== undefined
          ? BOOKING_TYPES.includes(patch.type)
            ? patch.type
            : prev.type
          : prev.type,
      title: nextTitle,
      dateTime: patch.dateTime !== undefined ? patch.dateTime.trim().slice(0, 120) : prev.dateTime,
      code: patch.code !== undefined ? patch.code.trim().slice(0, 80) : prev.code,
      notes: patch.notes !== undefined ? patch.notes.trim().slice(0, 600) : prev.notes,
    };
    return { ...trip, bookings: nextBookings };
  });
}

export function deleteBooking(state, tripId, bookingId) {
  return updateTripById(state, tripId, (trip) => ({
    ...trip,
    bookings: trip.bookings.filter((b) => b.id !== bookingId),
  }));
}

// --- Packing CRUD ---

export function addPackingItem(state, tripId, text, category = "Essentials") {
  const clean = (text || "").trim();
  if (!clean) return state;
  const item = {
    id: createId("pack"),
    text: clean.slice(0, 100),
    category: PACKING_CATEGORIES.includes(category) ? category : "Other",
    packed: false,
  };
  return updateTripById(state, tripId, (trip) => ({
    ...trip,
    packing: [...trip.packing, item],
  }));
}

export function togglePackingItem(state, tripId, itemId) {
  return updateTripById(state, tripId, (trip) => ({
    ...trip,
    packing: trip.packing.map((p) => (p.id === itemId ? { ...p, packed: !p.packed } : p)),
  }));
}

export function deletePackingItem(state, tripId, itemId) {
  return updateTripById(state, tripId, (trip) => ({
    ...trip,
    packing: trip.packing.filter((p) => p.id !== itemId),
  }));
}

export function uncheckAllPacking(state, tripId) {
  return updateTripById(state, tripId, (trip) => ({
    ...trip,
    packing: trip.packing.map((p) => ({ ...p, packed: false })),
  }));
}

export function loadStarterPacking(state, tripId) {
  let added = 0;
  const nextState = updateTripById(state, tripId, (trip) => {
    const existingKeys = new Set(trip.packing.map((p) => p.text.trim().toLowerCase()));
    const toAdd = [];
    for (const s of STARTER_PACKING) {
      const key = s.text.toLowerCase();
      if (!existingKeys.has(key)) {
        existingKeys.add(key);
        toAdd.push({
          id: createId("pack"),
          text: s.text,
          category: s.category,
          packed: false,
        });
      }
    }
    added = toAdd.length;
    if (!toAdd.length) return trip;
    return { ...trip, packing: [...trip.packing, ...toAdd] };
  });
  return { state: nextState, added };
}

export function getPackingCounts(trip) {
  if (!trip || !Array.isArray(trip.packing)) return { packed: 0, total: 0 };
  const total = trip.packing.length;
  const packed = trip.packing.reduce((acc, item) => acc + (item.packed ? 1 : 0), 0);
  return { packed, total };
}

// --- Backup & Restore ---

export function collectReferencedPhotoIds(state) {
  const ids = new Set();
  if (!state || !Array.isArray(state.trips)) return ids;
  for (const trip of state.trips) {
    if (trip.cover && trip.cover.kind === "local" && trip.cover.src) ids.add(trip.cover.src);
    for (const stops of Object.values(trip.stopsByDay || {})) {
      if (!Array.isArray(stops)) continue;
      for (const s of stops) {
        for (const p of s.photos || []) {
          if (p.kind === "local" && p.src) ids.add(p.src);
        }
      }
    }
    for (const idea of trip.ideas || []) {
      for (const p of idea.photos || []) {
        if (p.kind === "local" && p.src) ids.add(p.src);
      }
    }
  }
  return ids;
}

export function buildBackupPayload(state, photoMap = {}) {
  const ids = collectReferencedPhotoIds(state);
  const photos = {};
  for (const id of ids) {
    if (typeof photoMap[id] === "string" && photoMap[id].startsWith("data:image/")) {
      photos[id] = photoMap[id];
    }
  }
  return {
    app: "roam-travel-planner",
    version: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    state,
    photos,
  };
}

export function validateAndNormalizeImport(rawJson) {
  let parsed;
  try {
    parsed = typeof rawJson === "string" ? JSON.parse(rawJson) : rawJson;
  } catch {
    throw new Error("That file is not valid JSON.");
  }
  if (!parsed || typeof parsed !== "object") {
    throw new Error("Backup file must be a JSON object.");
  }
  const sourceState = parsed.state && typeof parsed.state === "object" ? parsed.state : parsed;
  if (!Array.isArray(sourceState.trips)) {
    throw new Error("Backup file is missing the trips list.");
  }

  const rawPhotos = parsed.photos && typeof parsed.photos === "object" ? parsed.photos : {};
  const photos = {};
  for (const [k, v] of Object.entries(rawPhotos)) {
    if (typeof k === "string" && typeof v === "string" && v.startsWith("data:image/")) {
      photos[k] = v;
    }
  }

  const trips = [];
  for (const t of sourceState.trips) {
    if (!t || typeof t !== "object" || typeof t.title !== "string" || !t.title.trim()) continue;
    const startDate = parseLocalDate(t.startDate) ? t.startDate.trim() : toIsoDate(new Date());
    const endDate = parseLocalDate(t.endDate) && t.endDate.trim() >= startDate ? t.endDate.trim() : startDate;

    const stopsByDay = {};
    if (t.stopsByDay && typeof t.stopsByDay === "object") {
      for (const [dayKey, rawStops] of Object.entries(t.stopsByDay)) {
        if (!parseLocalDate(dayKey) || !Array.isArray(rawStops)) continue;
        const cleanStops = rawStops
          .filter((s) => s && typeof s === "object" && typeof s.name === "string" && s.name.trim())
          .map((s) => ({
            id: typeof s.id === "string" && s.id ? s.id : createId("stop"),
            name: s.name.trim().slice(0, 100),
            category: STOP_CATEGORIES.includes(s.category) ? s.category : "",
            address: typeof s.address === "string" ? s.address.trim().slice(0, 300) : "",
            startTime: sanitizeTime(s.startTime),
            endTime: sanitizeTime(s.endTime),
            notes: typeof s.notes === "string" ? s.notes.trim().slice(0, 600) : "",
            cost: sanitizeCost(s.cost),
            photos: Array.isArray(s.photos) ? s.photos.map(sanitizePhoto).filter(Boolean) : [],
            commuteFromPrev: sanitizeCommute(s.commuteFromPrev),
          }));
        stopsByDay[dayKey] = normalizeDayStops(cleanStops);
      }
    }

    const ideas = Array.isArray(t.ideas)
      ? t.ideas
          .filter((i) => i && typeof i === "object" && typeof i.name === "string" && i.name.trim())
          .map((i) => ({
            id: typeof i.id === "string" && i.id ? i.id : createId("idea"),
            name: i.name.trim().slice(0, 100),
            category: STOP_CATEGORIES.includes(i.category) ? i.category : "",
            address: typeof i.address === "string" ? i.address.trim().slice(0, 300) : "",
            notes: typeof i.notes === "string" ? i.notes.trim().slice(0, 600) : "",
            cost: sanitizeCost(i.cost),
            photos: Array.isArray(i.photos) ? i.photos.map(sanitizePhoto).filter(Boolean) : [],
          }))
      : [];

    const bookings = Array.isArray(t.bookings)
      ? t.bookings
          .filter((b) => b && typeof b === "object" && typeof b.title === "string" && b.title.trim())
          .map((b) => ({
            id: typeof b.id === "string" && b.id ? b.id : createId("bk"),
            type: BOOKING_TYPES.includes(b.type) ? b.type : "Ticket",
            title: b.title.trim().slice(0, 120),
            dateTime: typeof b.dateTime === "string" ? b.dateTime.trim().slice(0, 120) : "",
            code: typeof b.code === "string" ? b.code.trim().slice(0, 80) : "",
            notes: typeof b.notes === "string" ? b.notes.trim().slice(0, 600) : "",
          }))
      : [];

    const packing = Array.isArray(t.packing)
      ? t.packing
          .filter((p) => p && typeof p === "object" && typeof p.text === "string" && p.text.trim())
          .map((p) => ({
            id: typeof p.id === "string" && p.id ? p.id : createId("pack"),
            text: p.text.trim().slice(0, 100),
            category: PACKING_CATEGORIES.includes(p.category) ? p.category : "Other",
            packed: Boolean(p.packed),
          }))
      : [];

    trips.push({
      id: typeof t.id === "string" && t.id ? t.id : createId("trip"),
      title: t.title.trim().slice(0, 80),
      startDate,
      endDate,
      currency: typeof t.currency === "string" && t.currency.trim() ? t.currency.trim().slice(0, 4) : "$",
      isSample: Boolean(t.isSample),
      cover: sanitizeCover(t.cover),
      stopsByDay,
      ideas,
      bookings,
      packing,
    });
  }

  const activeTripId = trips.some((t) => t.id === sourceState.activeTripId)
    ? sourceState.activeTripId
    : trips.length
      ? trips[0].id
      : null;

  return {
    state: { version: SCHEMA_VERSION, activeTripId, trips },
    photos,
  };
}

// --- Offline Sample Data (2-Day Kyoto Mini-Itinerary) ---

function svgDataUrl(svg) {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

export function createSeedState() {
  const photos = {
    seed_kyoto_cover: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 960 360">
      <rect width="960" height="360" fill="#2A211D"/>
      <rect y="236" width="960" height="124" fill="#3B2E28"/>
      <circle cx="716" cy="112" r="56" fill="#E8C5B4" opacity="0.9"/>
      <path d="M0 248L240 162l220 86z" fill="#463832"/>
      <path d="M290 248L560 132l400 116z" fill="#352924"/>
      <rect x="190" y="138" width="260" height="18" rx="4" fill="#C9462C"/>
      <rect x="208" y="176" width="224" height="12" rx="3" fill="#C9462C"/>
      <rect x="228" y="156" width="18" height="156" fill="#C9462C"/>
      <rect x="394" y="156" width="18" height="156" fill="#C9462C"/>
      <rect x="224" y="294" width="26" height="18" fill="#1C1917"/>
      <rect x="390" y="294" width="26" height="18" fill="#1C1917"/>
      <rect x="176" y="128" width="288" height="10" rx="5" fill="#1C1917"/>
      <text x="58" y="78" font-family="system-ui,sans-serif" font-size="18" font-weight="600" letter-spacing="3" fill="#E8DFD3" opacity="0.82">KYOTO · 35.0116° N</text>
    </svg>`),
    seed_kiyomizu: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
      <rect width="640" height="480" fill="#F2E4D8"/>
      <circle cx="490" cy="126" r="64" fill="#C9462C" opacity="0.88"/>
      <rect y="332" width="640" height="148" fill="#2F2622"/>
      <path d="M0 336L190 210l210 126z" fill="#8C6D5A" opacity="0.55"/>
      <path d="M230 336L460 198l180 138z" fill="#634B3E" opacity="0.72"/>
      <rect x="132" y="198" width="256" height="20" rx="4" fill="#B63C24"/>
      <rect x="156" y="242" width="208" height="13" rx="3" fill="#B63C24"/>
      <rect x="178" y="218" width="18" height="188" fill="#B63C24"/>
      <rect x="324" y="218" width="18" height="188" fill="#B63C24"/>
      <rect x="118" y="186" width="284" height="12" rx="6" fill="#231D1A"/>
    </svg>`),
    seed_arashiyama: svgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480">
      <rect width="640" height="480" fill="#DCE5D7"/>
      <rect x="0" y="388" width="640" height="92" fill="#465947"/>
      <rect x="52" y="0" width="26" height="420" fill="#6F8A6A"/>
      <rect x="128" y="0" width="38" height="440" fill="#4F6B4E"/>
      <rect x="218" y="0" width="22" height="410" fill="#819C7B"/>
      <rect x="292" y="0" width="44" height="460" fill="#3E5840"/>
      <rect x="388" y="0" width="28" height="420" fill="#668061"/>
      <rect x="466" y="0" width="40" height="450" fill="#496449"/>
      <rect x="556" y="0" width="24" height="420" fill="#779272"/>
      <rect x="128" y="120" width="38" height="5" fill="#DCE5D7" opacity="0.55"/>
      <rect x="128" y="260" width="38" height="5" fill="#DCE5D7" opacity="0.55"/>
      <rect x="292" y="90" width="44" height="6" fill="#DCE5D7" opacity="0.55"/>
      <rect x="292" y="220" width="44" height="6" fill="#DCE5D7" opacity="0.55"/>
      <rect x="466" y="160" width="40" height="5" fill="#DCE5D7" opacity="0.55"/>
      <rect x="466" y="310" width="40" height="5" fill="#DCE5D7" opacity="0.55"/>
    </svg>`),
  };

  const trip = {
    id: "trip_kyoto_sample",
    title: "Kyoto Mini-Escape",
    startDate: "2026-05-15",
    endDate: "2026-05-16",
    currency: "$",
    isSample: true,
    cover: { kind: "local", src: "seed_kyoto_cover" },
    stopsByDay: {
      "2026-05-15": [
        {
          id: "stop_ky_1",
          name: "Kiyomizu-dera Temple",
          category: "Sightseeing",
          address: "1-294 Kiyomizu, Higashiyama Ward, Kyoto",
          startTime: "08:30",
          endTime: "10:15",
          notes: "Arrive early to beat the tour buses; great views from the wooden stage.",
          cost: 4,
          photos: [{ id: "ph_ky_1", kind: "local", src: "seed_kiyomizu" }],
          commuteFromPrev: null,
        },
        {
          id: "stop_ky_2",
          name: "% Arabica Higashiyama",
          category: "Food",
          address: "87-5 Hoshinocho, Higashiyama Ward, Kyoto",
          startTime: "10:30",
          endTime: "11:00",
          notes: "Iced Kyoto latte. Stroll down Sannenzaka right after.",
          cost: 7,
          photos: [],
          commuteFromPrev: { mode: "walk", minutes: 10, note: "Downhill via Matsubara-dori" },
        },
        {
          id: "stop_ky_3",
          name: "Nishiki Market",
          category: "Food",
          address: "609 Nishidaimonjicho, Nakagyo Ward, Kyoto",
          startTime: "12:00",
          endTime: "13:30",
          notes: "Try the sesame dango, tamagoyaki, and matcha soft serve.",
          cost: 22,
          photos: [],
          commuteFromPrev: { mode: "bus", minutes: 18, note: "City Bus 207 to Shijo-Takakura" },
        },
        {
          id: "stop_ky_4",
          name: "Pontocho Alley Dinner",
          category: "Food",
          address: "Pontocho, Nakagyo Ward, Kyoto",
          startTime: "18:30",
          endTime: "20:30",
          notes: "Reserve a riverside table along the Kamogawa if warm.",
          cost: 48,
          photos: [],
          commuteFromPrev: { mode: "walk", minutes: 8, note: "East along Shijo-dori" },
        },
      ],
      "2026-05-16": [
        {
          id: "stop_ky_5",
          name: "Arashiyama Bamboo Grove",
          category: "Sightseeing",
          address: "Sagaogurayama Tabuchiyamacho, Ukyo Ward, Kyoto",
          startTime: "07:45",
          endTime: "09:00",
          notes: "Quiet golden morning light before 9 AM.",
          cost: 0,
          photos: [{ id: "ph_ky_2", kind: "local", src: "seed_arashiyama" }],
          commuteFromPrev: null,
        },
        {
          id: "stop_ky_6",
          name: "Tenryu-ji Temple & Garden",
          category: "Sightseeing",
          address: "68 Sagatenryuji Susukinobabacho, Ukyo Ward, Kyoto",
          startTime: "09:15",
          endTime: "10:30",
          notes: "Enter from the North Gate directly after the bamboo path.",
          cost: 5,
          photos: [],
          commuteFromPrev: { mode: "walk", minutes: 6, note: "Exit south to North Gate" },
        },
        {
          id: "stop_ky_7",
          name: "Fushimi Inari Taisha",
          category: "Sightseeing",
          address: "68 Fukakusa Yabunouchicho, Fushimi Ward, Kyoto",
          startTime: "15:00",
          endTime: "17:30",
          notes: "Hike to the Yotsutsuji viewpoint for quieter torii gates.",
          cost: 0,
          photos: [],
          commuteFromPrev: { mode: "train", minutes: 35, note: "JR Sagano → Nara Line" },
        },
      ],
    },
    ideas: [
      {
        id: "idea_ky_1",
        name: "Philosopher's Path",
        category: "Sightseeing",
        address: "Sakyo Ward, Kyoto",
        notes: "Peaceful canal walk lined with small cafés and shrines.",
        cost: 0,
        photos: [],
      },
      {
        id: "idea_ky_2",
        name: "Gion Hanamikoji Street",
        category: "Activity",
        address: "Gion, Higashiyama Ward, Kyoto",
        notes: "Best around dusk; wooden machiya townhouses.",
        cost: 0,
        photos: [],
      },
    ],
    bookings: [
      {
        id: "bk_ky_1",
        type: "Stay",
        title: "Hotel Kanra Kyoto",
        dateTime: "May 15, 15:00 – May 17, 11:00",
        code: "KNR-48291",
        notes: "190 Kitamachi, Shimogyo Ward. 12 min walk from Kyoto Station.",
      },
      {
        id: "bk_ky_2",
        type: "Transit",
        title: "Shinkansen Nozomi #21 (Tokyo → Kyoto)",
        dateTime: "May 15, 06:00 – 08:11",
        code: "EX-9042-B",
        notes: "Car 7, Seat 12E (window for Mt. Fuji view).",
      },
    ],
    packing: [
      { id: "pk_ky_1", text: "Passport", category: "Essentials", packed: true },
      { id: "pk_ky_2", text: "ICOCA card / Apple Wallet Suica", category: "Essentials", packed: true },
      { id: "pk_ky_3", text: "Offline maps & eSIM", category: "Essentials", packed: false },
      { id: "pk_ky_4", text: "Universal power adapter (Type A)", category: "Tech", packed: false },
      { id: "pk_ky_5", text: "Power bank", category: "Tech", packed: true },
      { id: "pk_ky_6", text: "Comfortable walking shoes", category: "Clothes", packed: false },
      { id: "pk_ky_7", text: "Light rain shell", category: "Clothes", packed: false },
      { id: "pk_ky_8", text: "Toothbrush & toiletries", category: "Toiletries", packed: false },
    ],
  };

  return {
    state: {
      version: SCHEMA_VERSION,
      activeTripId: trip.id,
      trips: [trip],
    },
    photos,
  };
}
