const DB_NAME = "roam-travel-planner";
const DB_VERSION = 1;
const STATE_STORE = "state";
const STATE_KEY = "app";
const PHOTOS_STORE = "photos";

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STATE_STORE)) {
        db.createObjectStore(STATE_STORE);
      }
      if (!db.objectStoreNames.contains(PHOTOS_STORE)) {
        db.createObjectStore(PHOTOS_STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Could not open local database."));
  });
  return dbPromise;
}

function txDone(tx) {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error("Database transaction failed."));
    tx.onabort = () => reject(tx.error || new Error("Database transaction aborted."));
  });
}

function reqPromise(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error("Database request failed."));
  });
}

export async function loadState() {
  const db = await openDB();
  const tx = db.transaction(STATE_STORE, "readonly");
  const result = await reqPromise(tx.objectStore(STATE_STORE).get(STATE_KEY));
  return result || null;
}

export async function saveState(state) {
  const db = await openDB();
  const tx = db.transaction(STATE_STORE, "readwrite");
  tx.objectStore(STATE_STORE).put(state, STATE_KEY);
  await txDone(tx);
}

export async function loadMeta(key) {
  const db = await openDB();
  const tx = db.transaction(STATE_STORE, "readonly");
  const result = await reqPromise(tx.objectStore(STATE_STORE).get(key));
  return result || null;
}

export async function saveMeta(key, value) {
  const db = await openDB();
  const tx = db.transaction(STATE_STORE, "readwrite");
  tx.objectStore(STATE_STORE).put(value, key);
  await txDone(tx);
}

export async function getPhoto(id) {
  const db = await openDB();
  const tx = db.transaction(PHOTOS_STORE, "readonly");
  const row = await reqPromise(tx.objectStore(PHOTOS_STORE).get(id));
  return row ? row.dataUrl : null;
}

export async function getPhotos(ids) {
  const uniqueIds = Array.from(new Set(ids)).filter(Boolean);
  const map = {};
  if (!uniqueIds.length) return map;
  const db = await openDB();
  const tx = db.transaction(PHOTOS_STORE, "readonly");
  const store = tx.objectStore(PHOTOS_STORE);
  const rows = await Promise.all(uniqueIds.map((id) => reqPromise(store.get(id))));
  for (let i = 0; i < uniqueIds.length; i++) {
    if (rows[i] && rows[i].dataUrl) map[uniqueIds[i]] = rows[i].dataUrl;
  }
  return map;
}

export async function putPhoto(id, dataUrl) {
  const db = await openDB();
  const tx = db.transaction(PHOTOS_STORE, "readwrite");
  tx.objectStore(PHOTOS_STORE).put({ id, dataUrl });
  await txDone(tx);
}

export async function putPhotos(photoMap) {
  const entries = Object.entries(photoMap || {}).filter(
    ([id, dataUrl]) => typeof id === "string" && id && typeof dataUrl === "string" && dataUrl
  );
  if (!entries.length) return;
  const db = await openDB();
  const tx = db.transaction(PHOTOS_STORE, "readwrite");
  const store = tx.objectStore(PHOTOS_STORE);
  for (const [id, dataUrl] of entries) {
    store.put({ id, dataUrl });
  }
  await txDone(tx);
}

export async function prunePhotos(referencedIds) {
  const keep = referencedIds instanceof Set ? referencedIds : new Set(referencedIds || []);
  const db = await openDB();
  const tx = db.transaction(PHOTOS_STORE, "readwrite");
  const store = tx.objectStore(PHOTOS_STORE);
  const keys = await reqPromise(store.getAllKeys());
  for (const key of keys) {
    if (!keep.has(key)) store.delete(key);
  }
  await txDone(tx);
}

export async function clearAll() {
  const db = await openDB();
  const tx = db.transaction([STATE_STORE, PHOTOS_STORE], "readwrite");
  tx.objectStore(STATE_STORE).clear();
  tx.objectStore(PHOTOS_STORE).clear();
  await txDone(tx);
}

function loadImageElement(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("Could not decode image."));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

/**
 * Resize and compress a user-selected image file to a JPEG data URL so IndexedDB stays fast.
 */
export async function compressImageFile(file, maxSide = 1280, quality = 0.78) {
  if (!file || !file.type || !file.type.startsWith("image/")) {
    throw new Error("Please select a valid image file.");
  }
  let source = null;
  let width = 0;
  let height = 0;
  let shouldClose = false;

  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      source = bitmap;
      width = bitmap.width;
      height = bitmap.height;
      shouldClose = typeof bitmap.close === "function";
    } catch {
      source = null;
    }
  }
  if (!source) {
    const img = await loadImageElement(file);
    source = img;
    width = img.naturalWidth || img.width;
    height = img.naturalHeight || img.height;
  }

  try {
    const scale = Math.min(1, maxSide / Math.max(width, height, 1));
    const targetW = Math.max(1, Math.round(width * scale));
    const targetH = Math.max(1, Math.round(height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas is unavailable in this browser.");
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetW, targetH);
    ctx.drawImage(source, 0, 0, targetW, targetH);
    return canvas.toDataURL("image/jpeg", quality);
  } finally {
    if (shouldClose && source && typeof source.close === "function") {
      source.close();
    }
  }
}
