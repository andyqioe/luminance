import type { Rgb } from "./optics";

/** What each kind of glass is made of. All lengths are in px. */

enum GlassKind {
  /** A button, a field, or the track of a tab control. */
  CONTROL,
  /** A button with a colour. It is like fruit jelly: the light spreads in it. */
  JELLY,
  /** A card or a sidebar. Its back is rough, so text on it is easy to read. */
  PANEL,
  CLEAR,
  /** A ball of glass that shows the room upside down. */
  LENS,
}

export interface Material {
  /** The largest width of the round edge. */
  edge: number;
  /** The height of the glass, as a share of the width of the edge. A flat plate has 0, and does not bend the light. */
  bulge: number;
  /** The space between the glass and the wall. */
  space: number;
  /** How rough the back is, from 0 (clear) to 5. */
  rough: number;
  /** How much white is in the glass, from 0 to 1. */
  milk: number;
  /** The strength of the pearl layer, from 0 to 1. */
  pearl: number;
  /** The strength of the lamp in the glass, from 0 to 1. The lamp is on at dusk. */
  lamp: number;
}

const MATERIALS: Record<GlassKind, Material> = {
  [GlassKind.CONTROL]: { edge: 20, bulge: 0.75, space: 46, rough: 1.4, milk: 0.42, pearl: 0.42, lamp: 0 },
  [GlassKind.JELLY]: { edge: 20, bulge: 0.8, space: 40, rough: 1.4, milk: 0.64, pearl: 0.12, lamp: 1 },
  [GlassKind.PANEL]: { edge: 26, bulge: 0.75, space: 60, rough: 3.4, milk: 0.5, pearl: 0.4, lamp: 0 },
  [GlassKind.CLEAR]: { edge: 30, bulge: 0.8, space: 54, rough: 0, milk: 0.04, pearl: 0.3, lamp: 0 },
  [GlassKind.LENS]: { edge: 999, bulge: 0.8, space: 118, rough: 0, milk: 0, pearl: 0.35, lamp: 0 },
};

const COLOR_SELECTOR = '[data-variant="filled"], [data-destructive], [data-tint]:not(.lg-button)';

/** The first rule that fits gives the kind. */
const KIND_RULES: [selector: string, kind: GlassKind][] = [
  ["[data-lens]", GlassKind.LENS],
  [COLOR_SELECTOR, GlassKind.JELLY],
  ['[data-variant="clear"]', GlassKind.CLEAR],
  ['[data-variant="regular"], .lg-sidebar-panel', GlassKind.PANEL],
];

const find_kind = (element: Element): GlassKind => KIND_RULES.find(([selector]) => element.matches(selector))?.[1] ?? GlassKind.CONTROL;

/** The same attribute turns off the lens of the stylesheet. The nearest one wins. */
const has_refraction = (element: Element): boolean => element.closest("[data-glisse-refraction]")?.getAttribute("data-glisse-refraction") !== "off";

/** The colour that a button or a tinted glass has in the stylesheet. */
export function read_tint(element: Element): string | undefined {
  if (!element.matches(COLOR_SELECTOR)) return undefined;
  const style = getComputedStyle(element);
  return style.getPropertyValue("--lg-tint").trim() || style.getPropertyValue("--lg-fill").trim();
}

/** Glass on glass is thinner, and the glass below it makes its light soft. */
function lay_material(material: Material, below: Material): Material {
  return {
    ...material,
    bulge: material.bulge * 0.62,
    rough: Math.max(material.rough, below.rough),
    pearl: material.pearl * 0.7,
  };
}

/** What an element is made of, and the glass below it, if there is some. */
export function read_material(element: Element, below: Material | undefined): Material {
  const material = MATERIALS[find_kind(element)];
  const laid = below ? lay_material(material, below) : material;
  return has_refraction(element) ? laid : { ...laid, bulge: 0 };
}

/** How much light of each colour is left below a piece of glass. */
export const measure_loss = ({ milk }: Material): Rgb => [1 - milk, 1 - milk, 1 - milk];
