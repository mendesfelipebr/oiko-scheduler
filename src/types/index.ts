/**
 * oiko-scheduler — contratos públicos
 *
 * Convenções de data usadas em toda a API:
 * - DateString:     "YYYY-MM-DD" — data de calendário, sem horário e sem fuso.
 * - DateTimeString: ISO 8601 com deslocamento, ex.: "2026-11-27T19:00:00-03:00".
 * - TimeString:     "HH:mm" (24h), ex.: "08:00".
 *
 * Todo cálculo de posição e dia é feito no `timeZone` da agenda.
 * Intervalos são sempre semiabertos: `end` é EXCLUSIVO.
 */

import type { CSSProperties, ReactNode } from "react";

// ─────────────────────────────────────────────────────────────
// Primitivos
// ─────────────────────────────────────────────────────────────

/** "YYYY-MM-DD" */
export type DateString = string;
/** ISO 8601 com deslocamento, ex.: "2026-11-27T19:00:00-03:00" */
export type DateTimeString = string;
/** "HH:mm" em 24h */
export type TimeString = string;

/** 0 = domingo … 6 = sábado */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type ScheduleView = "month" | "week" | "fortnight" | "list";

/** Tamanho do container (não da janela) em que o calendário foi renderizado. */
export type ScheduleLayout = "compact" | "regular";

// ─────────────────────────────────────────────────────────────
// Eventos e categorias
// ─────────────────────────────────────────────────────────────

/**
 * Evento da agenda.
 *
 * Regras:
 * - Evento com horário (`allDay` ausente ou false): `start`/`end` são DateTimeString.
 * - Evento de dia inteiro (`allDay: true`): `start`/`end` são DateString e `end` é exclusivo
 *   (start "2026-11-28", end "2026-11-29" = apenas dia 28).
 * - `end` omitido:
 *     - com horário → exibido com `defaultEventDuration` (não altera o dado);
 *     - dia inteiro → evento de um único dia.
 * - `color` sobrescreve a cor da categoria.
 *
 * @typeParam TMeta Dados próprios da aplicação (ministério, responsáveis, escala…).
 *                  A biblioteca nunca lê nem altera `meta`; só o devolve nos callbacks.
 */
export interface ScheduleEvent<TMeta = unknown> {
  id: string;
  title: string;
  description?: string;
  location?: string;

  start: DateString | DateTimeString;
  end?: DateString | DateTimeString;
  allDay?: boolean;

  color?: string;
  categoryId?: string;
  /**
   * Classe CSS extra no elemento do evento, para estados da aplicação
   * (ex.: "is-cancelled"). Aplicada em todas as visualizações.
   */
  className?: string;

  /** Sobrescreve `editable` do calendário para este evento. */
  editable?: boolean;

  /** Reservado para recorrência (versões 1.x). Ocorrências da mesma série compartilham o id. */
  seriesId?: string;

  meta?: TMeta;
}

/** Evento ainda não salvo: o `id` é gerado pela aplicação ao persistir. */
export type ScheduleEventInput<TMeta = unknown> = Omit<ScheduleEvent<TMeta>, "id">;

export interface ScheduleCategory {
  id: string;
  label: string;
  /** Cor padrão dos eventos da categoria. */
  color: string;
}

// ─────────────────────────────────────────────────────────────
// Intervalos e argumentos de callbacks
// ─────────────────────────────────────────────────────────────

/** Período de datas no fuso da agenda. `end` é exclusivo. */
export interface ScheduleRange {
  start: DateString;
  end: DateString;
  timeZone: string;
}

/** Espaço vazio selecionado (clique em um dia ou em um horário). */
export interface ScheduleSlot {
  start: DateString | DateTimeString;
  end: DateString | DateTimeString;
  allDay: boolean;
}

export interface DateClickArg<TMeta = unknown> {
  date: DateString;
  /** Eventos que ocorrem nesse dia (inclui eventos de vários dias). */
  events: ScheduleEvent<TMeta>[];
  view: ScheduleView;
}

export interface EventClickArg<TMeta = unknown> {
  event: ScheduleEvent<TMeta>;
  /** Dia em que o evento foi clicado (relevante para eventos de vários dias). */
  date: DateString;
  view: ScheduleView;
}

export interface EventUpdateArg<TMeta = unknown> {
  event: ScheduleEvent<TMeta>;
  previous: ScheduleEvent<TMeta>;
}

/**
 * Callbacks de escrita podem retornar Promise.
 * - Enquanto pendente: o formulário fica em estado de carregamento.
 * - Resolvida: o formulário fecha.
 * - Rejeitada: o formulário continua aberto e exibe a mensagem do erro.
 */
export type MaybePromise<T> = T | Promise<T>;

// ─────────────────────────────────────────────────────────────
// Renderização personalizada
// ─────────────────────────────────────────────────────────────

export interface EventRenderContext<TMeta = unknown> {
  event: ScheduleEvent<TMeta>;
  category?: ScheduleCategory;
  /** Cor final (evento > categoria > padrão do tema). */
  color: string;
  view: ScheduleView;
  layout: ScheduleLayout;
  /** Para eventos de vários dias: se este trecho é o início/fim do evento. */
  isStart: boolean;
  isEnd: boolean;
  /** Texto de horário já formatado no locale/fuso, ex.: "19:00 – 21:00". */
  timeLabel: string;
}

// ─────────────────────────────────────────────────────────────
// Internacionalização
// ─────────────────────────────────────────────────────────────

