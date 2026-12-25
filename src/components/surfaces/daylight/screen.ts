import type { Size } from "./gl/pass";
import { Renderer, type Picture } from "./renderer";

/** Holds the renderer and the canvas that the page shows. */

const CANVAS_CLASS = "daylight_light";
/** A page can have about 16 graphics contexts, so only some still pictures are made at the same time. */
const STILL_LIMIT = 4;
let still_count = 0;

/** A slow computer gets fewer pixels for each px of the page, one step at a time. */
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
  #ratio = 0;
  #ratio_limit = Infinity;
  /** The numbers that decide how much work a picture is. */
  #work_key = "";
  /** What the textures and the strokes were made for. */
  #frame_key = "";
  #paint_key = "";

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
    this.#frame_key = "";
    this.#canvas.addEventListener("webglcontextlost", this.#lose);
    return true;
  }

  show(picture: Picture, size: Size): void {
    if (!this.#renderer) return;
    this.#fit(this.#renderer, size, picture);
    this.#paint(this.#renderer, picture);
    this.#renderer.draw(picture);
    this.#put_on_page(this.#is_still ? this.#copy_canvas() : this.#canvas);
  }

  /** Makes the picture smaller. */
  lower_quality(): void {
    this.#ratio_limit = RATIO_STEPS.find((step) => step < this.#ratio) ?? this.#ratio;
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

  #fit(renderer: Renderer, [width, height]: Size, { optics }: Picture): void {
    const { pixel_ratio, cell_px, frame_rate } = optics;
    const work_key = [pixel_ratio, cell_px, frame_rate].join();
    // The computer can be fast enough for the new numbers.
    if (work_key !== this.#work_key) this.#ratio_limit = Infinity;
    this.#work_key = work_key;
    this.#ratio = Math.min(devicePixelRatio, pixel_ratio, this.#ratio_limit, Math.sqrt(MOST_PIXELS / (width * height)));
    const frame_key = [width, height, this.#ratio, cell_px].join();
    if (frame_key === this.#frame_key) return;
    this.#frame_key = frame_key;
    this.#paint_key = "";
    renderer.resize([width, height], this.#ratio, cell_px);
  }

  #paint(renderer: Renderer, picture: Picture): void {
    const paint_key = JSON.stringify([picture.strokes, picture.paints, picture.amounts]);
    if (paint_key === this.#paint_key) return;
    this.#paint_key = paint_key;
    renderer.paint(picture);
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
