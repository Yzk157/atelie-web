import { http } from "./http";
import { pick } from "./mode";
import { latency, read, update } from "./mock/db";
import type { Service, ServiceInput } from "./types";
import { uid } from "../utils";

const enc = encodeURIComponent;

const real = {
  list: () => http<{ data: Service[] }>("/api/services").then((r) => r.data),
  create: (i: ServiceInput) => http<Service>("/api/services", { method: "POST", body: i }),
  update: (id: string, i: ServiceInput) => http<Service>(`/api/services/${enc(id)}`, { method: "PUT", body: i }),
  remove: (id: string) => http<void>(`/api/services/${enc(id)}`, { method: "DELETE" }),
};

const mock: typeof real = {
  async list() {
    await latency();
    return read().services;
  },
  async create(i) {
    await latency();
    const s = { ...i, id: uid() };
    update((d) => d.services.push(s));
    return s;
  },
  async update(id, i) {
    await latency();
    return update((d) => {
      const idx = d.services.findIndex((s) => s.id === id);
      d.services[idx] = { ...i, id };
      return d.services[idx];
    });
  },
  async remove(id) {
    await latency();
    update((d) => {
      d.services = d.services.filter((s) => s.id !== id);
    });
  },
};

export const servicesApi = pick(real, mock);
