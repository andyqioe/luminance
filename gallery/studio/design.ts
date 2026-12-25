import { BASE_LOOK, NAMED_LOOKS } from "../../src/tokens/base_look";
import { write_look, type Look, type Values } from "../../src/tokens/look_css";
import type { Control, Part, Theme, TokenPlace } from "./control";

/** A design is one of the looks, with the tokens that a person changed. Each look keeps its own changes. */
export interface Design {
  look: string;
  changes: Record<string, Look>;
}

const FIRST_NAME = "sunset";
export const LOOK_NAMES = [FIRST_NAME, ...Object.keys(NAMED_LOOKS)];

export const FIRST_DESIGN: Design = { look: FIRST_NAME, changes: {} };
const NO_CHANGES: Look = { all: {}, light: {}, dark: {} };
const ALIAS_PATTERN = /^var\(--([\w-]+)\)$/;

const find_changes = ({ look, changes }: Design): Look => changes[look] ?? NO_CHANGES;

export const has_changes = (design: Design): boolean => Object.values(find_changes(design)).some((values: Values) => Object.keys(values).length > 0);

/** The text of a token before a person changed it. */
const find_usual = (look: string, { place, name }: TokenPlace): string => NAMED_LOOKS[look]?.[place][name] ?? BASE_LOOK[place][name] ?? "";

const find_raw = (design: Design, token: TokenPlace): string =>
  find_changes(design)[token.place][token.name] ?? find_usual(design.look, token);

/** The text of a token now. A token can have the value of another token. */
export function find_text(design: Design, token: TokenPlace): string {
  const text = find_raw(design, token);
  const [, alias] = ALIAS_PATTERN.exec(text) ?? [];
  return alias ? find_text(design, { place: token.place, name: alias }) : text;
}

/** A token that has its usual text again is not a change. */
function change_text(design: Design, { place, name }: TokenPlace, text: string): Design {
  const { look, changes } = design;
  const own = find_changes(design);
  const values = { ...own[place], [name]: text };
  if (text === find_usual(look, { place, name })) delete values[name];
  return { look, changes: { ...changes, [look]: { ...own, [place]: values } } };
}

export const read_part = <Value>(design: Design, part: Part<Value>, theme: Theme): Value => part.read(find_text(design, part.find_token(theme)));

export function change_part<Value>(design: Design, part: Part<Value>, theme: Theme, value: Value): Design {
  const token = part.find_token(theme);
  return change_text(design, token, part.write(find_text(design, token), value));
}

const without_changes = ({ look, changes }: Design): Design => ({ look, changes: { ...changes, [look]: NO_CHANGES } });

/** Compares only one part of the token, because another control can change the rest of it. */
function is_part_changed<Value>(design: Design, part: Part<Value> | undefined, theme: Theme): boolean {
  if (!part) return false;
  const { place, name } = part.find_token(theme);
  const has_change = name in find_changes(design)[place];
  return has_change && read_part(design, part, theme) !== read_part(without_changes(design), part, theme);
}

export const is_changed = (design: Design, control: Control, theme: Theme): boolean =>
  is_part_changed(design, control, theme) || is_part_changed(design, control.swatch, theme);

/** When the usual text has another form, such as `var(--lg-fill)`, the token gets that text back as soon as all its parts are usual. */
function restore_text(design: Design, token: TokenPlace): Design {
  const usual = find_usual(design.look, token);
  const is_usual = find_text(design, token) === find_text(without_changes(design), token);
  return is_usual ? change_text(design, token, usual) : design;
}

function reset_part<Value>(design: Design, part: Part<Value> | undefined, theme: Theme): Design {
  if (!part) return design;
  const usual = read_part(without_changes(design), part, theme);
  return restore_text(change_part(design, part, theme, usual), part.find_token(theme));
}

/** The control has its usual number and its usual colour again. */
export const reset_control = (design: Design, control: Control, theme: Theme): Design =>
  reset_part(reset_part(design, control, theme), control.swatch, theme);

/** Shows the look as it was before the changes. */
export const reset_design = without_changes;

/** The tokens that differ from the stylesheet, for one theme. */
export function list_properties(design: Design, theme: Theme): Values {
  const { all, light, dark } = find_changes(design);
  const themed: Record<Theme, Values> = { light, dark };
  return { ...all, ...themed[theme] };
}

/** The design as a stylesheet for an app. It has the values of the look, and the changes over them. */
export function write_design(design: Design): string {
  const named: Look = NAMED_LOOKS[design.look] ?? NO_CHANGES;
  const own = find_changes(design);
  const merge = (place: keyof Look): Values => ({ ...named[place], ...own[place] });
  const rules = write_look({ all: merge("all"), light: merge("light"), dark: merge("dark") });
  return `/* Made in the Luminance studio. Import this file after luminance/styles.css. */\n\n${rules || "/* All tokens have their usual values. */\n"}`;
}

/** The text can come from an older page, so the parts that are not known go away. */
export function parse_design(text: string): Design {
  const { look, changes = {} } = JSON.parse(text) as Partial<Design>;
  const known_look = LOOK_NAMES.find((name) => name === look);
  if (!known_look) return FIRST_DESIGN;
  const known_changes = Object.entries(changes).map(([name, { all = {}, light = {}, dark = {} }]) => [name, { all, light, dark }]);
  return { look: known_look, changes: Object.fromEntries(known_changes) as Record<string, Look> };
}
