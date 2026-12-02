/** "2026-07-17" -> "17 jul 2026" / "Jul 17, 2026" / "17 juil. 2026". */
export function formatDate(isoDate: string, locale: string): string {
  const d = new Date(`${isoDate.slice(0, 10)}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(d);
}
