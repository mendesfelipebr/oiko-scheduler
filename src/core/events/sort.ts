import type { NormalizedEvent } from "./types";

type Sortable = Pick<NormalizedEvent, "allDay" | "multiDay" | "startMs" | "endMs"> & {
  source: { title: string };
};

/**
 * Ordem dentro do dia:
 * 1. dia inteiro e vários dias primeiro;
 * 2. início mais cedo;
 * 3. maior duração;
 * 4. título.
 */
export function compareEvents(a: Sortable, b: Sortable): number {
  const aLong = a.allDay || a.multiDay ? 0 : 1;
  const bLong = b.allDay || b.multiDay ? 0 : 1;
  if (aLong !== bLong) return aLong - bLong;
  if (a.startMs !== b.startMs) return a.startMs - b.startMs;

  const durationDiff = b.endMs - b.startMs - (a.endMs - a.startMs);
  if (durationDiff !== 0) return durationDiff;

  return a.source.title.localeCompare(b.source.title);
}

export function sortEvents<T extends Sortable>(events: readonly T[]): T[] {
  return [...events].sort(compareEvents);
}
