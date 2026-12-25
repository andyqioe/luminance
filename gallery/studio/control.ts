import {
  DEFAULT_OPTICS,
  DEFAULT_STROKES,
  FLUID_NUMBERS,
  find_lamp,
  find_pigments,
  type DaylightLamp,
  type DaylightMood,
  type DaylightOptics,
  type DaylightStrokes,
  type DayTime,
  type FluidNumbers,
  type Pigment,
} from "luminance";
import { read_style, watch_style } from "./styles";
import { enter_tint, type Tint } from "./tint";

/** One number that a person can change, and what it changes. */

/** What the person looks at now. */
export interface View {
  mood: DaylightMood;
  day_time: DayTime;
}

/** Where a number is valid. */
export enum Scope {
  ALL,
  /** The light theme and the dark theme have their own numbers. */
  THEME,
  /** Each mood has its own numbers. */
  MOOD,
  /** Each mood has its own numbers in each theme. */
  LIGHT,
}

/** What the numbers become. */
export interface Draft {
  optics: Partial<DaylightOptics>;
  strokes: Partial<DaylightStrokes>;
  pigments: Pigment[];
  lamp: Record<keyof DaylightLamp, Tint>;
  /** CSS properties for the full page. */
  properties: Record<string, string>;
}

type Range = [least: number, most: number, step: number];

export interface Control {
  id: string;
  label: string;
  range: Range;
  scope: Scope;
  /** The number before a person changes it. */
  find_usual: (view: View) => number;
  change: (draft: Draft, number: number, view: View) => void;
  /** The colour that belongs to this number, as `0xdddfe2`. */
  swatch?: Control;
  /** The colours along the slider, as a CSS background. */
  rail?: string;
}

/** A control with a colour is two controls. */
export const list_parts = (control: Control): Control[] => (control.swatch ? [control, control.swatch] : [control]);

export const optics = (key: keyof DaylightOptics, label: string, range: Range): Control => ({
  id: `optics_${key}`,
  label,
  range,
  scope: Scope.ALL,
  find_usual: () => DEFAULT_OPTICS[key],
  change: (draft, number) => void (draft.optics[key] = number),
});

export const strokes = (key: keyof DaylightStrokes, label: string, range: Range): Control => ({
  id: `strokes_${key}`,
  label,
  range,
  scope: Scope.ALL,
  find_usual: () => DEFAULT_STROKES[key],
  change: (draft, number) => void (draft.strokes[key] = number),
});

const RAINBOW = `linear-gradient(90deg, ${[0, 60, 120, 180, 240, 300, 360].map((hue) => `hsl(${hue} 60% 66%)`).join(", ")})`;

/** A light has three numbers: how strong it is, its hue, and how much of that hue it has. */
export function lamp(name: keyof DaylightLamp, label: string, most: number): Control[] {
  const make_part = (part: keyof Tint, part_label: string, range: Range): Control => ({
    id: `lamp_${name}_${part}`,
    label: `${label}: ${part_label}`,
    range,
    scope: Scope.LIGHT,
    find_usual: ({ mood, day_time }) => enter_tint(find_lamp(mood, day_time)[name])[part],
    change: (draft, number) => void (draft.lamp[name][part] = number),
  });
  return [
    make_part("strength", "strength", [0, most, 0.001]),
    { ...make_part("hue", "hue", [0, 360, 0.1]), rail: RAINBOW },
    make_part("purity", "colour", [0, 1, 0.001]),
  ];
}

export function pigment(index: number): Control {
  const find_own = ({ mood }: View): Pigment => find_pigments(mood)[index] ?? { color: "#ffffff", share: 0 };
  const change_own = (draft: Draft, change: Partial<Pigment>): void => {
    draft.pigments = draft.pigments.map((own, place) => (place === index ? { ...own, ...change } : own));
  };
  const swatch: Control = {
    id: `pigment_${index}_color`,
    label: `Colour ${index + 1}`,
    range: [0, 0xffffff, 1],
    scope: Scope.MOOD,
    find_usual: (view) => parseInt(find_own(view).color.slice(1), 16),
    change: (draft, number) => change_own(draft, { color: name_color(number) }),
  };
  return {
    id: `pigment_${index}_share`,
    label: `Amount of colour ${index + 1}`,
    range: [-1, 1, 0.01],
    scope: Scope.MOOD,
    find_usual: (view) => find_own(view).share,
    change: (draft, number) => change_own(draft, { share: number }),
    swatch,
  };
}

/** The colour of a swatch as text: `0xdddfe2` becomes `#dddfe2`. */
export const name_color = (number: number): string => `#${number.toString(16).padStart(6, "0")}`;

export const fluid = (key: keyof FluidNumbers, label: string, range: Range): Control => ({
  id: `fluid_${key}`,
  label,
  range,
  scope: Scope.ALL,
  find_usual: () => FLUID_NUMBERS[key],
  change: (draft, number) => void (draft.properties[`--fluid_${key}`] = String(number)),
});

const NUMBER_PATTERN = /^([\d.]+)(.*)$/;

/** A number of the stylesheet, such as `3px`. It keeps its unit. */
export function style(name: string, label: string, range: Range, scope = Scope.ALL): Control {
  watch_style(name);
  const read_parts = ({ day_time }: View): string[] => NUMBER_PATTERN.exec(read_style(name, day_time)) ?? [];
  return {
    id: name,
    label,
    range,
    scope,
    // Glisse has no value for a property that it uses as 1.
    find_usual: (view) => Number(read_parts(view)[1] ?? 1),
    change: (draft, number, view) => void (draft.properties[name] = `${number}${read_parts(view)[2] ?? ""}`),
  };
}

const CHANNEL_PATTERN = /[\d.]+/g;

/** How solid a colour of the stylesheet is, from 0 to 1. */
export function solidity(name: string, label: string): Control {
  watch_style(name);
  /** Red, green, blue and, if the colour is not solid, alpha. */
  const read_channels = ({ day_time }: View): string[] => read_style(name, day_time).match(CHANNEL_PATTERN) ?? [];
  return {
    id: `${name}_alpha`,
    label,
    range: [0, 1, 0.01],
    scope: Scope.THEME,
    find_usual: (view) => Number(read_channels(view)[3] ?? 1),
    change: (draft, number, view) => void (draft.properties[name] = `rgb(${read_channels(view).slice(0, 3).join(" ")} / ${number})`),
  };
}
