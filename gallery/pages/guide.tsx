import { Glass } from "luminance";
import { marked } from "marked";
import { useMemo, type ReactElement } from "react";

/** Guidelines on a pane of glass. The text comes from this repository, so the page can trust its HTML. */
export function Guide({ text }: { text: string }): ReactElement {
  const html = useMemo(() => marked.parse(text, { async: false }), [text]);
  return (
    <Glass variant="regular" className="guide">
      <div className="guide_text" dangerouslySetInnerHTML={{ __html: html }} />
    </Glass>
  );
}
