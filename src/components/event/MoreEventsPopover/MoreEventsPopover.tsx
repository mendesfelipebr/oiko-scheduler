import { useEffect, useId, useRef, useState } from "react";
import { useSchedule } from "../../../context/ScheduleContext";
import { addDays } from "../../../core/dates/calendar";
import type { NormalizedEvent } from "../../../core/events/types";
import { useIsomorphicLayoutEffect } from "../../../hooks/useLatest";
import { capitalize, formatDate } from "../../../i18n/format";
import type { DateString } from "../../../types";
import { EventChip } from "../EventChip";

export interface MoreEventsPopoverProps {
  date: DateString;
  events: NormalizedEvent[];
  /** Botão "+N mais" que abriu o popover: posiciona o popover e recebe o foco ao fechar. */
  anchor: HTMLElement;
  onClose(): void;
}

/** Lista completa de eventos de um dia, aberta pelo "+N mais". */
export function MoreEventsPopover({ date, events, anchor, onClose }: MoreEventsPopoverProps) {
  const { locale, messages } = useSchedule();
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  useIsomorphicLayoutEffect(() => {
    const popover = ref.current;
    const root = anchor.closest<HTMLElement>(".oiko-scheduler");
    if (!popover || !root) return;

    const rootRect = root.getBoundingClientRect();
    const anchorRect = anchor.getBoundingClientRect();
    const width = popover.offsetWidth;
    const maxLeft = Math.max(0, rootRect.width - width - 8);
    setPosition({
      top: anchorRect.top - rootRect.top,
      left: Math.min(Math.max(8, anchorRect.left - rootRect.left - 8), maxLeft),
    });
  }, [anchor]);

  useEffect(() => {
    ref.current?.querySelector<HTMLElement>("button")?.focus();

    const close = () => {
      onClose();
      if (anchor.isConnected) anchor.focus();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onPointer = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node) && !anchor.contains(e.target as Node)) onClose();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [anchor, onClose]);

  const title = capitalize(
    formatDate(date, locale, { weekday: "long", day: "numeric", month: "long" }),
    locale,
  );

  return (
    <div
      ref={ref}
      className="oiko-popover"
      role="dialog"
      aria-labelledby={titleId}
      style={position ?? { visibility: "hidden" }}
    >
      <div className="oiko-popover__header">
        <span id={titleId} className="oiko-popover__title">
          {title}
        </span>
        <button
          type="button"
          className="oiko-icon-button"
          aria-label={messages.close}
          onClick={() => {
            onClose();
            anchor.focus();
          }}
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>
      <div className="oiko-popover__list">
        {events.map((event) => (
          <EventChip
            key={event.key}
            event={event}
            date={date}
            variant={event.allDay || event.multiDay ? "bar" : "item"}
            isStart={event.startDate >= date}
            isEnd={event.endDate <= addDays(date, 1)}
          />
        ))}
      </div>
    </div>
  );
}
