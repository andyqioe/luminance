import { read_color, read_numbers, type Color } from "../../../tokens/read_tokens";

/** Everything that decides how the wall looks. All of it comes from the tokens, so a stylesheet can change it while the app runs. */

const OPTIC_NAMES = [
  "exposure",
  "saturation",
  "knee",
  "grain",
  "glow_height",
  "glow_spread",
  "glow_water",
  "sun_right",
  "sun_down",
  "shade",
  "shade_light",
  "window_angle",
  "window_size",
  "window_blur",
  "leaf_cover",
  "leaf_size",
  "brush",
  "brush_pull",
  "brush_blur",
  "relief",
  "wax",
  "red_depth",
  "green_depth",
  "blue_depth",
  "near_blur",
  "light_limit",
  "light_squeeze",
  "room_shade",
  "frame_rate",
  "pixel_ratio",
  "flow",
  "pace",
  "wave_count",
  "wave_px",
  "wave_range",
  "wind_angle",
  "wind_spread",
  "gravity",
  "skin",
  "cell_px",
  "water_index",
  "dispersion",
  "reach_px",
  "focus_limit",
  "press_force",
  "trail_force",
  "finger_px",
  "ripple_speed",
  "ripple_drag",
] as const;

const STROKE_NAMES = [
  "stroke_length",
  "stroke_width",
  "stroke_cover",
  "stroke_opacity",
  "stroke_angle",
  "stroke_swirl",
  "stroke_scatter",
  "stroke_crossing",
  "stroke_hairs",
  "stroke_jitter",
  "pattern_px",
  "pattern_warp",
  "pattern_edge",
] as const;

const PLACES = ["1", "2", "3", "4", "5", "6"] as const;
export const PAINT_COUNT = PLACES.length;

/** The light that is everywhere, a low sun, the sunlight through the water, and the light that goes far into the wall. */
export const LAMP_NAMES = ["sky", "glow", "sun", "halo"] as const;

export type Optics = Record<(typeof OPTIC_NAMES)[number], number>;
export type Strokes = Record<(typeof STROKE_NAMES)[number], number>;
export type LampName = (typeof LAMP_NAMES)[number];

export interface Lamp {
  color: Color;
  strength: number;
}

export interface Scene {
  /** The numbers of the light, the water and the wall. */
  optics: Optics;
  /** The numbers of the brush, and of the pattern of the paint. */
  strokes: Strokes;
  paints: Color[];
  /** How much of the wall each paint takes. */
  amounts: number[];
  lamps: Record<LampName, Lamp>;
}

/** The theme decides the time of the day, and the strength of each light has one token for each time. */
function read_lamps(style: CSSStyleDeclaration): Record<LampName, Lamp> {
  const day_time = style.getPropertyValue("--daylight_time").trim();
  const lamps = LAMP_NAMES.map((name) => {
    const strength = parseFloat(style.getPropertyValue(`--daylight_${name}_${day_time}`));
    return [name, { color: read_color(style, `--daylight_${name}`), strength }];
  });
  return Object.fromEntries(lamps) as Record<LampName, Lamp>;
}

/** Reads the tokens as this element has them. Returns nothing when the stylesheet is not there yet. */
export function read_scene(element: Element): Scene | undefined {
  const style = getComputedStyle(element);
  const optics = read_numbers(style, "daylight", OPTIC_NAMES);
  if (Number.isNaN(optics.exposure)) return undefined;
  return {
    optics,
    strokes: read_numbers(style, "daylight", STROKE_NAMES),
    paints: PLACES.map((place) => read_color(style, `--daylight_paint_${place}`)),
    amounts: Object.values(read_numbers(style, "daylight_amount", PLACES)),
    lamps: read_lamps(style),
  };
}
