/** Lunes 00:00 hora de México, en UTC, para contar cupos semanales. */
export function startOfMexicoWeek(now = new Date()): Date {
  const mexicoOffsetMs = 6 * 60 * 60 * 1000;
  const nowMexico = new Date(now.getTime() - mexicoOffsetMs);
  const day = nowMexico.getUTCDay();
  const diff = day === 0 ? 6 : day - 1;

  const startMexico = new Date(nowMexico);
  startMexico.setUTCDate(nowMexico.getUTCDate() - diff);
  startMexico.setUTCHours(0, 0, 0, 0);

  return new Date(startMexico.getTime() + mexicoOffsetMs);
}
