/**
 * Single source of truth for the NaStyk kick animation.
 * Everything is a pure function of the frame number (60 fps), so the in-app component
 * and the video render (na-styk-kick/) show exactly the same thing.
 *
 * Story: still → big wind-up → toe-poke („z pyra”) → ŁUP! → the box flies in →
 * the rear door slams shut (TRZASK!) → the van shakes → the van drives off → pause → „Weszło.”
 */

export const FPS = 60;
export const DURATION_FRAMES = 240; // 4.0 s
export const LAST_FRAME = DURATION_FRAMES - 1;

export const T = {
  windupStart: 24, // 0.40 s – still first frame until here
  windupTop: 44, // leg pulled far back and up, heel raised, toe down
  strike: 50, // short hold at the top, then the poke
  contact: 54, // 0.90 s – toe hits the box: ŁUP!
  release: 57, // dent held for 3 frames, then the box goes
  boxDeep: 63, // box slams into the stack
  boxRest: 68,
  doorStart: 62, // the door is swung by the box's air / the hit
  doorShut: 71, // 1.18 s – TRZASK!
  doorRest: 79,
  bootRest: 84,
  shakeEnd: 112, // ≈1.87 s
  driveStart: 116, // the van rolls back a touch, squats and drives off to the left
  driveOut: 150, // 2.5 s – out of the picture
  driveDustEnd: 154,
  wordIn: 160, // 2.67 s – after the pause
  wordDone: 178,
} as const;

type Ease = (t: number) => number;
export const linear: Ease = (t) => t;
export const easeInOut: Ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const easeOut: Ease = (t) => 1 - Math.pow(1 - t, 3);
export const easeIn: Ease = (t) => t * t * t;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** Piecewise interpolation through [frame, value, easing-into-this-key] keys. */
function keys(frame: number, k: Array<[number, number, Ease?]>): number {
  if (frame <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    const [f1, v1, ease = easeInOut] = k[i];
    const [f0, v0] = k[i - 1];
    if (frame <= f1) return v0 + (v1 - v0) * ease(clamp01((frame - f0) / (f1 - f0)));
  }
  return k[k.length - 1][1];
}

/* ---------- geometry (logo artboard units, 2000 × 667) ---------- */

/** Boot pivots around the heel: a positive angle lifts the toe. */
export const BOOT_PIVOT = { x: 740, y: 430 };
/** Body rocks around a point on the ground between the wheels. */
export const BODY_PIVOT = { x: 300, y: 600 };
/** Rear door hinge = right edge of the cargo opening. */
export const HINGE_X = 459;
/** Box rotates around its own middle when it flies in. */
export const BOX_CENTER = { x: 456, y: 400 };
/** Box's rightmost point (lid corner + half stroke) at offset 0. */
const BOX_RIGHT = 542.5;

export const BOX_START = -29; // ≈ one third sticking out of the van
export const BOOT_START = 40; // small gap between toe and box
const BOOT_CONTACT = 5; // toe touches the dented cardboard (overlap starts at 4.25)
const BOOT_PRESS = 5.5; // toe stays in the dent (angle −3°: overlap starts at 4.75)

export type SceneState = {
  bootX: number;
  bootY: number;
  bootAngle: number;
  boxX: number;
  boxAngle: number;
  dent: number; // 0..1 how deep the cardboard is pressed in
  impact: number; // 0..1 impact lines on the box
  swoosh: number; // 0..1 motion lines behind the boot
  ghosts: number; // 0..1 motion smear of the boot during the poke
  door: number; // 0 = open as in the logo, 1 = shut
  doorInFront: boolean; // door/post cover the box once it is inside
  bodyX: number;
  bodyY: number;
  bodyAngle: number; // degrees
  vanX: number; // whole van (body + tyres) driving off
  speedLines: number; // 0..1
  driveDust: number; // 0..1 progress of the dust left behind (0 = none)
  lup: { scale: number; opacity: number };
  trzask: { scale: number; opacity: number };
  dust: number; // 0..1 progress of the dust puffs (0 = none)
  shakeMarks: number; // 0..1 opacity of the comic shake marks
  word: number; // 0..1 "Weszło." reveal
};

/** Comic "pop": overshoot to 1.18, settle at 1, then fade out. */
function pop(f: number, start: number, holdUntil: number, fadeFrames: number) {
  const scale = keys(f, [
    [start - 1, 0],
    [start + 3, 1.18, easeOut],
    [start + 7, 1, easeInOut],
  ]);
  const opacity = keys(f, [
    [start - 1, 0],
    [start, 1, linear],
    [holdUntil, 1, linear],
    [holdUntil + fadeFrames, 0, easeIn],
  ]);
  return { scale, opacity };
}

/** Damped wobble from frame `start`; it reaches exactly 0 at T.shakeEnd, so the pause is truly still. */
function wobble(f: number, start: number, amp: number, period: number, decay: number, phase = 0) {
  if (f < start || f >= T.shakeEnd) return 0;
  const s = f - start;
  const fadeOut = 1 - s / (T.shakeEnd - start);
  return amp * Math.sin((2 * Math.PI * s) / period + phase) * Math.exp(-s / decay) * fadeOut;
}

