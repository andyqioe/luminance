import { Toolbar, ToolbarTitle, type ToolbarEntry } from "luminance";
import { ChevronLeft, ChevronRight, LayoutGrid, List, Share } from "lucide-react";
import { useState } from "react";

enum View {
  GRID = "grid",
  LIST = "list",
}

export default function ToolbarExample() {
  const [view, set_view] = useState(View.GRID);
  const entries: ToolbarEntry[] = [
    [
      { label: "Back", icon: <ChevronLeft /> },
      { label: "Forward", icon: <ChevronRight />, disabled: true },
    ],
    <ToolbarTitle key="title" title="Library" subtitle="24 albums" />,
    "spacer",
    [
      { label: "Grid", icon: <LayoutGrid />, pressed: view === View.GRID, onSelect: () => set_view(View.GRID) },
      { label: "List", icon: <List />, pressed: view === View.LIST, onSelect: () => set_view(View.LIST) },
    ],
    [{ label: "Share", icon: <Share /> }],
  ];
  return <Toolbar aria-label="Library" style={{ width: "min(100%, 560px)" }} items={entries} />;
}
