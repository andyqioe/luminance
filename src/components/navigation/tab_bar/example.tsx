import { TabBar } from "luminance";
import { House, Library, Search } from "lucide-react";

const TABS = [
  { value: "home", label: "Home", icon: <House /> },
  { value: "search", label: "Search", icon: <Search /> },
  { value: "library", label: "Library", icon: <Library /> },
];

export default function TabBarExample() {
  return <TabBar aria-label="Main" defaultValue="home" items={TABS} />;
}
