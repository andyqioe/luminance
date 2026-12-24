import { parse_color } from "../../../shared/color";
import type { Body } from "./body";
import { measure_loss, read_material, read_tint, type Material } from "./material";
import type { Rgb } from "./optics";

/** Finds the glass elements on the stage, and reads where they are in each frame. */

const GLASS_SELECTOR = ".lg-glass";
/** This glass lies above the page, or paints itself, so it keeps the glass of the stylesheet. */
const OTHER_SELECTOR = "dialog, [popover], .lg-menu-surface, .lg-sheet-panel, .lg-dialog-card, .lg-sidebar-tooltip, .lg-tab-lens, .fluid";
const HOVER_SELECTOR = ".lg-button:hover, .lg-select:hover";
/** The stylesheet takes its own glass away from an element with this attribute. */
const LIT_ATTRIBUTE = "data-lit";

const PRESS_SPEED = 24;
const HOVER_SPEED = 12;
const SMALL_REST = 0.004;
/** A press moves the glass nearer to the wall by this share, and the pointer adds this much white. */
const PRESS_DEPTH = 0.45;
const HOVER_MILK = 0.14;
const WHITE: Rgb = [1, 1, 1];

interface Piece {
  element: HTMLElement;
  /** The corner, as the browser gives it. */
  corner: string;
  material: Material;
  tint: Rgb;
  /** The glass that this piece lies on. */
  below: Piece | undefined;
  /** The elements that cut it, such as a list that scrolls. */
  frames: HTMLElement[];
  /** From 0 (at rest) to 1. */
  press: number;
  hover: number;
}

/** Changes sRGB to light. */
const read_light = (level: number): number => (level / 255 <= 0.04045 ? level / 255 / 12.92 : ((level / 255 + 0.055) / 1.055) ** 2.4);

function read_color(element: Element): Rgb {
  const tint = read_tint(element);
  if (!tint) return WHITE;
  const [red, green, blue] = parse_color(tint);
  return [red, green, blue].map(read_light) as Rgb;
}

const has_size = ({ width, height }: DOMRect): boolean => width > 1 && height > 1;

/** The corner in px. The stylesheet can give it in px or in percent. */
function find_corner(text: string, { width, height }: DOMRect): number {
  const unit_px = text.includes("%") ? Math.min(width, height) / 100 : 1;
  return Math.min(parseFloat(text) * unit_px || 0, width / 2, height / 2);
}

/** Goes to the target in the same time on a slow screen and on a fast one. */
function ease(from: number, to: number, speed: number, elapsed_s: number): number {
  const rest = (from - to) * Math.exp(-speed * elapsed_s);
  return Math.abs(rest) < SMALL_REST ? to : to + rest;
}

export class PieceList {
  readonly #root: HTMLElement;
  #pieces = new Map<Element, Piece>();

  constructor(root: HTMLElement) {
    this.#root = root;
  }

  /** Looks for glass that is new, changed or gone. */
  find(): void {
    const known = this.#pieces;
    this.#pieces = new Map();
    const elements = [...this.#root.querySelectorAll<HTMLElement>(GLASS_SELECTOR)].filter((element) => !element.closest(OTHER_SELECTOR));
    elements.forEach((element) => this.#pieces.set(element, this.#make_piece(element, known.get(element))));
    known.forEach((_, element) => element.toggleAttribute(LIT_ATTRIBUTE, this.#pieces.has(element)));
  }

  /** Takes the glass of the stylesheet away, after the canvas shows it. */
  mark(): void {
    this.#pieces.forEach((_, element) => element.toggleAttribute(LIT_ATTRIBUTE, true));
  }

  /** Gives the glass back to the stylesheet. */
  clear(): void {
    this.#pieces.forEach((_, element) => element.removeAttribute(LIT_ATTRIBUTE));
    this.#pieces.clear();
  }

  /** Reads where each piece is on the stage now. */
  measure(stage: DOMRect, elapsed_s: number): Body[] {
    return [...this.#pieces.values()].flatMap((piece) => {
      const box = piece.element.getBoundingClientRect();
      if (!has_size(box)) return [];
      move_piece(piece, elapsed_s);
      return [make_body(piece, box, stage)];
    });
  }

  #make_piece(element: HTMLElement, known: Piece | undefined): Piece {
    const parent = element.parentElement?.closest(GLASS_SELECTOR);
    const below = parent ? this.#pieces.get(parent) : undefined;
    return {
      element,
      corner: getComputedStyle(element).borderTopLeftRadius,
      material: read_material(element, below?.material),
      tint: read_color(element),
      below,
      frames: this.#find_frames(element),
      press: known?.press ?? 0,
      hover: known?.hover ?? 0,
    };
  }

  #find_frames(element: HTMLElement): HTMLElement[] {
    const frames: HTMLElement[] = [];
    for (let parent = element.parentElement; parent && parent !== this.#root; parent = parent.parentElement) {
      if (getComputedStyle(parent).overflow !== "visible") frames.push(parent);
    }
    return frames;
  }
}

function move_piece(piece: Piece, elapsed_s: number): void {
  piece.press = ease(piece.press, Number(piece.element.hasAttribute("data-pressed")), PRESS_SPEED, elapsed_s);
  piece.hover = ease(piece.hover, Number(piece.element.matches(HOVER_SELECTOR)), HOVER_SPEED, elapsed_s);
}

function find_clip(frames: HTMLElement[], stage: DOMRect): Body["clip"] {
  const boxes = frames.map((frame) => frame.getBoundingClientRect());
  return [
    Math.max(0, ...boxes.map(({ left }) => left - stage.left)),
    Math.max(0, ...boxes.map(({ top }) => top - stage.top)),
    Math.min(stage.width, ...boxes.map(({ right }) => right - stage.left)),
    Math.min(stage.height, ...boxes.map(({ bottom }) => bottom - stage.top)),
  ];
}

function make_body({ element, corner, material, tint, below, frames, press, hover }: Piece, box: DOMRect, stage: DOMRect): Body {
  return {
    center: [box.left - stage.left + box.width / 2, box.top - stage.top + box.height / 2],
    half_size: [box.width / 2, box.height / 2],
    corner: find_corner(corner, box),
    clip: find_clip(frames, stage),
    material: {
      ...material,
      space: material.space * (1 - PRESS_DEPTH * press),
      milk: Math.min(1, material.milk + HOVER_MILK * hover),
    },
    tint,
    above: below ? measure_loss(below.material) : WHITE,
    opacity: Number(getComputedStyle(element).opacity),
  };
}
