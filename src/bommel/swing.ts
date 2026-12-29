/**
 * Lets the pompons swing. Everyone gets the still pictures, turned around the end of their thread. Whoever has a decent
 * graphics card gets webgl.ts on top, and loses it again if the pictures come too slowly.
 */
import type { Colour } from './pompon';
import type { Hanging, Stage } from './webgl';

const BREEZE = 1.6 * (Math.PI / 180);
/** Slower than this many milliseconds per picture is no fun. A phone that saves power counts as slow too. */
const TOO_SLOW = 27;

const clamp = (value: number, most: number) => Math.max(-most, Math.min(most, value));
const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

function hang(ball: HTMLElement, header: HTMLElement) {
  const thread = ball.parentElement!;
  const bommel = thread.parentElement!;
  const style = getComputedStyle(bommel);
  const one: Hanging = {
    colour: ball.dataset.colour as Colour,
    thread: style.getPropertyValue('--string').trim(),
    turn: (parseFloat(style.getPropertyValue('--turn')) || 0) * (Math.PI / 180),
    x: 0,
    reach: 0,
    radius: 0,
    away: 0,
    side: 0,
    front: 0,
    twist: 0,
    wind: [0, 0, 0],
    finger: [0, 0, 1],
    ruffled: 0,
  };
  return {
    one,
    ball,
    swinging: header.querySelectorAll<HTMLElement>(`[data-place=${thread.dataset.place}]`),
    clock: bommel.getAnimations()[0],
    side: 0,
    sideSpeed: 0,
    front: 0,
    frontSpeed: 0,
    twist: 0,
    twistSpeed: 0,
    /** The angle a finger pulls it to. */
    held: undefined as number | undefined,
    measure() {
      const size = ball.offsetWidth;
      one.x = (bommel.offsetParent as HTMLElement).offsetLeft + bommel.offsetLeft + size / 2;
      one.reach = ball.offsetTop + size / 2;
      one.radius = size * (400 / 880);
      one.away = size * parseFloat(getComputedStyle(bommel).getPropertyValue('--away'));
    },
  };
}

type Body = ReturnType<typeof hang>;

function move(body: Body, seconds: number) {
  // The longer the thread, the slower it swings.
  const pull = 4200 / body.one.reach;
  if (body.held === undefined) body.sideSpeed += (-pull * body.side - 0.7 * body.sideSpeed) * seconds;
  else body.sideSpeed = clamp((body.held - body.side) * 14, 6);
  body.frontSpeed += (-pull * body.front - 0.9 * body.frontSpeed) * seconds;
  body.twistSpeed += (-5 * body.twist - 0.6 * body.twistSpeed) * seconds;
  body.side += body.sideSpeed * seconds;
  body.front = clamp(body.front + body.frontSpeed * seconds, 0.5);
  body.twist = clamp(body.twist + body.twistSpeed * seconds, 0.9);
  body.one.ruffled *= Math.exp(-2.5 * seconds);
}

const isMoving = ({ side, sideSpeed, held }: Body) => held !== undefined || Math.abs(side) > 0.001 || Math.abs(sideSpeed) > 0.001;

