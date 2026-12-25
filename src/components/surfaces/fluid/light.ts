import type { Point } from "./drop";
import type { Field } from "./field";
import type { FluidNumbers } from "./numbers";

/** Paints how the water bends the page (the map) and how it holds the light. Each has one pixel for each point of the grid. */

export type Color = [red: number, green: number, blue: number, alpha: number];

export interface Palette {
  /** The colours at the edge that faces the light. */
  warm: Color;
  warm_deep: Color;
  /** The colours at the edge that faces away from the light. */
  cool: Color;
  cool_deep: Color;
  glint: Color;
  /** Bent sunlight, in a crescent at the far side. */
  sun: Color;
  /** The strength of the light, from 0 to 1. */
  strength: number;
}

export interface Ripple extends Point {
  age_s: number;
}

export interface Paint {
  map: ImageData;
  light: ImageData;
}

const LIGHT_DIRECTION: Point = { x: -0.55, y: -0.835 };
const RIPPLE_WAVE = 0.3;
const RIPPLE_FADE = 2.6;
export const RIPPLE_LIFE_S = 1.6;
/** A drop with a fill lets less light through, and its label stays easy to read. */
const FILL_LOSS = 0.6;
const CLEAR: Color = [0, 0, 0, 0];

const clamp_unit = (value: number): number => Math.max(0, Math.min(1, value));

export const make_paint = ({ columns, rows }: Field): Paint => ({
  map: new ImageData(columns, rows),
  light: new ImageData(columns, rows),
});

/** The slope of a round drop: steep at its edge and flat in its middle. */
function find_slope(depth: number, bevel: number): number {
  const rise = 1 - clamp_unit(depth / bevel);
  return clamp_unit((rise * rise) / Math.sqrt(1.08 - rise * rise) / 1.9 + rise * rise * 0.4);
}

function find_ripple(ripples: Ripple[], point: Point, { ripple_height, ripple_speed, ripple_width }: FluidNumbers): Point {
  const slope: Point = { x: 0, y: 0 };
  for (const { x, y, age_s } of ripples) {
    const across = point.x - x;
    const down = point.y - y;
    const reach = Math.hypot(across, down) || 1;
    const lead = reach - age_s * ripple_speed;
    const envelope = Math.exp(-((lead / ripple_width) ** 2) - age_s * RIPPLE_FADE);
    const height = Math.cos(lead * RIPPLE_WAVE) * envelope * ripple_height;
    slope.x += (across / reach) * height;
    slope.y += (down / reach) * height;
  }
  return slope;
}

/** Mixes two colours as ink in water. The more solid colour has the larger effect. */
function mix_colors(a: Color, b: Color, share: number): Color {
  const alpha = a[3] * (1 - share) + b[3] * share;
  if (alpha === 0) return a;
  const weight = (b[3] * share) / alpha;
  const mix_channel = (from: number, to: number): number => from * (1 - weight) + to * weight;
  return [mix_channel(a[0], b[0]), mix_channel(a[1], b[1]), mix_channel(a[2], b[2]), alpha];
}

/** Puts a colour over the pixel, as a layer of paint. */
function add_layer({ data }: ImageData, offset: number, color: Color, amount: number): void {
  const alpha = clamp_unit(color[3] * amount);
  const below = (data[offset + 3] ?? 0) / 255;
  const total = alpha + below * (1 - alpha);
  if (total === 0) return;
  for (let channel = 0; channel < 3; channel += 1) {
    const base = data[offset + channel] ?? 0;
    data[offset + channel] = ((color[channel] ?? 0) * alpha + base * below * (1 - alpha)) / total;
  }
  data[offset + 3] = total * 255;
}

function paint_light(image: ImageData, offset: number, depth: number, normal: Point, palette: Palette, strength: number): void {
  const { warm, warm_deep, cool, cool_deep, glint, sun } = palette;
  const facing = normal.x * LIGHT_DIRECTION.x + normal.y * LIGHT_DIRECTION.y;
  const lit = Math.max(0, facing);
  const unlit = Math.max(0, -facing);
  // The sun comes together only at the corner opposite the light.
  const focus = (normal.x + normal.y) * Math.SQRT1_2;
  const near_edge = clamp_unit(1 - depth / 6);
  const glow = clamp_unit(1 - Math.abs(depth - 9) / 11);

  add_layer(image, offset, warm_deep, lit * 0.75 * strength);
  add_layer(image, offset, warm, lit * near_edge * strength);
  add_layer(image, offset, cool_deep, unlit * 0.7 * strength);
  add_layer(image, offset, cool, unlit * near_edge * strength);
  // Light that goes through a drop comes together at its far side.
  add_layer(image, offset, glint, unlit ** 0.6 * glow * 0.55 * strength);
  add_layer(image, offset, sun, clamp_unit((focus - 0.7) * 3.6) * clamp_unit(1 - depth / 8) * 0.7 * strength);
  add_layer(image, offset, glint, clamp_unit((lit - 0.42) * 2.4) ** 2 * strength);
}

export function paint_water(field: Field, paint: Paint, tints: Color[], ripples: Ripple[], palette: Palette, numbers: FluidNumbers): void {
  const { columns, pitch, distances, owners, neighbors, mixes } = field;
  const { map, light } = paint;
  light.data.fill(0);
  for (let index = 0; index < distances.length; index += 1) {
    const offset = index * 4;
    map.data.set([128, 128, 128, 255], offset);
    const depth = -(distances[index] ?? 0);
    if (depth < -pitch * 2) continue;

    const across = (distances[index + 1] ?? 0) - (distances[index - 1] ?? 0);
    const down = (distances[index + columns] ?? 0) - (distances[index - columns] ?? 0);
    const length = Math.hypot(across, down) || 1;
    const slope = find_slope(depth, numbers.bevel);
    const ripple = find_ripple(ripples, { x: (index % columns) * pitch, y: Math.floor(index / columns) * pitch }, numbers);
    const normal = { x: (across / length) * slope + ripple.x, y: (down / length) * slope + ripple.y };

    map.data[offset] = 128 - normal.x * 127;
    map.data[offset + 1] = 128 - normal.y * 127;
    const own_tint = tints[owners[index] ?? 0] ?? CLEAR;
    const tint = mix_colors(own_tint, tints[neighbors[index] ?? 0] ?? own_tint, mixes[index] ?? 0);
    add_layer(light, offset, tint, 1);
    paint_light(light, offset, depth, normal, palette, palette.strength * (1 - tint[3] ** 3 * FILL_LOSS));
  }
}
