import type { Color } from "../../../tokens/read_tokens";
import type { LightField } from "./field";
import { trace_box } from "./path";

/** Paints the light around the glass. Many small glows are in a row along the edge. Each one goes to nothing at its border, so no straight edge can show. */

export const AURA_NAMES = [
  "voice_size",
  "voice_growth",
  "voice_reach",
  "voice_strength",
  "voice_waves",
  "voice_speed",
  "voice_turn",
  "think_size",
  "think_halo",
  "think_glow",
  "think_tail",
  "think_strength",
  "think_time",
  "fade_time",
] as const;

export type AuraNumbers = Record<(typeof AURA_NAMES)[number], number>;

export interface AuraLook {
  numbers: AuraNumbers;
  /** The colours around the glass while the app listens. */
  voice: Color[];
  /** The colours from the head of the light to its tail, while the app thinks. */
  thought: Color[];
}

export interface Box {
  width: number;
  height: number;
  corner: number;
  /** The space around the glass that the light can use. */
  margin: number;
}

export interface Moment {
  time_s: number;
  /** The loudness of the voice, from 0 to 1. */
  level: number;
  /** How much of the light shows, from 0 to 1. */
  presence: number;
}

interface Light {
  color: Color;
  size: number;
  /** How far the light is from the edge of the glass. */
  reach: number;
  strength: number;
}

export type FindLight = (share: number, moment: Moment, look: AuraLook) => Light;

const FULL_TURN = 2 * Math.PI;
/** The line becomes bright over this share of the edge, and the light on the wall stays near its head. */
const HEAD_RISE = 0.02;
const HALO_TAIL = 0.05;
/** A line that does not move is weaker than the head of the line that runs. */
const STILL_SHARE = 0.4;

const wrap = (share: number): number => share - Math.floor(share);
const mix = (from: number, to: number, share: number): number => from + (to - from) * share;

/** Finds the colour at one place of a row of colours. */
function mix_row(colors: Color[], place: number): Color {
  const index = Math.floor(place);
  const from = colors[index % colors.length] ?? [0, 0, 0, 0];
  const to = colors[(index + 1) % colors.length] ?? from;
  return from.map((channel, channel_index) => mix(channel, to[channel_index] ?? 0, place - index)) as Color;
}

/** The voice moves the full edge: waves of warm light go out from the glass and come back. */
export const listen: FindLight = (share, { time_s, level }, { numbers, voice }) => {
  const { voice_size, voice_growth, voice_reach, voice_strength, voice_waves, voice_speed, voice_turn } = numbers;
  const forward = Math.sin(FULL_TURN * (voice_waves * share + voice_speed * time_s));
  const back = Math.sin(FULL_TURN * ((voice_waves + 1) * share - voice_speed * 0.7 * time_s) + 1.3);
  const loud = level * (0.5 + 0.25 * (forward + back) + 0.25);
  return {
    color: mix_row(voice, wrap(share + time_s / voice_turn) * voice.length),
    size: voice_size + voice_growth * loud,
    reach: voice_reach * loud,
    strength: voice_strength * (0.35 + 0.65 * loud),
  };
};

/** The share of the edge between this place and the head of the light that runs around it. */
const find_lag = (share: number, { time_s }: Moment, { think_time }: AuraNumbers): number => wrap(time_s / think_time - share);

/** One thin line of cool light runs around the edge. It is thin at its head, and its tail goes to nothing. */
export const run_line: FindLight = (share, moment, { numbers, thought }) => {
  const { think_size, think_tail, think_strength } = numbers;
  const lag = find_lag(share, moment, numbers);
  const head = 1 - Math.exp(-lag / HEAD_RISE);
  const tail = Math.exp(-lag / think_tail) * (1 - lag);
  const place = Math.min(lag / (2 * think_tail), 1) * (thought.length - 1.001);
  return { color: mix_row(thought, place), size: think_size, reach: 0, strength: think_strength * head * tail };
};

/** The head of the line also lights the wall around it. */
export const run_halo: FindLight = (share, moment, { numbers, thought }) => {
  const { think_halo, think_glow } = numbers;
  const lag = find_lag(share, moment, numbers);
  return { color: thought[0] ?? [0, 0, 0, 0], size: think_halo, reach: 0, strength: think_glow * Math.exp(-lag / HALO_TAIL) };
};

/** For a person who wants less motion: the same line, around the full edge. */
export const hold_line: FindLight = (share, _, { numbers, thought }) => ({
  color: mix_row(thought, share * thought.length),
  size: numbers.think_size,
  reach: 0,
  strength: numbers.think_strength * STILL_SHARE,
});

/** Glows that are this share of their size apart look like one light. */
const SPACING = 0.4;

/** Adds one light to the field. The size is that of its smallest glow. */
export function add_light(field: LightField, { width, height, corner, margin }: Box, find_light: FindLight, size: number, moment: Moment, look: AuraLook): void {
  const spacing = Math.max(2, size * SPACING);
  const count = Math.ceil((2 * (width + height)) / spacing);
  trace_box(width, height, corner, count).forEach(({ x, y, right, down }, index) => {
    const light = find_light(index / count, moment, look);
    const strength = (light.strength * moment.presence * spacing) / light.size;
    if (strength < 0.001) return;
    field.add({ x: margin + x + right * light.reach, y: margin + y + down * light.reach, size: light.size, color: light.color, strength });
  });
}
