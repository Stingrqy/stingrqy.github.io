import { flight, plot, readout, top } from "./flight";

/* The home page circuit board. Listens on the document, because following a
   cable can bring the board in without a page load (followCable.ts). */
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// Draw the traces in, once per visit
const board = document.getElementById("board");
if (board && !calm.matches && !sessionStorage.getItem("powered")) {
  board.classList.add("power-on");
  sessionStorage.setItem("powered", "1");
}

/* Text settings and fonts differ between phones, so shrink the main chip's text
   until it fits. Watching the text as well catches a font that loads late. */
const fitter = new ResizeObserver((entries) => {
  new Set(entries.map(({ target }) => target.closest<HTMLElement>(".chip"))).forEach((chip) => chip && fitChip(chip));
});

function fitChip(chip: HTMLElement) {
  if (!chip.clientHeight) return;
  const fits = () => {
    const style = getComputedStyle(chip);
    const room = chip.clientHeight - 2 * parseFloat(style.paddingTop);
    const text = chip.lastElementChild!.getBoundingClientRect().bottom - chip.firstElementChild!.getBoundingClientRect().top;
    return text <= room + 1 && [...chip.children].every((line) => line.scrollWidth <= line.clientWidth + 1);
  };
  let fit = 1;
  chip.style.setProperty("--fit", "1");
  while (!fits() && fit > 0.4) {
    fit -= 0.02;
    chip.style.setProperty("--fit", fit.toFixed(2));
  }
}

export function watchChip(scope: ParentNode = document) {
  scope.querySelectorAll(".chip, .chip > *").forEach((element) => fitter.observe(element));
}

watchChip();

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

/* The telemetry screen replays its flight for as long as it is pointed at */
const ACTIVE = ":is(:hover, :focus-visible, .lit)";
const FLIGHT_MS = 2800;
const HOLD_MS = 1000;
const flying = new WeakSet<Element>();

function fly(part: Element) {
  if (calm.matches || flying.has(part)) return;
  flying.add(part);

  const line = part.querySelector(".flown")!;
  const rocket = part.querySelector(".rocket")!;
  const show = (at: number, flown: number) => {
    line.setAttribute("points", plot.slice(0, flown + 1).join(" "));
    rocket.setAttribute("cx", `${plot[at][0]}`);
    rocket.setAttribute("cy", `${plot[at][1]}`);
    Object.entries(readout(flight[at])).forEach(([name, value]) => {
      part.querySelector(`[data-read="${name}"]`)!.textContent = value;
    });
  };

  let start: number | undefined;
  const frame = (now: number) => {
    if (!part.isConnected || !part.matches(ACTIVE)) {
      flying.delete(part);
      show(top, plot.length - 1);
      return;
    }
    start ??= now;
    const at = Math.min(1, ((now - start) % (FLIGHT_MS + HOLD_MS)) / FLIGHT_MS);
    const i = Math.round(at * (plot.length - 1));
    show(i, i);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

["pointerover", "focusin"].forEach((type) => document.addEventListener(type, (event) => {
  const screen = (event.target as Element).closest(".part-screen");
  if (screen?.matches(ACTIVE)) fly(screen);
}));

/* Touch screens can't hover, so parts light up as they reach the middle of the
   screen. Called again when following a cable brings the board back. */
const touch = matchMedia("(hover: none) and (pointer: coarse)");
let watcher: IntersectionObserver | undefined;

export function watchParts() {
  watcher?.disconnect();
  if (!touch.matches || calm.matches) return;
  watcher = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting }) => {
      const part = target.parentElement!;
      part.classList.toggle("lit", isIntersecting);
      if (isIntersecting && part.matches(".part-screen")) fly(part);
    });
  }, { rootMargin: "-42% 0px -42% 0px" });
  document.querySelectorAll("body > main .part .art").forEach((art) => watcher!.observe(art));
}

watchParts();
