// Small, dependency-free loader for Rohi's one-page statement moment.
const mount = async (element) => {
  if (element.dataset.momentMounted === "1" || element.dataset.momentLoading === "1") return;
  const id = element.dataset.moment;
  if (id !== "word-highlight") return;
  element.dataset.momentLoading = "1";
  try {
    const cssHref = new URL(`./${id}/moment.css`, import.meta.url).href;
    if (![...document.querySelectorAll('link[rel="stylesheet"]')].some((link) => link.href === cssHref)) {
      const stylesheet = document.createElement("link");
      stylesheet.rel = "stylesheet";
      stylesheet.href = cssHref;
      const loaded = new Promise((resolve) => { stylesheet.onload = resolve; stylesheet.onerror = resolve; });
      document.head.append(stylesheet);
      await loaded;
    }
    const module = await import(`./${id}/moment.js`);
    const instance = module.default(element) || {};
    element.__rohiMoment = instance;
    element.dataset.momentMounted = "1";
  } catch (error) {
    element.dataset.momentFailed = error instanceof Error ? error.message : "Moment unavailable";
  } finally {
    delete element.dataset.momentLoading;
  }
};
export function mountAll(root = document) {
  const current = new Set(root.querySelectorAll("[data-moment]"));
  document.querySelectorAll("[data-moment-mounted='1']").forEach((element) => {
    if (!current.has(element)) {
      try { element.__rohiMoment?.destroy?.(); } catch { /* route element already removed */ }
      delete element.__rohiMoment;
      delete element.dataset.momentMounted;
    }
  });
  current.forEach((element) => { void mount(element); });
}
export function unmountAll(root = document) {
  root.querySelectorAll("[data-moment-mounted='1']").forEach((element) => {
    try { element.__rohiMoment?.destroy?.(); } catch { /* element may already be gone */ }
    delete element.__rohiMoment;
    delete element.dataset.momentMounted;
  });
}
const start = () => mountAll(document);
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
else start();
document.addEventListener("rohi:route-change", start);
