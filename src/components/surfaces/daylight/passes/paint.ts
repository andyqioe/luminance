import { COVER_VERTEX, HEAD, NOISE, PLACE } from "../gl/chunks";
import type { Pass, Size } from "../gl/pass";
import { name_numbers, name_paints } from "../gl/inputs";
import { Program } from "../gl/program";
import { Target } from "../gl/target";
import { PAINT_COUNT, type Scene, type Strokes } from "../scene";

/**
 * Paints the wall one time, with many strokes of a brush.
 * Each stroke has one colour, and it remembers how far each pixel is from its middle.
 * The wall then takes the light of the middle for the full stroke, so the light also looks painted.
 */

interface Coat {
  /** The length of a stroke, in px. */
  length_px: number;
  /** The width of a stroke, as a share of its length. */
  width: number;
  /** How many strokes cover one place. */
  cover: number;
  /** How much the colour of a stroke can differ. */
  jitter: number;
  opacity: number;
}

/** Large strokes first, and small ones on top. */
const COATS: Coat[] = [
  { length_px: 280, width: 0.34, cover: 4, jitter: 0.6, opacity: 0.9 },
  { length_px: 150, width: 0.26, cover: 2.6, jitter: 1, opacity: 0.6 },
  { length_px: 90, width: 0.17, cover: 1.3, jitter: 1.5, opacity: 0.5 },
];

/** Mixes the paints in OKLab, as marbled paper: one paint leads at each place. */
const MIXTURE = `
uniform vec3 u_paints[${PAINT_COUNT}];
/** How much of the wall each paint takes. */
uniform float u_amounts[${PAINT_COUNT}];
uniform float u_pattern_px;
uniform float u_pattern_warp;
uniform float u_pattern_edge;

vec3 mix_paints(vec2 point) {
  vec2 spot = point / u_pattern_px;
  vec2 warp = vec2(find_cloud(spot * 1.1, 11), find_cloud(spot * 1.1 + 7.0, 23));
  spot += warp * u_pattern_warp;
  vec3 mixture = vec3(0.0);
  float total = 0.0;
  for (int index = 0; index < ${PAINT_COUNT}; index += 1) {
    float lead = find_noise(spot * 1.15 + float(index) * 5.3, 40 + index) + u_amounts[index];
    float share = exp(lead * u_pattern_edge);
    mixture += u_paints[index] * share;
    total += share;
  }
  return mixture / total;
}
`;

const LEAVE_OKLAB = `
vec3 leave_oklab(vec3 lab) {
  const mat3 TO_CONE = mat3(1.0, 1.0, 1.0, 0.3963377774, -0.1055613458, -0.0894841775, 0.2158037573, -0.0638541728, -1.2914855480);
  const mat3 TO_LIGHT = mat3(
    4.0767416621, -1.2684380046, -0.0041960863,
    -3.3077115913, 2.6097574011, -0.7034186147,
    0.2309699292, -0.3413193965, 1.7076147010);
  vec3 cone = TO_CONE * lab;
  return max(TO_LIGHT * (cone * cone * cone), 0.0);
}
`;

const OUTPUTS = `
layout(location = 0) out vec4 pigment;
/** How far the middle of the stroke is, and the height of the paint. */
layout(location = 1) out vec4 stroke;
`;

const GROUND_SHADER = `${HEAD}${NOISE}${MIXTURE}${LEAVE_OKLAB}${OUTPUTS}
in vec2 v_point;

void main() {
  pigment = vec4(leave_oklab(mix_paints(v_point)), 1.0);
  stroke = vec4(0.0, 0.0, 0.5, 1.0);
}
`;

const LAYER_COUNT = 6;

const VERTEX = `${HEAD}${PLACE}${NOISE}${MIXTURE}
const int LAYERS = ${LAYER_COUNT};
/** The number of columns, the space between strokes, the length of a stroke, and its width. */
uniform vec4 u_coat;
/** Each coat has its own chance. */
uniform float u_seed;
uniform float u_jitter;
uniform float u_stroke_angle;
uniform float u_stroke_swirl;
uniform float u_stroke_scatter;
uniform float u_stroke_crossing;
/** Each layer shows some of the strokes. Together they mix the order, so the strokes do not lie like tiles on a roof. */
uniform float u_layer;
out vec2 v_brush;
out vec2 v_away;
flat out vec3 v_pigment;
flat out int v_stroke;

void main() {
  // The place of a stroke does not depend on the size of the stage, so the wall stays the same when a window grows.
  int columns = int(u_coat.x);
  ivec2 cell = ivec2(gl_InstanceID % columns, gl_InstanceID / columns);
  vec3 chance = pick_random(ivec3(cell, int(u_seed)));
  vec3 change = pick_random(ivec3(cell, int(u_seed) + 1)) - 0.5;
  vec3 order = pick_random(ivec3(cell, int(u_seed) + 2));
  gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
  if (int(order.x * float(LAYERS)) != int(u_layer)) return;
  vec2 center = (vec2(cell) + chance.xy) * u_coat.y - u_coat.z;

  float turn = radians(u_stroke_angle + find_noise(center / 430.0, 5) * u_stroke_swirl + change.x * u_stroke_scatter);
  turn += step(1.0 - u_stroke_crossing, chance.z) * 1.35;
  vec2 along = vec2(cos(turn), sin(turn));
  vec2 half_size = u_coat.z * 0.5 * vec2(1.0 + change.y * 0.6, u_coat.w * (1.0 + change.z * 0.8));
  v_brush = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  v_away = along * v_brush.x * half_size.x + vec2(-along.y, along.x) * v_brush.y * half_size.y;

  v_pigment = mix_paints(center) + vec3(change.x * 0.03, change.yz * 0.018) * u_jitter;
  v_stroke = int(order.y * 997.0);
  gl_Position = place(center + v_away);
}
`;

