// All data access. Screens never touch localStorage directly.
// Saved data ("tl.data") is what gets synced and exported.
// The in-progress workout ("tl.active") is kept separately until it is saved.
const DATA_KEY = "tl.data";
const ACTIVE_KEY = "tl.active";

const read = key => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
let data = read(DATA_KEY) || { schema: 1, exercises: [], workouts: [] };

const listeners = new Set();
function commit() {
  localStorage.setItem(DATA_KEY, JSON.stringify(data));
  listeners.forEach(fn => fn());
}
/** Called after any change to saved data. Returns an unsubscribe function. */
export const onChange = fn => (listeners.add(fn), () => listeners.delete(fn));

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const now = () => new Date().toISOString();
export const setIsEmpty = s => !Object.values(s).some(v => v !== null && v !== undefined && v !== "");

// ---- Exercises ----
export const allExercises = () =>
  data.exercises.filter(e => !e.archived).sort((a, b) => a.name.localeCompare(b.name));
export const getExercise = id => data.exercises.find(e => e.id === id);
export const findExerciseByName = name =>
  data.exercises.find(e => !e.archived && e.name.toLowerCase() === name.trim().toLowerCase());

export function saveExercise(ex) {
  if (ex.id) Object.assign(getExercise(ex.id), ex);
  else { ex = { ...ex, id: uid(), created: now() }; data.exercises.push(ex); }
  commit();
  return ex;
}
// Archived instead of deleted, so old workouts can still show the name.
export function archiveExercise(id) { getExercise(id).archived = true; commit(); }

// ---- Saved workouts ----
export const allWorkouts = () => [...data.workouts].sort((a, b) => b.start.localeCompare(a.start));
export const getWorkout = id => data.workouts.find(w => w.id === id);
export function deleteWorkout(id) { data.workouts = data.workouts.filter(w => w.id !== id); commit(); }

// ---- In-progress workout ----
export const getActive = () => read(ACTIVE_KEY);
export const saveActive = w => localStorage.setItem(ACTIVE_KEY, JSON.stringify(w));
export const discardActive = () => localStorage.removeItem(ACTIVE_KEY);

/** `date` (ms of a past day) makes it a retroactive "added" workout instead of a live one. */
export function startWorkout({ type, focus, location, date }) {
  const w = { id: uid(), type, focus: focus || null, location, start: now(), end: null, entries: [] };
  if (date) { const d = new Date(date); d.setHours(12, 0, 0, 0); w.start = d.toISOString(); w.mode = "add"; }
  saveActive(w);
  return w;
}
export function addToActive(exerciseId) {
  const w = getActive();
  if (w && !w.entries.some(e => e.exerciseId === exerciseId)) {
    w.entries.push({ exerciseId, sets: [{}] });
    saveActive(w);
  }
}
/** Opens a saved workout in the active slot for editing; finishActive replaces the original. */
export function editWorkout(id) {
  const w = structuredClone(getWorkout(id));
  w.mode = "edit";
  saveActive(w);
}
/** Stamps the end time, drops empty sets/exercises, and saves to history.
 *  Edited workouts keep their times and get `edited`; retro-added ones get `added` (no duration). */
export function finishActive() {
  const w = getActive();
  if (!w) return null;
  const mode = w.mode; delete w.mode;
  if (mode === "edit") { w.edited = now(); data.workouts = data.workouts.filter(x => x.id !== w.id); }
  else if (mode === "add") { w.added = now(); w.end = w.start; }
  else w.end = now();
  w.entries = w.entries
    .map(e => ({ ...e, sets: e.sets.filter(s => !setIsEmpty(s)) }))
    .filter(e => e.sets.length);
  data.workouts.push(w);
  discardActive();
  commit();
  return w;
}

// ---- History queries ----
/** Most recent saved entry for an exercise, started before `beforeIso`. */
export function lastEntry(exerciseId, beforeIso) {
  for (const w of allWorkouts()) {
    if (beforeIso && w.start >= beforeIso) continue;
    const entry = w.entries.find(e => e.exerciseId === exerciseId);
    if (entry) return { workout: w, entry };
  }
  return null;
}
/** Up to `n` most recent saved entries for an exercise, started before `beforeIso`. */
export function recentEntries(exerciseId, beforeIso, n = 3) {
  const out = [];
  for (const w of allWorkouts()) {
    if (out.length >= n) break;
    if (beforeIso && w.start >= beforeIso) continue;
    const entry = w.entries.find(e => e.exerciseId === exerciseId);
    if (entry) out.push({ workout: w, entry });
  }
  return out;
}
/** Heaviest set ever (ties go to more reps). */
export function bestSet(exerciseId) {
  let best = null;
  for (const w of data.workouts) for (const e of w.entries) {
    if (e.exerciseId !== exerciseId) continue;
    for (const s of e.sets) {
      if (s.weight == null) continue;
      if (!best || s.weight > best.weight || (s.weight === best.weight && (s.reps || 0) > (best.reps || 0)))
        best = { ...s, date: w.start };
    }
  }
  return best;
}
/** Exercise ids ordered by most recent use. */
export function recentExerciseIds() {
  const seen = [];
  for (const w of allWorkouts()) for (const e of w.entries)
    if (!seen.includes(e.exerciseId)) seen.push(e.exerciseId);
  return seen;
}

// ---- Backup / sync payload ----
export const exportData = () =>
  ({ schema: 1, exported_at: now(), exercises: data.exercises, workouts: allWorkouts() });

export function importData(obj) {
  if (!obj || !Array.isArray(obj.exercises) || !Array.isArray(obj.workouts))
    throw new Error("That isn't a Training Log backup file.");
  data = { schema: 1, exercises: obj.exercises, workouts: obj.workouts };
  commit();
}

// Adds exercises and workouts from obj that this phone doesn't have (by id).
// Anything already on the phone is kept as is.
export function mergeData(obj) {
  if (!obj || !Array.isArray(obj.exercises) || !Array.isArray(obj.workouts))
    throw new Error("The GitHub copy isn't a Training Log backup.");
  const exIds = new Set(data.exercises.map(e => e.id));
  const wIds = new Set(data.workouts.map(w => w.id));
  data.exercises.push(...obj.exercises.filter(e => !exIds.has(e.id)));
  data.workouts.push(...obj.workouts.filter(w => !wIds.has(w.id)));
  commit();
}
