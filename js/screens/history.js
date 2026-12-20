// All past workouts, newest first, grouped by month.
import { h, fmt, workoutRow } from "../ui.js";
import * as store from "../store.js";
import { go } from "../nav.js";

export function render() {
  const rows = [];
  let month = null;
  for (const w of store.allWorkouts()) {
    const m = fmt.monthYear(w.start);
    if (m !== month) { month = m; rows.push(h("div", { class: "sect" }, m)); }
    rows.push(workoutRow(w, () => go("detail", { id: w.id, from: "history" })));
  }
  return h("div", { class: "screen" },
    h("div", { class: "bar" }, h("button", { class: "link", onClick: () => go("home") }, "‹ Home")),
    h("h1", { class: "title" }, "Past workouts"),
    rows.length ? rows : h("p", { class: "empty" }, "Nothing here yet."));
}
