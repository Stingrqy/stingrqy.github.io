/*
  Easter egg on About. Each click on a bottom mounting hole grows more grass and
  flowers along the edge of the board. Once it's full, chickens come out to eat it.
  As a hint, one peeks out if nobody has clicked and the holes have been in view a bit.
  All of it is original pixel art, drawn from the grids below.
*/
import { minimize, pickName, ranked, showScores, type Score } from "./leaderboard";

const PX = 3; // size of one pixel of the art
const STAGES = [0.1, 0.3, 0.5, 1]; // share of the plants showing after each click
const ROBOT_CHANCE = 0.1;
const HOLE = 34; // from the board's edges to the middle of a hole
const WALK = 42; // pixels a second
const RUN = 320;
const MAX_RUNNING = 100; // for autoclickers
const SETTLED = 6; // seconds before a chicken counts for the leaderboard
const PEEK_AFTER = 2000; // ms in view
const PEEK = 2400; // ms it stays out
const REGROW = 15; // seconds

const calm = matchMedia("(prefers-reduced-motion: reduce)");

const BODY = `...........rr|..........rrrr|..........owwwo|.........owwwwwo|.oo......owwewwbb|owwo.....owwwwwbb|owwwo...owwwwwro|owwwwoooowwwwwro|.owwwwwwwwwwwwo|.owwssssswwwwwo|.owwwsssswwwwo|..owwwwwwwwwo|...oowwwwwoo|.....ooooo`;
const POSES = {
  stand: `${BODY}|.....c...c|.....cc..cc`,
  step: `${BODY}|......c.c|.....cc.cc`,
  peck: "||||.oo|owwo|owwwo..ooo|owwwwooowwoo|.owwwwwwwwwwoorr|.owwssssswwwwwwrr|.owwwsssswwwwwwwo|..owwwwwwwwwwwewo|...oowwwwwoowwwwo|.....ooooo..orbbo|.....c...c....bb|.....cc..cc",
};
const BIRD = 18 * PX;
const BEAK = 14.5 * PX; // where it eats, from the left when facing right

const FEATHERS = {
  cream: { o: "#5a4636", w: "#f6ecd6", s: "#dcc7a0", e: "#2a211b", c: "#c9822f" },
  brown: { o: "#4a2c1d", w: "#b9713f", s: "#8f5230", e: "#2a211b", c: "#c9822f" },
  robot: { o: "#3f4a53", w: "#b4bfc6", s: "#8796a0", e: "#4df0d0", c: "#8796a0" },
};
const SHARED = { r: "#d2483f", b: "#eda23c", k: "#2b3238", p: "#d9b45c" };

// The robot's chip and its legs, and a visor around its eye: [x, y, color]
const CHIP = [5, 6, 7].flatMap((x) => [[x, 5, "k"], [x, 6, "k"]] as const).concat([[5, 7, "p"], [7, 7, "p"]] as never);

const GREENS = { g: "#7fae50", d: "#54803a", l: "#a5cc6b" };
const GRASS = [
  "l.g|gdg",
  "..l|g.g|gdg|dgd",
  "l...g|g.l.g|gdgdg",
  ".l...|.g.l.|gg.gl|dgdgd",
  "..l..|..g.l|l.g.g|gdgdg|dgdgd",
];
const FLOWERS = [
  ".f.|fyf|.f.|.d.|gd.|.dg",
  ".f.|fyf|.f.|.d.|.d.|gdl|.d.",
  "f.f|fff|.f.|.d.|.dg|gd.",
  ".ff|fff|ff.|.d.|ld.|.dg|.d.",
];
const PETALS = ["#fbf7ea", "#f08fa8", "#8fa8f0", "#f2c14e", "#c08be0"];

function sprite(grid: string, colors: Record<string, string>, extras: readonly (readonly [number, number, string])[] = []) {
  const rows = grid.split("|");
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(...rows.map((row) => row.length));
  canvas.height = rows.length;
  const pen = canvas.getContext("2d")!;
  const dot = (x: number, y: number, color: string) => {
    pen.fillStyle = colors[color];
    pen.fillRect(x, y, 1, 1);
  };
  rows.forEach((row, y) => [...row].forEach((color, x) => color !== "." && dot(x, y, color)));
  extras.forEach(([x, y, color]) => dot(x, y, color));
  return canvas;
}

