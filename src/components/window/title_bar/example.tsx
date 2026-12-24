import { SearchField, TitleBar, ToolbarTitle, type ToolbarEntry } from "luminance";
import { ChevronLeft, ChevronRight, SquarePen } from "lucide-react";

const ENTRIES: ToolbarEntry[] = [
  [
    { label: "Back", icon: <ChevronLeft /> },
    { label: "Forward", icon: <ChevronRight />, disabled: true },
  ],
  <ToolbarTitle key="title" title="Notes" subtitle="8 notes" />,
  "spacer",
  [{ label: "New note", icon: <SquarePen /> }],
  <SearchField key="search" aria-label="Search notes" placeholder="Search" style={{ width: 160 }} />,
];

export default function TitleBarExample() {
  return <TitleBar aria-label="Notes" style={{ width: "min(100%, 640px)" }} items={ENTRIES} />;
}
