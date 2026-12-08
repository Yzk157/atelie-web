import { CalendarDays, DatabaseZap, LayoutDashboard, Scissors, Users, UsersRound, Wallet, type LucideIcon } from "lucide-react";
import type { Permission } from "@/lib/permissions";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  permission: Permission | null;
  /** módulo ainda sem endpoint no backend */
  pending?: boolean;
  mobile?: boolean;
}

export const NAV: NavItem[] = [
  { href: "/painel", label: "Início", icon: LayoutDashboard, permission: null, mobile: true },
  { href: "/agenda", label: "Agenda", icon: CalendarDays, permission: "appointments.view", pending: true, mobile: true },
  { href: "/clientes", label: "Clientes", icon: Users, permission: "clients.view", mobile: true },
  { href: "/servicos", label: "Serviços", icon: Scissors, permission: "services.view", pending: true },
  { href: "/financeiro", label: "Financeiro", icon: Wallet, permission: "finance.view", pending: true, mobile: true },
  { href: "/equipe", label: "Equipe", icon: UsersRound, permission: "team.view", pending: true },
  { href: "/importar", label: "Importar dados", icon: DatabaseZap, permission: "migrations.run" },
];
