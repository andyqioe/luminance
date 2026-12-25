import type { Color } from "../../../tokens/read_tokens";

/**
 * A sheet of light with real numbers. Many weak glows add up without a pattern, which a canvas with whole numbers cannot do.
 * It has one point for some px of the page, because light is soft, and the browser makes the picture larger.
 */

export const PITCH_PX = 2;

/** The falloff of a glow, from its middle to its border. It ends flat, so no border shows. The places are squares of the distance. */
const BELL_STEPS = 256;
const BELL = Float32Array.from({ length: BELL_STEPS + 1 }, (_, index) => {
  const square = index / BELL_STEPS;
  return (1 - square) ** 2 * Math.exp(-2.2 * square);
});

/** A weaker glow does not show. */
const LEAST_STRENGTH = 0.001;

export interface Glow {
  x: number;
  y: number;
  /** From the middle to the border, in px. */
  size: number;
  color: Color;
  /** How much of the page the middle covers, from 0 to 1. */
  strength: number;
}

export class LightField {
  readonly image: ImageData;
  /** Red, green, blue and alpha of each point. The colours are already multiplied by alpha. */
  readonly #points: Float32Array;

  /** Takes the size of the sheet in px. */
  constructor(width: number, height: number) {
    this.image = new ImageData(Math.ceil(width / PITCH_PX), Math.ceil(height / PITCH_PX));
    this.#points = new Float32Array(this.image.data.length);
  }

  clear(): void {
    this.#points.fill(0);
  }

  add({ x, y, size, color, strength }: Glow): void {
    if (strength < LEAST_STRENGTH) return;
    const { width, height } = this.image;
    const reach = size / PITCH_PX;
    const [middle_column, middle_row] = [x / PITCH_PX - 0.5, y / PITCH_PX - 0.5];
    const first_row = Math.max(0, Math.ceil(middle_row - reach));
    const last_row = Math.min(height - 1, Math.floor(middle_row + reach));
    const first_column = Math.max(0, Math.ceil(middle_column - reach));
    const last_column = Math.min(width - 1, Math.floor(middle_column + reach));
    const light = [color[0] * strength, color[1] * strength, color[2] * strength, 255 * strength] as const;
    const scale = BELL_STEPS / reach ** 2;
    for (let row = first_row; row <= last_row; row += 1) {
      const down = (row - middle_row) ** 2;
      for (let column = first_column; column <= last_column; column += 1) {
        const share = BELL[Math.round(((column - middle_column) ** 2 + down) * scale)] ?? 0;
        this.#add_point((row * width + column) * 4, light, share);
      }
    }
  }

  #add_point(offset: number, light: readonly [number, number, number, number], share: number): void {
    const points = this.#points;
    points[offset] = (points[offset] ?? 0) + light[0] * share;
    points[offset + 1] = (points[offset + 1] ?? 0) + light[1] * share;
    points[offset + 2] = (points[offset + 2] ?? 0) + light[2] * share;
    points[offset + 3] = (points[offset + 3] ?? 0) + light[3] * share;
  }

  /** Changes the light to a picture. The first light covers most, and more light covers less and less of what remains. */
  paint(): ImageData {
    const { data } = this.image;
    const points = this.#points;
    data.fill(0);
    for (let offset = 0; offset < data.length; offset += 4) {
      const alpha = points[offset + 3] ?? 0;
      if (alpha === 0) continue;
      const scale = 255 / alpha;
      data[offset] = (points[offset] ?? 0) * scale;
      data[offset + 1] = (points[offset + 1] ?? 0) * scale;
      data[offset + 2] = (points[offset + 2] ?? 0) * scale;
      data[offset + 3] = (1 - Math.exp(-alpha / 255)) * 255;
    }
    return this.image;
  }
}
