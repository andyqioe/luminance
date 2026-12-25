/** The numbers of the water. A stylesheet can change each one: `--fluid_neck`, `--fluid_bevel`, and so on. */
export const FLUID_NUMBERS = {
  /** Two drops join when the space between them is less than half of this, in px. */
  neck: 30,
  /** The colours of two joined drops mix over this distance, in px. */
  mix: 34,
  /** The width of the round edge, in px. */
  bevel: 17,
  /** How far the edge bends the page behind it, in px. */
  bend: 34,
  /** How much the edge separates the colours of the light. */
  dispersion: 0.22,
  /** How fast a drop goes to its place, and how soon it stops there. */
  stiffness: 190,
  damping: 15,
  /** The speed of the wobble. */
  wobble: 21,
  /** How soon the wobble stops. Water is about 0.1, and honey is about 1. */
  thickness: 0.13,
  /** The most that a drop can change its form, as a share of its size. */
  stretch: 0.2,
  /** How hard a drop shakes after a press, and when it joins another drop. */
  kick: 1,
  /** How far a person can pull a drop, in px. */
  pull: 52,
  ripple_height: 0.5,
  ripple_speed: 210,
  ripple_width: 26,
  shadow_blur: 22,
  shadow_drop: 9,
};

export type FluidNumbers = typeof FLUID_NUMBERS;
