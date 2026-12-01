import { useCallback, useMemo, useState, type CSSProperties } from "react";
import { useSchedule } from "../../../context/ScheduleContext";
import { addDays, getWeekday } from "../../../core/dates/calendar";
import { eventsInRange, eventsOnDate } from "../../../core/events/normalize";
import { layoutRow, limitRow } from "../../../core/events/segments";
import type { NormalizedEvent } from "../../../core/events/types";
import { formatMessage } from "../../../i18n";
import { formatDate, formatWeekdayShort } from "../../../i18n/format";
import type { DateString } from "../../../types";
import { EventChip } from "../../event/EventChip";
import { MoreEventsPopover } from "../../event/MoreEventsPopover";

export interface DayGridProps {
  /** Linhas da grade, já sem os dias ocultos. */
  weeks: DateString[][];
  events: NormalizedEvent[];
  /** Eventos por dia antes do "+N mais". `Infinity` mostra todos. */
  maxEventsPerDay: number;
  /** Mês exibido ("2026-12"): dias de outros meses ficam esmaecidos. */
  month?: string;
  /** Modo compacto: pontos coloridos e seleção do dia. */
  dots?: boolean;
  /** Mostra o mês abreviado no dia 1 e na primeira célula (quinzena). */
  showMonthInDayNumber?: boolean;
  label: string;
}

const MAX_DOTS = 3;

export function DayGrid({
  weeks,
  events,
  maxEventsPerDay,
  month,
  dots = false,
  showMonthInDayNumber = false,
  label,
}: DayGridProps) {
  const { locale, today, date } = useSchedule();
  const [popover, setPopover] = useState<{ date: DateString; anchor: HTMLElement } | null>(null);
  const closePopover = useCallback(() => setPopover(null), []);
  const columns = weeks[0]?.length ?? 7;

  return (
    <div
      className={dots ? "oiko-daygrid oiko-daygrid--dots" : "oiko-daygrid"}
      role="grid"
      aria-label={label}
      aria-readonly="true"
      style={{ "--oiko-cols": columns } as CSSProperties}
    >
      <div className="oiko-daygrid__head" role="row">
        {(weeks[0] ?? []).map((day) => (
          <div key={day} className="oiko-daygrid__weekday" role="columnheader">
            {formatWeekdayShort(getWeekday(day), locale)}
          </div>
        ))}
      </div>

      {weeks.map((week, index) => (
        <WeekRow
          key={week[0]}
          week={week}
          events={events}
          maxEventsPerDay={maxEventsPerDay}
          month={month}
          dots={dots}
          today={today}
          selected={date}
          showMonth={showMonthInDayNumber}
          firstRow={index === 0}
          onMore={(day, anchor) => setPopover({ date: day, anchor })}
        />
      ))}

      {popover && (
        <MoreEventsPopover
          date={popover.date}
          anchor={popover.anchor}
          events={eventsOnDate(events, popover.date)}
          onClose={closePopover}
        />
      )}
    </div>
  );
}

interface WeekRowProps {
  week: DateString[];
  events: NormalizedEvent[];
  maxEventsPerDay: number;
  month?: string;
  dots: boolean;
  today: DateString;
  selected: DateString;
  showMonth: boolean;
  firstRow: boolean;
  onMore(day: DateString, anchor: HTMLElement): void;
}

