/** The last step for each colour on the screen. */
export const FINISH = `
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
`;
