import type { LucideIcon } from "lucide-react";
import type { Role } from "@prisma/client";

export type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
  badge?: string;
};

export type RoleNavigation = Record<Role, NavItem[]>;
