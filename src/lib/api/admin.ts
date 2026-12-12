/**
 * PAINEL ADMIN DA PLATAFORMA — /api/admin/* com o token próprio do admin (adminTokenStore).
 * Não tem modo demonstração: sempre fala com a API real.
 */
import { http } from "./http";
import type { License, LicenseStatus, Role } from "./types";

export type AdminState = "trial" | "active" | "expiring" | "expired" | "suspended" | "cancelled";

export interface PlatformAdmin {
  id: string;
  name: string;
  email: string;
  active?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export interface AdminLicense extends License {
  monthlyPriceCents: number;
  notes: string;
}

export interface AdminBusiness {
  id: string;
  name: string;
  phone: string | null;
  createdAt: string;
  owner: { name: string; email: string } | null;
  usersCount: number;
  activeUsersCount: number;
  clientsCount: number;
  appointmentsLast30: number;
  lastActivityAt: string | null;
  license: AdminLicense;
  state: AdminState;
}

export interface LicenseSnapshot {
  status: LicenseStatus;
  plan: string;
  expiresAt: string | null;
  monthlyPriceCents: number;
  maxUsers: number | null;
  notes: string;
}

export interface AdminBusinessDetail extends AdminBusiness {
  users: { id: string; name: string; email: string; role: Role; active: boolean; createdAt: string }[];
  totals: { servicesCount: number; appointmentsTotal: number; revenueLast30Cents: number };
  history: {
    id: string;
    action: string;
    createdAt: string;
    details: {
      actor?: { kind: string; name: string | null };
      before?: Partial<LicenseSnapshot> & Record<string, unknown>;
      after?: Partial<LicenseSnapshot> & Record<string, unknown>;
      changed?: string[];
      meta?: Record<string, unknown>;
    } | null;
  }[];
}

export interface AdminDashboard {
  totals: Record<AdminState, number> & { businesses: number; usable: number; mrrCents: number; newLast30: number; users: number };
  plans: { plan: string; count: number; mrrCents: number }[];
  expiringSoon: AdminBusiness[];
  recentlyExpired: AdminBusiness[];
  recentSignups: AdminBusiness[];
}

export interface LicenseInput {
  status: LicenseStatus;
  plan: string;
  expiresAt: string | null;
  monthlyPriceCents: number;
  maxUsers: number | null;
  notes: string;
}

export interface CreateBusinessInput {
  businessName: string;
  ownerName: string;
  ownerEmail: string;
  ownerPassword: string;
  license: LicenseInput;
}

export interface AdminInput {
  name: string;
  email: string;
  active: boolean;
  password?: string;
}

export interface Paged<T> {
  data: T[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

const A = { auth: "admin" as const };
const enc = encodeURIComponent;

export const adminApi = {
  login: (email: string, password: string) =>
    http<{ token: string; admin: PlatformAdmin }>("/api/admin/auth/login", { method: "POST", body: { email, password }, auth: false }),
  me: () => http<{ admin: PlatformAdmin }>("/api/admin/auth/me", A),
  dashboard: () => http<AdminDashboard>("/api/admin/dashboard", A),

  businesses: (f: { q?: string; state?: AdminState | ""; page?: number; pageSize?: number }) => {
    const qs = new URLSearchParams(Object.entries(f).filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => [k, String(v)]));
    return http<Paged<AdminBusiness>>(`/api/admin/businesses?${qs}`, A);
  },
  business: (id: string) => http<AdminBusinessDetail>(`/api/admin/businesses/${enc(id)}`, A),
  createBusiness: (input: CreateBusinessInput) => http<AdminBusinessDetail>("/api/admin/businesses", { ...A, method: "POST", body: input }),
  updateLicense: (id: string, input: LicenseInput) => http<AdminLicense>(`/api/admin/businesses/${enc(id)}/license`, { ...A, method: "PUT", body: input }),
  extendLicense: (id: string, days: number) => http<AdminLicense>(`/api/admin/businesses/${enc(id)}/license/extend`, { ...A, method: "POST", body: { days } }),
  resetPassword: (businessId: string, userId: string, password: string) =>
    http<{ id: string }>(`/api/admin/businesses/${enc(businessId)}/users/${enc(userId)}/password`, { ...A, method: "POST", body: { password } }),

  admins: () => http<{ data: PlatformAdmin[] }>("/api/admin/admins", A).then((r) => r.data),
  createAdmin: (input: AdminInput) => http<PlatformAdmin>("/api/admin/admins", { ...A, method: "POST", body: input }),
  updateAdmin: (id: string, input: AdminInput) => http<PlatformAdmin>(`/api/admin/admins/${enc(id)}`, { ...A, method: "PUT", body: input }),
  removeAdmin: (id: string) => http<void>(`/api/admin/admins/${enc(id)}`, { ...A, method: "DELETE" }),
};
