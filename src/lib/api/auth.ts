import { http } from "./http";
import { isDemo } from "./mode";
import { latency } from "./mock/db";
import type { LoginInput, LoginResponse, RegisterInput, RegisterResponse } from "./types";

export const authApi = {
  /** POST /api/auth/login */
  async login(input: LoginInput): Promise<LoginResponse> {
    if (isDemo()) {
      await latency(600, 1100);
      return {
        token: "demo-token",
        user: { id: "demo-user", businessId: "demo", name: "Ana Paula", role: "owner" },
      };
    }
    return http<LoginResponse>("/api/auth/login", { method: "POST", body: input, auth: false });
  },

  /** POST /api/auth/register — cria o estabelecimento e o(a) proprietário(a). Não devolve token. */
  async register(input: RegisterInput): Promise<RegisterResponse> {
    if (isDemo()) {
      await latency(700, 1200);
      return { user: { id: "demo-user", businessId: "demo", name: input.name, role: "owner" } };
    }
    return http<RegisterResponse>("/api/auth/register", { method: "POST", body: input, auth: false });
  },
};
