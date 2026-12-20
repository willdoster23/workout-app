// Fixed lists for the app. Edit on your computer, push to GitHub, and the
// phone picks it up on its next launch or the one after.
// Workouts store these strings/ids, so renaming one doesn't rewrite old history.

export const LOCATIONS = ["Crunch Atlanta", "VWR", "Z Center", "Field", "Outside"];

export const WORKOUT_TYPES = [
  { id: "push",   label: "Push",              short: "Push",   hasFocus: true },
  { id: "pull",   label: "Pull",              short: "Pull",   hasFocus: true },
  { id: "legs",   label: "Legs",              short: "Legs",   hasFocus: true },
  { id: "sprint", label: "Sprint / Footwork", short: "Sprint", hasFocus: false },
  { id: "conditioning", label: "Conditioning", short: "Cond.",  hasFocus: false },
];

// Overall label for a Push / Pull / Legs day.
export const FOCUSES = [
  { id: "heavy",     label: "Heavy" },
  { id: "explosive", label: "Explosive" },
  { id: "eccentric", label: "Eccentric" },
];

// Every value a set can record. keypad = iOS keyboard type.
export const FIELDS = {
  weight: { unit: "lb",     keypad: "decimal" },
  reps:   { unit: "reps",   keypad: "numeric" },
  ecc:    { unit: "s down", keypad: "decimal" }, // seconds lowering to the bottom
  pause:  { unit: "s hold", keypad: "decimal" }, // seconds held at the bottom
  rest:   { unit: "s rest", keypad: "numeric" }, // seconds between sets
};

// Exercise categories. A category either lists its fields directly or has
// styles (subs) that each list fields. A lift's style is picked per workout
// entry (entry.style); exercise.sub is only an old default kept for old data.
export const CATEGORIES = [
  { id: "lift", label: "Lift", subs: [
    { id: "heavy",     label: "Heavy",     fields: ["weight", "reps"] },
    { id: "explosive", label: "Explosive", fields: ["weight", "reps"] },
    { id: "eccentric", label: "Eccentric", fields: ["weight", "reps", "ecc"] },
    { id: "pause",     label: "Pause",     fields: ["weight", "reps", "pause"] },
  ]},
  { id: "plyo",         label: "Plyometric",   fields: ["reps"] },
  { id: "mobility",     label: "Mobility",     fields: ["reps"] },
  { id: "footwork",     label: "Footwork",     fields: ["reps"] },
  { id: "conditioning", label: "Conditioning", fields: ["reps", "rest"] },
];

export function fieldsFor(exercise, style = exercise?.sub) {
  const cat = CATEGORIES.find(c => c.id === exercise?.category);
  if (!cat) return ["reps"];
  if (cat.subs) return (cat.subs.find(s => s.id === style) || cat.subs[0]).fields;
  return cat.fields;
}

/** How an entry was done: its own style, else the exercise's old default. */
export const entryStyle = (entry, exercise) => entry?.style ?? exercise?.sub ?? null;

// Defaults for syncing to GitHub. The token is entered in the app's Settings
// and never stored in code.
export const SYNC = {
  owner: "willdoster23",
  repo: "workout-data",
  path: "workouts.json",
  intervalMs: 5 * 60 * 1000,
};
