/** The numbers of the water. Each one is a token: `neck` is `--fluid_neck`. */

export const FLUID_NAMES = [
  "neck",
  "mix",
  "bevel",
  "bend",
  "dispersion",
  "stiffness",
  "damping",
  "wobble",
  "thickness",
  "stretch",
  "kick",
  "pull",
  "ripple_height",
  "ripple_speed",
  "ripple_width",
  "shadow_blur",
  "shadow_drop",
] as const;

export type FluidNumbers = Record<(typeof FLUID_NAMES)[number], number>;
