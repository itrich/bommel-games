/** The still picture of the pompon as SVG. Only the build needs it, browsers get the finished shapes. */
import { ACROSS, type Colour, COLOURS, drawnDepth, drawnTone, facing, FAR, HALF, LOOKS_AT_US, PERSPECTIVE, type Petal, petals, point, SCALE, type Vector, weave } from './pompon';

type Spot = [number, number];

export const VIEW_BOX = `${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`;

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

const flat = ([x, y, z]: Vector) => [x, y].map((value) => Math.round(value * (1 + z * PERSPECTIVE) * SCALE)) as Spot;

const path = (spots: Spot[]) => `M${spots.map((spot) => spot.join(' ')).join(' ')}`;
const surface = (outlines: Spot[][]) => outlines.map((outline) => `${path(outline)}Z`).join('');

/** On which side of the line from a to b a spot lies, positive to the right. */
const side = ([ax, ay]: Spot, [bx, by]: Spot, [x, y]: Spot) => (bx - ax) * (y - ay) - (by - ay) * (x - ax);

/** The lines around the triangles a petal has in WebGL. Lines between two triangles cancel each other out. */
function outlines(petal: Petal) {
  const lines: [Spot, Spot][] = [];
  const isSame = ([ax, ay]: Spot, [bx, by]: Spot) => ax === bx && ay === by;
  const add = (from: Spot, to: Spot) => {
    const back = lines.findIndex((line) => isSame(line[0], to) && isSame(line[1], from));
    if (back < 0) lines.push([from, to]);
    else lines.splice(back, 1);
  };
  for (const half of [-1, 1]) {
    const corners = FAR.flatMap((far) => ACROSS.map((across) => flat(point(petal, half * across, far))));
    for (const triangle of weave(FAR.length, ACROSS.length)) {
      const [a, b, c] = triangle.map((corner) => corners[corner]!) as [Spot, Spot, Spot];
      // All the same way round, also where we see the back of the petal.
      for (const [from, to] of side(a, b, c) > 0 ? [[a, b], [b, c], [c, a]] : [[a, c], [c, b], [b, a]]) add(from!, to!);
    }
  }

  const loops: Spot[][] = [];
  while (lines.length) {
    const loop = [lines[0]![0]];
    for (let next = 0; next >= 0; next = lines.findIndex(([from]) => isSame(from, loop.at(-1)!))) loop.push(lines.splice(next, 1)[0]![1]);
    loops.push(loop.slice(1));
  }
  return loops;
}

/** Whether the outlines go around the spot, counted as SVG does. */
const covers = (outlines: Spot[][], spot: Spot) =>
  outlines.reduce(
    (sum, outline) =>
      outline.reduce((turns, to, index) => {
        const from = outline.at(index - 1)!;
        const [above, below] = [from[1] <= spot[1], to[1] <= spot[1]];
        return above === below || side(from, to, spot) > 0 !== above ? turns : turns + (above ? 1 : -1);
      }, sum),
    0,
  ) !== 0;

/**
 * Leaves out what nobody sees: paints the shapes one after the other on squared paper and looks what remains. Only the
 * paper further than `beyond` from the middle counts.
 */
function visible<Shape extends { outlines: Spot[][] }>(shapes: Shape[], beyond = 0) {
  const seen = new Set<Shape | undefined>();
  for (let x = -HALF; x <= HALF; x += 5) {
    for (let y = -HALF; y <= HALF; y += 5) {
      if (Math.hypot(x, y) >= beyond) seen.add(shapes.findLast(({ outlines }) => covers(outlines, [x, y])));
    }
  }
  return shapes.filter((shape) => seen.has(shape));
}

/** One shape per petal from back to front, with its tone from 0 to 9. */
function draw() {
  const shapes = petals()
    .map((petal) => ({
      depth: drawnDepth(petal),
      outlines: outlines(petal),
      fold: facing(petal)[2] > LOOKS_AT_US ? path([0.5, 0.85].map((far) => flat(point(petal, 0, far)))) : undefined,
      tone: drawnTone(petal),
    }))
    .sort((a, b) => a.depth - b.depth);
  return visible(shapes).map(({ outlines, fold, tone }) => ({ outline: surface(outlines), fold, tone }));
}

/** The shadow on the wall: a circle this large, and the petals that stick out of it. */
export const SHADOW_CIRCLE = 330;
function castShadow() {
  const shapes = petals().map((petal) => ({ outlines: outlines(petal) }));
  return visible(shapes, SHADOW_CIRCLE).map(({ outlines }) => surface(outlines)).join('');
}

/** Each page needs them, so they are only worked out once. */
export const [drawing, silhouette] = [draw(), castShadow()];
