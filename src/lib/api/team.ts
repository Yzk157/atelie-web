import { http } from "./http";
import { pick } from "./mode";
import { latency, read, update } from "./mock/db";
import type { TeamMember, TeamMemberInput } from "./types";
import { uid } from "../utils";

const enc = encodeURIComponent;

const real = {
  list: () => http<{ data: TeamMember[] }>("/api/users").then((r) => r.data),
  create: (i: TeamMemberInput) => http<TeamMember>("/api/users", { method: "POST", body: i }),
  update: (id: string, i: TeamMemberInput) => http<TeamMember>(`/api/users/${enc(id)}`, { method: "PUT", body: i }),
  remove: (id: string) => http<void>(`/api/users/${enc(id)}`, { method: "DELETE" }),
};

const mock: typeof real = {
  async list() {
    await latency();
    return read().team;
  },
  async create(i) {
    await latency();
    const { password: _p, ...rest } = i;
    void _p;
    const m = { ...rest, id: uid() };
    update((d) => d.team.push(m));
    return m;
  },
  async update(id, i) {
    await latency();
    const { password: _p, ...rest } = i;
    void _p;
    return update((d) => {
      const idx = d.team.findIndex((m) => m.id === id);
      d.team[idx] = { ...rest, id };
      return d.team[idx];
    });
  },
  async remove(id) {
    await latency();
    update((d) => {
      d.team = d.team.filter((m) => m.id !== id);
    });
  },
};

export const teamApi = pick(real, mock);
