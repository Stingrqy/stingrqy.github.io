/* The home page circuit board. Listens on the document, because following a
   cable can bring the board in without a page load (followCable.ts). */
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// Draw the traces in, once per visit
const board = document.getElementById("board");
if (board && !calm.matches && !sessionStorage.getItem("powered")) {
  board.classList.add("power-on");
  sessionStorage.setItem("powered", "1");
}

// Zoom into a part, then open its page
document.addEventListener("click", (event) => {
  const part = (event.target as Element).closest<HTMLAnchorElement>("a.part");
  if (!part || calm.matches || event.defaultPrevented) return;
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

  event.preventDefault();
  const board = part.closest<HTMLElement>(".board")!;
  const outer = board.getBoundingClientRect();
  const inner = part.querySelector(".art")!.getBoundingClientRect();
  const x = inner.left + inner.width / 2;
  const y = inner.top + inner.height / 2;
  board.style.transformOrigin = `${x - outer.left}px ${y - outer.top}px`;
  board.style.setProperty("--pan-x", `${innerWidth / 2 - x}px`);
  board.style.setProperty("--pan-y", `${innerHeight / 2 - y}px`);
  document.documentElement.classList.add("zooming");
  setTimeout(() => location.assign(part.href), 430);
});

// Coming back with the browser's back button zooms out again
addEventListener("pageshow", () => document.documentElement.classList.remove("zooming"));

// Start loading a page as soon as its part is pointed at
const prefetched = new Set<string>();
document.addEventListener("pointerover", (event) => {
  const part = (event.target as Element).closest<HTMLAnchorElement>("a.part");
  if (!part || prefetched.has(part.href)) return;
  prefetched.add(part.href);
  document.head.append(Object.assign(document.createElement("link"), { rel: "prefetch", href: part.href }));
});

/* Touch screens can't hover, so parts light up as they reach the middle of the
   screen. Called again when following a cable brings the board back. */
const touch = matchMedia("(hover: none) and (pointer: coarse)");
let watcher: IntersectionObserver | undefined;

export function watchParts() {
  watcher?.disconnect();
  if (!touch.matches || calm.matches) return;
  watcher = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => target.parentElement!.classList.toggle("lit", isIntersecting));
  }, { rootMargin: "-42% 0px -42% 0px" });
  document.querySelectorAll("body > main .part .art").forEach((art) => watcher!.observe(art));
}

watchParts();
