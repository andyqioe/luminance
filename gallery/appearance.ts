import { useEffect, useState, useSyncExternalStore } from "react";
import type { Theme } from "./studio/control";

export enum Appearance {
  SYSTEM = "system",
  LIGHT = "light",
  DARK = "dark",
}

export const APPEARANCE_ITEMS = [
  { value: Appearance.SYSTEM, label: "System" },
  { value: Appearance.LIGHT, label: "Light" },
  { value: Appearance.DARK, label: "Dark" },
];

const THEME_ATTRIBUTE = "data-theme";
const THEMES: Theme[] = ["light", "dark"];

const is_appearance = (text: string): text is Appearance => APPEARANCE_ITEMS.some(({ value }) => value === text);

function parse_appearance(text: string): Appearance {
  if (!is_appearance(text)) throw new Error(`Unknown appearance: ${text}`);
  return text;
}

/** A page around the gallery can select a theme before the gallery starts. */
const FIRST_THEME = document.documentElement.getAttribute(THEME_ATTRIBUTE);

function apply_appearance(appearance: Appearance): void {
  const root = document.documentElement;
  const theme = appearance === Appearance.SYSTEM ? FIRST_THEME : appearance;
  if (!theme) {
    root.removeAttribute(THEME_ATTRIBUTE);
    return;
  }
  root.setAttribute(THEME_ATTRIBUTE, theme);
}

/** Keeps the appearance of the page. The setter accepts the text that a control gives. */
export function useAppearance(): [Appearance, (text: string) => void] {
  const [appearance, set_appearance] = useState(Appearance.SYSTEM);
  useEffect(() => apply_appearance(appearance), [appearance]);
  return [appearance, (text) => set_appearance(parse_appearance(text))];
}

const dark_query = matchMedia("(prefers-color-scheme: dark)");

function watch_theme(on_change: () => void): () => void {
  const themes = new MutationObserver(on_change);
  themes.observe(document.documentElement, { attributeFilter: [THEME_ATTRIBUTE] });
  dark_query.addEventListener("change", on_change);
  return () => {
    themes.disconnect();
    dark_query.removeEventListener("change", on_change);
  };
}

/** Without a theme on the page, the system selects it. */
function read_theme(): Theme {
  const text = document.documentElement.getAttribute(THEME_ATTRIBUTE);
  return THEMES.find((theme) => theme === text) ?? (dark_query.matches ? "dark" : "light");
}

/** The theme that the page shows now. */
export const useTheme = (): Theme => useSyncExternalStore(watch_theme, read_theme);
