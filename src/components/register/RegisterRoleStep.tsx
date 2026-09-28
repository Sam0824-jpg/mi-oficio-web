"use client";

import { User, Briefcase, Check } from "lucide-react";

const ROLE_OPTIONS = [
  {
    id: "USER" as const,
    icon: User,
    title: "Cliente",
    desc: "Solo quiero buscar y contratar servicios.",
    iconClass: "text-blue-600",
    bgClass: "bg-blue-100 dark:bg-blue-900/20",
  },
  {
    id: "OWNER" as const,
    icon: Briefcase,
    title: "Profesional / Negocio",
    desc: "Ofrezco servicios (ej. Plomero, Abogado, etc.).",
    iconClass: "text-purple-600",
    bgClass: "bg-purple-100 dark:bg-purple-900/20",
  },
];

export function RegisterRoleStep({
  onSelect,
  isLoading = false,
}: {
  onSelect: (role: "USER" | "OWNER") => void;
  isLoading?: boolean;
}) {
  return (
    <div className="grid gap-4">
      {ROLE_OPTIONS.map((option) => (
        <button
          key={option.id}
          type="button"
          disabled={isLoading}
          onClick={() => onSelect(option.id)}
          className="flex items-center p-5 border border-border rounded-xl bg-card hover:bg-accent/50 hover:border-primary/50 transition-all duration-300 gap-5 text-left group relative shadow-sm hover:shadow-md disabled:opacity-60 disabled:pointer-events-none"
        >
          <div className={`p-3 rounded-full ${option.bgClass} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform`}>
            <option.icon className={`h-6 w-6 ${option.iconClass}`} />
          </div>

          <div className="z-10">
            <h3 className="font-bold text-lg mb-1">{option.title}</h3>
            <p className="text-xs text-muted-foreground group-hover:text-foreground/80 leading-relaxed">{option.desc}</p>
          </div>

          <div className="absolute right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
            <Check className="h-5 w-5 text-primary" />
          </div>
        </button>
      ))}
    </div>
  );
}
