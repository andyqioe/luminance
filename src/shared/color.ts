/** Red, green and blue from 0 to 255, and the opacity from 0 to 1. */
export type Color = [red: number, green: number, blue: number, alpha: number];

const known_colors = new Map<string, Color>();

/** Lets the browser read a CSS colour, because a token can have any format. */
export function parse_color(text: string): Color {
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
