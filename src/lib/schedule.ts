/**
 * Un solo criterio de “abierto ahora” para búsqueda y ficha pública.
 * El listado miraba solo open/close; el perfil también exigía `active`.
 */

type DayHours = {
  active?: boolean;
  open?: string;
  close?: string;
};

function mexicoNow(now = new Date()): Date {
  return new Date(now.toLocaleString("en-US", { timeZone: "America/Mexico_City" }));
}

function minutesFromClock(value: string | undefined): number | null {
  if (!value) return null;
  const [hour, minute] = value.split(":").map(Number);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null;
  return hour * 60 + minute;
}

export function isOpenNow(scheduleJson: string | null | undefined, now = new Date()): boolean {
  if (!scheduleJson) return false;
  try {
    const schedule = JSON.parse(scheduleJson) as Record<string, DayHours>;
    const mxTime = mexicoNow(now);
    const dayMap = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
    const today = schedule[dayMap[mxTime.getDay()]];
    if (!today?.active || !today.open || !today.close) return false;

    const open = minutesFromClock(today.open);
    const close = minutesFromClock(today.close);
    if (open == null || close == null) return false;

    const current = mxTime.getHours() * 60 + mxTime.getMinutes();
    return current >= open && current < close;
  } catch {
    return false;
  }
}
