"use client";

import { Info } from "lucide-react";
import { useAuth } from "../auth/auth-provider";

/** Aviso discreto nos módulos que ainda não estão ligados ao backend. */
export function PendingApiNotice({ module }: { module: string }) {
  const { demo } = useAuth();
  if (demo) return null;
  return (
    <div className="mb-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-sm text-amber-900">
      <Info className="mt-0.5 h-4 w-4 shrink-0" />
      <p>
        <strong>{module}</strong> ainda não está ligado ao servidor. Você já pode usar normalmente, mas por enquanto as informações ficam salvas só neste navegador.
      </p>
    </div>
  );
}
