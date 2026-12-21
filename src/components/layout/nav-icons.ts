import {
  BarChart3, Bell, Boxes, Briefcase, FilePlus2, FileText, Inbox, LayoutDashboard, Mail, Settings, UserCircle, Users, ClipboardCheck, Package,
} from "lucide-react";

/** Icons are referenced by name so server layouts can pass plain data to the client shell. */
export const navIcons = {
  dashboard: LayoutDashboard,
  newRequest: FilePlus2,
  requests: FileText,
  products: Package,
  notifications: Bell,
  profile: UserCircle,
  review: ClipboardCheck,
  customers: Users,
  reports: BarChart3,
  jobs: Briefcase,
  applications: Inbox,
  messages: Mail,
  settings: Settings,
  boxes: Boxes,
} as const;

export type NavIconName = keyof typeof navIcons;
