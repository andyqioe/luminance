/** The colours of the wall and of the light. */

/** A light can be stronger than 1. */
export type Rgb = [red: number, green: number, blue: number];

export enum DaylightMood {
  /** Dusty blue at the top, then mauve and peach, and gold near the bottom. */
  SUNSET = "sunset",
  /** Grey lilac, with rose, peach and mint, as the inside of a shell. */
  PEARL = "pearl",
  /** Rose on a light sky. */
  BLOSSOM = "blossom",
  /** Mint and cream, with butter and orange. */
  CITRUS = "citrus",
}

export enum DayTime {
  DAY = "day",
  DUSK = "dusk",
}

const DAY_TIMES = Object.values(DayTime);

/** Reads the time of the day from the stylesheet, which knows the theme. It is day until the stylesheet is there. */
export function read_time(element: Element): DayTime {
  const text = getComputedStyle(element).getPropertyValue("--daylight_time").trim();
  return DAY_TIMES.find((known) => known === text) ?? DayTime.DAY;
}

export interface Pigment {
  /** A colour as `#dddfe2`. */
  color: string;
  /** How much of the wall this colour takes. The largest number leads. */
  share: number;
}

/** The colours of the light, as parts of red, green and blue. */
export interface DaylightLamp {
  /** The sunlight that comes through the water. */
  sun: Rgb;
  /** The light that is everywhere. */
  sky: Rgb;
  /** The light that goes far in the wall. */
  halo: Rgb;
  /** The light of a low sun, near the bottom of the view. */
  glow: Rgb;
}

/** The six pigments of each wall. */
const PALETTES: Record<DaylightMood, Pigment[]> = {
  [DaylightMood.SUNSET]: [
    { color: "#dddfe2", share: 0.4 },
    { color: "#cddbe8", share: 0.14 },
    { color: "#d5dcd6", share: 0.1 },
    { color: "#dfd9e2", share: 0.02 },
    { color: "#ebe3d8", share: 0 },
    { color: "#c4d2e2", share: 0.02 },
  ],
  [DaylightMood.PEARL]: [
    { color: "#dad7df", share: 0.55 },
    { color: "#f3c8d2", share: 0.06 },
    { color: "#f7cfb2", share: 0.02 },
    { color: "#c6e5da", share: 0.04 },
    { color: "#c6dcf3", share: 0.08 },
    { color: "#f7e4b2", share: -0.04 },
  ],
  [DaylightMood.BLOSSOM]: [
    { color: "#c6e6f4", share: 0.3 },
    { color: "#f7b9ca", share: 0.12 },
    { color: "#f6c4b4", share: 0.02 },
    { color: "#d4cbf0", share: 0.06 },
    { color: "#d2efe0", share: 0 },
    { color: "#f8e6bf", share: -0.1 },
  ],
  [DaylightMood.CITRUS]: [
    { color: "#c4dacd", share: 0.26 },
    { color: "#ede6d6", share: 0.14 },
    { color: "#c5d8e2", share: 0.06 },
    { color: "#f3cda6", share: -0.02 },
    { color: "#efd48b", share: -0.08 },
    { color: "#d9cde4", share: 0.02 },
  ],
};

const NO_LIGHT: Rgb = [0, 0, 0];

/** The walls without a low sun have the same light in the day. */
const DAY_LAMP: DaylightLamp = {
  sun: [0.48, 0.38, 0.215],
  sky: [0.63, 0.66, 0.765],
  halo: [0.62, 0.13, 0.03],
  glow: NO_LIGHT,
};

const DUSK_LAMP: DaylightLamp = {
  sun: [0.15, 0.092, 0.082],
  sky: [0.054, 0.058, 0.118],
  halo: [0.05, 0.018, 0.028],
  glow: NO_LIGHT,
};

/** The light on each wall. At dusk, each one gets the light that keeps its colours clear. */
const LAMPS: Record<DayTime, Record<DaylightMood, DaylightLamp>> = {
  [DayTime.DAY]: {
    [DaylightMood.SUNSET]: { sun: [0.17, 0.122, 0.08], sky: [0.092, 0.212, 0.348], halo: [0.3, 0.1, 0.03], glow: [1.42, 0.71, 0.185] },
    [DaylightMood.PEARL]: DAY_LAMP,
    [DaylightMood.BLOSSOM]: DAY_LAMP,
    [DaylightMood.CITRUS]: DAY_LAMP,
  },
  [DayTime.DUSK]: {
    [DaylightMood.SUNSET]: { sun: [0.066, 0.057, 0.052], sky: [0.017, 0.042, 0.085], halo: [0.2, 0.07, 0.03], glow: [0.31, 0.106, 0.01] },
    [DaylightMood.PEARL]: DUSK_LAMP,
    [DaylightMood.BLOSSOM]: { ...DUSK_LAMP, sun: [0.145, 0.078, 0.09], sky: [0.046, 0.054, 0.12] },
    [DaylightMood.CITRUS]: { ...DUSK_LAMP, sun: [0.15, 0.086, 0.07], sky: [0.036, 0.053, 0.116] },
  },
};

export const find_pigments = (mood: DaylightMood): Pigment[] => PALETTES[mood].map((pigment) => ({ ...pigment }));

export const find_lamp = (mood: DaylightMood, day_time: DayTime): DaylightLamp => ({ ...LAMPS[day_time][mood] });
