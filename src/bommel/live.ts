/**
 * The picture in WebGL over the drawn pompons: when it comes, how it wakes up and when it goes again. The drawing stays for
 * devices that are too weak and for people who want to save data or see nothing move.
 */
import type { Hanging, Stage } from './webgl';

/** More milliseconds than this per picture is no fun. A phone that saves power counts as slow too. */
const TOO_SLOW = 27;
/** So many pictures are watched before deciding; the first ones are always slow. */
const [WATCHED, WARM_UP] = [50, 10];
/** Enough for a large Retina screen to be as sharp as the drawing. */
const MOST_PIXELS = 7e6;
/**
 * Seconds. The canvas fades in over the drawing while the pompons slowly turn into paper. Until the drawing is gone, both
 * have to look alike, so only then the pompons may move in ways the drawing cannot.
 */
const [FADE, DRAWING_GONE, WAKING] = [3, 4, 6];
const LEAVING = 0.6;

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const device = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
const isUnfit = () =>
  calm.matches || device.connection?.saveData || (device.deviceMemory ?? 8) < 4 || device.hardwareConcurrency < 4;

export function createLivePicture(header: HTMLElement) {
  const canvas = header.querySelector('canvas')!;
  let stage: Stage | undefined;
  let sharpness = 1;
  let seconds = 0;
  let pace: number[] = [];

  header.style.setProperty('--fade', `${FADE}s`);

  const resize = () => stage?.resize(header.offsetWidth, header.offsetHeight, sharpness);

  const dismiss = () => {
    const leaving = stage;
    stage = undefined;
    header.classList.remove('live');
    setTimeout(() => leaving?.leave(), 1000 * LEAVING + 100);
  };

  /** Too slow? Fewer pixels first, and if that does not help, back to the drawing. */
  const watchPace = (milliseconds: number) => {
    pace.push(milliseconds);
    if (pace.length < WATCHED) return;
    const sorted = pace.slice(WARM_UP).sort((a, b) => a - b);
    const usual = sorted[sorted.length >> 1]!;
    pace = [];
    if (usual < TOO_SLOW) return;
    if (sharpness > 1) {
      sharpness = 1;
      resize();
    } else dismiss();
  };

  calm.addEventListener('change', () => stage && dismiss());
  canvas.addEventListener('webglcontextlost', () => stage && dismiss());

  return {
    resize,
    isOn: () => stage !== undefined,
    /** Forgets the pace so far, after a break in which nothing was drawn. */
    rest() {
      pace = [];
    },

    /** How long it has been there; from 0 to 1 how far the pompons are paper, and how freely they move. */
    progress: () => ({
      seconds,
      awake: Math.min(1, seconds / WAKING),
      free: Math.min(1, Math.max(0, (seconds - DRAWING_GONE) / 3)),
    }),

    draw(pompons: Hanging[], milliseconds: number) {
      if (!stage) return;
      stage.draw(pompons, this.progress());
      header.classList.add('live');
      seconds += Math.min(milliseconds, 50) / 1000;
      watchPace(milliseconds);
    },

    async load(ready: () => void) {
      if (isUnfit()) return;
      const { createStage } = await import('./webgl');
      stage = createStage(canvas, getComputedStyle(header).getPropertyValue('--shade').trim());
      if (!stage) return;
      const enough = Math.sqrt(MOST_PIXELS / (header.offsetWidth * header.offsetHeight));
      sharpness = Math.min(devicePixelRatio, 2, Math.max(1, enough));
      resize();
      ready();
    },
  };
}
