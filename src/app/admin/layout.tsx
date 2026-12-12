import type { Metadata } from "next";
import { AdminProvider } from "@/components/admin/admin-provider";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin Ateliê" } };

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <AdminProvider>{children}</AdminProvider>;
}
