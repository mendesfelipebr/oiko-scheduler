import type { DateString, DateTimeString } from "../../types";

/** Data de calendário já validada. `month` vai de 1 a 12. */
export interface CalendarDate {
  year: number;
  month: number;
  day: number;
}

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME_RE =
  /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,3})?)?(Z|[+-](\d{2}):(\d{2}))$/;
const TIME_RE = /^(\d{2}):(\d{2})$/;

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** "YYYY-MM-DD" → partes da data, ou `null` se o texto não for uma data válida. */
export function parseDate(value: unknown): CalendarDate | null {
  if (typeof value !== "string") return null;
  const match = DATE_RE.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;

  return { year, month, day };
}

export function isDateString(value: unknown): value is DateString {
  return parseDate(value) !== null;
}

/**
 * ISO 8601 com deslocamento → instante em milissegundos, ou `null`.
 * Horários sem deslocamento ("2026-12-06T19:00") são rejeitados: o fuso seria ambíguo.
 */
export function parseDateTime(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = DATE_TIME_RE.exec(value);
  if (!match || !parseDate(match[1])) return null;

  const hours = Number(match[2]);
  const minutes = Number(match[3]);
  const seconds = match[4] ? Number(match[4]) : 0;
  if (hours > 23 || minutes > 59 || seconds > 59) return null;

  if (match[6] !== undefined && (Number(match[6]) > 23 || Number(match[7]) > 59)) return null;

  const instant = Date.parse(value);
  return Number.isNaN(instant) ? null : instant;
}

export function isDateTimeString(value: unknown): value is DateTimeString {
  return parseDateTime(value) !== null;
}

/** Indica se o texto tem componente de horário ("…T…"), mesmo que inválido. */
export function hasTimeComponent(value: unknown): boolean {
  return typeof value === "string" && value.includes("T");
}

/**
 * "HH:mm" → minutos desde a meia-noite. Aceita "24:00" (fim do dia).
 * Retorna `null` para textos inválidos.
 */
export function parseTime(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = TIME_RE.exec(value);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours === 24 && minutes === 0) return 1440;
  if (hours > 23 || minutes > 59) return null;
  return hours * 60 + minutes;
}

/** Minutos desde a meia-noite → "HH:mm". */
export function formatTimeOfDay(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}
