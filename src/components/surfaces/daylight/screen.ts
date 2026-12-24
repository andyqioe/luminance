import type { Size } from "./gl/pass";
import type { DaylightMood } from "./mood";
import { Renderer, type Picture } from "./renderer";

/** Holds the renderer and the canvas that the page shows. */

const CANVAS_CLASS = "daylight_light";
/** A page can have about 16 graphics contexts, so only some still pictures are made at the same time. */
const STILL_LIMIT = 4;
let still_count = 0;

/** The number of pixels for each px of the page. A slow computer goes down one step at a time. */
const BEST_RATIO = 2;
const RATIO_STEPS = [1.5, 1, 0.7];
/** A very high page gets fewer pixels for each px, because of the memory. */
const MOST_PIXELS = 9_000_000;

export class Screen {
  readonly #holder: HTMLElement;
  /** True for a picture that stays on the page after the graphics processor is free again. */
  readonly #is_still: boolean;
  readonly #lose: () => void;
  #canvas = document.createElement("canvas");
  /** The canvas in the page: the one of the renderer, or a copy of it. */
  #shown: HTMLCanvasElement | undefined;
  #renderer: Renderer | undefined;
  #size: Size = [0, 0];
  #ratio_limit = BEST_RATIO;
  #mood: DaylightMood | undefined;

  /** Calls `lose` when the computer takes the graphics away, for example after sleep. */
  constructor(holder: HTMLElement, is_still: boolean, lose: () => void) {
    this.#holder = holder;
    this.#is_still = is_still;
    this.#lose = lose;
  }

  get is_open(): boolean {
    return this.#renderer !== undefined;
  }

  get is_ready(): boolean {
    return this.#renderer?.is_ready ?? false;
  }

  /** Must wait for its turn, when too many still pictures are in work. */
  get must_wait(): boolean {
    return this.#is_still && still_count >= STILL_LIMIT;
  }

  /** Returns false when the computer cannot make the picture. */
  open(): boolean {
    // Each renderer has its own canvas, because a canvas keeps its graphics context for all its life.
    this.#canvas = document.createElement("canvas");
    this.#renderer = Renderer.open(this.#canvas);
    if (!this.#renderer) return false;
    still_count += Number(this.#is_still);
    this.#size = [0, 0];
    this.#canvas.addEventListener("webglcontextlost", this.#lose);
    return true;
  }

  show(picture: Picture, size: Size): void {
    if (!this.#renderer) return;
    this.#fit(size);
    if (this.#mood !== picture.mood) this.#renderer.paint(picture.mood);
    this.#mood = picture.mood;
    this.#renderer.draw(picture);
    this.#put_on_page(this.#is_still ? this.#copy_canvas() : this.#canvas);
  }

  /** Makes the picture smaller. */
  lower_quality(): void {
    const ratio = this.#find_ratio(this.#size);
    this.#ratio_limit = RATIO_STEPS.find((step) => step < ratio) ?? ratio;
    this.#size = [0, 0];
  }

  /** Frees the graphics processor. A still picture stays on the page. */
  rest(): void {
    if (!this.#renderer) return;
    this.#canvas.removeEventListener("webglcontextlost", this.#lose);
    this.#renderer.dispose();
    this.#renderer = undefined;
    still_count -= Number(this.#is_still);
  }

  close(): void {
    this.rest();
    this.#shown?.remove();
    this.#shown = undefined;
  }

  #fit(size: Size): void {
    if (size.join() === this.#size.join()) return;
    this.#size = size;
    this.#mood = undefined;
    this.#renderer?.resize(size, this.#find_ratio(size));
  }

  #find_ratio([width, height]: Size): number {
    return Math.min(devicePixelRatio, this.#ratio_limit, Math.sqrt(MOST_PIXELS / Math.max(1, width * height)));
  }

  #copy_canvas(): HTMLCanvasElement {
    const copy = this.#shown ?? document.createElement("canvas");
    copy.width = this.#canvas.width;
    copy.height = this.#canvas.height;
    copy.getContext("2d")?.drawImage(this.#canvas, 0, 0);
    return copy;
  }

  /** A canvas without a picture is black, so it goes on the page only now. */
  #put_on_page(canvas: HTMLCanvasElement): void {
    if (canvas === this.#shown) return;
    canvas.className = CANVAS_CLASS;
    this.#shown?.remove();
    this.#holder.append(canvas);
    this.#shown = canvas;
  }
}
