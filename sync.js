import {
  SUPABASE_ESM_FALLBACK,
  SUPABASE_PUBLISHABLE_KEY,
  SUPABASE_SDK_URLS,
  SUPABASE_URL,
} from "./supabase-config.js";
import { collectReferencedPhotoIds, mergeStates } from "./store.js";

const PHOTO_BUCKET = "roam-photos";
let clientPromise = null;

function isConfigured() {
  return (
    Boolean(SUPABASE_URL) &&
    Boolean(SUPABASE_PUBLISHABLE_KEY) &&
    /^https:\/\//i.test(SUPABASE_URL)
  );
}

function loadScript(url, timeoutMs = 10000) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.async = true;
    script.crossOrigin = "anonymous";
    const timer = setTimeout(() => {
      script.remove();
      reject(new Error(`Timed out loading ${url}`));
    }, timeoutMs);
    script.onload = () => {
      clearTimeout(timer);
      resolve();
    };
    script.onerror = () => {
      clearTimeout(timer);
      script.remove();
      reject(new Error(`Failed to load ${url}`));
    };
    document.head.appendChild(script);
  });
}

async function loadCreateClient() {
  if (typeof window !== "undefined" && typeof window.supabase?.createClient === "function") {
    return window.supabase.createClient;
  }
  const errors = [];
  if (typeof document !== "undefined") {
    for (const url of SUPABASE_SDK_URLS) {
      try {
        await loadScript(url);
        if (typeof window.supabase?.createClient === "function") {
          return window.supabase.createClient;
        }
        errors.push(`Loaded ${url} but window.supabase.createClient was missing`);
      } catch (err) {
        errors.push(err?.message || String(err));
      }
    }
  }
  try {
    const mod = await import(SUPABASE_ESM_FALLBACK);
    if (typeof mod?.createClient === "function") return mod.createClient;
    errors.push(`Loaded ${SUPABASE_ESM_FALLBACK} but createClient was missing`);
  } catch (err) {
    errors.push(err?.message || String(err));
  }
  throw new Error(`Could not load Supabase client (${errors.join("; ")})`);
}

/**
 * Lazily load supabase-js only when online so offline app startup never blocks or fails.
 */
async function getClient() {
  if (!isConfigured()) throw new Error("Supabase is not configured.");
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new Error("You're offline. Changes stay saved locally until you reconnect.");
  }
  if (!clientPromise) {
    clientPromise = loadCreateClient()
      .then((createClient) =>
        createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
          auth: {
            persistSession: true,
            autoRefreshToken: true,
            detectSessionInUrl: true,
          },
        })
      )
      .catch((err) => {
        clientPromise = null;
        throw err instanceof Error
          ? err
          : new Error("Could not load Supabase client.");
      });
  }
  return clientPromise;
}

function friendlyError(err) {
  if (!err) return "Something went wrong.";
  return err.message || String(err);
}

// --- Auth ---

export async function getSession() {
  const client = await getClient();
  const { data, error } = await client.auth.getSession();
  if (error) throw new Error(friendlyError(error));
  return data?.session || null;
}

export async function signUp(email, password) {
  const client = await getClient();
  const payload = { email, password };
  if (
    typeof window !== "undefined" &&
    (window.location.protocol === "http:" || window.location.protocol === "https:")
  ) {
    payload.options = {
      emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
    };
  }
  const { data, error } = await client.auth.signUp(payload);
  if (error) throw new Error(friendlyError(error));
  return data;
}

export async function signIn(email, password) {
  const client = await getClient();
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(friendlyError(error));
  return data;
}

export async function signOut() {
  const client = await getClient();
  const { error } = await client.auth.signOut();
  if (error) throw new Error(friendlyError(error));
}

// --- Shared Couple Space ---

