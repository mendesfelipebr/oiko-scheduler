import { useSchedule } from "../../../context/ScheduleContext";
import { addDays, getWeekday } from "../../../core/dates/calendar";
import { eventsOnDate } from "../../../core/events/normalize";
import type { NormalizedEvent } from "../../../core/events/types";
import { formatDate, formatWeekdayShort } from "../../../i18n/format";
import type { DateString } from "../../../types";
import { EventChip } from "../../event/EventChip";

export interface DayCardsProps {
  /** Dias exibidos (já sem os ocultos). */
  days: DateString[];
  events: NormalizedEvent[];
  label: string;
}

/**
 * Layout compacto (mobile first) da semana e da quinzena: um cartão por dia, em
 * colunas que se ajustam à largura, com todos os eventos e seus horários.
 * Sem rolagem horizontal: a ideia é ver a semana inteira num olhar rápido.
 */
export function DayCards({ days, events, label }: DayCardsProps) {
  const { locale, messages, today, canCreate, clickDate, openCreateOn } = useSchedule();

  return (
    <div className="oiko-daycards" role="list" aria-label={label}>
      {days.map((day) => {
        const dayEvents = eventsOnDate(events, day);
        const fullDate = formatDate(day, locale, {
          weekday: "long",
          day: "numeric",
          month: "long",
        });
        const className = [
          "oiko-daycards__day",
          day === today && "oiko-daycards__day--today",
          day < today && "oiko-daycards__day--past",
          dayEvents.length === 0 && "oiko-daycards__day--empty",
        ]
          .filter(Boolean)
          .join(" ");

        return (
          <section key={day} className={className} role="listitem" aria-label={fullDate}>
            <header className="oiko-daycards__header">
              <button
                type="button"
                className="oiko-daycards__date"
                aria-label={fullDate}
                aria-current={day === today ? "date" : undefined}
                onClick={() => clickDate(day, { create: false })}
              >
                <span className="oiko-daycards__weekday">
                  {formatWeekdayShort(getWeekday(day), locale)}
                </span>
                <span className="oiko-daycards__number">{Number(day.slice(8, 10))}</span>
                {(day.endsWith("-01") || day === days[0]) && (
                  <span className="oiko-daycards__month">
                    {formatDate(day, locale, { month: "short" })}
                  </span>
                )}
              </button>
              {canCreate && (
                <button
                  type="button"
                  className="oiko-icon-button oiko-icon-button--small"
                  aria-label={`${messages.addEvent}: ${fullDate}`}
                  onClick={() => openCreateOn(day)}
                >
                  <span aria-hidden="true">+</span>
                </button>
              )}
            </header>

            {dayEvents.length === 0 ? (
              <p className="oiko-daycards__empty">{messages.noEvents}</p>
            ) : (
              <ul className="oiko-daycards__events">
                {dayEvents.map((event) => (
                  <li key={event.key}>
                    <EventChip
                      event={event}
                      date={day}
                      variant={event.allDay || event.multiDay ? "bar" : "item"}
                      isStart={event.startDate >= day}
                      isEnd={event.endDate <= addDays(day, 1)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
