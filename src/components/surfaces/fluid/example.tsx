import { Button, Fluid } from "luminance";
import { Heart, Link, Mail, MessageCircle, Plus, Share, X } from "lucide-react";
import { useState } from "react";

const TARGETS = [
  { label: "Message", icon: <MessageCircle /> },
  { label: "Mail", icon: <Mail /> },
  { label: "Copy link", icon: <Link /> },
];

function SplitDrop() {
  const [is_open, set_open] = useState(false);
  return (
    <Fluid style={{ minHeight: 40, justifyContent: "center" }}>
      <Button icon={is_open ? <X /> : <Share />} onClick={() => set_open(!is_open)}>
        {is_open ? "Close" : "Share"}
      </Button>
      {is_open && TARGETS.map(({ label, icon }) => <Button key={label} icon={icon} aria-label={label} />)}
    </Fluid>
  );
}

export default function FluidExample() {
  return (
    <div className="stack" style={{ justifyItems: "center", gap: 48 }}>
      <SplitDrop />
      <Fluid>
        <Button size="lg" icon={<Heart />} aria-label="Like" />
        <Button size="lg" variant="filled">
          Pull me
        </Button>
        <Button size="lg" icon={<Plus />} aria-label="Add" />
      </Fluid>
    </div>
  );
}
