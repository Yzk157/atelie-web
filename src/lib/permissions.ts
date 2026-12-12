import type { Role } from "./api/types";

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Proprietário(a)",
  admin: "Administrador(a)",
  employee: "Atendente",
  professional: "Profissional",
};

export const ROLE_DESCRIPTION: Record<Role, string> = {
  owner: "Acesso total, incluindo finanças, relatórios, equipe e o histórico de alterações (logs).",
  admin: "Gerencia o dia a dia, a equipe, o financeiro e os relatórios.",
  employee: "Cadastra clientes e organiza a agenda.",
  professional: "Vê a própria agenda e os clientes.",
};

/**
 * Matriz de permissões, espelho das regras da API
 * (o backend é quem garante; aqui só escondemos o que a pessoa não pode usar).
 */
const MATRIX = {
  "clients.view": ["owner", "admin", "employee", "professional"],
  "clients.create": ["owner", "admin", "employee"],
  "clients.edit": ["owner", "admin", "employee"],
  "clients.delete": ["owner", "admin"],
  "reports.view": ["owner", "admin"],
  "audit.view": ["owner"],
  "appointments.view": ["owner", "admin", "employee", "professional"],
  "appointments.viewAll": ["owner", "admin", "employee"],
  "appointments.manage": ["owner", "admin", "employee"],
  "services.view": ["owner", "admin", "employee", "professional"],
  "services.manage": ["owner", "admin"],
  "finance.view": ["owner", "admin"],
  "finance.manage": ["owner", "admin"],
  "team.view": ["owner", "admin"],
  "team.manage": ["owner", "admin"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof MATRIX;

export function can(role: Role | undefined, permission: Permission) {
  return !!role && (MATRIX[permission] as readonly Role[]).includes(role);
}
