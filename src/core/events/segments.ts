/**
 * Eventos de vários dias em grades de dias (mês e quinzena): cada evento vira um
 * segmento por linha, ocupando colunas contíguas e uma "pista" (lane) vertical.
 */
import type { DateString } from "../../types";
import { addDays } from "../dates/calendar";
import { sortEvents } from "./sort";
import type { NormalizedEvent } from "./types";

export interface RowSegment<TMeta = unknown> {
  event: NormalizedEvent<TMeta>;
  /** Primeira coluna ocupada. */
  startCol: number;
  /** Coluna seguinte à última ocupada (exclusiva). */
  endCol: number;
  /** O evento começa neste segmento (e não em uma linha ou dia oculto anterior). */
  isStart: boolean;
  /** O evento termina neste segmento. */
  isEnd: boolean;
  /** Pista vertical, a partir de 0. */
  lane: number;
}

export interface RowLayout<TMeta = unknown> {
  segments: RowSegment<TMeta>[];
  /** Quantidade de eventos em cada coluna. */
  counts: number[];
}

/**
 * Distribui os eventos de uma linha da grade.
 * `days` são os dias visíveis da linha, em ordem (dias ocultos já removidos).
 */
export function layoutRow<TMeta>(
  events: readonly NormalizedEvent<TMeta>[],
  days: readonly DateString[],
): RowLayout<TMeta> {
  const counts = days.map(() => 0);
  const lanes: boolean[][] = [];
  const segments: RowSegment<TMeta>[] = [];
  if (days.length === 0) return { segments, counts };

  for (const event of sortEvents(events)) {
    let startCol = -1;
    let endCol = -1;
    days.forEach((day, col) => {
      if (day >= event.startDate && day < event.endDate) {
        if (startCol === -1) startCol = col;
        endCol = col + 1;
      }
    });
    if (startCol === -1) continue;

    let lane = 0;
    while (lanes[lane]?.slice(startCol, endCol).some(Boolean)) lane++;
    const occupied = (lanes[lane] ??= days.map(() => false));
    for (let col = startCol; col < endCol; col++) {
      occupied[col] = true;
      counts[col] = (counts[col] ?? 0) + 1;
    }

    const lastDay = days[endCol - 1] as DateString;
    segments.push({
      event,
      startCol,
      endCol,
      isStart: event.startDate >= (days[startCol] as DateString),
      isEnd: event.endDate <= addDays(lastDay, 1),
      lane,
    });
  }

  return { segments, counts };
}

export interface LimitedRow<TMeta = unknown> {
  visible: RowSegment<TMeta>[];
  /** Eventos ocultos em cada coluna ("+N mais"). */
  hidden: number[];
}

/**
 * Aplica o limite de eventos por dia. Em um dia que excede o limite, uma pista é
 * reservada para o "+N mais"; um segmento só aparece se couber em todos os seus dias.
 */
export function limitRow<TMeta>(row: RowLayout<TMeta>, maxPerDay: number): LimitedRow<TMeta> {
  if (!Number.isFinite(maxPerDay))
    return { visible: row.segments, hidden: row.counts.map(() => 0) };

  const max = Math.max(1, Math.floor(maxPerDay));
  const limits = row.counts.map((count) => (count > max ? max - 1 : max));
  const hidden = row.counts.map(() => 0);
  const visible: RowSegment<TMeta>[] = [];

  for (const segment of row.segments) {
    let fits = true;
    for (let col = segment.startCol; col < segment.endCol; col++) {
      if (segment.lane >= (limits[col] ?? 0)) fits = false;
    }
    if (fits) {
      visible.push(segment);
    } else {
      for (let col = segment.startCol; col < segment.endCol; col++)
        hidden[col] = (hidden[col] ?? 0) + 1;
    }
  }
  return { visible, hidden };
}
