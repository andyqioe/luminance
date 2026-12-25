import { trace_edge } from "./contour";
import { aim_drop, bud_drop, drop_energy, kick_drop, make_drop, measure_gap, settle_drop, shift_drop, step_drop, type Box, type Drop, type Point } from "./drop";
import { fill_field, make_field, type Field } from "./field";
import { make_paint, paint_water, RIPPLE_LIFE_S, type Color, type Paint, type Palette, type Ripple } from "./light";
import { FLUID_NUMBERS, type FluidNumbers } from "./numbers";
import { read_palette, read_tint } from "./palette";

/** The elements that the water uses. React makes them. */
export interface StageNodes {
  root: HTMLElement;
  body: HTMLElement;
  light: HTMLCanvasElement;
  shadow: HTMLCanvasElement;
  maps: SVGFEImageElement;
}

interface Pull {
  holder: HTMLElement;
  start: Point;
  offset: Point;
}

/** The water can go this far outside the element, in px. */
export const SPILL_PX = 80;
const PITCH_PX = 3;
const STEP_S = 1 / 240;
const LONGEST_FRAME_S = 1 / 24;
const REST_ENERGY = 0.12;
const JOIN_KICK = 210;
const PRESS_KICK = 260;
const DRAG_START_PX = 6;
/** Red light bends less than green light, and blue light bends more. */
const COLOR_SHARES = [-1, 0, 1];
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const list_pairs = (drops: Drop[]): [Drop, Drop][] => drops.flatMap((a, index) => drops.slice(index + 1).map((b): [Drop, Drop] => [a, b]));

/** The glass of a child. A wrapper can be between the drop and the glass. */
const find_surface = (holder: HTMLElement): Element | null => holder.querySelector(".lg-glass") ?? holder.firstElementChild;

/** The stylesheet can change each number of the water. */
function read_numbers(root: Element): FluidNumbers {
  const style = getComputedStyle(root);
  const read_number = ([name, usual]: [string, number]): [string, number] => {
    const number = parseFloat(style.getPropertyValue(`--fluid_${name}`));
    return [name, Number.isNaN(number) ? usual : number];
  };
  return Object.fromEntries(Object.entries(FLUID_NUMBERS).map(read_number)) as FluidNumbers;
}

/** A pull gets harder with distance, as a skin of water does. */
function soften_pull({ x, y }: Point, pull: number): Point {
  const length = Math.hypot(x, y) || 1;
  const reach = pull * (1 - Math.exp(-length / pull));
  return { x: (x / length) * reach, y: (y / length) * reach };
}

/** Moves the drops and paints them. It works only while something moves. */
export class FluidStage {
  readonly #nodes: StageNodes;
  readonly #drops = new Map<HTMLElement, Drop>();
  readonly #tints = new Map<Drop, Color>();
  readonly #homes = new Map<Drop, Box>();
  readonly #resizes = new ResizeObserver(() => this.sync());
  readonly #themes = new MutationObserver(() => this.sync());
  readonly #reduced = matchMedia(REDUCED_MOTION);
  #leaving = new Map<Drop, Drop>();
  #joined = new Map<Drop, Set<Drop>>();
  #ripples: Ripple[] = [];
  #field: Field = make_field(1, 1, PITCH_PX);
  #paint: Paint = make_paint(this.#field);
  #palette: Palette;
  #numbers: FluidNumbers;
  #place: Point | undefined;
  #pull: Pull | undefined;
  #is_dragged = false;
  /** The first children are in their places at the start. Only later children come out of a drop. */
  #is_started = false;
  #frame = 0;
  #last_ms = 0;

