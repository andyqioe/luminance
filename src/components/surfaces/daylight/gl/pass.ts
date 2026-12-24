import type { Program } from "./program";

/** One step of a picture. Its programs stay the same when the stage gets a new size. */
export interface Pass {
  readonly programs: Program[];
  /** Makes the textures again for a new size of the stage. */
  resize?: (size: Size) => void;
  dispose: () => void;
}

export type Size = [width: number, height: number];
