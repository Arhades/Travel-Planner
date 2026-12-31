import {
  PACKING_CATEGORIES,
  TRANSIT_MODES,
  formatDateRange,
  formatDayHeading,
  formatDuration,
  formatMoney,
  formatTimeRange,
  getDayStats,
  getMapsHref,
  getPackingCounts,
  getTripCostTotal,
  getTripDayDates,
  toIsoDate,
} from "./store.js";

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

const textEncoder = new TextEncoder();

// Standard IEEE CRC-32 lookup table for ZIP headers.
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let j = 0; j < 8; j++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/**
 * Build a valid uncompressed (STORE) ZIP archive from [{ name, data: Uint8Array }].
 */
function buildZip(entries) {
  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = textEncoder.encode(entry.name);
    const data = entry.data instanceof Uint8Array ? entry.data : textEncoder.encode(String(entry.data));
    const crc = crc32(data);
    const size = data.length;

    // Local file header (30 bytes + filename)
    const lh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lh.buffer);
    lv.setUint32(0, 0x04034b50, true); // signature
    lv.setUint16(4, 20, true); // version needed
    lv.setUint16(6, 0x0800, true); // UTF-8 flag
    lv.setUint16(8, 0, true); // STORE method
    lv.setUint16(10, 0, true); // mod time
    lv.setUint16(12, 0x5421, true); // mod date (2022-01-01)
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    lh.set(nameBytes, 30);

    localChunks.push(lh, data);

    // Central directory header (46 bytes + filename)
    const ch = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(ch.buffer);
    cv.setUint32(0, 0x02014b50, true); // signature
    cv.setUint16(4, 20, true); // version made by
    cv.setUint16(6, 20, true); // version needed
    cv.setUint16(8, 0x0800, true); // UTF-8 flag
    cv.setUint16(10, 0, true); // STORE method
    cv.setUint16(12, 0, true); // mod time
    cv.setUint16(14, 0x5421, true); // mod date
    cv.setUint32(16, crc, true);
    cv.setUint32(20, size, true);
    cv.setUint32(24, size, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint16(30, 0, true); // extra length
    cv.setUint16(32, 0, true); // comment length
    cv.setUint16(34, 0, true); // disk number
    cv.setUint16(36, 0, true); // internal attrs
    cv.setUint32(38, 0, true); // external attrs
    cv.setUint32(42, offset, true); // local header offset
    ch.set(nameBytes, 46);

    centralChunks.push(ch);
    offset += lh.length + size;
  }

  let centralSize = 0;
  for (const c of centralChunks) centralSize += c.length;

  // End of central directory (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(4, 0, true);
  ev.setUint16(6, 0, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);
  ev.setUint16(20, 0, true);

  const totalSize = offset + centralSize + eocd.length;
  const out = new Uint8Array(totalSize);
  let pos = 0;
  for (const chunk of localChunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  for (const chunk of centralChunks) {
    out.set(chunk, pos);
    pos += chunk.length;
  }
  out.set(eocd, pos);
  return out;
}

