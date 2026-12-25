import { DaylightMood, find_lamp, find_pigments, type DaylightProps } from "luminance";
import { list_parts, Scope, type Control, type Draft, type View } from "./control";
import { CONTROLS } from "./controls";
import { enter_tint, leave_tint, map_lamp } from "./tint";

/** The numbers that a person changed. */
export interface Look {
  mood: DaylightMood;
  /** The new numbers, for each place where they are valid: for example `all`, `dusk` or `sunset_day`. */
  changes: Record<string, Record<string, number>>;
}

export const FIRST_LOOK: Look = { mood: DaylightMood.SUNSET, changes: {} };

/** The text can come from a control, or from another page. */
export const find_mood = (text?: string): DaylightMood | undefined => Object.values(DaylightMood).find((mood) => mood === text);

const PLACES: Record<Scope, (view: View) => string> = {
  [Scope.ALL]: () => "all",
  [Scope.THEME]: ({ day_time }) => day_time,
  [Scope.MOOD]: ({ mood }) => mood,
  [Scope.LIGHT]: ({ mood, day_time }) => `${mood}_${day_time}`,
};

/** Returns nothing when a person did not change this number. */
const find_change = ({ changes }: Look, { scope, id }: Control, view: View): number | undefined => changes[PLACES[scope](view)]?.[id];

export const is_changed = (look: Look, control: Control, view: View): boolean =>
  list_parts(control).some((part) => find_change(look, part, view) !== undefined);

export const has_changes = ({ changes }: Look): boolean => Object.values(changes).some((numbers) => Object.keys(numbers).length > 0);

export const read_number = (look: Look, control: Control, view: View): number => find_change(look, control, view) ?? control.find_usual(view);

export function change_number({ mood, changes }: Look, { scope, id }: Control, view: View, number: number): Look {
  const place = PLACES[scope](view);
  return { mood, changes: { ...changes, [place]: { ...changes[place], [id]: number } } };
}

/** The control has its usual number again. */
export function reset_number({ mood, changes }: Look, control: Control, view: View): Look {
  const place = PLACES[control.scope](view);
  const own_ids = list_parts(control).map(({ id }) => id);
  const others = Object.entries(changes[place] ?? {}).filter(([id]) => !own_ids.includes(id));
  return { mood, changes: { ...changes, [place]: Object.fromEntries(others) } };
}

/** Puts all changes into the props of the wall and the properties of the page. */
export function make_scene(look: Look, view: View): { wall: DaylightProps; properties: Record<string, string> } {
  const { mood, day_time } = view;
  const draft: Draft = {
    optics: {},
    strokes: {},
    pigments: find_pigments(mood),
    lamp: map_lamp(find_lamp(mood, day_time), enter_tint),
    properties: {},
  };
  for (const control of CONTROLS) {
    const number = find_change(look, control, view);
    if (number !== undefined) control.change(draft, number, view);
  }
  const { properties, lamp, ...numbers } = draft;
  return { wall: { mood, ...numbers, lamp: map_lamp(lamp, leave_tint) }, properties };
}

/** The look as text, for a person who wants to keep it or send it. */
export function write_look({ mood, changes }: Look): string {
  const used = Object.fromEntries(Object.entries(changes).filter(([, numbers]) => Object.keys(numbers).length > 0));
  return JSON.stringify({ mood, changes: used }, null, 1);
}
