import { bends_light, list_inputs, type Body } from "./body";
import type { Pass, Size } from "./gl/pass";
import type { Inputs } from "./gl/program";
import { list_lamps, list_pigments, type DaylightMood, type DayTime } from "./mood";
import { list_bands, type DaylightOptics } from "./optics";
import { BEAM_BANDS, BeamPass } from "./passes/beams";
import { GlassPass, VIEW_BANDS } from "./passes/glass";
import { PaintPass } from "./passes/paint";
import { SHEET_BANDS, SheetPass } from "./passes/sheet";
import { WallPass } from "./passes/wall";
import { WaterPass, type Touch } from "./passes/water";

/** Paints one picture. The order is the way of the light: water, glass, wall, and then the eye. */

export interface Picture {
  time_s: number;
  frame_s: number;
  touch: Touch | undefined;
  bodies: Body[];
  mood: DaylightMood;
  optics: DaylightOptics;
  day_time: DayTime;
}

const WATER_INDEX = 1.333;
/** The water is larger than the stage, because the light comes from the side. */
const MARGIN_PX = 150;
/** The space between the water and the wall, in px. */
const REACH_PX = 300;

const describe_bands = (count: number): Inputs => {
  const bands = list_bands(count);
  return { u_waves_um: bands.map(({ wave_um }) => wave_um), u_weights: bands.flatMap(({ weight }) => weight) };
};

const SHEET_LIGHT = describe_bands(SHEET_BANDS);
const BEAM_LIGHT = describe_bands(BEAM_BANDS);
const VIEW_LIGHT = describe_bands(VIEW_BANDS);

const CONTEXT_OPTIONS: WebGLContextAttributes = {
  alpha: false,
  antialias: false,
  depth: false,
  powerPreference: "high-performance",
  // Without a graphics processor, the glass of the stylesheet is better than a slow picture.
  failIfMajorPerformanceCaveat: true,
};

export class Renderer {
  readonly #canvas: HTMLCanvasElement;
  readonly #gl: WebGL2RenderingContext;
  readonly #water: WaterPass;
  readonly #sheet: SheetPass;
  readonly #paint: PaintPass;
  readonly #beams: BeamPass;
  readonly #wall: WallPass;
  readonly #glass: GlassPass;
  readonly #passes: Pass[];
  #size: Size = [1, 1];
  #pixel_ratio = 1;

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
    this.#beams = new BeamPass(gl);
    this.#wall = new WallPass(gl);
    this.#glass = new GlassPass(gl);
    this.#passes = [this.#water, this.#sheet, this.#paint, this.#beams, this.#wall, this.#glass];
  }

  /** The graphics processor prepares the programs in the background. */
  get is_ready(): boolean {
    return this.#passes.every(({ programs }) => programs.every((program) => program.is_ready));
  }

  /** Makes the textures again for a new size of the stage. */
  resize([width, height]: Size, pixel_ratio: number): void {
    this.#size = [width, height];
    this.#pixel_ratio = pixel_ratio;
    this.#canvas.width = Math.round(width * pixel_ratio);
    this.#canvas.height = Math.round(height * pixel_ratio);
    this.#water.resize([width + 2 * MARGIN_PX, height + 2 * MARGIN_PX]);
    [this.#sheet, this.#paint, this.#beams, this.#wall].forEach((pass) => pass.resize(this.#size));
  }

  /** Paints the wall with the colours of a mood. The strokes stay until the next call. */
  paint(mood: DaylightMood): void {
    this.#paint.draw(list_pigments(mood));
  }

  draw({ time_s, frame_s, touch, bodies, mood, optics, day_time }: Picture): void {
    const [width, height] = this.#size;
    const pieces = bodies.map(list_inputs);
    const lenses = bodies.filter(bends_light).map(list_inputs);
    const shared: Inputs = {
      u_size: this.#size,
      u_time: time_s,
      u_sun: optics.sun,
      u_index: optics.index,
      u_dispersion: optics.dispersion,
      ...list_lamps(mood, day_time),
    };

    this.#water.move(frame_s, touch && { ...touch, x: touch.x + MARGIN_PX, y: touch.y + MARGIN_PX });
    this.#water.draw(time_s, optics.flow);
    const { slopes } = this.#water;
    if (!slopes) return;
    const frame = [-MARGIN_PX, -MARGIN_PX, width + 2 * MARGIN_PX, height + 2 * MARGIN_PX];
    this.#sheet.draw(slopes, { ...shared, ...SHEET_LIGHT, u_index: WATER_INDEX, u_frame: frame, u_reach: REACH_PX, u_shade: optics.shade });

    const [colors, strokes] = this.#paint.textures;
    const { light: sheet } = this.#sheet;
    if (!colors || !strokes || !sheet) return;
    this.#beams.draw({ ...shared, ...BEAM_LIGHT, u_sheet: sheet.texture, u_strokes: strokes, u_brush: optics.brush }, lenses);

    const { light } = this.#beams;
    if (!light) return;
    this.#wall.draw({ ...shared, u_light: light.texture, u_paint: colors, u_strokes: strokes });
    this.#show({ ...shared, u_sheet: sheet.texture, u_pearl: optics.pearl }, pieces);
  }

  dispose(): void {
    this.#passes.forEach((pass) => pass.dispose());
    this.#gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  /** Puts the wall on the screen, and then each piece of glass. */
  #show(shared: Inputs, pieces: Inputs[]): void {
    const { picture } = this.#wall;
    if (!picture) return;
    const inputs = { ...shared, u_wall: picture.texture };
    this.#gl.bindFramebuffer(this.#gl.FRAMEBUFFER, null);
    this.#gl.viewport(0, 0, this.#canvas.width, this.#canvas.height);
    this.#wall.show(inputs);
    this.#glass.draw({ ...inputs, ...VIEW_LIGHT, u_pixel: 1 / this.#pixel_ratio }, pieces);
  }
}
