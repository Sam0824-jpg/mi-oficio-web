"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { format, startOfMonth, endOfMonth, eachDayOfInterval, addMonths, isSameDay } from "date-fns";
import { es } from "date-fns/locale";
import type { AgendaViewMode, ScheduledService } from "./types";
import { sameMexicoDay, sameMexicoMonth } from "@/lib/mexico-date";

export function AgendaCalendar({
  services,
  selectedDate,
  viewMode,
  onSelectDate,
  onViewMonth,
}: {
  services: ScheduledService[];
  selectedDate: Date;
  viewMode: AgendaViewMode;
  onSelectDate: (date: Date, view?: AgendaViewMode) => void;
  onViewMonth: () => void;
}) {
  const monthStart = startOfMonth(selectedDate);
  const monthEnd = endOfMonth(selectedDate);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  const handlePrevMonth = () => onSelectDate(addMonths(selectedDate, -1));
  const handleNextMonth = () => onSelectDate(addMonths(selectedDate, 1));
  const handleToday = () => onSelectDate(new Date(), "DAY");

  return (
    <div className="lg:col-span-8 space-y-8 min-w-0">
      <div className="space-y-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div>
            <h2 className="text-2xl font-bold capitalize flex items-center gap-2 text-foreground">
              {format(selectedDate, "MMMM yyyy", { locale: es })}
            </h2>
            <p className="text-sm text-muted-foreground hidden md:block">
              Selecciona un día para ver tus servicios
            </p>
          </div>

          <div className="flex items-center gap-2 bg-card border shadow-sm p-1.5 rounded-xl">
            <Button variant="ghost" size="icon" className="h-9 w-9 hover:bg-secondary rounded-lg" onClick={handlePrevMonth}>
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="sm" className="h-9 text-xs font-semibold px-4 hover:bg-secondary rounded-lg uppercase tracking-wide" onClick={handleToday}>
              MES
            </Button>
            <Button variant="ghost" size="icon" className="h-9 w-9 hover:bg-secondary rounded-lg" onClick={handleNextMonth}>
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <div className="flex w-full overflow-x-auto py-4 gap-2 md:gap-4 snap-x scrollbar-hide">
          {daysInMonth.map((day, idx) => {
            const dayServices = services.filter((s) => sameMexicoDay(s.scheduledDate, day));
            const isSelected = isSameDay(day, selectedDate) && viewMode === "DAY";
            const isToday = isSameDay(day, new Date());
            const hasEvents = dayServices.length > 0;

            return (
              <div
                key={idx}
                onClick={() => onSelectDate(day, "DAY")}
                className={`
                                    min-w-[45px] md:min-w-[55px] flex-1 snap-center shrink-0
                                    group flex flex-col items-center justify-center py-8 md:py-10 rounded-full cursor-pointer transition-all duration-300 relative overflow-hidden
                                    ${isSelected ? "bg-primary text-primary-foreground shadow-xl scale-110 z-10" : "bg-card border shadow-sm hover:border-primary/50 hover:bg-accent hover:-translate-y-1"}
                                    ${isToday && !isSelected ? "ring-2 ring-primary/20 bg-primary/5" : ""}
                                `}
              >
                <span className={`text-[10px] uppercase font-bold tracking-widest mb-1.5 ${isSelected ? "text-primary-foreground/90" : "text-muted-foreground"}`}>
                  {format(day, "EEE", { locale: es }).slice(0, 3)}
                </span>
                <span className={`text-xl md:text-2xl font-black ${isSelected ? "text-primary-foreground" : "text-foreground"}`}>
                  {format(day, "d")}
                </span>

                <div className="flex gap-1 mt-3 h-1.5">
                  {hasEvents && (
                    <div className={`h-1.5 w-1.5 rounded-full ${isSelected ? "bg-white" : "bg-primary"}`} />
                  )}
                  {dayServices.length > 1 && (
                    <div className={`h-1.5 w-1.5 rounded-full ${isSelected ? "bg-white/60" : "bg-primary/40"}`} />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card
          onClick={() => onSelectDate(new Date(), "DAY")}
          className="bg-gradient-to-br from-primary/5 to-primary/10 border-none shadow-sm hover:shadow-md transition-all cursor-pointer hover:ring-2 hover:ring-primary/20"
        >
          <CardContent className="p-6 flex flex-col items-center text-center justify-center h-full">
            <span className="text-3xl font-black text-primary">{services.filter((s) => sameMexicoDay(s.scheduledDate, new Date())).length}</span>
            <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider mt-2">Citas Hoy</span>
          </CardContent>
        </Card>
        <Card
          onClick={onViewMonth}
          className={`bg-gradient-to-br from-orange-500/5 to-orange-500/10 border-none shadow-sm hover:shadow-md transition-all cursor-pointer ${
            viewMode === "MONTH" ? "ring-2 ring-orange-500 ring-offset-2" : "hover:ring-2 hover:ring-orange-500/20"
          }`}
        >
          <CardContent className="p-6 flex flex-col items-center text-center justify-center h-full">
            <span className="text-3xl font-black text-orange-600">
              {services.filter((s) => sameMexicoMonth(s.scheduledDate, selectedDate)).length}
            </span>
            <span className="text-xs text-muted-foreground font-bold uppercase tracking-wider mt-2">Total Mes</span>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
