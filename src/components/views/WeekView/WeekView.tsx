import { useMemo } from "react";
import { useSchedule } from "../../../context/ScheduleContext";
import { eachDay } from "../../../core/dates/calendar";
import { filterHiddenDays } from "../../../core/dates/grid";
import { DayCards } from "../../grids/DayCards";
import { TimeGrid } from "../../grids/TimeGrid";
import type { ViewProps } from "../MonthView";

/**
 * Semana. Regular: grade de horários + faixa "dia inteiro".
 * Compacto: um cartão por dia com os eventos e horários, sem rolagem horizontal.
 */
export function WeekView({ range, events, title }: ViewProps) {
  const { hiddenDays, layout } = useSchedule();
  const days = useMemo(
    () => filterHiddenDays(eachDay(range.start, range.end), hiddenDays),
    [range, hiddenDays],
  );

  return (
    <div className="oiko-view oiko-view--week">
      {layout === "compact" ? (
        <DayCards days={days} events={events} label={title} />
      ) : (
        <TimeGrid days={days} events={events} label={title} />
      )}
    </div>
  );
}
