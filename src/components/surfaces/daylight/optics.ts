/** The numbers of the light, the water, the wall and the film. A Daylight can change each one. */
export const DEFAULT_OPTICS = {
  /** The slope of the sunlight: px to the right, for each px to the wall. */
  sun_right: 0.62,
  /** The slope of the sunlight: px down, for each px to the wall. */
  sun_down: 0.74,
  /** How much of the sun the window frame stops, from 0 to 1. */
  shade: 0.9,
  /** The light that stays in the shade, from 0 to 1. */
  shade_light: 0.14,
  /** The turn of the window, in degrees. */
  window_angle: -26.356,
  window_size: 1,
  /** How soft the border of the window is. */
  window_blur: 1,
  /** How many leaves are in front of the window. 0 is none. */
  leaf_cover: 1,
  leaf_size: 1,

  /** How much the water bends the light. 1 is air, and 1.333 is real water. */
  water_index: 1.333,
  /** How much the water separates the colours of the light. 0.7 is real water. */
  dispersion: 9,
  /** The space between the water and the wall, in px. */
  reach_px: 300,
  /** The strongest that a line of light can be. 1 is the sun without water. */
  focus_limit: 14,

  /** The height of the waves. 0 is still water. */
  flow: 1,
  /** The speed of the waves. */
  pace: 1,
  /** The number of long waves, from 1 to 12. */
  wave_count: 12,
  /** The length of the shortest long wave, in px. */
  wave_px: 165,
  /** How much longer the longest wave is. 1 is two times, and 2 is four times. */
  wave_range: 1.8,
  /** Where the waves go, in degrees. 0 is to the right, and 90 is down. */
  wind_angle: 54.431,
  /** How different the directions of the waves are, in degrees. */
  wind_spread: 97.403,
  /** Gravity makes long waves faster. */
  gravity: 34,
  /** The skin of the water makes short waves faster. */
  skin: 2600,
  /** The size of one cell of the water, in px. Small cells make fine lines, but more work. */
  cell_px: 6,

  /** The speed of the rings around the pointer, in px for each second. */
  ripple_speed: 210,
  /** How soon the rings go away. */
  ripple_drag: 0.8,
  finger_px: 26,
  press_force: 20,
  trail_force: 0.16,

  /** How much the light follows the strokes of the brush, from 0 to 1. */
  brush: 0.66,
  /** How near the middle of its stroke each pixel takes its light. 1 is the middle. */
  brush_pull: 0.6,
  brush_blur: 3.2,

  /** The blur of the light that does not go into the wall. */
  near_blur: 0.7,
  /** How much of the light goes into the wall, from 0 to 1. The wall is like wax. */
  wax: 0.6,
  /** How far each colour goes in the wall. 1 more is two times as far. */
  red_depth: 6,
  green_depth: 4.4,
  blue_depth: 3,
  /** Above this limit, more sun makes the wall only a little brighter. */
  light_limit: 1.6,
  light_squeeze: 0.3,
  /** How much darker the far side of the room is. */
  room_shade: 0.14,
  /** The height of the paint. */
  relief: 0.06,

  /** The place of a low sun, as a share of the view. 0 is the top, and 1 is the bottom. */
  glow_height: 0.92,
  /** How far the light of a low sun goes, as a share of the view. */
  glow_spread: 0.115,
  /** How much of the low sun comes through the water, from 0 to 1. */
  glow_water: 0.2,

  exposure: 1,
  /** The strength of all colours. 0 is grey. */
  saturation: 1,
  /** Where bright light starts to go to white slowly, from 0 to 1. */
  knee: 0.74,
  /** The cloth of the canvas. */
  grain: 0.0085,

  /** The most pictures for each second while the water is calm. */
  frame_rate: 30,
  /** The most pixels for each px of the page, in one direction. */
  pixel_ratio: 2,
};

export type DaylightOptics = typeof DEFAULT_OPTICS;

/** The numbers of the brush, and of the pattern of the paint. */
export const DEFAULT_STROKES = {
  /** 1 is the natural size. */
  length: 1,
  width: 1,
  /** How many strokes cover one place. */
  cover: 1,
  opacity: 1,
  /** The direction of the strokes, in degrees. */
  angle: -41.253,
  /** How much the direction changes over the wall, in degrees. */
  swirl: 85.944,
  /** How different two strokes at one place are, in degrees. */
  scatter: 40.107,
  /** The share of the strokes that cross the others, from 0 to 1. */
  crossing: 0.2,
  /** How different the colours of two strokes are. */
  jitter: 1,
  /** How dry the brush is. A dry brush shows its hairs. */
  hairs: 1,
  /** The size of the areas of one colour, in px. */
  pattern_px: 980,
  /** How much the areas flow into each other, as marbled paper. */
  warp: 0.7,
  /** How sharp the border of an area is. */
  edge: 7,
};

export type DaylightStrokes = typeof DEFAULT_STROKES;
