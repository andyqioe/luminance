import { Input } from "luminance";
import { Mail } from "lucide-react";

export default function InputExample() {
  return (
    <div className="stack">
      <Input aria-label="Name" placeholder="Name" />
      <Input aria-label="Email" placeholder="Email" type="email" icon={<Mail />} clearable />
      <Input aria-label="Width" defaultValue="640" trailing="px" />
      <Input aria-label="Serial number" defaultValue="C02XK1" disabled />
    </div>
  );
}
