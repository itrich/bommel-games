import { drawing, tones, VIEW_BOX } from '../bommel/drawing';
import { CORE, SCALE } from '../bommel/pompon';

/** The raspberry pompon for the browser tab. */
export const GET = () => {
  const colours = tones('raspberry');
  const petals = drawing().map(({ outline, tone }) => `<path d="${outline}" fill="${colours[tone]}"/>`);
  return new Response(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW_BOX}"><circle r="${SCALE * CORE}" fill="${colours[0]}"/>${petals.join('')}</svg>`,
  );
};
