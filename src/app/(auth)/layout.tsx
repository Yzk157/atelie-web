import { AuthShowcase } from "@/components/auth/showcase";
import { Logo } from "@/components/ui/loader";
import { GuestOnly } from "@/components/auth/guest-only";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <GuestOnly />
      <div className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm">{children}</div>
        </div>
        <p className="text-xs text-stone-400">Ateliê · Gestão simples para negócios de serviço</p>
      </div>
      <AuthShowcase />
    </div>
  );
}
