import { COVER_VERTEX, HEAD } from "../gl/chunks";
import type { Pass, Size } from "../gl/pass";
import { Program, type Inputs } from "../gl/program";
import { Target } from "../gl/target";

/** A sheet of water between the sun and the wall. The wave equation moves the ripples, and the wind keeps some long waves. */

export interface Touch {
  x: number;
  y: number;
  /** The width of the finger, in px. */
  radius: number;
  force: number;
}

const WAVE_COUNT = 12;
const STEP_S = 1 / 120;
const STEP_LIMIT = 4;
/** The size of one cell of the water, in px. */
const CELL_PX = 6;
const RIPPLE_SPEED = 210;
const RIPPLE_DRAG = 0.8;
const NO_TOUCH: Touch = { x: 0, y: 0, radius: 1, force: 0 };

/** The gravity and the skin of the water, for waves that are as long as they are on a screen. */
const GRAVITY = 34;
const TENSION = 2600;

const NEIGHBOURS = `
uniform sampler2D u_water;

float read_height(ivec2 cell) {
  return texelFetch(u_water, clamp(cell, ivec2(0), textureSize(u_water, 0) - 1), 0).x;
}

/** The height of the water to the left, to the right, above and below. */
vec4 read_around(ivec2 cell) {
  const ivec2 STEP = ivec2(1, 0);
  return vec4(read_height(cell - STEP.xy), read_height(cell + STEP.xy), read_height(cell - STEP.yx), read_height(cell + STEP.yx));
}
`;

const STEP_SHADER = `${HEAD}${NEIGHBOURS}
uniform float u_step_s;
uniform float u_pull;
uniform float u_drag;
uniform vec4 u_touch;
in vec2 v_point;
out vec4 color;

void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  vec2 here = texelFetch(u_water, cell, 0).xy;
  float around = dot(read_around(cell), vec4(1.0));
  // The water near the border is thick, so that a wave does not come back.
  vec2 margin = min(v_point, u_size - v_point);
  float border = 1.0 - smoothstep(0.0, 110.0, min(margin.x, margin.y));
  float speed = here.y + (around - 4.0 * here.x) * u_pull * u_step_s;
  speed *= exp(-(u_drag + border * 9.0) * u_step_s);

  vec2 away = (v_point - u_touch.xy) / u_touch.z;
  float reach = dot(away, away);
  float push = u_touch.w * (1.0 - reach) * exp(-reach);
  color = vec4(here.x + speed * u_step_s + push, speed, 0.0, 1.0);
}
`;

const SLOPE_SHADER = `${HEAD}${NEIGHBOURS}
uniform float u_cell;
/** The direction and the wave number, the phase, and the height of each long wave. */
uniform vec4 u_waves[${WAVE_COUNT}];
in vec2 v_point;
out vec4 color;

void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  vec4 around = read_around(cell);
  vec2 rise = (around.yw - around.xz) / (2.0 * u_cell);
  for (int index = 0; index < ${WAVE_COUNT}; index += 1) {
    vec4 wave = u_waves[index];
    rise += wave.xy * wave.w * cos(dot(wave.xy, v_point) + wave.z);
  }
  color = vec4(rise, read_height(cell), 1.0);
}
`;

interface Wave {
  direction: [number, number];
  /** Radians for each px. */
  number: number;
  /** Radians for each second. Long waves are faster, as on real water. */
  turn: number;
  phase: number;
  height: number;
}

/** A wind from one side makes waves of many lengths. The golden ratio spreads them evenly. */
function make_waves(): Wave[] {
  return Array.from({ length: WAVE_COUNT }, (_, index) => {
    const spread = (index * 0.618034) % 1;
    const length_px = 165 * 2 ** (spread * 1.8);
    const angle = 0.95 + (((index * 0.754878) % 1) - 0.5) * 1.7;
    const number = (2 * Math.PI) / length_px;
    return {
      direction: [Math.cos(angle), Math.sin(angle)],
      number,
      turn: Math.sqrt(GRAVITY * number + TENSION * number ** 3),
      phase: index * 2.399963,
      height: 0.0265 / number / (0.55 + spread),
    };
  });
}

interface Sheet {
  now: Target;
  next: Target;
  slopes: Target;
}

export class WaterPass implements Pass {
  readonly programs: Program[];
  readonly #gl: WebGL2RenderingContext;
  readonly #format: number;
  readonly #step: Program;
  readonly #slope: Program;
  readonly #waves = make_waves();
  /** The size of the sheet of water, in px. */
  #size: Size = [1, 1];
  #sheet: Sheet | undefined;
  #rest_s = 0;

  /** The format has two numbers for each cell: the height and the speed. */
  constructor(gl: WebGL2RenderingContext, format: number) {
    this.#gl = gl;
    this.#format = format;
    this.#step = new Program(gl, COVER_VERTEX, STEP_SHADER);
    this.#slope = new Program(gl, COVER_VERTEX, SLOPE_SHADER);
    this.programs = [this.#step, this.#slope];
  }

  /** How much the water rises at each place, for each px. */
  get slopes(): Target | undefined {
    return this.#sheet?.slopes;
  }

  resize(size: Size): void {
    const gl = this.#gl;
    const cells = { width: size[0], height: size[1], scale: 1 / CELL_PX };
    this.dispose();
    this.#size = size;
    this.#sheet = {
      now: new Target(gl, { ...cells, formats: [this.#format] }),
      next: new Target(gl, { ...cells, formats: [this.#format] }),
      slopes: new Target(gl, { ...cells, formats: [gl.RGBA16F] }),
    };
  }

  /** Moves the water. A touch pushes it down one time. */
  move(frame_s: number, touch: Touch | undefined): void {
    this.#rest_s = Math.min(this.#rest_s + frame_s, STEP_S * STEP_LIMIT);
    let push = touch;
    while (this.#rest_s >= STEP_S) {
      this.#take_step(push ?? NO_TOUCH);
      push = undefined;
      this.#rest_s -= STEP_S;
    }
  }

  /** Works out the slope of the water at each place, with the long waves at this time. */
  draw(time_s: number, flow: number): void {
    if (!this.#sheet) return;
    const { now, slopes } = this.#sheet;
    const waves = this.#waves.flatMap(({ direction: [right, down], number, turn, phase, height }) => {
      return [right * number, down * number, phase - turn * time_s, height * flow];
    });
    this.#paint(this.#slope, slopes, { u_water: now.texture, u_cell: CELL_PX, u_waves: waves });
  }

  dispose(): void {
    Object.values(this.#sheet ?? {}).forEach((target: Target) => target.dispose());
    this.#sheet = undefined;
  }

  #take_step({ x, y, radius, force }: Touch): void {
    if (!this.#sheet) return;
    const { now, next, slopes } = this.#sheet;
    const pull = (RIPPLE_SPEED / CELL_PX) ** 2;
    this.#paint(this.#step, next, { u_water: now.texture, u_step_s: STEP_S, u_pull: pull, u_drag: RIPPLE_DRAG, u_touch: [x, y, radius, force] });
    this.#sheet = { now: next, next: now, slopes };
  }

  #paint(program: Program, target: Target, inputs: Inputs): void {
    target.open();
    program.use({ ...inputs, u_size: this.#size, u_flip: 1 });
    this.#gl.disable(this.#gl.BLEND);
    this.#gl.drawArrays(this.#gl.TRIANGLES, 0, 3);
    target.close();
  }
}
