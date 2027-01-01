/*
  Moving between the home board and a page follows the cable that joins them.
  The next page is laid out beyond the edge of this one, both slide together so
  the cable stays in one piece, and then the next page takes this one's place
  without a reload, which would show as a blink.
*/
import { restoreSlides, watchChip, watchInnerLayer, watchParts } from "./board";
import { restoreMeadow, watchHoles } from "./meadow";

const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

const FADE = 400; // matches the --fade transition in global.css

// The CAN pair repeats every 64 units after its first 58 (Cable.astro)
const TWIST_START = 58;
const TWIST_LENGTH = 64;

// The USB plugs take up part of their cable, so it gets this much extra
const USB_EXTRA = 280;

const pages = new Map<string, Promise<string>>();

function load(url: string) {
  if (!pages.has(url)) {
    pages.set(url, fetch(url).then((response) => {
      if (!response.ok) throw new Error(response.statusText);
      return response.text();
    }));
  }
  return pages.get(url)!;
}

/* Where a cable is soldered, in window coordinates, and the size it is drawn at */
function findCable(scope: ParentNode, name: string) {
  const { left, top, width } = scope.querySelector(`[data-cable="${name}"]`)!.getBoundingClientRect();
  return { x: left + width / 2, y: top + width / 2, scale: width / 2 };
}

/* Fades the ends of the other cables, so only the one being followed carries on */
function followOnly(scope: ParentNode, name: string | null) {
  scope.querySelectorAll<HTMLElement>(".leads > a").forEach((lead) => {
    lead.classList.toggle("fade-end", name !== null && lead.dataset.part !== name);
  });
}

// Pages already visited, kept so their pictures don't have to load again
const visited = new Map<string, { title: string; parts: Element[] }>();

async function getPage(url: string) {
  const kept = visited.get(pathOf(url));
  if (kept) return kept;
  const next = new DOMParser().parseFromString(await load(url), "text/html");
  return { title: next.title, parts: [...next.body.querySelectorAll(":scope > :is(.nav, main, footer)")] };
}

/* Lays out the next page in a layer over this one */
async function layOut(url: string) {
  const { title, parts } = await getPage(url);
  const layer = document.createElement("div");
  layer.className = "next-page";
  layer.inert = true;
  layer.style.width = `${root.clientWidth}px`;
  layer.append(...parts);
  followOnly(layer, null);
  layer.querySelectorAll(".lit").forEach((part) => part.classList.remove("lit"));
  document.body.append(layer);
  watchChip(layer);
  watchInnerLayer(layer);
  restoreSlides(layer);
  restoreMeadow(layer);
  // Lazy pictures may never load (one is hidden on computers), so don't wait for them
  const images = [...layer.querySelectorAll<HTMLImageElement>('img:not([loading="lazy"])')].map((image) => image.decode().catch(() => {}));
  await Promise.race([Promise.all(images), wait(500)]);
  return { layer, title };
}

let moving = false;
let animations: Animation[] = [];

const pathOf = (url: string) => new URL(url).pathname.replace(/\/$/, "");
let current = pathOf(location.href);

/* The cable that joins two pages: one is home, the other names the cable */
function cableBetween(from: string, to: string) {
  const name = from === "" ? to.slice(1) : to === "" ? from.slice(1) : "";
  return name && document.querySelector(`[data-cable="${name}"]`) ? name : null;
}

/* Puts the next page in this one's place */
function swap(layer: HTMLElement, title: string, url: string, goingHome: boolean) {
  // Stay this tall until the swap is over. iPhones can lose the scroll to the top
  // when the page gets too short to scroll at the same moment.
  if (!goingHome) root.style.minHeight = `${scrollY + innerHeight}px`;

  const nav = document.querySelector("body > .nav")!;
  const parts: Element[] = [nav.cloneNode(true) as Element];
  nav.querySelector(".nav-links")!.replaceWith(layer.querySelector(".nav-links")!.cloneNode(true));
  for (const part of ["main", "footer"]) {
    const old = document.querySelector(`body > ${part}`)!;
    old.replaceWith(layer.querySelector(`:scope > ${part}`)!);
    parts.push(old);
  }
  // The board only powers on once; putting it back would play that again
  parts.forEach((part) => part.querySelector(".power-on")?.classList.remove("power-on"));
  visited.set(current, { title: document.title, parts });
  document.title = title;
  current = pathOf(url);

  layer.remove();
  if (goingHome) restoreSlides(document);
  animations.forEach((animation) => animation.cancel());
  animations = [];
  root.classList.add("followed");
  root.classList.remove("moving");
  root.style.paddingRight = "";
  scrollTo({ top: goingHome ? root.scrollHeight : 0, behavior: "instant" });
}