export async function fetchMySpace() {
  const client = await getClient();
  const { data: sessionData } = await client.auth.getSession();
  const userId = sessionData?.session?.user?.id;
  if (!userId) return null;

  const { data, error } = await client
    .from("space_members")
    .select("space_id, role, spaces ( id, name, invite_code, created_at )")
    .eq("user_id", userId)
    .order("joined_at", { ascending: true })
    .limit(1);

  if (error) throw new Error(friendlyError(error));
  const row = data?.[0];
  if (!row || !row.spaces) return null;
  const s = Array.isArray(row.spaces) ? row.spaces[0] : row.spaces;
  if (!s) return null;
  return {
    id: s.id,
    name: s.name,
    inviteCode: s.invite_code,
    role: row.role,
  };
}

export async function createCoupleSpace(name = "Our Trips") {
  const client = await getClient();
  const { data, error } = await client.rpc("create_couple_space", { p_name: name });
  if (error) throw new Error(friendlyError(error));
  if (!data || !data.id) throw new Error("Could not create shared space.");
  return {
    id: data.id,
    name: data.name,
    inviteCode: data.invite_code,
    role: "owner",
  };
}

export async function joinCoupleSpace(code) {
  const client = await getClient();
  const { data, error } = await client.rpc("join_space_by_invite", { p_code: code });
  if (error) throw new Error(friendlyError(error));
  if (!data || !data.id) throw new Error("Could not join shared space.");
  return {
    id: data.id,
    name: data.name,
    inviteCode: data.invite_code,
    role: "member",
  };
}

// --- Photo Blob Helpers ---

export function dataUrlToBlob(dataUrl) {
  if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:")) return null;
  const comma = dataUrl.indexOf(",");
  if (comma === -1) return null;
  const header = dataUrl.slice(5, comma);
  const body = dataUrl.slice(comma + 1);
  const mimeMatch = /^([^;,]+)/.exec(header);
  const mime = mimeMatch ? mimeMatch[1] : "image/jpeg";

  if (header.includes(";base64")) {
    const bin = atob(body);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new Blob([bytes], { type: mime });
  }
  return new Blob([decodeURIComponent(body)], { type: mime });
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read downloaded photo."));
    reader.readAsDataURL(blob);
  });
}

async function uploadMissingPhotos(client, spaceId, state, getLocalPhotoFn, uploadedSet) {
  if (!getLocalPhotoFn) return;
  const ids = collectReferencedPhotoIds(state);
  for (const id of ids) {
    if (uploadedSet.has(id)) continue;
    const dataUrl = await getLocalPhotoFn(id);
    if (!dataUrl || !dataUrl.startsWith("data:image/")) continue;
    const blob = dataUrlToBlob(dataUrl);
    if (!blob) continue;
    const path = `${spaceId}/${id}`;
    const { error } = await client.storage.from(PHOTO_BUCKET).upload(path, blob, {
      contentType: blob.type || "image/jpeg",
      upsert: true,
    });
    if (!error) uploadedSet.add(id);
  }
}

async function downloadMissingPhotos(client, spaceId, state, hasLocalPhotoFn) {
  const downloaded = {};
  if (!hasLocalPhotoFn) return downloaded;
  const ids = collectReferencedPhotoIds(state);
  for (const id of ids) {
    if (hasLocalPhotoFn(id)) continue;
    const path = `${spaceId}/${id}`;
    const { data, error } = await client.storage.from(PHOTO_BUCKET).download(path);
    if (error || !data) continue;
    try {
      const dataUrl = await blobToDataUrl(data);
      if (dataUrl.startsWith("data:image/")) downloaded[id] = dataUrl;
    } catch {
      // Skip unreadable photo without aborting state sync.
    }
  }
  return downloaded;
}

// --- State Sync ---

function isCloudEmpty(remoteState) {
  if (!remoteState || typeof remoteState !== "object") return true;
  const trips = Array.isArray(remoteState.trips) ? remoteState.trips : [];
  const history = Array.isArray(remoteState.history) ? remoteState.history : [];
  return trips.length === 0 && history.length === 0;
}

