import type { Rgb } from "./optics";
import type { Inputs } from "./gl/program";

/** The colours of the wall and of the light. */

export enum DaylightMood {
  /** Grey lilac, with rose, peach and mint, as the inside of a shell. */
  PEARL = "pearl",
  /** Rose on a light sky. */
  BLOSSOM = "blossom",
  /** Mint and cream, with butter and orange. */
  CITRUS = "citrus",
  /** Dusty blue at the top, then mauve and peach, and gold near the bottom. */
  SUNSET = "sunset",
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

interface Palette {
  /** Six pigments, and how much of the wall each one takes. */
  pigments: [color: string, share: number][];
}

interface Lamp {
  sun: Rgb;
  sky: Rgb;
  /** The light that goes far in the wall. */
  halo: Rgb;
  /** The light of a low sun, near the bottom of the view. */
  glow?: Rgb;
}

const PALETTES: Record<DaylightMood, Palette> = {
  [DaylightMood.PEARL]: {
    pigments: [
      ["#dad7df", 0.55],
      ["#f3c8d2", 0.06],
      ["#f7cfb2", 0.02],
      ["#c6e5da", 0.04],
      ["#c6dcf3", 0.08],
      ["#f7e4b2", -0.04],
    ],
  },
  [DaylightMood.BLOSSOM]: {
    pigments: [
      ["#c6e6f4", 0.3],
      ["#f7b9ca", 0.12],
      ["#f6c4b4", 0.02],
      ["#d4cbf0", 0.06],
      ["#d2efe0", 0],
      ["#f8e6bf", -0.1],
    ],
  },
  [DaylightMood.CITRUS]: {
    pigments: [
      ["#c4dacd", 0.26],
      ["#ede6d6", 0.14],
      ["#c5d8e2", 0.06],
      ["#f3cda6", -0.02],
      ["#efd48b", -0.08],
      ["#d9cde4", 0.02],
    ],
  },
  [DaylightMood.SUNSET]: {
    pigments: [
      ["#dddfe2", 0.4],
      ["#cddbe8", 0.14],
      ["#d5dcd6", 0.1],
      ["#dfd9e2", 0.02],
      ["#ebe3d8", 0],
      ["#c4d2e2", 0.02],
    ],
  },
};

const NO_LIGHT: Rgb = [0, 0, 0];

/** The walls without a low sun have the same light in the day. */
const DAY_LAMP: Lamp = {
  sun: [0.48, 0.38, 0.215],
  sky: [0.63, 0.66, 0.765],
  halo: [0.62, 0.13, 0.03],
};

const DUSK_LAMP: Lamp = {
  sun: [0.15, 0.092, 0.082],
  sky: [0.054, 0.058, 0.118],
  halo: [0.05, 0.018, 0.028],
};

/** The light on each wall. At dusk, each one gets the light that keeps its colours clear. */
const LAMPS: Record<DayTime, Record<DaylightMood, Lamp>> = {
  [DayTime.DAY]: {
    [DaylightMood.PEARL]: DAY_LAMP,
    [DaylightMood.BLOSSOM]: DAY_LAMP,
    [DaylightMood.CITRUS]: DAY_LAMP,
    [DaylightMood.SUNSET]: { sun: [0.17, 0.122, 0.08], sky: [0.092, 0.212, 0.348], halo: [0.3, 0.1, 0.03], glow: [1.42, 0.71, 0.185] },
  },
  [DayTime.DUSK]: {
    [DaylightMood.PEARL]: DUSK_LAMP,
    [DaylightMood.BLOSSOM]: { ...DUSK_LAMP, sun: [0.145, 0.078, 0.09], sky: [0.046, 0.054, 0.12] },
    [DaylightMood.CITRUS]: { ...DUSK_LAMP, sun: [0.15, 0.086, 0.07], sky: [0.036, 0.053, 0.116] },
    [DaylightMood.SUNSET]: { sun: [0.066, 0.057, 0.052], sky: [0.017, 0.042, 0.085], halo: [0.2, 0.07, 0.03], glow: [0.31, 0.106, 0.01] },
  },
};

function read_hex(color: string): Rgb {
  const number = parseInt(color.slice(1), 16);
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255].map((level) => {
    const share = level / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
}

/** OKLab keeps the lightness of a mixture even, so only the hue moves. */
function enter_oklab([red, green, blue]: Rgb): Rgb {
  const long = Math.cbrt(0.4122214708 * red + 0.5363325363 * green + 0.0514459929 * blue);
  const middle = Math.cbrt(0.2119034982 * red + 0.6806995451 * green + 0.1073969566 * blue);
  const short = Math.cbrt(0.0883024619 * red + 0.2817188376 * green + 0.6299787005 * blue);
  return [
    0.2104542553 * long + 0.793617785 * middle - 0.0040720468 * short,
    1.9779984951 * long - 2.428592205 * middle + 0.4505937099 * short,
    0.0259040371 * long + 0.7827717662 * middle - 0.808675766 * short,
  ];
}

export function list_pigments(mood: DaylightMood): Inputs {
  const { pigments } = PALETTES[mood];
  return { u_pigments: pigments.flatMap(([color]) => enter_oklab(read_hex(color))), u_shares: pigments.map(([, share]) => share) };
}

export function list_lamps(mood: DaylightMood, day_time: DayTime): Inputs {
  const { sun, sky, halo, glow = NO_LIGHT } = LAMPS[day_time][mood];
  return { u_sun_color: sun, u_sky_color: sky, u_halo: halo, u_glow_color: glow };
}
