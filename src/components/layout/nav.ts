import { BarChart3, CalendarDays, History, LayoutDashboard, Scissors, Users, UsersRound, Wallet, type LucideIcon } from "lucide-react";
import type { Permission } from "@/lib/permissions";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  permission: Permission | null;
  mobile?: boolean;
}

export const NAV: NavItem[] = [
  { href: "/painel", label: "Início", icon: LayoutDashboard, permission: null, mobile: true },
  { href: "/agenda", label: "Agenda", icon: CalendarDays, permission: "appointments.view", mobile: true },
  { href: "/clientes", label: "Clientes", icon: Users, permission: "clients.view", mobile: true },
  { href: "/servicos", label: "Serviços", icon: Scissors, permission: "services.view" },
  { href: "/financeiro", label: "Financeiro", icon: Wallet, permission: "finance.view", mobile: true },
  { href: "/equipe", label: "Equipe", icon: UsersRound, permission: "team.view" },
  { href: "/relatorios", label: "Relatórios", icon: BarChart3, permission: "reports.view" },
  { href: "/logs", label: "Logs de alterações", icon: History, permission: "audit.view" },
];
