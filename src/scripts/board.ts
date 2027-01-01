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

/* The phone board's hidden traces. They run under the slot and the buttons, down the
   gap beside each label, and then at 45 degrees to the cable. The labels and cables are
   spaced in pixels, so the routes are measured. */
const TRACE_PITCH = 4.5;
const LABEL_GAP = 7;

function routeInnerLayer(layer: Element) {
  const board = layer.closest(".board")!;
  const origin = layer.getBoundingClientRect();
  if (!origin.width) return;
  const box = (element: Element | Range) => {
    const { left, right, top, bottom } = element.getBoundingClientRect();
    return { left: left - origin.left, right: right - origin.left, top: top - origin.top, bottom: bottom - origin.top };
  };
  const centers = (selector: string) => [...board.querySelectorAll(selector)].map((via) => {
    const { left, right, top, bottom } = box(via);
    return { x: (left + right) / 2, y: (top + bottom) / 2 };
  });
  const slot = box(board.querySelector(".slot")!);
  const labels = [...board.querySelectorAll(".leads strong")].map((label) => {
    const text = document.createRange();
    text.selectNodeContents(label);
    return box(text);
  });

  // Projects and Resume share one gap, About and Contact the other
  ["projects", "resume", "about", "contact"].forEach((name, at) => {
    const starts = centers(`.drop[data-net="${name}"] .hole`);
    const ends = centers(`.leads [data-part="${name}"] .ends .hole`);
    const label = labels[at];
    const onRight = at % 2 === 0; // which side of its label the pair passes
    const room = onRight ? labels[at + 1].left - label.right : label.left - labels[at - 1].right;
    const gap = Math.min(LABEL_GAP, (room - TRACE_PITCH) / 2);

    const lanes = [0, 1].map((i) => (onRight ? label.right + gap + i * TRACE_PITCH : label.left - gap - (1 - i) * TRACE_PITCH));
    const across = lanes.map((x, i) => Math.abs(ends[i].x - x));
    // The outer trace turns a little later, which keeps the pair evenly spaced
    const later = [0, 1].map((i) => ((i === 1) === onRight ? TRACE_PITCH * Math.tan(Math.PI / 8) : 0));
    const turn = Math.min(label.bottom, ends[0].y - 3 - Math.max(across[0] + later[0], across[1] + later[1]));

    layer.querySelectorAll(`[data-net="${name}"] path`).forEach((path, i) => {
      const [start, end, lane, y] = [starts[i], ends[i], lanes[i], turn + later[i]];
      // Moves sideways under the slot, where it can't be seen
      const hidden = slot.top + 60;
      const shift = Math.abs(lane - start.x);
      path.setAttribute("d", `M${start.x} ${start.y}V${hidden}L${lane} ${hidden + shift}V${y}L${end.x} ${y + across[i]}V${end.y}`);
    });
  });
}

const router = new ResizeObserver((entries) => entries.forEach(({ target }) => routeInnerLayer(target)));
export function watchInnerLayer(scope: ParentNode = document) {
  scope.querySelectorAll(".inner-layer").forEach((layer) => router.observe(layer));
}

watchChip();
watchInnerLayer();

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

/* The phone board's reel: arrows or a swipe go from one project to the next. The
   chip sends data to the demux, which switches to that project's line. */
const SEND_MS = 280;
const heading = new WeakMap<Element, number>(); // where the arrows are taking a reel
const switching = new WeakMap<Element, number>();

const slides = (reel: Element) => [...reel.querySelectorAll<HTMLElement>(".part")];
const shown = (reel: Element) => Math.round(reel.scrollLeft / reel.clientWidth) || 0;

function send(scope: Element, lines: string, delay = 0) {
  scope.querySelectorAll(`${lines} .pulse`).forEach((pulse) => pulse.animate([
    { opacity: 1, strokeDasharray: "0.35 1.5", strokeDashoffset: 0.35 },
    { opacity: 1, strokeDasharray: "0.35 1.5", strokeDashoffset: -1 },
  ], { duration: SEND_MS, delay }));
}

