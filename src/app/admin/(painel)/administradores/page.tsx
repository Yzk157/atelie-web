"use client";

import { Mail, Pencil, Plus, Trash2, UserCog } from "lucide-react";
import { useState } from "react";
import { useAdmin } from "@/components/admin/admin-provider";
import { Button } from "@/components/ui/button";
import { useConfirm } from "@/components/ui/confirm";
import { Input } from "@/components/ui/field";
import { Avatar, Badge, Card, ErrorState, PageHeader } from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useToast } from "@/components/ui/toast";
import { adminApi, type PlatformAdmin } from "@/lib/api/admin";
import { errorMessage } from "@/lib/api/http";
import { useResource } from "@/lib/hooks";
import { formatDate, formatTime } from "@/lib/utils";

export default function AdminsPage() {
  const { admin: me } = useAdmin();
  const { data, loading, error, reload } = useResource(() => adminApi.admins(), []);
  const [editing, setEditing] = useState<PlatformAdmin | "new" | null>(null);
  const confirm = useConfirm();
  const toast = useToast();

  async function remove(a: PlatformAdmin) {
    if (!(await confirm({ title: "Remover administrador?", description: `${a.name} perde o acesso ao painel admin.`, confirmLabel: "Remover", danger: true }))) return;
    try {
      await adminApi.removeAdmin(a.id);
      toast({ kind: "success", title: "Administrador removido" });
      reload(true);
    } catch (e) {
      toast({ kind: "error", title: "Não foi possível remover", description: errorMessage(e) });
    }
  }

  return (
    <>
      <PageHeader
        icon={<UserCog className="h-6 w-6" />}
        title="Administradores"
        description="Pessoas com acesso a este painel. Elas controlam as licenças de todas as empresas."
        actions={<Button onClick={() => setEditing("new")}><Plus className="h-4 w-4" /> Novo administrador</Button>}
      />
      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5"><SkeletonRows rows={3} /></div>
        ) : error || !data ? (
          <ErrorState message={error ?? "Erro"} onRetry={() => reload()} />
        ) : (
          <ul className="divide-y divide-stone-100">
            {data.map((a) => (
              <li key={a.id} className="flex items-center gap-3 px-5 py-4">
                <Avatar name={a.name} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-medium text-stone-900">
                    {a.name}
                    {a.id === me?.id && <Badge tone="brand">você</Badge>}
                    {!a.active && <Badge tone="neutral">inativo</Badge>}
                  </p>
                  <p className="truncate text-sm text-stone-500">{a.email}</p>
                  <p className="text-xs text-stone-400">{a.lastLoginAt ? `Último acesso ${formatDate(a.lastLoginAt)} às ${formatTime(a.lastLoginAt)}` : "Nunca entrou"}</p>
                </div>
                <Button size="icon" variant="ghost" onClick={() => setEditing(a)} aria-label={`Editar ${a.name}`}><Pencil className="h-4 w-4" /></Button>
                {a.id !== me?.id && <Button size="icon" variant="ghost" onClick={() => remove(a)} aria-label={`Remover ${a.name}`} className="text-red-600"><Trash2 className="h-4 w-4" /></Button>}
              </li>
            ))}
          </ul>
        )}
      </Card>
      {editing && <AdminForm key={editing === "new" ? "new" : editing.id} admin={editing === "new" ? null : editing} self={editing !== "new" && editing.id === me?.id} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); reload(true); }} />}
    </>
  );
}

function AdminForm({ admin, self, onClose, onSaved }: { admin: PlatformAdmin | null; self: boolean; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(admin?.name ?? "");
  const [email, setEmail] = useState(admin?.email ?? "");
  const [password, setPassword] = useState("");
  const [active, setActive] = useState(admin?.active ?? true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const toast = useToast();

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setError("Informe o nome.");
    if (!admin && password.length < 12) return setError("A senha precisa ter pelo menos 12 caracteres.");
    if (admin && password && password.length < 12) return setError("A nova senha precisa ter pelo menos 12 caracteres.");
    setBusy(true);
    setError(null);
    try {
      const input = { name: name.trim(), email: email.trim(), active, ...(password ? { password } : {}) };
      if (admin) await adminApi.updateAdmin(admin.id, input);
      else await adminApi.createAdmin({ ...input, password });
      toast({ kind: "success", title: admin ? "Administrador atualizado" : "Administrador criado" });
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={admin ? "Editar administrador" : "Novo administrador"}
      icon={<UserCog className="h-5 w-5" />}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" form="admin-form" loading={busy}>Salvar</Button>
        </>
      }
    >
      <form id="admin-form" onSubmit={submit} className="space-y-4">
        <Input label="Nome" value={name} onChange={(e) => setName(e.target.value)} required />
        <Input label="E-mail" type="email" icon={<Mail />} value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Input label={admin ? "Nova senha" : "Senha"} optional={!!admin} type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} hint={admin ? "Deixe em branco para manter a atual." : "Mínimo de 12 caracteres."} />
        <label className="flex items-center gap-2 text-sm text-stone-700">
          <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={active} disabled={self} onChange={(e) => setActive(e.target.checked)} />
          Acesso ativo {self && <span className="text-stone-400">(você não pode desativar a si mesmo)</span>}
        </label>
        {error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm text-red-700">{error}</p>}
      </form>
    </Modal>
  );
}
