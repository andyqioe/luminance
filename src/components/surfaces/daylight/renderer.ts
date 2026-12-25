import { name_lamp, name_numbers } from "./gl/inputs";
import type { Pass, Size } from "./gl/pass";
import type { Inputs } from "./gl/program";
import { list_bands } from "./gl/spectrum";
import type { DaylightLamp, Pigment } from "./mood";
import type { DaylightOptics, DaylightStrokes } from "./optics";
import { BrushPass } from "./passes/brush";
import { PaintPass } from "./passes/paint";
import { SHEET_BANDS, SheetPass } from "./passes/sheet";
import { WallPass } from "./passes/wall";
import { WaterPass, type Touch } from "./passes/water";

/** Paints one picture. The order is the way of the light: water, wall, and then the eye. */

export interface Picture {
  time_s: number;
  frame_s: number;
  touch: Touch | undefined;
  optics: DaylightOptics;
  strokes: DaylightStrokes;
  pigments: Pigment[];
  lamp: DaylightLamp;
}

/** The water is larger than the stage, because the light comes from the side. */
const MARGIN_PX = 150;

const BANDS = list_bands(SHEET_BANDS);
const WHITE_LIGHT: Inputs = {
  u_waves_um: BANDS.map(({ wave_um }) => wave_um),
  u_weights: BANDS.flatMap(({ weight }) => weight),
};

const CONTEXT_OPTIONS: WebGLContextAttributes = {
  alpha: false,
  antialias: false,
  depth: false,
  powerPreference: "high-performance",
  // Without a graphics processor, a still picture is better than a slow one.
  failIfMajorPerformanceCaveat: true,
};

export class Renderer {
  readonly #canvas: HTMLCanvasElement;
  readonly #gl: WebGL2RenderingContext;
  readonly #water: WaterPass;
  readonly #sheet: SheetPass;
  readonly #paint: PaintPass;
  readonly #brush: BrushPass;
  readonly #wall: WallPass;
  readonly #passes: Pass[];
  #size: Size = [1, 1];

  /** Returns nothing when the computer cannot do this. */
  static open(canvas: HTMLCanvasElement): Renderer | undefined {
    const gl = canvas.getContext("webgl2", CONTEXT_OPTIONS);
    if (!gl) return undefined;
    if (gl.getExtension("EXT_color_buffer_float")) return new Renderer(canvas, gl, gl.RG32F);
    // Some phones can paint only on 16-bit numbers.
    if (gl.getExtension("EXT_color_buffer_half_float")) return new Renderer(canvas, gl, gl.RG16F);
    return undefined;
  }

  private constructor(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, water_format: number) {
    this.#canvas = canvas;
    this.#gl = gl;
    this.#water = new WaterPass(gl, water_format);
    this.#sheet = new SheetPass(gl);
    this.#paint = new PaintPass(gl);
    this.#brush = new BrushPass(gl);
    this.#wall = new WallPass(gl);
    this.#passes = [this.#water, this.#sheet, this.#paint, this.#brush, this.#wall];
  }

  /** The graphics processor prepares the programs in the background. */
  get is_ready(): boolean {
    return this.#passes.every(({ programs }) => programs.every((program) => program.is_ready));
  }

  /** Makes the textures again for a new size of the stage. */
  resize([width, height]: Size, pixel_ratio: number, cell_px: number): void {
    this.#size = [width, height];
    this.#canvas.width = Math.round(width * pixel_ratio);
    this.#canvas.height = Math.round(height * pixel_ratio);
    this.#water.resize([width + 2 * MARGIN_PX, height + 2 * MARGIN_PX], cell_px);
    [this.#sheet, this.#paint, this.#brush].forEach((pass) => pass.resize(this.#size));
  }

  /** Paints the strokes. They stay until the next call. */
  paint({ strokes, pigments }: Picture): void {
    this.#paint.draw(strokes, pigments);
  }

  draw({ time_s, frame_s, touch, optics, lamp }: Picture): void {
    const [width, height] = this.#size;
    const inputs = { ...name_numbers(optics), u_size: this.#size, u_time: time_s };
    this.#water.move(frame_s, touch && { ...touch, x: touch.x + MARGIN_PX, y: touch.y + MARGIN_PX }, optics);
    this.#water.draw(time_s, optics);

    const { slopes } = this.#water;
    const { light: sheet } = this.#sheet;
    if (!slopes || !sheet) return;
    const frame = [-MARGIN_PX, -MARGIN_PX, width + 2 * MARGIN_PX, height + 2 * MARGIN_PX];
    this.#sheet.draw(slopes, { ...inputs, ...WHITE_LIGHT, u_frame: frame });

    const [colors, strokes] = this.#paint.textures;
    const { light } = this.#brush;
    if (!colors || !strokes || !light) return;
    this.#brush.draw({ ...inputs, u_sheet: sheet.texture, u_strokes: strokes });
    this.#wall.draw({ ...inputs, ...name_lamp(lamp), u_light: light.texture, u_paint: colors, u_strokes: strokes });
  }

  dispose(): void {
    this.#passes.forEach((pass) => pass.dispose?.());
    this.#gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