/** Textos da interface. Datas e horários são formatados pela Intl API. */
export interface ScheduleMessages {
  today: string;
  previous: string;
  next: string;

  month: string;
  week: string;
  fortnight: string;
  list: string;

  allDay: string;
  noEvents: string;
  /** Usa {count}: "+{count} mais" */
  moreEvents: string;

  addEvent: string;
  editEvent: string;
  deleteEvent: string;
  deleteConfirm: string;
  save: string;
  cancel: string;
  close: string;

  fieldTitle: string;
  fieldDescription: string;
  fieldLocation: string;
  fieldStart: string;
  fieldEnd: string;
  fieldAllDay: string;
  fieldColor: string;
  fieldCategory: string;

  errorTitleRequired: string;
  errorEndBeforeStart: string;
  errorGeneric: string;
}

// ─────────────────────────────────────────────────────────────
// Componente
// ─────────────────────────────────────────────────────────────

export interface ScheduleCalendarProps<TMeta = unknown> {
  // Dados
  events: ScheduleEvent<TMeta>[];
  categories?: ScheduleCategory[];
  /** Exibe indicador de carregamento (ex.: enquanto busca o novo período na API). */
  loading?: boolean;

  // Localização
  /** Padrão: "pt-BR". */
  locale?: string;
  /** Mescla com as mensagens embutidas do locale (pt-BR, en-US). */
  messages?: Partial<ScheduleMessages>;
  /** IANA, ex.: "America/Sao_Paulo". Padrão: fuso do dispositivo. */
  timeZone?: string;
  /** Padrão: derivado do locale (pt-BR e en-US → 0, domingo). */
  weekStartsOn?: Weekday;
  /** Padrão: "auto" (derivado do locale). */
  hourCycle?: "12h" | "24h" | "auto";

  // Visualização (controlada ou não controlada)
  view?: ScheduleView;
  /** Padrão: "month". */
  defaultView?: ScheduleView;
  /** Visualizações disponíveis no seletor. Padrão: todas. */
  views?: ScheduleView[];
  onViewChange?: (view: ScheduleView) => void;

  // Data de referência (controlada ou não controlada)
  date?: DateString;
  /** Padrão: hoje, no `timeZone`. */
  defaultDate?: DateString;
  onDateChange?: (date: DateString) => void;
  /** Chamado na montagem e sempre que o período visível muda. Use para buscar eventos. */
  onRangeChange?: (range: ScheduleRange) => void;

  // Grade de horários (semana)
  /** Padrão: "00:00". */
  slotMinTime?: TimeString;
  /** Padrão: "24:00". */
  slotMaxTime?: TimeString;
  /** Minutos por linha. Padrão: 30. */
  slotDuration?: number;
  /** Horário para onde a grade rola ao abrir. Padrão: "08:00". */
  scrollTime?: TimeString;
  /** Duração exibida para eventos com horário sem `end`, em minutos. Padrão: 60. */
  defaultEventDuration?: number;
  hiddenDays?: Weekday[];

  // Mês
  /** Eventos visíveis por célula antes de "+N mais" (layout regular). Padrão: 3. */
  maxEventsPerDay?: number;

  // Lista
  /** Período coberto pela visualização em lista. Padrão: "month". */
  listRange?: "week" | "fortnight" | "month";

  // Edição
  /** Padrão: false. */
  editable?: boolean;
  /**
   * "builtin": usa o formulário da biblioteca.
   * "external": não abre formulário; chama onEventCreateRequest/onEventEditRequest
   *             para a aplicação abrir o próprio formulário.
   * Padrão: "builtin".
   */
  eventForm?: "builtin" | "external";

  // Callbacks de interação
  onDateClick?: (arg: DateClickArg<TMeta>) => void;
  onEventClick?: (arg: EventClickArg<TMeta>) => void;
  onSlotSelect?: (slot: ScheduleSlot) => void;

  // Callbacks de escrita (a persistência é da aplicação)
  onEventCreate?: (input: ScheduleEventInput<TMeta>) => MaybePromise<void>;
  onEventUpdate?: (arg: EventUpdateArg<TMeta>) => MaybePromise<void>;
  onEventDelete?: (event: ScheduleEvent<TMeta>) => MaybePromise<void>;

  // Formulário externo
  onEventCreateRequest?: (draft: ScheduleEventInput<TMeta>) => void;
  onEventEditRequest?: (event: ScheduleEvent<TMeta>) => void;

  // Aparência
  /** Padrão: "auto" (segue prefers-color-scheme). */
  theme?: "light" | "dark" | "auto";
  /** Largura do container (px) abaixo da qual o layout fica "compact". Padrão: 640. */
  compactBreakpoint?: number;
  renderEvent?: (ctx: EventRenderContext<TMeta>) => ReactNode;
  className?: string;
  style?: CSSProperties;

  // Diagnóstico
  /** Eventos inválidos são ignorados na renderização e reportados aqui. */
  onInvalidEvent?: (event: ScheduleEvent<TMeta>, reason: string) => void;
}

/** Controle imperativo via ref: `useRef<ScheduleCalendarHandle>(null)`. */
export interface ScheduleCalendarHandle {
  today(): void;
  prev(): void;
  next(): void;
  goToDate(date: DateString): void;
  changeView(view: ScheduleView): void;
  getRange(): ScheduleRange;
  /** Abre o formulário de criação (ou chama onEventCreateRequest no modo "external"). */
  openCreateForm(draft?: Partial<ScheduleEventInput>): void;
}
