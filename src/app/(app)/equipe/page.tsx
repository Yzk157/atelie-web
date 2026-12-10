"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  KeyRound,
  Mail,
  Plus,
  ShieldCheck,
  User,
  UserPlus,
  UsersRound,
} from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { RequirePermission } from "@/components/auth/require-permission";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/field";
import {
  Avatar,
  Badge,
  Card,
  ErrorState,
  PageHeader,
  listItem,
  type BadgeTone,
} from "@/components/ui/misc";
import { Modal } from "@/components/ui/modal";
import { RowMenu } from "@/components/ui/row-menu";
import { SkeletonRows } from "@/components/ui/skeleton";
import { useConfirm } from "@/components/ui/confirm";
import { useToast } from "@/components/ui/toast";
import { errorMessage } from "@/lib/api/http";
import { teamApi } from "@/lib/api/team";
import type { Role, TeamMember } from "@/lib/api/types";
import { useOnChange, useResource } from "@/lib/hooks";
import { ROLE_DESCRIPTION, ROLE_LABEL } from "@/lib/permissions";
import { cn } from "@/lib/utils";

const ROLE_TONE: Record<Role, BadgeTone> = {
  owner: "brand",
  admin: "blue",
  employee: "amber",
  professional: "green",
};

export default function TeamPage() {
  return (
    <RequirePermission permission="team.view">
      <Team />
    </RequirePermission>
  );
}

