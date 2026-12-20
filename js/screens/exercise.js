// Create or edit an exercise: name and category. Lift style is picked per workout.
// params: { id? (edit), name? (prefill), from: "picker" | "settings" }
import { h, choices, confirmSheet } from "../ui.js";
import { CATEGORIES } from "../config.js";
import * as store from "../store.js";
import { go } from "../nav.js";

export function render({ id, name = "", from = "settings" } = {}) {
  const existing = id ? store.getExercise(id) : null;
  const st = { name: existing?.name ?? name, category: existing?.category ?? null, sub: existing?.sub ?? null };
  const back = () => go(from === "picker" ? "picker" : "settings");

  const nameInput = h("input", { class: "field", value: st.name, placeholder: "e.g. Bench Press",
    autocapitalize: "words", autocomplete: "off", onInput: ev => { st.name = ev.target.value; } });
  const dynamic = h("div", {});
  const err = h("p", { class: "err" });

  function draw() {
    dynamic.replaceChildren(...[
      h("div", { class: "sect" }, "Category"),
      choices(CATEGORIES, st.category, cid => { st.category = cid; draw(); }, 2)]);
  }
  draw();

  function save() {
    const nm = st.name.trim();
    const cat = CATEGORIES.find(c => c.id === st.category);
    const dupe = store.findExerciseByName(nm);
    err.textContent =
      !nm ? "Give it a name." :
      dupe && dupe.id !== id ? "You already have an exercise with that name." :
      !cat ? "Pick a category." : "";
    if (err.textContent) return;
    const saved = store.saveExercise({ ...(id ? { id } : {}), name: nm, category: st.category, sub: cat.subs && st.category === existing?.category ? st.sub : null });
    if (from === "picker") { store.addToActive(saved.id); go("workout", { open: saved.id }); }
    else go("settings");
  }

  async function archive() {
    if (await confirmSheet({
      title: `Remove ${existing.name}?`, text: "It disappears from the exercise list. Past workouts keep it.",
      actions: [{ label: "Remove", kind: "danger", value: true }, { label: "Cancel", value: false }],
    })) { store.archiveExercise(id); go("settings"); }
  }

  return h("div", { class: "screen" },
    h("div", { class: "bar" }, h("button", { class: "link", onClick: back }, "‹ Back")),
    h("h1", { class: "title" }, existing ? "Edit exercise" : "New exercise"),
    h("div", { class: "sect" }, "Name"),
    nameInput,
    dynamic,
    err,
    existing ? h("button", { class: "btn danger", onClick: archive }, "Remove exercise") : null,
    h("div", { class: "fab" }, h("button", { class: "btn primary", onClick: save }, from === "picker" ? "Save and add" : "Save")));
}
