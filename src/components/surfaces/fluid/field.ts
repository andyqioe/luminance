import type { Drop } from "./drop";

/** The distance to the edge of the water at each point of a grid, in px. It is negative inside. */
export interface Field {
  columns: number;
  rows: number;
  /** The space between two points of the grid, in px. */
  pitch: number;
  distances: Float32Array;
  /** For each point, the index of the nearest drop and of the next one. */
  owners: Uint8Array;
  neighbors: Uint8Array;
  /** How much of the colour comes from the next drop, from 0 to 0.5. */
  mixes: Float32Array;
}

/** Two drops join when the space between them is less than half of this, in px. */
export const TENSION_PX = 30;
export const JOIN_GAP_PX = TENSION_PX / 2;

const FAR_PX = 1e4;
/** The colours of two joined drops mix over this distance, in px. */
const MIX_PX = 34;

export function make_field(width: number, height: number, pitch: number): Field {
  const columns = Math.ceil(width / pitch) + 1;
  const rows = Math.ceil(height / pitch) + 1;
  const size = columns * rows;
  return {
    columns,
    rows,
    pitch,
    distances: new Float32Array(size),
    owners: new Uint8Array(size),
    neighbors: new Uint8Array(size),
    mixes: new Float32Array(size),
  };
}

/** Joins two distances with a smooth neck, as surface tension does. */
function join_distances(a: number, b: number): number {
  const overlap = Math.max(TENSION_PX - Math.abs(a - b), 0) / TENSION_PX;
  return Math.min(a, b) - (overlap * overlap * TENSION_PX) / 4;
}

/** Returns a function that gives the distance from a point to the edge of one drop. */
function shape_drop({ x, y, width, height, corner, waves }: Drop): (point_x: number, point_y: number) => number {
  const half_width = Math.max(1, width.position / 2);
  const half_height = Math.max(1, height.position / 2);
  const radius = Math.min(corner, half_width, half_height);
  const amplitudes = waves.map(({ order, cosine, sine }) => ({ order, cosine: cosine.position, sine: sine.position }));

  const find_swell = (across: number, down: number): number => {
    const reach = Math.hypot(across / half_width, down / half_height);
    if (reach < 0.05) return 0;
    const angle = Math.atan2(down / half_height, across / half_width);
    const fade = Math.min(1, reach * reach);
    return fade * amplitudes.reduce((sum, wave) => sum + wave.cosine * Math.cos(wave.order * angle) + wave.sine * Math.sin(wave.order * angle), 0);
  };

  return (point_x, point_y) => {
    const across = point_x - x.position;
    const down = point_y - y.position;
    const side_x = Math.abs(across) - half_width + radius;
    const side_y = Math.abs(down) - half_height + radius;
    const outside = Math.hypot(Math.max(side_x, 0), Math.max(side_y, 0));
    const distance = outside + Math.min(Math.max(side_x, side_y), 0) - radius;
    if (distance > TENSION_PX * 2) return distance;
    return distance - find_swell(across, down);
  };
}

/** Keeps the water inside the grid, because its edge must be a closed line. */
function close_border({ columns, rows, pitch, distances }: Field): void {
  const seal = (index: number): void => {
    distances[index] = Math.max(pitch, distances[index] ?? 0);
  };
  for (let column = 0; column < columns; column += 1) [column, column + (rows - 1) * columns].forEach(seal);
  for (let row = 0; row < rows; row += 1) [row * columns, row * columns + columns - 1].forEach(seal);
}

/** Two distances that are almost the same mix almost equally. */
function find_mix(nearest: number, next: number): number {
  const share = Math.max(0, 1 - (next - nearest) / MIX_PX);
  return (share * share * (3 - 2 * share)) / 2;
}

export function fill_field(field: Field, drops: Drop[]): void {
  const { columns, pitch, distances, owners, neighbors, mixes } = field;
  const shapes = drops.map(shape_drop);
  for (let index = 0; index < distances.length; index += 1) {
    const point_x = (index % columns) * pitch;
    const point_y = Math.floor(index / columns) * pitch;
    let joined = FAR_PX;
    let nearest = FAR_PX;
    let next = FAR_PX;
    shapes.forEach((measure_shape, drop_index) => {
      const distance = measure_shape(point_x, point_y);
      joined = join_distances(joined, distance);
      if (distance >= next) return;
      const is_nearest = distance < nearest;
      neighbors[index] = is_nearest ? (owners[index] ?? 0) : drop_index;
      next = is_nearest ? nearest : distance;
      if (!is_nearest) return;
      owners[index] = drop_index;
      nearest = distance;
    });
    distances[index] = joined;
    mixes[index] = find_mix(nearest, next);
  }
  close_border(field);
}
