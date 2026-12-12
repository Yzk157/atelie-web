/**
 * LOGS DE ALTERAÇÕES — GET /api/audit-logs e /api/audit-logs/report (só o(a) proprietário(a)).
 * O modo demonstração não registra alterações, então devolve listas vazias.
 */
import { http } from "./http";
import { pick } from "./mode";
import { latency } from "./mock/db";
import type { Role } from "./types";

export interface AuditActor {
  kind: "user" | "platform";
  id?: string;
  name: string | null;
  role?: Role | null;
}

export interface AuditDetails {
  actor?: AuditActor;
  label?: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
  changed?: string[];
  meta?: Record<string, unknown>;
  context?: { ip: string | null; userAgent: string | null };
  preview?: unknown;
  imported?: Record<string, number>;
}

export interface AuditEntry {
  id: string;
  action: string;
  entityType: string | null;
  entityId: string | null;
  details: AuditDetails | null;
  createdAt: string;
  user: { id: string; name: string } | null;
}

export interface AuditPage {
  data: AuditEntry[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface AuditFilter {
  page?: number;
  pageSize?: number;
  /** "AAAA-MM-DD", inclusivo. */
  from?: string;
  to?: string;
  action?: string;
  entityType?: string;
  userId?: string;
  q?: string;
}

export interface AuditReport {
  period: { from: string; to: string };
  total: number;
  byAction: { action: string; count: number }[];
  byEntityType: { entityType: string | null; count: number }[];
  byUser: { userId: string | null; name: string | null; count: number }[];
  byDay: { date: string; count: number }[];
}

const qs = (f: object) =>
  new URLSearchParams(
    Object.entries(f)
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => [k, String(v)]),
  ).toString();

const real = {
  list: (f: AuditFilter) => http<AuditPage>(`/api/audit-logs?${qs(f)}`),
  report: (from: string, to: string) => http<AuditReport>(`/api/audit-logs/report?${qs({ from, to })}`),
};

const mock: typeof real = {
  async list(f) {
    await latency();
    return { data: [], page: f.page ?? 1, pageSize: f.pageSize ?? 20, total: 0, totalPages: 0 };
  },
  async report(from, to) {
    await latency();
    return { period: { from, to }, total: 0, byAction: [], byEntityType: [], byUser: [], byDay: [] };
  },
};

export const auditApi = pick(real, mock);
