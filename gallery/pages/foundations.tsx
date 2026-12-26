import type { CSSProperties, ReactElement } from "react";
import { capitalize } from "../../design/catalog";
import tokens from "../../src/tokens/tokens.json";
import type { Theme } from "../studio/control";
import { find_text, type Design } from "../studio/design";
import { TokenList, type TokenRow } from "./token_list";

/** The tokens, with the values that they have in the design of the person. */

export interface FoundationProps {
  design: Design;
  theme: Theme;
}

interface Token {
  name: string;
  usage: string;
}

const css_value = (name: string): string => `var(--${name})`;

const COLOR_GROUPS: { title: string; pattern: RegExp }[] = [
  { title: "Wall", pattern: /^daylight_/ },
  { title: "Aura", pattern: /^aura_/ },
  { title: "Edge of the glass", pattern: /^light-/ },
  { title: "Text, actions and glass", pattern: /./ },
];

const find_group = (name: string): string => COLOR_GROUPS.find(({ pattern }) => pattern.test(name))?.title ?? "";

export function ColorPage({ design, theme }: FoundationProps): ReactElement {
  const make_row = ({ name, value, usage }: (typeof tokens.color.tokens)[number]): TokenRow => ({
    name,
    usage,
    text: find_text(design, { place: typeof value === "string" ? "all" : theme, name }),
    sample: <span className="token_color" style={{ background: css_value(name) }} />,
  });
  return (
    <>
      {COLOR_GROUPS.map(({ title }) => (
        <TokenList key={title} title={title} rows={tokens.color.tokens.filter(({ name }) => find_group(name) === title).map(make_row)} />
      ))}
    </>
  );
}

const SAMPLE_TEXT = "Light on the water";

export function TypePage({ design }: FoundationProps): ReactElement {
  const find_value = (name: string): string => find_text(design, { place: "all", name });
  return (
    <>
      {tokens.type.groups.map(({ name: title, styles }) => (
        <TokenList
          key={title}
          title={title}
          rows={styles.map(({ name, usage }) => ({
            name: `type-${name}`,
            usage,
            text: `${find_value(`type-${name}`).replace(/ var.*/, "")}, ${find_value(`tracking-${name}`)}`,
            sample: (
              <span className="token_type" style={{ font: css_value(`type-${name}`), letterSpacing: css_value(`tracking-${name}`) }}>
                {SAMPLE_TEXT}
              </span>
            ),
          }))}
        />
      ))}
    </>
  );
}

/** Each one shows a token of its family as a shape. The large sizes are too wide for the list, so they are 8 times smaller. */
const show_space = (name: string): CSSProperties => ({ width: css_value(name) });
const show_corner = (name: string): CSSProperties => ({ borderRadius: css_value(name), height: 88 });
const show_size = (name: string): CSSProperties => ({ width: `calc(${css_value(name)} / 8)` });

export function SpacePage({ design }: FoundationProps): ReactElement {
  const make_rows = (family: Token[], find_style: (name: string) => CSSProperties): TokenRow[] =>
    family.map(({ name, usage }) => ({
      name,
      usage,
      text: find_text(design, { place: "all", name }),
      sample: (
        <span className="token_shape">
          <span style={find_style(name)} />
        </span>
      ),
    }));
  return (
    <>
      <TokenList title="Space" rows={make_rows(tokens.spacing.tokens, show_space)} />
      <TokenList title="Corners" rows={make_rows(tokens.radius.tokens, show_corner)} />
      <TokenList title="Sizes" rows={make_rows(tokens.size.tokens, show_size)} />
    </>
  );
}

const NUMBER_FAMILIES = Object.entries({
  wall: tokens.wall,
  water: tokens.water,
  glass: tokens.glass,
  fluid: tokens.fluid,
  aura: tokens.aura,
  easing: tokens.easing,
});

export function NumberPage({ design }: FoundationProps): ReactElement {
  return (
    <>
      {NUMBER_FAMILIES.map(([family, list]) => (
        <TokenList
          key={family}
          title={capitalize(family)}
          rows={list.tokens.map(({ name, usage }) => ({ name, usage, text: find_text(design, { place: "all", name }) }))}
        />
      ))}
    </>
  );
}
