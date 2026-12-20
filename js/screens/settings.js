// Settings: GitHub sync, backup export/import, manage exercises.
import { h, catLabel, confirmSheet } from "../ui.js";
import * as store from "../store.js";
import { getSettings, saveSettings, syncNow, statusText, onStatus } from "../sync.js";
import { go } from "../nav.js";

export function render() {
  const s = getSettings();
  const owner = h("input", { class: "field", value: s.owner, autocapitalize: "off", autocomplete: "off" });
  const repo = h("input", { class: "field", value: s.repo, autocapitalize: "off", autocomplete: "off" });
  const token = h("input", { class: "field", type: "password", value: s.token, placeholder: "github_pat_…", autocomplete: "off" });
  const status = h("p", { class: "meta" }, statusText());
  const unsub = onStatus(() => { status.textContent = statusText(); });

  function saveSync() {
    saveSettings({ owner: owner.value.trim(), repo: repo.value.trim(), token: token.value.trim(), lastHash: null, lastError: null });
    syncNow({ force: true });
  }

  async function exportFile() {
    const name = `training-log-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([JSON.stringify(store.exportData(), null, 2)], name, { type: "application/json" });
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch {} return; }
    const a = h("a", { href: URL.createObjectURL(file), download: name });
    a.click();
  }

  const picker = h("input", { type: "file", accept: "application/json,.json", style: "display:none",
    onChange: async ev => {
      const f = ev.target.files[0]; if (!f) return;
      try {
        const obj = JSON.parse(await f.text());
        if (await confirmSheet({
          title: "Replace all data?", text: `This backup has ${obj.workouts?.length ?? 0} workouts. Everything on this phone will be replaced.`,
          actions: [{ label: "Replace", kind: "danger", value: true }, { label: "Cancel", value: false }],
        })) { store.importData(obj); go("home"); }
      } catch (e) {
        confirmSheet({ title: "Couldn't import", text: e.message, actions: [{ label: "OK", value: null }] });
      }
    } });

  const exercises = store.allExercises();

  const el = h("div", { class: "screen" },
    h("div", { class: "bar" }, h("button", { class: "link", onClick: () => go("home") }, "‹ Home")),
    h("h1", { class: "title" }, "Settings"),

    h("div", { class: "sect" }, "Sync to GitHub"),
    h("label", { class: "label" }, "Username"), owner,
    h("label", { class: "label" }, "Private data repo"), repo,
    h("label", { class: "label" }, "Access token"), token,
    status,
    h("button", { class: "btn primary", onClick: saveSync }, "Save and sync now"),

    h("div", { class: "sect" }, "Backup"),
    h("button", { class: "btn ghost", onClick: exportFile }, "Export backup file"),
    h("button", { class: "btn ghost", onClick: () => picker.click() }, "Import backup file"),
    picker,

    h("div", { class: "bar sect" }, h("span", {}, "Exercises"),
      h("button", { class: "link", onClick: () => go("exercise", { from: "settings" }) }, "New")),
    exercises.length
      ? exercises.map(e => h("button", { class: "row", onClick: () => go("exercise", { id: e.id, from: "settings" }) },
          h("div", {}, e.name), h("div", { class: "r" }, catLabel(e))))
      : h("p", { class: "empty" }, "No exercises yet."));

  return { el, cleanup: unsub };
}
