import type { DateString, ScheduleCategory, ScheduleEvent } from "../../types";
import { addDays, diffInDays } from "../dates/calendar";
import { parseDateTime } from "../dates/parse";
import { startOfDayInstant, toZonedDate } from "../dates/timezone";
import type { NormalizedEvent } from "./types";
import { validateEvent, type InvalidEventReason } from "./validate";

/** Cor usada quando nem o evento nem a categoria definem uma. */
export const DEFAULT_EVENT_COLOR = "var(--oiko-color-event-default)";

const DAY_MS = 24 * 60 * 60 * 1000;

export interface NormalizeOptions {
  timeZone: string;
  /** Minutos. Padrão: 60. */
  defaultEventDuration?: number;
  categories?: readonly ScheduleCategory[];
}

export interface InvalidEvent<TMeta = unknown> {
  event: ScheduleEvent<TMeta>;
  reason: InvalidEventReason;
}

export interface NormalizeResult<TMeta = unknown> {
  events: NormalizedEvent<TMeta>[];
  invalid: InvalidEvent<TMeta>[];
}

/** Normaliza um evento já validado. */
function build<TMeta>(
  event: ScheduleEvent<TMeta>,
  options: NormalizeOptions,
  categories: Map<string, ScheduleCategory>,
): NormalizedEvent<TMeta> {
  const { timeZone } = options;
  const category = event.categoryId !== undefined ? categories.get(event.categoryId) : undefined;
  const color = event.color || category?.color || DEFAULT_EVENT_COLOR;

  let startMs: number;
  let endMs: number;
  let startDate: DateString;
  let endDate: DateString;

  if (event.allDay) {
    startDate = event.start;
    endDate = event.end && event.end > event.start ? event.end : addDays(startDate, 1);
    startMs = startOfDayInstant(startDate, timeZone);
    endMs = startOfDayInstant(endDate, timeZone);
  } else {
    startMs = parseDateTime(event.start) as number;
    const duration = Math.max(0, options.defaultEventDuration ?? 60) * 60_000;
    endMs = event.end ? (parseDateTime(event.end) as number) : startMs + duration;
    startDate = toZonedDate(startMs, timeZone);
    // `end` é exclusivo: um evento que termina às 00:00 não ocupa o dia seguinte.
    const lastDay = endMs > startMs ? toZonedDate(endMs - 1, timeZone) : startDate;
    endDate = addDays(lastDay, 1);
  }

  const allDay = Boolean(event.allDay);
  return {
    source: event,
    key: String(event.id),
    allDay,
    startMs,
    endMs,
    startDate,
    endDate,
    multiDay: diffInDays(endDate, startDate) > 1,
    allDayLane: allDay || endMs - startMs >= DAY_MS,
    color,
    category,
  };
}

/** Valida e normaliza os eventos. Eventos inválidos ficam em `invalid` e não são exibidos. */
export function normalizeEvents<TMeta>(
  events: readonly ScheduleEvent<TMeta>[],
  options: NormalizeOptions,
): NormalizeResult<TMeta> {
  const categories = new Map((options.categories ?? []).map((c) => [c.id, c]));
  const result: NormalizeResult<TMeta> = { events: [], invalid: [] };

  for (const event of events) {
    const reason = validateEvent(event as ScheduleEvent<unknown>);
    if (reason) result.invalid.push({ event, reason });
    else result.events.push(build(event, options, categories));
  }
  return result;
}

/** Eventos que ocupam algum dia do período [start, end). */
export function eventsInRange<T extends Pick<NormalizedEvent, "startDate" | "endDate">>(
  events: readonly T[],
  start: DateString,
  end: DateString,
): T[] {
  return events.filter((e) => e.startDate < end && e.endDate > start);
}

/** Eventos que ocupam o dia `date`. */
export function eventsOnDate<T extends Pick<NormalizedEvent, "startDate" | "endDate">>(
  events: readonly T[],
  date: DateString,
): T[] {
  return eventsInRange(events, date, addDays(date, 1));
}
