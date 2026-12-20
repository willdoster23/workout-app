// Entry point: registers screens, opens the first one, starts sync and offline support.
import { register, go } from "./nav.js";
import * as store from "./store.js";
import { startAutoSync } from "./sync.js";
import * as home from "./screens/home.js";
import * as start from "./screens/start.js";
import * as workout from "./screens/workout.js";
import * as picker from "./screens/picker.js";
import * as exercise from "./screens/exercise.js";
import * as history from "./screens/history.js";
import * as detail from "./screens/detail.js";
import * as settings from "./screens/settings.js";

Object.entries({ home, start, workout, picker, exercise, history, detail, settings })
  .forEach(([name, mod]) => register(name, mod));

go(store.getActive() ? "workout" : "home");
startAutoSync();

navigator.storage?.persist?.();
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(reg => {
    document.addEventListener("visibilitychange", () => { if (!document.hidden) reg.update(); });
  }).catch(() => {});
  // A new version took over: reload once so it shows now (the active workout is saved, so nothing is lost).
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (hadController) location.reload(); });
}
