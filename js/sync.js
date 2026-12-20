// Uploads saved data to a private GitHub repo as workouts.json using the
// GitHub Contents API. Runs after data changes, when the app comes to the
// foreground, when the phone comes back online, and every few minutes.
// Skips the upload when nothing changed since the last successful sync, and
// pauses rather than overwrite workouts that only the GitHub copy has.
import { SYNC } from "./config.js";
import * as store from "./store.js";

const KEY = "tl.sync"; // { owner, repo, path, token, lastHash, lastSha, lastSync, lastError, conflict }
const listeners = new Set();
export const onStatus = fn => (listeners.add(fn), () => listeners.delete(fn));
const emit = () => listeners.forEach(fn => fn());

export function getSettings() {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  return { owner: SYNC.owner, repo: SYNC.repo, path: SYNC.path, token: "", ...saved };
}
export function saveSettings(patch) {
  localStorage.setItem(KEY, JSON.stringify({ ...getSettings(), ...patch }));
  emit();
}

let timer = null;
let busy = false;
export function requestSync(delay = 1500) {
  clearTimeout(timer);
  timer = setTimeout(() => syncNow(), delay);
}

const hash = str => { let h = 5381; for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0; return `${h.toString(36)}:${str.length}`; };
function toBase64(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
const explain = code =>
  code === 401 ? "token rejected" :
  code === 403 ? "token lacks permission" :
  code === 404 ? "repo not found" : `GitHub error ${code}`;

const fromBase64 = b64 =>
  new TextDecoder().decode(Uint8Array.from(atob(b64.replace(/\s/g, "")), c => c.charCodeAt(0)));

function endpoint(s) {
  const url = `https://api.github.com/repos/${s.owner}/${s.repo}/contents/` +
    s.path.split("/").map(encodeURIComponent).join("/");
  return { url, headers: { Authorization: `Bearer ${s.token}`, Accept: "application/vnd.github+json" } };
}

// The file currently on GitHub: { sha, data } or null if there isn't one yet.
async function fetchRemote({ url, headers }) {
  const got = await fetch(url, { headers, cache: "no-store" });
  if (got.status === 404) return null;
  if (!got.ok) throw new Error(explain(got.status));
  const meta = await got.json();
  let text = meta.content ? fromBase64(meta.content) : null;
  if (text === null) { // files over 1 MB come without content; ask for the raw file
    const raw = await fetch(url, { headers: { ...headers, Accept: "application/vnd.github.raw" }, cache: "no-store" });
    if (!raw.ok) throw new Error(explain(raw.status));
    text = await raw.text();
  }
  let data = null;
  try { data = JSON.parse(text); } catch {}
  return { sha: meta.sha, data };
}

// Workouts in the GitHub copy that this phone doesn't have.
const missingLocally = (remote, local) => {
  const have = new Set(local.workouts.map(w => w.id));
  return (remote?.workouts || []).filter(w => !have.has(w.id)).length;
};

// Safety check: if the file on GitHub wasn't written by this phone's last
// sync (phone data was wiped, or another device synced) and it holds
// workouts this phone lacks, pause instead of overwriting them. Settings
// then offers to merge them in or to overwrite anyway.
export async function syncNow({ force = false, overwrite = false } = {}) {
  const s = getSettings();
  if (!s.token || busy || !navigator.onLine) return;
  const payload = store.exportData();
  const sig = hash(JSON.stringify([payload.exercises, payload.workouts]));
  if (!force && sig === s.lastHash) return;

  busy = true; emit();
  try {
    const ep = endpoint(s);
    const remote = await fetchRemote(ep);
    if (remote && remote.sha !== s.lastSha && !overwrite) {
      const n = missingLocally(remote.data, payload);
      if (n) { saveSettings({ conflict: n, lastError: null }); return; }
    }
    const put = await fetch(ep.url, {
      method: "PUT",
      headers: { ...ep.headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `Sync ${payload.exported_at}`,
        content: toBase64(JSON.stringify(payload, null, 2) + "\n"),
        sha: remote?.sha,
      }),
    });
    if (!put.ok) throw new Error(explain(put.status));
    const res = await put.json();
    saveSettings({ lastHash: sig, lastSha: res.content?.sha, lastSync: new Date().toISOString(), lastError: null, conflict: null });
  } catch (e) {
    saveSettings({ lastError: e.message || "network error" });
  } finally {
    busy = false; emit();
  }
}

// Conflict choice 1: add the GitHub copy's missing workouts and exercises
// to this phone, then upload the combined data.
export async function mergeFromGitHub() {
  const s = getSettings();
  try {
    const remote = await fetchRemote(endpoint(s));
    if (remote?.data) store.mergeData(remote.data);
    saveSettings({ lastSha: remote?.sha, conflict: null, lastError: null });
  } catch (e) {
    saveSettings({ lastError: e.message || "network error" });
    return;
  }
  await syncNow({ force: true });
}

// Conflict choice 2: replace the GitHub copy with this phone's data.
// The old version stays in the repo's commit history.
export function overwriteGitHub() {
  saveSettings({ conflict: null });
  return syncNow({ force: true, overwrite: true });
}

export function statusText() {
  const s = getSettings();
  if (busy) return "Syncing…";
  if (!s.token) return "Sync not set up";
  if (s.conflict) return `Sync paused: backup has ${s.conflict} workout${s.conflict === 1 ? "" : "s"} not on this phone`;
  if (s.lastError) return `Sync failed: ${s.lastError}`;
  if (!s.lastSync) return "Not synced yet";
  const min = Math.round((Date.now() - new Date(s.lastSync)) / 60000);
  return `Synced ${min < 1 ? "just now" : min < 60 ? `${min}m ago` : min < 1440 ? `${Math.round(min / 60)}h ago` : `${Math.round(min / 1440)}d ago`}`;
}

export function startAutoSync() {
  store.onChange(() => requestSync());
  setInterval(() => syncNow(), SYNC.intervalMs);
  addEventListener("online", () => requestSync(0));
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") requestSync(0);
  });
  requestSync(500);
}
