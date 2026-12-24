import { Toolbar, type ToolbarProps } from "glisse";
import type { ReactElement } from "react";

/** A toolbar at the top of a window. A person can drag it to move the window. */
export function TitleBar({ className = "", ...toolbar_props }: ToolbarProps): ReactElement {
  return <Toolbar {...toolbar_props} className={`title_bar ${className}`.trimEnd()} />;
}
