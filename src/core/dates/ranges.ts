/**
 * Período visível de cada visualização e navegação anterior/próximo.
 * Todos os períodos são semiabertos: `end` é exclusivo.
 */
import type { DateString, ScheduleView, Weekday } from "../../types";
import { addDays, addMonths, endOfMonthExclusive, startOfMonth, startOfWeek } from "./calendar";

export type ListRange = "week" | "fortnight" | "month";

export interface DateRange {
  start: DateString;
  end: DateString;
}

export interface RangeOptions {
  weekStartsOn: Weekday;
  /** Período da visualização em lista. Padrão: "month". */
  listRange?: ListRange;
}

function weekRange(date: DateString, weekStartsOn: Weekday, weeks: number): DateRange {
  const start = startOfWeek(date, weekStartsOn);
  return { start, end: addDays(start, 7 * weeks) };
}

/** Período exibido por `view` para a data de referência `date`. */
export function getViewRange(
  view: ScheduleView,
  date: DateString,
  options: RangeOptions,
): DateRange {
  const { weekStartsOn } = options;

  switch (view) {
    case "month": {
      // Semanas completas que contêm o mês.
      const start = startOfWeek(startOfMonth(date), weekStartsOn);
      const lastDay = addDays(endOfMonthExclusive(date), -1);
      return { start, end: addDays(startOfWeek(lastDay, weekStartsOn), 7) };
    }
    case "week":
      return weekRange(date, weekStartsOn, 1);
    case "fortnight":
      return weekRange(date, weekStartsOn, 2);
    case "list":
      switch (options.listRange ?? "month") {
        case "week":
          return weekRange(date, weekStartsOn, 1);
        case "fortnight":
          return weekRange(date, weekStartsOn, 2);
        case "month":
          return { start: startOfMonth(date), end: endOfMonthExclusive(date) };
      }
  }
}

/** Data de referência após avançar (`1`) ou voltar (`-1`) um período. */
export function navigateDate(
  view: ScheduleView,
  date: DateString,
  direction: 1 | -1,
  options: Pick<RangeOptions, "listRange"> = {},
): DateString {
  const unit = view === "list" ? (options.listRange ?? "month") : view;
  switch (unit) {
    case "month":
      return addMonths(date, direction);
    case "week":
      return addDays(date, 7 * direction);
    case "fortnight":
      return addDays(date, 14 * direction);
  }
}

export function rangeContains(range: DateRange, date: DateString): boolean {
  return date >= range.start && date < range.end;
}

/** Interseção de dois intervalos semiabertos. */
export function rangesOverlap<T extends string | number>(
  aStart: T,
  aEnd: T,
  bStart: T,
  bEnd: T,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}
