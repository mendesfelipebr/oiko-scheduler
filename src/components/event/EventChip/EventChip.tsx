import type { CSSProperties, MouseEvent } from "react";
import { useSchedule } from "../../../context/ScheduleContext";
import type { NormalizedEvent } from "../../../core/events/types";
import { formatTime, formatTimeRange } from "../../../i18n/format";
import type { DateString } from "../../../types";

/**
 * - `bar`: barra preenchida (dia inteiro / vários dias) nas grades de dias.
 * - `item`: ponto + horário + título (evento com horário nas grades de dias).
 * - `block`: bloco posicionado na grade de horários.
 * - `list`: linha da lista e dos painéis.
 */
export type EventChipVariant = "bar" | "item" | "block" | "list";

export interface EventChipProps {
  event: NormalizedEvent;
  /** Dia em que o chip aparece (para eventos de vários dias). */
  date: DateString;
  variant: EventChipVariant;
  isStart?: boolean;
  isEnd?: boolean;
  style?: CSSProperties;
}

function cx(...names: (string | false | undefined)[]) {
  return names.filter(Boolean).join(" ");
}

export function EventChip({
  event,
  date,
  variant,
  isStart = true,
  isEnd = true,
  style,
}: EventChipProps) {
  const ctx = useSchedule();
  const { locale, timeZone, hourCycle, messages } = ctx;
  const { source } = event;

  const timeLabel = event.allDay
    ? messages.allDay
    : formatTimeRange(event.startMs, event.endMs, locale, timeZone, hourCycle);
  const startTime = event.allDay ? "" : formatTime(event.startMs, locale, timeZone, hourCycle);

  const custom = ctx.renderEvent?.({
    event: source,
    category: event.category,
    color: event.color,
    view: ctx.view,
    layout: ctx.layout,
    isStart,
    isEnd,
    timeLabel,
  });

  const label = [source.title, timeLabel, source.location].filter(Boolean).join(", ");

  function handleClick(e: MouseEvent) {
    e.stopPropagation();
    ctx.clickEvent(event, date);
  }

  let content = custom;
  if (content === undefined || content === null) {
    switch (variant) {
      case "bar":
        content = (
          <span className="oiko-event__title">
            {!event.allDay && isStart && <span className="oiko-event__time">{startTime}</span>}
            {source.title}
            {/* Evento com horário que veio do dia anterior: mostra até quando vai. */}
            {!event.allDay && !isStart && isEnd && (
              <span className="oiko-event__time oiko-event__time--end">
                → {formatTime(event.endMs, locale, timeZone, hourCycle)}
              </span>
            )}
          </span>
        );
        break;
      case "item":
        content = (
          <>
            <span className="oiko-event__dot" aria-hidden="true" />
            {startTime && <span className="oiko-event__time">{startTime}</span>}
            <span className="oiko-event__title">{source.title}</span>
          </>
        );
        break;
      case "block":
        content = (
          <>
            <span className="oiko-event__title">{source.title}</span>
            <span className="oiko-event__time">{timeLabel}</span>
            {source.location && <span className="oiko-event__location">{source.location}</span>}
          </>
        );
        break;
      case "list":
        content = (
          <>
            <span className="oiko-event__time">{timeLabel}</span>
            <span className="oiko-event__dot" aria-hidden="true" />
            <span className="oiko-event__body">
              <span className="oiko-event__title">{source.title}</span>
              {source.location && <span className="oiko-event__location">{source.location}</span>}
            </span>
          </>
        );
        break;
    }
  }

  return (
    <button
      type="button"
      className={cx(
        "oiko-event",
        `oiko-event--${variant}`,
        !isStart && "oiko-event--continues-before",
        !isEnd && "oiko-event--continues-after",
        !ctx.isEventEditable(event) && "oiko-event--readonly",
        typeof source.className === "string" && source.className,
      )}
      style={{ ...style, ["--oiko-event-color" as string]: event.color }}
      title={label}
      aria-label={label}
      data-event-id={event.key}
      onClick={handleClick}
    >
      {content}
    </button>
  );
}
