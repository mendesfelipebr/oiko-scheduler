/**
 * Dias exibidos nas grades (mês, quinzena e semana).
 */
import type { DateString, Weekday } from "../../types";
import { eachDay, getWeekday } from "./calendar";
import type { DateRange } from "./ranges";

/** Divide o período em linhas de 7 dias. */
export function chunkWeeks(range: DateRange): DateString[][] {
  const days = eachDay(range.start, range.end);
  const weeks: DateString[][] = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  return weeks;
}

/** Remove os dias da semana ocultos (`hiddenDays`). */
export function filterHiddenDays(
  days: DateString[],
  hiddenDays: readonly Weekday[] = [],
): DateString[] {
  if (hiddenDays.length === 0) return days;
  const hidden = new Set(hiddenDays);
  return days.filter((day) => !hidden.has(getWeekday(day)));
}

/** Ordem dos dias da semana a partir de `weekStartsOn`, sem os ocultos. */
export function getWeekdayOrder(
  weekStartsOn: Weekday,
  hiddenDays: readonly Weekday[] = [],
): Weekday[] {
  const hidden = new Set(hiddenDays);
  const order: Weekday[] = [];
  for (let i = 0; i < 7; i++) {
    const day = ((weekStartsOn + i) % 7) as Weekday;
    if (!hidden.has(day)) order.push(day);
  }
  return order;
}

/** Linhas da grade (já sem dias ocultos). Linhas vazias são descartadas. */
export function getGridWeeks(
  range: DateRange,
  hiddenDays: readonly Weekday[] = [],
): DateString[][] {
  return chunkWeeks(range)
    .map((week) => filterHiddenDays(week, hiddenDays))
    .filter((week) => week.length > 0);
}
