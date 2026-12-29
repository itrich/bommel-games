import { SKY } from '../bommel/icon';

const home = import.meta.env.BASE_URL;

/** Name and picture for people who put the page on their home screen. It still opens in the browser. */
export const GET = () =>
  Response.json({
    name: 'Bommel Games',
    short_name: 'Bommel',
    lang: 'de',
    start_url: home,
    display: 'browser',
    background_color: SKY,
    theme_color: SKY,
    icons: [192, 512].flatMap((size) =>
      ['any', 'maskable'].map((purpose) => ({
        src: `${home}icon-${size}.png`,
        sizes: `${size}x${size}`,
        type: 'image/png',
        purpose,
      })),
    ),
  });
