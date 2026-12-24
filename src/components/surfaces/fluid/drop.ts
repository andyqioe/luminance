import { make_spring, settle_spring, spring_energy, step_spring, type Spring, type SpringForce } from "./spring";

export interface Point {
  x: number;
  y: number;
}

export interface Box extends Point {
  width: number;
  height: number;
}

/** A standing wave on the edge of a drop. `order` is the number of its crests. */
interface Wave {
  order: number;
  cosine: Spring;
  sine: Spring;
}

/** One drop of glass. `x` and `y` are its centre. */
export interface Drop {
  x: Spring;
  y: Spring;
  width: Spring;
  height: Spring;
  corner: number;
  waves: Wave[];
}

const WAVE_ORDERS = [2, 3, 4];
const PLACE_FORCE: SpringForce = { stiffness: 190, damping: 15 };
const SIZE_FORCE: SpringForce = { stiffness: 240, damping: 19 };
const BASE_RATE = 21;
const BASE_SIZE_PX = 44;
const WAVE_DAMPING = 0.13;
const STRETCH_S = 0.018;
const STRETCH_SHARE = 0.2;
/** The largest wave with two crests. Waves with more crests are smaller, so the edge stays round. */
const WAVE_SHARE = 0.2;
const BIRTH_SHARE = 0.45;

export const shorter_side = (drop: Drop): number => Math.max(1, Math.min(drop.width.position, drop.height.position));

export function make_drop(box: Box, corner: number): Drop {
  return {
    x: make_spring(box.x),
    y: make_spring(box.y),
    width: make_spring(box.width),
    height: make_spring(box.height),
    corner,
    waves: WAVE_ORDERS.map((order) => ({ order, cosine: make_spring(0), sine: make_spring(0) })),
  };
}

/** Makes a drop that comes out of another drop. */
export function bud_drop(parent: Drop, box: Box, corner: number): Drop {
  const side = Math.min(box.width, box.height) * BIRTH_SHARE;
  const drop = make_drop({ x: parent.x.position, y: parent.y.position, width: side, height: side }, corner);
  aim_drop(drop, box);
  return drop;
}

export function aim_drop(drop: Drop, box: Box): void {
  drop.x.target = box.x;
  drop.y.target = box.y;
  drop.width.target = box.width;
  drop.height.target = box.height;
}

/** Moves a drop at once, without a wobble. */
export function shift_drop(drop: Drop, offset: Point): void {
  drop.x.position += offset.x;
  drop.y.position += offset.y;
}

/** Hits the edge of a drop. `angle` is where, and `speed` is how fast the edge moves out there, in px per second. */
export function kick_drop(drop: Drop, angle: number, speed: number): void {
  for (const { order, cosine, sine } of drop.waves) {
    const share = speed / (order - 1) ** 1.5;
    cosine.velocity += share * Math.cos(order * angle);
    sine.velocity += share * Math.sin(order * angle);
  }
}

/** The rate of a wave follows the rule for a free drop of water: more crests and a smaller drop are faster. */
function find_force(order: number, side: number): SpringForce {
  const size_rate = Math.min(1.6, Math.max(0.55, (BASE_SIZE_PX / side) ** 0.75));
  const rate = BASE_RATE * size_rate * Math.sqrt((order * (order - 1) * (order + 2)) / 8);
  return { stiffness: rate * rate, damping: 2 * WAVE_DAMPING * rate };
}

function aim_stretch(drop: Drop, limit: number): void {
  const { x, y, waves } = drop;
  const speed = Math.hypot(x.velocity, y.velocity);
  const stretch = Math.min(limit, speed * STRETCH_S);
  const angle = Math.atan2(y.velocity, x.velocity);
  const [long_wave] = waves;
  if (!long_wave) return;
  long_wave.cosine.target = stretch * Math.cos(2 * angle);
  long_wave.sine.target = stretch * Math.sin(2 * angle);
}

function limit_spring(spring: Spring, limit: number): void {
  spring.position = Math.max(-limit, Math.min(limit, spring.position));
}

export function step_drop(drop: Drop, delta_s: number): void {
  step_spring(drop.x, PLACE_FORCE, delta_s);
  step_spring(drop.y, PLACE_FORCE, delta_s);
  step_spring(drop.width, SIZE_FORCE, delta_s);
  step_spring(drop.height, SIZE_FORCE, delta_s);

  const side = shorter_side(drop);
  aim_stretch(drop, side * STRETCH_SHARE);
  for (const { order, cosine, sine } of drop.waves) {
    const force = find_force(order, side);
    step_spring(cosine, force, delta_s);
    step_spring(sine, force, delta_s);
    const limit = (side * WAVE_SHARE) / (order - 1) ** 1.8;
    limit_spring(cosine, limit);
    limit_spring(sine, limit);
  }
}

const list_springs = (drop: Drop): Spring[] => [
  drop.x,
  drop.y,
  drop.width,
  drop.height,
  ...drop.waves.flatMap(({ cosine, sine }) => [cosine, sine]),
];

export function settle_drop(drop: Drop): void {
  for (const { cosine, sine } of drop.waves) {
    cosine.target = 0;
    sine.target = 0;
  }
  list_springs(drop).forEach(settle_spring);
}

export const drop_energy = (drop: Drop): number => Math.max(...list_springs(drop).map(spring_energy));

/** The space between two drops, in px. */
export function measure_gap(a: Drop, b: Drop): number {
  const across = Math.abs(a.x.position - b.x.position) - (a.width.position + b.width.position) / 2;
  const down = Math.abs(a.y.position - b.y.position) - (a.height.position + b.height.position) / 2;
  return Math.hypot(Math.max(0, across), Math.max(0, down));
}
