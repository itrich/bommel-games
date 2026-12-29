/** Draws pompons, their threads and their shadows on the wall onto a canvas. */
import { LAYOUT, mesh } from './mesh';
import { type Colour, COLOURS, HALF, LIGHT, SCALE, type Vector } from './pompon';
import { PAPER, PETALS, PLAIN, THREAD } from './shaders';

/** A pompon as it hangs right now. Lengths in CSS pixels, angles in radians. */
export interface Hanging {
  colour: Colour;
  threadColour: string;
  /** Where the thread is tied at the top, and how long it is down to the middle of the pompon. */
  x: number;
  reach: number;
  /** As wide and high as the drawing. */
  size: number;
  /** How far away its shadow falls. */
  shadow: number;
  /** How it was tied to the thread. */
  tilt: number;
  /** Swung clockwise, towards us, and turned around the thread. */
  side: number;
  front: number;
  twist: number;
  /** What bends the petals: the air, and a finger at a place on the pompon, from 0 to 1. */
  wind: Vector;
  finger: Vector;
  ruffled: number;
}

const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as Vector;

/** Turned around the thread, then swung towards us, then to the side. The matrix column by column. */
function rotation({ side, front, twist, tilt }: Hanging) {
  const [cosS, sinS] = [Math.cos(side + tilt), Math.sin(side + tilt)];
  const [cosF, sinF] = [Math.cos(front), Math.sin(front)];
  const [cosT, sinT] = [Math.cos(twist), Math.sin(twist)];
  return [
    [cosS * cosT - sinS * sinF * sinT, sinS * cosT + cosS * sinF * sinT, -cosF * sinT],
    [-sinS * cosF, cosS * cosF, sinF],
    [cosS * sinT + sinS * sinF * cosT, sinS * sinT - cosS * sinF * cosT, cosF * cosT],
  ].flat();
}

function link(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

  const places = new Map<string, WebGLUniformLocation | null>();
  const set = (name: string, value: number | readonly number[]) => {
    if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
    const place = places.get(name)!;
    if (typeof value === 'number') gl.uniform1f(place, value);
    else if (value.length === 2) gl.uniform2fv(place, value);
    else if (value.length === 3) gl.uniform3fv(place, value);
    else if (value.length === 4) gl.uniform4fv(place, value);
    else gl.uniformMatrix3fv(place, false, value);
  };
  /** Draws with this program from now on, with these values. */
  return (values: Record<string, number | readonly number[]>) => {
    gl.useProgram(program);
    for (const [name, value] of Object.entries(values)) set(name, value);
  };
}

/** Nothing if this browser has no graphics card for it. */
export function createStage(canvas: HTMLCanvasElement, wallColour: string) {
  const gl = canvas.getContext('webgl2', { antialias: true, failIfMajorPerformanceCaveat: true });
  if (!gl) return;
  const leave = (): undefined => {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  const names = gl.getExtension('WEBGL_debug_renderer_info');
  const card = String(gl.getParameter(names?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
  const isDrawnByProcessor = /swiftshader|llvmpipe|software|basic render/i.test(card);
  if (isDrawnByProcessor) return leave();

  const usePaper = link(gl, PETALS, PAPER);
  const useThread = link(gl, THREAD, PLAIN);
  if (!usePaper || !useThread) return leave();

  const { values, triangles, numbers } = mesh();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW);
  let offset = 0;
  for (const [index, size] of Object.values(LAYOUT).entries()) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, numbers * 4, offset * 4);
    offset += size;
  }
  gl.enable(gl.DEPTH_TEST);

  const wall = rgb(wallColour);
  let size = [1, 1];

  return {
    leave,

    resize(width: number, height: number, sharpness: number) {
      size = [width, height];
      canvas.width = Math.round(width * sharpness);
      canvas.height = Math.round(height * sharpness);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },

    /** From back to front. `awake` from 0, like the drawing, to 1, all paper; `free` likewise for the petals' own movement. */
    draw(pompons: Hanging[], { seconds, awake, free }: { seconds: number; awake: number; free: number }) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      const drawPompon = (one: Hanging, middle: [number, number], depth: number, isShadow: boolean) => {
        const [dark, main_, bright] = COLOURS[one.colour].map(rgb) as [Vector, Vector, Vector];
        usePaper({
          canvas: size,
          middle,
          radius: (one.size / 2) * (SCALE / HALF) * (1 + Math.sin(one.front) * 0.45),
          depth,
          turn: rotation(one),
          light: LIGHT,
          seconds,
          awake,
          free,
          wind: one.wind,
          finger: [...one.finger, one.ruffled],
          dark,
          main_,
          bright,
          wall,
          isShadow: Number(isShadow),
        });
        gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);
      };

      const hanging = pompons.map((one) => ({
        one,
        x: one.x - Math.sin(one.side) * one.reach,
        y: Math.cos(one.side) * Math.cos(one.front) * one.reach,
      }));
      // All shadows first: they fall on the wall, not on another pompon.
      for (const { one, x, y } of hanging) {
        const away = one.shadow * (1 + Math.sin(one.front) * 2);
        drawPompon(one, [x + away, y + away], 0.85, true);
      }
      for (const [index, { one, x, y }] of hanging.entries()) {
        const depth = 0.5 - index * 0.25;
        useThread({ canvas: size, from: [one.x, -2], to: [x, y], thickness: 2, depth: depth + 0.02, paint: rgb(one.threadColour) });
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        drawPompon(one, [x, y], depth, false);
      }
    },
  };
}

export type Stage = NonNullable<ReturnType<typeof createStage>>;
