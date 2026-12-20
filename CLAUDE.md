# Training Log: notes for Claude agents

A personal iPhone workout tracker. It uses plain HTML, CSS and ES modules, with **no build step, no npm and no frameworks**, and it should stay that way. It's hosted on GitHub Pages and installed to the iPhone home screen. Data lives in the phone's localStorage and syncs to a private GitHub repo (`willdoster23/workout-data`) as `workouts.json`.

**Keep usage low:** use the map below to find the 1–3 files your task needs and read only those. Don't read the whole project.

## File map
| File | What it owns |
|---|---|
| `js/config.js` | Locations, workout types, focuses (Heavy/Explosive/Eccentric), exercise categories and which set fields each one records, sync defaults |
| `js/store.js` | **All** data reads and writes (localStorage), history queries (`lastEntry`, `bestSet`), export/import |
| `js/sync.js` | GitHub Contents API upload, auto-sync triggers, status text |
| `js/ui.js` | `h()` element builder, date/time formatting, `formatSet`, `choices` grid, `workoutRow`, `confirmSheet` |
| `js/nav.js` | Router: `go(screenName, params)` |
| `js/app.js` | Entry point: registers screens, starts sync and the service worker |
| `js/screens/home.js` | Home: 7-day strip, start/resume, recent workouts, sync status |
| `js/screens/start.js` | New workout: type → focus (P/P/L only) → location |
| `js/screens/workout.js` | Live workout: timer, exercise cards, set inputs, "last time" box, end/save |
| `js/screens/picker.js` | Choose an exercise to add: search, category filter, create inline |
| `js/screens/exercise.js` | Create/edit/remove an exercise |
| `js/screens/history.js` / `detail.js` | Past workouts list / one workout |
| `js/screens/settings.js` | Sync settings, backup export/import, exercise list |
| `css/style.css` | The whole look ("Paper" theme; variables at the top) |
| `sw.js` | Offline cache (list of files) |

## Where to edit what
Find the row, then grep for the named function or class and read only that part of the file.

| To change… | Code | Look (css/style.css) |
|---|---|---|
| Week strip on home | `home.js`: the `week` block | `.week`, `.day` |
| Home buttons, recent list, sync line | `home.js`; row layout is `workoutRow` in `ui.js` | `.btn`, `.row`, `.foot` |
| Start-workout choices (type/focus/location) | `start.js`; the option lists are in `config.js` | `.grid`, `.choice` |
| Workout header / timer | `workout.js`: bottom of `render`, `tick` | `.timer`, `.end` |
| Set input boxes | `workout.js`: `setRow`; units/keyboard in `FIELDS` (`config.js`) | `.set`, `.in` |
| "Last time" / "Best" box | `workout.js`: `card`; data from `lastEntry`/`bestSet` (`store.js`); text from `formatSet` (`ui.js`) | `.last`, `.ls`, `.best` |
| What "+ Add set" does | `workout.js`: `addSet` | `.add` |
| Collapsed exercise rows | `workout.js`: `collapsed` | `.row` |
| End / save / discard | `workout.js`: `end`; what gets saved is `finishActive` (`store.js`) | `.sheet` |
| Exercise search & filter | `picker.js` | `.search`, `.filters` |
| New/edit exercise form | `exercise.js`; categories in `CATEGORIES` (`config.js`) | `.field` |
| Past workouts calendar / one workout | `history.js` (calendar, tap a day to view/add) / `detail.js` (Edit button) | `.cal`, `.day`, `.dex`, `.dname` |
| Edit / retro-add a past workout | reuses the active slot with `mode: "edit"\|"add"`: `editWorkout`, `startWorkout({date})`, `finishActive` (`store.js`); no timer in `workout.js`; its "Edit type, location, day" button opens `start.js` with `{change: true}` to change type/focus/location/day | none |
| GitHub sync | `sync.js`: `syncNow`, `startAutoSync` | none |
| Settings screen, backup | `settings.js`: `exportFile`, `picker`; `exportData`/`importData` in `store.js` | none |
| Popups / confirm dialogs | `confirmSheet` in `ui.js` | `.backdrop`, `.sheet` |
| Colors, fonts | none | `:root` variables |
| App name, icon | `index.html`, `manifest.webmanifest`, `icons/` | none |
| Offline / update behavior | `sw.js` (network first, 3 s cache fallback); auto-reload in `app.js`; "Update app" in `settings.js` | none |
| Adding a new screen | new file in `js/screens/`, register it in `app.js`, add it to `sw.js` FILES | none |

## Data model (localStorage `tl.data`, and the synced `workouts.json`)
```js
{ schema: 1, exported_at /* export/sync only */,
  exercises: [{ id, name, category: "lift|plyo|mobility|footwork|conditioning",
                sub /* legacy default style, no longer set */, created, archived? }],
  workouts:  [{ id, type: "push|pull|legs|sprint|conditioning", focus: "heavy|explosive|eccentric" | null,
                location, start, end /* ISO strings */,
                edited? /* ISO, set when a saved workout is edited */, added? /* ISO, logged retroactively; end === start, no duration shown */,
                entries: [{ exerciseId, style?: "heavy|explosive|eccentric|pause" /* lifts */, sets: [{ weight?, reps?, ecc?, pause?, rest? }] }] }] }
```
- Set fields depend on the exercise and, for lifts, the entry's style: `fieldsFor(exercise, entryStyle(entry, exercise))` in config.js. The style buttons and "last 3 times" strip are in `card` in workout.js. Units: lb, reps, seconds.
- The in-progress workout has the same shape and is stored under `tl.active` until it is saved.
- Sync settings, including the token, are stored under `tl.sync`. They're never synced and never put in code.
- **Stay backward compatible:** add fields, don't rename or remove them. If a breaking change is unavoidable, bump `schema` and migrate when store.js loads.

## Conventions
- A screen exports `render(params)` and returns an Element or `{ el, cleanup }`. Register new screens in `app.js`.
- Build the DOM with `h(tag, props, ...children)`. Don't use `innerHTML` with user text.
- Screens go through `store.js`. They never touch localStorage directly.
- **When adding a file:** add it to `FILES` in `sw.js` and bump `CACHE`.
- **Design:** "Paper" style, minimal and quiet. Georgia serif for titles, monospace for numbers, system sans for body text. One rust accent. No emoji, icon libraries, shadows, gradients (except the fab fade) or rounded "card soup". It must not look AI-generated.
- **Gym usability comes first:** big tap targets, minimal typing, one hand. Inputs need font-size ≥16px (otherwise iOS zooms in). Avoid long scrolling on the workout screen.

## Common tasks
- Add or rename a location, workout type or focus: edit `config.js` only.
- New category or set field: edit `CATEGORIES`/`FIELDS` in `config.js`, and `formatSet` in `ui.js` if it should display differently.
- Restyle: edit `css/style.css` only.
- **Test locally:** run `python -m http.server 8000` in this folder, then open http://localhost:8000 in Chrome with devtools device mode (iPhone). The service worker caches aggressively, so do a hard reload or use "Update on reload" in devtools > Application.
