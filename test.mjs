import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { buildTripDocx } from "./docx.js";
import {
  addBooking,
  addHistoryItem,
  addHistoryToTrip,
  addIdea,
  addPackingItem,
  addStop,
  assignIdeaToDay,
  buildBackupPayload,
  collectReferencedPhotoIds,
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
  parseLocalDate,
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

// --- Local date math & formatting ---
const d = parseLocalDate("2026-05-15");
assert.equal(d.getFullYear(), 2026);
assert.equal(d.getMonth(), 4);
assert.equal(d.getDate(), 15);
assert.equal(toIsoDate(d), "2026-05-15");
assert.equal(parseLocalDate("2026-02-30"), null);
assert.equal(parseLocalDate("not-a-date"), null);

assert.deepEqual(getTripDayDates("2026-05-15", "2026-05-17"), [
  "2026-05-15",
  "2026-05-16",
  "2026-05-17",
]);
assert.deepEqual(getTripDayDates("2026-05-17", "2026-05-15"), []);
assert.equal(formatDayHeading("2026-05-15", 0), "Day 1 · Fri, May 15");
assert.equal(formatDayHeading("2026-05-16", 1), "Day 2 · Sat, May 16");
assert.deepEqual(formatDayPill("2026-05-15", 0), { title: "Day 1", sub: "May 15" });
assert.equal(formatDateRange("2026-05-15", "2026-05-16"), "May 15 – May 16, 2026");
assert.equal(formatTimeRange("09:30", "11:00"), "09:30 – 11:00");
assert.equal(formatTimeRange("09:30", ""), "09:30");
assert.equal(formatTimeRange("bad", ""), "");
assert.equal(formatDuration(12), "12 min");
assert.equal(formatDuration(60), "1h");
assert.equal(formatDuration(75), "1h 15m");
assert.equal(formatMoney(45, "$"), "$45");
assert.equal(formatMoney(12.5, "€"), "€12.50");

// --- URL & Maps sanitization ---
assert.equal(normalizeUrl("https://maps.google.com/?q=Kyoto"), "https://maps.google.com/?q=Kyoto");
assert.equal(normalizeUrl("example.com/photo.jpg"), "https://example.com/photo.jpg");
assert.equal(normalizeUrl("javascript:alert(1)"), "");
assert.equal(normalizeUrl("data:text/html,<script>"), "");
assert.equal(getMapsHref("https://maps.google.com/?q=Kyoto"), "https://maps.google.com/?q=Kyoto");
assert.equal(
  getMapsHref("1-294 Kiyomizu, Kyoto"),
  "https://www.google.com/maps/search/?api=1&query=1-294%20Kiyomizu%2C%20Kyoto"
);
assert.equal(getMapsHref("   "), "");
assert.equal(
  formatMapsLabel("https://maps.google.com/maps?rlz=1C1CHBF&sca_esv=12345&pvq=veryLongString"),
  "Open in Google Maps"
);
assert.equal(formatMapsLabel("https://maps.app.goo.gl/abc123"), "Open in Google Maps");
assert.equal(formatMapsLabel("https://www.google.com/maps/place/Tokyo"), "Open in Google Maps");
assert.equal(formatMapsLabel("https://www.example.com/cafe/menu"), "example.com");
assert.equal(formatMapsLabel("1-294 Kiyomizu, Kyoto"), "1-294 Kiyomizu, Kyoto");
assert.equal(formatMapsLabel("   "), "");

// --- Seed data sanity ---
const seed = createSeedState();
let state = seed.state;
assert.equal(state.trips.length, 1);
const kyoto = state.trips[0];
assert.equal(kyoto.isSample, true);
assert.equal(kyoto.stopsByDay["2026-05-15"].length, 4);
assert.equal(kyoto.stopsByDay["2026-05-16"].length, 3);
assert.equal(kyoto.ideas.length, 2);
assert.equal(kyoto.bookings.length, 2);
assert.deepEqual(getPackingCounts(kyoto), { packed: 3, total: 8 });
assert.equal(Object.keys(seed.photos).length, 3);

// Day & trip stats
const day1Stats = getDayStats(kyoto, "2026-05-15");
assert.equal(day1Stats.stopCount, 4);
assert.equal(day1Stats.transitMinutes, 36); // 10 + 18 + 8
assert.equal(day1Stats.costTotal, 81); // 4 + 7 + 22 + 48
assert.equal(getTripCostTotal(kyoto), 86); // 81 + 5

// --- Trip CRUD & date shrink rescue ---
const created = createTrip(state, {
  title: "Lisbon Weekend",
  startDate: "2026-09-01",
  endDate: "2026-09-03",
  currency: "€",
});
state = created.state;
const lisbonId = created.trip.id;
assert.equal(state.activeTripId, lisbonId);

state = addStop(state, lisbonId, "2026-09-01", {
  name: "Time Out Market",
  category: "Food",
  startTime: "12:30",
  endTime: "14:00",
  cost: 24.5,
}).state;
state = addStop(state, lisbonId, "2026-09-03", {
  name: "Belém Tower",
  category: "Sightseeing",
  notes: "Buy tickets online",
  cost: 12,
}).state;

// Shrink end date from Sep 03 to Sep 02 -> rescues Belém Tower to Ideas
const shrunk = updateTrip(state, lisbonId, { endDate: "2026-09-02" });
state = shrunk.state;
assert.equal(shrunk.rescuedCount, 1);
const lisbonAfterShrink = state.trips.find((t) => t.id === lisbonId);
assert.equal(lisbonAfterShrink.stopsByDay["2026-09-03"], undefined);
assert.equal(lisbonAfterShrink.ideas.some((i) => i.name === "Belém Tower"), true);

// --- Stop CRUD, reorder, commute, move between days ---
const s2 = addStop(state, lisbonId, "2026-09-01", {
  name: "LX Factory",
  category: "Shopping",
  cost: 15,
});
state = s2.state;
state = setCommuteFromPrev(state, lisbonId, "2026-09-01", s2.stop.id, {
  mode: "train",
  minutes: 20,
  note: "Tram 15E",
});
assert.equal(
  state.trips.find((t) => t.id === lisbonId).stopsByDay["2026-09-01"][1].commuteFromPrev.minutes,
  20
);

// Reorder s2 to index 0 -> clears its commuteFromPrev
state = reorderStop(state, lisbonId, "2026-09-01", s2.stop.id, 0);
const reorderedStops = state.trips.find((t) => t.id === lisbonId).stopsByDay["2026-09-01"];
assert.equal(reorderedStops[0].id, s2.stop.id);
assert.equal(reorderedStops[0].commuteFromPrev, null);

state = updateStop(state, lisbonId, "2026-09-01", s2.stop.id, { notes: "Go to Ler Devagar bookstore" });
assert.equal(
  state.trips.find((t) => t.id === lisbonId).stopsByDay["2026-09-01"][0].notes,
  "Go to Ler Devagar bookstore"
);

// Move stop to Day 2
state = moveStopToDay(state, lisbonId, "2026-09-01", s2.stop.id, "2026-09-02");
assert.equal(state.trips.find((t) => t.id === lisbonId).stopsByDay["2026-09-02"].length, 1);

// Move stop back to Ideas
state = moveStopToIdeas(state, lisbonId, "2026-09-02", s2.stop.id);
assert.equal(state.trips.find((t) => t.id === lisbonId).stopsByDay["2026-09-02"].length, 0);
assert.equal(state.trips.find((t) => t.id === lisbonId).ideas.length, 2);

// --- Ideas CRUD & assignIdeaToDay ---
const ideaAdded = addIdea(state, lisbonId, {
  name: "Miradouro da Senhora do Monte",
  category: "Sightseeing",
  address: "Graça, Lisbon",
  notes: "Best at sunset",
  cost: 0,
  photos: [{ id: "ph_test", kind: "url", src: "https://example.com/view.jpg" }],
});
state = ideaAdded.state;
state = updateIdea(state, lisbonId, ideaAdded.idea.id, { notes: "Bring water" });
state = assignIdeaToDay(state, lisbonId, ideaAdded.idea.id, "2026-09-02");
const assignedStop = state.trips.find((t) => t.id === lisbonId).stopsByDay["2026-09-02"][0];
assert.equal(assignedStop.name, "Miradouro da Senhora do Monte");
assert.equal(assignedStop.notes, "Bring water");
assert.equal(assignedStop.address, "Graça, Lisbon");
assert.equal(assignedStop.photos.length, 1);

state = deleteStop(state, lisbonId, "2026-09-02", assignedStop.id);
assert.equal(state.trips.find((t) => t.id === lisbonId).stopsByDay["2026-09-02"].length, 0);

const ideaToDelete = state.trips.find((t) => t.id === lisbonId).ideas[0].id;
state = deleteIdea(state, lisbonId, ideaToDelete);

// --- Bookings CRUD ---
const bk = addBooking(state, lisbonId, {
  type: "Flight",
  title: "TAP TP 104",
  dateTime: "Sep 01, 08:15",
  code: "TP-772K",
  notes: "Terminal 1",
});
state = bk.state;
state = updateBooking(state, lisbonId, bk.booking.id, { code: "TP-999Z" });
assert.equal(state.trips.find((t) => t.id === lisbonId).bookings[0].code, "TP-999Z");
state = deleteBooking(state, lisbonId, bk.booking.id);
assert.equal(state.trips.find((t) => t.id === lisbonId).bookings.length, 0);

// --- Packing CRUD, uncheck all, starter deduplication ---
state = addPackingItem(state, lisbonId, "Passport", "Essentials");
const firstPack = state.trips.find((t) => t.id === lisbonId).packing[0];
state = togglePackingItem(state, lisbonId, firstPack.id);
assert.deepEqual(getPackingCounts(state.trips.find((t) => t.id === lisbonId)), { packed: 1, total: 1 });
const starterRes = loadStarterPacking(state, lisbonId);
state = starterRes.state;
// Passport already exists -> 11 of 12 starter items added
assert.equal(starterRes.added, 11);
assert.equal(state.trips.find((t) => t.id === lisbonId).packing.length, 12);
state = uncheckAllPacking(state, lisbonId);
assert.equal(getPackingCounts(state.trips.find((t) => t.id === lisbonId)).packed, 0);
state = deletePackingItem(state, lisbonId, firstPack.id);
assert.equal(state.trips.find((t) => t.id === lisbonId).packing.length, 11);

// --- Switch & delete trip ---
state = setActiveTrip(state, kyoto.id);
assert.equal(state.activeTripId, kyoto.id);
state = deleteTrip(state, lisbonId);
assert.equal(state.trips.length, 1);

// --- Backup export & import validation ---
const refIds = collectReferencedPhotoIds(state);
assert.equal(refIds.size, 3);
const payload = buildBackupPayload(state, seed.photos);
assert.equal(Object.keys(payload.photos).length, 3);
const roundTrip = validateAndNormalizeImport(JSON.stringify(payload));
assert.equal(roundTrip.state.trips.length, 1);
assert.equal(roundTrip.state.trips[0].title, "Kyoto Mini-Escape");
assert.equal(Object.keys(roundTrip.photos).length, 3);

// Unsafe URLs are stripped on import
const evilJson = JSON.stringify({
  state: {
    activeTripId: "t1",
    trips: [
      {
        id: "t1",
        title: "Test",
        startDate: "2026-01-01",
        endDate: "2026-01-01",
        stopsByDay: {
          "2026-01-01": [
            {
              id: "s1",
              name: "Bad Link Stop",
              photos: [{ id: "p1", kind: "url", src: "javascript:alert(1)" }],
              commuteFromPrev: { mode: "walk", minutes: 10, note: "Should clear on index 0" },
            },
          ],
        },
      },
    ],
  },
  photos: { bad: "not-a-data-url" },
});
const cleaned = validateAndNormalizeImport(evilJson);
assert.equal(cleaned.state.trips[0].stopsByDay["2026-01-01"][0].photos.length, 0);
assert.equal(cleaned.state.trips[0].stopsByDay["2026-01-01"][0].commuteFromPrev, null);
assert.equal(Object.keys(cleaned.photos).length, 0);

assert.throws(() => validateAndNormalizeImport("not json"), /valid JSON/);
assert.throws(() => validateAndNormalizeImport("{}"), /missing the trips list/);

// --- Legacy v1 migration ---
const legacyState = {
  activeTripId: "old_trip",
  trips: [
    {
      id: "old_trip",
      title: "Old Rome Trip",
      startDate: "2025-04-01",
      endDate: "2025-04-02",
      stopsByDay: {
        "2025-04-01": [{ id: "old_stop", name: "Colosseum", category: "Sightseeing", photos: [] }],
      },
      ideas: [{ id: "old_idea", name: "Trastevere", category: "Food", photos: [] }],
      bookings: [],
      packing: [],
    },
  ],
};
const migrated = migrateState(legacyState);
assert.deepEqual(migrated.history, []);
assert.equal(migrated.trips[0].country, "");
assert.equal(migrated.trips[0].stopsByDay["2025-04-01"][0].country, "");
assert.equal(migrated.trips[0].stopsByDay["2025-04-01"][0].historyId, "");
assert.equal(migrated.trips[0].ideas[0].country, "");
assert.equal(migrated.trips[0].ideas[0].visited, false);
assert.equal(migrated.trips[0].ideas[0].historyId, "");

// Legacy v1 JSON import keeps trips intact and defaults history safely
const migratedImport = validateAndNormalizeImport(JSON.stringify(legacyState));
assert.equal(migratedImport.state.trips.length, 1);
assert.deepEqual(migratedImport.state.history, []);

// --- Country tagging, Ideas filters & randomizer ---
let s2State = createSeedState().state;
const multi = createTrip(s2State, {
  title: "Euro Hop",
  country: "France",
  startDate: "2026-10-01",
  endDate: "2026-10-02",
});
s2State = multi.state;
const euroId = multi.trip.id;

// Stop & Idea inherit trip.country by default
const inheritedStop = addStop(s2State, euroId, "2026-10-01", { name: "Louvre", category: "Sightseeing" });
s2State = inheritedStop.state;
assert.equal(inheritedStop.stop.country, "France");

const frIdea1 = addIdea(s2State, euroId, { name: "Cafe de Flore", category: "Food" });
s2State = frIdea1.state;
assert.equal(frIdea1.idea.country, "France");

const frIdea2 = addIdea(s2State, euroId, { name: "Le Marais Bakery", category: "Food", country: "france" });
s2State = frIdea2.state;

const itIdea = addIdea(s2State, euroId, {
  name: "Roscioli",
  country: "Italy",
  category: "Food",
  address: "Via dei Giubbonari 21, Rome",
  notes: "Carbonara is unreal",
});
s2State = itIdea.state;

const euroTrip = s2State.trips.find((t) => t.id === euroId);
assert.deepEqual(getIdeaCountries(euroTrip), ["France", "Italy"]);
assert.equal(filterIdeas(euroTrip, { country: "France", category: "Food" }).length, 2);
assert.equal(filterIdeas(euroTrip, { country: "Italy", category: "Stay" }).length, 0);

// Random picker respects filters, skips visited, avoids immediate repeat on re-roll
const pickA = pickRandomIdea(euroTrip, { country: "France", category: "Food", rng: () => 0 });
assert.equal(pickA.id, frIdea1.idea.id);
const pickB = pickRandomIdea(euroTrip, {
  country: "France",
  category: "Food",
  excludeId: pickA.id,
  rng: () => 0,
});
assert.equal(pickB.id, frIdea2.idea.id);
assert.equal(pickRandomIdea(euroTrip, { country: "Spain" }), null);

// Mark idea as visited -> skipped by pickRandomIdea & creates History item
const visitedIdeaRes = markIdeaVisited(s2State, euroId, frIdea1.idea.id, {
  rating: 5,
  goAgain: "Definitely",
  vibeTags: ["Cozy", "Must-Try"],
  comments: "Classic espresso and croissant.",
  tip: "Grab a terrace seat early.",
});
s2State = visitedIdeaRes.state;
const euroAfterVisit = s2State.trips.find((t) => t.id === euroId);
assert.equal(euroAfterVisit.ideas.find((i) => i.id === frIdea1.idea.id).visited, true);
assert.equal(
  pickRandomIdea(euroAfterVisit, { country: "France", category: "Food", rng: () => 0 }).id,
  frIdea2.idea.id
);

// Mark stop as visited carrying over photo & date
s2State = updateStop(s2State, euroId, "2026-10-01", inheritedStop.stop.id, {
  photos: [{ id: "ph_hist_local", kind: "local", src: "local_hist_1" }],
});
const visitedStopRes = markStopVisited(s2State, euroId, "2026-10-01", inheritedStop.stop.id, {
  rating: 4,
  goAgain: "Maybe",
  vibeTags: ["Crowded"],
  comments: "Huge museum, worth 3 hours.",
  tip: "Enter via Porte des Lions.",
});
s2State = visitedStopRes.state;
assert.equal(visitedStopRes.item.visitDate, "2026-10-01");
assert.equal(visitedStopRes.item.photos.length, 1);

// Direct History add + update + search + summary + filter
const directHist = addHistoryItem(s2State, {
  name: "Pizzeria Da Michele",
  country: "Italy",
  category: "Food",
  visitDate: "2026-08-20",
  rating: 5,
  goAgain: "Definitely",
  vibeTags: ["Lively", "Must-Try"],
  comments: "Simple margherita perfected.",
  tip: "Cash only; expect a queue.",
  address: "Via Cesare Sersale 1, Naples",
});
s2State = directHist.state;
s2State = updateHistoryItem(s2State, directHist.item.id, { tip: "Cash only; grab a ticket outside." });

assert.deepEqual(getHistoryCountries(s2State), ["France", "Italy", "Japan"]);
const summary = getHistorySummary(s2State);
assert.equal(summary.totalVisited, 4); // 1 Kyoto seed + Cafe de Flore + Louvre + Da Michele
assert.equal(summary.countriesCount, 3);
assert.equal(summary.definitelyCount, 3); // Kinkaku-ji + Cafe de Flore + Da Michele

assert.equal(filterHistory(s2State, { country: "Italy" }).length, 1);
assert.equal(filterHistory(s2State, { ratingFilter: "definitely" }).length, 3);
assert.equal(filterHistory(s2State, { ratingFilter: "5" }).length, 3);
assert.equal(filterHistory(s2State, { ratingFilter: "4plus" }).length, 4);
assert.equal(filterHistory(s2State, { query: "cash only" }).length, 1);
assert.equal(filterHistory(s2State, { query: "cozy" }).length, 1);
assert.equal(filterHistory(s2State, { query: "mirror pond" }).length, 1);

// Share Spot snippets
const ideaSnippet = formatShareSpotSnippet(itIdea.idea);
assert.match(ideaSnippet, /Roscioli \(Italy\) · Food/);
assert.match(ideaSnippet, /Carbonara is unreal/);
assert.match(ideaSnippet, /https:\/\/www\.google\.com\/maps\/search/);

const histSnippet = formatShareSpotSnippet(s2State.history.find((h) => h.id === directHist.item.id));
assert.match(histSnippet, /Pizzeria Da Michele \(Italy\) · ★ 5\/5 · Go again: Definitely/);
assert.match(histSnippet, /Tip: Cash only; grab a ticket outside\./);

// Add to Trip from History (both Ideas and Day stop)
const beforeIdeasCount = s2State.trips.find((t) => t.id === euroId).ideas.length;
s2State = addHistoryToTrip(s2State, directHist.item.id, euroId, "ideas");
assert.equal(s2State.trips.find((t) => t.id === euroId).ideas.length, beforeIdeasCount + 1);
const beforeDay2Count = (s2State.trips.find((t) => t.id === euroId).stopsByDay["2026-10-02"] || []).length;
s2State = addHistoryToTrip(s2State, directHist.item.id, euroId, "2026-10-02");
assert.equal(s2State.trips.find((t) => t.id === euroId).stopsByDay["2026-10-02"].length, beforeDay2Count + 1);

// Backup collects History local photos too and round-trips History intact
assert.equal(collectReferencedPhotoIds(s2State).has("local_hist_1"), true);
const fullBackup = buildBackupPayload(s2State, {
  local_hist_1: "data:image/jpeg;base64,/9j/4AAQ",
});
assert.equal(fullBackup.photos.local_hist_1, "data:image/jpeg;base64,/9j/4AAQ");
const fullRoundTrip = validateAndNormalizeImport(JSON.stringify(fullBackup));
assert.equal(fullRoundTrip.state.history.length, 4);
assert.equal(fullRoundTrip.photos.local_hist_1, "data:image/jpeg;base64,/9j/4AAQ");

// Deleting History item clears linked idea.visited & stop.historyId
s2State = deleteHistoryItem(s2State, visitedIdeaRes.item.id);
assert.equal(
  s2State.trips.find((t) => t.id === euroId).ideas.find((i) => i.id === frIdea1.idea.id).visited,
  false
);
s2State = deleteHistoryItem(s2State, visitedStopRes.item.id);
assert.equal(
  s2State.trips
    .find((t) => t.id === euroId)
    .stopsByDay["2026-10-01"].find((s) => s.id === inheritedStop.stop.id).historyId,
  ""
);

// --- Couple Sync union merge (offline concurrent edits) ---
const baseSeed = createSeedState().state;
const partnerCopy = JSON.parse(JSON.stringify(baseSeed));
const localEdited = addStop(baseSeed, "trip_kyoto_sample", "2026-05-15", {
  name: "My Offline Cafe",
  category: "Food",
}).state;
const remoteEdited = addIdea(
  addHistoryItem(partnerCopy, {
    name: "Partner Ramen Spot",
    country: "Japan",
    category: "Food",
    visitDate: "2026-05-17",
    rating: 5,
    goAgain: "Definitely",
  }).state,
  "trip_kyoto_sample",
  { name: "Partner Idea", country: "Japan", category: "Shopping" }
).state;
const mergedRes = mergeStates(localEdited, remoteEdited);
const mergedKyoto = mergedRes.trips.find((t) => t.id === "trip_kyoto_sample");
assert.equal(mergedKyoto.stopsByDay["2026-05-15"].some((s) => s.name === "My Offline Cafe"), true);
assert.equal(mergedKyoto.ideas.some((i) => i.name === "Partner Idea"), true);
assert.equal(mergedRes.history.some((h) => h.name === "Partner Ramen Spot"), true);
// Sample trip replaced when non-sample shares same id
const realTrip = updateTrip(partnerCopy, "trip_kyoto_sample", { isSample: false, title: "Our Real Kyoto" }).state;
assert.equal(mergeStates(baseSeed, realTrip).trips[0].title, "Our Real Kyoto");
// Unique trips from both sides are preserved
const extraRemote = createTrip(partnerCopy, { title: "Osaka Side Trip", startDate: "2026-05-18", endDate: "2026-05-19" }).state;
assert.equal(mergeStates(baseSeed, extraRemote).trips.length, 2);

// --- Offline .docx trip exporter ---
const docxSeed = createSeedState().state;
const docxTrip = docxSeed.trips[0];
const specialTrip = {
  ...docxTrip,
  title: "Kyoto & Osaka <Spring>",
  stopsByDay: {
    ...docxTrip.stopsByDay,
    "2026-05-15": [
      ...docxTrip.stopsByDay["2026-05-15"],
      {
        id: "stop_special",
        name: "Ramen & Gyoza <Best>",
        country: "Japan",
        category: "Food",
        address: "1-2-3 Teramachi, Kyoto",
        startTime: "21:00",
        endTime: "",
        notes: "Line 1\u0007\nLine 2 & cash only",
        cost: 15,
        photos: [],
        commuteFromPrev: { mode: "walk", minutes: 5, note: "Exit A & turn left" },
        historyId: "",
      },
    ],
  },
};
const exported = buildTripDocx(specialTrip, docxSeed.history);
assert.equal(
  exported.mimeType,
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
);
assert.match(exported.filename, /^kyoto-osaka-spring-\d{4}-\d{2}-\d{2}\.docx$/);
// Valid ZIP local header signature + EOCD signature present
const view = new DataView(exported.bytes.buffer, exported.bytes.byteOffset, exported.bytes.byteLength);
assert.equal(view.getUint32(0, true), 0x04034b50);
let foundEocd = false;
for (let i = exported.bytes.length - 22; i >= Math.max(0, exported.bytes.length - 100); i--) {
  if (view.getUint32(i, true) === 0x06054b50) {
    foundEocd = true;
    break;
  }
}
assert.equal(foundEocd, true);
const zipText = new TextDecoder("utf-8").decode(exported.bytes);
for (const part of [
  "[Content_Types].xml",
  "_rels/.rels",
  "word/_rels/document.xml.rels",
  "word/styles.xml",
  "word/document.xml",
]) {
  assert.equal(zipText.includes(part), true, `Missing OOXML part: ${part}`);
}
assert.equal(zipText.includes("Kyoto &amp; Osaka &lt;Spring&gt;"), true);
assert.equal(zipText.includes("Day 1 · Fri, May 15"), true);
assert.equal(zipText.includes("Kiyomizu-dera Temple"), true);
assert.equal(zipText.includes("10 min walk"), true);
assert.equal(zipText.includes("KNR-48291"), true);
assert.equal(zipText.includes("☑"), true);
assert.equal(zipText.includes("☐"), true);
assert.equal(zipText.includes("Kinkaku-ji (Golden Pavilion)"), true);
assert.equal(zipText.includes("Arrive right at 9:00 AM opening before tour groups."), true);
assert.equal(zipText.includes("TargetMode=\"External\""), true);
assert.equal(zipText.includes("Line 1\u0007"), false);
assert.equal(zipText.includes("Line 2 &amp; cash only"), true);

// --- Static import/export sanity check for app.js ---
const appSrc = readFileSync(new URL("./app.js", import.meta.url), "utf8");
const moduleFiles = ["./store.js", "./db.js", "./docx.js", "./sync.js"];
const exportedByFile = new Map();
for (const file of moduleFiles) {
  const src = readFileSync(new URL(file, import.meta.url), "utf8");
  const names = new Set(
    [...src.matchAll(/export\s+(?:async\s+)?(?:function|const|let|var|class)\s+(\w+)/g)].map(
      (m) => m[1]
    )
  );
  exportedByFile.set(file, names);
}
const importedSymbols = new Set();
for (const m of appSrc.matchAll(/import\s*\{([^}]*)\}\s*from\s*"(\.\/[^"]+)"/g)) {
  const file = m[2];
  if (!exportedByFile.has(file)) continue;
  const available = exportedByFile.get(file);
  for (const raw of m[1].split(",")) {
    const clean = raw.trim();
    if (!clean) continue;
    const orig = clean.split(/\s+as\s+/)[0].trim();
    assert.equal(available.has(orig), true, `Missing export ${orig} in ${file}`);
    importedSymbols.add(clean.split(/\s+as\s+/).at(-1).trim());
  }
}
assert.equal(importedSymbols.has("signUp"), true, "app.js must import signUp from sync.js");

console.log("All Travel Planner store tests passed.");