export function xmlEsc(raw) {
  return String(raw ?? "")
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function slugifyFilename(title) {
  const slug = String(title || "trip")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "roam-trip";
}

function wText(text, opts = {}) {
  const str = String(text ?? "");
  const rPr = [];
  if (opts.bold) rPr.push("<w:b/>");
  if (opts.italic) rPr.push("<w:i/>");
  if (opts.color) rPr.push(`<w:color w:val="${opts.color}"/>`);
  if (opts.size) rPr.push(`<w:sz w:val="${opts.size}"/><w:szCs w:val="${opts.size}"/>`);
  if (opts.font) rPr.push(`<w:rFonts w:ascii="${opts.font}" w:hAnsi="${opts.font}"/>`);
  const rPrXml = rPr.length ? `<w:rPr>${rPr.join("")}</w:rPr>` : "";

  const lines = str.split(/\r?\n/);
  const parts = [];
  for (let i = 0; i < lines.length; i++) {
    if (i > 0) parts.push("<w:br/>");
    parts.push(`<w:t xml:space="preserve">${xmlEsc(lines[i])}</w:t>`);
  }
  return `<w:r>${rPrXml}${parts.join("")}</w:r>`;
}

function wPara(runs, opts = {}) {
  const pPr = [];
  if (opts.style) pPr.push(`<w:pStyle w:val="${opts.style}"/>`);
  if (opts.keepNext) pPr.push("<w:keepNext/>");
  if (opts.spaceBefore !== undefined || opts.spaceAfter !== undefined || opts.line !== undefined) {
    const attrs = [];
    if (opts.spaceBefore !== undefined) attrs.push(`w:before="${opts.spaceBefore}"`);
    if (opts.spaceAfter !== undefined) attrs.push(`w:after="${opts.spaceAfter}"`);
    if (opts.line !== undefined) attrs.push(`w:line="${opts.line}" w:lineRule="auto"`);
    pPr.push(`<w:spacing ${attrs.join(" ")}/>`);
  }
  if (opts.indentLeft !== undefined) {
    pPr.push(`<w:ind w:left="${opts.indentLeft}"/>`);
  }
  if (opts.borderBottom) {
    pPr.push(
      `<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="${opts.borderBottom}"/></w:pBdr>`
    );
  }
  if (opts.shading) {
    pPr.push(`<w:shd w:val="clear" w:color="auto" w:fill="${opts.shading}"/>`);
  }
  const pPrXml = pPr.length ? `<w:pPr>${pPr.join("")}</w:pPr>` : "";
  const body = Array.isArray(runs) ? runs.join("") : runs;
  return `<w:p>${pPrXml}${body}</w:p>`;
}

function makeHyperlinkTracker() {
  const urlToId = new Map();
  const rels = [];
  let nextNum = 2; // rId1 is styles.xml
  return {
    register(url) {
      if (!url) return null;
      if (urlToId.has(url)) return urlToId.get(url);
      const id = `rId${nextNum++}`;
      urlToId.set(url, id);
      rels.push(
        `<Relationship Id="${id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="${xmlEsc(url)}" TargetMode="External"/>`
      );
      return id;
    },
    relsXml() {
      return rels.join("");
    },
  };
}

function wHyperlink(label, url, tracker) {
  const rId = tracker.register(url);
  if (!rId) return wText(label, { color: "57534E", size: 19 });
  return `<w:hyperlink r:id="${rId}">${wText(label, { color: "C9462C", size: 19 })}</w:hyperlink>`;
}

function wTableCell(content, opts = {}) {
  const tcPr = [];
  if (opts.width) tcPr.push(`<w:tcW w:w="${opts.width}" w:type="dxa"/>`);
  if (opts.fill) tcPr.push(`<w:shd w:val="clear" w:color="auto" w:fill="${opts.fill}"/>`);
  tcPr.push(
    `<w:tcMar><w:top w:w="90" w:type="dxa"/><w:bottom w:w="90" w:type="dxa"/><w:left w:w="120" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tcMar>`
  );
  tcPr.push(`<w:vAlign w:val="top"/>`);
  return `<w:tc><w:tcPr>${tcPr.join("")}</w:tcPr>${content}</w:tc>`;
}

function collectTripHistory(trip, allHistory) {
  const list = Array.isArray(allHistory) ? allHistory : [];
  const tripCountry = String(trip.country || "").trim().toLowerCase();
  const seen = new Set();
  return list
    .filter((h) => {
      if (!h || !h.id || seen.has(h.id)) return false;
      const matchesTrip = h.sourceTripId && h.sourceTripId === trip.id;
      const matchesCountry =
        tripCountry && String(h.country || "").trim().toLowerCase() === tripCountry;
      if (!matchesTrip && !matchesCountry) return false;
      seen.add(h.id);
      return true;
    })
    .slice()
    .sort((a, b) => String(b.visitDate || "").localeCompare(String(a.visitDate || "")));
}

function buildStylesXml() {
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:docDefaults>
    <w:rPrDefault>
      <w:rPr>
        <w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Calibri"/>
        <w:color w:val="1C1917"/>
        <w:sz w:val="21"/>
        <w:szCs w:val="21"/>
      </w:rPr>
    </w:rPrDefault>
    <w:pPrDefault>
      <w:pPr>
        <w:spacing w:after="80" w:line="264" w:lineRule="auto"/>
      </w:pPr>
    </w:pPrDefault>
  </w:docDefaults>
  <w:style w:type="paragraph" w:default="1" w:styleId="Normal">
    <w:name w:val="Normal"/>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Title">
    <w:name w:val="Title"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr>
      <w:spacing w:before="0" w:after="80"/>
      <w:pBdr><w:bottom w:val="single" w:sz="12" w:space="6" w:color="C9462C"/></w:pBdr>
    </w:pPr>
    <w:rPr>
      <w:b/>
      <w:color w:val="1C1917"/>
      <w:sz w:val="44"/>
      <w:szCs w:val="44"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading1">
    <w:name w:val="heading 1"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr>
      <w:keepNext/>
      <w:spacing w:before="280" w:after="80"/>
      <w:pBdr><w:bottom w:val="single" w:sz="6" w:space="4" w:color="E6E2D8"/></w:pBdr>
    </w:pPr>
    <w:rPr>
      <w:b/>
      <w:color w:val="C9462C"/>
      <w:sz w:val="28"/>
      <w:szCs w:val="28"/>
    </w:rPr>
  </w:style>
  <w:style w:type="paragraph" w:styleId="Heading2">
    <w:name w:val="heading 2"/>
    <w:basedOn w:val="Normal"/>
    <w:pPr>
      <w:keepNext/>
      <w:spacing w:before="160" w:after="60"/>
    </w:pPr>
    <w:rPr>
      <w:b/>
      <w:color w:val="1C1917"/>
      <w:sz w:val="22"/>
      <w:szCs w:val="22"/>
    </w:rPr>
  </w:style>
</w:styles>`;
}

/**
 * Generate a formatted, 100% offline OpenXML .docx backup for a single trip.
 */
export function buildTripDocx(trip, historyItems = []) {
  if (!trip || typeof trip !== "object") {
    throw new Error("A trip is required to export.");
  }

  const tracker = makeHyperlinkTracker();
  const body = [];
  const days = getTripDayDates(trip.startDate, trip.endDate);
  const currency = trip.currency || "$";
  const totalCost = getTripCostTotal(trip);

  // Header
  body.push(wPara([wText(trip.title || "Untitled Trip")], { style: "Title" }));
  const metaParts = [];
  if (trip.country) metaParts.push(trip.country);
  const dateRange = formatDateRange(trip.startDate, trip.endDate);
  if (dateRange) metaParts.push(dateRange);
  metaParts.push(`${days.length} ${days.length === 1 ? "day" : "days"}`);
  if (totalCost > 0) metaParts.push(`Est. total ${formatMoney(totalCost, currency)}`);
  metaParts.push(`Exported ${toIsoDate(new Date())}`);
  body.push(
    wPara([wText(metaParts.join(" · "), { color: "57534E", size: 20 })], {
      spaceBefore: 60,
      spaceAfter: 160,
    })
  );

  // Day-by-Day Itinerary
  if (days.length) {
    for (let dayIdx = 0; dayIdx < days.length; dayIdx++) {
      const dayDate = days[dayIdx];
      const stops = trip.stopsByDay?.[dayDate] || [];
      const stats = getDayStats(trip, dayDate);
      const summaryParts = [`${stats.stopCount} ${stats.stopCount === 1 ? "stop" : "stops"}`];
      if (stats.transitMinutes > 0) summaryParts.push(`${formatDuration(stats.transitMinutes)} total transit`);
      if (stats.costTotal > 0) summaryParts.push(formatMoney(stats.costTotal, currency));

      body.push(wPara([wText(formatDayHeading(dayDate, dayIdx))], { style: "Heading1" }));
      body.push(
        wPara([wText(summaryParts.join(" · "), { color: "57534E", size: 19, italic: true })], {
          spaceBefore: 0,
          spaceAfter: 100,
        })
      );

      if (!stops.length) {
        body.push(wPara([wText("No stops planned yet.", { color: "78716C", italic: true })]));
        continue;
      }

      for (let idx = 0; idx < stops.length; idx++) {
        const stop = stops[idx];
        if (idx > 0 && stop.commuteFromPrev) {
          const modeInfo =
            TRANSIT_MODES.find((m) => m.id === stop.commuteFromPrev.mode) || TRANSIT_MODES[0];
          const label = [
            `-> ${formatDuration(stop.commuteFromPrev.minutes)} ${modeInfo.label}`,
            stop.commuteFromPrev.note || "",
          ]
            .filter(Boolean)
            .join(" · ");
          body.push(
            wPara([wText(label, { color: "78716C", size: 19, italic: true })], {
              indentLeft: 320,
              spaceBefore: 40,
              spaceAfter: 60,
            })
          );
        }

        const timeStr = formatTimeRange(stop.startTime, stop.endTime);
        const headRuns = [wText(`${idx + 1}. ${stop.name}`, { bold: true, size: 22 })];
        if (stop.category) headRuns.push(wText(`  [${stop.category}]`, { color: "57534E", size: 19 }));
        if (timeStr) headRuns.push(wText(`  ·  ${timeStr}`, { color: "C9462C", bold: true, size: 19 }));
        if (stop.cost !== null && stop.cost > 0) {
          headRuns.push(wText(`  ·  ${formatMoney(stop.cost, currency)}`, { color: "57534E", size: 19 }));
        }
        body.push(wPara(headRuns, { spaceBefore: 60, spaceAfter: 30, keepNext: Boolean(stop.notes || stop.address) }));

        if (stop.address) {
          const href = getMapsHref(stop.address);
          body.push(
            wPara(
              [wText("Map: ", { color: "78716C", size: 19 }), wHyperlink(stop.address, href, tracker)],
              { indentLeft: 260, spaceBefore: 0, spaceAfter: 20 }
            )
          );
        }
        if (stop.notes) {
          body.push(
            wPara([wText(stop.notes, { color: "57534E", size: 20 })], {
              indentLeft: 260,
              spaceBefore: 0,
              spaceAfter: 60,
            })
          );
        }
      }
    }
  }

  // Bookings table
  const bookings = Array.isArray(trip.bookings) ? trip.bookings : [];
  if (bookings.length) {
    body.push(wPara([wText("Bookings & Confirmations")], { style: "Heading1" }));
    const colWidths = [1100, 2200, 1800, 1450, 2650]; // total = 9200 twips (~6.4in)
    const gridXml = `<w:tblGrid>${colWidths.map((w) => `<w:gridCol w:w="${w}"/>`).join("")}</w:tblGrid>`;
    const tblPr = `<w:tblPr>
      <w:tblW w:w="9200" w:type="dxa"/>
      <w:tblBorders>
        <w:top w:val="single" w:sz="4" w:space="0" w:color="D6D0C4"/>
        <w:left w:val="single" w:sz="4" w:space="0" w:color="D6D0C4"/>
        <w:bottom w:val="single" w:sz="4" w:space="0" w:color="D6D0C4"/>
        <w:right w:val="single" w:sz="4" w:space="0" w:color="D6D0C4"/>
        <w:insideH w:val="single" w:sz="4" w:space="0" w:color="E6E2D8"/>
        <w:insideV w:val="single" w:sz="4" w:space="0" w:color="E6E2D8"/>
      </w:tblBorders>
    </w:tblPr>`;

    const headerCells = ["Type", "Title / Provider", "Date & Time", "Code", "Notes"].map(
      (label, i) =>
        wTableCell(wPara([wText(label, { bold: true, size: 19 })], { spaceAfter: 0 }), {
          width: colWidths[i],
          fill: "EFECE5",
        })
    );
    const rowsXml = [`<w:tr><w:trPr><w:tblHeader/><w:cantSplit/></w:trPr>${headerCells.join("")}</w:tr>`];

    for (const b of bookings) {
      const cells = [
        wTableCell(wPara([wText(b.type || "", { size: 19 })], { spaceAfter: 0 }), { width: colWidths[0] }),
        wTableCell(wPara([wText(b.title || "", { bold: true, size: 19 })], { spaceAfter: 0 }), {
          width: colWidths[1],
        }),
        wTableCell(wPara([wText(b.dateTime || "", { size: 19, color: "57534E" })], { spaceAfter: 0 }), {
          width: colWidths[2],
        }),
        wTableCell(
          wPara([wText(b.code || "—", { bold: true, font: "Consolas", size: 18 })], { spaceAfter: 0 }),
          { width: colWidths[3] }
        ),
        wTableCell(wPara([wText(b.notes || "", { size: 19, color: "57534E" })], { spaceAfter: 0 }), {
          width: colWidths[4],
        }),
      ];
      rowsXml.push(`<w:tr><w:trPr><w:cantSplit/></w:trPr>${cells.join("")}</w:tr>`);
    }

    body.push(`<w:tbl>${tblPr}${gridXml}${rowsXml.join("")}</w:tbl>`);
    body.push(wPara([], { spaceAfter: 80 }));
  }

  // Ideas
  const ideas = Array.isArray(trip.ideas) ? trip.ideas : [];
  if (ideas.length) {
    body.push(wPara([wText("Ideas (Places to Visit)")], { style: "Heading1" }));
    for (const idea of ideas) {
      const runs = [wText(`•  ${idea.name}`, { bold: true, size: 21 })];
      const tags = [idea.country, idea.category, idea.visited ? "Visited" : ""].filter(Boolean);
      if (tags.length) runs.push(wText(`  (${tags.join(" · ")})`, { color: "57534E", size: 19 }));
      if (idea.cost !== null && idea.cost > 0) {
        runs.push(wText(`  ·  ${formatMoney(idea.cost, currency)}`, { color: "57534E", size: 19 }));
      }
      body.push(wPara(runs, { indentLeft: 200, spaceBefore: 40, spaceAfter: 20 }));
      if (idea.notes) {
        body.push(
          wPara([wText(idea.notes, { color: "57534E", size: 19 })], {
            indentLeft: 420,
            spaceBefore: 0,
            spaceAfter: 20,
          })
        );
      }
      if (idea.address) {
        body.push(
          wPara([wHyperlink(idea.address, getMapsHref(idea.address), tracker)], {
            indentLeft: 420,
            spaceBefore: 0,
            spaceAfter: 40,
          })
        );
      }
    }
  }

  // Packing checklist
  const packing = Array.isArray(trip.packing) ? trip.packing : [];
  if (packing.length) {
    const counts = getPackingCounts(trip);
    body.push(
      wPara([wText(`Packing Checklist (${counts.packed} / ${counts.total} packed)`)], {
        style: "Heading1",
      })
    );
    for (const cat of PACKING_CATEGORIES) {
      const items = packing.filter((p) => (p.category || "Other") === cat);
      if (!items.length) continue;
      body.push(wPara([wText(cat)], { style: "Heading2" }));
      for (const item of items) {
        const mark = item.packed ? "☑  " : "☐  ";
        body.push(
          wPara(
            [
              wText(mark, { color: item.packed ? "1E5B47" : "57534E", size: 21 }),
              wText(item.text, { color: item.packed ? "78716C" : "1C1917", size: 20 }),
            ],
            { indentLeft: 220, spaceBefore: 0, spaceAfter: 30 }
          )
        );
      }
    }
  }

  // Matching History & Reviews
  const tripHistory = collectTripHistory(trip, historyItems);
  if (tripHistory.length) {
    body.push(wPara([wText("Visited Places & Reviews")], { style: "Heading1" }));
    for (const item of tripHistory) {
      const titleRuns = [wText(item.name, { bold: true, size: 22 })];
      const meta = [
        item.country,
        item.rating ? `★ ${item.rating}/5` : "",
        item.goAgain || "",
        item.visitDate || "",
      ].filter(Boolean);
      if (meta.length) titleRuns.push(wText(`  ·  ${meta.join(" · ")}`, { color: "57534E", size: 19 }));
      body.push(wPara(titleRuns, { spaceBefore: 80, spaceAfter: 25 }));
      if ((item.vibeTags || []).length) {
        body.push(
          wPara([wText(`Vibes: ${item.vibeTags.join(", ")}`, { color: "78716C", size: 19, italic: true })], {
            indentLeft: 220,
            spaceBefore: 0,
            spaceAfter: 20,
          })
        );
      }
      if (item.comments) {
        body.push(
          wPara([wText(item.comments, { color: "1C1917", size: 20 })], {
            indentLeft: 220,
            spaceBefore: 0,
            spaceAfter: 20,
          })
        );
      }
      if (item.tip) {
        body.push(
          wPara(
            [wText("Tip: ", { bold: true, color: "C9462C", size: 19 }), wText(item.tip, { size: 19 })],
            { indentLeft: 220, spaceBefore: 0, spaceAfter: 20 }
          )
        );
      }
      const mapsQuery = item.address || [item.name, item.country].filter(Boolean).join(", ");
      const href = getMapsHref(mapsQuery);
      if (href) {
        body.push(
          wPara([wHyperlink(item.address || "Open in Google Maps", href, tracker)], {
            indentLeft: 220,
            spaceBefore: 0,
            spaceAfter: 60,
          })
        );
      }
    }
  }

  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    ${body.join("")}
    <w:sectPr>
      <w:pgSz w:w="12240" w:h="15840"/>
      <w:pgMar w:top="1152" w:right="1152" w:bottom="1152" w:left="1152" w:header="720" w:footer="720" w:gutter="0"/>
    </w:sectPr>
  </w:body>
</w:document>`;

  const contentTypesXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
  <Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/>
</Types>`;

  const rootRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`;

  const docRelsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
  ${tracker.relsXml()}
</Relationships>`;

  const bytes = buildZip([
    { name: "[Content_Types].xml", data: textEncoder.encode(contentTypesXml) },
    { name: "_rels/.rels", data: textEncoder.encode(rootRelsXml) },
    { name: "word/_rels/document.xml.rels", data: textEncoder.encode(docRelsXml) },
    { name: "word/styles.xml", data: textEncoder.encode(buildStylesXml()) },
    { name: "word/document.xml", data: textEncoder.encode(documentXml) },
  ]);

  return {
    bytes,
    filename: `${slugifyFilename(trip.title)}-${toIsoDate(new Date())}.docx`,
    mimeType: DOCX_MIME,
  };
}
