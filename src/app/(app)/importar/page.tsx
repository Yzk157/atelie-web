"use client";

import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, CheckCircle2, Copy, DatabaseZap, FileJson, FileUp, Link2Off, RotateCcw, ShieldCheck, Sparkles, UploadCloud } from "lucide-react";
import { useRef, useState } from "react";
import { RequirePermission } from "@/components/auth/require-permission";
import { Button } from "@/components/ui/button";
import { Card, CountUp, PageHeader } from "@/components/ui/misc";
import { AtelieLoader } from "@/components/ui/loader";
import { useConfirm } from "@/components/ui/confirm";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/api/http";
import { migrationsApi } from "@/lib/api/migrations";
import type { MigrationImportResponse, MigrationPreviewResponse, V3Snapshot } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const COLLECTION_LABEL: Record<string, string> = {
  clients: "Clientes",
  customers: "Clientes",
  services: "Serviços",
  appointments: "Agendamentos",
  schedules: "Agendamentos",
  transactions: "Lançamentos financeiros",
  payments: "Pagamentos",
  expenses: "Despesas",
  products: "Produtos",
  users: "Usuários",
  professionals: "Profissionais",
};
const label = (k: string) => COLLECTION_LABEL[k] ?? k;

type Step = "upload" | "analyzing" | "preview" | "importing" | "done";

export default function ImportPage() {
  return (
    <RequirePermission permission="migrations.run">
      <Import />
    </RequirePermission>
  );
}

