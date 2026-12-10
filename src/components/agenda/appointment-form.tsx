"use client";

import { CalendarPlus, Clock, Scissors, User, UserRound } from "lucide-react";
import { useState } from "react";
import { useOnChange } from "@/lib/hooks";
import { Button } from "../ui/button";
import { Input, Select, Textarea } from "../ui/field";
import { Modal } from "../ui/modal";
import { MoneyInput } from "../ui/money-input";
import { useToast } from "../ui/toast";
import { appointmentsApi } from "@/lib/api/appointments";
import { errorMessage } from "@/lib/api/http";
import type { Appointment, Client, Service, TeamMember } from "@/lib/api/types";
import { centsToInput, formatDuration, parseMoney } from "@/lib/labels";
import { toDateInput } from "@/lib/utils";

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
  appointment: Appointment | null;
  defaultDate: Date;
  clients: Client[];
  services: Service[];
  professionals: TeamMember[];
}

const pad = (n: number) => String(n).padStart(2, "0");

export function AppointmentForm({ open, onClose, onSaved, appointment, defaultDate, clients, services, professionals }: Props) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState({ clientId: "", serviceId: "", professionalId: "", date: "", time: "09:00", price: "", notes: "" });

  useOnChange(open ? (appointment ?? "new") : null, (k) => {
    if (!k) return;
    setErrors({});
    if (appointment) {
      const d = new Date(appointment.startsAt);
      setF({ clientId: appointment.clientId, serviceId: appointment.serviceId, professionalId: appointment.professionalId, date: toDateInput(d), time: `${pad(d.getHours())}:${pad(d.getMinutes())}`, price: centsToInput(appointment.priceCents), notes: appointment.notes });
    } else {
      setF({ clientId: "", serviceId: "", professionalId: professionals[0]?.id ?? "", date: toDateInput(defaultDate), time: "09:00", price: "", notes: "" });
    }
  });

  const service = services.find((s) => s.id === f.serviceId);

  function pickService(id: string) {
    const s = services.find((x) => x.id === id);
    setF((p) => ({ ...p, serviceId: id, price: s ? centsToInput(s.priceCents) : p.price }));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!f.clientId) errs.clientId = "Escolha o cliente.";
    if (!f.serviceId) errs.serviceId = "Escolha o serviço.";
    if (!f.professionalId) errs.professionalId = "Escolha quem vai atender.";
    const priceCents = parseMoney(f.price || "0");
    if (!Number.isFinite(priceCents) || priceCents < 0) errs.price = "Valor inválido.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const [y, m, d] = f.date.split("-").map(Number);
    const [hh, mm] = f.time.split(":").map(Number);
    const startsAt = new Date(y, m - 1, d, hh, mm).toISOString();
    setSaving(true);
    try {
      const body = { clientId: f.clientId, serviceId: f.serviceId, professionalId: f.professionalId, startsAt, priceCents, notes: f.notes, status: appointment?.status ?? "scheduled" } as const;
      if (appointment) await appointmentsApi.update(appointment.id, body);
      else await appointmentsApi.create(body);
      toast({ kind: "success", title: appointment ? "Horário atualizado" : "Horário marcado!", description: `${new Date(startsAt).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })} às ${f.time}` });
      onSaved();
      onClose();
    } catch (err) {
      toast({ kind: "error", title: "Não foi possível salvar", description: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={appointment ? "Editar horário" : "Marcar horário"}
      description="Preencha os dados do atendimento."
      icon={<CalendarPlus className="h-5 w-5" />}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit" form="appt-form" loading={saving}>{appointment ? "Salvar" : "Marcar horário"}</Button>
        </>
      }
    >
      <form id="appt-form" onSubmit={submit} className="space-y-4">
        <Select label="Cliente" icon={<User />} value={f.clientId} onChange={(e) => setF({ ...f, clientId: e.target.value })} error={errors.clientId} hint={!clients.length ? "Cadastre clientes na tela Clientes primeiro." : undefined}>
          <option value="">Selecione…</option>
          {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Select>
        <Select label="Serviço" icon={<Scissors />} value={f.serviceId} onChange={(e) => pickService(e.target.value)} error={errors.serviceId} hint={service ? `Duração: ${formatDuration(service.durationMinutes)}` : undefined}>
          <option value="">Selecione…</option>
          {services.filter((s) => s.active || s.id === f.serviceId).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </Select>
        <Select label="Profissional" icon={<UserRound />} value={f.professionalId} onChange={(e) => setF({ ...f, professionalId: e.target.value })} error={errors.professionalId}>
          <option value="">Selecione…</option>
          {professionals.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </Select>
        <div className="grid grid-cols-2 gap-3">
          <Input label="Dia" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} required />
          <Input label="Horário" type="time" icon={<Clock />} value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} step={900} required />
        </div>
        <MoneyInput label="Valor" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} error={errors.price} hint="Preenchido com o preço do serviço. Pode ajustar." />
        <Textarea label="Observações" optional value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} className="min-h-16" />
      </form>
    </Modal>
  );
}
