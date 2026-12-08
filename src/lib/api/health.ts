import { http } from "./http";
import { isDemo } from "./mode";

/** GET /api/health */
export async function checkHealth(): Promise<boolean> {
  if (isDemo()) return true;
  try {
    const r = await http<{ status: "ok" }>("/api/health", { auth: false });
    return r?.status === "ok";
  } catch {
    return false;
  }
}
