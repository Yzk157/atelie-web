"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/components/auth/auth-provider";
import { FullScreenLoader } from "@/components/ui/loader";

export default function Home() {
  const { user, ready } = useAuth();
  const router = useRouter();
  useEffect(() => {
    if (ready) router.replace(user ? "/painel" : "/entrar");
  }, [ready, user, router]);
  return <FullScreenLoader />;
}
