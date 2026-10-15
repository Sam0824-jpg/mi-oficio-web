"use client";

import { Button } from "@/components/ui/button";
import { CheckCircle2, Loader2, AlertCircle, ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export type ReturnStatus = "open" | "complete" | "missing_session" | "sync_failed" | null;

function AppReturnLink({ href }: { href?: string | null }) {
  if (!href) return null;
  return (
    <Button size="lg" variant="outline" className="w-full rounded-xl" asChild>
      <a href={href}>Volver a la app</a>
    </Button>
  );
}

export function ReturnStatusView({
  status,
  profileHref,
  onRetry,
  syncError,
  appHref,
}: {
  status: ReturnStatus;
  profileHref: string;
  onRetry: () => void;
  syncError?: string | null;
  appHref?: string | null;
}) {
  if (status === "open") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100/80 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 p-4">
        <div className="max-w-md w-full bg-background rounded-3xl shadow-xl p-8 text-center space-y-6 border border-border/60">
          <div className="w-16 h-16 bg-amber-50 dark:bg-amber-950/30 rounded-2xl flex items-center justify-center mx-auto">
            <AlertCircle className="h-8 w-8 text-amber-500" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold tracking-tight">Pago Pendiente</h1>
            <p className="text-muted-foreground text-sm leading-relaxed">
              El pago aún no se ha completado. Esto puede tardar unos momentos en procesarse.
            </p>
          </div>
          <div className="flex flex-col gap-3">
            <Button size="lg" onClick={onRetry} variant="outline" className="w-full rounded-xl">
              Verificar de nuevo
            </Button>
            <AppReturnLink href={appHref} />
            <Button size="lg" className="w-full rounded-xl" asChild>
              <Link href="/profile">Ir a mi Perfil</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (status === "sync_failed") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100/80 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 p-4">
        <div className="max-w-md w-full bg-background rounded-3xl shadow-xl p-8 text-center space-y-6 border border-border/60">
          <div className="w-16 h-16 bg-amber-50 dark:bg-amber-950/30 rounded-2xl flex items-center justify-center mx-auto">
            <AlertCircle className="h-8 w-8 text-amber-500" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold tracking-tight">No pudimos confirmar tu pago</h1>
            <p className="text-muted-foreground text-sm leading-relaxed">
              El cargo puede haberse realizado. Reintenta la verificación antes de volver a pagar.
            </p>
            {syncError ? (
              <p className="text-red-600 dark:text-red-400 text-sm leading-relaxed">{syncError}</p>
            ) : null}
          </div>
          <div className="flex flex-col gap-3">
            <Button size="lg" onClick={onRetry} variant="outline" className="w-full rounded-xl">
              Verificar de nuevo
            </Button>
            <AppReturnLink href={appHref} />
            <Button size="lg" className="w-full rounded-xl" asChild>
              <Link href="/profile">Ir a mi Perfil</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (status === "complete") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100/80 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 p-4 animate-in fade-in duration-700">
        <div className="fixed inset-0 pointer-events-none overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-2 h-2 bg-emerald-400 rounded-full opacity-60 animate-bounce" style={{ animationDelay: "0.1s", animationDuration: "2s" }} />
          <div className="absolute top-1/3 right-1/3 w-3 h-3 bg-blue-400 rounded-full opacity-40 animate-bounce" style={{ animationDelay: "0.5s", animationDuration: "2.5s" }} />
          <div className="absolute bottom-1/3 left-1/3 w-2 h-2 bg-amber-400 rounded-full opacity-50 animate-bounce" style={{ animationDelay: "0.3s", animationDuration: "1.8s" }} />
          <div className="absolute top-1/2 right-1/4 w-1.5 h-1.5 bg-purple-400 rounded-full opacity-50 animate-bounce" style={{ animationDelay: "0.7s", animationDuration: "2.2s" }} />
        </div>

        <div className="max-w-md w-full relative z-10">
          <div className="flex items-center justify-center gap-2 mb-8">
            <div className="relative w-8 h-8">
              <Image src="/3.png" alt="FyNe" fill className="object-contain dark:invert" />
            </div>
            <span className="font-bold text-lg tracking-tight">FyNe</span>
          </div>

          <div className="bg-background rounded-3xl shadow-2xl shadow-black/5 dark:shadow-black/20 p-8 text-center space-y-6 border border-border/60 overflow-hidden relative">
            <div className="absolute inset-0 bg-gradient-to-b from-emerald-50/50 to-transparent dark:from-emerald-950/20 pointer-events-none" />

            <div className="relative">
              <div className="relative inline-flex">
                <div className="absolute inset-0 bg-emerald-400/20 rounded-full blur-xl scale-150" />
                <div className="relative w-20 h-20 bg-gradient-to-br from-emerald-100 to-emerald-50 dark:from-emerald-900/40 dark:to-emerald-800/20 rounded-full flex items-center justify-center mx-auto border border-emerald-200/50 dark:border-emerald-800/50 shadow-lg shadow-emerald-500/10">
                  <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-500" />
                </div>
              </div>

              <div className="space-y-2 mt-6">
                <div className="flex items-center justify-center gap-2">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  <h1 className="text-2xl font-bold tracking-tight">¡Suscripción Activada!</h1>
                  <Sparkles className="h-4 w-4 text-amber-500" />
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed">
                  Tu plan ha sido actualizado exitosamente. Ya puedes disfrutar de todos los beneficios.
                </p>
              </div>

              <div className="p-4 bg-muted/30 rounded-xl text-sm text-muted-foreground border border-border/40 mt-6">
                <p className="flex items-center justify-center gap-2">
                  <svg className="h-4 w-4 text-muted-foreground/60" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="2" y="4" width="20" height="16" rx="2"/>
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                  </svg>
                  Hemos enviado un recibo a tu correo electrónico
                </p>
              </div>

              {appHref ? (
                <Button size="lg" className="w-full rounded-xl font-semibold shadow-lg mt-6 h-12 text-base" asChild>
                  <a href={appHref}>Volver a la app</a>
                </Button>
              ) : (
                <Button size="lg" className="w-full rounded-xl font-semibold shadow-lg mt-6 h-12 text-base group" asChild>
                  <Link href={profileHref}>
                    Ir a mi Perfil
                    <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (status === "missing_session") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100/80 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950 p-4">
        <div className="max-w-md w-full bg-background rounded-3xl shadow-xl p-8 text-center space-y-6 border border-border/60">
          <div className="w-16 h-16 bg-red-50 dark:bg-red-950/30 rounded-2xl flex items-center justify-center mx-auto">
            <AlertCircle className="h-8 w-8 text-red-500" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold">Sesión Inválida</h1>
            <p className="text-sm text-muted-foreground">No se encontró una sesión de pago válida.</p>
          </div>
          <AppReturnLink href={appHref} />
          <Button size="lg" className="w-full rounded-xl" asChild>
            <Link href="/profile">Volver al Inicio</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-gray-50 via-white to-gray-100/80 dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950">
      <div className="flex flex-col items-center gap-4">
        <div className="h-12 w-12 rounded-2xl bg-muted/50 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-foreground/30" />
        </div>
        <p className="text-sm text-muted-foreground font-medium">Verificando tu pago...</p>
      </div>
    </div>
  );
}
