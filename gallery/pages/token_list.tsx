import { Glass } from "luminance";
import { marked } from "marked";
import type { ReactElement, ReactNode } from "react";

export interface TokenRow {
  name: string;
  /** The value now, as the person changed it. */
  text: string;
  /** Markdown on one line. */
  usage: string;
  /** Shows what the token does. */
  sample?: ReactNode;
}

/** The tokens of one family, on a pane of glass. */
export function TokenList({ title, rows }: { title: string; rows: TokenRow[] }): ReactElement {
  return (
    <Glass variant="regular" className="guide">
      <h2>{title}</h2>
      <ul className="token_list">
        {rows.map(({ name, text, usage, sample }) => (
          <li key={name} className="token_row">
            {sample}
            <div>
              <code>{name}</code>
              <span className="token_text">{text}</span>
              <p dangerouslySetInnerHTML={{ __html: marked.parseInline(usage, { async: false }) }} />
            </div>
          </li>
        ))}
      </ul>
    </Glass>
  );
}
