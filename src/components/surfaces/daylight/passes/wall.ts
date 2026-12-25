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
uniform vec3 u_halo_color;
/** The colour of a low sun. */
uniform vec3 u_glow_color;
uniform float u_near_blur;
uniform float u_wax;
uniform float u_red_depth;
uniform float u_green_depth;
uniform float u_blue_depth;
uniform float u_light_limit;
uniform float u_light_squeeze;
uniform float u_room_shade;
uniform float u_relief;
uniform float u_glow_height;
uniform float u_glow_spread;
uniform float u_glow_water;
uniform float u_brush_pull;
uniform float u_exposure;
uniform float u_saturation;
uniform float u_knee;
uniform float u_grain;
in vec2 v_point;
out vec4 color;

vec3 find_sun(vec2 spot) {
  // Red light goes farther in the wall than blue light, so the end of a bright place is orange.
  vec3 near = textureLod(u_light, spot, u_near_blur).rgb;
  float red = read_soft(u_light, spot, u_red_depth).r;
  float green = read_soft(u_light, spot, u_green_depth).g;
  float blue = read_soft(u_light, spot, u_blue_depth).b;
  vec3 sun = max(mix(near, vec3(red, green, blue), u_wax), 0.0);
  // The light that comes out in the shade had the longest way, so it has the strongest colour.
  float halo = max(red - dot(near, vec3(0.3, 0.5, 0.2)), 0.0);
  sun += halo * u_halo_color;
  return sun / (1.0 + max(sun - u_light_limit, 0.0) * u_light_squeeze);
}

/** The light of a low sun, as from a long lamp near the wall: h² / (h² + d²). All heights are shares of the view. */
float find_glow(float height) {
  float away = (height - u_glow_height) / u_glow_spread;
  return 1.0 / (1.0 + away * away);
}

/** Bright light goes to white slowly, as on film, and the cloth of the canvas shows a little. */
vec3 finish(vec3 light, vec2 pixel) {
  vec3 extra = max(light - u_knee, 0.0);
  vec3 soft = min(light, u_knee) + (1.0 - u_knee) * (1.0 - exp(-extra / (1.0 - u_knee)));
  soft = max(soft, 0.0);
  vec3 screen = mix(1.055 * pow(soft, vec3(1.0 / 2.4)) - 0.055, soft * 12.92, step(soft, vec3(0.0031308)));
  vec2 thread = sin(pixel * vec2(1.93, 1.87));
  float cloth = thread.x * thread.y * 0.5 + (pick_random(ivec3(pixel, 7)).x - 0.5) * 1.6;
  return screen + cloth * u_grain;
}

void main() {
  vec2 spot = v_point / u_size;
  vec4 stroke = texture(u_strokes, spot);
  float relief = 1.0 + (stroke.z - 0.5) * u_relief;
  // The window is at the top left, so that side of the room gets more of the sky.
  float room = 1.06 - u_room_shade * smoothstep(0.0, 1.0, dot(spot, vec2(0.5)));
  // A stroke has the light of a place near its middle.
  float height = (v_point.y - stroke.y * u_brush_pull) / u_size.y;
  vec3 sun = find_sun(spot);
  // A part of the low sun also comes through the water.
  vec3 glow = u_glow_color * find_glow(height) * mix(vec3(1.0), sun, u_glow_water);
  vec3 energy = u_sky_color * room + glow + u_sun_color * sun;
  vec3 light = texture(u_paint, spot).rgb * energy * relief * u_exposure;
  light = max(mix(vec3(dot(light, vec3(0.2126, 0.7152, 0.0722))), light, u_saturation), 0.0);
  color = vec4(finish(light, gl_FragCoord.xy), 1.0);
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
