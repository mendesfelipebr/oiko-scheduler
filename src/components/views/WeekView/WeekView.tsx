import { useMemo } from "react";
import { useSchedule } from "../../../context/ScheduleContext";
import { eachDay } from "../../../core/dates/calendar";
import { filterHiddenDays } from "../../../core/dates/grid";
import { TimeGrid } from "../../grids/TimeGrid";
import type { ViewProps } from "../MonthView";

/** Semana: grade de horários + faixa "dia inteiro". No layout compacto, ~3 dias visíveis. */
export function WeekView({ range, events, title }: ViewProps) {
  const { hiddenDays } = useSchedule();
  const days = useMemo(
    () => filterHiddenDays(eachDay(range.start, range.end), hiddenDays),
    [range, hiddenDays],
  );

  return (
    <div className="oiko-view oiko-view--week">
      <TimeGrid days={days} events={events} label={title} />
    </div>
  );
}
