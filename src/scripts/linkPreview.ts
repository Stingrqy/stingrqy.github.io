/*
  Shows a small preview of where a link in the text goes while the mouse is over
  it. Touch screens don't get one, since they can't hover.
*/
type Preview = { title: string; text: string; image?: string };

const canHover = matchMedia("(hover: hover) and (pointer: fine)");
const DELAY = 250; // ms over a link before the preview shows, so passing over one doesn't
const GAP = 10; // px between the link and the preview
const EDGE = 12; // px kept clear at the sides of the window

const root = document.documentElement;
const card = document.createElement("div");
card.className = "link-preview";
card.setAttribute("aria-hidden", "true"); // repeats what the link already says
card.innerHTML = `<img alt="" /><p class="link-preview-title"></p><p></p><p class="link-preview-site"></p>`;
document.body.append(card);
const picture = card.querySelector("img")!;
const [title, text, site] = card.querySelectorAll("p");

let previews: Promise<Record<string, Preview>> | undefined;
let current: HTMLAnchorElement | null = null;
let timer = 0;

function hide() {
  clearTimeout(timer);
  current = null;
  card.classList.remove("shown");
}

function place(link: HTMLAnchorElement, x: number, y: number) {
  // A link can wrap onto two lines, so use the line the mouse is on
  const lines = [...link.getClientRects()];
  const line = lines.find((box) => y >= box.top - 2 && y <= box.bottom + 2 && x >= box.left - 2 && x <= box.right + 2) ?? lines[0];
  const { offsetWidth: width, offsetHeight: height } = card;
  const left = Math.min(Math.max(EDGE, line.left + line.width / 2 - width / 2), root.clientWidth - width - EDGE);
  const nav = document.querySelector(".nav")?.getBoundingClientRect().bottom ?? 0;
  const above = line.top - GAP - height;
  const top = above > nav ? above : line.bottom + GAP;
  card.style.translate = `${Math.round(left)}px ${Math.round(top)}px`;
}

document.addEventListener("pointerover", async (event) => {
  const link = (event.target as Element).closest<HTMLAnchorElement>('main a[target="_blank"]');
  if (link === current) return;
  hide();
  if (!link || event.pointerType !== "mouse" || !canHover.matches) return;
  current = link;
  const { clientX, clientY } = event;
  const wait = new Promise((done) => (timer = window.setTimeout(done, DELAY)));
  previews ??= fetch("/link-previews.json").then((response) => response.json());
  const all = await previews.catch(() => {
    previews = undefined; // try again on the next link
    return {} as Record<string, Preview>;
  });
  const preview = all[link.getAttribute("href")!];
  if (!preview || current !== link) return;
  const image = new Image();
  if (preview.image) image.src = preview.image;
  await wait;
  if (current !== link) return;
  picture.hidden = !preview.image;
  if (preview.image) picture.src = preview.image;
  title.textContent = preview.title;
  text.textContent = preview.text;
  site.textContent = link.host === location.host ? "" : link.host.replace(/^www\./, "");
  place(link, clientX, clientY);
  card.classList.add("shown");
});

root.addEventListener("pointerleave", hide);
addEventListener("scroll", hide, { passive: true });
addEventListener("blur", hide);
addEventListener("keydown", hide);
document.addEventListener("click", hide);
