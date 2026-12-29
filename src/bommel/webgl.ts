/** Draws the pompons on a canvas over the still ones, their threads and their shadows on the wall included. */
import { COLOURS, CORE, DEPTH, type Colour, facing, LIGHT, petals, point, type Vector } from './pompon';

export interface Hanging {
  colour: Colour;
  /** In CSS pixels: where the thread is tied, how long it is down to the middle, how big the pompon is. */
  x: number;
  reach: number;
  radius: number;
  thread: string;
  /** How far away its shadow falls. */
  away: number;
  /** Turned on its thread's axis when it was made, in radians. */
  turn: number;
  /** Radians: to the side, towards us, around the thread. */
  side: number;
  front: number;
  twist: number;
  /** How the air moves its petals, and where a finger ruffles them. */
  wind: Vector;
  finger: Vector;
  ruffled: number;
}

const ACROSS = [0, 0.35, 0.7, 1];
const FAR = [0, 0.2, 0.4, 0.55, 0.7, 0.82, 0.92, 1];
const VALUES = 12;

const PETALS = `#version 300 es
layout(location=0) in vec3 place;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 facing;
layout(location=3) in vec3 paper; // far along the petal, its tone, away from the fold
uniform mat3 turn;
uniform vec4 at;                  // middle x, y, z and radius in pixels
uniform vec4 view;                // width, height, depth of this pompon, time
uniform vec3 wind, light;
uniform vec4 finger;              // where on the pompon, how strongly
out float tone, far, fold;
void main() {
  vec3 p = place;
  float soft = paper.x * paper.x;
  float own = paper.y * 40.;
  p += soft * wind * (.75 + .25 * sin(view.w * 9. + own * 7.));
  p += soft * .012 * sin(view.w * 1.7 + own * 5. + facing.zxy * 6.);
  float near = finger.w * smoothstep(.75, .0, distance(facing, finger.xyz));
  p += soft * near * (.16 * normalize(facing - finger.xyz + .001) - .1 * facing + .05 * sin(view.w * 23. + own * 9.));
  p = turn * p;
  vec3 n = turn * normalize(mix(facing, normal, .35));
  float lit = dot(n, light) * .5 + .5;
  tone = lit * 1.12 + paper.y - .14;
  far = paper.x;
  fold = paper.z;
  float closer = 1. + p.z * ${DEPTH};
  vec2 q = at.xy + p.xy * closer * at.w;
  gl_Position = vec4(q / view.xy * vec2(2, -2) + vec2(-1, 1), view.z - p.z * .1, 1);
}`;

const PAPER = `#version 300 es
precision mediump float;
in float tone, far, fold;
uniform vec3 dark, main_, bright;
uniform float shadow;
out vec4 colour;
void main() {
  float t = tone - .3 * (1. - smoothstep(.35, .8, far)) - .07 * (1. - smoothstep(.0, .12, fold)) * step(.35, far);
  t = clamp(t, 0., 1.);
  vec3 paper = t < .45 ? mix(dark, main_, t / .45) : mix(main_, bright, (t - .45) / .5);
  colour = vec4(mix(paper, dark, shadow), 1);
}`;

const THREAD = `#version 300 es
uniform vec4 line, view;
uniform float thick;
void main() {
  vec2 way = line.zw - line.xy, off = normalize(vec2(-way.y, way.x)) * thick;
  vec2 q = line.xy + way * float(gl_VertexID / 2) + off * (float(gl_VertexID % 2) - .5);
  gl_Position = vec4(q / view.xy * vec2(2, -2) + vec2(-1, 1), view.z, 1);
}`;

const PLAIN = `#version 300 es
precision mediump float;
uniform vec3 paint;
out vec4 colour;
void main() { colour = vec4(paint, 1); }`;

/** Two halves per petal, so the fold between them stays sharp. */
function mesh() {
  const values: number[] = [];
  const corners: number[] = [];
  for (const petal of petals()) {
    const face = facing(petal);
    for (const half of [-1, 1]) {
      const first = values.length / VALUES;
      for (const far of FAR) {
        for (const across of ACROSS) {
          const place = point(petal, across * half, far);
          const [a, b] = [point(petal, (across + (across ? -0.05 : 0.05)) * half, far), point(petal, across * half, far + (far ? -0.03 : 0.03))];
          const [ax, ay, az] = a.map((value, axis) => value - place[axis]!) as Vector;
          const [bx, by, bz] = b.map((value, axis) => value - place[axis]!) as Vector;
          const normal: Vector = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
          const outwards = normal.reduce((sum, value, axis) => sum + value * petal.out[axis]!, 0) < 0 ? -1 : 1;
          const size = Math.hypot(...normal) * outwards;
          values.push(...place, ...normal.map((value) => value / size), ...face, far, petal.tone, across);
        }
      }
      for (let row = 0; row < FAR.length - 1; row++) {
        for (let column = 0; column < ACROSS.length - 1; column++) {
          const corner = first + row * ACROSS.length + column;
          const below = corner + ACROSS.length;
          corners.push(corner, corner + 1, below, below, corner + 1, below + 1);
        }
      }
    }
  }
  // The dark ball inside.
  const [first, rows, columns] = [values.length / VALUES, 8, 16];
  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const [polar, angle] = [(row / rows) * Math.PI, (column / columns) * 2 * Math.PI];
      const out = [Math.sin(polar) * Math.cos(angle), Math.sin(polar) * Math.sin(angle), Math.cos(polar)];
      values.push(...out.map((value) => value * CORE), ...out, ...out, 0, -1, 1);
      if (row === rows || column === columns) continue;
      const corner = first + row * (columns + 1) + column;
      corners.push(corner, corner + 1, corner + columns + 1, corner + columns + 1, corner + 1, corner + columns + 2);
    }
  }
  return { values: new Float32Array(values), corners: new Uint16Array(corners) };
}

