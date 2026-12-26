import assert from "node:assert/strict";
import {
  addBooking,
  addIdea,
  addPackingItem,
  addStop,
  assignIdeaToDay,
  buildBackupPayload,
  collectReferencedPhotoIds,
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
  parseLocalDate,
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

console.log("All Travel Planner store tests passed.");
