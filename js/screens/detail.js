// One saved workout: when, where, how long, every exercise and set. Can delete.
// params: { id, from: "home" | "history" }
import { h, fmt, workoutTitle, formatSet, catLabel, confirmSheet, busySheet } from "../ui.js";
import { fieldsFor, entryStyle } from "../config.js";
import * as store from "../store.js";
import { go } from "../nav.js";

export function render({ id, from = "history" } = {}) {
  const w = store.getWorkout(id);
  if (!w) { queueMicrotask(() => go(from)); return h("div"); }

  async function del() {
    if (await confirmSheet({
      title: "Delete this workout?", text: "This can't be undone (except from a backup or the synced repo's history).",
      actions: [{ label: "Delete", kind: "danger", value: true }, { label: "Cancel", value: false }],
    })) { store.deleteWorkout(id); go(from); }
  }

  function edit() {
    if (store.getActive()) return busySheet();
    store.editWorkout(id); go("workout");
  }
  const when = w.added ? "added later" : `${fmt.time(w.start)}–${fmt.time(w.end)} · ${fmt.duration(new Date(w.end) - new Date(w.start))}`;

  return h("div", { class: "screen" },
    h("div", { class: "bar" }, h("button", { class: "link", onClick: () => go(from) }, "‹ Back")),
    h("div", { class: "eyebrow" }, fmt.dayLong(w.start)),
    h("h1", { class: "title" }, workoutTitle(w)),
    h("p", { class: "meta" }, `${w.location} · ${when}` + (w.edited ? ` · edited ${fmt.dayShort(w.edited)}` : "")),
    h("div", { class: "sect" }, `${w.entries.length} exercise${w.entries.length === 1 ? "" : "s"}`),
    w.entries.map(e => {
      const ex = store.getExercise(e.exerciseId) || { name: "Unknown exercise" };
      const style = entryStyle(e, ex);
      const fields = fieldsFor(ex, style);
      return h("div", { class: "dex" },
        h("div", { class: "dname" }, ex.name, h("span", { class: "sub" }, catLabel(ex, style))),
        h("div", { class: "ls" }, e.sets.map(s => h("span", {}, formatSet(s, fields)))));
    }),
    h("button", { class: "btn ghost", onClick: edit }, "Edit workout"),
    h("button", { class: "btn danger", onClick: del }, "Delete workout"));
}
