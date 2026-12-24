import type { ComponentType } from "react";
import { GROUPS, parse_example, sort_entries, type CatalogEntry, type Group } from "../design/catalog";
import type { ExampleProps } from "../design/example";

export interface GalleryEntry extends CatalogEntry {
  Example: ComponentType<ExampleProps>;
}

const modules = import.meta.glob<ComponentType<ExampleProps>>("../src/components/*/*/example.tsx", {
  eager: true,
  import: "default",
});

export const entries: GalleryEntry[] = sort_entries(
  Object.entries(modules).map(([path, Example]) => ({ ...parse_example(path), Example })),
);

export const entry_groups: { group: Group; members: GalleryEntry[] }[] = GROUPS.map((group) => ({
  group,
  members: entries.filter((entry) => entry.group === group),
}));
