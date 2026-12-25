import { COVER_VERTEX, HEAD } from "../gl/chunks";
import type { Pass, Size } from "../gl/pass";
import { Program, type Inputs } from "../gl/program";
import { Target } from "../gl/target";
import type { Optics } from "../scene";

/** A sheet of water between the sun and the wall. The wave equation moves the ripples, and the wind keeps some long waves. */

export interface Touch {
  x: number;
  y: number;
  /** The width of the finger, in px. */
  radius: number;
  force: number;
}

const WAVE_LIMIT = 12;
const STEP_S = 1 / 120;
/** In one step, a ring must cross less than one cell. If not, the numbers grow without end. */
const CELL_LIMIT = 0.7;
const NO_TOUCH: Touch = { x: 0, y: 0, radius: 1, force: 0 };

const FULL_TURN = 2 * Math.PI;
const to_radians = (degrees: number): number => (degrees / 360) * FULL_TURN;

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
uniform vec4 u_waves[${WAVE_LIMIT}];
in vec2 v_point;
out vec4 color;

void main() {
  ivec2 cell = ivec2(gl_FragCoord.xy);
  vec4 around = read_around(cell);
  vec2 rise = (around.yw - around.xz) / (2.0 * u_cell);
  for (int index = 0; index < ${WAVE_LIMIT}; index += 1) {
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
  height: number;
}

/** A wind from one side makes waves of many lengths. The golden ratio spreads them evenly. */
function make_waves({ flow, wave_count, wave_px, wave_range, wind_angle, wind_spread, gravity, skin }: Optics): Wave[] {
  return Array.from({ length: WAVE_LIMIT }, (_, index) => {
    const spread = (index * 0.618034) % 1;
    const angle = to_radians(wind_angle + (((index * 0.754878) % 1) - 0.5) * wind_spread);
    const number = FULL_TURN / (wave_px * 2 ** (spread * wave_range));
    return {
      direction: [Math.cos(angle), Math.sin(angle)],
      number,
      turn: Math.sqrt(gravity * number + skin * number ** 3),
      height: index < wave_count ? (0.0265 * flow) / number / (0.55 + spread) : 0,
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
  /** The size of the sheet of water, in px. */
  #size: Size = [1, 1];
  #cell_px = 1;
  #sheet: Sheet | undefined;
  #rest_s = 0;
  /** A fast screen can have a picture without a step, so a touch waits for the next step. */
  #push: Touch | undefined;
  /** The place of each long wave in its turn, at this time. So a wave does not jump when a number changes. */
  #phases = Array.from({ length: WAVE_LIMIT }, (_, index) => index * 2.399963);
  #time_s = 0;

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

  resize(size: Size, cell_px: number): void {
    const gl = this.#gl;
    const cells = { width: size[0], height: size[1], scale: 1 / cell_px };
    this.dispose();
    this.#size = size;
    this.#cell_px = cell_px;
    this.#sheet = {
      now: new Target(gl, { ...cells, formats: [this.#format] }),
      next: new Target(gl, { ...cells, formats: [this.#format] }),
      slopes: new Target(gl, { ...cells, formats: [gl.RGBA16F] }),
    };
  }

  /** Moves the water. A touch pushes it down one time. */
  move(frame_s: number, touch: Touch | undefined, optics: Optics): void {
    this.#rest_s += frame_s;
    this.#push = touch ?? this.#push;
    while (this.#rest_s >= STEP_S) {
      this.#take_step(this.#push ?? NO_TOUCH, optics);
      this.#push = undefined;
      this.#rest_s -= STEP_S;
    }
  }

  /** Works out the slope of the water at each place, with the long waves at this time. */
  draw(time_s: number, optics: Optics): void {
    if (!this.#sheet) return;
    const { now, slopes } = this.#sheet;
    const waves = make_waves(optics);
    const elapsed_s = time_s - this.#time_s;
    this.#time_s = time_s;
    this.#phases = this.#phases.map((phase, index) => (phase - (waves[index]?.turn ?? 0) * elapsed_s) % FULL_TURN);

    const inputs = waves.flatMap(({ direction: [right, down], number, height }, index) => [right * number, down * number, this.#phases[index] ?? 0, height]);
    this.#paint(this.#slope, slopes, { u_water: now.texture, u_cell: this.#cell_px, u_waves: inputs });
  }

  dispose(): void {
    Object.values(this.#sheet ?? {}).forEach((target: Target) => target.dispose());
    this.#sheet = undefined;
  }

  #take_step({ x, y, radius, force }: Touch, { ripple_speed, ripple_drag }: Optics): void {
    if (!this.#sheet) return;
    const { now, next, slopes } = this.#sheet;
    const cells_s = Math.min(ripple_speed / this.#cell_px, CELL_LIMIT / STEP_S);
    this.#paint(this.#step, next, { u_water: now.texture, u_step_s: STEP_S, u_pull: cells_s ** 2, u_drag: ripple_drag, u_touch: [x, y, radius, force] });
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
