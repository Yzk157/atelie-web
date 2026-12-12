"use client";

import { motion } from "motion/react";
import { AlarmClock, Lock, LogOut, RotateCcw } from "lucide-react";
import { useState } from "react";
import { useAuth } from "../auth/auth-provider";
import { Button } from "../ui/button";
import { Card } from "../ui/misc";
import type { License } from "@/lib/api/types";
import { formatDate } from "@/lib/utils";

const BLOCKED_TEXT: Record<string, { title: string; text: string }> = {
  expired: { title: "Sua licença venceu", text: "O acesso ao sistema está pausado até a renovação. Seus dados continuam guardados com segurança." },
  suspended: { title: "Licença suspensa", text: "O acesso foi suspenso pelo suporte. Seus dados continuam guardados com segurança." },
  cancelled: { title: "Licença cancelada", text: "Esta conta foi cancelada. Fale com o suporte se quiser reativar." },
};

/** Substitui o conteúdo do app quando a licença não permite uso. */
export function LicenseBlocked({ license }: { license: License }) {
  const { refreshSession, logout, user } = useAuth();
  const [checking, setChecking] = useState(false);
  const info = BLOCKED_TEXT[license.state] ?? BLOCKED_TEXT.expired;
  async function check() {
    setChecking(true);
    try {
      await refreshSession();
    } finally {
      setChecking(false);
    }
  }
  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="mx-auto mt-6 max-w-xl">
      <Card className="p-8 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="mt-5 font-display text-2xl font-semibold text-stone-900">{info.title}</h1>
        <p className="mt-2 text-stone-500">{info.text}</p>
        {license.expiresAt && license.state === "expired" && (
          <p className="mt-3 text-sm text-stone-500">
            Venceu em <strong className="text-stone-800">{formatDate(license.expiresAt, { day: "2-digit", month: "long", year: "numeric" })}</strong>.
          </p>
        )}
        <p className="mt-3 text-sm text-stone-500">
          {user?.role === "owner" ? "Entre em contato com o suporte para renovar." : "Avise o(a) proprietário(a) do negócio."}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Button variant="outline" onClick={logout}><LogOut className="h-4 w-4" /> Sair</Button>
          <Button onClick={check} loading={checking}><RotateCcw className="h-4 w-4" /> Já renovei, verificar</Button>
        </div>
      </Card>
    </motion.div>
  );
}

/** Aviso discreto quando faltam 7 dias ou menos (ou durante o teste grátis). */
export function LicenseBanner({ license }: { license: License }) {
  const { daysLeft, state, expiresAt } = license;
  if (daysLeft === null || !expiresAt) return null;
  const trial = state === "trial";
  if (!trial && daysLeft > 7) return null;
  const when = daysLeft <= 0 ? "hoje" : daysLeft === 1 ? "amanhã" : `em ${daysLeft} dias`;
  return (
    <div className={`mb-5 flex items-start gap-3 rounded-2xl border px-4 py-3 text-sm ${daysLeft <= 3 ? "border-red-200 bg-red-50/70 text-red-900" : "border-amber-200 bg-amber-50/70 text-amber-900"}`}>
      <AlarmClock className="mt-0.5 h-4 w-4 shrink-0" />
      <p>
        {trial ? <>Seu período de teste termina <strong>{when}</strong></> : <>Sua licença vence <strong>{when}</strong></>} (
        {formatDate(expiresAt, { day: "2-digit", month: "short" })}). Para não perder o acesso, fale com o suporte.
      </p>
    </div>
  );
}
