/** Lets the pompons of the page swing: with the breeze, when someone pushes or pulls them, and a little when scrolling. */
import { createLivePicture } from './live';
import { advance, createPendulum, isSwinging, type Pendulum, within } from './pendulum';
import type { Colour, Vector } from './pompon';
import type { Hanging } from './webgl';

const DEGREE = Math.PI / 180;
/** As far as the CSS animation `breeze` in Bommel.astro, which is a sine too. */
const BREEZE = 1.6 * DEGREE;

interface Body {
  ball: HTMLElement;
  /** The ball on its thread and its shadow, they turn together. */
  turning: NodeListOf<HTMLElement>;
  breeze?: Animation;
  pendulum: Pendulum;
  hanging: Hanging;
}

function hang(ball: HTMLElement, header: HTMLElement): Body {
  const { place } = ball.parentElement!.dataset;
  const bommel = ball.closest<HTMLElement>('.bommel')!;
  const style = getComputedStyle(bommel);
  return {
    ball,
    turning: header.querySelectorAll(`[data-place=${place}]`),
    breeze: bommel.getAnimations()[0],
    pendulum: createPendulum(),
    hanging: {
      colour: ball.dataset.colour as Colour,
      threadColour: style.getPropertyValue('--string').trim(),
      tilt: (parseFloat(style.getPropertyValue('--turn')) || 0) * DEGREE,
      ...{ x: 0, reach: 0, size: 0, shadow: 0 },
      ...{ side: 0, front: 0, twist: 0 },
      ...{ wind: [0, 0, 0], finger: [0, 0, 1], ruffled: 0 },
    },
  };
}

/** Where the page has put it. To fractions of a pixel, or it would jump when the drawing goes; offsetLeft and the like round. */
function measure({ ball, hanging }: Body, header: HTMLElement) {
  const bommel = ball.closest<HTMLElement>('.bommel')!;
  const style = getComputedStyle(bommel);
  const size = parseFloat(style.width);
  const box = bommel.offsetParent!.getBoundingClientRect();
  hanging.size = size;
  hanging.x = box.left - header.getBoundingClientRect().left + parseFloat(style.left) + size / 2;
  hanging.reach = parseFloat(getComputedStyle(ball.parentElement!).paddingTop) + size / 2;
  hanging.shadow = size * parseFloat(style.getPropertyValue('--away'));
}

/** From our view to the pompon's own, which has turned around its thread. */
function untwist([right, down, near]: Vector, twist: number): Vector {
  const [sin, cos] = [Math.sin(twist), Math.cos(twist)];
  return [right * cos - near * sin, down, right * sin + near * cos];
}

/** What the WebGL picture shows on top of the swinging. While it is not `free`, no more than the drawing can show too. */
function pose({ breeze, pendulum, hanging }: Body, { seconds, free }: { seconds: number; free: number }) {
  const beat = Number(breeze?.currentTime ?? 0) / Number(breeze?.effect?.getTiming().duration ?? 1);
  hanging.side = pendulum.side - BREEZE * Math.cos(Math.PI * beat);
  hanging.front = free * (pendulum.front + 0.03 * Math.sin(seconds * 0.9 + hanging.x));
  hanging.twist = free * (pendulum.twist + 0.16 * Math.sin(seconds * 0.55 + hanging.reach));
  const right = free * within(0.16, pendulum.sideSpeed * 0.09);
  const near = free * within(0.16, pendulum.frontSpeed * -0.09);
  hanging.wind = untwist([right, Math.abs(right) * 0.2, near], hanging.twist);
}

