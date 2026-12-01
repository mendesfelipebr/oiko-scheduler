import { createContext, useContext, type ReactNode } from "react";
import type { NormalizedEvent } from "../core/events/types";
import type { HourCycle } from "../i18n/format";
import type {
  DateString,
  EventRenderContext,
  ScheduleCategory,
  ScheduleEventInput,
  ScheduleLayout,
  ScheduleMessages,
  ScheduleSlot,
  ScheduleView,
  Weekday,
} from "../types";

/**
 * Configuração resolvida e ações compartilhadas pelas visualizações.
 * Interno: não faz parte da API pública.
 */
export interface ScheduleContextValue {
  locale: string;
  timeZone: string;
  messages: ScheduleMessages;
  hourCycle: HourCycle;
  weekStartsOn: Weekday;
  hiddenDays: Weekday[];

  view: ScheduleView;
  layout: ScheduleLayout;
  /** Data de referência (selecionada). */
  date: DateString;
  today: DateString;
  /** Instante atual (atualizado a cada minuto). */
  now: number;

  categories: ScheduleCategory[];
  maxEventsPerDay: number;
  /** Grade de horários, em minutos desde a meia-noite. */
  slotMinTime: number;
  slotMaxTime: number;
  slotDuration: number;
  scrollTime: number;
  defaultEventDuration: number;

  renderEvent?: (ctx: EventRenderContext<unknown>) => ReactNode;

  /** A agenda permite criar eventos (editable + algum destino para o novo evento). */
  canCreate: boolean;
  isEventEditable(event: NormalizedEvent): boolean;

  /** Seleciona o dia (layout compacto: painel do dia). */
  selectDate(date: DateString): void;
  /** Clique em um dia vazio. `create` abre o formulário de criação quando a agenda é editável. */
  clickDate(date: DateString, options?: { create?: boolean }): void;
  /** Clique em um horário vazio da grade semanal. */
  clickSlot(slot: ScheduleSlot): void;
  clickEvent(event: NormalizedEvent, date: DateString): void;
  openCreate(draft?: Partial<ScheduleEventInput>): void;
  /** Abre a criação em `date`, no horário `scrollTime`, com a duração padrão. */
  openCreateOn(date: DateString): void;
}

const ScheduleContext = createContext<ScheduleContextValue | null>(null);

export const ScheduleProvider = ScheduleContext.Provider;

export function useSchedule(): ScheduleContextValue {
  const value = useContext(ScheduleContext);
  if (!value) throw new Error("oiko-scheduler: componente usado fora de <ScheduleCalendar>.");
  return value;
}
