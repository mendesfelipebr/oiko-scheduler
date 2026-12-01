import { useMemo } from "react";
import { useSchedule } from "../../../context/ScheduleContext";
import { addDays, eachDay } from "../../../core/dates/calendar";
import { eventsOnDate } from "../../../core/events/normalize";
import { capitalize, formatDate } from "../../../i18n/format";
import { EventChip } from "../../event/EventChip";
import type { ViewProps } from "../MonthView";

/** Lista agrupada por dia, ordenada por início. Mostra só os dias com eventos. */
export function ListView({ range, events, title }: ViewProps) {
  const { locale, messages, today } = useSchedule();

  const groups = useMemo(
    () =>
      eachDay(range.start, range.end)
        .map((day) => ({ day, events: eventsOnDate(events, day) }))
        .filter((group) => group.events.length > 0),
    [range, events],
  );

  if (groups.length === 0) {
    return (
      <div className="oiko-view oiko-view--list" aria-label={title}>
        <p className="oiko-empty">{messages.noEvents}</p>
      </div>
    );
  }

  return (
    <div className="oiko-view oiko-view--list" aria-label={title}>
      {groups.map(({ day, events: dayEvents }) => (
        <section
          key={day}
          className={day === today ? "oiko-list__day oiko-list__day--today" : "oiko-list__day"}
        >
          <h3 className="oiko-list__date">
            {capitalize(
              formatDate(day, locale, { weekday: "long", day: "numeric", month: "long" }),
              locale,
            )}
          </h3>
          <ul className="oiko-list__events">
            {dayEvents.map((event) => (
              <li key={event.key}>
                <EventChip
                  event={event}
                  date={day}
                  variant="list"
                  isStart={event.startDate >= day}
                  isEnd={event.endDate <= addDays(day, 1)}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
