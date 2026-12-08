import { http } from "./http";
import { isDemo } from "./mode";
import { latency, read, update } from "./mock/db";
import { ApiError } from "./http";
import type { Client, ClientInput } from "./types";
import { uid } from "../utils";

type ClientWrite = Pick<Client, "id" | "name"> & { phone: string; notes: string };

const real = {
  /** GET /api/clients */
  list: () => http<{ data: Client[] }>("/api/clients").then((r) => r.data),
  /** POST /api/clients */
  create: (input: ClientInput) => http<ClientWrite>("/api/clients", { method: "POST", body: input }),
  /** PUT /api/clients/{id} */
  update: (id: string, input: ClientInput) =>
    http<ClientWrite>(`/api/clients/${encodeURIComponent(id)}`, { method: "PUT", body: input }),
  /** DELETE /api/clients/{id} */
  remove: (id: string) => http<void>(`/api/clients/${encodeURIComponent(id)}`, { method: "DELETE" }),
};

const mock: typeof real = {
  async list() {
    await latency();
    return [...read().clients].sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  },
  async create(input) {
    await latency();
    const now = new Date().toISOString();
    const c: Client = { id: uid(), name: input.name, phone: input.phone || null, notes: input.notes || null, created_at: now, updated_at: now };
    update((d) => d.clients.push(c));
    return { id: c.id, name: c.name, phone: input.phone ?? "", notes: input.notes ?? "" };
  },
  async update(id, input) {
    await latency();
    return update((d) => {
      const c = d.clients.find((x) => x.id === id);
      if (!c) throw new ApiError(404, "Cliente não encontrado");
      Object.assign(c, { name: input.name, phone: input.phone || null, notes: input.notes || null, updated_at: new Date().toISOString() });
      return { id, name: c.name, phone: input.phone ?? "", notes: input.notes ?? "" };
    });
  },
  async remove(id) {
    await latency();
    update((d) => {
      d.clients = d.clients.filter((c) => c.id !== id);
    });
  },
};

export const clientsApi: typeof real = {
  list: () => (isDemo() ? mock : real).list(),
  create: (i) => (isDemo() ? mock : real).create(i),
  update: (id, i) => (isDemo() ? mock : real).update(id, i),
  remove: (id) => (isDemo() ? mock : real).remove(id),
};
