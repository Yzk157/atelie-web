"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Building2, Check, Lock, Mail, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { ApiError, errorMessage } from "@/lib/api/http";
import { cn } from "@/lib/utils";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/;

function passwordChecks(p: string) {
  return [
    { ok: p.length >= 12, label: "Pelo menos 12 caracteres" },
    { ok: p.length <= 72, label: "No máximo 72 caracteres" },
  ];
}

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({ businessName: "", name: "", email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  function validateStep0() {
    const e: Record<string, string> = {};
    if (form.businessName.trim().length < 2) e.businessName = "Digite o nome do seu negócio.";
    if (form.name.trim().length < 2) e.name = "Digite seu nome.";
    setErrors(e);
    return !Object.keys(e).length;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (step === 0) {
      if (validateStep0()) setStep(1);
      return;
    }
    const e: Record<string, string> = {};
    if (!EMAIL_RE.test(form.email.trim())) e.email = "Digite um e-mail válido.";
    if (form.password.length < 12 || form.password.length > 72) e.password = "A senha precisa ter entre 12 e 72 caracteres.";
    setErrors(e);
    if (Object.keys(e).length) return;

    setLoading(true);
    setApiError(null);
    try {
      await register({ ...form, businessName: form.businessName.trim(), name: form.name.trim(), email: form.email.trim() });
      router.replace("/painel");
    } catch (err) {
      setApiError(err instanceof ApiError && err.status === 409 ? "Este e-mail já está cadastrado. Que tal entrar?" : errorMessage(err));
      setLoading(false);
    }
  }

  const checks = passwordChecks(form.password);

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
      <div className="mb-6 flex gap-2">
        {[0, 1].map((i) => (
          <div key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200">
            <motion.div className="h-full bg-brand-600" initial={false} animate={{ width: step >= i ? "100%" : "0%" }} transition={{ duration: 0.4 }} />
          </div>
        ))}
      </div>
      <p className="text-sm font-medium text-brand-700">Passo {step + 1} de 2</p>
      <h1 className="mt-1 font-display text-3xl font-semibold text-stone-900">{step === 0 ? "Vamos começar" : "Seu acesso"}</h1>
      <p className="mt-2 text-stone-500">{step === 0 ? "Conte o nome do seu negócio e como você se chama." : "É com este e-mail e senha que você vai entrar."}</p>

      <form onSubmit={submit} className="mt-8" noValidate>
        <AnimatePresence mode="wait" initial={false}>
          {step === 0 ? (
            <motion.div key="s0" className="space-y-4" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <Input label="Nome do negócio" icon={<Building2 />} placeholder="Ex.: Studio Bella" value={form.businessName} onChange={set("businessName")} error={errors.businessName} maxLength={160} autoFocus />
              <Input label="Seu nome" icon={<User />} placeholder="Como devemos te chamar?" value={form.name} onChange={set("name")} error={errors.name} maxLength={160} autoComplete="name" />
            </motion.div>
          ) : (
            <motion.div key="s1" className="space-y-4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
              <Input label="E-mail" type="email" icon={<Mail />} placeholder="voce@seunegocio.com" value={form.email} onChange={set("email")} error={errors.email} autoComplete="email" autoFocus />
              <Input label="Crie uma senha" type="password" icon={<Lock />} placeholder="Mínimo de 12 caracteres" value={form.password} onChange={set("password")} error={errors.password} autoComplete="new-password" />
              <ul className="space-y-1.5">
                {checks.map((c) => (
                  <li key={c.label} className={cn("flex items-center gap-2 text-sm transition-colors", c.ok ? "text-emerald-700" : "text-stone-400")}>
                    <motion.span animate={{ scale: c.ok ? [1, 1.3, 1] : 1 }} className={cn("flex h-4 w-4 items-center justify-center rounded-full", c.ok ? "bg-emerald-100" : "bg-stone-100")}>
                      <Check className="h-3 w-3" />
                    </motion.span>
                    {c.label}
                  </li>
                ))}
              </ul>
            </motion.div>
          )}
        </AnimatePresence>

        {apiError && <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{apiError}</p>}

        <div className="mt-6 flex gap-2">
          {step === 1 && (
            <Button type="button" variant="outline" size="lg" onClick={() => setStep(0)} disabled={loading} aria-label="Voltar">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <Button type="submit" size="lg" className="flex-1" loading={loading}>
            {step === 0 ? "Continuar" : loading ? "Criando seu ateliê…" : "Criar minha conta"}
            {!loading && <ArrowRight className="h-4 w-4" />}
          </Button>
        </div>
      </form>

      <p className="mt-8 text-center text-sm text-stone-500">
        Já tem conta?{" "}
        <Link href="/entrar" className="font-semibold text-brand-700 hover:underline">
          Entrar
        </Link>
      </p>
    </motion.div>
  );
}