function Import() {
  const toast = useToast();
  const confirm = useConfirm();
  const inputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("upload");
  const [file, setFile] = useState<{ name: string; size: number } | null>(null);
  const [snapshot, setSnapshot] = useState<V3Snapshot | null>(null);
  const [preview, setPreview] = useState<MigrationPreviewResponse | null>(null);
  const [result, setResult] = useState<MigrationImportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);

  async function handleFile(f: File) {
    setError(null);
    if (!f.name.toLowerCase().endsWith(".json")) {
      setError("Escolha o arquivo de backup no formato .json exportado da versão anterior.");
      return;
    }
    try {
      const parsed = JSON.parse(await f.text());
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error();
      setFile({ name: f.name, size: f.size });
      setSnapshot(parsed);
      setStep("analyzing");
      const r = await migrationsApi.preview(parsed);
      setPreview(r);
      setStep("preview");
    } catch (e) {
      setStep("upload");
      setError(e instanceof SyntaxError || (e instanceof Error && !e.message) ? "Esse arquivo não parece ser um backup válido (JSON)." : errorMessage(e));
    }
  }

  async function runImport() {
    if (!snapshot) return;
    const ok = await confirm({ title: "Importar agora?", description: "Os registros do arquivo serão adicionados ao sistema. Nada do que já existe será apagado.", confirmLabel: "Importar" });
    if (!ok) return;
    setStep("importing");
    try {
      const r = await migrationsApi.import(snapshot);
      setResult(r);
      setStep("done");
      toast({ kind: "success", title: "Importação concluída" });
    } catch (e) {
      setStep("preview");
      toast({ kind: "error", title: "A importação falhou", description: errorMessage(e) });
    }
  }

  function reset() {
    setStep("upload");
    setFile(null);
    setSnapshot(null);
    setPreview(null);
    setResult(null);
    setError(null);
  }

  const steps = ["Enviar arquivo", "Conferir", "Importar"];
  const stepIndex = { upload: 0, analyzing: 0, preview: 1, importing: 2, done: 3 }[step];

  return (
    <>
      <PageHeader icon={<DatabaseZap className="h-6 w-6" />} title="Importar dados" description="Traga seus dados da versão anterior (V3) do Ateliê." />

      <ol className="mb-6 flex items-center gap-2">
        {steps.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <motion.span animate={{ scale: stepIndex === i ? 1.1 : 1 }} className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold transition-colors", stepIndex > i ? "bg-emerald-500 text-white" : stepIndex === i ? "bg-brand-700 text-white" : "bg-stone-200 text-stone-500")}>
              {stepIndex > i ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
            </motion.span>
            <span className={cn("hidden text-sm font-medium sm:block", stepIndex >= i ? "text-stone-900" : "text-stone-400")}>{s}</span>
            {i < steps.length - 1 && <span className="h-px flex-1 bg-stone-200" />}
          </li>
        ))}
      </ol>

      <AnimatePresence mode="wait">
        {step === "upload" && (
          <motion.div key="up" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}>
            <Card className="p-6">
              <motion.button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
                animate={{ scale: drag ? 1.01 : 1 }}
                className={cn("flex w-full flex-col items-center rounded-2xl border-2 border-dashed px-6 py-14 text-center transition-colors", drag ? "border-brand-500 bg-brand-50" : "border-stone-200 hover:border-brand-300 hover:bg-brand-50/40")}
              >
                <motion.div animate={{ y: drag ? -8 : [0, -6, 0] }} transition={drag ? {} : { duration: 2.4, repeat: Infinity }} className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
                  <UploadCloud className="h-8 w-8" />
                </motion.div>
                <p className="font-display text-lg font-semibold text-stone-900">{drag ? "Pode soltar!" : "Arraste o arquivo de backup aqui"}</p>
                <p className="mt-1 text-sm text-stone-500">ou clique para escolher · formato .json</p>
              </motion.button>
              <input ref={inputRef} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />
              {error && <p className="mt-4 flex items-center gap-2 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700"><AlertTriangle className="h-4 w-4 shrink-0" />{error}</p>}
              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                <Hint icon={<ShieldCheck />} title="Seguro" text="Primeiro mostramos um resumo. Nada é gravado sem você confirmar." />
                <Hint icon={<Copy />} title="Sem apagar nada" text="Os dados que você já tem aqui continuam intactos." />
              </div>
            </Card>
          </motion.div>
        )}

        {(step === "analyzing" || step === "importing") && (
          <motion.div key="busy" initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}>
            <Card className="flex flex-col items-center px-6 py-16">
              <AtelieLoader label={step === "analyzing" ? "Lendo o arquivo e conferindo os dados…" : "Importando… isso pode levar alguns segundos."} />
              {file && <p className="mt-4 flex items-center gap-1.5 text-sm text-stone-400"><FileJson className="h-4 w-4" /> {file.name}</p>}
            </Card>
          </motion.div>
        )}

        {step === "preview" && preview && (
          <motion.div key="pv" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-5">
            <Card className="p-6">
              <div className="mb-5 flex flex-wrap items-center gap-3">
                <FileJson className="h-5 w-5 text-brand-600" />
                <p className="font-medium text-stone-900">{file?.name}</p>
                <span className="text-sm text-stone-400">{file && `${(file.size / 1024).toFixed(0)} KB`}</span>
                <div className="flex-1" />
                {preview.noDataDeletion && <span className="flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700"><ShieldCheck className="h-3.5 w-3.5" /> Nenhum dado será apagado</span>}
              </div>
              <h3 className="mb-3 font-semibold text-stone-900">Encontramos no arquivo:</h3>
              {Object.keys(preview.preview.counts).length ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {Object.entries(preview.preview.counts).map(([k, v], i) => (
                    <motion.div key={k} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-2xl bg-stone-50 p-4">
                      <p className="text-sm text-stone-500">{label(k)}</p>
                      <p className="font-display text-2xl font-semibold text-stone-900"><CountUp value={v} /></p>
                    </motion.div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-stone-500">Nenhuma coleção reconhecida no arquivo.</p>
              )}
            </Card>

            <div className="grid gap-3 sm:grid-cols-3">
              <Issue icon={<AlertTriangle />} label="Registros inválidos" value={preview.preview.invalid} text="Serão ignorados por falta de dados obrigatórios." />
              <Issue icon={<Copy />} label="Duplicados" value={preview.preview.duplicates} text="Já existem aqui e não serão repetidos." />
              <Issue icon={<Link2Off />} label="Sem vínculo" value={preview.preview.orphans} text="Apontam para algo que não existe no arquivo." />
            </div>

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="outline" onClick={reset}><RotateCcw className="h-4 w-4" /> Escolher outro arquivo</Button>
              <Button onClick={runImport}><FileUp className="h-4 w-4" /> Importar dados</Button>
            </div>
          </motion.div>
        )}

        {step === "done" && result && (
          <motion.div key="done" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 22 }}>
            <Card className="relative overflow-hidden px-6 py-12 text-center">
              {Array.from({ length: 14 }).map((_, i) => (
                <motion.span key={i} className="absolute top-1/3 left-1/2 h-2 w-2 rounded-full" style={{ background: ["#963f75", "#2a7ab0", "#f59e0b", "#10b981"][i % 4] }} initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos((i / 14) * Math.PI * 2) * 180, y: Math.sin((i / 14) * Math.PI * 2) * 120, opacity: 0 }} transition={{ duration: 1.2, ease: "easeOut" }} />
              ))}
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", delay: 0.15 }} className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <Sparkles className="h-8 w-8" />
              </motion.div>
              <h2 className="font-display text-2xl font-semibold text-stone-900">Tudo importado!</h2>
              <p className="mt-1 text-stone-500">{result.localDataPreserved ? "Seus dados anteriores foram preservados." : "Importação concluída."}</p>
              <div className="mx-auto mt-6 grid max-w-xl gap-3 sm:grid-cols-3">
                {Object.entries(result.imported).map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-stone-50 p-4">
                    <p className="font-display text-2xl font-semibold text-stone-900"><CountUp value={v} /></p>
                    <p className="text-sm text-stone-500">{label(k)}</p>
                  </div>
                ))}
              </div>
              <Button variant="secondary" className="mt-8" onClick={reset}>Importar outro arquivo</Button>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

function Hint({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  return (
    <div className="flex gap-3 rounded-2xl bg-stone-50 p-4">
      <span className="text-brand-600 [&>svg]:h-5 [&>svg]:w-5">{icon}</span>
      <div>
        <p className="text-sm font-semibold text-stone-800">{title}</p>
        <p className="text-sm text-stone-500">{text}</p>
      </div>
    </div>
  );
}

function Issue({ icon, label, value, text }: { icon: React.ReactNode; label: string; value: number; text: string }) {
  const ok = value === 0;
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2">
        <span className={cn("[&>svg]:h-4 [&>svg]:w-4", ok ? "text-emerald-500" : "text-amber-500")}>{ok ? <CheckCircle2 /> : icon}</span>
        <p className="text-sm font-medium text-stone-700">{label}</p>
        <span className={cn("ml-auto font-display text-xl font-semibold", ok ? "text-stone-400" : "text-amber-600")}>{value}</span>
      </div>
      <p className="mt-1 text-xs text-stone-500">{ok ? "Nenhum problema aqui." : text}</p>
    </Card>
  );
}
