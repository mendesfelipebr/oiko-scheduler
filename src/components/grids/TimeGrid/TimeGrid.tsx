import { useMemo, useRef, type CSSProperties } from "react";
import { useSchedule } from "../../../context/ScheduleContext";
import { addDays, getWeekday } from "../../../core/dates/calendar";
import { formatTimeOfDay } from "../../../core/dates/parse";
import {
  getZonedMinutes,
  startOfDayInstant,
  toOffsetDateTime,
  zonedTimeToInstant,
} from "../../../core/dates/timezone";
import { eventsInRange } from "../../../core/events/normalize";
import { layoutOverlaps } from "../../../core/events/overlap";
import { layoutRow } from "../../../core/events/segments";
import type { NormalizedEvent } from "../../../core/events/types";
import { useIsomorphicLayoutEffect } from "../../../hooks/useLatest";
import { formatDate, formatTime, formatWeekdayShort } from "../../../i18n/format";
import type { DateString } from "../../../types";
import { EventChip } from "../../event/EventChip";

export interface TimeGridProps {
  /** Dias exibidos (já sem os ocultos). */
  days: DateString[];
  events: NormalizedEvent[];
  label: string;
}

/** Altura mínima visual de um evento, em minutos (eventos curtos ou sem duração). */
const MIN_VISUAL_MINUTES = 15;

interface PlacedEvent {
  event: NormalizedEvent;
  start: number;
  end: number;
  isStart: boolean;
  isEnd: boolean;
}

