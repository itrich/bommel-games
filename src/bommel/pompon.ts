/**
 * The paper pompon: where its petals sit and how they are bent. The build draws the still picture from it (Page.astro),
 * webgl.ts the moving one, so nobody sees the change from one to the other.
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

/** Where the light comes from, and how much closer things look that are closer. webgl.ts uses the same. */
export const LIGHT = normalize([-0.5, -0.72, 0.48]);
export const DEPTH = 0.14;

const RINGS = 19;
const FOOT = 0.6;
/** The dark ball the petals are tied around. */
export const CORE = 0.6;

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
    const count = Math.max(4, Math.round(Math.sin(polar) * 24));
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

/** A point of a petal: `side` from -1 to 1 across it, `far` from 0 at its foot to 1 at its tip. */
export function point({ out, along, across, length, width, lean, cut }: Petal, side: number, far: number): Vector {
  const half =
    width * (far < 0.6 ? 0.45 + 0.55 * Math.sin((far / 0.6) * (Math.PI / 2)) : 1 - 0.62 * ((far - 0.6) / 0.4) ** 2.2);
  far *= 1 + far * far * (0.08 * Math.sin(side * 3 + cut) - 0.1 * side * side);
  const up = FOOT + length * (far * (1 - lean * 0.5) - far * far * lean * 0.42);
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

function mix(from: string, to: string, share: number) {
  const parts = [1, 3, 5].map((at) => {
    const [a, b] = [from, to].map((colour) => parseInt(colour.slice(at, at + 2), 16)) as [number, number];
    return Math.round(a + (b - a) * share);
  });
  return `#${parts.map((part) => part.toString(16).padStart(2, '0')).join('')}`;
}

/** Ten tones from shadow to light. */
export function tones(colour: Colour) {
  const [dark, main, light] = COLOURS[colour];
  return Array.from({ length: 10 }, (_, tone) =>
    tone < 4.5 ? mix(dark, main, tone / 4.5) : mix(main, light, (tone - 4.5) / 4.5),
  );
}

const flat = ([x, y, z]: Vector) => [x, y].map((value) => Math.round(value * (1 + z * DEPTH) * 400)) as [number, number];

/** A soft line through the middles between the points. */
function outline(points: [number, number][]) {
  const middle = (index: number) => {
    const [a, b] = [points[index % points.length]!, points[(index + 1) % points.length]!];
    return `${Math.round((a[0] + b[0]) / 2)} ${Math.round((a[1] + b[1]) / 2)}`;
  };
  return `M${middle(0)}Q${points.map((_, index) => `${points[(index + 1) % points.length]!.join(' ')} ${middle(index + 1)}`).join(' ')}Z`;
}

/** Leaves out what is hidden behind others: paints them one after the other on squared paper and looks what remains. */
function visible<Shape extends { edge: [number, number][] }>(shapes: Shape[]) {
  const seen = new Map<Shape, number>();
  for (let x = -440; x <= 440; x += 6) {
    for (let y = -440; y <= 440; y += 6) {
      const top = shapes.findLast(({ edge }) =>
        edge.reduce((inside, [ax, ay], index) => {
          const [bx, by] = edge.at(index - 1)!;
          return ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax ? !inside : inside;
        }, false),
      );
      if (top) seen.set(top, (seen.get(top) ?? 0) + 1);
    }
  }
  return shapes.filter((shape) => (seen.get(shape) ?? 0) > 5);
}

/** The still picture: one shape per petal from back to front, with its tone from 0 to 9. */
export function drawing() {
  const shapes = petals()
    .filter(({ out }) => out[2] > -0.35)
    .map((petal) => {
      const lit = facing(petal).reduce((sum, value, axis) => sum + value * LIGHT[axis]!, 0) * 0.5 + 0.5;
      const at = (side: number, far: number) => flat(point(petal, side, far));
      return {
        depth: point(petal, 0, 0.7)[2],
        edge: [at(-1, 0.1), at(-1, 0.65), ...[-1, -0.4, 0.1, 0.5, 1].map((side) => at(side, 1)), at(1, 0.65), at(1, 0.1)],
        // At the rim a petal shows us its edge, no fold.
        fold: petal.out[2] > 0.3 ? `M${at(0, 0.5).join(' ')}L${at(0, 0.85).join(' ')}` : undefined,
        tone: Math.min(9, Math.max(0, Math.floor((lit * 0.95 + petal.tone - 0.08) * 10))),
      };
    })
    .sort((a, b) => a.depth - b.depth);
  return visible(shapes).map(({ edge, ...shape }) => ({ ...shape, outline: outline(edge) }));
}

/** The shadow on the wall. */
export function silhouette() {
  return petals()
    .filter(({ out }) => Math.abs(out[2]) < 0.35)
    .map((petal) => outline([[-1, 0.1], [-1, 1], [0, 1], [1, 1], [1, 0.1]].map(([side, far]) => flat(point(petal, side!, far!)))))
    .join('');
}
