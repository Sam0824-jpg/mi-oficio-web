"use client";

import Link from "next/link";
import { MapPin, Briefcase, DollarSign, Clock, Bookmark, MoreVertical, Pencil, Trash2, Loader2, Share2 } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ApplicationModal } from "@/components/ApplicationModal";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { shareContent } from "@/lib/utils";
import type { Vacante, JobAppConfig } from "./types";
import { parseJson } from "@/lib/parse-json";

function formatTimeAgo(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) return "Hace un momento";
  if (diffInSeconds < 3600) return `Hace ${Math.floor(diffInSeconds / 60)} minutos`;
  if (diffInSeconds < 86400) return `Hace ${Math.floor(diffInSeconds / 3600)} horas`;
  return `Hace ${Math.floor(diffInSeconds / 86400)} días`;
}

export function EmpleoCard({
  empleo,
  myUserId,
  deletingId,
  onToggleSave,
  onRequestDelete,
  onApplied,
}: {
  empleo: Vacante;
  myUserId: number | null;
  deletingId: number | null;
  onToggleSave: (e: React.MouseEvent, vacanteId: number) => void;
  onRequestDelete: (id: number) => void;
  onApplied?: (vacanteId: number) => void;
}) {
  const applied = Boolean(empleo.applications && empleo.applications.length > 0);
  const diasLaborales = parseJson<string[]>(empleo.diasLaborales, []);
  const vacanteConfig = parseJson<JobAppConfig | null>(empleo.applicationConfig, null);

  return (
    <Card id={`vacante-${empleo.id}`} className="flex flex-col hover:border-primary/50 transition-all duration-300 hover:shadow-md h-full">
      <CardHeader>
        <div className="flex justify-between items-start gap-2">
          <div className="flex-1">
            <CardTitle className="text-xl font-semibold leading-tight mb-2">{empleo.titulo}</CardTitle>
            <Button variant="secondary" size="sm" className="h-7 text-xs px-2 pr-3 rounded-full mb-1" asChild>
              <Link href={`/profile/${empleo.oficio.ownerId}?oficioId=${empleo.oficio.id}`}>
                {empleo.oficio.logo ? (
                  <img
                    src={empleo.oficio.logo}
                    alt={empleo.oficio.titulo}
                    className="h-5 w-5 rounded-full mr-2 object-cover border border-white/20"
                  />
                ) : (
                  <Briefcase className="h-3 w-3 mr-1" />
                )}
                {empleo.oficio.titulo}
              </Link>
            </Button>
          </div>
          <div>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground whitespace-nowrap border border-border/50">
              {empleo.tipoHorario === "Rango de Horas" ? "Por Horas" : empleo.tipoHorario}
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="flex-1 space-y-3">
        {(empleo.oficio.localidad || empleo.oficio.estado) && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <MapPin className="h-4 w-4 shrink-0" />
            {[empleo.oficio.localidad, empleo.oficio.estado].filter(Boolean).join(", ")}
          </div>
        )}
        <div className="flex items-center gap-2 text-sm font-medium text-primary">
          <DollarSign className="h-4 w-4 shrink-0" /> {empleo.sueldo || "Pendiente"}
        </div>

        <div className="text-sm text-muted-foreground line-clamp-2 mt-2">
          {empleo.descripcion}
        </div>

        <div className="flex flex-wrap gap-1 mt-2">
          {diasLaborales.map((dia: string) => (
            <span key={dia} className="text-[10px] px-2 py-0.5 rounded-full bg-secondary border border-border/50">
              {dia.slice(0, 3)}
            </span>
          ))}
        </div>

        {empleo.rangoHoras && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
            <Clock className="h-3 w-3 shrink-0" /> {empleo.rangoHoras}
          </div>
        )}
        <div className="flex items-center gap-2 text-xs text-muted-foreground pt-2 border-t border-border/50 mt-2">
          <Clock className="h-3 w-3 shrink-0" /> Publicado {formatTimeAgo(empleo.creadoEn)}
        </div>
      </CardContent>
      <CardFooter className="flex gap-3">
        {applied ? (
          <Button disabled className="flex-1 rounded-full bg-yellow-500/20 text-yellow-600 hover:bg-yellow-500/20 border border-yellow-500/50 cursor-not-allowed">
            Esperando Respuesta
          </Button>
        ) : (
          <div className="flex-1">
            <ApplicationModal
              vacanteId={empleo.id}
              vacanteTitulo={empleo.titulo}
              vacanteConfig={vacanteConfig}
              onApplied={() => onApplied?.(empleo.id)}
            />
          </div>
        )}
        <Button
          variant="outline"
          size="icon"
          className="h-10 w-10 rounded-full shrink-0"
          onClick={(e) => onToggleSave(e, empleo.id)}
        >
          {empleo.savedBy && empleo.savedBy.length > 0 ? (
            <Bookmark className="h-5 w-5 fill-primary text-primary" />
          ) : (
            <Bookmark className="h-5 w-5 text-muted-foreground" />
          )}
        </Button>

        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full shrink-0 -mr-2 text-muted-foreground hover:text-foreground">
                <MoreVertical className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() =>
                  shareContent({
                    title: empleo.titulo,
                    text: `Mira esta vacante en FyNe: ${empleo.titulo}`,
                    url: `${window.location.origin}/empleos?vacanteId=${empleo.id}`,
                  })
                }
              >
                <Share2 className="mr-2 h-4 w-4" /> Compartir
              </DropdownMenuItem>

              {myUserId === empleo.oficio.ownerId && (
                <>
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      window.location.href = `/profile/editar-empleo/${empleo.id}`;
                    }}
                  >
                    <Pencil className="mr-2 h-4 w-4" /> Editar
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="text-red-600 focus:text-red-600"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRequestDelete(empleo.id);
                    }}
                    disabled={deletingId === empleo.id}
                  >
                    {deletingId === empleo.id ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="mr-2 h-4 w-4" />
                    )}
                    Eliminar
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardFooter>
    </Card>
  );
}
