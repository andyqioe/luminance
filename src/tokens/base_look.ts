import { write_look, type Look, type Values } from "./look_css.ts";
import named_looks from "./looks.json" with { type: "json" };
import tokens from "./tokens.json" with { type: "json" };

/** Changes `tokens.json` to a look: the one that the design system has at the start. */

type Theme = "light" | "dark";
type Entry = [name: string, text: string];

/** A token can have the value of another token: `{lg-fill}`. */
const write_alias = (text: string): string => text.replace(/^\{(.+)\}$/, "var(--$1)");

const { color, type, spacing, radius, size, glass, wall, water, fluid, aura, easing } = tokens;
const number_tokens = [spacing, radius, size, glass, wall, water, fluid, aura, easing].flatMap((family) => family.tokens);

/** A colour with one value is the same in both themes. */
const plain_colors = color.tokens.flatMap(({ name, value }): Entry[] => (typeof value === "string" ? [[name, value]] : []));

const list_colors = (theme: Theme): Values =>
  Object.fromEntries(
    color.tokens.flatMap(({ name, value }): Entry[] =>
      typeof value === "string" ? [] : [[name, write_alias(value[theme])]],
    ),
  );

const fonts = Object.entries(type.families).map(([key, stack]): Entry => [`font-${key}`, stack]);
/** A `font` in CSS has no place for the space between the letters, so that is a property of its own. */
const text_styles = type.groups.flatMap(({ family, styles }) =>
  styles.flatMap(({ name, fontWeight, fontSize, lineHeight, letterSpacing }): Entry[] => [
    [`type-${name}`, `${fontWeight} ${fontSize}/${lineHeight} var(--font-${family})`],
    [`tracking-${name}`, letterSpacing],
  ]),
);
const numbers = number_tokens.map(({ name, value }): Entry => [name, value]);

export const TOKEN_NAMES: string[] = [...color.tokens, ...number_tokens].map(({ name }) => name);

export const BASE_LOOK: Look = {
  all: Object.fromEntries([...plain_colors, ...numbers, ...fonts, ...text_styles]),
  light: list_colors("light"),
  dark: list_colors("dark"),
};

export interface NamedLook extends Look {
  about: string;
}

const write_aliases = (values: Values): Values => Object.fromEntries(Object.entries(values).map(([name, text]) => [name, write_alias(text)]));

/** The other looks. Each one has only the values that differ. */
export const NAMED_LOOKS: Record<string, NamedLook> = Object.fromEntries(
  Object.entries(named_looks).map(([name, { about, all, light, dark }]) => [name, { about, all, light: write_aliases(light), dark: write_aliases(dark) }]),
);

/** The text styles alone, for a page that makes the other tokens itself. */
export const write_text_styles = (): string => write_look({ all: Object.fromEntries(text_styles), light: {}, dark: {} });

/** The stylesheet of the other looks. An app selects one with its name in `data-look`. */
export const write_named_looks = (): string =>
  Object.entries(NAMED_LOOKS)
    .map(([name, look]) => `/* ${look.about} */\n${write_look(look, name)}`)
    .join("\n");
