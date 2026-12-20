// Past workouts as a calendar, newest month first, back to the first logged day.
// Tap a day to open its workouts or add one you forgot to log.
import { h, fmt, typeOf, focusLabel, workoutTitle, confirmSheet, busySheet } from "../ui.js";
import * as store from "../store.js";
import { go } from "../nav.js";

const CAL_START = new Date(2026, 11, 19); // Dec 19, 2026: the calendar never starts later than this

export function render() {
  const all = store.allWorkouts();
  const today = new Date(); today.setHours(0, 0, 0, 0);
  // Starts at the first logged workout, or CAL_START if that is earlier.
  let first = all.length ? new Date(all.at(-1).start) : new Date(today); first.setHours(0, 0, 0, 0);
  if (CAL_START < first) first = CAL_START;
  const byDay = new Map();
  for (const w of [...all].reverse()) {
    const k = new Date(w.start).toDateString();
    if (!byDay.has(k)) byDay.set(k, []);
    byDay.get(k).push(w);
  }

  async function pick(d, ws) {
    const v = await confirmSheet({
      title: fmt.dayLong(d), text: ws.length ? null : "Nothing logged this day.",
      actions: [
        ...ws.map(w => ({ label: workoutTitle(w), value: w.id })),
        { label: "Add a workout", kind: ws.length ? "ghost" : "primary", value: "add" },
      ],
    });
    if (v === "add") { if (store.getActive()) return busySheet(); go("start", { date: +d }); }
    else if (v) go("detail", { id: v, from: "history" });
  }

  function month(m) {
    const n = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
    const cells = [...Array(m.getDay())].map(() => h("div"));
    for (let i = 1; i <= n; i++) {
      const d = new Date(m.getFullYear(), m.getMonth(), i);
      const ws = byDay.get(d.toDateString()) || [], w = ws[0];
      const off = d > today; // any past day in a shown month can be tapped
      cells.push(h("button", {
        class: "day" + (+d === +today ? " today" : "") + (off ? " off" : ""),
        disabled: off, onClick: off ? null : () => pick(d, ws),
      },
        h("div", { class: "dn" }, i),
        h("div", { class: "tag" }, w ? typeOf(w).short + (ws.length > 1 ? "+" : "") : ""),
        h("div", { class: "fo" }, w ? focusLabel(w) : "")));
    }
    return [
      h("div", { class: "sect" }, fmt.monthYear(m)),
      h("div", { class: "week cal" }, "SMTWTFS".split("").map(c => h("div", { class: "cw" }, c)), cells),
    ];
  }

  const months = [];
  const stop = new Date(first.getFullYear(), first.getMonth(), 1);
  for (let m = new Date(today.getFullYear(), today.getMonth(), 1); m >= stop; m = new Date(m.getFullYear(), m.getMonth() - 1, 1))
    months.push(month(m));

  return h("div", { class: "screen" },
    h("div", { class: "bar" }, h("button", { class: "link", onClick: () => go("home") }, "‹ Home")),
    h("h1", { class: "title" }, "Past workouts"),
    h("p", { class: "meta" }, "Tap a day to see, edit or add a workout."),
    months);
}
