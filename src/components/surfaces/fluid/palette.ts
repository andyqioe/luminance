import { parse_color, type Color } from "../../../shared/color";
import type { Palette } from "./light";

/** Reads the colours of the water from the tokens. */

/** What decides the colour of a drop: the kind of button on it. */
const TINT_TOKENS: [selector: string, token: string][] = [
  ['[data-variant="filled"]', "--lg-fill"],
  ["[data-destructive]", "--lg-destructive"],
  ["*", "--lg-field-glass"],
];

export function read_tint(child: Element): Color {
  const token = TINT_TOKENS.find(([selector]) => child.matches(selector))?.[1] ?? "--lg-field-glass";
  return parse_color(getComputedStyle(child).getPropertyValue(token).trim());
}

export function read_palette(root: Element): Palette {
  const style = getComputedStyle(root);
  const read_color = (token: string): Color => parse_color(style.getPropertyValue(token).trim());
  return {
    warm: read_color("--light-peach"),
    warm_deep: read_color("--light-rose"),
    cool: read_color("--light-sky"),
    cool_deep: read_color("--light-aqua"),
    glint: read_color("--fluid_glint"),
    sun: read_color("--light-sun"),
    strength: parseFloat(style.getPropertyValue("--edge_strength")) || 1,
  };
}
