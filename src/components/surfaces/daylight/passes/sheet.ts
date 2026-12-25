import { HEAD, NOISE, OPTICS, PLACE } from "../gl/chunks";
import { Net } from "../gl/net";
import type { Pass, Size } from "../gl/pass";
import { Program, type Inputs } from "../gl/program";
import { Target } from "../gl/target";

/**
 * Sends sunlight through the sheet of water to the wall.
 * Each square of a net is a beam. Where the water makes a beam narrow, its light becomes strong.
 */

export const SHEET_BANDS = 7;

const VERTEX = `${HEAD}${PLACE}${OPTICS}
uniform sampler2D u_slopes;
/** The place and the size of the sheet of water. */
uniform vec4 u_frame;
uniform float u_sun_right;
uniform float u_sun_down;
uniform float u_reach_px;
uniform float u_waves_um[${SHEET_BANDS}];
out vec2 v_source;
flat out int v_band;

void main() {
  ivec2 cells = textureSize(u_slopes, 0);
  ivec2 cell = ivec2(gl_VertexID % cells.x, gl_VertexID / cells.x);
  vec2 share = (vec2(cell) + 0.5) / vec2(cells);
  vec2 rise = texelFetch(u_slopes, cell, 0).xy;
  vec2 sun = vec2(u_sun_right, u_sun_down);
  vec2 slope = bend_ray(sun, rise, find_index(u_waves_um[gl_InstanceID]));
  v_source = u_frame.xy + share * u_frame.zw;
  v_band = gl_InstanceID;
  gl_Position = place(v_source + (slope - sun) * u_reach_px);
}
`;

const FRAGMENT = `${HEAD}${NOISE}
uniform vec3 u_weights[${SHEET_BANDS}];
/** The area of one pixel of the target, in px of the stage. */
uniform float u_grain;
uniform float u_time;
uniform float u_focus_limit;
uniform float u_shade;
uniform float u_shade_light;
uniform float u_window_angle;
uniform float u_window_size;
uniform float u_window_blur;
uniform float u_leaf_cover;
uniform float u_leaf_size;
in vec2 v_source;
flat in int v_band;
out vec4 color;

/** The light of one pane. Its border is softer when it is farther from the window, as the shadow of a real sun. */
float find_pane(vec2 spot, float first, float last, float soft) {
  return smoothstep(first - soft, first + soft, spot.y) * (1.0 - smoothstep(last - soft, last + soft, spot.y));
}

/** The sun comes through a window with three panes, and through some leaves in front of it. */
float find_window(vec2 point) {
  vec2 spot = (point - u_size * 0.5) / max(u_size.x, u_size.y);
  float turn = radians(u_window_angle);
  spot = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * spot;
  float leaves = find_cloud(spot / u_leaf_size * vec2(3.4, 5.2) + vec2(u_time * 0.01, 4.0), 71);
  spot /= u_window_size;
  float soft = max(mix(0.012, 0.05, smoothstep(-0.6, 0.6, spot.x)) * u_window_blur, 0.0005);
  float panes = find_pane(spot, -0.5, -0.27, soft) + find_pane(spot, -0.235, 0.05, soft) + find_pane(spot, 0.19, 0.37, soft);
  float more = (u_leaf_cover - 1.0) * 0.6;
  return mix(u_shade_light, 1.0, panes * smoothstep(-0.48 + more, -0.1 + more, leaves));
}

void main() {
  vec2 across = dFdx(v_source);
  vec2 down = dFdy(v_source);
  float focus = abs(across.x * down.y - across.y * down.x) / u_grain;
  float window = mix(1.0, find_window(v_source), u_shade);
  color = vec4(u_weights[v_band] * min(focus, u_focus_limit) * window, 0.0);
}
`;

const SCALE = 0.5;

export class SheetPass implements Pass {
  readonly programs: Program[];
  readonly #gl: WebGL2RenderingContext;
  readonly #program: Program;
  #net: Net | undefined;
  #light: Target | undefined;

  constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#program = new Program(gl, VERTEX, FRAGMENT);
    this.programs = [this.#program];
  }

  /** The light behind the water. */
  get light(): Target | undefined {
    return this.#light;
  }

  resize([width, height]: Size): void {
    this.dispose();
    this.#light = new Target(this.#gl, { width, height, scale: SCALE, formats: [this.#gl.RGBA16F], has_copies: true, is_smooth: true });
  }

  /** The net has one corner for each cell of the water. */
  draw(slopes: Target, inputs: Inputs): void {
    const gl = this.#gl;
    if (!this.#light) return;
    this.#net ??= new Net(gl, slopes.width - 1, slopes.height - 1);
    this.#light.open();
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.#program.use({ ...inputs, u_slopes: slopes.texture, u_grain: SCALE ** -2, u_flip: 1 });
    this.#net.draw(SHEET_BANDS);
    this.#light.close();
  }

  dispose(): void {
    this.#net?.dispose();
    this.#light?.dispose();
    this.#net = undefined;
    this.#light = undefined;
  }
}
