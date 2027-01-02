/* The chicken leaderboard on About. meadow.ts decides who is on it and when it shows. */
export interface Score {
  name: string;
  robot: boolean;
  age: number; // seconds on the board
  eaten: number;
  gone?: boolean; // ran off
}

// Both lists are longer than the leaderboard, so nobody has to share
const NAMES = [
  "Nugget", "Henrietta", "Pip", "Biscuit", "Waffles", "Clementine", "Dumpling", "Mabel",
  "Pickles", "Noodle", "Marigold", "Peanut", "Butterscotch", "Maple", "Olive", "Eggatha",
  "Hennifer", "Mochi", "Boba", "Tofu", "Kimchi", "Dandelion", "Sir Clucks", "Toast",
  "Lamarcus", "Chicken", "Tender", "Drumstick", "Ned", "Nat", "Hen", "Eggs", "John Hand", "Feathers", "Atomic Bomb",
  "Cluckles", "Layer of Eggs", "Chow Mein", "Teriyaki", "Car", "Men", "Adobo", "Butter",
  "Tinga", "Piccata",
];
const ROBOT_NAMES = [
  "STM32Hen7", "Segfowl", "Hard Fowlt", "Bawk Converter", "Cluck Speed", "Peckduino",
  "Roost.exe", "Kernel Cluck", "I2Cheep", "Henbedded C", "Solder Beak",
  "Wi-Fly", "Eggception", "Null Nugget", "Ctrl+Hatch",
];

export function pickName(robot: boolean, taken: string[]) {
  const names = robot ? ROBOT_NAMES : NAMES;
  const free = names.filter((name) => !taken.includes(name));
  const from = free.length ? free : names;
  return from[Math.floor(Math.random() * from.length)];
}

/* Most eaten first, then whoever has been around longest */
export const ranked = (scores: Score[]) => [...scores].sort((a, b) => b.eaten - a.eaten || b.age - a.age);

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;

export function minimize(panel: HTMLElement, small: boolean) {
  panel.classList.toggle("small", small);
  const button = panel.querySelector("button")!;
  button.setAttribute("aria-expanded", String(!small));
}

export function showScores(panel: HTMLElement, scores: Score[]) {
  const nav = document.querySelector<HTMLElement>("body > .nav")!;
  panel.style.top = `${nav.offsetHeight}px`;
  panel.querySelector("tbody")!.replaceChildren(...scores.map(({ name, robot, age, eaten, gone }, i) => {
    const row = document.createElement("tr");
    row.classList.toggle("robot", robot);
    row.classList.toggle("gone", !!gone);
    for (const text of [i + 1, gone ? `${name} (ran off)` : name, clock(age), eaten]) {
      row.insertCell().textContent = String(text);
    }
    return row;
  }));
  panel.classList.add("open");
}
