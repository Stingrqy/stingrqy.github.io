/*
  Easter egg on About. Clicking a bottom mounting hole grows grass and flowers
  along the edge of the board, which keep growing by themselves or faster with more
  clicks. Once it's full, a chicken looks out, and each click brings one out to eat.
  As a hint, a small one flutters from the top left hole to the bottom left one soon after the page opens.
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
const HINT_AFTER = 3000; // ms after the page opens
const LOOK = 1500; // ms it looks around before jumping
const REGROW = 15; // seconds

const calm = matchMedia("(prefers-reduced-motion: reduce)");

const BODY = `...........rr|..........rrrr|..........owwwo|.........owwwwwo|.oo......owwewwbb|owwo.....owwwwwbb|owwwo...owwwwwro|owwwwoooowwwwwro|.owwwwwwwwwwwwo|.owwssssswwwwwo|.owwwsssswwwwo|..owwwwwwwwwo|...oowwwwwoo|.....ooooo`;
const POSES = {
  stand: `${BODY}|.....c...c|.....cc..cc`,
  step: `${BODY}|......c.c|.....cc.cc`,
  up: `${BODY.replaceAll("s", "w")}|.....c...c|.....cc..cc`,
  down: `${BODY}|.....c...c|.....cc..cc`,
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

// A raised and a lowered wing, drawn over the body: [x, y, colors from there]
const WINGS: Partial<Record<string, [number, number, string][]>> = {
  up: [[3, 1, "oo"], [3, 2, "oso"], [3, 3, "osso"], [4, 4, "osso"], [4, 5, "osss"], [5, 6, "sss"], [5, 7, "ssss"], [5, 8, "ssss"], [6, 9, "ss"]],
  down: [[3, 10, "osssss"], [3, 11, "osssso"], [4, 12, "ossso"], [5, 13, "osso"], [6, 14, "oo"]],
};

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
    const wing = (WINGS[pose] ?? []).flatMap(([x, y, colors]) => [...colors].map((color, i) => [x + i, y, color] as [number, number, string]));
    birds.set(key, sprite(POSES[pose], { ...SHARED, ...FEATHERS[kind] }, [...extras, ...wing] as never));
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

const NEXT_STAGE = 2500; // ms until the grass grows some more by itself
const PEEK_AFTER = 1500; // ms from the last of the grass to the first chicken looking out
const HEAD = 37.5; // px from a chicken's back to the middle of its head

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
  width = 0; // of the board. Everything is measured from its left edge
  side = 0; // from the board to the side of the screen
  height = 0;
  last = 0;
  running = false;
  timer = 0;
  right = false; // the hole that was clicked last
  peek?: { kind: Kind; right: boolean; since: number; ducked?: number }; // the first chicken, before it comes out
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
    this.wait();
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

  /* Without a click, the grass keeps growing, and then the first chicken looks out */
  wait() {
    clearTimeout(this.timer);
    const full = this.stage === STAGES.length;
    if (full && (this.chickens.length || this.peek)) return;
    this.timer = window.setTimeout(() => {
      // Left for another page, which keeps this one to come back to
      if (!this.canvas.isConnected) return this.wait();
      if (full) this.peek = { kind: pickKind(), right: this.right, since: performance.now() };
      else this.grow();
      this.show();
      this.wait();
    }, full ? PEEK_AFTER : NEXT_STAGE);
  }

  /* Grows the next stage, spreading out from the hole that was clicked */
  grow() {
    const now = performance.now();
    const hole = this.right ? this.width - HOLE : HOLE;
    const share = STAGES[this.stage++];
    for (const plant of this.plants) {
      if (plant.rank < share && plant.starts === Infinity) {
        plant.starts = now + Math.abs(plant.x - hole) * 0.9 + Math.random() * 200;
      }
    }
  }

  click(right: boolean) {
    const now = performance.now();
    const hole = right ? this.width - HOLE : HOLE;
    this.right = right;
    if (this.stage < STAGES.length) {
      this.grow();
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
      // The first one may already have its head out of this hole, or ducks back into the other
      const first = this.peek && !this.peek.ducked ? this.peek : undefined;
      const out = first?.right === right;
      if (out) this.peek = undefined;
      else if (first) first.ducked = now;
      const from = hole - (out ? (right ? BIRD - HEAD : HEAD) : BIRD / 2);
      const to = this.clamp(right ? from - between(50, 90) : from + between(50, 90));
      this.chickens.push({ kind: first?.kind ?? pickKind(), x: from, left: right, state: "hop", since: out ? now - 140 : now, until: now + 800, from, to, age: 0, eaten: 0 });
    }

    this.show();
    this.wait();
  }

  /* Starts moving, or without motion, skips to the end of it */
  show() {
    if (!calm.matches) return this.start();
    this.plants.forEach((plant) => { if (plant.starts < Infinity) plant.grown = 1; });
    if (this.peek?.ducked) this.peek = undefined;
    this.chickens = this.chickens.filter(({ state }) => state !== "leave");
    this.chickens.forEach((chicken) => {
      if (chicken.state === "hop") chicken.x = this.clamp(between(0, this.width));
      chicken.state = "rest";
    });
    this.draw(performance.now());
  }

  score({ name, kind, age, eaten }: Chicken): Score {
    return { name: name!, robot: kind === "robot", age, eaten };
  }

  /* Slides in once a chicken has settled. Only chickens that settled are on it. */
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
    if (!open && !settled.length) return;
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
    this.updateScores(now, passed);
    this.draw(now);

    if (this.peek?.ducked && now - this.peek.ducked > 200) this.peek = undefined;
    this.running = growing || this.chickens.length > 0 || !!this.peek;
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
    this.drawPlants(false);
    this.chickens.forEach((chicken) => this.drawChicken(chicken, now));
    this.drawPlants(true);
    if (this.peek) this.drawPeek(this.peek, now);
  }

  /* Just a head in the hole, looking each way until someone clicks */
  drawPeek({ kind, right, since, ducked }: NonNullable<Meadow["peek"]>, now: number) {
    const hole = right ? this.width - HOLE : HOLE;
    const middle = this.height - HOLE;
    const time = calm.matches ? 300 : now - since;
    const up = ducked ? 1 - Math.min(1, (now - ducked) / 200) : Math.min(1, time / 220);
    this.pen.save();
    this.pen.beginPath();
    this.pen.rect(hole - 40, 0, 80, middle);
    this.pen.moveTo(hole + 10.5, middle);
    this.pen.arc(hole, middle, 10.5, 0, Math.PI);
    this.pen.clip();
    this.pen.translate(hole, Math.round(middle + 12 - 38 * up));
    if (Math.floor(time / 1100) % 2 ? !right : right) this.pen.scale(-1, 1);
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

/*
  A small chicken looks out of the top left hole, hops out, flutters down to the
  ground, and hops into the bottom left hole
*/
function flutter(board: HTMLElement) {
  board.querySelector(".falling-chicken")?.remove();
  const canvas = document.createElement("canvas");
  const pen = canvas.getContext("2d")!;
  const scale = devicePixelRatio || 1;
  const size = 2; // a pixel of the drawing. The ones in the meadow are 3
  const left = 24; // room around the board's corner
  const above = 60;
  const width = 180;
  const ground = board.offsetHeight;
  canvas.className = "falling-chicken";
  canvas.ariaHidden = "true";
  canvas.width = width * scale;
  canvas.height = (ground + above) * scale;
  canvas.style.height = `${ground + above}px`;
  board.append(canvas);

  const kind = pickKind();
  const gravity = 1500; // px/s²
  const jump = 300; // px/s
  const rise = jump / gravity; // seconds
  const top = HOLE + 18 - (jump * rise) / 2; // its feet, at the top of the jump
  const fall = 210; // px/s
  const slow = 0.3; // seconds to get up to that speed
  const glide = (ground - top) / fall + slow;
  const turns = Math.round(glide / 1.4);
  const landing = HOLE + 52;
  const hop = 430; // px/s
  const swayed = (t: number) => {
    const part = Math.min(1, t / glide);
    return HOLE + (landing - HOLE) * part * part * (3 - 2 * part) + 18 * Math.sin(part * turns * 2 * Math.PI) * Math.sin(part * Math.PI);
  };

  // Hides what is behind the lower half of a hole's ring
  const behind = (hole: number) => {
    pen.beginPath();
    pen.rect(-left, -above, width, hole + above);
    pen.moveTo(HOLE + 10.5, hole);
    pen.arc(HOLE, hole, 10.5, 0, Math.PI);
    pen.clip();
  };
  const bird = (pose: Pose, x: number, feet: number, facingLeft = false) => {
    const art = birdSprite(kind, pose);
    pen.translate(Math.round(x), Math.round(feet - 16 * size));
    if (facingLeft) pen.scale(-1, 1);
    pen.drawImage(art, -9 * size, 0, art.width * size, art.height * size);
  };

  let since = 0;
  const frame = (now: number) => {
    since ||= now;
    const time = now - since;
    const flap: Pose = Math.floor(time / 110) % 2 ? "up" : "down";
    let t = (time - LOOK) / 1000; // since it jumped
    // Left for another page, which keeps this one to come back to
    if (!canvas.isConnected) return canvas.remove();

    pen.setTransform(scale, 0, 0, scale, left * scale, above * scale);
    pen.imageSmoothingEnabled = false;
    pen.clearRect(-left, -above, width, ground + above);
    pen.save();
    if (t < 0) {
      // Just a head, and a look each way
      behind(HOLE);
      pen.translate(HOLE, Math.round(HOLE + 12 - 26 * Math.min(1, time / 220)));
      if (time > 600 && time < 1100) pen.scale(-1, 1);
      pen.drawImage(birdSprite(kind, "stand"), 9, 0, 8, 12, -3.5 * size, 0, 8 * size, 12 * size);
    } else if (t < rise) {
      // The head starts where it was, and the body ends up centered on the hole
      behind(HOLE);
      bird(flap, HOLE - 3.5 * size * (1 - t / rise), HOLE + 18 - jump * t + (gravity * t * t) / 2);
    } else if ((t -= rise) < glide) {
      const feet = top + fall * (t - slow * (1 - Math.exp(-t / slow)));
      const bob = 3 * Math.sin((time / 110) * Math.PI);
      bird(flap, swayed(t), Math.min(ground, feet + bob), swayed(t + 0.02) < swayed(t));
    } else if ((t -= glide) < 0.8) {
      // Catches its breath, then turns to the hole
      bird("stand", landing, ground, t > 0.45);
    } else {
      t -= 0.8;
      const over = hop / gravity; // when it's highest, and right above the hole
      const feet = ground - hop * t + (gravity * t * t) / 2;
      if (t > over) behind(ground - HOLE);
      if (feet > ground + 12) return canvas.remove();
      bird(t < over ? "up" : "step", landing + (HOLE - landing) * Math.min(1, t / over), feet, true);
    }
    pen.restore();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/* A small chicken peeks out from behind a word, jumps down, and runs into the nearest bottom hole */
function escape(word: HTMLElement) {
  const board = word.closest<HTMLElement>(".daughter")!;
  if (board.querySelectorAll(".loose-chicken").length >= 10) return;
  const size = 2;
  const box = word.getBoundingClientRect();
  const edge = board.getBoundingClientRect();
  const ground = board.offsetHeight;
  const start = box.left + box.width / 2 - edge.left;
  const line = box.top - edge.top + 3; // top of the word, which hides what's below it
  const hole = start < board.offsetWidth / 2 ? HOLE : board.offsetWidth - HOLE;
  const left = hole < start;
  const edgeOfHole = hole + (left ? 52 : -52);

  const canvas = document.createElement("canvas");
  canvas.className = "loose-chicken";
  canvas.ariaHidden = "true";
  canvas.width = 18;
  canvas.height = 16;
  const pen = canvas.getContext("2d")!;
  board.append(canvas);

  const kind = pickKind();
  const gravity = 1500; // px/s²
  const jump = 380; // px/s
  const look = 1; // seconds
  const head = line + 7 * size; // where its feet are while only the head shows
  const fall = (jump + Math.sqrt(jump * jump + 2 * gravity * (ground - head))) / gravity;
  const run = Math.abs(edgeOfHole - start) / 300;
  const hop = 430;
  const over = hop / gravity;

  // Everything below `cut` is hidden
  const show = (pose: Pose, x: number, feet: number, facingLeft: boolean, cut = Infinity) => {
    pen.clearRect(0, 0, 18, 16);
    pen.drawImage(birdSprite(kind, pose), 0, 0);
    const top = Math.round(feet - 16 * size);
    canvas.style.transform = `translate(${Math.round(x - 9 * size)}px, ${top}px) scaleX(${facingLeft ? -1 : 1})`;
    canvas.style.clipPath = `inset(-4px -4px ${Math.max(-4, top + 16 * size - cut)}px)`;
  };

  let since = 0;
  const frame = (now: number) => {
    since ||= now;
    if (!canvas.isConnected) return canvas.remove();
    let t = (now - since) / 1000;
    const flap: Pose = Math.floor(t * 9) % 2 ? "up" : "down";
    if (t < look) {
      // Up behind the word, and a look each way
      const up = Math.min(1, t / 0.2);
      show("stand", start, head + 16 * size * (1 - up), t > 0.35 && t < 0.7 ? !left : left, line);
    } else if ((t -= look) < fall) {
      const feet = head - jump * t + (gravity * t * t) / 2;
      show(flap, start, feet, left, t < jump / gravity ? line : Infinity);
    } else if ((t -= fall) < run) {
      const pose = Math.floor(t / 0.06) % 2 ? "step" : "stand";
      show(pose, start + (edgeOfHole - start) * (t / run), ground - (pose === "step" ? size : 0), left);
    } else {
      t -= run;
      const feet = ground - hop * t + (gravity * t * t) / 2;
      if (t > over && feet > ground - 4) return canvas.remove();
      show(t < over ? "up" : "step", edgeOfHole + (hole - edgeOfHole) * Math.min(1, t / over), feet, left, t > over ? ground - HOLE + 8 : Infinity);
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

document.addEventListener("click", (event) => {
  const word = (event.target as Element).closest<HTMLElement>(".game-stardew");
  if (!word) return;
  // Without motion, it grows some grass instead
  if (calm.matches) meadowBy(word.closest(".daughter")!.querySelector(".meadow-hole")!).click(false);
  else escape(word);
});

let timer = 0;

/* Shows the hint, unless someone already found the meadow. Called again when a page is swapped in. */
export function watchHoles() {
  clearTimeout(timer);
  const hole = document.querySelector("body > main .meadow-hole");
  if (!hole || calm.matches) return;
  timer = window.setTimeout(() => {
    if (document.hidden) document.addEventListener("visibilitychange", watchHoles, { once: true });
    else if (hole.isConnected && !meadowBy(hole).stage) flutter(hole.parentElement!);
  }, HINT_AFTER);
}

restoreMeadow(document);
watchHoles();
