/**
 * Conversão entre eventos e os campos do formulário embutido.
 * Funções puras: datas e horários no relógio do fuso da agenda.
 */
import { addDays, diffInDays } from "../../core/dates/calendar";
import { formatTimeOfDay, isDateString, parseDateTime, parseTime } from "../../core/dates/parse";
import {
  getZonedMinutes,
  toOffsetDateTime,
  toZonedDate,
  zonedTimeToInstant,
} from "../../core/dates/timezone";
import type { DateString, ScheduleEventInput, ScheduleMessages } from "../../types";

export interface FormValues {
  title: string;
  description: string;
  location: string;
  allDay: boolean;
  startDate: DateString;
  /** "HH:mm" */
  startTime: string;
  /** Para dia inteiro, é o ÚLTIMO dia (inclusivo), como as pessoas esperam ver. */
  endDate: DateString;
  endTime: string;
  categoryId: string;
  color: string;
}

export interface FormContext {
  timeZone: string;
  /** Minutos. */
  defaultEventDuration: number;
  /** Usados quando o rascunho não traz `start`. */
  fallbackDate: DateString;
  fallbackMinutes: number;
}

type FormError = keyof Pick<ScheduleMessages, "errorTitleRequired" | "errorEndBeforeStart">;

export function eventToFormValues(
  event: Partial<ScheduleEventInput>,
  ctx: FormContext,
): FormValues {
  const { timeZone, defaultEventDuration, fallbackDate, fallbackMinutes } = ctx;
  const duration = Math.max(1, defaultEventDuration);
  const common = {
    title: event.title ?? "",
    description: event.description ?? "",
    location: event.location ?? "",
    categoryId: event.categoryId ?? "",
    color: event.color ?? "",
  };

  if (event.allDay) {
    const startDate = isDateString(event.start) ? event.start : fallbackDate;
    const endDate =
      isDateString(event.end) && event.end > startDate ? addDays(event.end, -1) : startDate;
    return {
      ...common,
      allDay: true,
      startDate,
      endDate,
      startTime: formatTimeOfDay(fallbackMinutes),
      endTime: formatTimeOfDay(Math.min(fallbackMinutes + duration, 1439)),
    };
  }

  const startMs =
    parseDateTime(event.start) ?? zonedTimeToInstant(fallbackDate, fallbackMinutes, timeZone);
  const endMs = parseDateTime(event.end) ?? startMs + duration * 60_000;
  return {
    ...common,
    allDay: false,
    startDate: toZonedDate(startMs, timeZone),
    startTime: formatTimeOfDay(getZonedMinutes(startMs, timeZone)),
    endDate: toZonedDate(endMs, timeZone),
    endTime: formatTimeOfDay(getZonedMinutes(endMs, timeZone)),
  };
}

/** Minutos "absolutos" de relógio (data + hora), para comparar e mover horários. */
function wallMinutes(date: DateString, time: string): number | null {
  const minutes = parseTime(time);
  if (!isDateString(date) || minutes === null) return null;
  return diffInDays(date, "2000-01-01") * 1440 + minutes;
}

function fromWallMinutes(value: number): { date: DateString; time: string } {
  const days = Math.floor(value / 1440);
  return { date: addDays("2000-01-01", days), time: formatTimeOfDay(value - days * 1440) };
}

/**
 * Ao mudar o início, o término acompanha, preservando a duração.
 * `previous` é o estado antes da mudança; `next`, com o novo início.
 */
export function shiftEnd(previous: FormValues, next: FormValues): FormValues {
  if (next.allDay) {
    if (!isDateString(previous.startDate) || !isDateString(next.startDate)) return next;
    if (!isDateString(previous.endDate)) return next;
    const span = diffInDays(previous.endDate, previous.startDate);
    return { ...next, endDate: addDays(next.startDate, Math.max(0, span)) };
  }
  const prevStart = wallMinutes(previous.startDate, previous.startTime);
  const prevEnd = wallMinutes(previous.endDate, previous.endTime);
  const nextStart = wallMinutes(next.startDate, next.startTime);
  if (prevStart === null || prevEnd === null || nextStart === null) return next;
  const end = fromWallMinutes(nextStart + Math.max(0, prevEnd - prevStart));
  return { ...next, endDate: end.date, endTime: end.time };
}

/**
 * Campos → evento. Mantém os campos que o formulário não conhece (`meta`, `editable`,
 * `seriesId`…) e remove os opcionais deixados em branco.
 */
export function formValuesToInput<T extends Partial<ScheduleEventInput>>(
  values: FormValues,
  base: T,
  timeZone: string,
): { input: T & ScheduleEventInput } | { error: FormError } {
  const title = values.title.trim();
  if (!title) return { error: "errorTitleRequired" };

  let start: string;
  let end: string;

  if (values.allDay) {
    if (!isDateString(values.startDate) || !isDateString(values.endDate)) {
      return { error: "errorEndBeforeStart" };
    }
    if (values.endDate < values.startDate) return { error: "errorEndBeforeStart" };
    start = values.startDate;
    end = addDays(values.endDate, 1);
  } else {
    const startMinutes = parseTime(values.startTime);
    const endMinutes = parseTime(values.endTime);
    if (
      !isDateString(values.startDate) ||
      !isDateString(values.endDate) ||
      startMinutes === null ||
      endMinutes === null
    ) {
      return { error: "errorEndBeforeStart" };
    }
    const startMs = zonedTimeToInstant(values.startDate, startMinutes, timeZone);
    const endMs = zonedTimeToInstant(values.endDate, endMinutes, timeZone);
    if (endMs <= startMs) return { error: "errorEndBeforeStart" };
    start = toOffsetDateTime(startMs, timeZone);
    end = toOffsetDateTime(endMs, timeZone);
  }

  const input: Record<string, unknown> = {
    ...base,
    title,
    start,
    end,
    description: values.description.trim() || undefined,
    location: values.location.trim() || undefined,
    categoryId: values.categoryId || undefined,
    color: values.color || undefined,
    allDay: values.allDay || undefined,
  };
  for (const key of Object.keys(input)) {
    if (input[key] === undefined) delete input[key];
  }
  return { input: input as T & ScheduleEventInput };
}
