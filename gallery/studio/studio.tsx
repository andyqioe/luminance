import { Button, DaylightMood, Glass, SearchField, SegmentedControl } from "luminance";
import { ChevronRight, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type Dispatch, type ReactElement, type SetStateAction } from "react";
import { capitalize } from "../../design/catalog";
import type { Control, View } from "./control";
import { GROUPS, type ControlGroup } from "./controls";
import { change_number, find_mood, FIRST_LOOK, has_changes, is_changed, read_number, reset_number, write_look, type Look } from "./look";
import { NumberRow, type NumberRowProps } from "./number_row";

const MOOD_ITEMS = Object.values(DaylightMood).map((mood) => ({ value: mood, label: capitalize(mood) }));
const ALL_NAMES = GROUPS.map(({ name }) => name);
const COPIED_MS = 1600;

interface GroupProps extends Pick<NumberRowProps, "on_change" | "on_reset"> {
  group: ControlGroup;
  look: Look;
  view: View;
  is_open: boolean;
  on_toggle: (name: string) => void;
}

function NumberGroup({ group: { name, about, controls }, look, view, is_open, on_toggle, ...row_props }: GroupProps): ReactElement {
  const change_count = controls.filter((control) => is_changed(look, control, view)).length;
  return (
    <section className="number_group">
      <h3>
        <button type="button" aria-expanded={is_open} onClick={() => on_toggle(name)}>
          <ChevronRight />
          {name}
          <span className="muted">{change_count > 0 ? `${change_count} changed` : controls.length}</span>
        </button>
      </h3>
      {is_open && <p className="muted">{about}</p>}
      {is_open &&
        controls.map((control) => (
          <NumberRow
            key={control.id}
            control={control}
            number={read_number(look, control, view)}
            is_changed={is_changed(look, control, view)}
            swatch_number={control.swatch && read_number(look, control.swatch, view)}
            {...row_props}
          />
        ))}
    </section>
  );
}

/** Keeps the groups with a control that a person looks for. */
function find_groups(text: string): ControlGroup[] {
  const wanted = text.trim().toLowerCase();
  const has_text = (words: string): boolean => words.toLowerCase().includes(wanted);
  return GROUPS.map((group) => ({
    ...group,
    controls: has_text(group.name) ? group.controls : group.controls.filter(({ label }) => has_text(label)),
  })).filter(({ controls }) => controls.length > 0);
}

/** A page in a frame can be without access to the clipboard. Then the browser copies the selected text. */
async function copy_field(field: HTMLTextAreaElement): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(field.value);
    return true;
  } catch {
    field.select();
    return document.execCommand("copy");
  }
}

/** The speed that a person sees. It falls when the graphics processor has too much work. */
function FrameRate(): ReactElement {
  const [rate, set_rate] = useState(0);
  useEffect(() => {
    let count = 0;
    let start_ms = performance.now();
    let frame = 0;
    const count_frame = (now_ms: number): void => {
      frame = requestAnimationFrame(count_frame);
      count += 1;
      const elapsed_ms = now_ms - start_ms;
      if (elapsed_ms < 1000) return;
      set_rate(Math.round((count * 1000) / elapsed_ms));
      count = 0;
      start_ms = now_ms;
    };
    frame = requestAnimationFrame(count_frame);
    return () => cancelAnimationFrame(frame);
  }, []);
  return <p className="muted">Your screen shows {rate || "…"} pictures a second.</p>;
}

export interface StudioProps {
  look: Look;
  view: View;
  set_look: Dispatch<SetStateAction<Look>>;
}

/** All numbers of the graphics, each with a slider. */
export function Studio({ look, view, set_look }: StudioProps): ReactElement {
  const { mood, day_time } = view;
  const [search_text, set_search] = useState("");
  const [open_names, set_open_names] = useState(ALL_NAMES.slice(0, 1));
  const [last_look, set_last_look] = useState<Look>();
  const [is_copied, set_copied] = useState(false);
  const text_ref = useRef<HTMLTextAreaElement>(null);

  const change_control = useCallback(
    (control: Control, number: number): void => {
      set_last_look(undefined);
      set_look((current) => change_number(current, control, { mood, day_time }, number));
    },
    [mood, day_time, set_look],
  );
  const reset_control = useCallback(
    (control: Control): void => set_look((current) => reset_number(current, control, { mood, day_time })),
    [mood, day_time, set_look],
  );
  const toggle_group = (name: string): void =>
    set_open_names((names) => (names.includes(name) ? names.filter((other) => other !== name) : [...names, name]));
  const pick_mood = (value: string): void => set_look({ ...look, mood: find_mood(value) ?? mood });

  /** The first press shows the usual numbers, and the next one brings the changes back. So a person can compare. */
  const swap_look = (): void => {
    set_look(last_look ?? { ...FIRST_LOOK, mood });
    set_last_look(last_look ? undefined : look);
  };
  const copy_look = async (): Promise<void> => {
    if (!text_ref.current) return;
    set_copied(await copy_field(text_ref.current));
    setTimeout(() => set_copied(false), COPIED_MS);
  };

  const is_searching = search_text.trim() !== "";
  const groups = is_searching ? find_groups(search_text) : GROUPS;
  const are_all_open = open_names.length === ALL_NAMES.length;
  return (
    <Glass variant="regular" className="studio" role="region" aria-label="Studio">
      <header className="studio_head">
        <h2>Studio</h2>
        <Button size="sm" disabled={!last_look && !has_changes(look)} onClick={swap_look}>
          {last_look ? "Undo" : "Reset all"}
        </Button>
        <Button size="sm" onClick={() => void copy_look()}>
          {is_copied ? "Copied" : "Copy"}
        </Button>
        <SearchField size="sm" aria-label="Find a number" placeholder="Find a number" value={search_text} onValueChange={set_search} />
        <Button
          size="sm"
          icon={are_all_open ? <ChevronsDownUp /> : <ChevronsUpDown />}
          aria-label={are_all_open ? "Close all groups" : "Open all groups"}
          onClick={() => set_open_names(are_all_open ? [] : ALL_NAMES)}
        />
        <SegmentedControl size="sm" aria-label="Wall" items={MOOD_ITEMS} value={mood} onValueChange={pick_mood} />
      </header>
      <div className="studio_body">
        {groups.map((group) => (
          <NumberGroup
            key={group.name}
            group={group}
            look={look}
            view={view}
            is_open={is_searching || open_names.includes(group.name)}
            on_toggle={toggle_group}
            on_change={change_control}
            on_reset={reset_control}
          />
        ))}
        {groups.length === 0 && <p className="muted">No number has this name.</p>}
        <footer className="studio_foot">
          <FrameRate />
          <label>
            Your numbers
            <textarea ref={text_ref} readOnly rows={5} value={write_look(look)} />
          </label>
        </footer>
      </div>
    </Glass>
  );
}
