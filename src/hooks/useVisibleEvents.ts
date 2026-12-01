import { useEffect, useMemo } from "react";
import { eventsInRange, normalizeEvents } from "../core/events/normalize";
import { sortEvents } from "../core/events/sort";
import type { NormalizedEvent } from "../core/events/types";
import type { DateRange } from "../core/dates/ranges";
import type { ScheduleCategory, ScheduleEvent } from "../types";
import { useLatest } from "./useLatest";

interface Options<TMeta> {
  range: DateRange;
  timeZone: string;
  defaultEventDuration: number;
  categories?: ScheduleCategory[];
  onInvalidEvent?: (event: ScheduleEvent<TMeta>, reason: string) => void;
}

/**
 * Normaliza os eventos, reporta os inválidos em `onInvalidEvent` e devolve os que
 * aparecem no período visível, já ordenados.
 */
export function useVisibleEvents<TMeta>(
  events: ScheduleEvent<TMeta>[],
  { range, timeZone, defaultEventDuration, categories, onInvalidEvent }: Options<TMeta>,
): NormalizedEvent<TMeta>[] {
  const normalized = useMemo(
    () => normalizeEvents(events ?? [], { timeZone, defaultEventDuration, categories }),
    [events, timeZone, defaultEventDuration, categories],
  );

  const onInvalid = useLatest(onInvalidEvent);
  useEffect(() => {
    for (const { event, reason } of normalized.invalid) onInvalid.current?.(event, reason);
  }, [normalized, onInvalid]);

  return useMemo(
    () => sortEvents(eventsInRange(normalized.events, range.start, range.end)),
    [normalized, range.start, range.end],
  );
}