function Team() {
  const { user, can } = useAuth();
  const manage = can("team.manage");
  const toast = useToast();
  const confirm = useConfirm();
  const { data, loading, error, reload, setData } = useResource(() =>
    teamApi.list(),
  );
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [open, setOpen] = useState(false);

  async function remove(m: TeamMember) {
    if (
      !(await confirm({
        title: "Remover da equipe?",
        description: `${m.name} perderá o acesso ao sistema.`,
        confirmLabel: "Remover",
        danger: true,
      }))
    )
      return;
    try {
      await teamApi.remove(m.id);
      setData((d) => d?.filter((x) => x.id !== m.id));
      toast({ kind: "success", title: "Pessoa removida da equipe" });
    } catch (e) {
      toast({
        kind: "error",
        title: "Não foi possível remover",
        description: errorMessage(e),
      });
    }
  }

  return (
    <>
      <PageHeader
        icon={<UsersRound className="h-6 w-6" />}
        title="Equipe"
        description="Quem trabalha com você e o que cada pessoa pode ver."
        actions={
          manage && (
            <Button
              onClick={() => {
                setEditing(null);
                setOpen(true);
              }}
            >
              <UserPlus className="h-4 w-4" /> Adicionar pessoa
            </Button>
          )
        }
      />

      <div className="grid gap-5 xl:grid-cols-3 [&>*]:min-w-0">
        <Card className="xl:col-span-2">
          {loading ? (
            <SkeletonRows rows={4} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => reload()} />
          ) : (
            <ul className="divide-y divide-stone-100">
              <AnimatePresence>
                {(data ?? []).map((m, i) => {
                  const isMe = m.id === user?.id;
                  const protectedMember = m.role === "owner" || isMe;
                  return (
                    <motion.li
                      key={m.id}
                      layout
                      custom={i}
                      variants={listItem}
                      initial="hidden"
                      animate="show"
                      exit={{ opacity: 0, x: -20 }}
                      className={cn(
                        "flex items-center gap-3 px-4 py-4 sm:gap-4 sm:px-5",
                        !m.active && "opacity-50",
                      )}
                    >
                      <Avatar name={m.name} />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-stone-900">
                          {m.name}{" "}
                          {isMe && (
                            <span className="text-sm font-normal text-stone-400">
                              (você)
                            </span>
                          )}
                        </p>
                        <p className="truncate text-sm text-stone-500">
                          {m.email || "—"}
                        </p>
                        <Badge
                          tone={ROLE_TONE[m.role]}
                          className="mt-1 sm:hidden"
                        >
                          {ROLE_LABEL[m.role]}
                        </Badge>
                      </div>
                      {!m.active && <Badge>Inativo</Badge>}
                      <Badge
                        tone={ROLE_TONE[m.role]}
                        className="hidden sm:inline-flex"
                      >
                        {ROLE_LABEL[m.role]}
                      </Badge>
                      {manage && !protectedMember ? (
                        <RowMenu
                          onEdit={() => {
                            setEditing(m);
                            setOpen(true);
                          }}
                          onDelete={() => remove(m)}
                        />
                      ) : (
                        <span className="w-9" />
                      )}
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          )}
        </Card>

        <Card className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-brand-600" />
            <h3 className="font-semibold text-stone-900">Perfis de acesso</h3>
          </div>
          <ul className="space-y-4">
            {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
              <li key={r}>
                <Badge tone={ROLE_TONE[r]}>{ROLE_LABEL[r]}</Badge>
                <p className="mt-1 text-sm text-stone-500">
                  {ROLE_DESCRIPTION[r]}
                </p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <MemberForm
        open={open}
        member={editing}
        onClose={() => setOpen(false)}
        onSaved={() => reload(true)}
        canGrantAdmin={user?.role === "owner"}
      />
    </>
  );
}

function MemberForm({
  open,
  member,
  onClose,
  onSaved,
  canGrantAdmin,
}: {
  open: boolean;
  member: TeamMember | null;
  onClose: () => void;
  onSaved: () => void;
  canGrantAdmin: boolean;
}) {
  const toast = useToast();
  const [f, setF] = useState({
    name: "",
    email: "",
    role: "professional" as Role,
    password: "",
    active: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useOnChange(open ? (member ?? "new") : null, (k) => {
    if (!k) return;
    setErrors({});
    setF(
      member
        ? {
            name: member.name,
            email: member.email,
            role: member.role,
            password: "",
            active: member.active,
          }
        : {
            name: "",
            email: "",
            role: "professional",
            password: "",
            active: true,
          },
    );
  });

  const roles: Role[] = canGrantAdmin
    ? ["admin", "employee", "professional"]
    : ["employee", "professional"];

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (f.name.trim().length < 2) errs.name = "Digite o nome.";
    if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(f.email.trim()))
      errs.email = "Digite um e-mail válido.";
    if (!member && f.password.length < 12)
      errs.password = "A senha inicial precisa ter pelo menos 12 caracteres.";
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const body = {
        name: f.name.trim(),
        email: f.email.trim(),
        role: f.role,
        active: f.active,
        ...(f.password ? { password: f.password } : {}),
      };
      if (member) await teamApi.update(member.id, body);
      else await teamApi.create(body);
      toast({
        kind: "success",
        title: member ? "Dados atualizados" : "Pessoa adicionada",
        description: member
          ? undefined
          : "Envie o e-mail e a senha inicial para ela entrar.",
      });
      onSaved();
      onClose();
    } catch (err) {
      toast({
        kind: "error",
        title: "Não foi possível salvar",
        description: errorMessage(err),
      });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={member ? "Editar pessoa" : "Adicionar à equipe"}
      icon={<Plus className="h-5 w-5" />}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="member-form" loading={saving}>
            Salvar
          </Button>
        </>
      }
    >
      <form id="member-form" onSubmit={submit} className="space-y-4">
        <Input
          label="Nome"
          icon={<User />}
          value={f.name}
          onChange={(e) => setF({ ...f, name: e.target.value })}
          error={errors.name}
          autoFocus
        />
        <Input
          label="E-mail de acesso"
          type="email"
          icon={<Mail />}
          value={f.email}
          onChange={(e) => setF({ ...f, email: e.target.value })}
          error={errors.email}
        />
        {!member && (
          <Input
            label="Senha inicial"
            type="password"
            icon={<KeyRound />}
            value={f.password}
            onChange={(e) => setF({ ...f, password: e.target.value })}
            error={errors.password}
            hint="Mínimo de 12 caracteres. A pessoa pode trocar depois."
          />
        )}
        <div>
          <p className="mb-2 text-sm font-medium text-stone-700">
            Perfil de acesso
          </p>
          <div className="space-y-2">
            {roles.map((r) => (
              <label
                key={r}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition",
                  f.role === r
                    ? "border-brand-400 bg-brand-50/60"
                    : "border-stone-200 hover:border-stone-300",
                )}
              >
                <input
                  type="radio"
                  name="role"
                  checked={f.role === r}
                  onChange={() => setF({ ...f, role: r })}
                  className="mt-1 accent-brand-700"
                />
                <span>
                  <span className="block text-sm font-semibold text-stone-900">
                    {ROLE_LABEL[r]}
                  </span>
                  <span className="block text-sm text-stone-500">
                    {ROLE_DESCRIPTION[r]}
                  </span>
                </span>
              </label>
            ))}
          </div>
        </div>
        {member && (
          <label className="flex items-center gap-3 text-sm text-stone-700">
            <input
              type="checkbox"
              checked={f.active}
              onChange={(e) => setF({ ...f, active: e.target.checked })}
              className="h-4 w-4 accent-brand-700"
            />{" "}
            Acesso ativo
          </label>
        )}
      </form>
    </Modal>
  );
}
