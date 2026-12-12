import { API_URL } from "../config";

/** Erro padronizado da API ({ error, issues? }). */
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public issues?: unknown[],
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function createTokenStore(key: string) {
  return {
    get: () => (typeof window === "undefined" ? null : localStorage.getItem(key)),
    set: (t: string) => localStorage.setItem(key, t),
    clear: () => localStorage.removeItem(key),
  };
}

/** Token da empresa (usuários do sistema). */
export const tokenStore = createTokenStore("atelie.token");
/** Token do painel admin da plataforma: separado, para as duas sessões não se misturarem. */
export const adminTokenStore = createTokenStore("atelie.admin.token");

/** Disparado quando a API responde 401 com token: o AuthProvider faz logout. */
export const UNAUTHORIZED_EVENT = "atelie:unauthorized";
export const ADMIN_UNAUTHORIZED_EVENT = "atelie:admin-unauthorized";
/** Disparado quando a API recusa por licença vencida/suspensa: o app mostra a tela de bloqueio. */
export const LICENSE_EVENT = "atelie:license-inactive";

const FRIENDLY: Record<number, string> = {
  400: "Alguns dados estão inválidos. Confira os campos.",
  401: "Sua sessão expirou. Entre novamente.",
  403: "Você não tem permissão para fazer isso.",
  404: "Não encontramos o que você procurava.",
  409: "Esse registro já existe.",
  429: "Muitas tentativas seguidas. Aguarde um minuto e tente de novo.",
  500: "O servidor teve um problema. Tente novamente em instantes.",
};

type Options = Omit<RequestInit, "body"> & { body?: unknown; auth?: boolean | "admin" };

export async function http<T>(path: string, { body, auth = true, headers, ...init }: Options = {}): Promise<T> {
  const token = auth === "admin" ? adminTokenStore.get() : auth ? tokenStore.get() : null;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Não foi possível conectar ao servidor. Verifique sua internet ou se a API está no ar.");
  }

  if (res.status === 204) return undefined as T;

  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && token && typeof window !== "undefined") {
      window.dispatchEvent(new Event(auth === "admin" ? ADMIN_UNAUTHORIZED_EVENT : UNAUTHORIZED_EVENT));
    }
    if (res.status === 403 && data?.code === "license_inactive" && typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(LICENSE_EVENT, { detail: data.license }));
    }
    const apiMessage = data && typeof data.error === "string" ? data.error : null;
    throw new ApiError(res.status, apiMessage ?? FRIENDLY[res.status] ?? "Algo deu errado.", data?.issues);
  }
  return data as T;
}

export function errorMessage(e: unknown) {
  if (e instanceof ApiError || e instanceof Error) return e.message;
  return "Algo deu errado.";
}
