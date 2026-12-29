import { sign } from '../bommel/icon';

/** For browser tabs. */
export const GET = () => new Response(sign());
