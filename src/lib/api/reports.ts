/**
 * RELATÓRIOS — GET /api/reports?from&to (owner/admin).
 * No modo demonstração o mesmo relatório é calculado com os dados locais.
 */
import { http } from "./http";
import { pick } from "./mode";
import { latency, read } from "./mock/db";
import type { AppointmentStatus, PaymentMethod, TransactionType } from "./types";
import { toDateInput } from "../utils";

export interface ReportPeriod {
  from: string;
  to: string;
}

interface FinanceTotals {
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
  pendingIncomeCents: number;
  pendingExpenseCents: number;
}
export interface CategoryTotal {
  category: string;
  amountCents: number;
  count: number;
}
interface AppointmentTotals {
  total: number;
  completed: number;
  realizedCents: number;
  averageTicketCents: number;
}
export interface SeriesPoint {
  key: string; // AAAA-MM-DD ou AAAA-MM
  incomeCents: number;
  expenseCents: number;
  appointments: number;
  completed: number;
}
export interface ServiceRank {
  serviceId: string;
  name: string;
  count: number;
  completed: number;
  revenueCents: number;
  averageTicketCents: number;
  share: number;
}
export interface ProfessionalRank {
  professionalId: string | null;
  name: string;
  total: number;
  completed: number;
  noShow: number;
  cancelled: number;
  revenueCents: number;
  minutesWorked: number;
  averageTicketCents: number;
  completionRate: number;
}
export interface TopClient {
  clientId: string;
  name: string;
  visits: number;
  revenueCents: number;
  lastVisit: string | null;
}
export interface InactiveClient {
  clientId: string;
  name: string;
  phone: string | null;
  lastVisit: string;
  visits: number;
  daysAway: number;
}

export interface Report {
  period: ReportPeriod & { first: string; last: string };
  previousPeriod: ReportPeriod & { first: string; last: string };
  finance: FinanceTotals & {
    previous: FinanceTotals;
    incomeByCategory: CategoryTotal[];
    expenseByCategory: CategoryTotal[];
    byPaymentMethod: { method: PaymentMethod; amountCents: number; count: number }[];
  };
  series: { granularity: "day" | "month"; points: SeriesPoint[] };
  appointments: AppointmentTotals & {
    byStatus: Record<AppointmentStatus, number>;
    completionRate: number;
    noShowRate: number;
    cancellationRate: number;
    forecastCents: number;
    lostCents: number;
    previous: AppointmentTotals;
    byWeekday: { weekday: number; count: number; revenueCents: number }[];
    byHour: { hour: number; count: number }[];
  };
  services: ServiceRank[];
  professionals: ProfessionalRank[];
  clients: {
    total: number;
    newInPeriod: number;
    newInPreviousPeriod: number;
    attended: number;
    returning: number;
    firstTime: number;
    neverAttended: number;
    top: TopClient[];
    inactive: InactiveClient[];
    inactiveDays: number;
  };
}

const real = {
  get: (p: ReportPeriod) => http<Report>(`/api/reports?${new URLSearchParams({ from: p.from, to: p.to })}`),
};

/* ---------- cálculo local (modo demonstração), mesmo contrato da API ---------- */

const DAY = 86_400_000;
const sum = <T,>(rows: T[], pick: (r: T) => number) => rows.reduce((s, r) => s + pick(r), 0);
const rate = (a: number, b: number) => (b ? a / b : 0);

function financeOf(rows: { type: TransactionType; amountCents: number; paid: boolean }[]): FinanceTotals {
  const paid = rows.filter((t) => t.paid);
  const pending = rows.filter((t) => !t.paid);
  const incomeCents = sum(paid.filter((t) => t.type === "income"), (t) => t.amountCents);
  const expenseCents = sum(paid.filter((t) => t.type === "expense"), (t) => t.amountCents);
  return {
    incomeCents,
    expenseCents,
    balanceCents: incomeCents - expenseCents,
    pendingIncomeCents: sum(pending.filter((t) => t.type === "income"), (t) => t.amountCents),
    pendingExpenseCents: sum(pending.filter((t) => t.type === "expense"), (t) => t.amountCents),
  };
}

function totalsOf(rows: { status: AppointmentStatus; priceCents: number }[]): AppointmentTotals {
  const done = rows.filter((a) => a.status === "completed");
  const realizedCents = sum(done, (a) => a.priceCents);
  return { total: rows.length, completed: done.length, realizedCents, averageTicketCents: done.length ? Math.round(realizedCents / done.length) : 0 };
}

