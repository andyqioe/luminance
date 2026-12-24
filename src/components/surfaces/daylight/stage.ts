import { read_time, type DaylightMood, type DayTime } from "./mood";
import type { DaylightOptics } from "./optics";
import type { Touch } from "./passes/water";
import { PieceList } from "./pieces";
import { Renderer } from "./renderer";

/** Keeps the light in step with the page: size, scroll, theme, pointer and time. */

export interface Scene {
  mood: DaylightMood;
  optics: DaylightOptics;
}

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const DARK_THEME = "(prefers-color-scheme: dark)";
/** The attributes that change what a piece of glass is, and those that an element around it can have. */
const GLASS_ATTRIBUTES = ["class", "data-variant", "data-destructive", "data-tint", "data-lens", "open"];
const PAGE_ATTRIBUTES = ["data-theme", "data-glisse-refraction"];

/** The number of pixels for each px of the page. A slow computer goes down one step at a time. */
const BEST_RATIO = 2;
const RATIO_STEPS = [1.5, 1, 0.7];
/** Above the first limit, movement is not smooth. Above the second, the glass of the stylesheet is better. */
const SLOW_FRAME_MS = 45;
const LOST_FRAME_MS = 150;
const WATCH_FRAMES = 24;

const LONGEST_FRAME_S = 1 / 20;
const SHORT_LIFE_MS = 10_000;
/** Slow waves need only every second frame. */
const CALM_FRAME_MS = 30;
const RIPPLE_LIFE_MS = 2600;
const FINGER_PX = 26;
const DROP_FORCE = -20;
const TRAIL_FORCE = -0.16;
const TRAIL_LIMIT = -6;

export class DaylightStage {
  readonly #root: HTMLElement;
  /** The element that holds the canvas, behind the content. */
  readonly #holder: HTMLElement;
  readonly #pieces: PieceList;
  readonly #reduced = matchMedia(REDUCED_MOTION);
  readonly #dark = matchMedia(DARK_THEME);
  readonly #sizes = new ResizeObserver(() => (this.#has_size = false));
  readonly #changes = new MutationObserver(() => this.#look_again());
  readonly #page_changes = new MutationObserver(() => this.#look_again());
  readonly #views = new IntersectionObserver(([entry]) => this.#set_visible(entry?.isIntersecting ?? true));
  #canvas = document.createElement("canvas");
  #renderer: Renderer | undefined;
  #scene: Scene;
  #day_time: DayTime;
  #touch: Touch | undefined;
  /** False when the canvas must get a new size, and when the page has new glass. */
  #has_size = false;
  #has_pieces = false;
  #is_painted = false;
  #is_visible = true;
  #last_picture = "";
  #time_s = 0;
  #opened_ms = 0;
  #last_ms = 0;
  #calm_after_ms = 0;
  #ratio_limit = BEST_RATIO;
  #frames_ms: number[] = [];
  #frame = 0;

  constructor(root: HTMLElement, holder: HTMLElement, scene: Scene) {
    this.#root = root;
    this.#holder = holder;
    this.#scene = scene;
    this.#pieces = new PieceList(root);
    this.#day_time = read_time(root);
    this.#sizes.observe(holder);
    this.#views.observe(holder);
    this.#changes.observe(root, { subtree: true, childList: true, attributeFilter: GLASS_ATTRIBUTES });
    this.#page_changes.observe(document.documentElement, { subtree: true, attributeFilter: PAGE_ATTRIBUTES });
    this.#dark.addEventListener("change", this.#look_again);
    root.addEventListener("pointermove", this.#trail_finger, { passive: true });
    root.addEventListener("pointerdown", this.#drop_finger, { passive: true });
    this.#open();
  }

  /** Changes the colours of the wall and the light. */
  set_scene(scene: Scene): void {
    this.#is_painted &&= scene.mood === this.#scene.mood;
    this.#scene = scene;
    this.#last_picture = "";
  }

  dispose(): void {
    [this.#sizes, this.#changes, this.#page_changes, this.#views].forEach((observer) => observer.disconnect());
    this.#dark.removeEventListener("change", this.#look_again);
    this.#root.removeEventListener("pointermove", this.#trail_finger);
    this.#root.removeEventListener("pointerdown", this.#drop_finger);
    this.#stop();
  }

  /** Each stage has its own canvas, because a canvas keeps its graphics context for all its life. */
  #open(): void {
    this.#opened_ms = performance.now();
    this.#canvas = document.createElement("canvas");
    this.#renderer = Renderer.open(this.#canvas);
    if (!this.#renderer) return;
    this.#canvas.className = "daylight_light";
    this.#canvas.addEventListener("webglcontextlost", this.#reopen);
    this.#frame = requestAnimationFrame(this.#tick);
  }

  /** Gives all the glass back to the stylesheet. */
  #stop(): void {
    cancelAnimationFrame(this.#frame);
    this.#canvas.removeEventListener("webglcontextlost", this.#reopen);
    this.#canvas.remove();
    this.#renderer?.dispose();
    this.#renderer = undefined;
    this.#pieces.clear();
  }

  /** The computer can take the graphics away, for example after sleep. When it does so again soon, the page has too many canvases. */
  readonly #reopen = (): void => {
    this.#stop();
    if (performance.now() - this.#opened_ms < SHORT_LIFE_MS) return;
    this.#has_size = false;
    this.#has_pieces = false;
    this.#open();
  };

  readonly #look_again = (): void => {
    this.#has_pieces = false;
  };

  #set_visible(is_visible: boolean): void {
    this.#is_visible = is_visible;
    this.#last_ms = performance.now();
  }

  readonly #trail_finger = ({ clientX, clientY, movementX, movementY }: PointerEvent): void => {
    this.#push_water(clientX, clientY, Math.max(TRAIL_LIMIT, TRAIL_FORCE * Math.hypot(movementX, movementY)));
  };