type Kind = keyof typeof FEATHERS;
type Pose = keyof typeof POSES;
const birds = new Map<string, HTMLCanvasElement>();

function birdSprite(kind: Kind, pose: Pose) {
  const key = kind + pose;
  if (!birds.has(key)) {
    const visor = pose === "peck" ? [[13, 11, "k"], [15, 11, "k"]] : [[11, 4, "k"], [13, 4, "k"]];
    const extras = kind === "robot" ? [...CHIP, ...(visor as [number, number, string][])] : [];
    birds.set(key, sprite(POSES[pose], { ...SHARED, ...FEATHERS[kind] }, extras));
  }
  return birds.get(key)!;
}

interface Plant {
  x: number;
  rank: number; // shows once the stage's share passes this
  art: HTMLCanvasElement;
  front: boolean;
  grown: number; // 0 to 1
  starts: number; // when it sprouts
}

interface Chicken {
  kind: Kind;
  x: number;
  left: boolean; // facing left
  state: "hop" | "walk" | "rest" | "eat" | "leave";
  since: number;
  until: number;
  from: number;
  to: number;
  food?: Plant;
  age: number; // seconds on the board
  eaten: number;
  name?: string; // given once it has settled
}

const pick = <T>(list: readonly T[], random = Math.random) => list[Math.floor(random() * list.length)];
const pickKind = (): Kind => (Math.random() < ROBOT_CHANCE ? "robot" : Math.random() < 0.5 ? "cream" : "brown");
const between = (low: number, high: number) => low + Math.random() * (high - low);

/* The same numbers every time for one seed, so the same plants can be grown again */
function seeded(seed: number) {
  return () => {
    seed = (seed * 48271) % 2147483647;
    return seed / 2147483647;
  };
}

/* What's kept for this tab, so the meadow is still there after visiting another page */
const KEY = "meadow";
interface Saved {
  seed: number;
  stage: number;
  chickens: [kind: Kind, x: number, age?: number, eaten?: number, name?: string][];
  gone?: Score[];
  small?: boolean;
}

function load(): Saved | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY)!);
  } catch {
    return null;
  }
}

class Meadow {
  seed: number;
  stage = 0;
  plants: Plant[] = [];
  chickens: Chicken[] = [];
  gone: Score[] = []; // the best of the ones that ran off
  small = false; // the leaderboard, minimized
  scored = 0; // when it was last updated
  peek?: { kind: Kind; right: boolean; since: number };
  width = 0; // of the board. Everything is measured from its left edge
  side = 0; // from the board to the side of the screen
  height = 0;
  last = 0;
  running = false;
  pen: CanvasRenderingContext2D;

  constructor(public canvas: HTMLCanvasElement) {
    this.pen = canvas.getContext("2d")!;
    this.resize();
    const saved = load();
    this.seed = saved?.seed ?? 1 + Math.floor(Math.random() * 2147483645);
    const random = seeded(this.seed);
    for (let x = 16; x < 1400; x += 4 + random() * 5) {
      const flower = random() < 0.22;
      this.plants.push({
        x,
        rank: random(),
        art: flower
          ? sprite(pick(FLOWERS, random), { ...GREENS, f: pick(PETALS, random), y: "#e0902f" })
          : sprite(pick(GRASS, random), GREENS),
        front: !flower && random() < 0.3,
        grown: 0,
        starts: Infinity,
      });
    }
    if (saved) this.restore(saved);
    const redraw = () => {
      if (!canvas.isConnected) return;
      this.resize();
      this.draw(performance.now());
    };
    new ResizeObserver(redraw).observe(canvas.parentElement!);
    addEventListener("resize", redraw);
  }

  restore({ stage, chickens, gone = [], small = false }: Saved) {
    const now = performance.now();
    this.stage = stage;
    for (const plant of this.plants) {
      if (plant.rank < STAGES[stage - 1]) Object.assign(plant, { grown: 1, starts: now - 5000 });
    }
    this.gone = gone;
    this.small = small;
    this.chickens = chickens.slice(-this.limit).map(([kind, x, age = 0, eaten = 0, name]) => ({
      age, eaten, name: name ?? undefined,
      kind, x: this.clamp(x), left: Math.random() < 0.5, state: "rest",
      since: now, until: now + between(200, 1500), from: 0, to: 0,
    }));
    if (this.chickens.length && !calm.matches) this.start();
  }