function computeLocal(p: ReportPeriod): Report {
  const d = read();
  const from = new Date(p.from);
  const to = new Date(p.to);
  const prevFrom = new Date(from.getTime() - (to.getTime() - from.getTime()));
  const inRange = (iso: string, a: Date, b: Date) => {
    const t = new Date(iso).getTime();
    return t >= a.getTime() && t < b.getTime();
  };
  const svc = new Map(d.services.map((s) => [s.id, s]));
  const team = new Map(d.team.map((m) => [m.id, m]));
  const cli = new Map(d.clients.map((c) => [c.id, c]));
  const current = d.appointments.filter((a) => inRange(a.startsAt, from, to));
  const previous = d.appointments.filter((a) => inRange(a.startsAt, prevFrom, from));
  const txCurrent = d.transactions.filter((t) => inRange(t.date, from, to));
  const txPrevious = d.transactions.filter((t) => inRange(t.date, prevFrom, from));
  const paid = txCurrent.filter((t) => t.paid);

  const cats = (type: TransactionType) => {
    const m = new Map<string, CategoryTotal>();
    for (const t of paid.filter((x) => x.type === type)) {
      const c = m.get(t.category) ?? { category: t.category, amountCents: 0, count: 0 };
      c.amountCents += t.amountCents;
      c.count++;
      m.set(t.category, c);
    }
    return [...m.values()].sort((a, b) => b.amountCents - a.amountCents);
  };
  const methods = new Map<PaymentMethod, { method: PaymentMethod; amountCents: number; count: number }>();
  for (const t of paid.filter((x) => x.type === "income")) {
    const m = methods.get(t.paymentMethod) ?? { method: t.paymentMethod, amountCents: 0, count: 0 };
    m.amountCents += t.amountCents;
    m.count++;
    methods.set(t.paymentMethod, m);
  }

  const days: string[] = [];
  for (let t = from.getTime(); t < to.getTime(); t += DAY) days.push(toDateInput(new Date(t)));
  const granularity = days.length > 62 ? "month" : "day";
  const keyOf = (iso: string) => (granularity === "month" ? toDateInput(new Date(iso)).slice(0, 7) : toDateInput(new Date(iso)));
  const series = new Map<string, SeriesPoint>();
  for (const day of days) {
    const key = granularity === "month" ? day.slice(0, 7) : day;
    if (!series.has(key)) series.set(key, { key, incomeCents: 0, expenseCents: 0, appointments: 0, completed: 0 });
  }
  for (const t of paid) {
    const pt = series.get(keyOf(t.date));
    if (pt) pt[t.type === "income" ? "incomeCents" : "expenseCents"] += t.amountCents;
  }
  const valid = current.filter((a) => a.status !== "cancelled");
  for (const a of valid) {
    const pt = series.get(keyOf(a.startsAt));
    if (!pt) continue;
    pt.appointments++;
    if (a.status === "completed") pt.completed++;
  }

  const statuses: AppointmentStatus[] = ["scheduled", "confirmed", "completed", "cancelled", "no_show"];
  const byStatus = Object.fromEntries(statuses.map((s) => [s, current.filter((a) => a.status === s).length])) as Record<AppointmentStatus, number>;
  const byWeekday = Array.from({ length: 7 }, (_, weekday) => ({ weekday, count: 0, revenueCents: 0 }));
  const hours = new Map<number, number>();
  for (const a of valid) {
    const dt = new Date(a.startsAt);
    byWeekday[dt.getDay()].count++;
    if (a.status === "completed") byWeekday[dt.getDay()].revenueCents += a.priceCents;
    hours.set(dt.getHours(), (hours.get(dt.getHours()) ?? 0) + 1);
  }
  const totals = totalsOf(current);

  const services = new Map<string, ServiceRank>();
  for (const a of valid) {
    const s = services.get(a.serviceId) ?? { serviceId: a.serviceId, name: svc.get(a.serviceId)?.name ?? "Serviço removido", count: 0, completed: 0, revenueCents: 0, averageTicketCents: 0, share: 0 };
    s.count++;
    if (a.status === "completed") {
      s.completed++;
      s.revenueCents += a.priceCents;
    }
    services.set(a.serviceId, s);
  }
  const pros = new Map<string, ProfessionalRank>();
  for (const a of current) {
    const p2 = pros.get(a.professionalId) ?? { professionalId: a.professionalId || null, name: team.get(a.professionalId)?.name ?? "Sem profissional", total: 0, completed: 0, noShow: 0, cancelled: 0, revenueCents: 0, minutesWorked: 0, averageTicketCents: 0, completionRate: 0 };
    p2.total++;
    if (a.status === "completed") {
      p2.completed++;
      p2.revenueCents += a.priceCents;
      p2.minutesWorked += Math.round((new Date(a.endsAt).getTime() - new Date(a.startsAt).getTime()) / 60000);
    }
    if (a.status === "no_show") p2.noShow++;
    if (a.status === "cancelled") p2.cancelled++;
    pros.set(a.professionalId, p2);
  }

  const history = new Map<string, { first: number; last: number; visits: number }>();
  for (const a of d.appointments.filter((x) => x.status === "completed")) {
    const t = new Date(a.startsAt).getTime();
    const h = history.get(a.clientId) ?? { first: t, last: t, visits: 0 };
    h.first = Math.min(h.first, t);
    h.last = Math.max(h.last, t);
    h.visits++;
    history.set(a.clientId, h);
  }
  const attended = new Map<string, TopClient>();
  for (const a of current.filter((x) => x.status === "completed")) {
    const c = attended.get(a.clientId) ?? { clientId: a.clientId, name: cli.get(a.clientId)?.name ?? "Cliente removido", visits: 0, revenueCents: 0, lastVisit: null };
    c.visits++;
    c.revenueCents += a.priceCents;
    if (!c.lastVisit || a.startsAt > c.lastVisit) c.lastVisit = a.startsAt;
    attended.set(a.clientId, c);
  }
  const returning = [...attended.keys()].filter((id) => (history.get(id)?.first ?? Infinity) < from.getTime()).length;
  const inactiveSince = to.getTime() - 60 * DAY;
  const createdIn = (a: Date, b: Date) => d.clients.filter((c) => inRange(c.created_at, a, b)).length;
  const realized = totals.realizedCents;

  return {
    period: { ...p, first: toDateInput(from), last: toDateInput(new Date(to.getTime() - 1)) },
    previousPeriod: { from: prevFrom.toISOString(), to: p.from, first: toDateInput(prevFrom), last: toDateInput(new Date(from.getTime() - 1)) },
    finance: { ...financeOf(txCurrent), previous: financeOf(txPrevious), incomeByCategory: cats("income"), expenseByCategory: cats("expense"), byPaymentMethod: [...methods.values()].sort((a, b) => b.amountCents - a.amountCents) },
    series: { granularity, points: [...series.values()] },
    appointments: {
      ...totals,
      byStatus,
      completionRate: rate(byStatus.completed, current.length),
      noShowRate: rate(byStatus.no_show, current.length),
      cancellationRate: rate(byStatus.cancelled, current.length),
      forecastCents: sum(current.filter((a) => a.status === "scheduled" || a.status === "confirmed"), (a) => a.priceCents),
      lostCents: sum(current.filter((a) => a.status === "no_show" || a.status === "cancelled"), (a) => a.priceCents),
      previous: totalsOf(previous),
      byWeekday,
      byHour: [...hours.entries()].map(([hour, count]) => ({ hour, count })).sort((a, b) => a.hour - b.hour),
    },
    services: [...services.values()]
      .map((s) => ({ ...s, averageTicketCents: s.completed ? Math.round(s.revenueCents / s.completed) : 0, share: rate(s.revenueCents, realized) }))
      .sort((a, b) => b.revenueCents - a.revenueCents || b.count - a.count),
    professionals: [...pros.values()]
      .map((x) => ({ ...x, averageTicketCents: x.completed ? Math.round(x.revenueCents / x.completed) : 0, completionRate: rate(x.completed, x.total) }))
      .sort((a, b) => b.revenueCents - a.revenueCents),
    clients: {
      total: d.clients.length,
      newInPeriod: createdIn(from, to),
      newInPreviousPeriod: createdIn(prevFrom, from),
      attended: attended.size,
      returning,
      firstTime: attended.size - returning,
      neverAttended: d.clients.filter((c) => !history.has(c.id)).length,
      top: [...attended.values()].sort((a, b) => b.revenueCents - a.revenueCents).slice(0, 10),
      inactive: d.clients
        .filter((c) => (history.get(c.id)?.last ?? Infinity) < inactiveSince)
        .map((c) => {
          const h = history.get(c.id)!;
          return { clientId: c.id, name: c.name, phone: c.phone, lastVisit: new Date(h.last).toISOString(), visits: h.visits, daysAway: Math.floor((to.getTime() - h.last) / DAY) };
        })
        .sort((a, b) => b.daysAway - a.daysAway)
        .slice(0, 30),
      inactiveDays: 60,
    },
  };
}

const mock: typeof real = {
  async get(p) {
    await latency(500, 900);
    return computeLocal(p);
  },
};

export const reportsApi = pick(real, mock);