export function letSwing(header: HTMLElement) {
  const canvas = header.querySelector('canvas')!;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const bodies = [...header.querySelectorAll<HTMLElement>('.ball')].map((ball) => hang(ball, header));
  let stage: Stage | undefined;
  let sharpness = 1;
  let isVisible = true;
  let last = 0;
  let since = 0;
  let pace: number[] = [];

  const measure = () => {
    for (const body of bodies) body.measure();
    stage?.resize(header.offsetWidth, header.offsetHeight, sharpness);
  };

  /** How the pompon is turned now, breeze included, and what that does to its petals. */
  const pose = (body: Body, seconds: number) => {
    const { one, clock } = body;
    const beat = Number(clock?.currentTime ?? 0) / Number(clock?.effect?.getTiming().duration ?? 1);
    // The breeze towards us comes up slowly, the still picture has none.
    const calmly = Math.min(1, seconds / 3);
    one.side = body.side - BREEZE * Math.cos(Math.PI * beat);
    one.front = body.front + calmly * 0.03 * Math.sin(seconds * 0.9 + one.x);
    one.twist = body.twist + calmly * 0.16 * Math.sin(seconds * 0.55 + one.reach);
    const [sin, cos] = [Math.sin(one.twist), Math.cos(one.twist)];
    const [right, near] = [clamp(body.sideSpeed * 0.09, 0.16), clamp(body.frontSpeed * -0.09, 0.16)];
    one.wind = [right * cos - near * sin, Math.abs(right) * 0.2, right * sin + near * cos];
  };

  const dismiss = () => {
    header.classList.remove('live');
    const leaving = stage;
    stage = undefined;
    setTimeout(() => leaving?.leave(), 500);
  };

  /** Fewer pixels first; if that does not help, back to the still pictures. */
  const watchPace = (milliseconds: number) => {
    pace.push(milliseconds);
    if (pace.length < 50) return;
    const usual = pace.slice(10).sort((a, b) => a - b)[20]!;
    pace = [];
    if (usual < TOO_SLOW) return;
    if (sharpness > 1) {
      sharpness = 1;
      measure();
    } else dismiss();
  };

  const step = (now: number) => {
    const passed = now - last;
    last = now;
    for (const body of bodies) {
      move(body, Math.min(passed / 1000, 0.03));
      for (const element of body.swinging) element.style.rotate = isMoving(body) ? `${body.side}rad` : '';
    }
    if (stage) {
      const seconds = (now - since) / 1000;
      for (const body of bodies) pose(body, seconds);
      stage.draw(bodies.map(({ one }) => one), seconds);
      watchPace(passed);
    }
    if (isVisible && (stage || bodies.some(isMoving))) requestAnimationFrame(step);
    else last = 0;
  };

  const start = () => {
    if (last || !isVisible) return;
    last = performance.now();
    pace = [];
    requestAnimationFrame(step);
  };

  for (const body of bodies) {
    const { ball, one } = body;
    const at = (event: PointerEvent) => {
      const { left, top } = header.getBoundingClientRect();
      const x = event.clientX - left - one.x;
      const y = event.clientY - top;
      return { angle: Math.atan2(-x, Math.max(y, 40)), x, y };
    };
    let grip = 0;

    ball.addEventListener('pointerdown', (event) => {
      if (calm.matches) return;
      ball.setPointerCapture(event.pointerId);
      const { angle, x } = at(event);
      grip = angle - body.side;
      body.held = body.side;
      // A tap alone pushes it away from us and off to the other side.
      body.frontSpeed -= 1.1;
      body.twistSpeed += clamp(x / one.radius, 1) * 2.5;
      start();
    });
    ball.addEventListener('pointermove', (event) => {
      if (calm.matches) return;
      const { angle, x, y } = at(event);
      if (body.held !== undefined) body.held = clamp(angle - grip, 0.9);
      else {
        body.sideSpeed = clamp(body.sideSpeed - event.movementX * 0.008, 0.9);
        body.twistSpeed = clamp(body.twistSpeed + event.movementX * 0.03, 4);
      }
      const [right, down] = [x / one.radius + (Math.sin(body.side) * one.reach) / one.radius, (y - one.reach) / one.radius];
      const near = Math.sqrt(Math.max(0, 1 - right * right - down * down));
      const [sin, cos] = [Math.sin(one.twist), Math.cos(one.twist)];
      one.finger = [right * cos - near * sin, down, right * sin + near * cos];
      one.ruffled = 1;
      start();
    });
    for (const end of ['pointerup', 'pointercancel'] as const) {
      ball.addEventListener(end, () => {
        if (body.held === undefined) return;
        body.held = undefined;
        // Let go without pulling: a push.
        if (Math.abs(body.sideSpeed) < 0.2 && Math.abs(body.side) < 0.05) body.sideSpeed += one.finger[0] > 0 ? 0.7 : -0.7;
      });
    }
  }

  let scrolled = scrollY;
  addEventListener(
    'scroll',
    () => {
      for (const body of bodies) body.frontSpeed = clamp(body.frontSpeed + (scrollY - scrolled) * 0.004, 1.2);
      scrolled = scrollY;
    },
    { passive: true },
  );
  new IntersectionObserver(([entry]) => {
    isVisible = entry!.isIntersecting;
    if (stage) start();
  }).observe(header);
  new ResizeObserver(measure).observe(header);
  document.addEventListener('visibilitychange', () => (pace = []));
  calm.addEventListener('change', () => stage && dismiss());
  canvas.addEventListener('webglcontextlost', () => stage && dismiss());

  const isWeak = device.connection?.saveData || (device.deviceMemory ?? 8) < 4 || device.hardwareConcurrency < 4;
  if (calm.matches || isWeak) return;

  const present = async () => {
    const { createStage } = await import('./webgl');
    stage = createStage(canvas, getComputedStyle(header).getPropertyValue('--shade').trim());
    if (!stage) return;
    // Three million pixels are plenty, also for a large screen.
    sharpness = Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(3e6 / (header.offsetWidth * header.offsetHeight))));
    measure();
    since = performance.now();
    start();
    requestAnimationFrame(() => header.classList.add('live'));
  };
  // After everything else, so it takes nothing away from the page.
  const later = () => ('requestIdleCallback' in window ? requestIdleCallback(present, { timeout: 1500 }) : setTimeout(present, 200));
  if (document.readyState === 'complete') later();
  else addEventListener('load', later);
}