  save() {
    if (!this.stage) return;
    const chickens = this.chickens
      .filter(({ state }) => state !== "leave")
      .map(({ kind, state, x, to, age, eaten, name }) => [kind, Math.round(state === "hop" ? to : x), Math.round(age), eaten, name]);
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ seed: this.seed, stage: this.stage, chickens, gone: this.gone, small: this.small }));
    } catch {} // storage can be blocked
  }

  resize() {
    // As wide as the screen, so a chicken can run all the way out of it
    const scale = devicePixelRatio || 1;
    const screen = document.documentElement.clientWidth;
    this.width = this.canvas.parentElement!.offsetWidth;
    this.side = Math.max(0, (screen - this.width) / 2);
    this.height = this.canvas.clientHeight;
    this.canvas.style.left = `${-this.side}px`;
    this.canvas.style.width = `${screen}px`;
    this.canvas.width = Math.round(screen * scale);
    this.canvas.height = Math.round(this.height * scale);
    this.pen.setTransform(scale, 0, 0, scale, this.side * scale, 0);
    this.pen.imageSmoothingEnabled = false;
  }

  get limit() {
    return this.width < 600 ? 4 : 8;
  }

  click(right: boolean) {
    const now = performance.now();
    const hole = right ? this.width - HOLE : HOLE;
    if (this.stage < STAGES.length) {
      const share = STAGES[this.stage++];
      for (const plant of this.plants) {
        // Spreads out from the hole that was clicked
        if (plant.rank < share && plant.starts === Infinity) {
          plant.starts = now + Math.abs(plant.x - hole) * 0.9 + Math.random() * 200;
        }
      }
    } else {
      // Full: the oldest one runs off the nearest side of the screen
      const staying = this.chickens.filter(({ state }) => state !== "leave");
      if (staying.length >= this.limit) {
        const [oldest] = staying;
        if (oldest.state === "hop") oldest.x = oldest.to;
        if (oldest.name) this.gone.push({ ...this.score(oldest), gone: true });
        Object.assign(oldest, { state: "leave", since: now, left: oldest.x + BIRD / 2 < this.width / 2 });
      }
      const running = this.chickens.filter(({ state }) => state === "leave");
      if (running.length > MAX_RUNNING) this.chickens.splice(this.chickens.indexOf(running[0]), 1);
      const from = hole - BIRD / 2;
      const to = this.clamp(right ? from - between(50, 90) : from + between(50, 90));
      this.chickens.push({ kind: pickKind(), x: from, left: right, state: "hop", since: now, until: now + 800, from, to, age: 0, eaten: 0 });
    }

    if (calm.matches) {
      this.plants.forEach((plant) => { if (plant.starts < Infinity) plant.grown = 1; });
      this.chickens = this.chickens.filter(({ state }) => state !== "leave");
      this.chickens.forEach((chicken) => {
        if (chicken.state === "hop") chicken.x = this.clamp(between(0, this.width));
        chicken.state = "rest";
      });
      this.draw(now);
    } else {
      this.start();
    }
  }

  score({ name, kind, age, eaten }: Chicken): Score {
    return { name: name!, robot: kind === "robot", age, eaten };
  }

  /* Slides in once the board is full and everyone on it has settled, then stays
     up through new arrivals. Only chickens that settled are on it. */
  updateScores(now: number, passed: number) {
    const panel = this.canvas.parentElement!.querySelector<HTMLElement>(".leaderboard");
    if (!panel || !panel.closest("body > main")) return;
    const staying = this.chickens.filter(({ state }) => state !== "leave");
    for (const chicken of staying) {
      chicken.age += passed;
      if (chicken.name || chicken.age < SETTLED) continue;
      const taken = [...staying, ...this.gone].flatMap(({ name }) => name ?? []);
      chicken.name = pickName(chicken.kind === "robot", taken);
    }
    const settled = staying.filter(({ name }) => name);
    // Each new chicken takes the place of the lowest one that ran off
    this.gone = ranked(this.gone).slice(0, this.limit - settled.length);
    const open = panel.classList.contains("open");
    minimize(panel, this.small);
    if (!open && settled.length < this.limit) return;
    // The board moves as the page opens, and would take the leaderboard with it
    if (!open && panel.parentElement!.getAnimations().length) return;
    if (open && now - this.scored < 250) return;
    this.scored = now;
    showScores(panel, ranked([...settled.map((chicken) => this.score(chicken)), ...this.gone]));
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    requestAnimationFrame(this.frame);
  }

  peekOut() {
    if (this.stage > 0 || this.peek) return;
    this.peek = { kind: pickKind(), right: Math.random() < 0.5, since: performance.now() };
    this.start();
  }

  clamp(x: number) {
    return Math.max(14, Math.min(this.width - BIRD - 14, x));
  }

  frame = (now: number) => {
    // The page can be swapped out for another one and come back later
    if (!this.canvas.isConnected) {
      setTimeout(() => this.frame(performance.now()), 300);
      return;
    }
    const passed = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
    this.last = now;

    let growing = false;
    for (const plant of this.plants) {
      if (plant.starts === Infinity || plant.grown === 1) continue;
      growing = true;
      if (now > plant.starts) plant.grown = Math.min(1, plant.grown + passed / (now - plant.starts < 1000 ? 0.45 : REGROW));
    }
    this.chickens = this.chickens.filter(({ state, x }) =>
      state !== "leave" || (x > -this.side - BIRD && x < this.width + this.side));
    this.chickens.forEach((chicken) => this.move(chicken, now, passed));
    if (this.peek && now > this.peek.since + PEEK) this.peek = undefined;
    this.updateScores(now, passed);
    this.draw(now);

    this.running = growing || this.peek !== undefined || this.chickens.length > 0;
    if (this.running) requestAnimationFrame(this.frame);
  };

  move(chicken: Chicken, now: number, passed: number) {
    if (chicken.state === "leave") {
      chicken.x += (chicken.left ? -RUN : RUN) * passed;
      return;
    }
    if (chicken.state !== "hop") chicken.x = this.clamp(chicken.x);
    if (chicken.state === "walk") {
      const left = chicken.to - chicken.x;
      const step = WALK * passed;
      if (Math.abs(left) > step) {
        chicken.x += Math.sign(left) * step;
        return;
      }
      chicken.x = chicken.to;
      Object.assign(chicken, { state: "eat", since: now, until: now + between(1400, 3000) });
    } else if (now >= chicken.until) {
      if (chicken.state === "hop") {
        chicken.x = chicken.to;
        Object.assign(chicken, { state: "rest", since: now, until: now + between(300, 900) });
      } else if (chicken.state === "eat") {
        // Two can go for the same plant, but only the first gets to eat it
        if (chicken.food && chicken.food.grown > 0.9) {
          chicken.food.grown = 0.3;
          chicken.eaten++;
        }
        Object.assign(chicken, { state: "rest", since: now, until: now + between(500, 2200), food: undefined });
      } else {
        this.findFood(chicken, now);
      }
    }
  }

  /* Walks to something tall enough to eat, facing it */
  findFood(chicken: Chicken, now: number) {
    const near = this.plants.filter(({ x, grown, art }) =>
      grown > 0.9 && art.height > 3 && x > 40 && x < this.width - 40 && Math.abs(x - chicken.x) < 360);
    const food = near.length ? pick(near) : undefined;
    const at = food ? food.x + (food.art.width * PX) / 2 : between(40, this.width - 40);
    chicken.left = at < chicken.x + BIRD / 2;
    const to = this.clamp(at - (chicken.left ? BIRD - BEAK : BEAK));
    Object.assign(chicken, { state: "walk", since: now, to, food });
  }

  draw(now: number) {
    this.pen.clearRect(-this.side, 0, this.width + 2 * this.side, this.height);
    this.drawPeek(now);
    this.drawPlants(false);
    this.chickens.forEach((chicken) => this.drawChicken(chicken, now));
    this.drawPlants(true);
  }

  /* Just a head: up out of the hole, a look each way, and back down */
  drawPeek(now: number) {
    if (!this.peek) return;
    const { kind, right, since } = this.peek;
    const time = now - since;
    const hole = right ? this.width - HOLE : HOLE;
    const middle = this.height - HOLE;
    const out = Math.max(0, Math.min(1, time / 220, (PEEK - time) / 160));
    const lookingBack = time > 900 && time < 1600;
    this.pen.save();
    // Hidden behind the lower half of the ring
    this.pen.beginPath();
    this.pen.rect(hole - 40, 0, 80, middle);
    this.pen.moveTo(hole + 10.5, middle);
    this.pen.arc(hole, middle, 10.5, 0, Math.PI);
    this.pen.clip();
    this.pen.translate(hole, Math.round(middle + 12 - 36 * out));
    if (right !== lookingBack) this.pen.scale(-1, 1);
    this.pen.drawImage(birdSprite(kind, "stand"), 9, 0, 8, 12, -3.5 * PX, 0, 8 * PX, 12 * PX);
    this.pen.restore();
  }

  drawPlants(front: boolean) {
    for (const { x, art, grown, front: inFront } of this.plants) {
      if (inFront !== front || !grown || x + art.width * PX > this.width - 16) continue;
      // Comes up out of the ground a pixel at a time
      const rows = Math.ceil(art.height * grown);
      this.pen.drawImage(art, 0, 0, art.width, rows, Math.round(x), this.height - rows * PX, art.width * PX, rows * PX);
    }
  }

  drawChicken(chicken: Chicken, now: number) {
    const { kind, state, since, until, from, to, left } = chicken;
    const time = now - since;
    let pose: Pose = "stand";
    let x = chicken.x;
    let lift = 0;
    this.pen.save();
    if (state === "hop") {
      if (time < 250) {
        // Peeks up out of the hole, hidden below its middle
        this.pen.beginPath();
        this.pen.rect(0, 0, this.width, this.height - HOLE);
        this.pen.clip();
        lift = HOLE - 16 * PX * (1 - time / 250);
      } else {
        const t = Math.min(1, (time - 250) / (until - since - 250));
        x = from + (to - from) * t;
        lift = HOLE * (1 - t) + Math.sin(t * Math.PI) * 16;
        if (t < 1) pose = "step";
      }
    } else if (state === "leave") {
      pose = Math.floor(time / 60) % 2 ? "step" : "stand";
      lift = pose === "step" ? PX : 0;
    } else if (state === "walk") {
      pose = Math.floor(time / 140) % 2 ? "step" : "stand";
    } else if (state === "eat") {
      pose = Math.floor(time / 260) % 3 ? "peck" : "stand";
    }
    const art = birdSprite(kind, pose);
    this.pen.translate(Math.round(x) + (left ? BIRD : 0), Math.round(this.height - 16 * PX - lift));
    if (left) this.pen.scale(-1, 1);
    this.pen.drawImage(art, 0, 0, art.width * PX, art.height * PX);
    this.pen.restore();
  }
}

