import type { Pass, Size } from "./gl/pass";
import type { Inputs } from "./gl/program";
import { list_lamps, list_pigments, type DaylightMood, type DayTime } from "./mood";
import { list_bands, type DaylightOptics } from "./optics";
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
  mood: DaylightMood;
  optics: DaylightOptics;
  day_time: DayTime;
}

const WATER_INDEX = 1.333;
/** The water is larger than the stage, because the light comes from the side. */
const MARGIN_PX = 150;
/** The space between the water and the wall, in px. */
const REACH_PX = 300;

const BANDS = list_bands(SHEET_BANDS);
const WATER_LIGHT: Inputs = {
  u_index: WATER_INDEX,
  u_reach: REACH_PX,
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
  resize([width, height]: Size, pixel_ratio: number): void {
    this.#size = [width, height];
    this.#canvas.width = Math.round(width * pixel_ratio);
    this.#canvas.height = Math.round(height * pixel_ratio);
    this.#water.resize([width + 2 * MARGIN_PX, height + 2 * MARGIN_PX]);
    [this.#sheet, this.#paint, this.#brush].forEach((pass) => pass.resize(this.#size));
  }

  /** Paints the wall with the colours of a mood. The strokes stay until the next call. */
  paint(mood: DaylightMood): void {
    this.#paint.draw(list_pigments(mood));
  }

  draw({ time_s, frame_s, touch, mood, optics, day_time }: Picture): void {
    const [width, height] = this.#size;
    this.#water.move(frame_s, touch && { ...touch, x: touch.x + MARGIN_PX, y: touch.y + MARGIN_PX });
    this.#water.draw(time_s, optics.flow);

    const { slopes } = this.#water;
    const { light: sheet } = this.#sheet;
    if (!slopes || !sheet) return;
    this.#sheet.draw(slopes, {
      ...WATER_LIGHT,
      u_size: this.#size,
      u_frame: [-MARGIN_PX, -MARGIN_PX, width + 2 * MARGIN_PX, height + 2 * MARGIN_PX],
      u_time: time_s,
      u_sun: optics.sun,
      u_dispersion: optics.dispersion,
      u_shade: optics.shade,
    });

    const [colors, strokes] = this.#paint.textures;
    const { light } = this.#brush;
    if (!colors || !strokes || !light) return;
    this.#brush.draw({ u_size: this.#size, u_sheet: sheet.texture, u_strokes: strokes, u_brush: optics.brush });
    this.#wall.draw({ ...list_lamps(mood, day_time), u_size: this.#size, u_light: light.texture, u_paint: colors, u_strokes: strokes });
  }

  dispose(): void {
    this.#passes.forEach((pass) => pass.dispose?.());
    this.#gl.getExtension("WEBGL_lose_context")?.loseContext();
  }
}
