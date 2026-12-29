/**
 * The paper pompon: where its petals sit, how they are bent and how the light falls on them. Two pictures come from it, the
 * drawing (drawing.ts) and the one in WebGL (mesh.ts, webgl.ts).
 *
 * x points right, y down, z towards us. A petal's tip is about 1 away from the middle.
 */
export type Vector = [number, number, number];

export interface Petal {
  /** From the middle of the pompon to the petal, and the two directions along its surface: to the tip and across. */
  out: Vector;
  along: Vector;
  across: Vector;
  length: number;
  width: number;
  /** How far it lies down: 0 stands up, 1 lies flat. */
  lean: number;
  /** Its tip is cut unevenly, each a little differently. */
  cut: number;
  /** Lighter or darker than its neighbours. */
  tone: number;
}

/** Shadow, colour, light. */
export const COLOURS = {
  raspberry: ['#86123a', '#cf2a5b', '#f58aa6'],
  marigold: ['#b8620c', '#f0a427', '#ffe093'],
  petrol: ['#0e4a59', '#22869a', '#96d5d8'],
} as const;

export type Colour = keyof typeof COLOURS;

/** Where the light comes from. */
export const LIGHT = normalize([-0.5, -0.72, 0.48]);
/** How much larger something looks that is 1 closer to us. */
export const PERSPECTIVE = 0.14;
/** The dark ball inside, the petals are tied around it. */
export const CORE = 0.6;

/** In a square picture of 2 × HALF, a petal's tip is SCALE away from the middle. */
export const SCALE = 400;
export const HALF = 440;

const RINGS = 19;
/** Petals in the fullest ring. */
const FULL_RING = 24;

export function normalize([x, y, z]: Vector): Vector {
  const length = Math.hypot(x, y, z);
  return [x / length, y / length, z / length];
}

/** Always the same pompon. */
function dice(seed: number) {
  return (from: number, to: number) => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return from + ((to - from) * seed) / 4294967296;
  };
}

/** Rings of petals around the axis that points at us, each petal bent away from it. */
export function petals(): Petal[] {
  const random = dice(4);
  return Array.from({ length: RINGS }, (_, ring) => {
    const polar = ((ring + 0.25) / RINGS) * Math.PI;
    const count = Math.max(4, Math.round(Math.sin(polar) * FULL_RING));
    return Array.from({ length: count }, (_, index): Petal => {
      const angle = ((index + (ring % 2) / 2 + random(-0.16, 0.16)) / count) * 2 * Math.PI;
      const tilt = polar + random(-0.04, 0.04);
      const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
      return {
        out: [Math.sin(tilt) * cos, Math.sin(tilt) * sin, Math.cos(tilt)],
        along: [Math.cos(tilt) * cos, Math.cos(tilt) * sin, -Math.sin(tilt)],
        across: [-sin, cos, 0],
        length: random(0.42, 0.5),
        width: (0.14 + 0.03 * Math.sin(polar)) * random(0.9, 1.12),
        lean: 0.34 + 0.1 * Math.min(1, polar) + random(-0.05, 0.05),
        cut: random(0, 6.28),
        tone: (ring % 2 ? 0.045 : -0.045) + random(-0.1, 0.1),
      };
    });
  }).flat();
}

/** Where a petal has corners: from its foot to its tip, and from the fold to its edge. Both pictures take the same. */
export const FAR = [0, 0.3, 0.6, 0.8, 1];
export const ACROSS = [0, 0.35, 0.7, 1];

/** Joins corners that lie in rows to triangles. */
export function weave(rows: number, columns: number) {
  const triangles: [number, number, number][] = [];
  for (let row = 0; row < rows - 1; row++) {
    for (let column = 0; column < columns - 1; column++) {
      const corner = row * columns + column;
      triangles.push([corner, corner + 1, corner + columns], [corner + columns, corner + 1, corner + columns + 1]);
    }
  }
  return triangles;
}

/** A point of a petal: `side` from -1 to 1 across it, `far` from 0 at its foot to 1 at its tip. */
export function point({ out, along, across, length, width, lean, cut }: Petal, side: number, far: number): Vector {
  const half =
    width * (far < 0.6 ? 0.45 + 0.55 * Math.sin((far / 0.6) * (Math.PI / 2)) : 1 - 0.62 * ((far - 0.6) / 0.4) ** 2.2);
  far *= 1 + far * far * (0.08 * Math.sin(side * 3 + cut) - 0.1 * side * side);
  const up = CORE + length * (far * (1 - lean * 0.5) - far * far * lean * 0.42);
  const forward = length * (far * lean * 0.7 + far * far * lean * 0.75);
  // Folded along the middle, the edges stand up a little.
  const fold = Math.abs(side) * half * 0.34;
  return [0, 1, 2].map(
    (axis) => out[axis]! * (up + fold) + along[axis]! * (forward - fold * 0.3) + across[axis]! * side * half,
  ) as Vector;
}

/** Which way a petal counts as facing for the light: outwards, so the pompon as a whole looks round. */
export function facing({ out, along }: Petal): Vector {
  return normalize([0, 1, 2].map((axis) => out[axis]! + along[axis]! * 0.25) as Vector);
}

/** In the drawing only petals that face us more than this have a line for their fold, at the rim we see their edge. */
export const LOOKS_AT_US = 0.3;

/** The drawing paints whole petals from back to front, by this depth. */
export const drawnDepth = (petal: Petal) => point(petal, 0, 0.7)[2];

/** The one tone a petal has in the drawing, from 0 (shadow) to 9 (light). */
export function drawnTone(petal: Petal) {
  const lit = facing(petal).reduce((sum, value, axis) => sum + value * LIGHT[axis]!, 0) * 0.5 + 0.5;
  return Math.min(9, Math.max(0, Math.floor((lit * 0.95 + petal.tone - 0.08) * 10)));
}
