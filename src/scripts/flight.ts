/* The made-up flight on the home page's telemetry screen (Board.astro). Not
   flight data: a boost, a coast to the top, and a descent under parachutes. */
export interface Sample {
  altitude: number; // ft
  velocity: number; // ft/s
  state: string;
}

const STEP = 0.1; // seconds

function simulate() {
  const samples: Sample[] = [];
  let altitude = 0;
  let velocity = 0;
  let apogee = false;
  for (let t = 0; altitude >= 0 && t < 120; t += STEP) {
    const boost = t < 2.6;
    const drag = 0.00011 * velocity * Math.abs(velocity);
    velocity += (boost ? 235 : -32.2 - drag) * STEP;
    if (velocity < 0) apogee = true;
    if (apogee) velocity = Math.max(velocity, altitude > 900 ? -115 : -45);
    altitude += velocity * STEP;
    const state = boost ? "Boost" : Math.abs(velocity) < 40 && altitude > 900 ? "Apogee" : !apogee ? "Coast" : altitude > 900 ? "Drogue" : "Main";
    samples.push({ altitude: Math.max(0, altitude), velocity, state });
  }
  samples.push({ altitude: 0, velocity: 0, state: "Landed" });
  return samples;
}

export const flight = simulate();
export const top = flight.reduce((best, { altitude }, i) => (altitude > flight[best].altitude ? i : best), 0);

/* The plot, in the units of the screen's drawing */
const PLOT = { left: 6, right: 234, top: 60, bottom: 132 };
export const plot = flight.map(({ altitude }, i) => [
  +(PLOT.left + (i / (flight.length - 1)) * (PLOT.right - PLOT.left)).toFixed(1),
  +(PLOT.bottom - (altitude / flight[top].altitude) * (PLOT.bottom - PLOT.top)).toFixed(1),
]);

export const readout = ({ altitude, velocity, state }: Sample) => ({
  altitude: Math.round(altitude).toLocaleString("en-US"),
  velocity: `${Math.round(velocity)} ft/s`,
  state,
});
