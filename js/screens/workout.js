// Live workout: timer, exercises logged so far (one expanded at a time),
// set entry with last time's numbers shown as hints, add exercise, end/save.
import { h, fmt, workoutTitle, formatSet, setIsEmpty, catLabel, confirmSheet } from "../ui.js";
import { FIELDS, fieldsFor } from "../config.js";
import * as store from "../store.js";
import { go } from "../nav.js";

let openId = null; // exerciseId of the expanded card; kept across re-renders

export function render(params = {}) {
  const w = store.getActive();
  if (!w) { queueMicrotask(() => go("home")); return h("div"); }
  if (params.open) openId = params.open;
  if (!w.entries.some(e => e.exerciseId === openId)) openId = w.entries.at(-1)?.exerciseId ?? null;

  const save = () => store.saveActive(w);
  const elapsed = () => fmt.clock(Date.now() - new Date(w.start));
  const timer = h("div", { class: "timer" }, elapsed());
  const list = h("div", { class: "entries" });

  function drawList() {
    list.replaceChildren(...(w.entries.length
      ? w.entries.map(e => (e.exerciseId === openId ? card(e) : collapsed(e)))
      : [h("p", { class: "empty" }, "Tap + Exercise to log your first one.")]));
  }

  function collapsed(e) {
    const ex = store.getExercise(e.exerciseId);
    const n = e.sets.filter(s => !setIsEmpty(s)).length;
    return h("button", { class: "row", onClick: () => { openId = e.exerciseId; drawList(); } },
      h("div", {}, ex.name, h("div", { class: "sub" }, catLabel(ex))),
      h("div", { class: "r" }, n ? `${n} set${n > 1 ? "s" : ""}` : "—"));
  }

  function card(e) {
    const ex = store.getExercise(e.exerciseId);
    const fields = fieldsFor(ex);
    const prev = store.lastEntry(ex.id, w.start);
    const best = fields.includes("weight") ? store.bestSet(ex.id) : null;
    const cols = `18px repeat(${fields.length},minmax(0,1fr)) 26px`;
    const rows = h("div", { class: "sets" });

    function setRow(s, i) {
      const hint = prev ? prev.entry.sets[i] || prev.entry.sets.at(-1) : {};
      return h("div", { class: "set", style: `grid-template-columns:${cols}` },
        h("span", { class: "n" }, i + 1),
        fields.map(f => h("label", { class: "in" },
          h("input", {
            inputmode: FIELDS[f].keypad, value: s[f] ?? "", placeholder: hint[f] ?? "",
            onInput: ev => { const v = parseFloat(ev.target.value); s[f] = Number.isFinite(v) ? v : null; save(); },
          }),
          h("small", {}, FIELDS[f].unit))),
        h("button", { class: "x", "aria-label": "Remove set", onClick: () => { e.sets.splice(i, 1); save(); drawSets(); } }, "×"));
    }
    function drawSets() { rows.replaceChildren(...e.sets.map(setRow)); }
    drawSets();

    // New set copies the previous one so you usually only change one number.
    function addSet() {
      const base = e.sets.at(-1);
      const copy = base && !setIsEmpty(base);
      e.sets.push(copy ? { ...base } : {});
      save(); drawSets();
      if (!copy) rows.lastChild.querySelector("input").focus();
    }

    async function remove() {
      const hasData = e.sets.some(s => !setIsEmpty(s));
      if (hasData && !(await confirmSheet({
        title: `Remove ${ex.name}?`, text: "Sets you entered for it in this workout will be lost.",
        actions: [{ label: "Remove", kind: "danger", value: true }, { label: "Cancel", value: false }],
      }))) return;
      w.entries = w.entries.filter(x => x !== e);
      save(); drawList();
    }

    return h("div", { class: "ex" },
      h("div", { class: "head" },
        h("div", {}, h("div", { class: "name" }, ex.name), h("span", { class: "chip" }, catLabel(ex))),
        h("button", { class: "link", onClick: remove }, "Remove")),
      h("div", { class: "last" },
        h("div", { class: "l" }, prev ? `Last time · ${fmt.dayShort(prev.workout.start)}` : "First time logging this"),
        prev ? h("div", { class: "ls" }, prev.entry.sets.map(s => h("span", {}, formatSet(s, fields)))) : null,
        best ? h("div", { class: "best" }, `Best ${formatSet(best, fields)} · ${fmt.dayShort(best.date)}`) : null),
      rows,
      h("button", { class: "add", onClick: addSet }, "+ Add set"));
  }

  async function end() {
    const choice = await confirmSheet({
      title: "End workout?",
      text: `${elapsed()} · ${w.entries.length} exercise${w.entries.length === 1 ? "" : "s"}`,
      actions: [
        { label: "Save workout", kind: "primary", value: "save" },
        { label: "Keep going", value: null },
        { label: "Discard workout", kind: "danger", value: "discard" },
      ],
    });
    if (choice === "save") { store.finishActive(); go("home"); }
    if (choice === "discard" && await confirmSheet({
      title: "Discard this workout?", text: "Nothing from this session will be saved.",
      actions: [{ label: "Discard", kind: "danger", value: true }, { label: "Cancel", value: false }],
    })) { store.discardActive(); go("home"); }
  }

  drawList();
  const tick = setInterval(() => { timer.textContent = elapsed(); }, 1000);

  const el = h("div", { class: "screen" },
    h("div", { class: "bar" },
      h("div", { class: "eyebrow" }, `${workoutTitle(w)} · ${w.location}`),
      h("button", { class: "end", onClick: end }, "End")),
    timer,
    h("div", { class: "eyebrow" }, `Started ${fmt.time(w.start)}`),
    list,
    h("div", { class: "fab" }, h("button", { class: "btn primary", onClick: () => go("picker") }, "+ Exercise")));

  return { el, cleanup: () => clearInterval(tick) };
}
