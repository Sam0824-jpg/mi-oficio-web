"use client";

import { Card, CardContent } from "@/components/ui/card";
import { User, Mail, Calendar } from "lucide-react";

interface ProfilePersonalCardProps {
  name?: string;
  email?: string;
  role?: string;
  createdAt?: string;
  activePlan: string;
  isMercaditoUser: boolean;
}

export function ProfilePersonalCard({
  name,
  email,
  role,
  createdAt,
  activePlan,
  isMercaditoUser,
}: ProfilePersonalCardProps) {
  return (
    <Card className="rounded-2xl border-border/50 shadow-sm overflow-hidden">
      <div className="bg-muted/30 px-5 py-3 border-b border-border/50">
        <div className="flex items-center gap-2 font-semibold text-sm">
          <User className="h-4 w-4" /> Información Personal
        </div>
      </div>
      <CardContent className="grid gap-4 md:grid-cols-2 p-5 text-sm">
        <div className="flex flex-col">
          <label className="text-xs text-muted-foreground mb-0.5">Nombre Completo</label>
          <div className="font-medium text-sm">{name}</div>
        </div>
        <div className="flex flex-col">
          <label className="text-xs text-muted-foreground mb-0.5">Correo Electrónico</label>
          <div className="flex items-center gap-1.5 font-medium text-sm break-all">
            <Mail className="h-3.5 w-3.5 text-muted-foreground shrink-0" /> {email}
          </div>
        </div>
        <div className="flex flex-col">
          <label className="text-xs text-muted-foreground mb-1">Tipo de Cuenta</label>
          <div className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium w-fit ${
            isMercaditoUser
              ? "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300"
              : (activePlan !== "PROFESSIONAL_FREE" || role === "OWNER" ? "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300" : "bg-secondary text-secondary-foreground")
          }`}>
            {isMercaditoUser
              ? (activePlan === "MERCADITO_FREE" ? "Mi Mercadito (Gratis)" : "Mi Mercadito")
              : (activePlan !== "PROFESSIONAL_FREE"
                ? "Profesional / Negocio"
                : (role === "OWNER" ? "Profesional" : "Cliente / Usuario"))}
          </div>
        </div>
        <div className="flex flex-col">
          <label className="text-xs text-muted-foreground mb-0.5">Miembro desde</label>
          <div className="flex items-center gap-1.5 text-sm text-foreground">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
            {createdAt ? new Date(createdAt).toLocaleDateString() : "-"}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
