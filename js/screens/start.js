// New workout: pick type, focus (Push/Pull/Legs only) and location, then begin.
import { h, fmt, choices } from "../ui.js";
import { WORKOUT_TYPES, FOCUSES, LOCATIONS } from "../config.js";
import * as store from "../store.js";
import { go } from "../nav.js";

// params.date: ms of a past day, to add a workout retroactively.
// params.change: edit the open past workout's type/focus/location/day, then return to it.
export function render({ date, change } = {}) {
  const a = change ? store.getActive() : null;
  if (change && !a) { queueMicrotask(() => go("home")); return h("div"); }
  const lastLoc = store.allWorkouts()[0]?.location;
  const st = a ? { type: a.type, focus: a.focus, location: a.location }
    : { type: null, focus: null, location: LOCATIONS.includes(lastLoc) ? lastLoc : null, date };
  const locs = !st.location || LOCATIONS.includes(st.location) ? LOCATIONS : [...LOCATIONS, st.location];
  const el = h("div", { class: "screen" });

  // Moves the workout to another day, keeping its time of day and length.
  function apply() {
    Object.assign(a, { type: st.type, focus: st.focus, location: st.location });
    const s = new Date(a.start), [y, m, d] = (st.day || "").split("-").map(Number);
    if (y) {
      const moved = new Date(y, m - 1, d, s.getHours(), s.getMinutes(), s.getSeconds());
      const shift = moved - s;
      a.start = moved.toISOString();
      if (a.end) a.end = new Date(new Date(a.end).getTime() + shift).toISOString();
    }
    store.saveActive(a);
    go("workout");
  }
  const localDay = iso => { const d = new Date(iso); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
  if (a) st.day = localDay(a.start);

  function draw() {
    const t = WORKOUT_TYPES.find(x => x.id === st.type);
    const ready = t && st.location && (!t.hasFocus || st.focus);
    el.replaceChildren(...[
      h("div", { class: "bar" }, h("button", { class: "link", onClick: () => go(a ? "workout" : date ? "history" : "home") }, "‹ Cancel")),
      date ? h("div", { class: "eyebrow" }, fmt.dayLong(date)) : null,
      h("h1", { class: "title" }, a ? "Workout details" : date ? "Add past workout" : "New workout"),
      a ? [h("div", { class: "sect" }, "Day"), h("input", {
        type: "date", class: "field", value: st.day, max: localDay(new Date().toISOString()),
        onChange: ev => { st.day = ev.target.value; },
      })] : null,
      h("div", { class: "sect" }, "Type"),
      choices(WORKOUT_TYPES, st.type, id => {
        st.type = id;
        if (!WORKOUT_TYPES.find(x => x.id === id).hasFocus) st.focus = null;
        draw();
      }),
      t?.hasFocus ? [h("div", { class: "sect" }, "Focus"), choices(FOCUSES, st.focus, id => { st.focus = id; draw(); }, 3)] : null,
      h("div", { class: "sect" }, "Location"),
      choices(locs.map(l => ({ id: l, label: l })), st.location, id => { st.location = id; draw(); }, 3),
      h("div", { class: "fab" }, h("button", {
        class: "btn primary", disabled: !ready,
        onClick: () => { if (a) apply(); else { store.startWorkout(st); go("workout"); } },
      }, a ? "Save details" : "Begin"))].flat().filter(Boolean));
  }
  draw();
  return el;
}
