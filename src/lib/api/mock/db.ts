/**
 * "Banco" local usado pelo modo demonstração e pelos módulos que ainda não têm endpoint.
 * Tudo fica no localStorage, separado por empresa (businessId) — simula o multi-tenant.
 */
import type { Appointment, Client, Service, TeamMember, Transaction } from "../types";
import { addDays, sleep, uid } from "../../utils";

export interface TenantData {
  clients: Client[];
  services: Service[];
  appointments: Appointment[];
  transactions: Transaction[];
  team: TeamMember[];
}

const KEY = (businessId: string) => `atelie.mock.${businessId}`;

/** Latência artificial para que os loadings apareçam como no uso real. */
export const latency = (min = 350, max = 900) => sleep(min + Math.random() * (max - min));

let currentBusiness = "demo";
let seedMode: { demo: boolean; owner?: { id: string; name: string } } = { demo: true };

/** Define qual empresa (tenant) está ativa. Fora do modo demo, os módulos pendentes começam vazios. */
export function setMockBusiness(id: string, mode: typeof seedMode) {
  currentBusiness = id;
  seedMode = mode;
}

export function read(): TenantData {
  if (typeof window === "undefined") return empty();
  const raw = localStorage.getItem(KEY(currentBusiness));
  if (raw) {
    try {
      return { ...empty(), ...JSON.parse(raw) };
    } catch {
      /* dado corrompido: recria */
    }
  }
  const seeded = seedMode.demo ? seed() : starter();
  write(seeded);
  return seeded;
}

export function write(data: TenantData) {
  localStorage.setItem(KEY(currentBusiness), JSON.stringify(data));
}

export function update<T>(fn: (d: TenantData) => T): T {
  const d = read();
  const result = fn(d);
  write(d);
  return result;
}

export function resetMock() {
  localStorage.removeItem(KEY(currentBusiness));
}

const empty = (): TenantData => ({ clients: [], services: [], appointments: [], transactions: [], team: [] });

/** Empresa real: só alguns serviços de exemplo e a própria pessoa na equipe. */
function starter(): TenantData {
  const s = seed();
  return {
    ...empty(),
    services: s.services.slice(0, 3),
    team: seedMode.owner ? [{ id: seedMode.owner.id, name: seedMode.owner.name, email: "", role: "owner", active: true }] : [],
  };
}

function at(dayOffset: number, h: number, m = 0) {
  const d = addDays(new Date(), dayOffset);
  d.setHours(h, m, 0, 0);
  return d;
}

