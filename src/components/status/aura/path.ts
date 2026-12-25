/** Finds places on the edge of the glass. */

export interface Place {
  x: number;
  y: number;
  /** The direction away from the glass. */
  right: number;
  down: number;
}

interface Piece {
  length: number;
  /** The share of the piece, from 0 to 1. */
  find_place: (share: number) => Place;
}

const QUARTER_TURN = Math.PI / 2;

const make_line = (x: number, y: number, angle: number, length: number): Piece => ({
  length,
  find_place: (share) => ({
    x: x + Math.cos(angle) * length * share,
    y: y + Math.sin(angle) * length * share,
    right: Math.sin(angle),
    down: -Math.cos(angle),
  }),
});

/** A round corner. It starts where the line before it ends. */
const make_corner = (x: number, y: number, angle: number, radius: number): Piece => ({
  length: QUARTER_TURN * radius,
  find_place: (share) => {
    const turn = angle - QUARTER_TURN + QUARTER_TURN * share;
    return { x: x + Math.cos(turn) * radius, y: y + Math.sin(turn) * radius, right: Math.cos(turn), down: Math.sin(turn) };
  },
});

/** The edge of a box with round corners. */
export interface Edge {
  /** In px. */
  length: number;
  /** Takes the share of the way around, from 0 to 1. The way starts at the left end of the top edge, and goes to the right. */
  find_place: (share: number) => Place;
}

export function trace_box(width: number, height: number, corner: number): Edge {
  const radius = Math.min(corner, width / 2, height / 2);
  const [right, bottom] = [width - radius, height - radius];
  const first_piece = make_line(radius, 0, 0, right - radius);
  const pieces = [
    first_piece,
    make_corner(right, radius, 0, radius),
    make_line(width, radius, QUARTER_TURN, bottom - radius),
    make_corner(right, bottom, QUARTER_TURN, radius),
    make_line(right, height, 2 * QUARTER_TURN, right - radius),
    make_corner(radius, bottom, 2 * QUARTER_TURN, radius),
    make_line(0, bottom, 3 * QUARTER_TURN, bottom - radius),
    make_corner(radius, radius, 3 * QUARTER_TURN, radius),
  ];
  const length = pieces.reduce((sum, piece) => sum + piece.length, 0);
  const find_place = (share: number): Place => {
    let rest = share * length;
    for (const piece of pieces) {
      if (rest < piece.length) return piece.find_place(rest / piece.length);
      rest -= piece.length;
    }
    return first_piece.find_place(0);
  };
  return { length, find_place };
}