export function TimeGrid({ days, events, label }: TimeGridProps) {
  const ctx = useSchedule();
  const { locale, timeZone, hourCycle, messages, today, now, layout } = ctx;
  const { slotMinTime, slotMaxTime, slotDuration, scrollTime } = ctx;
  const bodyRef = useRef<HTMLDivElement>(null);

  const total = Math.max(slotDuration, slotMaxTime - slotMinTime);
  const slotCount = Math.ceil(total / slotDuration);
  const first = days[0] as DateString;
  const last = days[days.length - 1] as DateString;

  const allDayEvents = useMemo(() => events.filter((e) => e.allDayLane), [events]);
  const allDayRow = useMemo(
    () => layoutRow(eventsInRange(allDayEvents, first, addDays(last, 1)), days),
    [allDayEvents, days, first, last],
  );

  const columns = useMemo(
    () =>
      days.map((day) => {
        const dayStart = startOfDayInstant(day, timeZone);
        const dayEnd = startOfDayInstant(addDays(day, 1), timeZone);
        const items: PlacedEvent[] = [];

        for (const event of events) {
          if (event.allDayLane) continue;
          const instant = event.startMs === event.endMs;
          const inDay = instant
            ? event.startMs >= dayStart && event.startMs < dayEnd
            : event.startMs < dayEnd && event.endMs > dayStart;
          if (!inDay) continue;

          const rawStart = event.startMs <= dayStart ? 0 : getZonedMinutes(event.startMs, timeZone);
          const rawEnd = event.endMs >= dayEnd ? 1440 : getZonedMinutes(event.endMs, timeZone);
          // Fora da faixa slotMinTime–slotMaxTime: não aparece na grade.
          if (rawStart >= slotMaxTime) continue;
          if (instant ? rawStart < slotMinTime : rawEnd <= slotMinTime) continue;

          const start = Math.max(rawStart, slotMinTime);
          const end = Math.min(Math.max(rawEnd, start + MIN_VISUAL_MINUTES), slotMaxTime);
          items.push({
            event,
            start,
            end,
            isStart: event.startMs >= dayStart,
            isEnd: event.endMs <= dayEnd,
          });
        }
        return { day, items: layoutOverlaps(items) };
      }),
    [days, events, timeZone, slotMinTime, slotMaxTime],
  );

  // Abre a grade rolada até `scrollTime`.
  useIsomorphicLayoutEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const ratio = (scrollTime - slotMinTime) / total;
    const content = body.querySelector<HTMLElement>(".oiko-timegrid__columns");
    // Um pouco antes do horário, para o rótulo da hora não ficar cortado.
    body.scrollTop = Math.max(0, ratio * (content?.offsetHeight ?? 0) - 12);
  }, [scrollTime, slotMinTime, total, first]);

  const pct = (minutes: number) => `${((minutes - slotMinTime) / total) * 100}%`;

  const labels: { minutes: number; text: string }[] = [];
  for (let i = 0; i < slotCount; i++) {
    const minutes = slotMinTime + i * slotDuration;
    if (minutes % 60 === 0 || i === 0) {
      labels.push({
        minutes,
        text: formatTime(
          Date.UTC(2000, 0, 1, Math.floor(minutes / 60), minutes % 60),
          locale,
          "UTC",
          hourCycle,
        ),
      });
    }
  }

  const nowMinutes = getZonedMinutes(now, timeZone);
  const style = {
    "--oiko-cols": days.length,
    "--oiko-slots": slotCount,
  } as CSSProperties;

  return (
    <div
      className={layout === "compact" ? "oiko-timegrid oiko-timegrid--compact" : "oiko-timegrid"}
      style={style}
      role="grid"
      aria-label={label}
      aria-readonly="true"
    >
      <div className="oiko-timegrid__scroller">
        <div className="oiko-timegrid__head" role="row">
          <div className="oiko-timegrid__gutter" />
          {days.map((day) => (
            <div
              key={day}
              role="columnheader"
              className={
                day === today
                  ? "oiko-timegrid__day-head oiko-timegrid__day-head--today"
                  : "oiko-timegrid__day-head"
              }
              aria-label={formatDate(day, locale, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
              aria-current={day === today ? "date" : undefined}
            >
              <span className="oiko-timegrid__weekday">
                {formatWeekdayShort(getWeekday(day), locale)}
              </span>
              <span className="oiko-timegrid__day-number">{Number(day.slice(8, 10))}</span>
            </div>
          ))}
        </div>

        <div className="oiko-timegrid__allday" role="row">
          <div className="oiko-timegrid__gutter oiko-timegrid__allday-label">{messages.allDay}</div>
          <div className="oiko-timegrid__allday-area">
            <div className="oiko-timegrid__allday-cells">
              {days.map((day) => (
                <div
                  key={day}
                  role="gridcell"
                  className="oiko-timegrid__allday-cell"
                  onClick={() => ctx.clickDate(day, { create: true })}
                />
              ))}
            </div>
            <div className="oiko-timegrid__allday-events">
              {allDayRow.segments.map((segment) => (
                <EventChip
                  key={segment.event.key}
                  event={segment.event}
                  date={days[segment.startCol] as DateString}
                  variant="bar"
                  isStart={segment.isStart}
                  isEnd={segment.isEnd}
                  style={{
                    gridColumn: `${segment.startCol + 1} / ${segment.endCol + 1}`,
                    gridRow: segment.lane + 1,
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="oiko-timegrid__body" ref={bodyRef}>
          <div className="oiko-timegrid__labels" aria-hidden="true">
            {labels.map(({ minutes, text }) => (
              <span key={minutes} className="oiko-timegrid__label" style={{ top: pct(minutes) }}>
                {text}
              </span>
            ))}
          </div>

          <div className="oiko-timegrid__columns">
            {columns.map(({ day, items }) => (
              <div
                key={day}
                role="gridcell"
                className={
                  day === today
                    ? "oiko-timegrid__col oiko-timegrid__col--today"
                    : "oiko-timegrid__col"
                }
                data-date={day}
              >
                {Array.from({ length: slotCount }, (_, i) => {
                  const minutes = slotMinTime + i * slotDuration;
                  const endMinutes = Math.min(minutes + slotDuration, slotMaxTime);
                  return (
                    <div
                      key={minutes}
                      className={
                        minutes % 60 === 0
                          ? "oiko-timegrid__slot oiko-timegrid__slot--hour"
                          : "oiko-timegrid__slot"
                      }
                      data-time={formatTimeOfDay(minutes)}
                      onClick={() =>
                        ctx.clickSlot({
                          start: toOffsetDateTime(
                            zonedTimeToInstant(day, minutes, timeZone),
                            timeZone,
                          ),
                          end: toOffsetDateTime(
                            zonedTimeToInstant(day, endMinutes, timeZone),
                            timeZone,
                          ),
                          allDay: false,
                        })
                      }
                    />
                  );
                })}

                {items.map((item) => (
                  <EventChip
                    key={item.event.key}
                    event={item.event}
                    date={day}
                    variant="block"
                    isStart={item.isStart}
                    isEnd={item.isEnd}
                    style={
                      {
                        top: pct(item.start),
                        height: `${((item.end - item.start) / total) * 100}%`,
                        left: `${(item.column / item.columns) * 100}%`,
                        "--oiko-w": `${100 / item.columns}%`,
                      } as CSSProperties
                    }
                  />
                ))}

                {day === today && nowMinutes >= slotMinTime && nowMinutes < slotMaxTime && (
                  <div
                    className="oiko-timegrid__now"
                    style={{ top: pct(nowMinutes) }}
                    aria-hidden="true"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
