import type { Color, Palette } from "./light";

/** Reads the colours of the water from the tokens. */

/** What decides the colour of a drop: the kind of button on it. */
const TINT_TOKENS: [selector: string, token: string][] = [
  ['[data-variant="filled"]', "--button-fill"],
  ["[data-destructive]", "--lg-destructive"],
  ["*", "--lg-field-glass"],
];

const known_colors = new Map<string, Color>();

/** Lets the browser read a CSS colour, because a token can have any format. */
function parse_color(text: string): Color {
  const known = known_colors.get(text);
  if (known) return known;
  const pixel = new OffscreenCanvas(1, 1).getContext("2d");
  if (!pixel) throw new Error("This browser has no 2D canvas.");
  pixel.fillStyle = text;
  pixel.fillRect(0, 0, 1, 1);
  const [red = 0, green = 0, blue = 0, alpha = 0] = pixel.getImageData(0, 0, 1, 1).data;
  const color: Color = [red, green, blue, alpha / 255];
  known_colors.set(text, color);
  return color;
}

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
