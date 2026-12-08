"use client";

import { motion } from "motion/react";

/**
 * Loader da marca: um carretel com linha sendo "costurada" (desenho do traço em loop).
 * Usado na entrada do sistema e em telas inteiras.
 */
export function AtelieLoader({ label = "Carregando…" }: { label?: string }) {
  return (
    <div className="flex flex-col items-center gap-4" role="status" aria-live="polite">
      <div className="relative h-20 w-20">
        <motion.div
          className="absolute inset-0 rounded-full bg-brand-200/50"
          animate={{ scale: [1, 1.25, 1], opacity: [0.6, 0, 0.6] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: "easeOut" }}
        />
        <svg viewBox="0 0 80 80" className="relative h-20 w-20">
          <circle cx="40" cy="40" r="30" fill="white" className="drop-shadow-sm" />
          <motion.path
            d="M22 46 C 30 30, 38 54, 46 38 S 58 34, 60 30"
            fill="none"
            stroke="var(--color-brand-600)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray="4 5"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: [0, 1, 1], opacity: [1, 1, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut", times: [0, 0.75, 1] }}
          />
          <motion.g animate={{ rotate: [0, 12, -8, 0] }} transition={{ duration: 1.6, repeat: Infinity }} style={{ originX: "60px", originY: "30px" }}>
            <line x1="60" y1="30" x2="68" y2="18" stroke="var(--color-brand-800)" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="67" cy="19.5" r="1.4" fill="white" />
          </motion.g>
        </svg>
      </div>
      <motion.p className="text-sm font-medium text-stone-500" animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.6, repeat: Infinity }}>
        {label}
      </motion.p>
    </div>
  );
}

export function FullScreenLoader({ label }: { label?: string }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-cream">
      <AtelieLoader label={label} />
    </div>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 text-white shadow-sm shadow-brand-900/30">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M5 17c3-6 5 2 8-4s4-3 6-6" strokeDasharray="2.5 2.5" />
          <path d="M17 4l3-1-1 3" />
        </svg>
      </div>
      {!compact && <span className="font-display text-xl font-semibold tracking-tight text-stone-900">Ateliê</span>}
    </div>
  );
}
