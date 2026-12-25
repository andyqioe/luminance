/** A look is a set of values for tokens. Here it becomes a stylesheet. */

export type Values = Record<string, string>;

export interface Look {
  /** Values that are the same in both themes. */
  all: Values;
  light: Values;
  dark: Values;
}

function write_rule(selector: string, values: Values): string {
  const lines = Object.entries(values).map(([name, text]) => `  --${name}: ${text};\n`);
  return lines.length > 0 ? `${selector} {\n${lines.join("")}}\n` : "";
}

const indent = (rule: string): string => rule.replace(/^(?=.)/gm, "  ");

/** The selectors of a look for the full page, in the order of the values: all, light, dark, and dark because of the system. */
const PAGE_SELECTORS = [
  // Glisse gives each element with a theme its own values, so the tokens must be there too.
  ":root,\n[data-theme]",
  ':root,\n[data-theme="light"]',
  '[data-theme="dark"]',
  ':root:not([data-theme="light"])',
] as const;

/** A look with a name is for the element with that name in `data-look`: `<html>`, or a part of the page. */
const name_selectors = (own: string) =>
  [
    own,
    own,
    `[data-theme="dark"]${own},\n[data-theme="dark"] ${own}`,
    `:root:not([data-theme="light"])${own},\n:root:not([data-theme="light"]) ${own}`,
  ] as const;

export function write_look({ all, light, dark }: Look, name?: string): string {
  const [all_selector, light_selector, dark_selector, system_selector] = name ? name_selectors(`[data-look="${name}"]`) : PAGE_SELECTORS;
  const system_rule = write_rule(system_selector, dark);
  return [
    write_rule(all_selector, all),
    write_rule(light_selector, light),
    write_rule(dark_selector, dark),
    system_rule && `@media (prefers-color-scheme: dark) {\n${indent(system_rule)}}\n`,
  ]
    .filter(Boolean)
    .join("\n");
}
