import { BODY, COVER_VERTEX, HEAD, OPTICS, PLACE, SOFT_READ } from "../gl/chunks";
import { Net } from "../gl/net";
import type { Pass, Size } from "../gl/pass";
import { Program, type Inputs } from "../gl/program";
import { Target } from "../gl/target";

/**
 * Sends the light through each piece of glass to the wall.
 * A net of rings covers the glass, with most rings on the round edge, because the edge bends the light most.
 */

export const BEAM_BANDS = 9;

/** The net has four equal quarters. Each has one corner and the straight part after it. */
const CORNER_STEPS = 20;
const QUARTER_STEPS = 24;
const EDGE_RINGS = 16;
const RINGS = 19;

const COPY_SHADER = `${HEAD}${SOFT_READ}
uniform sampler2D u_sheet;
uniform sampler2D u_strokes;
/** How much the light follows the strokes, from 0 to 1. */
uniform float u_brush;
in vec2 v_point;
out vec4 color;

void main() {
  // A stroke has the light of a place near its middle, so a border of light has the form of the strokes.
  vec2 middle = v_point - texture(u_strokes, v_point / u_size).xy * 0.6;
  vec3 painted = read_soft(u_sheet, middle / u_size, 3.2).rgb;
  vec3 sharp = texture(u_sheet, v_point / u_size).rgb;
  // The last number is the share of the sky that this place sees.
  color = vec4(max(mix(sharp, painted, u_brush), 0.0), 1.0);
}
`;

const VERTEX = `${HEAD}${PLACE}${OPTICS}${BODY}
uniform vec2 u_sun;
uniform float u_waves_um[${BEAM_BANDS}];
/** 1 paints the shadow, and 0 paints the light. */
uniform float u_is_shadow;
uniform vec3 u_stain;
out vec2 v_source;
out vec2 v_origin;
out vec3 v_share;
flat out int v_band;

const int CORNER_STEPS = ${CORNER_STEPS};
const int QUARTER_STEPS = ${QUARTER_STEPS};
const int EDGE_RINGS = ${EDGE_RINGS};
const int RINGS = ${RINGS};

vec2 find_side(int quarter) {
  return vec2(quarter == 0 || quarter == 3 ? 1.0 : -1.0, quarter < 2 ? 1.0 : -1.0);
}

/** A place on the outline, and the direction away from the glass there. */
vec4 trace_outline(int number) {
  int quarter = (number / QUARTER_STEPS) % 4;
  int part = number % QUARTER_STEPS;
  float angle = (float(quarter) + min(float(part) / float(CORNER_STEPS), 1.0)) * 0.5 * PI;
  vec2 away = vec2(cos(angle), sin(angle));
  vec2 inner = u_box.zw - u_form.x;
  float way = float(max(part - CORNER_STEPS, 0)) / float(QUARTER_STEPS - CORNER_STEPS);
  vec2 center = mix(find_side(quarter), find_side((quarter + 1) % 4), way) * inner;
  return vec4(center + away * u_form.x, away);
}

void main() {
  int stride = 4 * QUARTER_STEPS + 1;
  int ring = gl_VertexID / stride;
  vec4 outline = trace_outline(gl_VertexID % stride);
  float inset = u_form.y * pow(min(float(ring) / float(EDGE_RINGS), 1.0), 1.6);
  float inward = float(max(ring - EDGE_RINGS, 0)) / float(RINGS - EDGE_RINGS);
  vec2 local = (outline.xy - outline.zw * inset) * (1.0 - inward);

  vec2 height = find_height(inset + 0.02);
  Passage passage = pass_glass(u_sun, -outline.zw * height.y, height.x, find_index(u_waves_um[gl_InstanceID]));
  v_origin = u_box.xy + local;
  v_source = v_origin + u_sun * (u_form.w + height.x);
  // A ray that is almost flat goes too far to light one place.
  float flat_ray = smoothstep(3.0, 9.0, dot(passage.slope, passage.slope));
  v_share = passage.share * exp(-u_stain * passage.path) * (1.0 - flat_ray);
  v_band = gl_InstanceID;
  vec2 landing = v_origin + passage.shift + passage.slope * u_form.w;
  gl_Position = place(mix(landing, v_source, u_is_shadow));
}
`;

const FRAGMENT = `${HEAD}${BODY}
uniform sampler2D u_sheet;
uniform vec3 u_weights[${BEAM_BANDS}];
uniform float u_grain;
uniform float u_is_shadow;
/** The light that is left above this piece, when it lies on another one. */
uniform vec3 u_above;
uniform float u_opacity;
in vec2 v_source;
in vec2 v_origin;
in vec3 v_share;
flat in int v_band;
out vec4 color;

void main() {
  float clip = find_clip(v_origin) * u_opacity;
  if (u_is_shadow > 0.5) {
    color = vec4(0.0, 0.0, 0.0, clip);
    return;
  }
  vec2 across = dFdx(v_source);
  vec2 down = dFdy(v_source);
  float focus = min(abs(across.x * down.y - across.y * down.x) / u_grain, 26.0);
  vec3 light = texture(u_sheet, v_source / u_size).rgb * u_above;
  color = vec4(light * u_weights[v_band] * v_share * focus * clip, 0.0);
}
`;

const SCALE = 0.75;

export class BeamPass implements Pass {
  readonly programs: Program[];
  readonly #gl: WebGL2RenderingContext;
  readonly #copy: Program;
  readonly #program: Program;
  readonly #net: Net;
  #light: Target | undefined;

  constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#copy = new Program(gl, COVER_VERTEX, COPY_SHADER);
    this.#program = new Program(gl, VERTEX, FRAGMENT);
    this.#net = new Net(gl, 4 * QUARTER_STEPS, RINGS);
    this.programs = [this.#copy, this.#program];
  }

  /** The light on the wall, and in the last number the share of the sky that each place sees. */
  get light(): Target | undefined {
    return this.#light;
  }

  resize([width, height]: Size): void {
    this.#light?.dispose();
    this.#light = new Target(this.#gl, { width, height, scale: SCALE, formats: [this.#gl.RGBA16F], has_copies: true, is_smooth: true });
  }

  /** Paints the light on the wall: first without glass, and then one piece of glass after the other. */
  draw(inputs: Inputs, bodies: Inputs[]): void {
    const gl = this.#gl;
    if (!this.#light) return;
    this.#light.open();
    gl.disable(gl.BLEND);
    this.#copy.use({ ...inputs, u_flip: 1 });
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    this.#program.use({ ...inputs, u_grain: SCALE ** -2, u_flip: 1 });
    bodies.forEach((body) => this.#draw_body(body));
    this.#light.close();
  }

  dispose(): void {
    this.#net.dispose();
    this.#light?.dispose();
  }

  #draw_body(body: Inputs): void {
    const gl = this.#gl;
    // The glass takes the light away from the place behind it...
    this.#program.set({ ...body, u_is_shadow: 1 });
    gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    this.#net.draw(1);
    // ...and sends it to another place.
    this.#program.set({ u_is_shadow: 0 });
    gl.blendFunc(gl.ONE, gl.ONE);
    this.#net.draw(BEAM_BANDS);
  }
}