const FRAGMENT = `${HEAD}${NOISE}${LEAVE_OKLAB}${OUTPUTS}
uniform float u_jitter;
uniform float u_opacity;
uniform float u_stroke_hairs;
in vec2 v_brush;
in vec2 v_away;
flat in vec3 v_pigment;
flat in int v_stroke;

void main() {
  float seed = float(v_stroke) * 13.7;
  // Hairs run along the stroke, and the paint is dry at the end.
  float wide_hairs = find_noise(vec2(v_brush.y * 7.0 + seed, v_brush.x * 0.8), 3);
  float thin_hairs = find_noise(vec2(v_brush.y * 17.0 + seed, v_brush.x * 1.4 + 5.0), 4);
  float hairs = (wide_hairs * 0.6 + thin_hairs * 0.4) * u_stroke_hairs;
  float side = 1.0 - smoothstep(0.6, 1.0, abs(v_brush.y) + hairs * 0.16);
  float ends = 1.0 - smoothstep(0.4, 1.0, abs(v_brush.x) + hairs * 0.26);
  float cover = side * ends * u_opacity;
  if (cover < 0.004) discard;
  pigment = vec4(leave_oklab(v_pigment + vec3(hairs * 0.014 * u_jitter, 0.0, 0.0)), cover);
  stroke = vec4(v_away, hairs * 0.5 + 0.5, cover);
}
`;

export class PaintPass implements Pass {
  readonly programs: Program[];
  readonly #gl: WebGL2RenderingContext;
  readonly #ground: Program;
  readonly #strokes: Program;
  #size: Size = [1, 1];
  #paint: Target | undefined;

  constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#ground = new Program(gl, COVER_VERTEX, GROUND_SHADER);
    this.#strokes = new Program(gl, VERTEX, FRAGMENT);
    this.programs = [this.#ground, this.#strokes];
  }

  /** The colours of the wall, and then the strokes. */
  get textures(): WebGLTexture[] {
    return this.#paint?.textures ?? [];
  }

  resize(size: Size): void {
    const gl = this.#gl;
    this.dispose();
    this.#size = size;
    this.#paint = new Target(gl, { width: size[0], height: size[1], formats: [gl.SRGB8_ALPHA8, gl.RGBA16F] });
  }

  draw(scene: Scene): void {
    const gl = this.#gl;
    if (!this.#paint) return;
    const inputs = { ...name_numbers(scene.strokes), ...name_paints(scene), u_size: this.#size, u_flip: 1 };
    this.#paint.open();
    gl.disable(gl.BLEND);
    this.#ground.use(inputs);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.#strokes.use(inputs);
    COATS.forEach((coat) => this.#draw_coat(coat, scene.strokes));
    this.#paint.close();
  }

  dispose(): void {
    this.#paint?.dispose();
    this.#paint = undefined;
  }

  #draw_coat(coat: Coat, strokes: Strokes): void {
    const length_px = coat.length_px * strokes.stroke_length;
    const width = coat.width * strokes.stroke_width;
    const step_px = length_px * Math.sqrt(width / (coat.cover * strokes.stroke_cover));
    const [columns, rows] = this.#size.map((side_px) => Math.ceil((side_px + 2 * length_px) / step_px)) as Size;
    this.#strokes.set({
      u_coat: [columns, step_px, length_px, width],
      u_seed: coat.length_px,
      u_jitter: coat.jitter * strokes.stroke_jitter,
      u_opacity: Math.min(1, coat.opacity * strokes.stroke_opacity),
    });
    for (let layer = 0; layer < LAYER_COUNT; layer += 1) {
      this.#strokes.set({ u_layer: layer });
      this.#gl.drawArraysInstanced(this.#gl.TRIANGLE_STRIP, 0, 4, columns * rows);
    }
  }
}
