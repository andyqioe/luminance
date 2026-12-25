/** The shader code that more than one pass uses. */

/** Every shader starts with this. A place is in px of the stage, from its top left corner. */
export const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;

uniform vec2 u_size;

const float PI = 3.14159265;
`;

/** Puts a place of the stage on the target. A texture keeps its first row at the top, and the screen keeps it at the bottom. */
export const PLACE = `
uniform float u_flip;

vec4 place(vec2 point) {
  return vec4((point / u_size * 2.0 - 1.0) * vec2(1.0, u_flip), 0.0, 1.0);
}
`;

/** One triangle that covers the full target. */
export const COVER_VERTEX = `${HEAD}${PLACE}
out vec2 v_point;

void main() {
  vec2 corner = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  v_point = corner * u_size;
  gl_Position = place(v_point);
}
`;

export const NOISE = `
uvec3 scatter_bits(uvec3 bits) {
  bits = bits * 1664525u + 1013904223u;
  bits.x += bits.y * bits.z;
  bits.y += bits.z * bits.x;
  bits.z += bits.x * bits.y;
  bits ^= bits >> 16u;
  bits.x += bits.y * bits.z;
  bits.y += bits.z * bits.x;
  bits.z += bits.x * bits.y;
  return bits;
}

/** Three numbers from 0 to 1 that look random. */
vec3 pick_random(ivec3 key) {
  return vec3(scatter_bits(uvec3(key + 1048576)) >> 8u) / 16777216.0;
}

float find_noise(vec2 point, int seed) {
  ivec2 cell = ivec2(floor(point));
  vec2 inside = fract(point);
  vec2 ease = inside * inside * inside * (inside * (inside * 6.0 - 15.0) + 10.0);
  float corners[4];
  for (int index = 0; index < 4; index += 1) {
    ivec2 corner = ivec2(index & 1, index >> 1);
    float turn = pick_random(ivec3(cell + corner, seed)).x * 2.0 * PI;
    corners[index] = dot(vec2(cos(turn), sin(turn)), inside - vec2(corner));
  }
  return mix(mix(corners[0], corners[1], ease.x), mix(corners[2], corners[3], ease.x), ease.y) * 1.5;
}

/** Noise with detail, from about -1 to 1. */
float find_cloud(vec2 point, int seed) {
  float cloud = 0.0;
  float share = 0.6;
  for (int octave = 0; octave < 4; octave += 1) {
    cloud += find_noise(point, seed + octave * 17) * share;
    point = mat2(1.6, 1.2, -1.2, 1.6) * point;
    share *= 0.48;
  }
  return cloud;
}
`;

/** How water bends a ray. A slope is in px to the side for each px down to the wall. */
export const OPTICS = `
uniform float u_water_index;
uniform float u_dispersion;

/** Cauchy's equation: the index of refraction for one wavelength, in micrometres. */
float find_index(float wave_um) {
  return u_water_index + u_dispersion * 0.0042 * (1.0 / (wave_um * wave_um) - 2.897);
}

/** Snell's law: the slope of a ray below a sheet of water with waves on its front and a flat back. */
vec2 bend_ray(vec2 slope, vec2 rise, float index) {
  vec3 ray = normalize(vec3(slope, -1.0));
  vec3 normal = normalize(vec3(-rise, 1.0));
  vec2 side = refract(ray, normal, 1.0 / index).xy * index;
  // At a very low angle, no light comes out of the back. Such a ray goes far away.
  return side / sqrt(max(1.0 - dot(side, side), 1e-4));
}
`;

/** Reads a smaller copy of a texture without visible squares (a cubic B-spline). */
export const SOFT_READ = `
vec4 read_soft(sampler2D map, vec2 spot, float level) {
  vec2 cells = vec2(textureSize(map, int(level)));
  vec2 point = spot * cells - 0.5;
  vec2 cell = floor(point);
  vec2 f = point - cell;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
  vec2 w1 = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
  vec2 w3 = f * f * f / 6.0;
  vec2 w2 = 1.0 - w0 - w1 - w3;
  vec2 low = (cell - 0.5 + w1 / (w0 + w1)) / cells;
  vec2 high = (cell + 1.5 + w3 / (w2 + w3)) / cells;
  vec2 low_share = w0 + w1;
  return mix(
    mix(textureLod(map, high, level), textureLod(map, vec2(low.x, high.y), level), low_share.x),
    mix(textureLod(map, vec2(high.x, low.y), level), textureLod(map, low, level), low_share.x),
    low_share.y);
}
`;