/** Mouse and finger. `wake` starts the pictures again if nothing was moving. */
function listen({ ball, pendulum, hanging }: Body, header: HTMLElement, isCalm: () => boolean, wake: () => void) {
  /** From the end of the thread to the finger. */
  const locate = (event: PointerEvent) => {
    const { left, top } = header.getBoundingClientRect();
    const [x, y] = [event.clientX - left - hanging.x, event.clientY - top];
    return { x, y, angle: Math.atan2(-x, Math.max(y, 40)) };
  };
  /** Between the thread and the finger, so the pompon does not jump into the hand. */
  let grip = 0;

  ball.addEventListener('pointerdown', (event) => {
    if (isCalm()) return;
    ball.setPointerCapture(event.pointerId);
    const { x, angle } = locate(event);
    const offCentre = within(1, x / (hanging.size / 2));
    grip = angle - pendulum.side;
    pendulum.held = pendulum.side;
    pendulum.frontSpeed -= 1.1;
    pendulum.twistSpeed += offCentre * 2.5;
    wake();
  });

  ball.addEventListener('pointermove', (event) => {
    if (isCalm()) return;
    const { x, y, angle } = locate(event);
    if (pendulum.held === undefined) {
      pendulum.sideSpeed = within(0.9, pendulum.sideSpeed - event.movementX * 0.008);
      pendulum.twistSpeed = within(4, pendulum.twistSpeed + event.movementX * 0.03);
    } else pendulum.held = within(0.9, angle - grip);

    const radius = hanging.size / 2;
    const right = (x + Math.sin(pendulum.side) * hanging.reach) / radius;
    const down = (y - hanging.reach) / radius;
    const near = Math.sqrt(Math.max(0, 1 - right * right - down * down));
    hanging.finger = untwist([right, down, near], hanging.twist);
    hanging.ruffled = 1;
    wake();
  });

  const letGo = () => {
    if (pendulum.held === undefined) return;
    pendulum.held = undefined;
    const wasOnlyTapped = Math.abs(pendulum.sideSpeed) < 0.2 && Math.abs(pendulum.side) < 0.05;
    if (wasOnlyTapped) pendulum.sideSpeed += hanging.finger[0] > 0 ? 0.7 : -0.7;
  };
  ball.addEventListener('pointerup', letGo);
  ball.addEventListener('pointercancel', letGo);
}

export function letSwing(header: HTMLElement) {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const bodies = [...header.querySelectorAll<HTMLElement>('.ball')].map((ball) => hang(ball, header));
  const picture = createLivePicture(header);
  let isVisible = true;
  /** When the last picture was drawn, 0 while nothing moves. */
  let last = 0;

  const step = (now: number) => {
    const passed = now - last;
    last = now;
    const seconds = Math.min(passed / 1000, 0.03);
    for (const { pendulum, hanging, turning } of bodies) {
      advance(pendulum, hanging.reach, seconds);
      hanging.ruffled *= Math.exp(-2.5 * seconds);
      for (const element of turning) element.style.rotate = isSwinging(pendulum) ? `${pendulum.side}rad` : '';
    }
    if (picture.isOn()) {
      for (const body of bodies) pose(body, picture.progress());
      picture.draw(bodies.map(({ hanging }) => hanging), passed);
    }
    if (isVisible && (picture.isOn() || bodies.some(({ pendulum }) => isSwinging(pendulum)))) requestAnimationFrame(step);
    else last = 0;
  };
  const wake = () => {
    if (last || !isVisible) return;
    last = performance.now();
    picture.rest();
    requestAnimationFrame(step);
  };

  for (const body of bodies) listen(body, header, () => calm.matches, wake);

  let scrolled = scrollY;
  const nudge = () => {
    const by = (scrollY - scrolled) * 0.004;
    scrolled = scrollY;
    for (const { pendulum } of bodies) pendulum.frontSpeed = within(1.2, pendulum.frontSpeed + by);
  };
  addEventListener('scroll', nudge, { passive: true });

  new IntersectionObserver(([entry]) => {
    isVisible = entry!.isIntersecting;
    if (picture.isOn()) wake();
  }).observe(header);
  new ResizeObserver(() => {
    for (const body of bodies) measure(body, header);
    picture.resize();
  }).observe(header);
  document.addEventListener('visibilitychange', picture.rest);

  // After everything else, so it takes nothing away from the page.
  const load = () => picture.load(wake);
  const later = () => ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 200));
  if (document.readyState === 'complete') later();
  else addEventListener('load', later);
}
