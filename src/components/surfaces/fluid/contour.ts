import type { Point } from "./drop";
import type { Field } from "./field";

/** Finds the edge of the water with marching squares, and gives it as the text of an SVG path. */

enum Side {
  TOP,
  RIGHT,
  BOTTOM,
  LEFT,
}

type Segment = [from: Side, to: Side];

/** The line in a square for each set of corners that are inside. The bits are top left, top right, bottom right, bottom left. */
const SQUARE_SEGMENTS: Segment[][] = [
  [],
  [[Side.LEFT, Side.TOP]],
  [[Side.TOP, Side.RIGHT]],
  [[Side.LEFT, Side.RIGHT]],
  [[Side.RIGHT, Side.BOTTOM]],
  [[Side.LEFT, Side.TOP], [Side.RIGHT, Side.BOTTOM]],
  [[Side.TOP, Side.BOTTOM]],
  [[Side.LEFT, Side.BOTTOM]],
  [[Side.BOTTOM, Side.LEFT]],
  [[Side.BOTTOM, Side.TOP]],
  [[Side.TOP, Side.RIGHT], [Side.BOTTOM, Side.LEFT]],
  [[Side.BOTTOM, Side.RIGHT]],
  [[Side.RIGHT, Side.LEFT]],
  [[Side.RIGHT, Side.TOP]],
  [[Side.TOP, Side.LEFT]],
  [],
];

/** Each point of the grid has two edges: number `2n` goes right and number `2n + 1` goes down. */
function number_edge(corner: number, side: Side, columns: number): number {
  const edges: Record<Side, number> = {
    [Side.TOP]: corner * 2,
    [Side.RIGHT]: (corner + 1) * 2 + 1,
    [Side.BOTTOM]: (corner + columns) * 2,
    [Side.LEFT]: corner * 2 + 1,
  };
  return edges[side];
}

function link_edges({ columns, rows, distances }: Field): Map<number, number> {
  const links = new Map<number, number>();
  const is_inside = (index: number): number => Number((distances[index] ?? 0) < 0);
  for (let corner = 0; corner < columns * (rows - 1); corner += 1) {
    if (corner % columns === columns - 1) continue;
    const below = corner + columns;
    const square = is_inside(corner) + is_inside(corner + 1) * 2 + is_inside(below + 1) * 4 + is_inside(below) * 8;
    for (const [from, to] of SQUARE_SEGMENTS[square] ?? []) {
      links.set(number_edge(corner, from, columns), number_edge(corner, to, columns));
    }
  }
  return links;
}

function place_edge({ columns, pitch, distances }: Field, edge: number): Point {
  const start = edge >> 1;
  const is_down = edge % 2 === 1;
  const start_distance = distances[start] ?? 0;
  const end_distance = distances[start + (is_down ? columns : 1)] ?? 0;
  const share = start_distance / (start_distance - end_distance || 1);
  const column = (start % columns) + (is_down ? 0 : share);
  const row = Math.floor(start / columns) + (is_down ? share : 0);
  return { x: column * pitch, y: row * pitch };
}

function take_loop(links: Map<number, number>, first_edge: number): number[] {
  const loop: number[] = [];
  let edge: number | undefined = first_edge;
  while (edge !== undefined) {
    const next_edge = links.get(edge);
    if (next_edge !== undefined) loop.push(edge);
    links.delete(edge);
    edge = next_edge;
  }
  return loop;
}

const print_point = ({ x, y }: Point): string => `${x.toFixed(1)} ${y.toFixed(1)}`;
const find_middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

/** Draws a closed curve with the points as its handles, which removes the steps of the grid. */
function print_loop(points: Point[]): string {
  const [first] = points;
  const last = points.at(-1);
  if (!first || !last) return "";
  const curves = points.map((point, index) => `Q${print_point(point)} ${print_point(find_middle(point, points[index + 1] ?? first))}`);
  return `M${print_point(find_middle(last, first))}${curves.join("")}Z`;
}

export function trace_edge(field: Field): string {
  const links = link_edges(field);
  const loops: string[] = [];
  for (const edge of links.keys()) loops.push(print_loop(take_loop(links, edge).map((step) => place_edge(field, step))));
  return loops.join("");
}
