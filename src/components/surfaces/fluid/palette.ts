import { read_color, type Color } from "../../../tokens/read_tokens";
import type { Palette } from "./light";

/** Reads the colours of the water from the tokens. */

/** What decides the colour of a drop: the kind of button on it. */
const TINT_TOKENS: [selector: string, token: string][] = [
  ['[data-variant="filled"]', "--button-fill"],
  ["[data-destructive]", "--lg-destructive"],
  ["*", "--lg-field-glass"],
];

export function read_tint(child: Element): Color {
  const token = TINT_TOKENS.find(([selector]) => child.matches(selector))?.[1] ?? "--lg-field-glass";
  return read_color(getComputedStyle(child), token);
}

export function read_palette(root: Element): Palette {
  const style = getComputedStyle(root);
  return {
    warm: read_color(style, "--light-peach"),
    warm_deep: read_color(style, "--light-rose"),
    cool: read_color(style, "--light-sky"),
    cool_deep: read_color(style, "--light-aqua"),
    glint: read_color(style, "--fluid_glint"),
    sun: read_color(style, "--light-sun"),
    strength: parseFloat(style.getPropertyValue("--edge_strength")) || 1,
  };
}
