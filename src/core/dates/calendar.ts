/**
 * Aritmética de datas de calendário ("YYYY-MM-DD").
 *
 * Uma DateString não tem fuso: "2026-12-06" é o mesmo dia em qualquer lugar.
 * Por isso as contas são feitas em UTC, onde todo dia tem 24 horas e não há
 * horário de verão para atrapalhar.
 */
import { TZDate } from "@date-fns/tz";
import {
  addDays as dfAddDays,
  addMonths as dfAddMonths,
  differenceInCalendarDays,
  startOfMonth as dfStartOfMonth,
  startOfWeek as dfStartOfWeek,
} from "date-fns";
import type { DateString, Weekday } from "../../types";

function toUTC(date: DateString): TZDate {
  return new TZDate(
    Number(date.slice(0, 4)),
    Number(date.slice(5, 7)) - 1,
    Number(date.slice(8, 10)),
    "UTC",
  );
}

function pad(value: number, length = 2): string {
  return String(value).padStart(length, "0");
}

/** Monta uma DateString a partir das partes (mês de 1 a 12). */
export function toDateString(year: number, month: number, day: number): DateString {
  return `${pad(year, 4)}-${pad(month)}-${pad(day)}`;
}

function fromUTC(date: Date): DateString {
  return toDateString(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

export function addDays(date: DateString, amount: number): DateString {
  return fromUTC(dfAddDays(toUTC(date), amount));
}

/** Soma meses mantendo o dia; se o dia não existir, usa o último dia do mês (31/01 + 1 → 28/02). */
export function addMonths(date: DateString, amount: number): DateString {
  return fromUTC(dfAddMonths(toUTC(date), amount));
}

/** Diferença em dias: `a - b`. */
export function diffInDays(a: DateString, b: DateString): number {
  return differenceInCalendarDays(toUTC(a), toUTC(b));
}

/** 0 = domingo … 6 = sábado. */
export function getWeekday(date: DateString): Weekday {
  return toUTC(date).getDay() as Weekday;
}

export function startOfWeek(date: DateString, weekStartsOn: Weekday): DateString {
  return fromUTC(dfStartOfWeek(toUTC(date), { weekStartsOn }));
}

export function startOfMonth(date: DateString): DateString {
  return fromUTC(dfStartOfMonth(toUTC(date)));
}

/** Primeiro dia do mês seguinte (fim exclusivo do mês). */
export function endOfMonthExclusive(date: DateString): DateString {
  return addMonths(startOfMonth(date), 1);
}

/** Todos os dias de `start` (incluído) até `end` (excluído). */
export function eachDay(start: DateString, end: DateString): DateString[] {
  const days: DateString[] = [];
  for (let day = start; day < end; day = addDays(day, 1)) days.push(day);
  return days;
}

export function minDate(a: DateString, b: DateString): DateString {
  return a < b ? a : b;
}

export function maxDate(a: DateString, b: DateString): DateString {
  return a > b ? a : b;
}
