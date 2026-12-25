import { COVER_VERTEX, HEAD, NOISE, SOFT_READ } from "../gl/chunks";
import type { Pass } from "../gl/pass";
import { Program, type Inputs } from "../gl/program";

/** Shows the painted wall in its light. The wall is like wax: some light goes in, and comes out near that place. */

const WALL_SHADER = `${HEAD}${NOISE}${SOFT_READ}
uniform sampler2D u_light;
uniform sampler2D u_paint;
uniform sampler2D u_strokes;
uniform vec3 u_sun_color;
uniform vec3 u_sky_color;
/** The colour of the light that goes far in the wall. */
uniform vec3 u_halo;
/** The colour of a low sun. */
uniform vec3 u_glow_color;
in vec2 v_point;
out vec4 color;

vec3 find_sun(vec2 spot) {
  // Red light goes farther in the wall than blue light, so the end of a bright place is orange.
  vec3 near = textureLod(u_light, spot, 0.7).rgb;
  float red = read_soft(u_light, spot, 6.0).r;
  float green = read_soft(u_light, spot, 4.4).g;
  float blue = read_soft(u_light, spot, 3.0).b;
  vec3 sun = max(mix(near, vec3(red, green, blue), 0.6), 0.0);
  // The light that comes out in the shade had the longest way, so it has the strongest colour.
  float halo = max(red - dot(near, vec3(0.3, 0.5, 0.2)), 0.0);
  sun += halo * u_halo;
  return sun / (1.0 + max(sun - 1.6, 0.0) * 0.3);
}

/** The light of a low sun, as from a long lamp near the wall: h² / (h² + d²). All heights are shares of the view. */
float find_glow(float height) {
  const float LAMP_HEIGHT = 0.92;
  const float LAMP_DISTANCE = 0.115;
  float away = (height - LAMP_HEIGHT) / LAMP_DISTANCE;
  return 1.0 / (1.0 + away * away);
}

/** Bright light goes to white slowly, as on film, and the cloth of the canvas shows a little. */
vec3 finish(vec3 light, vec2 pixel) {
  const float KNEE = 0.74;
  vec3 extra = max(light - KNEE, 0.0);
  vec3 soft = min(light, KNEE) + (1.0 - KNEE) * (1.0 - exp(-extra / (1.0 - KNEE)));
  soft = max(soft, 0.0);
  vec3 screen = mix(1.055 * pow(soft, vec3(1.0 / 2.4)) - 0.055, soft * 12.92, step(soft, vec3(0.0031308)));
  vec2 thread = sin(pixel * vec2(1.93, 1.87));
  float cloth = thread.x * thread.y * 0.5 + (pick_random(ivec3(pixel, 7)).x - 0.5) * 1.6;
  return screen + cloth * 0.0085;
}

void main() {
  vec2 spot = v_point / u_size;
  vec4 stroke = texture(u_strokes, spot);
  float relief = 1.0 + (stroke.z - 0.5) * 0.06;
  // The window is at the top left, so that side of the room gets more of the sky.
  float room = mix(1.06, 0.92, smoothstep(0.0, 1.0, dot(spot, vec2(0.5))));
  // A stroke has the light of a place near its middle.
  float height = (v_point.y - stroke.y * 0.6) / u_size.y;
  vec3 sun = find_sun(spot);
  // A part of the low sun also comes through the water.
  vec3 glow = u_glow_color * find_glow(height) * mix(vec3(1.0), sun, 0.2);
  vec3 energy = u_sky_color * room + glow + u_sun_color * sun;
  color = vec4(finish(texture(u_paint, spot).rgb * energy * relief, gl_FragCoord.xy), 1.0);
}
`;

export class WallPass implements Pass {
  readonly programs: Program[];
  readonly #gl: WebGL2RenderingContext;
  readonly #program: Program;

  constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#program = new Program(gl, COVER_VERTEX, WALL_SHADER);
    this.programs = [this.#program];
  }

  /** Paints on the screen. */
  draw(inputs: Inputs): void {
    const gl = this.#gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.disable(gl.BLEND);
    this.#program.use({ ...inputs, u_flip: -1 });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}