function seed(): TenantData {
  const clientNames: [string, string, string][] = [
    ["Mariana Costa", "(11) 98765-4321", "Prefere horários pela manhã."],
    ["Juliana Alves", "(11) 97654-3210", "Alergia a esmalte com formol."],
    ["Fernanda Lima", "(21) 99876-5432", ""],
    ["Camila Rocha", "(11) 96543-2109", "Cliente desde 2021. Gosta de café sem açúcar."],
    ["Patrícia Souza", "(31) 98877-6655", ""],
    ["Beatriz Martins", "(11) 95432-1098", "Indicação da Mariana."],
    ["Larissa Gomes", "", "Sem telefone — contato por e-mail."],
    ["Renata Oliveira", "(41) 99123-4567", ""],
  ];
  const clients: Client[] = clientNames.map(([name, phone, notes], i) => {
    const created = addDays(new Date(), -120 + i * 13).toISOString();
    return { id: uid(), name, phone: phone || null, notes: notes || null, created_at: created, updated_at: created };
  });

  const services: Service[] = [
    { name: "Corte feminino", description: "Lavagem, corte e finalização.", durationMinutes: 60, priceCents: 9000, color: "plum" },
    { name: "Escova modeladora", description: "Escova com babyliss ou chapinha.", durationMinutes: 45, priceCents: 6000, color: "rose" },
    { name: "Coloração", description: "Aplicação de cor com produto incluso.", durationMinutes: 120, priceCents: 22000, color: "amber" },
    { name: "Manicure", description: "Cutilagem e esmaltação.", durationMinutes: 40, priceCents: 3500, color: "emerald" },
    { name: "Pedicure", description: "Cutilagem, lixa e esmaltação.", durationMinutes: 50, priceCents: 4000, color: "sky" },
    { name: "Hidratação profunda", description: "Tratamento com máscara e vapor.", durationMinutes: 50, priceCents: 8000, color: "violet" },
  ].map((s) => ({ ...s, id: uid(), active: true }) as Service);

  const team: TeamMember[] = [
    { id: uid(), name: "Ana Paula", email: "ana@exemplo.com", role: "owner", active: true },
    { id: uid(), name: "Rafaela Dias", email: "rafaela@exemplo.com", role: "professional", active: true },
    { id: uid(), name: "Bruno Santos", email: "bruno@exemplo.com", role: "professional", active: true },
    { id: uid(), name: "Clara Mendes", email: "clara@exemplo.com", role: "employee", active: true },
  ];
  const pros = team.filter((t) => t.role !== "employee");

  const appointments: Appointment[] = [];
  const slots = [9, 10, 11, 13, 14, 15, 16, 17];
  for (let day = -10; day <= 7; day++) {
    if (addDays(new Date(), day).getDay() === 0) continue;
    const count = 2 + ((day + 20) % 4);
    for (let k = 0; k < count; k++) {
      const svc = services[(day + 20 + k) % services.length];
      const start = at(day, slots[(k * 3 + day + 20) % slots.length], k % 2 ? 30 : 0);
      const status: Appointment["status"] =
        day < 0 ? (k === 2 && day % 3 === 0 ? "no_show" : k === 3 ? "cancelled" : "completed") : day === 0 && k === 0 ? "confirmed" : "scheduled";
      appointments.push({
        id: uid(),
        clientId: clients[(day + 20 + k * 2) % clients.length].id,
        serviceId: svc.id,
        professionalId: pros[(k + day + 20) % pros.length].id,
        startsAt: start.toISOString(),
        endsAt: new Date(start.getTime() + svc.durationMinutes * 60000).toISOString(),
        status,
        priceCents: svc.priceCents,
        notes: "",
      });
    }
  }

  const transactions: Transaction[] = appointments
    .filter((a) => a.status === "completed")
    .map((a) => ({
      id: uid(),
      type: "income" as const,
      description: services.find((s) => s.id === a.serviceId)?.name ?? "Atendimento",
      category: "Atendimentos",
      amountCents: a.priceCents,
      date: a.startsAt,
      paymentMethod: (["pix", "credit", "cash", "debit"] as const)[Math.floor(Math.random() * 4)],
      paid: true,
      appointmentId: a.id,
    }));

  // histórico de 6 meses para o gráfico
  for (let m = 1; m <= 5; m++) {
    const d = new Date();
    d.setMonth(d.getMonth() - m, 12);
    transactions.push(
      { id: uid(), type: "income", description: "Atendimentos do mês", category: "Atendimentos", amountCents: 650000 + ((m * 73000) % 280000), date: d.toISOString(), paymentMethod: "pix", paid: true },
      { id: uid(), type: "income", description: "Venda de produtos", category: "Produtos", amountCents: 80000 + ((m * 21000) % 60000), date: d.toISOString(), paymentMethod: "credit", paid: true },
    );
    const e = new Date(d);
    e.setDate(5);
    transactions.push(
      { id: uid(), type: "expense", description: "Aluguel", category: "Aluguel", amountCents: 250000, date: e.toISOString(), paymentMethod: "transfer", paid: true },
      { id: uid(), type: "expense", description: "Compra de produtos", category: "Materiais", amountCents: 110000 + ((m * 37000) % 90000), date: e.toISOString(), paymentMethod: "debit", paid: true },
      { id: uid(), type: "expense", description: "Energia e água", category: "Contas", amountCents: 42000 + ((m * 5000) % 15000), date: e.toISOString(), paymentMethod: "pix", paid: true },
    );
  }
  const thisMonth = (day: number) => {
    const d = new Date();
    d.setDate(day);
    return d.toISOString();
  };
  transactions.push(
    { id: uid(), type: "expense", description: "Aluguel", category: "Aluguel", amountCents: 250000, date: thisMonth(5), paymentMethod: "transfer", paid: new Date().getDate() >= 5 },
    { id: uid(), type: "expense", description: "Reposição de esmaltes", category: "Materiais", amountCents: 38000, date: thisMonth(Math.min(3, new Date().getDate())), paymentMethod: "debit", paid: true },
    { id: uid(), type: "expense", description: "Internet", category: "Contas", amountCents: 12000, date: thisMonth(Math.min(28, new Date().getDate() + 5)), paymentMethod: "pix", paid: false },
    { id: uid(), type: "income", description: "Pacote de noivas (sinal)", category: "Pacotes", amountCents: 60000, date: thisMonth(Math.min(28, new Date().getDate() + 3)), paymentMethod: "pix", paid: false },
  );

  return { clients, services, appointments, transactions, team };
}
