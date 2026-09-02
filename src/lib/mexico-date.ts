export const MEXICO_TZ = "America/Mexico_City";

const YMD: Intl.DateTimeFormatOptions = {
  timeZone: MEXICO_TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
};

export function formatMexicoYmd(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", YMD).format(date);
}

export function formatMexicoDate(date: Date): string {
  return date.toLocaleDateString("es-MX", {
    timeZone: MEXICO_TZ,
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function formatMexicoDateTime(date: Date): string {
  return date.toLocaleDateString("es-MX", {
    timeZone: MEXICO_TZ,
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function sameMexicoDay(a: Date | string, b: Date | string): boolean {
  return formatMexicoYmd(new Date(a)) === formatMexicoYmd(new Date(b));
}

export function sameMexicoMonth(a: Date | string, b: Date | string): boolean {
  const left = formatMexicoYmd(new Date(a)).slice(0, 7);
  const right = formatMexicoYmd(new Date(b)).slice(0, 7);
  return left === right;
}

/** YYYY-MM-DD local, or an ISO/datetime string reduced to the Mexico calendar day. */
export function parseLocalDateParam(value: string | null): Date {
  if (!value) return new Date();
  const ymd = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (ymd) {
    return new Date(Number(ymd[1]), Number(ymd[2]) - 1, Number(ymd[3]), 12, 0, 0);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return new Date();
  const [year, month, day] = formatMexicoYmd(parsed).split("-").map(Number);
  return new Date(year, month - 1, day, 12, 0, 0);
}
