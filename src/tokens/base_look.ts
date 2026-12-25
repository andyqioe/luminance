import { write_look, type Look, type Values } from "./look_css.ts";
import named_looks from "./looks.json" with { type: "json" };
import tokens from "./tokens.json" with { type: "json" };

/** Changes `tokens.json` to a look: the one that the design system has at the start. */

type Theme = "light" | "dark";
type Entry = [name: string, text: string];

const ALIAS_PATTERN = /^\{(.+)\}$/;

const { color, type, spacing, radius, size, glass, wall, water, fluid, aura, easing } = tokens;
const number_tokens = [spacing, radius, size, glass, wall, water, fluid, aura, easing].flatMap((family) => family.tokens);

/** A colour with one value is the same in both themes. */
const plain_colors = color.tokens.flatMap(({ name, value }): Entry[] => (typeof value === "string" ? [[name, value]] : []));

const list_colors = (theme: Theme): Values =>
  Object.fromEntries(
    color.tokens.flatMap(({ name, value }): Entry[] =>
      typeof value === "string" ? [] : [[name, value[theme].replace(ALIAS_PATTERN, "var(--$1)")]],
    ),
  );

const fonts = Object.entries(type.families).map(([key, stack]): Entry => [`font-${key}`, stack]);
const text_styles = type.groups.flatMap(({ family, styles }) =>
  styles.map(({ name, fontWeight, fontSize, lineHeight }): Entry => [`type-${name}`, `${fontWeight} ${fontSize}/${lineHeight} var(--font-${family})`]),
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

/** The other looks. Each one has only the values that differ. */
export const NAMED_LOOKS: Record<string, NamedLook> = named_looks;

/** The stylesheet of the other looks. An app selects one with its name in `data-look`. */
export const write_named_looks = (): string =>
  Object.entries(NAMED_LOOKS)
    .map(([name, look]) => `/* ${look.about} */\n${write_look(look, name)}`)
    .join("\n");
