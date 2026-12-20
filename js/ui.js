// Shared UI helpers: element builder, formatting, and small reusable pieces.
import { WORKOUT_TYPES, FOCUSES, CATEGORIES } from "./config.js";
export { setIsEmpty } from "./store.js";

/** h("button", { class: "btn", onClick: fn }, "Text", childEl, [more]) */
export function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (k === "class") el.className = v;
    else if (k === "value") el.value = v;
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const c of kids.flat(Infinity)) if (c != null && c !== false) el.append(c instanceof Node ? c : String(c));
  return el;
}

const L = "en-US";
const pad = n => String(n).padStart(2, "0");
export const fmt = {
  dayLong:   d => new Date(d).toLocaleDateString(L, { weekday: "long", month: "short", day: "numeric" }),
  dayShort:  d => new Date(d).toLocaleDateString(L, { weekday: "short", month: "short", day: "numeric" }),
  monthYear: d => new Date(d).toLocaleDateString(L, { month: "long", year: "numeric" }),
  time:      d => new Date(d).toLocaleTimeString(L, { hour: "numeric", minute: "2-digit" }),
  duration(ms) {
    const m = Math.max(0, Math.round(ms / 60000));
    return m < 60 ? `${m}m` : `${Math.floor(m / 60)}h ${pad(m % 60)}m`;
  },
  clock(ms) {
    const s = Math.max(0, Math.floor(ms / 1000));
    const hh = Math.floor(s / 3600), mm = Math.floor((s % 3600) / 60), ss = s % 60;
    return hh ? `${hh}:${pad(mm)}:${pad(ss)}` : `${pad(mm)}:${pad(ss)}`;
  },
};

export const typeOf = w => WORKOUT_TYPES.find(t => t.id === w.type) || { label: w.type, short: w.type };
export const focusLabel = w => FOCUSES.find(f => f.id === w.focus)?.label || "";
/** "Push · Heavy" */
export const workoutTitle = w => [typeOf(w).label, focusLabel(w)].filter(Boolean).join(" · ");

/** "Lift · Eccentric", "Plyometric". Pass a style to show how it was done. */
export function catLabel(ex, style) {
  const cat = CATEGORIES.find(c => c.id === ex?.category);
  if (!cat) return "";
  const sub = cat.subs?.find(s => s.id === style);
  return sub ? `${cat.label} · ${sub.label}` : cat.label;
}

/** One set as text: "185×8", "185×8 · 3s down", "10 reps · 60s rest" */
export function formatSet(s, fields) {
  const v = f => s[f] ?? "–";
  let out = fields.includes("weight") ? `${v("weight")}×${v("reps")}` : `${v("reps")} reps`;
  if (fields.includes("ecc")) out += ` · ${v("ecc")}s down`;
  if (fields.includes("pause")) out += ` · ${v("pause")}s hold`;
  if (fields.includes("rest")) out += ` · ${v("rest")}s rest`;
  return out;
}

/** Grid of tap-to-select buttons. options: [{ id, label }] */
export function choices(options, selected, onPick, cols = 2) {
  return h("div", { class: "grid", style: `grid-template-columns:repeat(${cols},minmax(0,1fr))` },
    options.map(o => h("button", { class: "choice" + (o.id === selected ? " on" : ""), onClick: () => onPick(o.id) }, o.label)));
}

/** A saved workout as a tappable list row. */
export function workoutRow(w, onClick) {
  return h("button", { class: "row", onClick },
    h("div", {}, workoutTitle(w), h("div", { class: "sub" }, `${w.location} · ${fmt.dayShort(w.start)}`)),
    h("div", { class: "r" }, w.added ? "added" : fmt.duration(new Date(w.end) - new Date(w.start)) + (w.edited ? " · edited" : "")));
}

/** Past workouts can't be edited or added while a live workout is open (both use the active slot). */
export const busySheet = () => confirmSheet({
  title: "A workout is in progress", text: "Finish or discard it first, then change past workouts.",
  actions: [{ label: "OK", value: null }],
});

/** Bottom sheet with buttons. Resolves with the tapped action's value (null if dismissed).
 *  actions: [{ label, kind: "primary" | "ghost" | "danger", value }] */
export function confirmSheet({ title, text, actions }) {
  return new Promise(resolve => {
    const close = v => { backdrop.remove(); resolve(v); };
    const backdrop = h("div", { class: "backdrop", onClick: ev => { if (ev.target === backdrop) close(null); } },
      h("div", { class: "sheet" },
        h("h2", {}, title),
        text ? h("p", {}, text) : null,
        actions.map(a => h("button", { class: `btn ${a.kind || "ghost"}`, onClick: () => close(a.value) }, a.label))));
    document.body.append(backdrop);
  });
}
