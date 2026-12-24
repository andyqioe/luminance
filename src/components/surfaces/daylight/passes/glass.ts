import { BODY, HEAD, NOISE, OPTICS, PLACE, SOFT_READ } from "../gl/chunks";
import { FINISH } from "../gl/finish";
import type { Pass } from "../gl/pass";
import { Program, type Inputs } from "../gl/program";

/** Shows each piece of glass: the wall that it bends, the sky on its front, and the colours of its thin pearl layer. */

export const VIEW_BANDS = 6;

const VERTEX = `${HEAD}${PLACE}
uniform vec4 u_box;
out vec2 v_point;

void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0;
  v_point = u_box.xy + corner * (u_box.zw + 2.0);
  gl_Position = place(v_point);
}
`;

const FRAGMENT = `${HEAD}${NOISE}${OPTICS}${BODY}${SOFT_READ}${FINISH}
uniform sampler2D u_wall;
uniform sampler2D u_sheet;
uniform vec3 u_sun_color;
uniform vec3 u_sky_color;
uniform vec2 u_sun;
uniform vec3 u_stain;
/** How rough the back is, how much white is in the glass, the strength of the pearl layer, and of the lamp in the glass. */
uniform vec4 u_look;
uniform float u_lamp;
uniform float u_opacity;
uniform vec3 u_milk;
uniform float u_pixel;
uniform float u_pearl;
uniform float u_time;
uniform float u_waves_um[${VIEW_BANDS}];
uniform vec3 u_weights[${VIEW_BANDS}];
in vec2 v_point;
out vec4 color;

/** The direction to the nearest edge, and the space to it: less than 0 in the glass. */
vec3 find_edge(vec2 local) {
  vec2 corner = abs(local) - u_box.zw + u_form.x;
  float space = length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - u_form.x;
  vec2 side = min(corner.x, corner.y) > 0.0 ? normalize(corner) : vec2(step(corner.y, corner.x), step(corner.x, corner.y));
  return vec3(side * sign(local + 1e-4), space);
}

/** The room that the glass can reflect: the sun, a long window above, a warm floor and a cool ceiling. */
vec3 find_room(vec3 ray) {
  vec3 to_sun = normalize(vec3(-u_sun, 1.0));
  float near = max(dot(ray, to_sun), 0.0);
  float window = smoothstep(0.5, 0.78, -ray.y) * (1.0 - smoothstep(0.86, 0.99, -ray.y));
  vec3 room = mix(u_sun_color * 0.9 + u_sky_color * 0.35, u_sky_color * 1.15, smoothstep(-0.2, 0.9, ray.z));
  return room + (u_sun_color + u_sky_color) * (0.8 * pow(near, 6.0) + 0.75 * window + 3.4 * smoothstep(0.93, 0.985, near));
}

/**
 * Light that goes back from the front and from the back of a layer that is thinner than its wave (Airy).
 * A pearl has many such layers, so it sends back more light than one layer does.
 */
vec3 find_pearl(float cos_front, float layer_nm) {
  const float LAYERS = 2.6;
  const float LAYER = 2.3;
  float cos_layer = sqrt(1.0 - (1.0 - cos_front * cos_front) / (LAYER * LAYER));
  float front = (1.0 - LAYER) / (1.0 + LAYER);
  float back = (LAYER - u_index) / (LAYER + u_index);
  vec3 turn = 4.0 * PI * LAYER * layer_nm * cos_layer / vec3(612.0, 549.0, 464.0);
  vec3 both = 2.0 * front * back * cos(turn);
  return LAYERS * (front * front + back * back + both) / (1.0 + front * front * back * back + both);
}

void main() {
  vec3 edge = find_edge(v_point - u_box.xy);
  float cover = clamp(0.5 - edge.z / u_pixel, 0.0, 1.0) * find_clip(v_point) * u_opacity;
  if (cover <= 0.0) discard;

  float inset = max(-edge.z, 0.0);
  vec2 height = find_height(inset);
  vec2 rise = -edge.xy * height.y;
  vec3 normal = normalize(vec3(-rise, 1.0));
  vec3 seen = vec3(0.0);
  float path = height.x;
  for (int band = 0; band < ${VIEW_BANDS}; band += 1) {
    Passage passage = pass_glass(vec2(0.0), rise, height.x, find_index(u_waves_um[band]));
    vec2 spot = (v_point + passage.shift + passage.slope * u_form.w) / u_size;
    vec3 wall = u_look.x < 0.5 ? textureLod(u_wall, spot, 0.0).rgb : read_soft(u_wall, spot, u_look.x).rgb;
    seen += wall * u_weights[band] * passage.share;
    path = passage.path;
  }
  seen = max(seen, 0.0) * exp(-u_stain * path);

  // White in the glass spreads the light of the place.
  vec3 here = max(read_soft(u_sheet, v_point / u_size, 4.0).rgb, 0.0);
  vec3 milk = (u_milk * (u_sky_color * 1.12 + u_sun_color * (0.35 + here * 0.75)) + u_look.w * u_lamp) * exp(-u_stain * path);
  seen = mix(seen, milk, u_look.y);

  // The edge that is far from the sun collects light from the inside.
  vec2 way = normalize(u_sun);
  float share = clamp(inset / u_form.y, 0.0, 1.0);
  float far = pow(max(dot(edge.xy, way), 0.0), 2.0) * pow(1.0 - share, 1.6);
  seen += u_sun_color * here * exp(-u_stain * path * 1.5) * vec3(1.0, 0.62, 0.36) * far * 0.9;

  float layer_nm = 128.0 + 46.0 * find_cloud(v_point / 190.0 + vec2(u_time * 0.02, 3.0), 91) + 60.0 * (1.0 - normal.z);
  vec3 mirror = vec3(2.0 * normal.z * normal.xy, 2.0 * normal.z * normal.z - 1.0);
  vec3 back = mix(vec3(reflect_share(normal.z, u_index)), find_pearl(normal.z, layer_nm), min(u_look.z * u_pearl, 1.0));
  seen = mix(seen, find_room(mirror), clamp(back, 0.0, 1.0));

  color = vec4(finish(seen, gl_FragCoord.xy), 1.0) * cover;
}
`;

export class GlassPass implements Pass {
  readonly programs: Program[];
  readonly #gl: WebGL2RenderingContext;
  readonly #program: Program;

  constructor(gl: WebGL2RenderingContext) {
    this.#gl = gl;
    this.#program = new Program(gl, VERTEX, FRAGMENT);
    this.programs = [this.#program];
  }

  draw(inputs: Inputs, bodies: Inputs[]): void {
    const gl = this.#gl;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.#program.use({ ...inputs, u_flip: -1 });
    bodies.forEach((body) => {
      this.#program.set(body);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
  }

  /** It has no textures of its own. */
  dispose(): void {}
}
