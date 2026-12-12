"use client";

import { motion } from "motion/react";
import { ArrowRight, Lock, Mail, ShieldCheck } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAdmin } from "@/components/admin/admin-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import { Logo } from "@/components/ui/loader";
import { errorMessage } from "@/lib/api/http";

export default function AdminLoginPage() {
  const { admin, ready, login } = useAdmin();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (ready && admin) router.replace("/admin");
  }, [ready, admin, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await login(email.trim(), password);
      router.replace("/admin");
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-stone-950 px-6 py-10">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm rounded-3xl bg-white p-8 shadow-2xl">
        <div className="flex items-center justify-between">
          <Logo />
          <span className="inline-flex items-center gap-1 rounded-full bg-stone-900 px-2.5 py-1 text-xs font-medium text-white"><ShieldCheck className="h-3.5 w-3.5" /> Admin</span>
        </div>
        <h1 className="mt-8 font-display text-2xl font-semibold text-stone-900">Painel da plataforma</h1>
        <p className="mt-1.5 text-sm text-stone-500">Acesso restrito aos administradores do sistema.</p>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <Input label="E-mail" type="email" autoComplete="username" required icon={<Mail />} value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input label="Senha" type="password" autoComplete="current-password" required icon={<Lock />} value={password} onChange={(e) => setPassword(e.target.value)} />
          {error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p>}
          <Button type="submit" size="lg" className="w-full" loading={loading}>
            Entrar {!loading && <ArrowRight className="h-4 w-4" />}
          </Button>
        </form>
      </motion.div>
    </div>
  );
}
