import { DayTime } from "luminance";

/** Reads the values of the stylesheet, as they are before a person changes one. */

const THEMES: Record<DayTime, string> = { [DayTime.DAY]: "light", [DayTime.DUSK]: "dark" };

const watched_names = new Set<string>();
let usual_styles: Record<DayTime, Map<string, string>> | undefined;

/** Names a CSS property that `read_style` must know. Call it when the page loads. */
export const watch_style = (name: string): void => void watched_names.add(name);

/** An element with a theme has the values of that theme. */
function read_theme(day_time: DayTime): Map<string, string> {
  const probe = document.createElement("div");
  probe.setAttribute("data-theme", THEMES[day_time]);
  document.body.append(probe);
  const style = getComputedStyle(probe);
  const read_value = (name: string): string => {
    const text = style.getPropertyValue(name).trim();
    if (!CSS.supports("color", text)) return text;
    // A stylesheet can have `#fefaf470`. The browser changes each colour to the form `rgba(254, 250, 244, 0.44)`.
    probe.style.color = text;
    return style.color;
  };
  const styles = new Map([...watched_names].map((name) => [name, read_value(name)]));
  probe.remove();
  return styles;
}

export function read_style(name: string, day_time: DayTime): string {
  usual_styles ??= { [DayTime.DAY]: read_theme(DayTime.DAY), [DayTime.DUSK]: read_theme(DayTime.DUSK) };
  return usual_styles[day_time].get(name) ?? "";
}

let applied_names: string[] = [];

/** Gives the page new values for some properties. The others get their usual values again. */
export function apply_styles(properties: Record<string, string>): void {
  const { style } = document.documentElement;
  applied_names.filter((name) => !(name in properties)).forEach((name) => style.removeProperty(name));
  Object.entries(properties).forEach(([name, text]) => style.setProperty(name, text));
  applied_names = Object.keys(properties);
}
