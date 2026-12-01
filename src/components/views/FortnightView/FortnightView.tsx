import { useMemo } from "react";
import { useSchedule } from "../../../context/ScheduleContext";
import { getGridWeeks } from "../../../core/dates/grid";
import { DayGrid } from "../../grids/DayGrid";
import type { ViewProps } from "../MonthView";

/**
 * Quinzena: 2 linhas × 7 dias com a lista completa de eventos de cada dia
 * (sem grade de horários). No layout compacto, rola na horizontal.
 */
export function FortnightView({ range, events, title }: ViewProps) {
  const { hiddenDays, layout } = useSchedule();
  const weeks = useMemo(() => getGridWeeks(range, hiddenDays), [range, hiddenDays]);

  return (
    <div
      className={
        layout === "compact"
          ? "oiko-view oiko-view--fortnight oiko-view--scroll-x"
          : "oiko-view oiko-view--fortnight"
      }
    >
      <DayGrid
        weeks={weeks}
        events={events}
        maxEventsPerDay={Infinity}
        showMonthInDayNumber
        label={title}
      />
    </div>
  );
}
