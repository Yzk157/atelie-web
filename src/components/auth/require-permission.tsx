"use client";

import { Lock } from "lucide-react";
import Link from "next/link";
import type { Permission } from "@/lib/permissions";
import { useAuth } from "./auth-provider";
import { Button } from "../ui/button";
import { Card, EmptyState } from "../ui/misc";

/** Mostra o conteúdo só para quem tem a permissão; os demais veem um aviso amigável. */
export function RequirePermission({ permission, children }: { permission: Permission; children: React.ReactNode }) {
  const { can } = useAuth();
  if (can(permission)) return <>{children}</>;
  return (
    <Card className="mt-10">
      <EmptyState
        icon={<Lock />}
        title="Área restrita"
        description="Seu perfil não tem acesso a esta parte do sistema. Se precisar, peça para o(a) proprietário(a) ou um(a) administrador(a)."
        action={
          <Link href="/painel">
            <Button variant="secondary">Voltar ao início</Button>
          </Link>
        }
      />
    </Card>
  );
}
