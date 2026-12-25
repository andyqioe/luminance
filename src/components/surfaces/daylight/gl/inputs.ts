import type { DaylightLamp, Pigment, Rgb } from "../mood";
import type { Inputs } from "./program";

/** Gives the numbers and the colours of a picture to the shaders. */

/** `shade` becomes `u_shade`. */
export const name_numbers = (numbers: Record<string, number>): Inputs =>
  Object.fromEntries(Object.entries(numbers).map(([name, number]) => [`u_${name}`, number]));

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

export const name_pigments = (pigments: Pigment[]): Inputs => ({
  u_pigments: pigments.flatMap(({ color }) => enter_oklab(read_hex(color))),
  u_shares: pigments.map(({ share }) => share),
});

export const name_lamp = ({ sun, sky, halo, glow }: DaylightLamp): Inputs => ({
  u_sun_color: sun,
  u_sky_color: sky,
  u_halo_color: halo,
  u_glow_color: glow,
});
