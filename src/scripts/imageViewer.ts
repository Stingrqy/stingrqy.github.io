/*
  Opens a page's images larger, over a blurred view of the page. Click, scroll or
  pinch to zoom, drag to move around, and click outside the image to go back.
*/
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const DRAG = 6; // how far a press can move, in px, and still count as a click

const viewer = document.createElement("dialog");
viewer.className = "viewer";
viewer.setAttribute("aria-label", "Image viewer");
viewer.innerHTML = `
  <div class="viewer-shade"></div>
  <img class="viewer-image" alt="" draggable="false" />
  <p class="viewer-caption"></p>
  <button class="viewer-close" type="button" aria-label="Close image">
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M3 3l10 10M13 3L3 13" /></svg>
  </button>`;
document.body.append(viewer);

const shade = viewer.querySelector<HTMLElement>(".viewer-shade")!;
const image = viewer.querySelector<HTMLImageElement>(".viewer-image")!;
const caption = viewer.querySelector<HTMLElement>(".viewer-caption")!;

let thumbnail: HTMLImageElement;
let busy = false; // opening or closing
let size = { width: 0, height: 0 }; // of the image before zooming
let view = { x: 0, y: 0, scale: 1 }; // offset from the middle of the window
let full = 1; // the scale that shows every pixel of the image

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

function show(next: typeof view) {
  const scale = clamp(next.scale, 1, Math.max(4, full * 2));
  // Keep the image from being dragged out of the window
  const spareX = Math.max(0, (size.width * scale - innerWidth) / 2);
  const spareY = Math.max(0, (size.height * scale - innerHeight) / 2);
  view = { scale, x: clamp(next.x, -spareX, spareX), y: clamp(next.y, -spareY, spareY) };
  image.style.transform = `translate(${view.x}px, ${view.y}px) scale(${scale})`;
  image.style.borderRadius = `${12 / scale}px`; // looks the same at any zoom
  viewer.classList.toggle("zoomed", scale > 1);
}

/* Zooms while keeping the point under the cursor or fingers where it is */
function zoomAt(clientX: number, clientY: number, scale: number) {
  const x = clientX - innerWidth / 2;
  const y = clientY - innerHeight / 2;
  const before = view.scale;
  const after = clamp(scale, 1, Math.max(4, full * 2));
  show({
    scale: after,
    x: x - ((x - view.x) * after) / before,
    y: y - ((y - view.y) * after) / before,
  });
}

function glide(change: () => void) {
  const from = getComputedStyle(image).transform;
  change();
  if (!calm.matches) {
    image.animate({ transform: [from, image.style.transform] }, { duration: 220, easing: "ease-out" });
  }
}

function fit() {
  const width = Number(thumbnail.getAttribute("width")) || thumbnail.naturalWidth;
  const height = Number(thumbnail.getAttribute("height")) || thumbnail.naturalHeight;
  const side = innerWidth < 760 ? 12 : 48;
  const drawing = image.src.endsWith(".svg");
  const scale = Math.min((innerWidth - side * 2) / width, (innerHeight - 144) / height, drawing ? Infinity : 1.5);
  size = { width: width * scale, height: height * scale };
  full = drawing ? 2 : 1 / scale;
  image.style.width = `${size.width}px`;
  image.style.height = `${size.height}px`;
  show({ x: 0, y: 0, scale: 1 });
}

/* Grows the image out of its place on the page, or shrinks it back */
async function grow(direction: "normal" | "reverse") {
  if (calm.matches) return;
  const from = thumbnail.getBoundingClientRect();
  const x = from.left + from.width / 2 - innerWidth / 2;
  const y = from.top + from.height / 2 - innerHeight / 2;
  const small = `translate(${x}px, ${y}px) scale(${from.width / size.width})`;
  const timing: KeyframeAnimationOptions = { duration: 260, easing: "ease-out", fill: "both" };
  const frames = [small, image.style.transform];
  const fade = [0, 1];
  if (direction === "reverse") {
    frames.reverse();
    fade.reverse();
  }
  const running = [image.animate({ transform: frames }, timing), shade.animate({ opacity: fade }, timing)];
  await Promise.all(running.map((animation) => animation.finished));
  return () => running.forEach((animation) => animation.cancel());
}

