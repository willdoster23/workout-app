// New workout: pick type, focus (Push/Pull/Legs only) and location, then begin.
import { h, choices } from "../ui.js";
import { WORKOUT_TYPES, FOCUSES, LOCATIONS } from "../config.js";
import * as store from "../store.js";
import { go } from "../nav.js";

export function render() {
  const lastLoc = store.allWorkouts()[0]?.location;
  const st = { type: null, focus: null, location: LOCATIONS.includes(lastLoc) ? lastLoc : null };
  const el = h("div", { class: "screen" });

  function draw() {
    const t = WORKOUT_TYPES.find(x => x.id === st.type);
    const ready = t && st.location && (!t.hasFocus || st.focus);
    el.replaceChildren(...[
      h("div", { class: "bar" }, h("button", { class: "link", onClick: () => go("home") }, "‹ Cancel")),
      h("h1", { class: "title" }, "New workout"),
      h("div", { class: "sect" }, "Type"),
      choices(WORKOUT_TYPES, st.type, id => {
        st.type = id;
        if (!WORKOUT_TYPES.find(x => x.id === id).hasFocus) st.focus = null;
        draw();
      }),
      t?.hasFocus ? [h("div", { class: "sect" }, "Focus"), choices(FOCUSES, st.focus, id => { st.focus = id; draw(); }, 3)] : null,
      h("div", { class: "sect" }, "Location"),
      choices(LOCATIONS.map(l => ({ id: l, label: l })), st.location, id => { st.location = id; draw(); }, 3),
      h("div", { class: "fab" }, h("button", {
        class: "btn primary", disabled: !ready,
        onClick: () => { store.startWorkout(st); go("workout"); },
      }, "Begin"))].flat().filter(Boolean));
  }
  draw();
  return el;
}
