import type { DateString, ScheduleCategory, ScheduleEvent } from "../../types";

/**
 * Evento pronto para exibição: validado, com instantes calculados no fuso da agenda,
 * duração padrão aplicada e cor final resolvida. O evento original fica em `source`.
 */
export interface NormalizedEvent<TMeta = unknown> {
  source: ScheduleEvent<TMeta>;
  /** `String(source.id)`: aplicações em JavaScript às vezes usam ids numéricos. */
  key: string;
  allDay: boolean;

  /** Instantes (ms). Para dia inteiro: meia-noite no fuso da agenda. `endMs` é exclusivo. */
  startMs: number;
  endMs: number;

  /** Primeiro dia ocupado e dia seguinte ao último (exclusivo), no fuso da agenda. */
  startDate: DateString;
  endDate: DateString;

  /** Ocupa mais de um dia do calendário. */
  multiDay: boolean;
  /** Vai para a faixa "dia inteiro" da semana: dia inteiro ou duração de 24 h ou mais. */
  allDayLane: boolean;

  /** Cor final: evento > categoria > padrão do tema. */
  color: string;
  category?: ScheduleCategory;
}
