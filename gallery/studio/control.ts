import type { Look } from "../../src/tokens/look_css";
import { change_channel, change_rgb, enter_tint, leave_tint, read_alpha, read_hex, type Tint } from "./color_text";

/** One number that a person can change, and the token that has it. */

export type Theme = "light" | "dark";

/** A token has one value for both themes, or one for each theme. */
export interface TokenPlace {
  place: keyof Look;
  name: string;
}

/** Says where a part of a token is, and how to read it from the text and write it again. */
export interface Part<Value> {
  label: string;
  find_token: (theme: Theme) => TokenPlace;
  read: (text: string) => Value;
  write: (text: string, value: Value) => string;
}

type Range = [least: number, most: number, step: number];

export interface Control extends Part<number> {
  id: string;
  range: Range;
  /** The colour that belongs to this number, as `#dddfe2`. */
  swatch?: Part<string>;
  /** The colours along the slider, as a CSS background. */
  rail?: string;
}

const NUMBER_PATTERN = /-?[\d.]+/;
const TIMES: Record<Theme, string> = { light: "day", dark: "dusk" };

const in_all = (name: string) => (): TokenPlace => ({ place: "all", name });
const in_theme = (name: string) => (theme: Theme): TokenPlace => ({ place: theme, name });
/** The number of a theme is a token of its own: `_day` is for the light theme, and `_dusk` is for the dark theme. */
const in_time = (name: string) => (theme: Theme): TokenPlace => ({ place: "all", name: `${name}_${TIMES[theme]}` });

const read_number = (text: string): number => Number(NUMBER_PATTERN.exec(text)?.[0] ?? 0);
/** Keeps the unit of the number. */
const write_number = (text: string, number: number): string => text.replace(NUMBER_PATTERN, String(number));

export const number = (name: string, label: string, range: Range): Control => ({
  id: name,
  label,
  range,
  find_token: in_all(name),
  read: read_number,
  write: write_number,
});

export const theme_number = (name: string, label: string, range: Range): Control => ({ ...number(name, label, range), find_token: in_time(name) });

/** A colour, and how solid it is. */
export const color = (name: string, label: string): Control => ({
  id: name,
  label,
  range: [0, 1, 0.005],
  find_token: in_theme(name),
  read: read_alpha,
  write: change_channel,
  swatch: { label: `Colour: ${label}`, find_token: in_theme(name), read: read_hex, write: change_rgb },
});

/** One of the six paints of the wall, and how much of the wall it takes. */
export const paint = (index: number): Control => ({
  ...number(`daylight_amount_${index}`, `Amount of paint ${index}`, [-1, 1, 0.01]),
  swatch: { label: `Paint ${index}`, find_token: in_all(`daylight_paint_${index}`), read: read_hex, write: change_rgb },
});

const RAINBOW = `linear-gradient(90deg, ${[0, 60, 120, 180, 240, 300, 360].map((hue) => `hsl(${hue} 60% 66%)`).join(", ")})`;

/** A light has three numbers: how strong it is, its hue, and how much of that hue it has. */
export function lamp(name: string, label: string, most: number): Control[] {
  const make_part = (key: keyof Tint, part_label: string, range: Range): Control => ({
    id: `${name}_${key}`,
    label: `${label}: ${part_label}`,
    range,
    find_token: in_theme(name),
    read: (text) => enter_tint(text)[key],
    write: (text, value) => leave_tint({ ...enter_tint(text), [key]: value }),
  });
  return [
    theme_number(name, `${label}: strength`, [0, most, 0.001]),
    { ...make_part("hue", "hue", [0, 360, 0.1]), rail: RAINBOW },
    make_part("purity", "colour", [0, 1, 0.001]),
  ];
}

const TYPE_PATTERN = /^(\d+) ([\d.]+)px\/([\d.]+)px/;

/** A text style has four numbers: the size, the height of a line, the weight, and the space between the letters. */
export function text_style(name: string, label: string): Control[] {
  const read_parts = (text: string): number[] => (TYPE_PATTERN.exec(text) ?? []).slice(1).map(Number);
  const make_part = (index: number, part_label: string, range: Range): Control => ({
    id: `type-${name}_${index}`,
    label: `${label}: ${part_label}`,
    range,
    find_token: in_all(`type-${name}`),
    read: (text) => read_parts(text)[index] ?? 0,
    write: (text, value) => {
      const [weight, size, height] = read_parts(text).map((part, place) => (place === index ? value : part));
      return text.replace(TYPE_PATTERN, `${weight} ${size}px/${height}px`);
    },
  });
  return [
    make_part(1, "size", [8, 120, 0.5]),
    make_part(2, "height of a line", [8, 140, 0.5]),
    make_part(0, "weight", [100, 900, 10]),
    number(`tracking-${name}`, `${label}: letter space`, [-0.1, 0.3, 0.001]),
  ];
}