const meadows = new WeakMap<Element, Meadow>();
let current: Meadow | undefined;

function meadowBy(hole: Element) {
  const canvas = hole.parentElement!.querySelector<HTMLCanvasElement>(".meadow")!;
  if (!meadows.has(canvas)) meadows.set(canvas, new Meadow(canvas));
  return (current = meadows.get(canvas)!);
}

/* Brings back a saved meadow on a page that was just loaded */
export function restoreMeadow(scope: ParentNode) {
  const hole = scope.querySelector(".meadow-hole");
  if (hole && load()) meadowBy(hole);
}

addEventListener("pagehide", () => current?.save());

document.addEventListener("click", (event) => {
  const panel = (event.target as Element).closest<HTMLElement>(".leaderboard");
  // Minimized, the whole bar opens it again
  if (current && panel && (current.small || (event.target as Element).closest("button"))) {
    current.small = !current.small;
    minimize(panel, current.small);
  }
  const hole = (event.target as Element).closest(".meadow-hole");
  if (hole) meadowBy(hole).click(hole.classList.contains("right"));
});

let timer = 0;
const inView = new IntersectionObserver(([entry]) => {
  clearTimeout(timer);
  if (entry.isIntersecting) timer = window.setTimeout(() => meadowBy(entry.target).peekOut(), PEEK_AFTER);
}, { threshold: 1 });

/* Both holes are level, so watching one is enough. Called again when a page is swapped in. */
export function watchHoles() {
  inView.disconnect();
  clearTimeout(timer);
  const hole = document.querySelector("body > main .meadow-hole");
  if (hole && !calm.matches) inView.observe(hole);
}

restoreMeadow(document);
watchHoles();