export async function pushStateToCloud({
  spaceId,
  state,
  lastRevision = 1,
  getLocalPhotoFn,
  hasLocalPhotoFn,
  uploadedSet = new Set(),
}) {
  const client = await getClient();
  const { data: sessionData } = await client.auth.getSession();
  const userId = sessionData?.session?.user?.id || null;

  await uploadMissingPhotos(client, spaceId, state, getLocalPhotoFn, uploadedSet);

  const nextRev = Math.max(1, Number(lastRevision) || 1) + 1;
  const nowIso = new Date().toISOString();

  const { data: updatedRows, error: updateErr } = await client
    .from("roam_sync_state")
    .update({
      state,
      revision: nextRev,
      updated_by: userId,
      updated_at: nowIso,
    })
    .eq("space_id", spaceId)
    .eq("revision", lastRevision)
    .select("revision");

  if (updateErr) throw new Error(friendlyError(updateErr));

  if (Array.isArray(updatedRows) && updatedRows.length > 0) {
    return {
      revision: Number(updatedRows[0].revision),
      state,
      merged: false,
      downloadedPhotos: {},
    };
  }

  // Revision conflict (partner edited while offline) — fetch remote, merge, and retry once.
  const { data: remote, error: fetchErr } = await client
    .from("roam_sync_state")
    .select("state, revision")
    .eq("space_id", spaceId)
    .single();

  if (fetchErr) throw new Error(friendlyError(fetchErr));

  const mergedState = mergeStates(state, remote.state);
  const downloadedPhotos = await downloadMissingPhotos(
    client,
    spaceId,
    mergedState,
    hasLocalPhotoFn
  );
  const retryRev = Number(remote.revision || 1) + 1;

  const { data: retryRows, error: retryErr } = await client
    .from("roam_sync_state")
    .update({
      state: mergedState,
      revision: retryRev,
      updated_by: userId,
      updated_at: new Date().toISOString(),
    })
    .eq("space_id", spaceId)
    .select("revision");

  if (retryErr) throw new Error(friendlyError(retryErr));

  return {
    revision: Number(retryRows?.[0]?.revision || retryRev),
    state: mergedState,
    merged: true,
    downloadedPhotos,
  };
}

export async function pullStateFromCloud({
  spaceId,
  localState,
  dirty = false,
  getLocalPhotoFn,
  hasLocalPhotoFn,
  uploadedSet = new Set(),
}) {
  const client = await getClient();
  const { data: remote, error } = await client
    .from("roam_sync_state")
    .select("state, revision")
    .eq("space_id", spaceId)
    .single();

  if (error) throw new Error(friendlyError(error));

  const remoteRev = Number(remote?.revision || 1);
  const localHasData =
    (localState?.trips || []).length > 0 || (localState?.history || []).length > 0;

  if (isCloudEmpty(remote?.state) && localHasData) {
    return pushStateToCloud({
      spaceId,
      state: localState,
      lastRevision: remoteRev,
      getLocalPhotoFn,
      hasLocalPhotoFn,
      uploadedSet,
    });
  }

  if (dirty) {
    const mergedState = mergeStates(localState, remote?.state);
    await uploadMissingPhotos(client, spaceId, mergedState, getLocalPhotoFn, uploadedSet);
    const downloadedPhotos = await downloadMissingPhotos(
      client,
      spaceId,
      mergedState,
      hasLocalPhotoFn
    );
    const pushed = await pushStateToCloud({
      spaceId,
      state: mergedState,
      lastRevision: remoteRev,
      getLocalPhotoFn,
      hasLocalPhotoFn,
      uploadedSet,
    });
    return {
      ...pushed,
      merged: true,
      downloadedPhotos: { ...downloadedPhotos, ...pushed.downloadedPhotos },
    };
  }

  const remoteState = remote?.state;
  const downloadedPhotos = await downloadMissingPhotos(
    client,
    spaceId,
    remoteState,
    hasLocalPhotoFn
  );
  return {
    revision: remoteRev,
    state: remoteState,
    merged: false,
    downloadedPhotos,
  };
}

export async function subscribeToSpace(spaceId, onRemoteChange) {
  const client = await getClient();
  const channel = client
    .channel(`roam-space-${spaceId}`)
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "roam_sync_state",
        filter: `space_id=eq.${spaceId}`,
      },
      (payload) => {
        if (onRemoteChange) onRemoteChange(payload);
      }
    )
    .subscribe();

  return () => {
    client.removeChannel(channel);
  };
}
