import { COVER_VERTEX, HEAD, SOFT_READ } from "../gl/chunks";
import type { Pass, Size } from "../gl/pass";
import { Program, type Inputs } from "../gl/program";
import { Target } from "../gl/target";

/** Paints the light of the water with the strokes of the wall, so a border of light has the form of the strokes. */

const BRUSH_SHADER = `${HEAD}${SOFT_READ}
uniform sampler2D u_sheet;
uniform sampler2D u_strokes;
uniform float u_brush;
uniform float u_brush_pull;
uniform float u_brush_blur;
in vec2 v_point;
out vec4 color;

void main() {
  // A stroke has the light of a place near its middle.
  vec2 middle = v_point - texture(u_strokes, v_point / u_size).xy * u_brush_pull;
  vec3 painted = read_soft(u_sheet, middle / u_size, u_brush_blur).rgb;
  vec3 sharp = texture(u_sheet, v_point / u_size).rgb;
  color = vec4(max(mix(sharp, painted, u_brush), 0.0), 1.0);
}
`;

const SCALE = 0.75;

export class BrushPass implements Pass {
  readonly programs: Program[];
  readonly #gl: WebGL2RenderingContext;
  readonly #program: Program;
  #light: Target | undefined;

  constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#program = new Program(gl, COVER_VERTEX, BRUSH_SHADER);
    this.programs = [this.#program];
  }

  /** The light on the wall. */
  get light(): Target | undefined {
    return this.#light;
  }

  resize([width, height]: Size): void {
    this.dispose();
    this.#light = new Target(this.#gl, { width, height, scale: SCALE, formats: [this.#gl.RGBA16F], has_copies: true });
  }

  draw(inputs: Inputs): void {
    const gl = this.#gl;
    if (!this.#light) return;
    this.#light.open();
    gl.disable(gl.BLEND);
    this.#program.use({ ...inputs, u_flip: 1 });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.#light.close();
  }

  dispose(): void {
    this.#light?.dispose();
    this.#light = undefined;
  }
}
