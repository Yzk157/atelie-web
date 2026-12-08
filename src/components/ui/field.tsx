"use client";

import { forwardRef, useId, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

const base =
  "w-full rounded-xl border bg-white px-3.5 text-[15px] text-stone-900 placeholder:text-stone-400 outline-none transition focus:border-brand-400 focus:ring-4 focus:ring-brand-100 disabled:bg-stone-50";

interface FieldWrapProps {
  label?: string;
  hint?: string;
  error?: string;
  icon?: React.ReactNode;
  id: string;
  children: React.ReactNode;
  optional?: boolean;
}

function FieldWrap({ label, hint, error, id, children, optional }: FieldWrapProps) {
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={id} className="flex items-baseline justify-between text-sm font-medium text-stone-700">
          {label}
          {optional && <span className="text-xs font-normal text-stone-400">opcional</span>}
        </label>
      )}
      {children}
      <AnimatePresence initial={false} mode="wait">
        {error ? (
          <motion.p key="e" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm text-red-600">
            {error}
          </motion.p>
        ) : hint ? (
          <motion.p key="h" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-xs text-stone-500">
            {hint}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & Omit<FieldWrapProps, "id" | "children">;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, icon, optional, className, id, type, ...props },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  const [show, setShow] = useState(false);
  const isPassword = type === "password";
  return (
    <FieldWrap label={label} hint={hint} error={error} id={fid} optional={optional}>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-stone-400 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
        <input
          ref={ref}
          id={fid}
          type={isPassword && show ? "text" : type}
          aria-invalid={!!error}
          className={cn(base, "h-11", icon && "pl-10", isPassword && "pr-11", error ? "border-red-300" : "border-stone-200", className)}
          {...props}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-1.5 text-stone-400 hover:text-stone-700"
            aria-label={show ? "Esconder senha" : "Mostrar senha"}
          >
            {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        )}
      </div>
    </FieldWrap>
  );
});

type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & Omit<FieldWrapProps, "id" | "children" | "icon">;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, optional, className, id, ...props },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldWrap label={label} hint={hint} error={error} id={fid} optional={optional}>
      <textarea
        ref={ref}
        id={fid}
        className={cn(base, "min-h-24 resize-y py-2.5", error ? "border-red-300" : "border-stone-200", className)}
        {...props}
      />
    </FieldWrap>
  );
});

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & Omit<FieldWrapProps, "id" | "children">;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, hint, error, optional, icon, className, id, children, ...props },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  return (
    <FieldWrap label={label} hint={hint} error={error} id={fid} optional={optional}>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-stone-400 [&>svg]:h-4 [&>svg]:w-4">{icon}</span>}
        <select
          ref={ref}
          id={fid}
          className={cn(
            base,
            "h-11 appearance-none bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 width=%2216%22 height=%2216%22 fill=%22none%22 stroke=%22%2378716c%22 stroke-width=%222%22 viewBox=%220 0 24 24%22><path d=%22m6 9 6 6 6-6%22/></svg>')] bg-[right_0.75rem_center] bg-no-repeat pr-10",
            icon && "pl-10",
            error ? "border-red-300" : "border-stone-200",
            className,
          )}
          {...props}
        >
          {children}
        </select>
      </div>
    </FieldWrap>
  );
});
