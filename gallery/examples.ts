import type { ComponentType } from "react";
import { parse_example, sort_entries, type CatalogEntry } from "../design/catalog";
import type { ExampleProps } from "../design/example";

/** One component: its example, and its guidelines as Markdown. */
export interface GalleryEntry extends CatalogEntry {
  Example: ComponentType<ExampleProps>;
  guide_text: string;
}

const examples = import.meta.glob<ComponentType<ExampleProps>>("../src/components/*/*/example.tsx", { eager: true, import: "default" });
const guides = import.meta.glob<string>("../src/components/*/*/README.md", { eager: true, query: "?raw", import: "default" });

export const entries: GalleryEntry[] = sort_entries(
  Object.entries(examples).map(([path, Example]) => ({
    ...parse_example(path),
    Example,
    guide_text: guides[path.replace("example.tsx", "README.md")] ?? "",
  })),
);
