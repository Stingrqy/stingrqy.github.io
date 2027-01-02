/*
  Clicking "Dressmaker" on About draws a pair of curtains across the screen, and
  they open on a gallery of the dresses I've made in the game.
*/
import { makeCurtains } from "./curtains";

const calm = matchMedia("(prefers-reduced-motion: reduce)");

// All cut out at the same height, so they line up on the ledges
const HEIGHT = 1200;
const DRESSES: [file: string, width: number, alt: string][] = [
  ["black-front", 628, "Short black satin dress with a red panel, puffed bell sleeves, and black flowers"],
  ["black-back", 774, "Back of the black dress, laced all the way down with a sheer bow"],
  ["orange", 652, "Long orange velvet dress with a cream front panel, lace sleeves, and a belt of white flowers"],
  ["yellow", 639, "Yellow gown with puffed sleeves, a purple waist, and an orange apron"],
  ["rose", 698, "Gown with a rose lace top, a waist of flowers, and a skirt that fades from white to black"],
  ["feather", 377, "Halter top covered in orange feathers, with a skirt that fades from red to orange to pale green"],
  ["strawberry", 600, "Red polka dot and white lace dress with flowers along the hem"],
];

const gallery = document.createElement("dialog");
gallery.className = "dresses";
gallery.setAttribute("aria-label", "Dresses from Dressmaker");
document.body.append(gallery);

let busy = false;

// The browser remembers this through a refresh, which closes the gallery
if (history.state?.dresses) history.replaceState(null, "");

function fill() {
  if (gallery.childElementCount) return;
  gallery.innerHTML = `
    <div class="dress-wall"><div class="pillar"></div><div class="pillar right"></div></div>
    <div class="dress-room">
      <div class="dress-bar"><button type="button" class="port port-back">Back to about me</button></div>
      <h2>My dresses</h2>
      <p>Made in the video game Dressmaker</p>
      <ul>${DRESSES.map(([file, width, alt]) => `
        <li><figure><a href="/images/dresses/${file}.webp"><img src="/images/dresses/${file}.webp" width="${width}" height="${HEIGHT}" alt="${alt}" /></a></figure></li>`).join("")}
      </ul>
    </div>`;
  gallery.append(prepare().canvas);
  gallery.querySelector("button")!.addEventListener("click", () => {
    if (!busy) history.back();
  });
}

/* The curtains and the gallery's font, fetched as soon as it looks like they will be needed */
let curtains: ReturnType<typeof makeCurtains> | undefined;
function prepare() {
  if (!curtains) {
    curtains = makeCurtains();
    const font = document.createElement("link");
    font.rel = "stylesheet";
    font.href = "https://fonts.googleapis.com/css2?family=Elsie:wght@400;900&display=swap";
    document.head.append(font);
  }
  return curtains;
}

const draw = (closed: boolean) => prepare().move(closed ? 1 : 0, calm.matches ? 0 : closed ? 1300 : 1700);

for (const type of ["pointerover", "pointerdown"]) {
  document.addEventListener(type, (event) => {
    if ((event.target as Element).closest?.(".game-dressmaker")) prepare();
  });
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function open() {
  busy = true;
  fill();
  gallery.showModal();
  // So the browser's back button leaves the gallery instead of About
  history.pushState({ dresses: true }, "");
  await Promise.race([prepare().loaded, wait(1000)]);
  await draw(true);
  gallery.classList.add("showing");
  gallery.querySelector(".dress-room")!.scrollTop = 0;
  const pictures = [...gallery.querySelectorAll("img")].map((image) => image.decode().catch(() => {}));
  await Promise.race([Promise.all([...pictures, document.fonts.ready]), wait(2000)]);
  await draw(false);
  busy = false;
  // Back was pressed while the curtains were moving
  if (!history.state?.dresses) close();
}

async function close() {
  busy = true;
  await draw(true);
  gallery.classList.remove("showing");
  await draw(false);
  gallery.close();
  busy = false;
}

addEventListener("popstate", () => {
  // Closing a picture comes back to the gallery, which stays open
  if (gallery.open && !busy && !history.state?.dresses) close();
});

gallery.addEventListener("cancel", (event) => {
  event.preventDefault();
  if (!busy) history.back();
});

document.addEventListener("click", (event) => {
  if ((event.target as Element).closest(".game-dressmaker") && !busy && !gallery.open) open();
});
