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

/** Snell and Fresnel. A slope is in px to the side for each px down to the wall. */
export const OPTICS = `
uniform float u_index;
uniform float u_dispersion;

/** Cauchy's equation: the index of refraction of glass for one wavelength, in micrometres. */
float find_index(float wave_um) {
  return u_index + u_dispersion * 0.0042 * (1.0 / (wave_um * wave_um) - 2.897);
}

/** Fresnel: the share of the light that a surface of glass sends back. */
float reflect_share(float cos_air, float index) {
  float cos_glass = sqrt(1.0 - (1.0 - cos_air * cos_air) / (index * index));
  float across = (cos_air - index * cos_glass) / (cos_air + index * cos_glass);
  float along = (index * cos_air - cos_glass) / (index * cos_air + cos_glass);
  return 0.5 * (across * across + along * along);
}

struct Passage {
  /** How far the ray goes to the side in the glass, in px. */
  vec2 shift;
  /** The slope of the ray below the glass. */
  vec2 slope;
  /** The share of the light that goes through, from 0 to 1. */
  float share;
  /** The length of the way in the glass, in px. */
  float path;
};

/** Sends a ray through a piece of glass with a curved front and a flat back. */
Passage pass_glass(vec2 slope, vec2 rise, float depth, float index) {
  Passage passage = Passage(vec2(0.0), slope, 0.0, depth);
  vec3 ray = normalize(vec3(slope, -1.0));
  vec3 normal = normalize(vec3(-rise, 1.0));
  float cos_front = -dot(ray, normal);
  if (cos_front <= 0.0) return passage;

  vec3 inside = refract(ray, normal, 1.0 / index);
  vec2 side = inside.xy * index;
  passage.shift = inside.xy / -inside.z * depth;
  passage.path = depth / -inside.z;
  // The back sends all the light back into the glass when the ray meets it at a low angle.
  if (dot(side, side) >= 1.0) return passage;

  float cos_back = sqrt(1.0 - dot(side, side));
  passage.slope = side / cos_back;
  passage.share = (1.0 - reflect_share(cos_front, index)) * (1.0 - reflect_share(cos_back, index));
  return passage;
}
`;

/** The form of one piece of glass: a box with round corners and a round edge. */
export const BODY = `
/** The centre and half of the size. */
uniform vec4 u_box;
/** The corner, the width of the round edge, the height and the space to the wall. */
uniform vec4 u_form;
uniform vec4 u_clip;

/** The height of the glass, and its rise for each px from the edge to the middle. */
vec2 find_height(float inset) {
  const float ROUND = 2.2;
  float share = clamp(inset / u_form.y, 0.0, 1.0);
  float arc = 1.0 - pow(1.0 - share, ROUND);
  float height = pow(arc, 1.0 / ROUND);
  float rise = pow(1.0 - share, ROUND - 1.0) * pow(max(arc, 1e-3), 1.0 / ROUND - 1.0);
  return u_form.z * vec2(height, min(rise / u_form.y, 2.4 / u_form.z));
}

float find_clip(vec2 point) {
  vec2 inside = step(u_clip.xy, point) * step(point, u_clip.zw);
  return inside.x * inside.y;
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
