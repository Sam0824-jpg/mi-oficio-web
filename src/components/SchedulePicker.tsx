"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface DaySchedule {
  open: string;
  close: string;
  active: boolean;
}

export interface Schedule {
  mon: DaySchedule;
  tue: DaySchedule;
  wed: DaySchedule;
  thu: DaySchedule;
  fri: DaySchedule;
  sat: DaySchedule;
  sun: DaySchedule;
}

interface SchedulePickerProps {
  value: Schedule;
  onChange: (schedule: Schedule) => void;
}

const DAYS: { key: keyof Schedule; label: string }[] = [
  { key: "mon", label: "Lunes" },
  { key: "tue", label: "Martes" },
  { key: "wed", label: "Miércoles" },
  { key: "thu", label: "Jueves" },
  { key: "fri", label: "Viernes" },
  { key: "sat", label: "Sábado" },
  { key: "sun", label: "Domingo" },
];

export function SchedulePicker({ value, onChange }: SchedulePickerProps) {
  const handleToggleDay = (dayKey: keyof Schedule) => {
    const newSchedule = { ...value };
    newSchedule[dayKey] = {
      ...newSchedule[dayKey],
      active: !newSchedule[dayKey].active,
    };
    onChange(newSchedule);
  };

  const handleTimeChange = (
    dayKey: keyof Schedule,
    field: "open" | "close",
    time: string
  ) => {
    const newSchedule = { ...value };
    newSchedule[dayKey] = {
      ...newSchedule[dayKey],
      [field]: time,
    };
    onChange(newSchedule);
  };

  return (
    <div className="space-y-4 bg-card rounded-xl border shadow-sm overflow-hidden">
      <div className="bg-muted/30 px-4 py-3 border-b">
        <h3 className="font-semibold text-sm text-foreground">Horario de Atención</h3>
      </div>
      <div className="divide-y">
        {DAYS.map((day) => {
          const schedule = value[day.key];
          return (
            <div key={day.key} className="flex items-center justify-between p-3 gap-3">
              <div className="flex items-center gap-3 w-[110px] shrink-0">
                <Switch
                  checked={schedule.active}
                  onCheckedChange={() => handleToggleDay(day.key)}
                />
                <span className={cn("font-medium text-sm transition-colors", schedule.active ? "text-foreground" : "text-muted-foreground")}>{day.label}</span>
              </div>
              
              {schedule.active ? (
                <div className="flex items-center gap-1.5 flex-1 justify-end animate-in fade-in slide-in-from-right-2 duration-200 overflow-hidden">
                  <div className="relative flex-shrink-0">
                    <Input
                      type="time"
                      value={schedule.open}
                      onChange={(e) => handleTimeChange(day.key, "open", e.target.value)}
                      className="bg-secondary/30 border-transparent focus-visible:ring-primary/30 h-8 w-[75px] sm:w-[90px] text-[11px] sm:text-xs rounded-lg text-center font-medium shadow-sm hover:bg-secondary/50 transition-colors px-0.5"
                    />
                  </div>
                  <span className="text-muted-foreground text-xs font-medium flex-shrink-0">-</span>
                  <div className="relative flex-shrink-0">
                    <Input
                      type="time"
                      value={schedule.close}
                      onChange={(e) => handleTimeChange(day.key, "close", e.target.value)}
                      className="bg-secondary/30 border-transparent focus-visible:ring-primary/30 h-8 w-[75px] sm:w-[90px] text-[11px] sm:text-xs rounded-lg text-center font-medium shadow-sm hover:bg-secondary/50 transition-colors px-0.5"
                    />
                  </div>
                </div>
              ) : (
                <div className="flex-1 text-right text-xs text-muted-foreground italic pr-2">
                  Cerrado
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// Simple internal Switch component to avoid extra dependencies if not present
function Switch({ checked, onCheckedChange }: { checked: boolean; onCheckedChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onCheckedChange}
      className={cn(
        "peer inline-flex h-6 w-10 shrink-0 cursor-pointer items-center rounded-full border-2 transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50",
        checked 
          ? "bg-green-500 border-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]" 
          : "bg-zinc-600 border-zinc-500 hover:bg-zinc-500"
      )}
    >
      <span
        className={cn(
          "pointer-events-none block h-5 w-5 rounded-full bg-white shadow-md ring-0 transition-all duration-300",
          checked ? "translate-x-4" : "translate-x-0"
        )}
      />
    </button>
  );
}
