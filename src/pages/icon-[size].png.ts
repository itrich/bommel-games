import type { APIRoute } from 'astro';
import { hanging, png } from '../bommel/icon';

/** For home screens: 180 pixels for iPhone and iPad, the others for Android (manifest.webmanifest.ts). */
export const getStaticPaths = () => ['180', '192', '512'].map((size) => ({ params: { size } }));

export const GET: APIRoute = async ({ params }) => new Response(await png(hanging(), Number(params.size)));
