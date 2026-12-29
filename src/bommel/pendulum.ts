/** A pompon on its thread, as physics only: it knows neither the page nor a picture. Angles in radians. */
export interface Pendulum {
  /** Swung clockwise, towards us, and turned around the thread, each with its speed. */
  side: number;
  sideSpeed: number;
  front: number;
  frontSpeed: number;
  twist: number;
  twistSpeed: number;
  /** The angle at which a finger holds it. */
  held?: number;
}

const GRAVITY = 4200;
/** How strongly a twisted thread turns back. */
const UNTWIST = 5;
/** How quickly each comes to rest. */
const REST = { side: 0.7, front: 0.9, twist: 0.6 };
const FURTHEST = { front: 0.5, twist: 0.9 };

export const within = (most: number, value: number) => Math.max(-most, Math.min(most, value));

export const createPendulum = (): Pendulum => ({ side: 0, sideSpeed: 0, front: 0, frontSpeed: 0, twist: 0, twistSpeed: 0 });

/** Lets time pass. The longer the thread (`reach`), the slower it swings. */
export function advance(pendulum: Pendulum, reach: number, seconds: number) {
  const pull = GRAVITY / reach;
  if (pendulum.held === undefined) pendulum.sideSpeed -= (pull * pendulum.side + REST.side * pendulum.sideSpeed) * seconds;
  else pendulum.sideSpeed = within(6, (pendulum.held - pendulum.side) * 14);
  pendulum.frontSpeed -= (pull * pendulum.front + REST.front * pendulum.frontSpeed) * seconds;
  pendulum.twistSpeed -= (UNTWIST * pendulum.twist + REST.twist * pendulum.twistSpeed) * seconds;

  pendulum.side += pendulum.sideSpeed * seconds;
  pendulum.front = within(FURTHEST.front, pendulum.front + pendulum.frontSpeed * seconds);
  pendulum.twist = within(FURTHEST.twist, pendulum.twist + pendulum.twistSpeed * seconds);
}

export const isSwinging = ({ side, sideSpeed, held }: Pendulum) =>
  held !== undefined || Math.abs(side) > 0.001 || Math.abs(sideSpeed) > 0.001;
