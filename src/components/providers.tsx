"use client";

import { MotionConfig } from "motion/react";
import { AuthProvider } from "./auth/auth-provider";
import { ConfirmProvider } from "./ui/confirm";
import { ToastProvider } from "./ui/toast";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <ToastProvider>
          <ConfirmProvider>{children}</ConfirmProvider>
        </ToastProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
