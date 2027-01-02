/*
  Clicking "Dressmaker" on About draws a pair of curtains across the screen, and
  they open on a gallery of the dresses I've made in the game.
*/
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
    </div>
    <div class="curtain"></div>
    <div class="curtain right"></div>
    <div class="lace"></div>
    <div class="lace right"></div>`;
  gallery.querySelector("button")!.addEventListener("click", () => {
    if (!busy) history.back();
  });
}

/* Draws the curtains across the screen, or all the way off it. Each half stretches from its own side, so its folds spread out, and its lace rides along the edge. */
async function draw(closed: boolean) {
  const ends = closed ? [0, 1] : [1, 0];
  await Promise.all([...gallery.querySelectorAll<HTMLElement>(".curtain, .lace")].map((piece) => {
    const side = piece.classList.contains("right") ? -1 : 1;
    const transform = ends.map((open) => piece.classList.contains("lace")
      // Just out of view when its curtain is fully open
      ? `translateX(calc(${side * open * 50}vw + ${side * (open ? 0 : -30)}px))`
      : `scaleX(${open})`);
    piece.style.transform = transform[1];
    if (calm.matches) return;
    return piece.animate({ transform }, { duration: closed ? 800 : 1000, easing: "cubic-bezier(0.6, 0, 0.3, 1)" }).finished;
  }));
}

/* The curtains' cloth and the gallery's font, fetched as soon as it looks like they will be needed */
const cloth = new Image();
function velvet() {
  if (!cloth.src) {
    cloth.src = "/images/dresses/velvet.webp";
    const font = document.createElement("link");
    font.rel = "stylesheet";
    font.href = "https://fonts.googleapis.com/css2?family=Elsie:wght@400;900&display=swap";
    document.head.append(font);
  }
  return cloth.decode().catch(() => {});
}

for (const type of ["pointerover", "pointerdown"]) {
  document.addEventListener(type, (event) => {
    if ((event.target as Element).closest?.(".game-dressmaker")) velvet();
  });
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function open() {
  busy = true;
  fill();
  gallery.showModal();
  // So the browser's back button leaves the gallery instead of About
  history.pushState({ dresses: true }, "");
  await Promise.race([velvet(), wait(600)]);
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
