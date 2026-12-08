/**
 * AGENDAMENTOS — ainda não existe na API. Usa dados locais até BACKEND_READY.appointments = true.
 */
import { http } from "./http";
import { BACKEND_READY } from "./mode";
import { latency, read, update } from "./mock/db";
import type { Appointment, AppointmentInput, AppointmentStatus } from "./types";
import { uid } from "../utils";

export interface AppointmentFilter {
  from: string;
  to: string;
  professionalId?: string;
}

const qs = (f: AppointmentFilter) => new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();

const real = {
  list: (f: AppointmentFilter) => http<{ data: Appointment[] }>(`/api/appointments?${qs(f)}`).then((r) => r.data),
  create: (i: AppointmentInput) => http<Appointment>("/api/appointments", { method: "POST", body: i }),
  update: (id: string, i: AppointmentInput) => http<Appointment>(`/api/appointments/${id}`, { method: "PUT", body: i }),
  setStatus: (id: string, status: AppointmentStatus) =>
    http<Appointment>(`/api/appointments/${id}/status`, { method: "PATCH", body: { status } }),
  remove: (id: string) => http<void>(`/api/appointments/${id}`, { method: "DELETE" }),
};

function withEnd(i: AppointmentInput): Omit<Appointment, "id"> {
  if (i.endsAt) return i as Omit<Appointment, "id">;
  const svc = read().services.find((s) => s.id === i.serviceId);
  const end = new Date(new Date(i.startsAt).getTime() + (svc?.durationMinutes ?? 60) * 60000);
  return { ...i, endsAt: end.toISOString() };
}

const mock: typeof real = {
  async list(f) {
    await latency();
    return read()
      .appointments.filter((a) => a.startsAt >= f.from && a.startsAt < f.to && (!f.professionalId || a.professionalId === f.professionalId))
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  },
  async create(i) {
    await latency();
    const a = { ...withEnd(i), id: uid() };
    update((d) => d.appointments.push(a));
    return a;
  },
  async update(id, i) {
    await latency();
    return update((d) => {
      const idx = d.appointments.findIndex((a) => a.id === id);
      d.appointments[idx] = { ...withEnd({ ...i, endsAt: undefined }), id };
      return d.appointments[idx];
    });
  },
  async setStatus(id, status) {
    await latency(250, 500);
    return update((d) => {
      const a = d.appointments.find((x) => x.id === id)!;
      a.status = status;
      // Ao concluir, lança a receita automaticamente (regra sugerida para o backend).
      if (status === "completed" && !d.transactions.some((t) => t.appointmentId === id)) {
        const svc = d.services.find((s) => s.id === a.serviceId);
        d.transactions.push({
          id: uid(),
          type: "income",
          description: svc?.name ?? "Atendimento",
          category: "Atendimentos",
          amountCents: a.priceCents,
          date: a.startsAt,
          paymentMethod: "pix",
          paid: true,
          appointmentId: id,
        });
      }
      return a;
    });
  },
  async remove(id) {
    await latency();
    update((d) => {
      d.appointments = d.appointments.filter((a) => a.id !== id);
    });
  },
};

export const appointmentsApi = BACKEND_READY.appointments ? real : mock;