export function sceneAt(rawFrame: number): SceneState {
  const f = Math.min(LAST_FRAME, Math.max(0, rawFrame));

  // Big wind-up for a toe-poke: leg back and up, heel raised (negative angle = toe down),
  // a short "charging" hold, then the leg whips forward.
  const bootX = keys(f, [
    [T.windupStart, BOOT_START],
    [T.windupTop, 150, easeOut],
    [T.strike, 158, easeInOut],
    [T.contact, BOOT_CONTACT, easeIn],
    [T.release, BOOT_PRESS, easeOut],
    [64, 34, easeOut],
    [T.bootRest, 0, easeInOut],
  ]);
  const bootY = keys(f, [
    [T.windupStart, 0],
    [T.windupTop, -80, easeOut],
    [T.strike, -88, easeInOut],
    [T.contact, 0, easeIn],
  ]);
  const bootAngle = keys(f, [
    [T.windupStart, 0],
    [T.windupTop, -22, easeOut],
    [T.strike, -25, easeInOut],
    [T.contact, -2, easeIn],
    [T.release, -3, easeOut],
    [64, -2, easeOut],
    [T.bootRest, 0, easeInOut],
  ]);

  const boxX = keys(f, [
    [T.release, BOX_START],
    [T.boxDeep, -106, easeOut],
    [T.boxRest, -96, easeInOut],
  ]);
  const boxAngle = keys(f, [
    [T.release, 0],
    [61, -4, easeOut],
    [66, 1.5, easeInOut],
    [70, 0, easeInOut],
  ]);
  const dent = keys(f, [
    [T.contact - 1, 0],
    [T.contact, 1, easeOut],
    [T.release, 1, linear],
    [T.release + 4, 0, easeOut],
  ]);
  const impact = keys(f, [
    [T.contact - 1, 0],
    [T.contact, 1, linear],
    [T.release + 2, 1, linear],
    [T.release + 7, 0, easeOut],
  ]);
  const swoosh = keys(f, [
    [T.strike, 0],
    [T.contact - 1, 1, easeOut],
  ]);
  const ghosts = f > T.strike && f <= T.contact + 1 ? 1 : 0;
  // tiny tremble while the kick is "charging" at the top of the wind-up
  const charge = f > T.windupTop && f < T.strike ? (f % 2 ? 1.5 : -1.5) : 0;

  const door = keys(f, [
    [T.doorStart, 0],
    [T.doorShut, 1, easeIn],
    [75, 0.9, easeOut],
    [T.doorRest, 1, easeInOut],
  ]);
  const doorInFront = BOX_RIGHT + boxX <= HINGE_X + 2;

  // Small jolt when the box hits the stack, a big shake when the door slams.
  const jolt = wobble(f, T.boxDeep - 2, -0.35, 10, 5);
  // Driving off: squat on the rear (nose up) while accelerating.
  const driveTilt = keys(f, [
    [T.driveStart, 0],
    [T.driveStart + 6, 1.3, easeOut],
    [T.driveStart + 18, 0.7, easeInOut],
    [T.driveOut, 0.5, linear],
  ]);
  const bodyAngle = jolt + wobble(f, T.doorShut, 1.1, 9, 10) + driveTilt;
  const vanX = keys(f, [
    [T.driveStart, 0],
    [T.driveStart + 5, 7, easeOut],
    [T.driveOut, -900, easeIn],
  ]);
  const speedLines = keys(f, [
    [T.driveStart + 8, 0],
    [T.driveStart + 12, 1, linear],
    [T.driveOut, 1, linear],
  ]);
  const driveDust = f <= T.driveStart + 4 || f >= T.driveDustEnd ? 0 : (f - T.driveStart - 4) / (T.driveDustEnd - T.driveStart - 4);
  const bodyY = wobble(f, T.doorShut, 6, 11, 10, Math.PI / 2) * (f >= T.doorShut ? 1 : 0);
  const bodyX = wobble(f, T.doorShut, -3.5, 7, 8);

  const lup = pop(f, T.contact, T.doorShut - 2, 8);
  const trzask = pop(f, T.doorShut, 100, 10);
  const dust = f < T.doorShut ? 0 : clamp01((f - T.doorShut) / 30);
  const shakeMarks = keys(f, [
    [T.doorShut, 0],
    [T.doorShut + 1, 1, linear],
    [96, 1, linear],
    [104, 0, easeIn],
  ]);

  const word = keys(f, [
    [T.wordIn, 0],
    [T.wordDone, 1, easeOut],
  ]);

  return {
    bootX: bootX + charge, bootY, bootAngle, boxX, boxAngle, dent, impact, swoosh, ghosts, door, doorInFront,
    bodyX, bodyY, bodyAngle, vanX, speedLines, driveDust, lup, trzask, dust, shakeMarks, word,
  };
}
