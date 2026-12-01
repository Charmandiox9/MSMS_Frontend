export function formatJustificationDate(value: string, locale: string): string {
  try {
    const [year, month, day] = value.slice(0, 10).split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
    const formatted = new Intl.DateTimeFormat(locale, {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(date);
    return formatted.charAt(0).toLocaleUpperCase(locale) + formatted.slice(1);
  } catch {
    return value;
  }
}
