/**
 * Formatação de datas e horários com a Intl API (com cache de formatadores).
 *
 * DateStrings não têm fuso: são formatadas em UTC ao meio-dia, o que garante o
 * dia correto em qualquer ambiente. Instantes são formatados no fuso da agenda.
 */
import { addDays } from "../core/dates/calendar";
import type { DateRange, ListRange } from "../core/dates/ranges";
import type { DateString, ScheduleView, Weekday } from "../types";

export type HourCycle = "12h" | "24h" | "auto";

const formatters = new Map<string, Intl.DateTimeFormat>();

function getFormatter(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(locale, options);
    formatters.set(key, formatter);
  }
  return formatter;
}

function dateToUTCNoon(date: DateString): number {
  return Date.UTC(
    Number(date.slice(0, 4)),
    Number(date.slice(5, 7)) - 1,
    Number(date.slice(8, 10)),
    12,
  );
}

/** Locale válido para a Intl API; locales inválidos caem para "en-US". */
export function resolveLocale(locale: string | undefined): string {
  if (!locale) return "pt-BR";
  try {
    return Intl.getCanonicalLocales(locale)[0] ?? "en-US";
  } catch {
    return "en-US";
  }
}

/** Primeira letra maiúscula ("dezembro de 2026" → "Dezembro de 2026"). */
export function capitalize(text: string, locale: string): string {
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

export function formatDate(
  date: DateString,
  locale: string,
  options: Intl.DateTimeFormatOptions,
): string {
  return getFormatter(locale, { ...options, timeZone: "UTC" }).format(dateToUTCNoon(date));
}

/** Intervalo de datas com `end` INCLUSIVO, ex.: "29 de nov. – 12 de dez. de 2026". */
export function formatDateRange(
  start: DateString,
  endInclusive: DateString,
  locale: string,
  options: Intl.DateTimeFormatOptions,
): string {
  const formatter = getFormatter(locale, { ...options, timeZone: "UTC" });
  if (start === endInclusive) return formatter.format(dateToUTCNoon(start));
  return formatter.formatRange(dateToUTCNoon(start), dateToUTCNoon(endInclusive));
}

const uses24h = new Map<string, boolean>();

/** O locale usa relógio de 24 horas? (pt-BR, de-DE: sim; en-US: não) */
function localeUses24h(locale: string): boolean {
  let value = uses24h.get(locale);
  if (value === undefined) {
    const cycle = getFormatter(locale, { hour: "numeric" }).resolvedOptions().hourCycle;
    value = cycle === "h23" || cycle === "h24";
    uses24h.set(locale, value);
  }
  return value;
}

/**
 * Horário de um instante no fuso da agenda.
 * 24 h → "09:00", "19:00" (duas casas, como é o costume); 12 h → "9:00 AM".
 */
export function formatTime(
  instant: number,
  locale: string,
  timeZone: string,
  hourCycle: HourCycle = "auto",
): string {
  const is24h = hourCycle === "auto" ? localeUses24h(locale) : hourCycle === "24h";
  return getFormatter(locale, {
    hour: is24h ? "2-digit" : "numeric",
    minute: "2-digit",
    timeZone,
    ...(is24h ? { hourCycle: "h23" } : { hour12: true }),
  }).format(instant);
}

export function formatTimeRange(
  startMs: number,
  endMs: number,
  locale: string,
  timeZone: string,
  hourCycle: HourCycle = "auto",
): string {
  const start = formatTime(startMs, locale, timeZone, hourCycle);
  if (endMs <= startMs) return start;
  return `${start} – ${formatTime(endMs, locale, timeZone, hourCycle)}`;
}

/** Nome curto do dia da semana ("dom.", "Mon"). */
export function formatWeekdayShort(weekday: Weekday, locale: string): string {
  // 04/01/1970 foi um domingo.
  return getFormatter(locale, { weekday: "short", timeZone: "UTC" }).format(
    Date.UTC(1970, 0, 4 + weekday, 12),
  );
}

/** Título da barra de ferramentas para a visualização atual. */
export function formatViewTitle(
  view: ScheduleView,
  date: DateString,
  range: DateRange,
  locale: string,
  listRange: ListRange = "month",
): string {
  if (view === "month" || (view === "list" && listRange === "month")) {
    return capitalize(formatDate(date, locale, { month: "long", year: "numeric" }), locale);
  }

  return formatDateRange(range.start, addDays(range.end, -1), locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
