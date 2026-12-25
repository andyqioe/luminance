import { Slider } from "luminance";
import { RotateCcw } from "lucide-react";
import { memo, useId, type CSSProperties, type FocusEvent, type KeyboardEvent, type ReactElement } from "react";
import { name_color, type Control } from "./control";

export interface NumberRowProps {
  control: Control;
  number: number;
  is_changed: boolean;
  on_change: (control: Control, number: number) => void;
  on_reset: (control: Control) => void;
  /** The colour that belongs to the number. */
  swatch_number?: number;
}

/** Shows as many digits as one step has. */
const write_number = (number: number, step: number): string => number.toFixed(Math.max(0, Math.ceil(-Math.log10(step))));

const color_rail = (rail: string): CSSProperties => ({ "--lg-rail": rail, "--lg-fill": "transparent" }) as CSSProperties;

/** One number: its name, its value as text that a person can change, and its slider. */
export const NumberRow = memo(function NumberRow({ control, number, is_changed, on_change, on_reset, swatch_number }: NumberRowProps): ReactElement {
  const { label, range, swatch, rail } = control;
  const [least, most, step] = range;
  const field_id = useId();
  const text = write_number(number, step);

  const read_field = ({ currentTarget }: FocusEvent<HTMLInputElement>): void => {
    const typed = parseFloat(currentTarget.value.replace(",", "."));
    const next = Number.isNaN(typed) ? number : Math.min(most, Math.max(least, typed));
    currentTarget.value = write_number(next, step);
    if (currentTarget.value !== text) on_change(control, next);
  };
  const end_field = ({ key, currentTarget }: KeyboardEvent<HTMLInputElement>): void => {
    if (key === "Enter") currentTarget.blur();
  };

  return (
    <div className="number_row" style={rail ? color_rail(rail) : undefined}>
      {swatch && swatch_number !== undefined && (
        <input
          type="color"
          className="number_swatch"
          aria-label={swatch.label}
          value={name_color(swatch_number)}
          onChange={({ target }) => on_change(swatch, parseInt(target.value.slice(1), 16))}
        />
      )}
      <label htmlFor={field_id}>{label}</label>
      {is_changed && (
        <button type="button" className="number_reset" aria-label={`Reset: ${label}`} onClick={() => on_reset(control)}>
          <RotateCcw />
        </button>
      )}
      <input key={text} id={field_id} className="number_field" inputMode="decimal" defaultValue={text} onBlur={read_field} onKeyDown={end_field} />
      <Slider aria-label={label} min={least} max={most} step={step} value={number} onValueChange={(next) => on_change(control, next)} />
    </div>
  );
});
