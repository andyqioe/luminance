import { COVER_VERTEX, HEAD, NOISE, SOFT_READ } from "../gl/chunks";
import { FINISH } from "../gl/finish";
import type { Pass, Size } from "../gl/pass";
import { Program, type Inputs } from "../gl/program";
import { Target } from "../gl/target";

/** Puts the light on the painted wall. The wall is like wax: some light goes in, and comes out near that place. */

const WALL_SHADER = `${HEAD}${SOFT_READ}
uniform sampler2D u_light;
uniform sampler2D u_paint;
uniform sampler2D u_strokes;
uniform vec3 u_sun_color;
uniform vec3 u_sky_color;
/** The colour of the light that goes far in the wall. */
uniform vec3 u_halo;
in vec2 v_point;
out vec4 color;

void main() {
  vec2 spot = v_point / u_size;
  // Red light goes farther in the wall than blue light, so the end of a bright place is orange.
  vec3 near = textureLod(u_light, spot, 0.7).rgb;
  float red = read_soft(u_light, spot, 6.0).r;
  float green = read_soft(u_light, spot, 4.4).g;
  float blue = read_soft(u_light, spot, 3.0).b;
  vec3 sun = max(mix(near, vec3(red, green, blue), 0.6), 0.0);
  // The light that comes out in the shade had the longest way, so it has the strongest colour.
  float halo = max(red - dot(near, vec3(0.3, 0.5, 0.2)), 0.0);
  sun += halo * u_halo;
  sun = sun / (1.0 + max(sun - 1.6, 0.0) * 0.3);

  float open = read_soft(u_light, spot, 5.0).a;
  float relief = 1.0 + (texture(u_strokes, spot).z - 0.5) * 0.06;
  // The window is at the top left, so that side of the room gets more of the sky.
  float room = mix(1.06, 0.92, smoothstep(0.0, 1.0, dot(spot, vec2(0.5))));
  vec3 energy = u_sky_color * mix(0.76, 1.0, open) * room + u_sun_color * sun;
  color = vec4(texture(u_paint, spot).rgb * energy * relief, 1.0);
}
`;

const SHOW_SHADER = `${HEAD}${NOISE}${FINISH}
uniform sampler2D u_wall;
in vec2 v_point;
out vec4 color;

void main() {
  color = vec4(finish(texture(u_wall, v_point / u_size).rgb, gl_FragCoord.xy), 1.0);
}
`;

export class WallPass implements Pass {
  readonly programs: Program[];
  readonly #gl: WebGL2RenderingContext;
  readonly #wall: Program;
  readonly #show: Program;
  #picture: Target | undefined;

  constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#wall = new Program(gl, COVER_VERTEX, WALL_SHADER);
    this.#show = new Program(gl, COVER_VERTEX, SHOW_SHADER);
    this.programs = [this.#wall, this.#show];
  }

  /** The wall as a person sees it without glass. */
  get picture(): Target | undefined {
    return this.#picture;
  }

  resize([width, height]: Size): void {
    this.dispose();
    this.#picture = new Target(this.#gl, { width, height, formats: [this.#gl.RGBA16F], has_copies: true });
  }

  draw(inputs: Inputs): void {
    const gl = this.#gl;
    if (!this.#picture) return;
    this.#picture.open();
    gl.disable(gl.BLEND);
    this.#wall.use({ ...inputs, u_flip: 1 });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    this.#picture.close();
  }

  /** Copies the wall to the screen. */
  show(inputs: Inputs): void {
    const gl = this.#gl;
    gl.disable(gl.BLEND);
    this.#show.use({ ...inputs, u_flip: -1 });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  dispose(): void {
    this.#picture?.dispose();
    this.#picture = undefined;
  }
}
