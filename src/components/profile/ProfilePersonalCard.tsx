"use client";

import { Mail } from "lucide-react";

interface ProfilePersonalCardProps {
  name?: string;
  email?: string;
  role?: string;
  createdAt?: string;
  activePlan: string;
  isMercaditoUser: boolean;
}

function accountLabel(role: string | undefined, activePlan: string, isMercaditoUser: boolean) {
  if (isMercaditoUser) {
    return activePlan === "MERCADITO_FREE" ? "Mi Mercadito (Gratis)" : "Mi Mercadito";
  }
  if (activePlan !== "PROFESSIONAL_FREE") return "Profesional / Negocio";
  return role === "OWNER" ? "Profesional" : "Cliente / Usuario";
}

export function ProfilePersonalCard({
  name,
  email,
  role,
  createdAt,
  activePlan,
  isMercaditoUser,
}: ProfilePersonalCardProps) {
  const since = createdAt ? new Date(createdAt).toLocaleDateString() : null;
  const label = accountLabel(role, activePlan, isMercaditoUser);
  const labelClass = isMercaditoUser
    ? "text-orange-700 dark:text-orange-300"
    : activePlan !== "PROFESSIONAL_FREE" || role === "OWNER"
      ? "text-blue-700 dark:text-blue-300"
      : "text-foreground";

  return (
    <section className="min-w-0">
      <h2 className="truncate text-lg font-semibold leading-tight">{name}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        <span className={`font-medium ${labelClass}`}>{label}</span>
        {since ? <span> · Desde {since}</span> : null}
      </p>
      {email ? (
        <p className="mt-1 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground">
          <Mail className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate" title={email}>{email}</span>
        </p>
      ) : null}
    </section>
  );
}
