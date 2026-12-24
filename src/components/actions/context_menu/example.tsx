import { ContextMenu, Glass, type MenuEntry } from "luminance";

const ACTIONS: MenuEntry[] = [
  { label: "Open" },
  { label: "Rename" },
  { label: "Share…", disabled: true },
  "separator",
  { label: "Move to Trash", destructive: true },
];

export default function ContextMenuExample() {
  return (
    <ContextMenu aria-label="File" items={ACTIONS}>
      <Glass variant="regular" className="card">
        Right-click this card
      </Glass>
    </ContextMenu>
  );
}
