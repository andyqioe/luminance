import type { Inputs } from "./gl/program";
import type { Material } from "./material";
import type { Rgb } from "./optics";

/** One piece of glass on the stage, as the graphics processor gets it. All lengths are in px. */
export interface Body {
  center: [number, number];
  half_size: [number, number];
  corner: number;
  /** The part of the page that can show the glass: left, top, right, bottom. */
  clip: [number, number, number, number];
  material: Material;
  /** The colour that light has after it goes through the middle of the glass, from 0 to 1. */
  tint: Rgb;
  /** The light that is left above this piece, when it lies on another one. */
  above: Rgb;
  opacity: number;
}

/** The height of a flat plate. */
const FLAT_PX = 0.5;

/** Light becomes weaker by the same share in each px of glass (Beer and Lambert). */
const find_stain = (share: number, height: number): number => -Math.log(Math.max(share, 0.004)) / height;

export function list_inputs({ center, half_size, corner, clip, material, tint, above, opacity }: Body): Inputs {
  const edge = Math.max(1, Math.min(material.edge, corner, ...half_size));
  const height = Math.max(edge * material.bulge, FLAT_PX);
  return {
    u_box: [...center, ...half_size],
    u_form: [Math.max(corner, edge), edge, height, material.space],
    u_clip: clip,
    u_stain: tint.map((share) => find_stain(share, height)),
    u_look: [material.rough, material.milk, material.pearl, material.lamp],
    u_above: above,
    u_opacity: opacity,
  };
}

/** A flat plate sends the light straight on, so it has no light of its own on the wall. */
export const bends_light = ({ material }: Body): boolean => material.bulge > 0;
