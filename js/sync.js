// Uploads saved data to a private GitHub repo as workouts.json using the
// GitHub Contents API. Runs after data changes, when the app comes to the
// foreground, when the phone comes back online, and every few minutes.
// Skips the upload when nothing changed since the last successful sync.
import { SYNC } from "./config.js";
import * as store from "./store.js";

const KEY = "tl.sync"; // { owner, repo, path, token, lastHash, lastSync, lastError }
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

export async function syncNow({ force = false } = {}) {
  const s = getSettings();
  if (!s.token || busy || !navigator.onLine) return;
  const payload = store.exportData();
  const sig = hash(JSON.stringify([payload.exercises, payload.workouts]));
  if (!force && sig === s.lastHash) return;

  busy = true; emit();
  try {
    const url = `https://api.github.com/repos/${s.owner}/${s.repo}/contents/` +
      s.path.split("/").map(encodeURIComponent).join("/");
    const headers = { Authorization: `Bearer ${s.token}`, Accept: "application/vnd.github+json" };
    const got = await fetch(url, { headers, cache: "no-store" });
    if (!got.ok && got.status !== 404) throw new Error(explain(got.status));
    const sha = got.ok ? (await got.json()).sha : undefined;
    const put = await fetch(url, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({
        message: `Sync ${payload.exported_at}`,
        content: toBase64(JSON.stringify(payload, null, 2) + "\n"),
        sha,
      }),
    });
    if (!put.ok) throw new Error(explain(put.status));
    saveSettings({ lastHash: sig, lastSync: new Date().toISOString(), lastError: null });
  } catch (e) {
    saveSettings({ lastError: e.message || "network error" });
  } finally {
    busy = false; emit();
  }
}

export function statusText() {
  const s = getSettings();
  if (busy) return "Syncing…";
  if (!s.token) return "Sync not set up";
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
