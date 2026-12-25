/** Reads and changes the text of a colour in a token: `#dddfe2`, `rgb(254 250 244 / 0.44)` or `hsl(212 100% 78%)`. */

const HEX_PATTERN = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i;
const NUMBERS_PATTERN = /[\d.]+/g;

/** Red, green, blue and alpha. */
function read_channels(text: string): number[] {
  const hex = HEX_PATTERN.exec(text);
  if (hex) return [...hex.slice(1).map((pair) => parseInt(pair, 16)), 1];
  const [red = 0, green = 0, blue = 0, alpha = 1] = text.match(NUMBERS_PATTERN)?.map(Number) ?? [];
  return [red, green, blue, alpha];
}

const write_hex = (channels: number[]): string => `#${channels.map((channel) => Math.round(channel).toString(16).padStart(2, "0")).join("")}`;

function write_channels([red = 0, green = 0, blue = 0, alpha = 1]: number[]): string {
  return alpha === 1 ? write_hex([red, green, blue]) : `rgb(${red} ${green} ${blue} / ${alpha})`;
}

export const read_alpha = (text: string): number => read_channels(text)[3] ?? 1;

export const change_channel = (text: string, alpha: number): string => write_channels([...read_channels(text).slice(0, 3), alpha]);

export const read_hex = (text: string): string => write_hex(read_channels(text).slice(0, 3));

export const change_rgb = (text: string, hex: string): string => write_channels([...read_channels(hex).slice(0, 3), read_alpha(text)]);

/** The colour of a light. Its strongest channel is always full, because the strength of the light is another token. */
export interface Tint {
  /** In degrees. 0 is red, 120 is green, and 240 is blue. */
  hue: number;
  /** How much of the hue it has, from 0 to 1. 0 is white. */
  purity: number;
}

const round = (number: number): number => Number(number.toFixed(4));

export function enter_tint(text: string): Tint {
  const [hue = 0, , lightness = 100] = text.match(NUMBERS_PATTERN)?.map(Number) ?? [];
  return { hue, purity: round((100 - lightness) / 50) };
}

export const leave_tint = ({ hue, purity }: Tint): string => `hsl(${hue} 100% ${round(100 - 50 * purity)}%)`;
