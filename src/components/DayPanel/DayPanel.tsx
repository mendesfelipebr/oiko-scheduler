import { useSchedule } from "../../context/ScheduleContext";
import { eventsOnDate } from "../../core/events/normalize";
import type { NormalizedEvent } from "../../core/events/types";
import { capitalize, formatDate } from "../../i18n/format";
import type { DateString } from "../../types";
import { EventChip } from "../event/EventChip";

export interface DayPanelProps {
  date: DateString;
  events: NormalizedEvent[];
}

/** Eventos do dia selecionado (layout compacto do mês). */
export function DayPanel({ date, events }: DayPanelProps) {
  const { locale, messages, canCreate, openCreateOn } = useSchedule();
  const dayEvents = eventsOnDate(events, date);
  const title = capitalize(
    formatDate(date, locale, { weekday: "long", day: "numeric", month: "long" }),
    locale,
  );

  return (
    <section className="oiko-daypanel" aria-label={title}>
      <header className="oiko-daypanel__header">
        <h3 className="oiko-daypanel__title">{title}</h3>
        {canCreate && (
          <button
            type="button"
            className="oiko-button oiko-button--primary oiko-button--small"
            onClick={() => openCreateOn(date)}
          >
            {messages.addEvent}
          </button>
        )}
      </header>
      {dayEvents.length === 0 ? (
        <p className="oiko-empty">{messages.noEvents}</p>
      ) : (
        <ul className="oiko-daypanel__list">
          {dayEvents.map((event) => (
            <li key={event.key}>
              <EventChip event={event} date={date} variant="list" />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
