// Add an exercise to the current workout: search, filter by category,
// recently used first, or create a new one inline.
import { h, catLabel } from "../ui.js";
import { CATEGORIES } from "../config.js";
import * as store from "../store.js";
import { go } from "../nav.js";

export function render() {
  const w = store.getActive();
  if (!w) { queueMicrotask(() => go("home")); return h("div"); }
  const inWorkout = new Set(w.entries.map(e => e.exerciseId));
  const recent = store.recentExerciseIds();
  const rank = id => { const i = recent.indexOf(id); return i === -1 ? Infinity : i; };
  let q = "", cat = null;

  const filters = h("div", { class: "filters" });
  const list = h("div", {});

  function pick(id) { store.addToActive(id); go("workout", { open: id }); }

  function draw() {
    filters.replaceChildren(...[{ id: null, label: "All" }, ...CATEGORIES].map(c =>
      h("button", { class: c.id === cat ? "on" : "", onClick: () => { cat = c.id; draw(); } }, c.label)));

    const query = q.trim();
    const items = store.allExercises()
      .filter(e => (!query || e.name.toLowerCase().includes(query.toLowerCase())) && (!cat || e.category === cat))
      .sort((a, b) => rank(a.id) - rank(b.id) || a.name.localeCompare(b.name));

    list.replaceChildren(
      ...items.map(e => h("button", { class: "row", onClick: () => pick(e.id) },
        h("div", {}, e.name, h("div", { class: "sub" }, catLabel(e))),
        h("div", { class: "r" }, inWorkout.has(e.id) ? "added" : ""))),
      ...(query && !store.findExerciseByName(query)
        ? [h("button", { class: "row create", onClick: () => go("exercise", { name: query, from: "picker" }) }, `+ Create “${query}”`)]
        : []),
      ...(!items.length && !query ? [h("p", { class: "empty" }, "No exercises yet. Tap New to create one.")] : []));
  }
  draw();

  return h("div", { class: "screen" },
    h("div", { class: "bar" },
      h("button", { class: "link", onClick: () => go("workout") }, "‹ Back"),
      h("button", { class: "link", onClick: () => go("exercise", { from: "picker" }) }, "New")),
    h("h1", { class: "title" }, "Add exercise"),
    h("input", { class: "field search", type: "search", placeholder: "Search or type a new name",
      autocomplete: "off", onInput: ev => { q = ev.target.value; draw(); } }),
    filters,
    list);
}
