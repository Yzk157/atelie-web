"use client";

import { motion } from "motion/react";
import { CalendarCheck, TrendingUp, UserPlus } from "lucide-react";

const float = (delay: number) => ({
  animate: { y: [0, -10, 0] },
  transition: { duration: 5, repeat: Infinity, ease: "easeInOut" as const, delay },
});

/** Painel ilustrativo animado das telas de entrada. */
export function AuthShowcase() {
  return (
    <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-800 via-brand-700 to-brand-900 lg:block">
      <div className="absolute inset-0 opacity-[0.15] [background-image:radial-gradient(white_1px,transparent_1px)] [background-size:22px_22px]" />
      <motion.div className="absolute -top-32 -right-32 h-96 w-96 rounded-full bg-brand-400/30 blur-3xl" animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 8, repeat: Infinity }} />
      <motion.div className="absolute -bottom-40 -left-20 h-[28rem] w-[28rem] rounded-full bg-amber-300/20 blur-3xl" animate={{ scale: [1.1, 1, 1.1] }} transition={{ duration: 9, repeat: Infinity }} />

      <div className="relative flex h-full flex-col justify-between p-14 text-white">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <h2 className="max-w-md font-display text-4xl leading-tight font-semibold">Seu negócio organizado, do agendamento ao caixa.</h2>
          <p className="mt-4 max-w-md text-brand-100">Clientes, agenda, serviços e finanças num só lugar — simples para você e para toda a sua equipe.</p>
        </motion.div>

        <div className="relative h-80">
          <motion.div {...float(0)} className="absolute top-0 left-0 w-72 rounded-2xl bg-white p-4 text-stone-800 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <CalendarCheck className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">Coloração · 14:00</p>
                <p className="text-xs text-stone-500">Mariana Costa confirmou</p>
              </div>
            </div>
          </motion.div>
          <motion.div {...float(1.2)} className="absolute top-24 right-4 w-64 rounded-2xl bg-white p-4 text-stone-800 shadow-2xl">
            <p className="text-xs text-stone-500">Entradas do mês</p>
            <p className="mt-1 font-display text-2xl font-semibold">R$ 12.480,00</p>
            <div className="mt-3 flex h-12 items-end gap-1.5">
              {[40, 55, 35, 70, 60, 85, 75].map((h, i) => (
                <motion.div key={i} className="flex-1 rounded-t bg-brand-500" initial={{ height: 0 }} animate={{ height: `${h}%` }} transition={{ delay: 0.4 + i * 0.08, type: "spring" }} />
              ))}
            </div>
            <p className="mt-2 flex items-center gap-1 text-xs font-medium text-emerald-600">
              <TrendingUp className="h-3.5 w-3.5" /> 18% a mais que o mês passado
            </p>
          </motion.div>
          <motion.div {...float(2.2)} className="absolute bottom-0 left-12 w-60 rounded-2xl bg-white/95 p-4 text-stone-800 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <UserPlus className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold">Nova cliente</p>
                <p className="text-xs text-stone-500">Beatriz Martins</p>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
