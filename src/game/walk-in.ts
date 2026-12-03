import * as THREE from "three";

/**
 * "Enter the house": from the title's slow circle round the house, the camera turns to face the front door
 * and pushes in as the door swings open, then the screen goes black and the Foyer fades in. The same move as
 * the trailer's opening shot (src/intro.ts), only shorter. Any key or tap skips to the black.
 */

/** Where the camera looks at the house: yaw and pitch around it, zoom, and the point it frames. */
export type View = { yaw: number; pitch: number; zoom: number; target: THREE.Vector3 };

/** The walk in, in seconds after the click. */
export const WALK_IN = { turn: 1.1, push: 0.35, door: 0.8, doorOpen: 1.7, black: 1.95, end: 2.5 } as const;

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const span = (t: number, a: number, b: number) => ease((t - a) / (b - a));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

/** The title's view at time `t`: a slow circle round the house; on a wide screen the house sits right of the card. */
export const titleView = (t: number, wide: boolean, still: boolean, fitZoom: number): View => ({
  yaw: still ? -0.35 : -0.35 + 0.3 * Math.sin(t * 0.12),
  pitch: 0.3,
  zoom: wide ? 0.7 : Math.min(0.8, fitZoom),
  target: new THREE.Vector3(wide ? -6.5 : 0, 4.5, 0),
});

/** The view `s` seconds into the walk in from `from`, how far the door is open (0 to 1), and how dark the screen is. */
export const walkInView = (s: number, from: View): { view: View; door: number; dark: number } => {
  const turn = span(s, 0, WALK_IN.turn);
  const push = span(s, WALK_IN.push, WALK_IN.end);
  return {
    view: {
      yaw: mix(from.yaw, 0, turn),
      pitch: mix(from.pitch, 0.16, push),
      zoom: mix(from.zoom, 2.6, push * push),
      target: new THREE.Vector3(mix(from.target.x, 0, turn), mix(from.target.y, 1.8, push), mix(from.target.z, 2.6, push)),
    },
    door: span(s, WALK_IN.door, WALK_IN.doorOpen),
    dark: span(s, WALK_IN.black, WALK_IN.end),
  };
};

/** Runs one walk in, a frame at a time. */
export class WalkIn {
  private s = -1;
  private from: View | null = null;
  private done = () => {};
  private onDoor = () => {};
  private knocked = false;
  private skipper = () => this.skip();

  get active() { return this.s >= 0; }

  /** Starts from `from`; `onDoor` runs as the door starts to open. Resolves once the screen is black. */
  start(from: View, onDoor: () => void) {
    this.s = 0;
    this.from = from;
    this.onDoor = onDoor;
    this.knocked = false;
    addEventListener("keydown", this.skipper);
    addEventListener("pointerdown", this.skipper);
    return new Promise<void>((resolve) => { this.done = resolve; });
  }

  /** Jumps to the fade to black. */
  skip() { if (this.s >= 0) this.s = Math.max(this.s, WALK_IN.black); }

  /** Advances by `dt` seconds and returns this frame's pose. */
  step(dt: number) {
    this.s += dt;
    const pose = walkInView(this.s, this.from!);
    if (!this.knocked && this.s >= WALK_IN.door) { this.knocked = true; this.onDoor(); }
    if (this.s >= WALK_IN.end) {
      this.s = -1;
      removeEventListener("keydown", this.skipper);
      removeEventListener("pointerdown", this.skipper);
      this.done();
    }
    return pose;
  }
}