  readonly #drop_finger = ({ clientX, clientY }: PointerEvent): void => this.#push_water(clientX, clientY, DROP_FORCE);

  #push_water(x: number, y: number, force: number): void {
    if (this.#is_still()) return;
    const box = this.#holder.getBoundingClientRect();
    this.#touch = { x: x - box.left, y: y - box.top, radius: FINGER_PX, force };
    this.#calm_after_ms = performance.now() + RIPPLE_LIFE_MS;
  }

  #is_still(): boolean {
    return this.#reduced.matches || this.#scene.optics.flow === 0;
  }

  readonly #tick = (now_ms: number): void => {
    this.#frame = requestAnimationFrame(this.#tick);
    const elapsed_ms = now_ms - this.#last_ms;
    const can_wait = now_ms > this.#calm_after_ms && elapsed_ms < CALM_FRAME_MS;
    if (!this.#is_visible || !this.#renderer?.is_ready || can_wait) return;
    this.#last_ms = now_ms;
    this.#watch_speed(elapsed_ms);
    this.#draw(Math.min(elapsed_ms / 1000, LONGEST_FRAME_S));
  };

  /** Makes the picture smaller when the computer is too slow for it, and stops when that cannot help. */
  #watch_speed(elapsed_ms: number): void {
    this.#frames_ms.push(elapsed_ms);
    if (this.#frames_ms.length < WATCH_FRAMES) return;
    const [middle_ms = 0] = this.#frames_ms.toSorted((a, b) => a - b).slice(WATCH_FRAMES / 2);
    this.#frames_ms = [];
    if (middle_ms > LOST_FRAME_MS) this.#stop();
    if (middle_ms < SLOW_FRAME_MS) return;
    const pixel_ratio = this.#find_ratio();
    this.#ratio_limit = RATIO_STEPS.find((step) => step < pixel_ratio) ?? pixel_ratio;
    this.#has_size = false;
  }

  #draw(elapsed_s: number): void {
    const box = this.#holder.getBoundingClientRect();
    const is_empty = box.width < 1 || box.height < 1;
    if (!this.#renderer || is_empty) return;
    if (!this.#has_size) this.#fit_canvas(box);
    if (!this.#has_pieces) this.#find_pieces();
    if (!this.#is_painted) this.#paint_wall();

    const { optics } = this.#scene;
    const is_still = this.#is_still();
    const bodies = this.#pieces.measure(box, elapsed_s);
    // Without waves, a new picture is necessary only when something moved.
    const picture = is_still ? JSON.stringify([bodies, box.width, box.height, this.#day_time]) : "";
    if (is_still && picture === this.#last_picture) return;
    this.#last_picture = picture;

    this.#time_s += is_still ? 0 : elapsed_s;
    this.#renderer.draw({ time_s: this.#time_s, frame_s: elapsed_s, touch: this.#touch, bodies, optics, day_time: this.#day_time });
    this.#touch = undefined;
    // A canvas without a picture is black.
    if (!this.#canvas.isConnected) this.#holder.append(this.#canvas);
  }

  #fit_canvas({ width, height }: DOMRect): void {
    this.#has_size = true;
    this.#is_painted = false;
    this.#last_picture = "";
    this.#renderer?.resize([Math.round(width), Math.round(height)], this.#find_ratio());
  }

  #find_ratio(): number {
    return Math.min(devicePixelRatio, this.#ratio_limit);
  }

  #find_pieces(): void {
    this.#has_pieces = true;
    this.#day_time = read_time(this.#root);
    this.#pieces.find();
    // The attribute that marks the glass is not a change of the page.
    this.#changes.takeRecords();
  }

  #paint_wall(): void {
    this.#is_painted = true;
    this.#renderer?.paint(this.#scene.mood);
  }
}
