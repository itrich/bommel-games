/** The raspberry pompon as an icon, as SVG. Only the build needs it. */
import sharp from 'sharp';
import { drawing, SHADOW_CIRCLE, silhouette, tones } from './drawing';
import { CORE, SCALE } from './pompon';

const COLOURS = tones('raspberry');
/** As in site.css and Bommel.astro. */
export const [SKY, SHADE, THREAD] = ['#d6ebee', '#b4d8df', '#a81a46'];

/** For the sign: petals per ring, how far they reach, and how much lighter the ring is than the outermost. */
const RINGS = [
  { count: 10, reach: 402, lift: 0 },
  { count: 8, reach: 275, lift: 1.2 },
  { count: 5, reach: 150, lift: 2.4 },
];
/** Once around a petal of the sign: how far along it, how far beside its middle. */
const PETAL = [[0.5, -1.25], [0.72, -0.85], [0.88, -0.55], [1, 0], [0.88, 0.55], [0.72, 0.85], [0.5, 1.25]] as const;

/** For browser tabs: the whole pompon would be mush at 16 pixels, so this one has few, large petals. */
export function sign() {
  const rings = RINGS.map(({ count, reach, lift }, ring) => {
    const half = (Math.PI * reach) / count;
    const petals = Array.from({ length: count }, (_, index) => {
      const angle = ((index + (ring % 2) / 2) / count) * 2 * Math.PI - Math.PI / 2 - 0.15;
      const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
      const spots = PETAL.map(([far, beside]) => {
        const [along, across] = [far * reach, beside * half];
        return `${Math.round(cos * along - sin * across)} ${Math.round(sin * along + cos * across)}`;
      });
      // Light from the upper left.
      const lit = 0.5 - 0.5 * (cos * 0.57 + sin * 0.82);
      return { lit, path: `<path d="M0 0Q${spots.join(' ')} 0 0Z" fill="${COLOURS[Math.min(9, Math.round(lit * 5.6 + 0.9 + lift))]}"/>` };
    });
    const shadow = ring ? `<circle cx="14" cy="20" r="${Math.round(reach * 0.93)}" fill="${COLOURS[1]}" opacity=".45"/>` : '';
    return shadow + petals.sort((a, b) => a.lit - b.lit).map(({ path }) => path).join('');
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-405 -405 810 810">${rings.join('')}</svg>`;
}

/** For home screens: the pompon on its thread. Phones cut the corners off, so everything important stays in the middle. */
export function hanging() {
  const petals = drawing.map(
    ({ outline, fold, tone }) =>
      `<path d="${outline}" fill="${COLOURS[tone]}"/>${fold ? `<path d="${fold}" stroke="${COLOURS[1]}" stroke-width="5" stroke-linecap="round" opacity=".55"/>` : ''}`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-620 -670 1240 1240">
    <rect x="-620" y="-670" width="1240" height="1240" fill="${SKY}"/>
    <g transform="translate(52 52)" fill="${SHADE}"><circle r="${SHADOW_CIRCLE}"/><path d="${silhouette}"/></g>
    <path d="M0 -670V0" stroke="${THREAD}" stroke-width="14"/>
    <circle r="${SCALE * CORE}" fill="${COLOURS[0]}"/>${petals.join('')}</svg>`;
}

export async function png(svg: string, size: number): Promise<Uint8Array<ArrayBuffer>> {
  const picture = sharp(new TextEncoder().encode(svg)).resize(size).png({ palette: size > 48 });
  return new Uint8Array(await picture.toBuffer());
}
