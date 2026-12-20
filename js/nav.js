// Tiny router. Screens are registered in app.js; any module can call go().
// A screen's render(params) returns an Element, or { el, cleanup }.
const screens = {};
let cleanup = null;

export function register(name, mod) { screens[name] = mod; }

export function go(name, params = {}) {
  if (cleanup) { cleanup(); cleanup = null; }
  const out = screens[name].render(params);
  const el = out instanceof Node ? out : out.el;
  cleanup = out instanceof Node ? null : out.cleanup || null;
  document.getElementById("app").replaceChildren(el);
  window.scrollTo(0, 0);
}
