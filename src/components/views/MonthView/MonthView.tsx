import { useMemo } from "react";
import { useSchedule } from "../../../context/ScheduleContext";
import { getGridWeeks } from "../../../core/dates/grid";
import type { DateRange } from "../../../core/dates/ranges";
import type { NormalizedEvent } from "../../../core/events/types";
import { DayPanel } from "../../DayPanel";
import { DayGrid } from "../../grids/DayGrid";

export interface ViewProps {
  range: DateRange;
  events: NormalizedEvent[];
  title: string;
}

/**
 * Mês. Regular: grade com até `maxEventsPerDay` eventos por dia e "+N mais".
 * Compacto: grade com pontos coloridos e o painel do dia selecionado abaixo.
 */
export function MonthView({ range, events, title }: ViewProps) {
  const { layout, date, hiddenDays, maxEventsPerDay } = useSchedule();
  const weeks = useMemo(() => getGridWeeks(range, hiddenDays), [range, hiddenDays]);
  const compact = layout === "compact";

  return (
    <div className="oiko-view oiko-view--month">
      <DayGrid
        weeks={weeks}
        events={events}
        month={date.slice(0, 7)}
        maxEventsPerDay={maxEventsPerDay}
        dots={compact}
        label={title}
      />
      {compact && <DayPanel date={date} events={events} />}
    </div>
  );
}
