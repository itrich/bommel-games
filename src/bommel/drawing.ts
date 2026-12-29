/** The still picture of the pompon as SVG. Only the build needs it, browsers get the finished shapes. */
import { type Colour, COLOURS, drawnTone, HALF, PERSPECTIVE, type Petal, petals, point, SCALE, type Vector } from './pompon';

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

/** Once around a petal: up one side, along the tip and down the other. Mostly corners that mesh.ts has too. */
const AROUND: Spot[] = [
  ...[0, 0.2, 0.55, 0.82].map((far): Spot => [-1, far]),
  ...[-1, -0.7, -0.35, 0, 0.35, 0.7, 1].map((side): Spot => [side, 1]),
  ...[0.82, 0.55, 0.2, 0].map((far): Spot => [1, far]),
];
const edge = (petal: Petal) => AROUND.map(([side, far]) => flat(point(petal, side, far)));
const path = (spots: Spot[]) => `M${spots.map((spot) => spot.join(' ')).join(' ')}`;

/** Leaves out what is hidden behind others: paints them one after the other on squared paper and looks what remains. */
function visible<Shape extends { edge: Spot[] }>(shapes: Shape[]) {
  const seen = new Map<Shape, number>();
  for (let x = -HALF; x <= HALF; x += 6) {
    for (let y = -HALF; y <= HALF; y += 6) {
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

/** One shape per petal from back to front, with its tone from 0 to 9. */
export function drawing() {
  const shapes = petals()
    .filter(({ out }) => out[2] > -0.35)
    .map((petal) => ({
      depth: point(petal, 0, 0.7)[2],
      edge: edge(petal),
      // At the rim a petal shows us its edge, no fold.
      fold: petal.out[2] > 0.3 ? path([0.5, 0.85].map((far) => flat(point(petal, 0, far)))) : undefined,
      tone: drawnTone(petal),
    }))
    .sort((a, b) => a.depth - b.depth);
  return visible(shapes).map(({ edge, fold, tone }) => ({ outline: `${path(edge)}Z`, fold, tone }));
}

/** The shadow on the wall: the petals at the rim, the page puts a circle behind them. */
export function silhouette() {
  const rim = petals().filter(({ out }) => Math.abs(out[2]) < 0.35);
  return rim.map((petal) => `${path(edge(petal))}Z`).join('');
}
