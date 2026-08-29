"use client";

import { Label } from "@/components/ui/label";
import { SchedulePicker, Schedule } from "@/components/SchedulePicker";

export function ScheduleField({
  schedule,
  onChange,
}: {
  schedule: Schedule;
  onChange: (schedule: Schedule) => void;
}) {
  return (
    <div className="pt-2">
      <Label className="text-sm font-medium mb-2 block">Horario de Atención</Label>
      <SchedulePicker value={schedule} onChange={onChange} />
    </div>
  );
}
