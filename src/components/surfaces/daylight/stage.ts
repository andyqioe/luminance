import { find_lamp, read_time, type DaylightLamp, type DaylightMood, type Pigment } from "./mood";
import type { DaylightOptics, DaylightStrokes } from "./optics";
import type { Touch } from "./passes/water";
import { Screen } from "./screen";

/** Keeps the light in step with the page: size, theme, pointer and time. */

export interface Scene {
  mood: DaylightMood;
  optics: DaylightOptics;
  strokes: DaylightStrokes;
  pigments: Pigment[];
  /** Changes to the light that the mood has at this time of the day. */
  lamp: Partial<DaylightLamp>;
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** A picture can come later than planned. After the first limit, movement is not smooth. After the second, a still picture is better. */
const SLOW_DELAY_MS = 15;
const LOST_DELAY_MS = 120;
const WATCH_FRAMES = 24;

/** A screen is a little faster or slower than its number, so a picture can come this much earlier. */
const EARLY_SHARE = 0.9;
/** After a pause, the water goes on from where it was. So one picture moves it by this time at most, or by this many planned times. */
const LONGEST_FRAME_MS = 50;
const LONGEST_SHARE = 1.5;
/** A still page needs only a short look from time to time. */
const REST_FRAME_MS = 250;
/** A still picture frees the graphics processor after this time without a change. */
const REST_AFTER_MS = 3000;
const SHORT_LIFE_MS = 10_000;

/** After a touch, the water moves at the full speed of the screen for this time. */
const RIPPLE_LIFE_MS = 2600;
/** With a drag of 1, no person can see a ring after this time. */
const RIPPLE_END_MS = 4000;
/** A fast pointer has the force of this many px of movement, and not more. */
const TRAIL_LIMIT_PX = 37.5;

export class DaylightStage {
  readonly #root: HTMLElement;
  /** The element that holds the canvas, behind the content. */
  readonly #holder: HTMLElement;
  /** True when the water stands, and the graphics processor works only after a change of the page. */
  readonly #is_still: boolean;
  readonly #screen: Screen;
  readonly #reduced = matchMedia(REDUCED_MOTION);
  readonly #views = new IntersectionObserver(([entry]) => this.#set_visible(entry?.isIntersecting ?? true));
  #scene: Scene;
  #touch: Touch | undefined;
  #is_visible = true;
  #last_picture = "";
  #time_s = 0;
  #opened_ms = 0;
  #last_ms = 0;
  #changed_ms = 0;
  #touched_ms = -Infinity;
  #delays_ms: number[] = [];
  #frame = 0;
  #is_stopped = false;

  constructor(root: HTMLElement, holder: HTMLElement, scene: Scene, is_still: boolean) {
    this.#root = root;
    this.#holder = holder;
    this.#scene = scene;
    this.#is_still = is_still;
    this.#screen = new Screen(holder, is_still, () => this.#reopen());
    this.#views.observe(holder);
    root.addEventListener("pointermove", this.#trail_finger, { passive: true });
    root.addEventListener("pointerdown", this.#drop_finger, { passive: true });
    this.#start();
  }

  /** Changes the wall and its light. */
  set_scene(scene: Scene): void {
    const is_new = JSON.stringify(scene) !== JSON.stringify(this.#scene);
    this.#scene = scene;
    // A computer that was too slow can be fast enough for the new scene.
    if (is_new && this.#is_stopped) this.#start();
  }

  dispose(): void {
    this.#views.disconnect();
    this.#root.removeEventListener("pointermove", this.#trail_finger);
    this.#root.removeEventListener("pointerdown", this.#drop_finger);
    this.#stop();
  }

  #start(): void {
    this.#is_stopped = false;
    this.#opened_ms = performance.now();
    this.#last_picture = "";
    this.#frame = requestAnimationFrame(this.#tick);
  }

  /** The stylesheet shows its still picture again. */
  #stop(): void {
    this.#is_stopped = true;
    cancelAnimationFrame(this.#frame);
    this.#screen.close();
  }

  /** When the computer takes the graphics away again soon, the page has too many canvases. */
  #reopen(): void {
    this.#stop();
    if (performance.now() - this.#opened_ms > SHORT_LIFE_MS) this.#start();
  }

  #set_visible(is_visible: boolean): void {
    this.#is_visible = is_visible;
    this.#last_ms = performance.now();
  }

  readonly #trail_finger = ({ clientX, clientY, movementX, movementY }: PointerEvent): void => {
    const speed_px = Math.min(TRAIL_LIMIT_PX, Math.hypot(movementX, movementY));
    this.#push_water(clientX, clientY, speed_px * this.#scene.optics.trail_force);
  };

  readonly #drop_finger = ({ clientX, clientY }: PointerEvent): void => this.#push_water(clientX, clientY, this.#scene.optics.press_force);

  #push_water(x: number, y: number, force: number): void {
    if (!this.#can_move()) return;
    const box = this.#holder.getBoundingClientRect();
    this.#touch = { x: x - box.left, y: y - box.top, radius: this.#scene.optics.finger_px, force: -force };
    this.#touched_ms = performance.now();
  }

  #can_move(): boolean {
    return !this.#is_still && !this.#reduced.matches;
  }

