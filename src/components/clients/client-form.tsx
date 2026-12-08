"use client";

import { NotebookPen, Phone, User, UserPlus, UserRoundPen } from "lucide-react";
import { useState } from "react";
import { useOnChange } from "@/lib/hooks";
import { Button } from "../ui/button";
import { Input, Textarea } from "../ui/field";
import { Modal } from "../ui/modal";
import { useToast } from "../ui/toast";
import { clientsApi } from "@/lib/api/clients";
import { ApiError, errorMessage } from "@/lib/api/http";
import type { Client } from "@/lib/api/types";
import { maskPhone } from "@/lib/utils";

interface Props {
  open: boolean;
  client: Client | null;
  onClose: () => void;
  onSaved: () => void;
}

export function ClientForm({ open, client, onClose, onSaved }: Props) {
  const toast = useToast();
  const [form, setForm] = useState({ name: "", phone: "", notes: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useOnChange(open ? (client ?? "new") : null, (k) => {
    if (!k) return;
    setForm({ name: client?.name ?? "", phone: client?.phone ?? "", notes: client?.notes ?? "" });
    setErrors({});
  });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      setErrors({ name: "O nome precisa ter pelo menos 2 letras." });
      return;
    }
    setSaving(true);
    try {
      const body = { name: form.name.trim(), phone: form.phone.trim(), notes: form.notes.trim() };
      if (client) await clientsApi.update(client.id, body);
      else await clientsApi.create(body);
      toast({ kind: "success", title: client ? "Cliente atualizado" : "Cliente cadastrado", description: body.name });
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError && err.status === 400) setErrors({ name: err.message });
      toast({ kind: "error", title: "Não foi possível salvar", description: errorMessage(err) });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={client ? "Editar cliente" : "Novo cliente"}
      description={client ? "Atualize as informações e salve." : "Só o nome é obrigatório. O resto você completa depois."}
      icon={client ? <UserRoundPen className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="client-form" loading={saving}>
            {client ? "Salvar alterações" : "Cadastrar cliente"}
          </Button>
        </>
      }
    >
      <form id="client-form" onSubmit={submit} className="space-y-4">
        <Input label="Nome completo" icon={<User />} placeholder="Ex.: Maria da Silva" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} maxLength={160} autoFocus />
        <Input label="Telefone / WhatsApp" optional icon={<Phone />} placeholder="(11) 99999-9999" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: maskPhone(e.target.value) })} maxLength={40} />
        <Textarea
          label="Observações"
          optional
          placeholder="Preferências, alergias, aniversário…"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          maxLength={5000}
          hint={`${form.notes.length}/5000`}
        />
        <p className="flex items-center gap-1.5 text-xs text-stone-400">
          <NotebookPen className="h-3.5 w-3.5" /> As observações aparecem para toda a equipe.
        </p>
      </form>
    </Modal>
  );
}