/* Swaps the pages behind a still picture of the screen. iPhones show an empty page
   for a few frames after a scroll jump, even with a layer on top, but not through
   this. Browsers without view transitions swap directly. */
async function settle(change: () => void) {
  if (!document.startViewTransition) return change();
  root.classList.add("settling");
  const transition = document.startViewTransition(change);
  transition.ready.catch(() => {}); // skipped, for example in a hidden tab
  await transition.finished.finally(() => root.classList.remove("settling"));
}

async function follow(url: string, name: string, { push }: { push: boolean }) {
  const goingHome = pathOf(url) === "";
  // Lights the cable's traces, since a tap doesn't always count as pointing at it
  document.querySelector(`.leads > [data-part="${name}"]`)?.classList.add("lit");
  const { layer, title } = await layOut(url);
  if (goingHome) followOnly(layer, name);

  // Rest the layer where the next page will open: at its top, or for home at its bottom
  const rest = goingHome ? innerHeight - layer.offsetHeight : 0;
  layer.style.top = `${rest}px`;
  const here = findCable(document, name);

  // Whatever is left to scroll before the edge of this page becomes part of the slide
  const unscrolled = goingHome ? scrollY : root.scrollHeight - innerHeight - scrollY;
  here.y += goingHome ? unscrolled : -unscrolled;
  const there = findCable(layer, name);

  // Leave just enough cable between the pages for the twist to carry straight on
  const [above, below] = goingHome ? [there, here] : [here, there];
  const drawn = (innerHeight - above.y + below.y) / there.scale - 2 * TWIST_START;
  const extra = name === "resume" ? USB_EXTRA : (TWIST_LENGTH - (drawn % TWIST_LENGTH)) % TWIST_LENGTH;
  const gap = extra * there.scale;
  const x = here.x - there.x;
  const y = (innerHeight + gap + unscrolled) * (goingHome ? -1 : 1);
  // The two ends overlap by 2px (here and in global.css), or a hairline shows between them
  if (!goingHome) layer.style.clipPath = `inset(${-gap - 2}px 0 0)`;

  const slide: KeyframeAnimationOptions = {
    // Going home always takes the same time, however far down the page it starts
    duration: 1200 + (goingHome ? 0 : Math.min(600, unscrolled * 0.6)),
    easing: "cubic-bezier(0.6, 0, 0.3, 1)",
    fill: "both",
  };
  const leaving = [...document.querySelectorAll<HTMLElement>("body > :is(main, footer)")];

  // Hiding the scrollbar can widen the page, which would move this end of the cable
  const bodyWidth = () => document.body.getBoundingClientRect().width;
  const width = bodyWidth();
  root.classList.add("moving");
  root.style.paddingRight = `${bodyWidth() - width}px`;
  layer.style.visibility = "visible";
  leaving.forEach((part) => {
    animations.push(part.animate({ transform: ["none", `translate(${-x}px, ${-y}px)`] }, slide));
  });
  const arriving = layer.animate({ transform: [`translate(${x}px, ${y}px)`, "none"] }, slide);
  animations.push(arriving);

  // The other cables fade while the page is moving, not before or after
  if (goingHome) {
    setTimeout(() => followOnly(layer, null), Number(slide.duration) - FADE);
  } else {
    followOnly(document, name);
  }

  await arriving.finished;
  if (push) {
    // The slide decides where each page rests, so the browser shouldn't also scroll.
    // Set twice, because each history entry keeps its own setting.
    history.scrollRestoration = "manual";
    history.pushState(null, "", url);
    history.scrollRestoration = "manual";
  }
  await settle(() => swap(layer, title, url, goingHome));
  root.style.minHeight = "";
  moving = false;
  prepare();
  watchHoles();
  watchParts(); // only now, so parts light up in view instead of popping in lit
}

/* Fetches the pages this one's cables lead to, so a slide can start right away */
function prepare() {
  document.querySelectorAll<HTMLAnchorElement>("body > main a[data-follow]").forEach((link) => {
    load(link.href).catch(() => pages.delete(link.href));
  });
}

addEventListener("load", () => setTimeout(prepare, 500));

document.addEventListener("click", (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>("a[data-follow]");
  if (!link || calm.matches || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const name = cableBetween(current, pathOf(link.href));
  if (!name) return;
  event.preventDefault();
  if (moving) return;
  moving = true;
  follow(link.href, name, { push: true }).catch(() => location.assign(link.href));
});

// The browser's back and forward buttons follow the cable too
addEventListener("popstate", () => {
  const to = pathOf(location.href);
  if (to === current) return;
  const name = cableBetween(current, to);
  if (!name || moving || calm.matches) return location.reload();
  moving = true;
  follow(location.href, name, { push: false }).catch(() => location.reload());
});

// Leaving for another page: let the browser remember the scroll position as usual
addEventListener("pagehide", () => {
  history.scrollRestoration = "auto";
});
