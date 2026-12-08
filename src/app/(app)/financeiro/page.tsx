"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowDownCircle, ArrowUpCircle, CircleDollarSign, Clock3, Plus, Receipt, Trash2, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { RequirePermission } from "@/components/auth/require-permission";
import { CashflowChart } from "@/components/charts/cashflow-chart";
import { PendingApiNotice } from "@/components/layout/pending-api";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/field";
import { Badge, Card, CountUp, EmptyState, ErrorState, PageHeader, Segmented, listItem } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { MoneyInput } from "@/components/ui/money-input";
import { Skeleton, SkeletonCards, SkeletonRows } from "@/components/ui/skeleton";
import { useConfirm } from "@/components/ui/confirm";
import { useToast } from "@/components/ui/toast";
import { financeApi, type Period } from "@/lib/api/finance";
import { errorMessage } from "@/lib/api/http";
import type { PaymentMethod, Transaction, TransactionType } from "@/lib/api/types";
import { useOnChange, useResource } from "@/lib/hooks";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES, PAYMENT, parseMoney } from "@/lib/labels";
import { cn, formatCurrency, formatDate, toDateInput } from "@/lib/utils";

type PeriodKey = "month" | "last" | "quarter" | "year";

function periodOf(k: PeriodKey): Period {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const r = (a: Date, b: Date) => ({ from: a.toISOString(), to: b.toISOString() });
  if (k === "month") return r(new Date(y, m, 1), new Date(y, m + 1, 1));
  if (k === "last") return r(new Date(y, m - 1, 1), new Date(y, m, 1));
  if (k === "quarter") return r(new Date(y, m - 2, 1), new Date(y, m + 1, 1));
  return r(new Date(y, 0, 1), new Date(y + 1, 0, 1));
}

export default function FinancePage() {
  return (
    <RequirePermission permission="finance.view">
      <Finance />
    </RequirePermission>
  );
}

