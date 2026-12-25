import { read_time, type DayTime } from "luminance";
import { useEffect, useState, useSyncExternalStore } from "react";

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

const is_appearance = (text: string): text is Appearance => APPEARANCE_ITEMS.some(({ value }) => value === text);

function parse_appearance(text: string): Appearance {
  if (!is_appearance(text)) throw new Error(`Unknown appearance: ${text}`);
  return text;
}

/** A page around the gallery can select a theme before the gallery starts. */
const FIRST_THEME = document.documentElement.getAttribute("data-theme");

function apply_appearance(appearance: Appearance): void {
  const root = document.documentElement;
  const theme = appearance === Appearance.SYSTEM ? FIRST_THEME : appearance;
  if (!theme) {
    root.removeAttribute("data-theme");
    return;
  }
  root.setAttribute("data-theme", theme);
}

/** Keeps the appearance of the page. The setter accepts the text that a control gives. */
export function useAppearance(): [Appearance, (text: string) => void] {
  const [appearance, set_appearance] = useState(Appearance.SYSTEM);
  useEffect(() => apply_appearance(appearance), [appearance]);
  return [appearance, (text) => set_appearance(parse_appearance(text))];
}

function watch_theme(on_change: () => void): () => void {
  const themes = new MutationObserver(on_change);
  themes.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  const dark = matchMedia("(prefers-color-scheme: dark)");
  dark.addEventListener("change", on_change);
  return () => {
    themes.disconnect();
    dark.removeEventListener("change", on_change);
  };
}

/** The time of the day that belongs to the theme that the page shows. */
export const useDayTime = (): DayTime => useSyncExternalStore(watch_theme, () => read_time(document.documentElement));
