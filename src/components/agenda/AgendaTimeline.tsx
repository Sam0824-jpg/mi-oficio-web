"use client";

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar, Check, Clock, Loader2, User, Briefcase } from "lucide-react";
import { format, isSameDay } from "date-fns";
import { es } from "date-fns/locale";
import type { AgendaViewMode, ScheduledService } from "./types";
import { formatMexicoYmd } from "@/lib/mexico-date";

function formatMexicoTime(iso: string) {
  return new Date(iso).toLocaleTimeString("es-MX", {
    timeZone: "America/Mexico_City",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatMexicoDayMonth(iso: string) {
  const [year, month, day] = formatMexicoYmd(new Date(iso)).split("-");
  return `${day}/${month}`;
}

function getServiceContext(service: ScheduledService, myUserId: number) {
  const isClient = service.clientId === myUserId;
  return {
    isClient,
    title: isClient ? service.oficio.titulo : service.client.name,
    subtitle: isClient ? service.oficio.titulo : service.client.email,
    icon: isClient ? Briefcase : User,
  };
}

function canMarkCompleted(scheduledDate: string) {
  const at = new Date(scheduledDate).getTime();
  return Number.isFinite(at) && Date.now() >= at;
}

export function AgendaTimeline({
  selectedDate,
  viewMode,
  displayedServices,
  myUserId,
  updatingId,
  onComplete,
}: {
  selectedDate: Date;
  viewMode: AgendaViewMode;
  displayedServices: ScheduledService[];
  myUserId: number;
  updatingId: number | null;
  onComplete: (id: number) => void;
}) {
  return (
    <div className="lg:col-span-4">
      <Card className="h-full border-none shadow-lg bg-background/80 backdrop-blur rounded-3xl overflow-hidden sticky top-6">
        <CardHeader className="bg-secondary/20 pb-4 border-b">
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-base font-bold text-primary uppercase tracking-wide">
                {viewMode === "MONTH" ? (
                  `Mes de ${format(selectedDate, "MMMM", { locale: es })}`
                ) : (
                  isSameDay(selectedDate, new Date()) ? "Hoy" : format(selectedDate, "EEEE", { locale: es })
                )}
              </CardTitle>
              <CardDescription className="text-xs font-medium text-foreground/80 mt-1">
                {viewMode === "MONTH" ? "Resumen de Servicios" : format(selectedDate, "d MMMM yyyy", { locale: es })}
              </CardDescription>
            </div>
            <div className="text-xs font-bold bg-primary/10 text-primary px-3 py-1 rounded-full">
              {displayedServices.length} Citas
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0 overflow-y-auto max-h-[600px] scrollbar-hide">
          {displayedServices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-6">
              <div className="h-24 w-24 bg-muted/30 rounded-full flex items-center justify-center mb-4">
                <Calendar className="h-10 w-10 text-muted-foreground/40" />
              </div>
              <p className="font-medium text-foreground">Sin actividades</p>
              <p className="text-sm text-muted-foreground mt-1 max-w-[200px]">
                {viewMode === "MONTH"
                  ? "No tienes servicios programados para este mes."
                  : "No tienes servicios programados para este día."}
              </p>
            </div>
          ) : (
            <div className="relative p-6 space-y-8">
              <div className="absolute left-[2.25rem] top-6 bottom-6 w-px bg-border/60" />

              {displayedServices.map((service) => (
                <div key={service.id} className="relative pl-10 group">
                  {(() => {
                    const { title } = getServiceContext(service, myUserId);
                    return (
                      <>
                        <div className="absolute left-0 top-0 h-16 flex flex-col items-center">
                          <div className="z-10 bg-primary text-primary-foreground text-[10px] font-bold px-1.5 py-0.5 rounded shadow-sm mb-1">
                            {formatMexicoTime(service.scheduledDate)}
                          </div>
                          {viewMode === "MONTH" && (
                            <div className="z-10 text-[9px] text-muted-foreground font-bold mb-1">
                              {formatMexicoDayMonth(service.scheduledDate)}
                            </div>
                          )}
                          <div className="w-2.5 h-2.5 rounded-full border-2 border-primary bg-background z-10 group-hover:bg-primary transition-colors" />
                        </div>

                        <div className="bg-card border rounded-2xl p-4 shadow-sm hover:shadow-md transition-all hover:border-primary/30 group-hover:-translate-y-0.5">
                          <div className="flex justify-between items-start mb-2">
                            <div className="flex flex-col">
                              {viewMode === "MONTH" && (
                                <span className="text-[10px] font-bold text-primary mb-0.5 uppercase">
                                  {new Date(service.scheduledDate).toLocaleDateString("es-MX", {
                                    timeZone: "America/Mexico_City",
                                    weekday: "long",
                                    day: "numeric",
                                  })}
                                </span>
                              )}
                              <h4 className="font-bold text-sm text-foreground line-clamp-1">
                                {title}
                              </h4>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="text-[10px] font-bold bg-green-100 text-green-700 px-2 py-0.5 rounded-full border border-green-200">
                                CONFIRMADO
                              </span>
                            </div>
                          </div>

                          <div className="space-y-2">
                            <div className="flex items-start gap-2 text-xs text-secondary-foreground italic">
                              <Clock className="h-3.5 w-3.5 shrink-0 text-primary mt-0.5" />
                              <span className="line-clamp-2">"{service.description}"</span>
                            </div>
                            {canMarkCompleted(service.scheduledDate) && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                className="mt-2 h-8 rounded-full text-xs gap-1.5"
                                disabled={updatingId === service.id}
                                onClick={() => onComplete(service.id)}
                              >
                                {updatingId === service.id ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                ) : (
                                  <Check className="h-3.5 w-3.5" />
                                )}
                                Marcar como realizado
                              </Button>
                            )}
                          </div>
                        </div>
                      </>
                    );
                  })()}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
