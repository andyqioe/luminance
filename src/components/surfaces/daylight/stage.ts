import { read_time, type DaylightMood } from "./mood";
import type { DaylightOptics } from "./optics";
import type { Touch } from "./passes/water";
import { Screen } from "./screen";

/** Keeps the light in step with the page: size, theme, pointer and time. */

export interface Scene {
  mood: DaylightMood;
  optics: DaylightOptics;
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** Above the first limit, movement is not smooth. Above the second, a still picture is better. */
const SLOW_FRAME_MS = 45;
const LOST_FRAME_MS = 150;
const WATCH_FRAMES = 24;

const LONGEST_FRAME_S = 1 / 20;
/** Slow waves need only every second frame. A still page needs only a short look from time to time. */
const CALM_FRAME_MS = 30;
const REST_FRAME_MS = 250;
/** A still picture frees the graphics processor after this time without a change. */
const REST_AFTER_MS = 3000;
const SHORT_LIFE_MS = 10_000;

const RIPPLE_LIFE_MS = 2600;
const FINGER_PX = 26;
const DROP_FORCE = -20;
const TRAIL_FORCE = -0.16;
const TRAIL_LIMIT = -6;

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
  #calm_after_ms = 0;
  #frames_ms: number[] = [];
  #frame = 0;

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

  /** Changes the colours of the wall and the light. */
  set_scene(scene: Scene): void {
    this.#scene = scene;
  }

  dispose(): void {
    this.#views.disconnect();
    this.#root.removeEventListener("pointermove", this.#trail_finger);
    this.#root.removeEventListener("pointerdown", this.#drop_finger);
    this.#stop();
  }

  #start(): void {
    this.#opened_ms = performance.now();
    this.#last_picture = "";
    this.#frame = requestAnimationFrame(this.#tick);
  }

  /** The stylesheet shows its still picture again. */
  #stop(): void {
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
    this.#push_water(clientX, clientY, Math.max(TRAIL_LIMIT, TRAIL_FORCE * Math.hypot(movementX, movementY)));
  };

  readonly #drop_finger = ({ clientX, clientY }: PointerEvent): void => this.#push_water(clientX, clientY, DROP_FORCE);

  #push_water(x: number, y: number, force: number): void {
    if (!this.#has_waves()) return;
    const box = this.#holder.getBoundingClientRect();
    this.#touch = { x: x - box.left, y: y - box.top, radius: FINGER_PX, force };
    this.#calm_after_ms = performance.now() + RIPPLE_LIFE_MS;
  }

  #has_waves(): boolean {
    const has_wind = !this.#is_still && this.#scene.optics.flow > 0;
    return has_wind && !this.#reduced.matches;
  }

  readonly #tick = (now_ms: number): void => {
    this.#frame = requestAnimationFrame(this.#tick);
    const elapsed_ms = now_ms - this.#last_ms;
    const can_wait = now_ms > this.#calm_after_ms && elapsed_ms < this.#find_wait();
    if (!this.#is_visible || can_wait) return;
    this.#last_ms = now_ms;
    this.#draw(now_ms, Math.min(elapsed_ms / 1000, LONGEST_FRAME_S));
    if (this.#has_waves()) this.#watch_speed(elapsed_ms);
  };

  #find_wait(): number {
    const is_resting = this.#is_still && !this.#screen.is_open;
    return is_resting ? REST_FRAME_MS : CALM_FRAME_MS;
  }

  /** Makes the picture smaller when the computer is too slow for it, and stops when that cannot help. */
  #watch_speed(elapsed_ms: number): void {
    this.#frames_ms.push(elapsed_ms);
    if (this.#frames_ms.length < WATCH_FRAMES) return;
    const [middle_ms = 0] = this.#frames_ms.toSorted((a, b) => a - b).slice(WATCH_FRAMES / 2);
    this.#frames_ms = [];
    if (middle_ms > LOST_FRAME_MS) this.#stop();
    if (middle_ms > SLOW_FRAME_MS) this.#screen.lower_quality();
  }

  #draw(now_ms: number, elapsed_s: number): void {
    const box = this.#holder.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) return;

    const day_time = read_time(this.#root);
    const picture = this.#has_waves() ? "" : JSON.stringify([box.width, box.height, day_time, this.#scene]);
    // Without waves, a new picture is necessary only when the size, the theme or the scene changed.
    if (picture && picture === this.#last_picture) return this.#rest_screen(now_ms);
    if (!this.#open_screen()) return;

    this.#time_s += this.#has_waves() ? elapsed_s : 0;
    const view = { ...this.#scene, time_s: this.#time_s, frame_s: elapsed_s, touch: this.#touch, day_time };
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
