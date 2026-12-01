import type { ScheduleEvent } from "../../types";
import { hasTimeComponent, isDateString, parseDateTime } from "../dates/parse";

/**
 * Motivo pelo qual um evento foi ignorado (recebido em `onInvalidEvent`).
 *
 * - `invalid-id`: `id` ausente ou vazio.
 * - `invalid-title`: `title` não é texto.
 * - `invalid-start` / `invalid-end`: data malformada.
 * - `missing-time`: evento com horário recebeu só a data (use `allDay: true` ou informe o horário com deslocamento).
 * - `all-day-with-time`: evento de dia inteiro recebeu data com horário.
 * - `end-before-start`: `end` anterior a `start`.
 */
export type InvalidEventReason =
  | "invalid-id"
  | "invalid-title"
  | "invalid-start"
  | "invalid-end"
  | "missing-time"
  | "all-day-with-time"
  | "end-before-start";

function hasValue(value: unknown): boolean {
  return value !== undefined && value !== null && value !== "";
}

/** Retorna o motivo do erro, ou `null` se o evento for válido. */
export function validateEvent(event: ScheduleEvent<unknown>): InvalidEventReason | null {
  if (typeof event !== "object" || event === null) return "invalid-id";

  const id: unknown = event.id;
  if (!((typeof id === "string" && id !== "") || (typeof id === "number" && Number.isFinite(id)))) {
    return "invalid-id";
  }
  if (typeof event.title !== "string") return "invalid-title";

  const { start, end } = event;

  if (event.allDay) {
    if (!isDateString(start))
      return hasTimeComponent(start) ? "all-day-with-time" : "invalid-start";
    if (hasValue(end)) {
      if (!isDateString(end)) return hasTimeComponent(end) ? "all-day-with-time" : "invalid-end";
      if (end < start) return "end-before-start";
    }
    return null;
  }

  const startMs = parseDateTime(start);
  if (startMs === null) return isDateString(start) ? "missing-time" : "invalid-start";
  if (hasValue(end)) {
    const endMs = parseDateTime(end);
    if (endMs === null) return isDateString(end) ? "missing-time" : "invalid-end";
    if (endMs < startMs) return "end-before-start";
  }
  return null;
}
