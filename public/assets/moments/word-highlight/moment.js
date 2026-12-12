// Original Rohi statement highlight: words settle into ink as the statement reaches the reading line.
export const phone = true;

export default function mount(root) {
  const text = root.querySelector(".rohi-moment-copy");
  if (!text) return {};

  const accessibleText = text.textContent.replace(/\s+/g, " ").trim();
  text.setAttribute("aria-label", accessibleText);

  const words = [];
  const walker = document.createTreeWalker(text, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);

  for (const node of nodes) {
    const parts = node.textContent.split(/(\s+)/);
    const fragment = document.createDocumentFragment();
    for (const part of parts) {
      if (!part) continue;
      if (/^\s+$/.test(part)) {
        fragment.append(document.createTextNode(part));
      } else {
        const span = document.createElement("span");
        span.className = "rohi-moment-word";
        span.textContent = part;
        span.setAttribute("aria-hidden", "true");
        fragment.append(span);
        words.push(span);
      }
    }
    node.parentNode?.replaceChild(fragment, node);
  }

  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const paint = () => words.forEach((word) => word.classList.add("is-on"));
  if (reduced || words.length === 0) {
    paint();
    return {};
  }

  let frame = 0;
  const update = () => {
    frame = 0;
    const rect = text.getBoundingClientRect();
    const start = window.innerHeight * 0.82;
    const end = window.innerHeight * 0.42;
    const progress = Math.max(0, Math.min(1, (start - rect.top) / Math.max(1, rect.height + start - end)));
    const count = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
      ? words.length
      : Math.round(progress * words.length);
    words.forEach((word, index) => word.classList.toggle("is-on", index < count));
  };
  const requestUpdate = () => {
    if (!frame) frame = window.requestAnimationFrame(update);
  };

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", requestUpdate);
  requestUpdate();

  return {
    destroy() {
      window.removeEventListener("scroll", requestUpdate);
      window.removeEventListener("resize", requestUpdate);
      if (frame) window.cancelAnimationFrame(frame);
    },
  };
}