function Finance() {
  const { can } = useAuth();
  const manage = can("finance.manage");
  const toast = useToast();
  const confirm = useConfirm();
  const [periodKey, setPeriodKey] = useState<PeriodKey>("month");
  const [filter, setFilter] = useState<"all" | TransactionType>("all");
  const [newType, setNewType] = useState<TransactionType | null>(null);
  const period = useMemo(() => periodOf(periodKey), [periodKey]);

  const summary = useResource(() => financeApi.summary(period), [period]);
  const txs = useResource(() => financeApi.list(period), [period]);
  const refresh = () => { summary.reload(true); txs.reload(true); };

  const list = (txs.data ?? []).filter((t) => filter === "all" || t.type === filter);

  async function togglePaid(t: Transaction) {
    txs.setData((d) => d?.map((x) => (x.id === t.id ? { ...x, paid: !x.paid } : x)));
    try {
      const { id, ...rest } = t;
      await financeApi.update(id, { ...rest, paid: !t.paid });
      summary.reload(true);
    } catch (e) {
      txs.setData((d) => d?.map((x) => (x.id === t.id ? t : x)));
      toast({ kind: "error", title: "Não foi possível atualizar", description: errorMessage(e) });
    }
  }

  async function remove(t: Transaction) {
    if (!(await confirm({ title: "Excluir lançamento?", description: `“${t.description}” de ${formatCurrency(t.amountCents)} será apagado.`, confirmLabel: "Excluir", danger: true }))) return;
    try {
      await financeApi.remove(t.id);
      refresh();
      toast({ kind: "success", title: "Lançamento excluído" });
    } catch (e) {
      toast({ kind: "error", title: "Não foi possível excluir", description: errorMessage(e) });
    }
  }

  const s = summary.data;
  const cards = s && [
    { label: "Entradas", value: s.incomeCents, icon: ArrowUpCircle, tone: "text-income bg-sky-50" },
    { label: "Saídas", value: s.expenseCents, icon: ArrowDownCircle, tone: "text-expense bg-orange-50" },
    { label: "Saldo", value: s.balanceCents, icon: Wallet, tone: s.balanceCents >= 0 ? "text-emerald-600 bg-emerald-50" : "text-red-600 bg-red-50" },
    { label: "A receber", value: s.pendingCents, icon: Clock3, tone: "text-amber-600 bg-amber-50" },
  ];

  const incomeCats = s?.byCategory.filter((c) => c.type === "income") ?? [];
  const expenseCats = s?.byCategory.filter((c) => c.type === "expense") ?? [];

  return (
    <>
      <PageHeader
        icon={<Wallet className="h-6 w-6" />}
        title="Financeiro"
        description="Quanto entrou, quanto saiu e o que sobrou."
        actions={
          manage && (
            <>
              <Button variant="outline" onClick={() => setNewType("expense")}><ArrowDownCircle className="h-4 w-4 text-expense" /> Nova saída</Button>
              <Button onClick={() => setNewType("income")}><Plus className="h-4 w-4" /> Nova entrada</Button>
            </>
          )
        }
      />
      <PendingApiNotice module="O financeiro" />

      <div className="scrollbar-thin mb-5 overflow-x-auto">
        <Segmented id="period" value={periodKey} onChange={setPeriodKey} options={[{ value: "month", label: "Este mês" }, { value: "last", label: "Mês passado" }, { value: "quarter", label: "Últimos 3 meses" }, { value: "year", label: "Este ano" }]} />
      </div>

      {summary.loading ? (
        <SkeletonCards />
      ) : summary.error ? (
        <Card><ErrorState message={summary.error} onRetry={() => summary.reload()} /></Card>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          {cards!.map((c, i) => (
            <motion.div key={c.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
              <Card className="p-4 sm:p-5">
                <div className={cn("flex h-10 w-10 items-center justify-center rounded-xl", c.tone)}><c.icon className="h-5 w-5" /></div>
                <p className="mt-4 text-sm text-stone-500">{c.label}</p>
                <p className="mt-0.5 font-display text-lg font-semibold whitespace-nowrap text-stone-900 sm:text-2xl"><CountUp value={c.value} format={(n) => formatCurrency(Math.round(n))} /></p>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <div className="mt-5 grid gap-5 xl:grid-cols-3 [&>*]:min-w-0">
        <Card className="p-5 xl:col-span-2">
          <h3 className="font-semibold text-stone-900">Últimos 6 meses</h3>
          <p className="mb-5 text-sm text-stone-500">Passe o mouse sobre um mês para ver os valores.</p>
          {summary.loading ? <Skeleton className="h-60 w-full" /> : s && <CashflowChart data={s.monthly} />}
        </Card>
        <Card className="p-5">
          <h3 className="font-semibold text-stone-900">Para onde vai o dinheiro</h3>
          <p className="mb-4 text-sm text-stone-500">Saídas por categoria no período</p>
          {summary.loading ? (
            <div className="space-y-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
          ) : expenseCats.length ? (
            <CategoryBars items={expenseCats} />
          ) : (
            <p className="py-8 text-center text-sm text-stone-400">Nenhuma saída no período.</p>
          )}
          {incomeCats.length > 0 && (
            <>
              <h4 className="mt-6 mb-3 text-sm font-semibold text-stone-700">Entradas por categoria</h4>
              <CategoryBars items={incomeCats} income />
            </>
          )}
        </Card>
      </div>

      <Card className="mt-5">
        <div className="flex flex-col gap-3 border-b border-stone-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="font-semibold text-stone-900">Lançamentos</h3>
          <Segmented id="txfilter" value={filter} onChange={setFilter} options={[{ value: "all", label: "Todos" }, { value: "income", label: "Entradas" }, { value: "expense", label: "Saídas" }]} />
        </div>
        {txs.loading ? (
          <SkeletonRows rows={5} />
        ) : txs.error ? (
          <ErrorState message={txs.error} onRetry={() => txs.reload()} />
        ) : !list.length ? (
          <EmptyState icon={<Receipt />} title="Nenhum lançamento" description="Os atendimentos concluídos na agenda aparecem aqui automaticamente. Você também pode lançar entradas e saídas manualmente." />
        ) : (
          <ul className="divide-y divide-stone-100">
            <AnimatePresence initial>
              {list.map((t, i) => (
                <motion.li key={t.id} layout custom={i} variants={listItem} initial="hidden" animate="show" exit={{ opacity: 0 }} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                  <div className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", t.type === "income" ? "bg-sky-50 text-income" : "bg-orange-50 text-expense")}>
                    {t.type === "income" ? <ArrowUpCircle className="h-5 w-5" /> : <ArrowDownCircle className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-stone-900">{t.description}</p>
                    <p className="text-sm text-stone-500">{formatDate(t.date, { day: "2-digit", month: "short" })} · {t.category} · {PAYMENT[t.paymentMethod]}</p>
                  </div>
                  <div className="text-right">
                    <p className={cn("font-semibold tabular-nums", t.type === "income" ? "text-stone-900" : "text-stone-700")}>{t.type === "expense" ? "− " : "+ "}{formatCurrency(t.amountCents)}</p>
                    <button disabled={!manage} onClick={() => togglePaid(t)} title={manage ? "Clique para alternar" : undefined}>
                      {t.paid ? <Badge tone="green">{t.type === "income" ? "Recebido" : "Pago"}</Badge> : <Badge tone="amber">{t.type === "income" ? "A receber" : "A pagar"}</Badge>}
                    </button>
                  </div>
                  {manage && <Button size="icon" variant="ghost" onClick={() => remove(t)} aria-label="Excluir lançamento"><Trash2 className="h-4 w-4" /></Button>}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </Card>

      <TransactionForm type={newType} onClose={() => setNewType(null)} onSaved={refresh} />
    </>
  );
}

function CategoryBars({ items, income }: { items: { category: string; amountCents: number }[]; income?: boolean }) {
  const total = items.reduce((s, c) => s + c.amountCents, 0) || 1;
  return (
    <ul className="space-y-3">
      {items.slice(0, 5).map((c, i) => (
        <li key={c.category}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-stone-700">{c.category}</span>
            <span className="font-medium text-stone-900 tabular-nums">{formatCurrency(c.amountCents)}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-stone-100">
            <motion.div className={cn("h-full rounded-full", income ? "bg-income" : "bg-expense")} initial={{ width: 0 }} animate={{ width: `${(c.amountCents / total) * 100}%` }} transition={{ delay: 0.1 + i * 0.07, duration: 0.7, ease: [0.16, 1, 0.3, 1] }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

function TransactionForm({ type, onClose, onSaved }: { type: TransactionType | null; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [t, setT] = useState<TransactionType>("income");
  const [f, setF] = useState({ description: "", amount: "", category: "", date: "", paymentMethod: "pix" as PaymentMethod, paid: true });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useOnChange(type, (type) => {
    if (!type) return;
    setT(type);
    setErrors({});
    setF({ description: "", amount: "", category: type === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0], date: toDateInput(new Date()), paymentMethod: "pix", paid: true });
  });

  const cats = t === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const amountCents = parseMoney(f.amount);
    const errs: Record<string, string> = {};
    if (f.description.trim().length < 2) errs.description = "Descreva o lançamento.";
    if (!Number.isFinite(amountCents) || amountCents <= 0) errs.amount = "Digite um valor maior que zero.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const [y, m, d] = f.date.split("-").map(Number);
      await financeApi.create({ type: t, description: f.description.trim(), amountCents, category: f.category, date: new Date(y, m - 1, d, 12).toISOString(), paymentMethod: f.paymentMethod, paid: f.paid });
      toast({ kind: "success", title: t === "income" ? "Entrada registrada" : "Saída registrada", description: formatCurrency(amountCents) });
      onSaved();
      onClose();
    } catch (err) {
      toast({ kind: "error", title: "Não foi possível salvar", description: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open={!!type} onClose={onClose} title={t === "income" ? "Nova entrada" : "Nova saída"} description={t === "income" ? "Dinheiro que entrou (ou vai entrar)." : "Uma despesa ou conta do negócio."} icon={<CircleDollarSign className="h-5 w-5" />} footer={<><Button variant="outline" onClick={onClose}>Cancelar</Button><Button type="submit" form="tx-form" loading={saving}>Salvar</Button></>}>
      <form id="tx-form" onSubmit={submit} className="space-y-4">
        <Segmented id="txtype" className="w-full [&>button]:flex-1 [&>button]:justify-center" value={t} onChange={(v) => { setT(v); setF((p) => ({ ...p, category: (v === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES)[0] })); }} options={[{ value: "income", label: "Entrada", icon: <ArrowUpCircle /> }, { value: "expense", label: "Saída", icon: <ArrowDownCircle /> }]} />
        <Input label="Descrição" placeholder={t === "income" ? "Ex.: Venda de shampoo" : "Ex.: Conta de luz"} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} error={errors.description} autoFocus />
        <div className="grid grid-cols-2 gap-3">
          <MoneyInput label="Valor" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} error={errors.amount} />
          <Input label="Data" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Select label="Categoria" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {cats.map((c) => <option key={c}>{c}</option>)}
          </Select>
          <Select label="Forma de pagamento" value={f.paymentMethod} onChange={(e) => setF({ ...f, paymentMethod: e.target.value as PaymentMethod })}>
            {Object.entries(PAYMENT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </Select>
        </div>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-stone-200 p-3">
          <input type="checkbox" checked={f.paid} onChange={(e) => setF({ ...f, paid: e.target.checked })} className="h-4 w-4 accent-brand-700" />
          <span className="text-sm text-stone-700">{t === "income" ? "Já recebi esse valor" : "Já paguei essa conta"}</span>
        </label>
      </form>
    </Modal>
  );
}
