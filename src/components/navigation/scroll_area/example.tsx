import { Glass, ScrollArea, Toolbar, ToolbarTitle } from "luminance";

const BAR_HEIGHT_PX = 60;
const NOTES = ["Groceries", "Trip to Lisbon", "Book list", "Paint colours", "Meeting notes", "Recipes", "Gift ideas", "Router setup"];

export default function ScrollAreaExample() {
  return (
    <Glass variant="regular" className="card" style={{ position: "relative", display: "flex", height: 260, padding: 0, overflow: "hidden" }}>
      <Toolbar
        aria-label="Notes"
        style={{ position: "absolute", inset: "0 0 auto", zIndex: 1, padding: "var(--space-3)" }}
        items={[<ToolbarTitle key="title" title="Notes" subtitle="8 notes" />]}
      />
      <ScrollArea bar={BAR_HEIGHT_PX}>
        <div className="stack" style={{ padding: "var(--space-4)" }}>
          {NOTES.map((note) => (
            <div key={note}>{note}</div>
          ))}
        </div>
      </ScrollArea>
    </Glass>
  );
}