function WeekRow({
  week,
  events,
  maxEventsPerDay,
  month,
  dots,
  today,
  selected,
  showMonth,
  firstRow,
  onMore,
}: WeekRowProps) {
  const { locale, messages, clickDate, selectDate } = useSchedule();
  const first = week[0] as DateString;
  const last = week[week.length - 1] as DateString;

  const rowEvents = useMemo(
    () => eventsInRange(events, first, addDays(last, 1)),
    [events, first, last],
  );
  const layout = useMemo(() => layoutRow(rowEvents, week), [rowEvents, week]);
  const limited = useMemo(() => limitRow(layout, maxEventsPerDay), [layout, maxEventsPerDay]);

  const fullDate = (day: DateString) =>
    formatDate(day, locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  const dayNumber = (day: DateString, col: number) => {
    const n = Number(day.slice(8, 10));
    if (showMonth && (n === 1 || (firstRow && col === 0))) {
      return formatDate(day, locale, { day: "numeric", month: "short" });
    }
    return String(n);
  };

  const cellClass = (day: DateString) =>
    [
      "oiko-daygrid__cell",
      day === today && "oiko-daygrid__cell--today",
      month && day.slice(0, 7) !== month && "oiko-daygrid__cell--outside",
      dots && day === selected && "oiko-daygrid__cell--selected",
    ]
      .filter(Boolean)
      .join(" ");

  if (dots) {
    return (
      <div className="oiko-daygrid__week" role="row">
        <div className="oiko-daygrid__cells">
          {week.map((day, col) => {
            const dayEvents = layout.segments.filter((s) => s.startCol <= col && s.endCol > col);
            const count = layout.counts[col] ?? 0;
            return (
              <div
                key={day}
                className={cellClass(day)}
                role="gridcell"
                aria-selected={day === selected}
              >
                <button
                  type="button"
                  className="oiko-daygrid__compact-day"
                  aria-label={
                    count > 0
                      ? `${fullDate(day)}, ${count}`
                      : `${fullDate(day)}, ${messages.noEvents}`
                  }
                  aria-current={day === today ? "date" : undefined}
                  onClick={() => {
                    selectDate(day);
                    clickDate(day, { create: false });
                  }}
                >
                  <span className="oiko-daygrid__day-number">{dayNumber(day, col)}</span>
                  <span className="oiko-daygrid__dots" aria-hidden="true">
                    {dayEvents.slice(0, MAX_DOTS).map((s) => (
                      <span
                        key={s.event.key}
                        className="oiko-daygrid__dot"
                        style={{ background: s.event.color }}
                      />
                    ))}
                    {count > MAX_DOTS && <span className="oiko-daygrid__dot-more">+</span>}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const max = Math.max(1, Math.floor(maxEventsPerDay));
  const moreRow = (col: number) =>
    Number.isFinite(maxEventsPerDay) && (layout.counts[col] ?? 0) > max ? max : max + 1;

  return (
    <div className="oiko-daygrid__week" role="row">
      <div className="oiko-daygrid__cells">
        {week.map((day, col) => (
          <div
            key={day}
            className={cellClass(day)}
            role="gridcell"
            onClick={() => clickDate(day, { create: true })}
          >
            <button
              type="button"
              className="oiko-daygrid__day-number"
              aria-label={fullDate(day)}
              aria-current={day === today ? "date" : undefined}
              onClick={(e) => {
                e.stopPropagation();
                clickDate(day, { create: true });
              }}
            >
              {dayNumber(day, col)}
            </button>
          </div>
        ))}
      </div>

      <div className="oiko-daygrid__events">
        {limited.visible.map((segment) => {
          const day = week[segment.startCol] as DateString;
          const long = segment.event.allDay || segment.event.multiDay;
          return (
            <EventChip
              key={segment.event.key}
              event={segment.event}
              date={day}
              variant={long ? "bar" : "item"}
              isStart={segment.isStart}
              isEnd={segment.isEnd}
              style={{
                gridColumn: `${segment.startCol + 1} / ${segment.endCol + 1}`,
                gridRow: segment.lane + 1,
              }}
            />
          );
        })}
        {limited.hidden.map((count, col) =>
          count > 0 ? (
            <button
              key={`more-${col}`}
              type="button"
              className="oiko-daygrid__more"
              style={{ gridColumn: col + 1, gridRow: moreRow(col) }}
              onClick={(e) => onMore(week[col] as DateString, e.currentTarget)}
            >
              {formatMessage(messages.moreEvents, { count })}
            </button>
          ) : null,
        )}
      </div>
    </div>
  );
}
