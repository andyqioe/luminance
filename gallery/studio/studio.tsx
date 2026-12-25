import { Button, Glass, SearchField, SegmentedControl } from "luminance";
import { ChevronRight, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type Dispatch, type ReactElement, type SetStateAction } from "react";
import { capitalize } from "../../design/catalog";
import type { Control, Theme } from "./control";
import { PARTS, type ControlGroup, type ControlPart } from "./controls";
import { change_part, has_changes, is_changed, LOOK_NAMES, read_part, reset_control, reset_design, write_design, type Design } from "./design";
import { NumberRow, type NumberRowProps } from "./number_row";

const LOOK_ITEMS = LOOK_NAMES.map((name) => ({ value: name, label: capitalize(name) }));
const ALL_NAMES = PARTS.flatMap(({ groups }) => groups.map(({ name }) => name));
const COPIED_MS = 1600;

interface GroupProps extends Pick<NumberRowProps, "on_change" | "on_pick" | "on_reset"> {
  group: ControlGroup;
  design: Design;
  theme: Theme;
  is_open: boolean;
  on_toggle: (name: string) => void;
}

function NumberGroup({ group: { name, about, controls }, design, theme, is_open, on_toggle, ...row_props }: GroupProps): ReactElement {
  const change_count = controls.filter((control) => is_changed(design, control, theme)).length;
  return (
    <section className="number_group" data-group={name}>
      <h4>
        <button type="button" aria-expanded={is_open} onClick={() => on_toggle(name)}>
          <ChevronRight />
          {name}
          <span className="muted">{change_count > 0 ? `${change_count} changed` : controls.length}</span>
        </button>
      </h4>
      {is_open && <p className="muted">{about}</p>}
      {is_open &&
        controls.map((control) => (
          <NumberRow
            key={control.id}
            control={control}
            number={read_part(design, control, theme)}
            swatch_color={control.swatch && read_part(design, control.swatch, theme)}
            is_changed={is_changed(design, control, theme)}
            {...row_props}
          />
        ))}
    </section>
  );
}

/** Keeps the groups with a control that a person looks for. */
function find_parts(text: string): ControlPart[] {
  const wanted = text.trim().toLowerCase();
  const has_text = (words: string): boolean => words.toLowerCase().includes(wanted);
  const filter_group = (group: ControlGroup): ControlGroup =>
    has_text(group.name) ? group : { ...group, controls: group.controls.filter(({ label }) => has_text(label)) };
  return PARTS.map(({ name, groups }) => ({ name, groups: groups.map(filter_group).filter(({ controls }) => controls.length > 0) })).filter(
    ({ groups }) => groups.length > 0,
  );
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

/** Moves the panel, so the group is at its top. */
function show_group(body: HTMLElement | null, name?: string): void {
  const group = body?.querySelector<HTMLElement>(`[data-group="${name}"]`);
  if (!body || !group) return;
  body.scrollTop += group.getBoundingClientRect().top - body.getBoundingClientRect().top;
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
  design: Design;
  theme: Theme;
  set_design: Dispatch<SetStateAction<Design>>;
  /** The group with the numbers of the page that is open. */
  page_group?: string;
}

/** All numbers of the design system, each with a slider. */
export function Studio({ design, theme, set_design, page_group }: StudioProps): ReactElement {
  const [search_text, set_search] = useState("");
  const [open_names, set_open_names] = useState(ALL_NAMES.slice(0, 1));
  const [last_group, set_last_group] = useState<string>();
  const [last_design, set_last_design] = useState<Design>();
  const [is_copied, set_copied] = useState(false);
  const text_ref = useRef<HTMLTextAreaElement>(null);
  const body_ref = useRef<HTMLDivElement>(null);

  // A new page opens its group in the same step, so the group has its full height when the panel moves to it.
  if (page_group !== last_group) {
    set_last_group(page_group);
    if (page_group) set_open_names([...new Set([...open_names, page_group])]);
  }
  useEffect(() => show_group(body_ref.current, page_group), [page_group]);

  const change_number = useCallback(
    (control: Control, number: number): void => {
      set_last_design(undefined);
      set_design((current) => change_part(current, control, theme, number));
    },
    [theme, set_design],
  );
  const pick_color = useCallback(
    (control: Control, color: string): void => {
      set_last_design(undefined);
      set_design((current) => (control.swatch ? change_part(current, control.swatch, theme, color) : current));
    },
    [theme, set_design],
  );
  const reset_number = useCallback((control: Control): void => set_design((current) => reset_control(current, control, theme)), [theme, set_design]);
  const toggle_group = (name: string): void =>
    set_open_names((names) => (names.includes(name) ? names.filter((other) => other !== name) : [...names, name]));
  const pick_look = (look: string): void => {
    set_last_design(undefined);
    set_design({ ...design, look });
  };

  /** The first press shows the look without the changes, and the next one brings them back. So a person can compare. */
  const swap_design = (): void => {
    set_design(last_design ?? reset_design(design));
    set_last_design(last_design ? undefined : design);
  };
  const copy_design = async (): Promise<void> => {
    if (!text_ref.current) return;
    set_copied(await copy_field(text_ref.current));
    setTimeout(() => set_copied(false), COPIED_MS);
  };

  const is_searching = search_text.trim() !== "";
  const parts = is_searching ? find_parts(search_text) : PARTS;
  const are_all_open = open_names.length === ALL_NAMES.length;
  return (
    <Glass variant="regular" className="studio" role="region" aria-label="Studio">
      <header className="studio_head">
        <h2>Studio</h2>
        <Button size="sm" disabled={!last_design && !has_changes(design)} onClick={swap_design}>
          {last_design ? "Undo" : "Reset"}
        </Button>
        <Button size="sm" variant="filled" onClick={() => void copy_design()}>
          {is_copied ? "Copied" : "Copy styles"}
        </Button>
        <SearchField size="sm" aria-label="Find a number" placeholder="Find a number" value={search_text} onValueChange={set_search} />
        <Button
          size="sm"
          icon={are_all_open ? <ChevronsDownUp /> : <ChevronsUpDown />}
          aria-label={are_all_open ? "Close all groups" : "Open all groups"}
          onClick={() => set_open_names(are_all_open ? [] : ALL_NAMES)}
        />
        <SegmentedControl size="sm" aria-label="Look" items={LOOK_ITEMS} value={design.look} onValueChange={pick_look} />
      </header>
      <div ref={body_ref} className="studio_body">
        {parts.map(({ name, groups }) => (
          <section key={name} className="studio_part">
            <h3>{name}</h3>
            {groups.map((group) => (
              <NumberGroup
                key={group.name}
                group={group}
                design={design}
                theme={theme}
                is_open={is_searching || open_names.includes(group.name)}
                on_toggle={toggle_group}
                on_change={change_number}
                on_pick={pick_color}
                on_reset={reset_number}
              />
            ))}
          </section>
        ))}
        {parts.length === 0 && <p className="muted">No number has this name.</p>}
        <footer className="studio_foot">
          <FrameRate />
          <label>
            Your design, as a stylesheet
            <textarea ref={text_ref} readOnly rows={8} value={write_design(design)} />
          </label>
        </footer>
      </div>
    </Glass>
  );
}
