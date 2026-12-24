import { Menu, type MenuEntry } from "luminance";
import { Copy, Pencil, Trash2 } from "lucide-react";

const ACTIONS: MenuEntry[] = [
  { label: "Rename", icon: <Pencil /> },
  { label: "Duplicate", icon: <Copy /> },
  "separator",
  { label: "Delete", icon: <Trash2 />, destructive: true },
];

export default function MenuExample() {
  return <Menu aria-label="More" align="start" items={ACTIONS} />;
}
