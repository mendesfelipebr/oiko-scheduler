import { useMemo } from "react";
import { useSchedule } from "../../../context/ScheduleContext";
import { getGridWeeks } from "../../../core/dates/grid";
import { DayCards } from "../../grids/DayCards";
import { DayGrid } from "../../grids/DayGrid";
import type { ViewProps } from "../MonthView";

/**
 * Quinzena. Regular: 2 linhas × 7 dias com todos os eventos de cada dia.
 * Compacto: um cartão por dia (14 cartões), sem rolagem horizontal.
 */
export function FortnightView({ range, events, title }: ViewProps) {
  const { hiddenDays, layout } = useSchedule();
  const weeks = useMemo(() => getGridWeeks(range, hiddenDays), [range, hiddenDays]);

  return (
    <div className="oiko-view oiko-view--fortnight">
      {layout === "compact" ? (
        <DayCards days={weeks.flat()} events={events} label={title} />
      ) : (
        <DayGrid
          weeks={weeks}
          events={events}
          maxEventsPerDay={Infinity}
          showMonthInDayNumber
          label={title}
        />
      )}
    </div>
  );
}
