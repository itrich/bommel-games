/** The pompon as triangles for the graphics card. */
import { CORE, drawnTone, facing, petals, point, type Vector } from './pompon';

/** What the shader knows about each corner, and how many numbers that takes. */
export const LAYOUT = { place: 3, normal: 3, facing: 3, far: 1, tone: 1, drawnTone: 1, fold: 1 };
const NUMBERS = Object.values(LAYOUT).reduce((sum, size) => sum + size);

/** Where a petal has corners: from the fold to its edge, from its foot to its tip. */
const ACROSS = [0, 0.35, 0.7, 1];
const FAR = [0, 0.2, 0.4, 0.55, 0.7, 0.82, 0.92, 1];

const minus = (a: Vector, b: Vector) => a.map((value, axis) => value - b[axis]!) as Vector;
const cross = ([ax, ay, az]: Vector, [bx, by, bz]: Vector): Vector => [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];

export function mesh() {
  const values: number[] = [];
  const triangles: number[] = [];

  /** Joins the corners added last, `columns` in a row, to a surface. */
  const weave = (first: number, columns: number) => {
    const rows = (values.length / NUMBERS - first) / columns;
    for (let row = 0; row < rows - 1; row++) {
      for (let column = 0; column < columns - 1; column++) {
        const corner = first + row * columns + column;
        triangles.push(corner, corner + 1, corner + columns, corner + columns, corner + 1, corner + columns + 1);
      }
    }
  };

  for (const petal of petals()) {
    const [faces, drawn] = [facing(petal), drawnTone(petal)];
    // Two halves, so the fold between them stays sharp.
    for (const half of [-1, 1]) {
      const first = values.length / NUMBERS;
      for (const far of FAR) {
        for (const across of ACROSS) {
          const place = point(petal, across * half, far);
          const beside = point(petal, (across + (across ? -0.05 : 0.05)) * half, far);
          const further = point(petal, across * half, far + (far ? -0.03 : 0.03));
          const normal = cross(minus(beside, place), minus(further, place));
          const isInwards = normal.reduce((sum, value, axis) => sum + value * petal.out[axis]!, 0) < 0;
          const length = Math.hypot(...normal) * (isInwards ? -1 : 1);
          values.push(...place, ...normal.map((value) => value / length), ...faces, far, petal.tone, drawn, across);
        }
      }
      weave(first, ACROSS.length);
    }
  }

  // The dark ball inside. Its tone is so low that it stays dark in any light.
  const first = values.length / NUMBERS;
  const [rows, columns] = [8, 16];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const [polar, angle] = [(row / rows) * Math.PI, (column / columns) * 2 * Math.PI];
      const out: Vector = [Math.sin(polar) * Math.cos(angle), Math.sin(polar) * Math.sin(angle), Math.cos(polar)];
      values.push(...out.map((value) => value * CORE), ...out, ...out, 0, -2, 0, 1);
    }
  }
  weave(first, columns + 1);

  return { values: new Float32Array(values), triangles: new Uint16Array(triangles), numbers: NUMBERS };
}
