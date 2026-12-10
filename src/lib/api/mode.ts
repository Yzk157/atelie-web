import { DEMO_MODE_ENV } from "../config";

const DEMO_KEY = "atelie.demo";

/** Modo demonstração: ligado pela env NEXT_PUBLIC_DEMO_MODE ou pelo botão "Explorar demonstração". */
export function isDemo() {
  if (DEMO_MODE_ENV) return true;
  return typeof window !== "undefined" && localStorage.getItem(DEMO_KEY) === "1";
}
export const setDemo = (on: boolean) => (on ? localStorage.setItem(DEMO_KEY, "1") : localStorage.removeItem(DEMO_KEY));

/**
 * Escolhe a implementação a cada chamada: dados locais no modo demonstração, API real fora dele.
 * (A decisão não pode ser fixada no import, porque o modo muda ao entrar/sair da demonstração.)
 */
export function pick<T extends object>(real: T, mock: T): T {
  return new Proxy(real, {
    get: (_target, key) => Reflect.get(isDemo() ? mock : real, key),
  });
}
