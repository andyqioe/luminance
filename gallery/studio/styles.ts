import type { Values } from "../../src/tokens/look_css";

let applied_names: string[] = [];

/** Gives the page the look and the changed tokens of a design. The other tokens get their usual values again. */
export function apply_design(look: string, properties: Values): void {
  const root = document.documentElement;
  root.setAttribute("data-look", look);
  applied_names.filter((name) => !(name in properties)).forEach((name) => root.style.removeProperty(`--${name}`));
  Object.entries(properties).forEach(([name, text]) => root.style.setProperty(`--${name}`, text));
  applied_names = Object.keys(properties);
}
