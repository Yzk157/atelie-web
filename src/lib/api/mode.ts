import { DEMO_MODE_ENV } from "../config";

const DEMO_KEY = "atelie.demo";

/** Modo demonstração: ligado pela env NEXT_PUBLIC_DEMO_MODE ou pelo botão "Explorar demonstração". */
export function isDemo() {
  if (DEMO_MODE_ENV) return true;
  return typeof window !== "undefined" && localStorage.getItem(DEMO_KEY) === "1";
}
export const setDemo = (on: boolean) => (on ? localStorage.setItem(DEMO_KEY, "1") : localStorage.removeItem(DEMO_KEY));

/**
 * Módulos que AINDA NÃO existem na API. Quando o backend publicar o endpoint,
 * troque para `true` e a tela passa a usar a implementação HTTP do mesmo arquivo.
 */
export const BACKEND_READY = {
  services: false,
  appointments: false,
  finance: false,
  team: false,
} as const;