  /** Waves do not stop. Water without waves moves only while it has rings. */
  #is_moving(now_ms: number): boolean {
    if (!this.#can_move()) return false;
    const { flow, pace, ripple_drag } = this.#scene.optics;
    return flow * pace > 0 || now_ms - this.#touched_ms < RIPPLE_END_MS / ripple_drag;
  }

  readonly #tick = (now_ms: number): void => {
    this.#frame = requestAnimationFrame(this.#tick);
    const elapsed_ms = now_ms - this.#last_ms;
    const plan_ms = (1000 / this.#scene.optics.frame_rate) * EARLY_SHARE;
    if (!this.#is_visible || elapsed_ms < this.#find_wait(now_ms, plan_ms)) return;
    this.#last_ms = now_ms;
    this.#draw(now_ms, Math.min(elapsed_ms, Math.max(LONGEST_FRAME_MS, plan_ms * LONGEST_SHARE)) / 1000);
    if (this.#is_moving(now_ms)) this.#watch_speed(elapsed_ms - plan_ms);
  };

  #find_wait(now_ms: number, plan_ms: number): number {
    if (now_ms - this.#touched_ms < RIPPLE_LIFE_MS) return 0;
    const is_resting = this.#is_still && !this.#screen.is_open;
    return is_resting ? REST_FRAME_MS : plan_ms;
  }

  /** Makes the picture smaller when the computer is too slow for it, and stops when that cannot help. */
  #watch_speed(delay_ms: number): void {
    this.#delays_ms.push(delay_ms);
    if (this.#delays_ms.length < WATCH_FRAMES) return;
    const [middle_ms = 0] = this.#delays_ms.toSorted((a, b) => a - b).slice(WATCH_FRAMES / 2);
    this.#delays_ms = [];
    if (middle_ms > LOST_DELAY_MS) this.#stop();
    if (middle_ms > SLOW_DELAY_MS) this.#screen.lower_quality();
  }

  #draw(now_ms: number, elapsed_s: number): void {
    const box = this.#holder.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return;

    const { mood, lamp, ...scene } = this.#scene;
    const day_time = read_time(this.#root);
    const is_moving = this.#is_moving(now_ms);
    const picture = is_moving ? "" : JSON.stringify([box.width, box.height, day_time, this.#scene]);
    // On still water, a new picture is necessary only when the size, the theme or the scene changed.
    if (picture && picture === this.#last_picture) return this.#rest_screen(now_ms);
    if (!this.#open_screen()) return;

    this.#time_s += is_moving ? elapsed_s * scene.optics.pace : 0;
    const light = { ...find_lamp(mood, day_time), ...lamp };
    const view = { ...scene, lamp: light, time_s: this.#time_s, frame_s: elapsed_s, touch: this.#touch };
    this.#screen.show(view, [Math.round(box.width), Math.round(box.height)]);
    this.#touch = undefined;
    // After the first picture, the screen can rest immediately, because no person uses the page yet.
    this.#changed_ms = this.#last_picture ? now_ms : -REST_AFTER_MS;
    this.#last_picture = picture;
  }

  /** Returns true when the screen can show a picture now. */
  #open_screen(): boolean {
    const { is_open, must_wait, is_ready } = this.#screen;
    if (is_open) return is_ready;
    // Without a graphics processor, the still picture of the stylesheet stays.
    if (!must_wait && !this.#screen.open()) this.#stop();
    return false;
  }

  #rest_screen(now_ms: number): void {
    const is_quiet = now_ms - this.#changed_ms > REST_AFTER_MS;
    if (this.#is_still && is_quiet) this.#screen.rest();
  }
}
