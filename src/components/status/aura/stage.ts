import { read_color, read_numbers, type Color } from "../../../tokens/read_tokens";
import { LightField } from "./field";
import { add_light, AURA_NAMES, hold_line, listen, run_halo, run_line, type AuraLook, type Box, type Light } from "./light";

/** Paints the light of an Aura while there is some. It uses nothing when the app is idle. */

export enum AuraState {
  IDLE = "idle",
  LISTENING = "listening",
  THINKING = "thinking",
}

const VOICE_TOKENS = ["--aura-voice-1", "--aura-voice-2", "--aura-voice-3", "--aura-voice-4"];
const THOUGHT_TOKENS = ["--aura-thought-1", "--aura-thought-2", "--aura-thought-3", "--aura-thought-4"];

/** The light follows a loud voice at once, and goes back slowly. */
const RISE_S = 0.07;
const FALL_S = 0.32;
/** Less light than this does not show. */
const LEAST_PRESENCE = 0.004;
const LONGEST_FRAME_S = 0.1;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/** Goes to a target, fast at first. After this time, about a third of the way remains. */
const approach = (from: number, to: number, frame_s: number, time_s: number): number => to + (from - to) * Math.exp(-frame_s / time_s);

interface ShownLight extends Light {
  /** How far the light can go from the glass, in px. */
  extent: number;
  presence: number;
}

function read_look(root: HTMLElement): AuraLook {
  const style = getComputedStyle(root);
  const read_row = (tokens: string[]): Color[] => tokens.map((token) => read_color(style, token));
  return { numbers: read_numbers(style, "aura", AURA_NAMES), voice: read_row(VOICE_TOKENS), thought: read_row(THOUGHT_TOKENS) };
}

export class AuraStage {
  readonly #root: HTMLElement;
  readonly #canvas: HTMLCanvasElement;
  readonly #reduced = matchMedia(REDUCED_MOTION);
  /** A still light changes only when the glass or the theme does. */
  readonly #resizes = new ResizeObserver(() => this.#wake());
  readonly #themes = new MutationObserver(() => this.#wake());
  #state = AuraState.IDLE;
  #corner = 0;
  #target_level = 0;
  #level = 0;
  /** How much of each light shows, from 0 to 1. */
  #voice = 0;
  #thought = 0;
  #time_s = 0;
  #last_ms = 0;
  #frame = 0;
  #field: LightField | undefined;
  #field_key = "";

  constructor(root: HTMLElement, canvas: HTMLCanvasElement) {
    this.#root = root;
    this.#canvas = canvas;
    this.#resizes.observe(root);
    this.#themes.observe(document.documentElement, { attributes: true });
  }

  show(state: AuraState, level: number, corner: number): void {
    this.#state = state;
    this.#target_level = level;
    this.#corner = corner;
    this.#wake();
  }

  dispose(): void {
    cancelAnimationFrame(this.#frame);
    this.#frame = 0;
    this.#resizes.disconnect();
    this.#themes.disconnect();
  }

  #wake(): void {
    if (this.#frame) return;
    this.#last_ms = performance.now();
    this.#frame = requestAnimationFrame(this.#tick);
  }

  readonly #tick = (now_ms: number): void => {
    const frame_s = Math.min(LONGEST_FRAME_S, Math.max(0, now_ms - this.#last_ms) / 1000);
    this.#last_ms = now_ms;
    const look = read_look(this.#root);
    const rest = this.#move(frame_s, look.numbers.fade_time / 3);
    this.#paint(look);
    const is_running = this.#state !== AuraState.IDLE && !this.#reduced.matches;
    this.#frame = is_running || rest > LEAST_PRESENCE ? requestAnimationFrame(this.#tick) : 0;
  };

  /** Returns how far the light still is from its targets. */
  #move(frame_s: number, fade_s: number): number {
    const voice = Number(this.#state === AuraState.LISTENING);
    const thought = Number(this.#state === AuraState.THINKING);
    this.#voice = approach(this.#voice, voice, frame_s, fade_s);
    this.#thought = approach(this.#thought, thought, frame_s, fade_s);
    this.#level = approach(this.#level, this.#target_level, frame_s, this.#target_level > this.#level ? RISE_S : FALL_S);
    this.#time_s += this.#reduced.matches ? 0 : frame_s;
    return Math.abs(voice - this.#voice) + Math.abs(thought - this.#thought) + voice * Math.abs(this.#target_level - this.#level);
  }

  #list_lights({ numbers }: AuraLook): ShownLight[] {
    const { voice_size, voice_growth, voice_reach, think_size, think_halo, think_time } = numbers;
    const has_motion = !this.#reduced.matches;
    const head = this.#time_s / think_time;
    return [
      { find_spot: listen, size: voice_size, start: 0, extent: voice_size + voice_growth + voice_reach, presence: this.#voice },
      { find_spot: has_motion ? run_line : hold_line, size: think_size, start: head, extent: think_size, presence: this.#thought },
      { find_spot: run_halo, size: think_halo, start: head, extent: think_halo, presence: has_motion ? this.#thought : 0 },
    ];
  }

  #paint(look: AuraLook): void {
    const lights = this.#list_lights(look).filter(({ presence }) => presence > LEAST_PRESENCE);
    if (lights.length === 0) return this.#clear();
    const margin = Math.ceil(Math.max(...lights.map(({ extent }) => extent)));
    const box = { width: this.#root.offsetWidth, height: this.#root.offsetHeight, corner: this.#corner, margin };
    const field = this.#fit(box);
    field.clear();
    lights.forEach((light) => {
      add_light(field, box, light, { time_s: this.#time_s, level: this.#level, presence: light.presence }, look);
    });
    this.#canvas.getContext("2d")?.putImageData(field.paint(), 0, 0);
  }

  #clear(): void {
    this.#canvas.width = 0;
    this.#field = undefined;
    this.#field_key = "";
  }

  /** Makes a new sheet of light for a new size of the glass. */
  #fit({ width, height, margin }: Box): LightField {
    const [full_width, full_height] = [width + 2 * margin, height + 2 * margin];
    const field_key = [full_width, full_height].join();
    if (this.#field && field_key === this.#field_key) return this.#field;
    const field = new LightField(full_width, full_height);
    this.#field = field;
    this.#field_key = field_key;
    this.#canvas.width = field.image.width;
    this.#canvas.height = field.image.height;
    Object.assign(this.#canvas.style, { left: `${-margin}px`, top: `${-margin}px`, width: `${full_width}px`, height: `${full_height}px` });
    return field;
  }
}