  constructor(nodes: StageNodes) {
    this.#nodes = nodes;
    this.#palette = read_palette(nodes.root);
    this.#numbers = read_numbers(nodes.root);
    this.#resizes.observe(nodes.root);
    this.#themes.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"], subtree: true });
    nodes.root.addEventListener("pointerdown", this.#press);
    nodes.root.addEventListener("click", this.#filter_click, { capture: true });
  }

  /** Reads where the children are now, and lets the water flow there. */
  sync(): void {
    const { root } = this.#nodes;
    this.#palette = read_palette(root);
    this.#numbers = read_numbers(root);
    this.#fit_canvas();
    this.#fit_bend();
    this.#hold_place();
    const holders = [...root.querySelectorAll<HTMLElement>(":scope > .fluid_drop")];
    this.#release_drops(holders);
    holders.forEach((holder) => this.#place_drop(holder));
    this.#is_started = true;
    this.#wake();
  }

  dispose(): void {
    cancelAnimationFrame(this.#frame);
    this.#resizes.disconnect();
    this.#themes.disconnect();
    this.#end_pull();
    this.#nodes.root.removeEventListener("pointerdown", this.#press);
    this.#nodes.root.removeEventListener("click", this.#filter_click, { capture: true });
  }

  #fit_canvas(): void {
    const { root, light, shadow, maps } = this.#nodes;
    const width = root.offsetWidth + SPILL_PX * 2;
    const height = root.offsetHeight + SPILL_PX * 2;
    if (shadow.width === width && shadow.height === height) return;
    this.#field = make_field(width, height, PITCH_PX);
    this.#paint = make_paint(this.#field);
    light.width = this.#field.columns;
    light.height = this.#field.rows;
    shadow.width = width;
    shadow.height = height;
    maps.setAttribute("width", String(this.#field.columns * PITCH_PX));
    maps.setAttribute("height", String(this.#field.rows * PITCH_PX));
  }

  /** Each colour of the light has its own map in the filter. */
  #fit_bend(): void {
    const { bend, dispersion } = this.#numbers;
    const maps = this.#nodes.maps.parentElement?.querySelectorAll("feDisplacementMap") ?? [];
    maps.forEach((map, index) => map.setAttribute("scale", String(2 * bend * (1 + (COLOR_SHARES[index] ?? 0) * dispersion))));
  }

  /** When the element itself moves in its parent, the drops stay where they were on the page, and then flow. */
  #hold_place(): void {
    const { offsetLeft: x, offsetTop: y } = this.#nodes.root;
    const last_place = this.#place ?? { x, y };
    this.#place = { x, y };
    this.#list_drops().forEach((drop) => shift_drop(drop, { x: last_place.x - x, y: last_place.y - y }));
  }

  /** Children that went away flow back into the nearest drop. */
  #release_drops(holders: HTMLElement[]): void {
    const gone = [...this.#drops].filter(([holder]) => !holders.includes(holder));
    gone.forEach(([holder]) => this.#drops.delete(holder));
    for (const [, drop] of gone) {
      const nearest = this.#find_nearest(drop);
      if (nearest) this.#leaving.set(drop, nearest);
      if (!nearest) this.#forget_drop(drop);
    }
  }

  #place_drop(holder: HTMLElement): void {
    const surface = find_surface(holder);
    if (!surface) return;
    const box: Box = {
      x: holder.offsetLeft + holder.offsetWidth / 2 + SPILL_PX,
      y: holder.offsetTop + holder.offsetHeight / 2 + SPILL_PX,
      width: holder.offsetWidth,
      height: holder.offsetHeight,
    };
    const corner = parseFloat(getComputedStyle(surface).borderTopLeftRadius) || 0;
    const drop = this.#drops.get(holder) ?? this.#make_child(box, corner);
    drop.corner = corner;
    aim_drop(drop, box);
    this.#drops.set(holder, drop);
    this.#homes.set(drop, box);
    this.#tints.set(drop, read_tint(surface));
  }

  #make_child(box: Box, corner: number): Drop {
    const drop = make_drop(box, corner);
    const parent = this.#is_started ? this.#find_nearest(drop) : undefined;
    return parent ? bud_drop(parent, box, corner) : drop;
  }

  #find_nearest(drop: Drop): Drop | undefined {
    const others = [...this.#drops.values()].filter((other) => other !== drop && this.#homes.has(other));
    return others.sort((a, b) => measure_gap(drop, a) - measure_gap(drop, b))[0];
  }

  #forget_drop(drop: Drop): void {
    this.#leaving.delete(drop);
    this.#tints.delete(drop);
    this.#homes.delete(drop);
    this.#joined.delete(drop);
  }

  #list_drops(): Drop[] {
    return [...this.#drops.values(), ...this.#leaving.keys()];
  }

  readonly #press = (event: PointerEvent): void => {
    const holder = event.target instanceof Element ? event.target.closest<HTMLElement>(".fluid_drop") : null;
    const drop = holder && this.#drops.get(holder);
    if (!drop || event.button !== 0) return;

    const bounds = this.#nodes.root.getBoundingClientRect();
    const point = { x: event.clientX - bounds.left + SPILL_PX, y: event.clientY - bounds.top + SPILL_PX };
    this.#ripples.push({ ...point, age_s: 0 });
    kick_drop(drop, Math.atan2(point.y - drop.y.position, point.x - drop.x.position), -PRESS_KICK * this.#numbers.kick);
    this.#pull = { holder, start: { x: event.clientX, y: event.clientY }, offset: { x: 0, y: 0 } };
    this.#is_dragged = false;
    addEventListener("pointermove", this.#move_pull);
    addEventListener("pointerup", this.#end_pull);
    addEventListener("pointercancel", this.#end_pull);
    this.#wake();
  };

  readonly #move_pull = (event: PointerEvent): void => {
    if (!this.#pull) return;
    const { holder, start } = this.#pull;
    this.#pull.offset = { x: event.clientX - start.x, y: event.clientY - start.y };
    this.#is_dragged ||= Math.hypot(this.#pull.offset.x, this.#pull.offset.y) > DRAG_START_PX;
    if (this.#is_dragged) this.#aim_pull(holder, soften_pull(this.#pull.offset, this.#numbers.pull));
  };

  readonly #end_pull = (): void => {
    removeEventListener("pointermove", this.#move_pull);
    removeEventListener("pointerup", this.#end_pull);
    removeEventListener("pointercancel", this.#end_pull);
    if (this.#pull) this.#aim_pull(this.#pull.holder, { x: 0, y: 0 });
    this.#pull = undefined;
    // The click of this pull comes before the timer. A later click must work.
    setTimeout(() => (this.#is_dragged = false));
  };

  /** A pull that ends on a button must not press that button. */
  readonly #filter_click = (event: MouseEvent): void => {
    if (!this.#is_dragged) return;
    event.preventDefault();
    event.stopPropagation();
  };

  #aim_pull(holder: HTMLElement, offset: Point): void {
    const drop = this.#drops.get(holder);
    const home = drop && this.#homes.get(drop);
    if (!home) return;
    aim_drop(drop, { ...home, x: home.x + offset.x, y: home.y + offset.y });
    this.#wake();
  }

  #wake(): void {
    if (this.#frame !== 0) return;
    this.#last_ms = performance.now();
    this.#frame = requestAnimationFrame(this.#tick);
  }

  readonly #tick = (now_ms: number): void => {
    const elapsed_s = Math.min(LONGEST_FRAME_S, Math.max(STEP_S, (now_ms - this.#last_ms) / 1000));
    this.#last_ms = now_ms;
    if (this.#reduced.matches) this.#settle();
    if (!this.#reduced.matches) this.#advance(elapsed_s);
    this.#draw();
    this.#frame = this.#is_moving() ? requestAnimationFrame(this.#tick) : 0;
  };

  #settle(): void {
    [...this.#leaving.keys()].forEach((drop) => this.#forget_drop(drop));
    this.#ripples = [];
    this.#list_drops().forEach(settle_drop);
  }

  #is_moving(): boolean {
    const is_wet = this.#ripples.length > 0 || this.#leaving.size > 0;
    return is_wet || this.#list_drops().some((drop) => drop_energy(drop) > REST_ENERGY);
  }

  #advance(elapsed_s: number): void {
    for (const [drop, parent] of this.#leaving) {
      aim_drop(drop, { x: parent.x.position, y: parent.y.position, width: 2, height: 2 });
      if (drop.width.position < 8 && drop.height.position < 8) this.#forget_drop(drop);
    }
    const drops = this.#list_drops();
    for (let left_s = elapsed_s; left_s > 0; left_s -= STEP_S) drops.forEach((drop) => step_drop(drop, STEP_S, this.#numbers));
    list_pairs(drops).forEach(([a, b]) => this.#watch_neck(a, b));
    this.#ripples = this.#ripples.map((ripple) => ({ ...ripple, age_s: ripple.age_s + elapsed_s })).filter(({ age_s }) => age_s < RIPPLE_LIFE_S);
  }

  /** When a neck breaks or closes, its pull goes into the two drops, and they shake. */
  #watch_neck(a: Drop, b: Drop): void {
    const partners = this.#joined.get(a) ?? new Set<Drop>();
    const is_joined = measure_gap(a, b) < this.#numbers.neck / 2;
    if (is_joined === partners.has(b)) return;

    if (is_joined) partners.add(b);
    if (!is_joined) partners.delete(b);
    this.#joined.set(a, partners);
    const angle = Math.atan2(b.y.position - a.y.position, b.x.position - a.x.position);
    const speed = (is_joined ? JOIN_KICK : -JOIN_KICK) * this.#numbers.kick;
    kick_drop(a, angle, speed);
    kick_drop(b, angle + Math.PI, speed);
  }

  #draw(): void {
    const { body, light, maps } = this.#nodes;
    const drops = this.#list_drops();
    fill_field(this.#field, drops, this.#numbers);
    const edge = trace_edge(this.#field);
    body.style.clipPath = `path("${edge}")`;
    this.#move_children();
    this.#draw_shadow(edge);

    const tints = drops.map((drop): Color => this.#tints.get(drop) ?? [0, 0, 0, 0]);
    paint_water(this.#field, this.#paint, tints, this.#ripples, this.#palette, this.#numbers);
    const context = light.getContext("2d", { willReadFrequently: true });
    if (!context) return;
    context.putImageData(this.#paint.map, 0, 0);
    maps.setAttribute("href", light.toDataURL());
    context.putImageData(this.#paint.light, 0, 0);
  }

  /** The content of a child stays on its drop. */
  #move_children(): void {
    for (const [holder, drop] of this.#drops) {
      const home = this.#homes.get(drop);
      if (!home) continue;
      const growth = Math.min(1, drop.width.position / home.width);
      holder.style.transform = `translate(${drop.x.position - home.x}px, ${drop.y.position - home.y}px) scale(${growth})`;
      holder.style.opacity = String(Math.max(0, growth * 2.5 - 1.5));
    }
  }

  #draw_shadow(edge: string): void {
    const { shadow, root } = this.#nodes;
    const context = shadow.getContext("2d");
    if (!context) return;
    const outline = new Path2D(edge);
    context.clearRect(0, 0, shadow.width, shadow.height);
    context.shadowColor = getComputedStyle(root).getPropertyValue("--lg-shadow");
    context.shadowBlur = this.#numbers.shadow_blur;
    context.shadowOffsetY = this.#numbers.shadow_drop;
    context.fill(outline);
    context.shadowColor = "transparent";
    context.globalCompositeOperation = "destination-out";
    context.fill(outline);
    context.globalCompositeOperation = "source-over";
  }
}
