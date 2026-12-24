import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "luminance";
import { Archive, FileText, Inbox } from "lucide-react";

const MAILBOXES = [
  { value: "inbox", label: "Inbox", icon: <Inbox />, unread_count: 12 },
  { value: "drafts", label: "Drafts", icon: <FileText />, unread_count: 0 },
  { value: "archive", label: "Archive", icon: <Archive />, unread_count: 0 },
];

export default function SidebarExample() {
  return (
    <SidebarProvider breakpoint={0} shortcut={false} style={{ minHeight: 300 }}>
      <Sidebar aria-label="Mail" defaultValue="inbox">
        <SidebarHeader>
          <SidebarTrigger />
        </SidebarHeader>
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Mailboxes</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {MAILBOXES.map(({ value, label, icon, unread_count }) => (
                  <SidebarMenuItem key={value}>
                    <SidebarMenuButton value={value}>
                      {icon}
                      <span>{label}</span>
                    </SidebarMenuButton>
                    {unread_count > 0 && <SidebarMenuBadge>{unread_count}</SidebarMenuBadge>}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset />
    </SidebarProvider>
  );
}
