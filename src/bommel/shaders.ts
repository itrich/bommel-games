/** The programs for the graphics card. */
import { LAYOUT } from './mesh';
import { LOOKS_AT_US, PERSPECTIVE } from './pompon';

const TYPES = ['', 'float', 'vec2', 'vec3'];
const corner = Object.entries(LAYOUT)
  .map(([name, size], index) => `layout(location = ${index}) in ${TYPES[size]} ${name};`)
  .join('\n');

/** From pixels on the canvas to what the graphics card counts in. */
const TO_SCREEN = `
uniform vec2 canvas;
vec4 toScreen(vec2 spot, float depth) {
  return vec4(spot / canvas * vec2(2, -2) + vec2(-1, 1), depth, 1);
}`;

/**
 * Bends the petals and lights them. `awake` goes from 0 to 1 once: at 0 the pompon looks like the drawing, then it slowly
 * turns into paper, a little earlier where the light comes from. Petals that go through each other start one behind the
 * other, as they are drawn.
 */
export const PETALS = `#version 300 es
${corner}
uniform mat3 turn;
uniform vec2 middle;
uniform float radius, depth, seconds, awake, free;
uniform vec3 light, wind;
uniform vec4 finger; // where on the pompon, and how strongly
out float paperTone, sketchTone, along, fromFold, paperness, hasLine;
${TO_SCREEN}

void main() {
  vec3 lookingAt = turn * facing;
  float shaded = .5 - .5 * dot(lookingAt, light);
  paperness = smoothstep(0., 1., awake * 1.4 - shaded * .4);

  float loose = far * far;      // the tip moves, the foot is tied
  float own = tone * 40.;       // no two petals move alike
  vec3 bent = place;
  bent += loose * wind * (.75 + .25 * sin(seconds * 9. + own * 7.));
  bent += loose * free * .012 * sin(seconds * 1.7 + own * 5. + facing.zxy * 6.);
  float touched = free * finger.w * smoothstep(.75, 0., distance(facing, finger.xyz));
  vec3 aside = normalize(facing - finger.xyz + .001);
  bent += loose * touched * (.16 * aside - .1 * facing + .05 * sin(seconds * 23. + own * 9.));
  bent = turn * bent;

  float lit = .5 + .5 * dot(turn * normalize(mix(facing, normal, .35)), light);
  paperTone = lit * 1.12 + tone - .09;
  sketchTone = drawnTone / 9.;
  hasLine = step(${LOOKS_AT_US}, facing.z);
  along = far;
  fromFold = fold;
  gl_Position = toScreen(middle + bent.xy * (1. + bent.z * ${PERSPECTIVE}) * radius, depth - mix(drawnDepth, bent.z, awake) * .1);
}`;

export const PAPER = `#version 300 es
precision mediump float;
in float paperTone, sketchTone, along, fromFold, paperness, hasLine;
uniform vec3 dark, main_, bright, wall;
uniform bool isShadow;
out vec4 colour;

vec3 paint(float tone) {
  tone = clamp(tone, 0., 1.);
  return tone < .5 ? mix(dark, main_, tone * 2.) : mix(main_, bright, tone * 2. - 1.);
}

void main() {
  // Darker where other petals cover it, and in the fold.
  float covered = 1. - smoothstep(.35, .8, along);
  float inFold = step(.35, along) * (1. - smoothstep(0., .12, fromFold));
  vec3 paper = paint(paperTone - .3 * covered - .07 * inFold);

  float line = hasLine * step(.5, along) * step(along, .85) * (1. - smoothstep(.03, .05, fromFold));
  vec3 sketch = mix(paint(sketchTone), paint(1. / 9.), line * .55);

  colour = vec4(isShadow ? wall : mix(sketch, paper, paperness), 1);
}`;

export const THREAD = `#version 300 es
uniform vec2 from, to;
uniform float thickness, depth;
${TO_SCREEN}

void main() {
  vec2 way = to - from;
  vec2 beside = normalize(vec2(-way.y, way.x)) * thickness;
  gl_Position = toScreen(from + way * float(gl_VertexID / 2) + beside * (float(gl_VertexID % 2) - .5), depth);
}`;

export const PLAIN = `#version 300 es
precision mediump float;
uniform vec3 paint;
out vec4 colour;
void main() {
  colour = vec4(paint, 1);
}`;
