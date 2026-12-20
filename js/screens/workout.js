// Live workout: timer, exercises logged so far (one expanded at a time),
// set entry with last time's numbers shown as hints, add exercise, end/save.
import { h, fmt, workoutTitle, formatSet, setIsEmpty, catLabel, choices, confirmSheet } from "../ui.js";
import { FIELDS, CATEGORIES, fieldsFor, entryStyle } from "../config.js";
import * as store from "../store.js";
import { go } from "../nav.js";

let openId = null; // exerciseId of the expanded card; kept across re-renders

export function render(params = {}) {
  const w = store.getActive();
  if (!w) { queueMicrotask(() => go("home")); return h("div"); }
  if (params.open) openId = params.open;
  if (!w.entries.some(e => e.exerciseId === openId)) openId = w.entries.at(-1)?.exerciseId ?? null;

  const mode = w.mode; // "edit" | "add" when changing a past day; no timer then
  const save = () => store.saveActive(w);
  const elapsed = () => fmt.clock(Date.now() - new Date(w.start));
  const timer = h("div", { class: "timer" }, mode ? fmt.dayShort(w.start) : elapsed());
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
      h("div", {}, ex.name, h("div", { class: "sub" }, catLabel(ex, entryStyle(e, ex)))),
      h("div", { class: "r" }, n ? `${n} set${n > 1 ? "s" : ""}` : "—"));
  }

  function card(e) {
    const ex = store.getExercise(e.exerciseId);
    const recent = store.recentEntries(ex.id, w.start, 3);
    const prev = recent[0];
    const styles = CATEGORIES.find(c => c.id === ex.category)?.subs;
    // Lifts: default to how it was done last time, then pick with the buttons.
    if (styles && !e.style) { e.style = entryStyle(prev?.entry, ex) || styles[0].id; save(); }
    const fields = fieldsFor(ex, e.style);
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
        h("div", {}, h("div", { class: "name" }, ex.name), h("span", { class: "chip" }, catLabel(ex, e.style))),
        h("button", { class: "link", onClick: remove }, "Remove")),
      styles ? h("div", { class: "styles" }, choices(styles, e.style, sid => { e.style = sid; save(); drawList(); }, 4)) : null,
      h("div", { class: "last" },
        recent.length ? h("div", { class: "hist" }, recent.map(({ workout, entry }, i) => {
          const st = entryStyle(entry, ex);
          const how = styles?.find(s => s.id === st)?.label;
          return h("div", {},
            h("div", { class: "l" }, [i ? `${i + 1} times ago` : "Last time", fmt.dayShort(workout.start), how].filter(Boolean).join(" · ")
              + (recent.length > 1 ? `  ${i + 1}/${recent.length}` : "")),
            h("div", { class: "ls" }, entry.sets.map(s => h("span", {}, formatSet(s, fieldsFor(ex, st))))));
        })) : h("div", { class: "l" }, "First time logging this"),
        best ? h("div", { class: "best" }, `Best ${formatSet(best, fields)} · ${fmt.dayShort(best.date)}`) : null),
      rows,
      h("button", { class: "add", onClick: addSet }, "+ Add set"));
  }

  async function end() {
    const ed = mode === "edit";
    const choice = await confirmSheet({
      title: ed ? "Save changes?" : mode ? "Save workout?" : "End workout?",
      text: `${mode ? fmt.dayShort(w.start) : elapsed()} · ${w.entries.length} exercise${w.entries.length === 1 ? "" : "s"}`,
      actions: [
        { label: ed ? "Save changes" : "Save workout", kind: "primary", value: "save" },
        { label: mode ? "Keep editing" : "Keep going", value: null },
        { label: ed ? "Discard changes" : "Discard workout", kind: "danger", value: "discard" },
      ],
    });
    const after = () => (mode ? go("detail", { id: w.id, from: "history" }) : go("home"));
    if (choice === "save") { store.finishActive(); after(); }
    if (choice === "discard" && await confirmSheet({
      title: ed ? "Discard changes?" : "Discard this workout?",
      text: ed ? "The saved workout stays as it was." : "Nothing from this session will be saved.",
      actions: [{ label: "Discard", kind: "danger", value: true }, { label: "Cancel", value: false }],
    })) { store.discardActive(); ed ? after() : go(mode ? "history" : "home"); }
  }

  drawList();
  const tick = mode ? null : setInterval(() => { timer.textContent = elapsed(); }, 1000);

  const el = h("div", { class: "screen" },
    h("div", { class: "bar" },
      mode
        ? h("button", { class: "link", onClick: () => go("start", { change: true }) }, `${workoutTitle(w)} · ${w.location} ›`)
        : h("div", { class: "eyebrow" }, `${workoutTitle(w)} · ${w.location}`),
      h("button", { class: "end", onClick: end }, mode ? "Done" : "End")),
    timer,
    h("div", { class: "eyebrow" }, mode === "edit" ? "Editing saved workout" : mode ? "Adding a past workout" : `Started ${fmt.time(w.start)}`),
    list,
    h("div", { class: "fab" }, h("button", { class: "btn primary", onClick: () => go("picker") }, "+ Exercise")));

  return { el, cleanup: () => clearInterval(tick) };
}
