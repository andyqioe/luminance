import type { DaylightLamp, Rgb } from "luminance";

/** A colour of light as three numbers that a person can understand. */
export interface Tint {
  /** The strongest of red, green and blue. It can be more than 1. */
  strength: number;
  /** In degrees. 0 is red, 120 is green, and 240 is blue. */
  hue: number;
  /** How much of the hue it has, from 0 to 1. 0 is grey. */
  purity: number;
}

type Lamp<Light> = Record<keyof DaylightLamp, Light>;

/** Changes each light of a lamp in the same way. */
export const map_lamp = <From, To>({ sun, sky, halo, glow }: Lamp<From>, change: (light: From) => To): Lamp<To> => ({
  sun: change(sun),
  sky: change(sky),
  halo: change(halo),
  glow: change(glow),
});

export function enter_tint([red, green, blue]: Rgb): Tint {
  const strength = Math.max(red, green, blue);
  const spread = strength - Math.min(red, green, blue);
  if (spread === 0) return { strength, hue: 0, purity: 0 };
  const sixths = new Map([
    [blue, 4 + (red - green) / spread],
    [green, 2 + (blue - red) / spread],
    [red, (6 + (green - blue) / spread) % 6],
  ]);
  return { strength, hue: (sixths.get(strength) ?? 0) * 60, purity: spread / strength };
}

export function leave_tint({ strength, hue, purity }: Tint): Rgb {
  const find_channel = (offset: number): number => {
    const place = (offset + hue / 60) % 6;
    return strength * (1 - purity * Math.max(0, Math.min(place, 4 - place, 1)));
  };
  return [find_channel(5), find_channel(3), find_channel(1)];
}