const rgb = (hex: string) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255) as Vector;

/** Turned around the thread first, then swung to the front and to the side. Column by column. */
function rotation({ side, front, twist, turn }: Hanging) {
  const [cs, ss] = [Math.cos(side + turn), Math.sin(side + turn)];
  const [cf, sf] = [Math.cos(front), Math.sin(front)];
  const [ct, st] = [Math.cos(twist), Math.sin(twist)];
  return [
    cs * ct - ss * sf * st, ss * ct + cs * sf * st, -cf * st,
    -ss * cf, cs * cf, sf,
    cs * st + ss * sf * ct, ss * st - cs * sf * ct, cf * ct,
  ];
}

/** Nothing if this browser has no graphics card for it. */
export function createStage(canvas: HTMLCanvasElement, wall: string) {
  const gl = canvas.getContext('webgl2', { antialias: true, failIfMajorPerformanceCaveat: true });
  if (!gl) return;
  const names = gl.getExtension('WEBGL_debug_renderer_info');
  const card = String(gl.getParameter(names?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
  const leave = (): undefined => {
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  };
  // Drawn by the processor instead of a graphics card.
  if (/swiftshader|llvmpipe|software|basic render/i.test(card)) return leave();

  const program = (vertex: string, fragment: string) => {
    const made = gl.createProgram();
    for (const [kind, source] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(made, shader);
    }
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS)) return;
    const places = new Map<string, WebGLUniformLocation | null>();
    return {
      use: () => gl.useProgram(made),
      at: (name: string) => {
        if (!places.has(name)) places.set(name, gl.getUniformLocation(made, name));
        return places.get(name)!;
      },
    };
  };
  const paper = program(PETALS, PAPER);
  const thread = program(THREAD, PLAIN);
  if (!paper || !thread) return leave();

  const { values, corners } = mesh();
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, corners, gl.STATIC_DRAW);
  for (const index of [0, 1, 2, 3]) {
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, 3, gl.FLOAT, false, VALUES * 4, index * 12);
  }
  gl.enable(gl.DEPTH_TEST);

  const shade = rgb(wall);
  let [width, height] = [1, 1];

  return {
    leave,
    resize(toWidth: number, toHeight: number, sharpness: number) {
      [width, height] = [toWidth, toHeight];
      canvas.width = Math.round(width * sharpness);
      canvas.height = Math.round(height * sharpness);
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(hanging: Hanging[], seconds: number) {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      // All shadows first: they fall on the wall, not on another pompon.
      for (const shadow of [1, 0]) {
        for (const [index, one] of hanging.entries()) {
          const x = one.x - Math.sin(one.side) * one.reach;
          const y = Math.cos(one.side) * Math.cos(one.front) * one.reach;
          const radius = one.radius * (1 + Math.sin(one.front) * 0.45);
          const off = shadow * one.away * (1 + Math.sin(one.front) * 2);
          const depth = shadow ? 0.85 : 0.5 - index * 0.25;

          if (!shadow) {
            thread.use();
            gl.uniform4f(thread.at('line'), one.x, -2, x, y);
            gl.uniform4f(thread.at('view'), width, height, depth + 0.02, 0);
            gl.uniform1f(thread.at('thick'), 2);
            gl.uniform3fv(thread.at('paint'), rgb(one.thread));
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
          }

          paper.use();
          const colours = COLOURS[one.colour].map(rgb);
          gl.uniformMatrix3fv(paper.at('turn'), false, rotation(one));
          gl.uniform4f(paper.at('at'), x + off, y + off, 0, radius);
          gl.uniform4f(paper.at('view'), width, height, depth, seconds);
          gl.uniform3fv(paper.at('wind'), one.wind);
          gl.uniform4f(paper.at('finger'), ...one.finger, one.ruffled);
          gl.uniform3fv(paper.at('light'), LIGHT);
          gl.uniform3fv(paper.at('dark'), shadow ? shade : colours[0]!);
          gl.uniform3fv(paper.at('main_'), colours[1]!);
          gl.uniform3fv(paper.at('bright'), colours[2]!);
          gl.uniform1f(paper.at('shadow'), shadow);
          gl.drawElements(gl.TRIANGLES, corners.length, gl.UNSIGNED_SHORT, 0);
        }
      }
    },
  };
}

export type Stage = NonNullable<ReturnType<typeof createStage>>;
