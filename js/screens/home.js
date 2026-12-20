// Home: today's date, the last 7 days, start/resume, recent workouts, sync status.
import { h, fmt, typeOf, focusLabel, workoutRow } from "../ui.js";
import * as store from "../store.js";
import { statusText, onStatus } from "../sync.js";
import { go } from "../nav.js";

export function render() {
  const all = store.allWorkouts();
  const active = store.getActive();

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const days = [...Array(7)].map((_, i) => { const d = new Date(today); d.setDate(d.getDate() - 6 + i); return d; });
  const on = d => {
    const next = new Date(d); next.setDate(next.getDate() + 1);
    return all.filter(w => { const s = new Date(w.start); return s >= d && s < next; });
  };

  const week = h("div", { class: "week" }, days.map((d, i) => {
    const ws = on(d), w = ws[0];
    return h("button", {
      class: "day" + (i === 6 ? " today" : ""),
      onClick: w ? () => (ws.length > 1 ? go("history") : go("detail", { id: w.id, from: "home" })) : null,
    },
      h("div", { class: "dw" }, d.toLocaleDateString("en-US", { weekday: "narrow" })),
      h("div", { class: "dn" }, d.getDate()),
      h("div", { class: "tag" }, w ? typeOf(w).short + (ws.length > 1 ? "+" : "") : ""),
      h("div", { class: "fo" }, w ? focusLabel(w) : ""));
  }));

  const status = h("button", { class: "foot", onClick: () => go("settings") }, statusText());
  const unsub = onStatus(() => { status.textContent = statusText(); });

  const el = h("div", { class: "screen" },
    h("div", { class: "bar" },
      h("div", { class: "eyebrow" }, fmt.dayLong(new Date())),
      h("button", { class: "link", onClick: () => go("settings") }, "Settings")),
    h("h1", { class: "title" }, "This week"),
    week,
    active
      ? h("button", { class: "btn primary", onClick: () => go("workout") }, active.mode ? "Resume editing" : "Resume workout")
      : h("button", { class: "btn primary", onClick: () => go("start") }, "Start workout"),
    h("button", { class: "btn ghost", onClick: () => go("history") }, "Past workouts"),
    h("div", { class: "sect" }, "Recent"),
    all.length
      ? all.slice(0, 4).map(w => workoutRow(w, () => go("detail", { id: w.id, from: "home" })))
      : h("p", { class: "empty" }, "No workouts yet."),
    status);

  return { el, cleanup: unsub };
}
