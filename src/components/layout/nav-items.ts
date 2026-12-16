import {
  LayoutDashboard,
  UploadCloud,
  Building2,
  Receipt,
  Send,
  FileEdit,
  History,
  Settings,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/upload", label: "Upload Data", icon: UploadCloud },
  { href: "/companies", label: "Companies", icon: Building2 },
  { href: "/receivables", label: "Receivables", icon: Receipt },
  { href: "/campaigns", label: "Email Campaigns", icon: Send },
  { href: "/templates", label: "Email Templates", icon: FileEdit },
  { href: "/history", label: "Follow-up History", icon: History },
  { href: "/settings", label: "Settings", icon: Settings },
];
