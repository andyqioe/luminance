import { SearchField } from "luminance";

export default function SearchFieldExample() {
  return (
    <div className="stack">
      <SearchField aria-label="Search notes" placeholder="Search notes" />
      <SearchField aria-label="Search files" placeholder="Search files" trailing={<kbd>/</kbd>} />
    </div>
  );
}