async function open(link: HTMLAnchorElement) {
  busy = true;
  thumbnail = link.querySelector("img")!;
  image.src = link.href;
  image.alt = thumbnail.alt;
  caption.textContent = link.closest("figure")?.querySelector("figcaption")?.textContent ?? "";
  fit();
  viewer.showModal();
  thumbnail.style.visibility = "hidden";
  // So the back button closes the image instead of leaving the page
  history.pushState({ viewer: true }, "");
  (await grow("normal"))?.();
  busy = false;
}

async function close() {
  busy = true;
  viewer.classList.add("closing");
  const finish = await grow("reverse");
  thumbnail.style.visibility = "";
  viewer.close();
  viewer.classList.remove("closing", "zoomed");
  finish?.();
  image.removeAttribute("src");
  busy = false;
}

/* Every way of closing goes back in history, which then closes the image */
function dismiss() {
  if (!busy) history.back();
}

addEventListener("popstate", () => {
  if (viewer.open) close();
});

document.addEventListener("click", (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>(':is(main, .dresses) figure a[href^="/images/"]');
  if (!link || event.button !== 0) return;
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  if (!busy && !viewer.open) open(link);
});

// Presses: one finger or the mouse drags, two fingers zoom
const presses = new Map<number, { x: number; y: number }>();
let start = { x: 0, y: 0 };
let dragged = false;
let onImage = false;

viewer.addEventListener("pointerdown", (event) => {
  if (busy || (event.target as Element).closest("button")) return;
  if (!presses.size) {
    start = { x: event.clientX, y: event.clientY };
    dragged = false;
    onImage = event.target === image;
  } else {
    dragged = true;
  }
  presses.set(event.pointerId, { x: event.clientX, y: event.clientY });
  viewer.setPointerCapture(event.pointerId);
});

viewer.addEventListener("pointermove", (event) => {
  const last = presses.get(event.pointerId);
  if (!last || busy) return;
  const now = { x: event.clientX, y: event.clientY };
  if (Math.hypot(now.x - start.x, now.y - start.y) > DRAG) dragged = true;
  const other = [...presses].find(([id]) => id !== event.pointerId)?.[1];
  presses.set(event.pointerId, now);
  if (other) {
    const spread = (point: typeof now) => Math.hypot(point.x - other.x, point.y - other.y) || 1;
    show({ ...view, x: view.x + (now.x - last.x) / 2, y: view.y + (now.y - last.y) / 2 });
    zoomAt((now.x + other.x) / 2, (now.y + other.y) / 2, (view.scale * spread(now)) / spread(last));
  } else if (dragged) {
    show({ ...view, x: view.x + now.x - last.x, y: view.y + now.y - last.y });
  }
});

for (const type of ["pointerup", "pointercancel"] as const) {
  viewer.addEventListener(type, (event) => presses.delete(event.pointerId));
}

viewer.addEventListener("click", (event) => {
  if ((event.target as Element).closest("button")) return dismiss();
  if (busy || dragged) return;
  if (!onImage) return dismiss();
  glide(() => {
    if (view.scale > 1) show({ x: 0, y: 0, scale: 1 });
    else zoomAt(event.clientX, event.clientY, Math.max(2.5, full));
  });
});

viewer.addEventListener("wheel", (event) => {
  event.preventDefault();
  if (busy) return;
  const lines = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16 : 1;
  const speed = event.ctrlKey ? 0.01 : 0.002; // a trackpad pinch arrives as ctrl + small steps
  zoomAt(event.clientX, event.clientY, view.scale * Math.exp(-event.deltaY * lines * speed));
}, { passive: false });

viewer.addEventListener("cancel", (event) => {
  event.preventDefault();
  dismiss();
});

viewer.addEventListener("keydown", (event) => {
  const step = 80;
  const moves: Record<string, () => void> = {
    "+": () => zoomAt(innerWidth / 2, innerHeight / 2, view.scale * 1.5),
    "=": () => zoomAt(innerWidth / 2, innerHeight / 2, view.scale * 1.5),
    "-": () => zoomAt(innerWidth / 2, innerHeight / 2, view.scale / 1.5),
    ArrowLeft: () => show({ ...view, x: view.x + step }),
    ArrowRight: () => show({ ...view, x: view.x - step }),
    ArrowUp: () => show({ ...view, y: view.y + step }),
    ArrowDown: () => show({ ...view, y: view.y - step }),
  };
  if (!moves[event.key] || busy || event.metaKey || event.ctrlKey) return;
  event.preventDefault();
  moves[event.key]();
});

addEventListener("resize", () => {
  if (viewer.open && !busy) fit();
});
