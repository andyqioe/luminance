import type { Program } from "./program";

/** One step of a picture. Its programs stay the same when the stage gets a new size. */
export interface Pass {
  readonly programs: Program[];
  /** Frees the textures. A pass that paints on the screen has none. */
  dispose?: () => void;
}

export type Size = [width: number, height: number];
