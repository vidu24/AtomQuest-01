import {
  LayoutDashboard,
  Target,
  CalendarCheck,
  User,
  CheckSquare,
  Users,
  RefreshCw,
  BarChart3,
  Shield,
  Share2,
} from "lucide-react";
import type { RoleNavigation } from "@/types/navigation";

export const NAVIGATION: RoleNavigation = {
  EMPLOYEE: [
    { title: "Dashboard", href: "/employee/dashboard", icon: LayoutDashboard },
    { title: "Goals", href: "/employee/goals", icon: Target },
    { title: "Check-ins", href: "/employee/checkins", icon: CalendarCheck },
    { title: "Profile", href: "/employee/profile", icon: User },
  ],
  MANAGER: [
    { title: "Dashboard", href: "/manager/dashboard", icon: LayoutDashboard },
    { title: "Approvals", href: "/manager/approvals", icon: CheckSquare },
    { title: "Team", href: "/manager/team", icon: Users },
    { title: "Shared Goals", href: "/admin/shared-goals", icon: Share2 },
    { title: "Check-ins", href: "/manager/checkins", icon: CalendarCheck },
  ],
  ADMIN: [
    { title: "Dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    { title: "Users", href: "/admin/users", icon: Users },
    { title: "Cycles", href: "/admin/cycles", icon: RefreshCw },
    { title: "Reports", href: "/admin/reports", icon: BarChart3 },
    { title: "Audit", href: "/admin/audit", icon: Shield },
    { title: "Shared Goals", href: "/admin/shared-goals", icon: Share2 },
  ],
};