/* Runs the data through the demux, and calls `then` once it has switched */
function switchTo(reel: Element, to: number, then?: () => void) {
  const board = reel.closest<HTMLElement>(".board")!;
  clearTimeout(switching.get(board));
  const change = () => {
    board.dataset.slide = `${to}`;
    board.querySelectorAll(".dots i").forEach((dot, i) => dot.classList.toggle("on", i === to));
    // Keeps the keyboard out of the slides that are out of view
    slides(reel).forEach((slide, i) => slide.toggleAttribute("inert", reel.clientWidth > 0 && i !== to));
    then?.();
  };
  if (calm.matches || (board.dataset.slide === `${to}` && !then)) return change();
  send(board, ".demux-in");
  send(board, `.demux-line[data-line="${to}"]`, SEND_MS);
  switching.set(board, window.setTimeout(change, SEND_MS));
}

document.addEventListener("click", (event) => {
  const arrow = (event.target as Element).closest<HTMLElement>(".reel-nav button");
  if (!arrow) return;
  const reel = arrow.closest(".board")!.querySelector(".reel")!;
  const count = slides(reel).length;
  const to = ((heading.get(reel) ?? shown(reel)) + Number(arrow.dataset.step) + count) % count;
  heading.set(reel, to);
  switchTo(reel, to, () => {
    reel.scrollTo({ left: to * reel.clientWidth, behavior: calm.matches ? "instant" : "smooth" });
  });
});

// A finger on the reel takes over from the arrows
document.addEventListener("touchstart", (event) => {
  const reel = (event.target as Element).closest(".reel");
  if (reel) heading.delete(reel);
}, { passive: true });

// Scrolling doesn't bubble, so listen on the way down
document.addEventListener("scroll", ({ target: reel }) => {
  if (!(reel instanceof Element) || !reel.matches(".reel")) return;
  const to = heading.get(reel);
  if (to === undefined) {
    const at = shown(reel);
    if (reel.closest<HTMLElement>(".board")!.dataset.slide !== `${at}`) switchTo(reel, at);
  } else if (Math.abs(reel.scrollLeft - to * reel.clientWidth) < 2) {
    heading.delete(reel);
  }
}, { capture: true, passive: true });

/* Puts reels back on the project they were showing. They lose their scroll position
   when the window changes size or the board is taken off the page. */
export function restoreSlides(scope: ParentNode) {
  scope.querySelectorAll<HTMLElement>(".reel").forEach((reel) => {
    const at = Number(reel.closest<HTMLElement>(".board")!.dataset.slide);
    heading.delete(reel);
    reel.scrollTo({ left: at * reel.clientWidth, behavior: "instant" });
    switchTo(reel, at);
  });
}
const markSlides = () => restoreSlides(document.querySelector("body > main")!);
addEventListener("resize", markSlides);

/* On the phone board, the project in the slot lights up once most of it is on
   screen. The big board uses hover instead, except on touch screens, where parts
   light up as they reach the middle. Called again when following a cable brings
   the board back. */
const phoneBoard = matchMedia("(max-width: 900px)");
const touch = matchMedia("(hover: none) and (pointer: coarse)");
let watcher: IntersectionObserver | undefined;

export function watchParts() {
  markSlides();
  watcher?.disconnect();
  document.querySelectorAll("body > main .part.lit").forEach((part) => part.classList.remove("lit"));
  if (calm.matches || !(phoneBoard.matches || touch.matches)) return;
  const enough = phoneBoard.matches ? 0.7 : 0;
  watcher = new IntersectionObserver((entries) => {
    entries.forEach(({ target, isIntersecting, intersectionRatio }) => {
      const part = target.parentElement!;
      const lit = isIntersecting && intersectionRatio >= enough;
      part.classList.toggle("lit", lit);
      if (lit && part.matches(".part-screen")) fly(part);
    });
  }, phoneBoard.matches ? { threshold: [0, enough] } : { rootMargin: "-42% 0px -42% 0px" });
  document.querySelectorAll("body > main .part .art").forEach((art) => watcher!.observe(art));
}

watchParts();
[phoneBoard, touch].forEach((query) => query.addEventListener("change", watchParts));
