"use client";

import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";
import { createContext, useCallback, useContext, useState } from "react";
import { uid } from "@/lib/utils";

type Kind = "success" | "error" | "info";
interface Toast {
  id: string;
  kind: Kind;
  title: string;
  description?: string;
}

const Ctx = createContext<(t: Omit<Toast, "id">) => void>(() => {});

/** `const toast = useToast(); toast({ kind: "success", title: "Salvo!" })` */
export const useToast = () => useContext(Ctx);

const icons = {
  success: <CheckCircle2 className="h-5 w-5 text-emerald-600" />,
  error: <XCircle className="h-5 w-5 text-red-600" />,
  info: <Info className="h-5 w-5 text-brand-600" />,
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const dismiss = (id: string) => setToasts((t) => t.filter((x) => x.id !== id));

  const push = useCallback((t: Omit<Toast, "id">) => {
    const id = uid();
    setToasts((all) => [...all.slice(-2), { ...t, id }]);
    setTimeout(() => dismiss(id), t.kind === "error" ? 6000 : 3500);
  }, []);

  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end" aria-live="polite">
        <AnimatePresence initial={false}>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 24, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, transition: { duration: 0.18 } }}
              transition={{ type: "spring", stiffness: 420, damping: 30 }}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-2xl border border-stone-200 bg-white p-4 shadow-lg shadow-stone-900/5"
            >
              {icons[t.kind]}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-stone-900">{t.title}</p>
                {t.description && <p className="mt-0.5 text-sm text-stone-500">{t.description}</p>}
              </div>
              <button onClick={() => dismiss(t.id)} className="text-stone-400 hover:text-stone-700" aria-label="Fechar aviso">
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}
