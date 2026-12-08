import type { Role } from "./api/types";

export const ROLE_LABEL: Record<Role, string> = {
  owner: "Proprietário(a)",
  admin: "Administrador(a)",
  employee: "Atendente",
  professional: "Profissional",
};

export const ROLE_DESCRIPTION: Record<Role, string> = {
  owner: "Acesso total, incluindo finanças, equipe e importação de dados.",
  admin: "Gerencia tudo do dia a dia, equipe e importação de dados.",
  employee: "Cadastra clientes e organiza a agenda.",
  professional: "Vê a própria agenda e os clientes.",
};

/**
 * Matriz de permissões. As regras de clientes e migração vêm da API
 * (o backend é quem garante; aqui só escondemos o que a pessoa não pode usar).
 * As demais são propostas para os módulos que ainda não têm endpoint.
 */
const MATRIX = {
  "clients.view": ["owner", "admin", "employee", "professional"],
  "clients.create": ["owner", "admin", "employee"],
  "clients.edit": ["owner", "admin", "employee"],
  "clients.delete": ["owner", "admin"],
  "migrations.run": ["owner", "admin"],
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
