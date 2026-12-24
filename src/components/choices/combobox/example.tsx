import { Combobox } from "luminance";
import { MapPin } from "lucide-react";

const CITIES = ["Kyoto", "Lagos", "Lima", "Lisbon", "Oslo", "Paris", "Quito"].map((value) => ({ value }));

export default function ComboboxExample() {
  return <Combobox aria-label="City" placeholder="City" icon={<MapPin />} items={CITIES} />;
}
