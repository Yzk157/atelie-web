"use client";

import { motion } from "motion/react";
import { AlertTriangle, ArrowRight, Building2, CalendarClock, CircleDollarSign, LayoutDashboard, Sparkles, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { ExpiryText, STATE, StateBadge } from "@/components/admin/license-ui";
import { Card, ErrorState, PageHeader } from "@/components/ui/misc";
import { SkeletonCards } from "@/components/ui/skeleton";
import { adminApi, type AdminBusiness, type AdminState } from "@/lib/api/admin";
import { useResource } from "@/lib/hooks";
import { cn, formatCurrency, formatDate } from "@/lib/utils";

export default function AdminDashboardPage() {
  const { data, loading, error, reload } = useResource(() => adminApi.dashboard(), []);

  return (
    <>
      <PageHeader icon={<LayoutDashboard className="h-6 w-6" />} title="Visão geral" description="Como estão as empresas que usam o sistema e as licenças delas." />
      {loading ? (
        <SkeletonCards count={8} />
      ) : error || !data ? (
        <Card><ErrorState message={error ?? "Erro ao carregar"} onRetry={() => reload()} /></Card>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <Kpi i={0} icon={Building2} tone="bg-brand-50 text-brand-700" label="Empresas" value={data.totals.businesses.toLocaleString("pt-BR")} hint={`${data.totals.usable} com acesso liberado`} />
            <Kpi i={1} icon={CircleDollarSign} tone="bg-emerald-50 text-emerald-600" label="Receita mensal (ativas)" value={formatCurrency(data.totals.mrrCents)} hint="Soma das mensalidades de licenças ativas" />
            <Kpi i={2} icon={UserPlus} tone="bg-sky-50 text-sky-700" label="Novas em 30 dias" value={data.totals.newLast30.toLocaleString("pt-BR")} />
            <Kpi i={3} icon={Users} tone="bg-violet-50 text-violet-600" label="Usuários no total" value={data.totals.users.toLocaleString("pt-BR")} />
          </div>

          <Card className="p-5">
            <h3 className="mb-4 font-semibold text-stone-900">Situação das licenças</h3>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {(["active", "trial", "expiring", "expired", "suspended", "cancelled"] as AdminState[]).map((s) => (
                <Link key={s} href={`/admin/empresas?estado=${s}`} className="rounded-xl border border-stone-100 p-3 transition hover:border-brand-200 hover:bg-brand-50/30">
                  <span className="flex items-center gap-1.5 text-sm text-stone-500"><span className={cn("h-2 w-2 rounded-full", STATE[s].dot)} /> {STATE[s].label}</span>
                  <span className="mt-1 block font-display text-2xl font-semibold text-stone-900">{data.totals[s]}</span>
                </Link>
              ))}
            </div>
            {data.totals.businesses > 0 && (
              <div className="mt-4 flex h-2.5 overflow-hidden rounded-full bg-stone-100">
                {(["active", "trial", "expiring", "expired", "suspended", "cancelled"] as AdminState[]).map((s) =>
                  data.totals[s] ? <div key={s} className={STATE[s].dot} style={{ width: `${(data.totals[s] / data.totals.businesses) * 100}%` }} title={`${STATE[s].label}: ${data.totals[s]}`} /> : null,
                )}
              </div>
            )}
          </Card>

          <div className="grid gap-5 xl:grid-cols-2 [&>*]:min-w-0">
            <BusinessList title="Vencendo nos próximos 7 dias" icon={CalendarClock} empty="Nenhuma licença vence nos próximos dias." items={data.expiringSoon} />
            <BusinessList title="Vencidas recentemente" icon={AlertTriangle} empty="Nenhuma licença vencida." items={data.recentlyExpired} />
            <BusinessList title="Cadastros recentes" icon={Sparkles} empty="Nenhuma empresa ainda." items={data.recentSignups} showCreated />
            <Card className="p-5">
              <h3 className="mb-4 font-semibold text-stone-900">Planos</h3>
              {data.plans.length ? (
                <ul className="divide-y divide-stone-100">
                  {data.plans.map((p) => (
                    <li key={p.plan} className="flex items-center justify-between py-2.5 text-sm">
                      <span className="font-medium text-stone-800">{p.plan}</span>
                      <span className="text-stone-500">{p.count} {p.count === 1 ? "empresa" : "empresas"} · <strong className="text-stone-800">{formatCurrency(p.mrrCents)}</strong>/mês</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-stone-400">Sem planos cadastrados.</p>
              )}
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

function Kpi({ icon: Icon, tone, label, value, hint, i }: { icon: React.ElementType; tone: string; label: string; value: string; hint?: string; i: number }) {
  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}>
      <Card className="h-full p-4 sm:p-5">
        <div className={cn("flex h-9 w-9 items-center justify-center rounded-xl", tone)}><Icon className="h-[18px] w-[18px]" /></div>
        <p className="mt-3 text-sm text-stone-500">{label}</p>
        <p className="mt-0.5 font-display text-lg font-semibold whitespace-nowrap text-stone-900 sm:text-2xl">{value}</p>
        {hint && <p className="mt-0.5 text-xs text-stone-400">{hint}</p>}
      </Card>
    </motion.div>
  );
}

function BusinessList({ title, icon: Icon, items, empty, showCreated }: { title: string; icon: React.ElementType; items: AdminBusiness[]; empty: string; showCreated?: boolean }) {
  return (
    <Card className="p-5">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="flex items-center gap-2 font-semibold text-stone-900"><Icon className="h-4 w-4 text-stone-400" /> {title}</h3>
        <Link href="/admin/empresas" className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">Ver todas <ArrowRight className="h-3.5 w-3.5" /></Link>
      </div>
      {items.length ? (
        <ul className="-mx-5 divide-y divide-stone-100">
          {items.map((b) => (
            <li key={b.id}>
              <Link href={`/admin/empresas?id=${b.id}`} className="flex items-center gap-3 px-5 py-2.5 hover:bg-stone-50">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-stone-900">{b.name}</p>
                  <p className="truncate text-xs text-stone-500">
                    {showCreated ? `Cadastro em ${formatDate(b.createdAt)}` : <ExpiryText license={b.license} />}
                    {b.owner && ` · ${b.owner.name}`}
                  </p>
                </div>
                <StateBadge state={b.state} />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-4 text-center text-sm text-stone-400">{empty}</p>
      )}
    </Card>
  );
}
