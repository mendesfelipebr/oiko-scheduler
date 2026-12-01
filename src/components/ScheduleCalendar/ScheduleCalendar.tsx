import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type ForwardedRef,
  type ReactElement,
  type Ref,
} from "react";
import { ScheduleProvider, type ScheduleContextValue } from "../../context/ScheduleContext";
import { addDays } from "../../core/dates/calendar";
import { isDateString, parseTime } from "../../core/dates/parse";
import { getViewRange, navigateDate, rangeContains } from "../../core/dates/ranges";
import {
  resolveTimeZone,
  todayIn,
  toOffsetDateTime,
  zonedTimeToInstant,
} from "../../core/dates/timezone";
import { eventsOnDate } from "../../core/events/normalize";
import type { NormalizedEvent } from "../../core/events/types";
import { useContainerLayout } from "../../hooks/useContainerLayout";
import { useControllableState } from "../../hooks/useControllableState";
import { useLatest } from "../../hooks/useLatest";
import { useNow } from "../../hooks/useNow";
import { useVisibleEvents } from "../../hooks/useVisibleEvents";
import { resolveMessages } from "../../i18n";
import { formatViewTitle, resolveLocale } from "../../i18n/format";
import { getLocaleWeekStart } from "../../i18n/locale";
import type {
  DateString,
  ScheduleCalendarHandle,
  ScheduleCalendarProps,
  ScheduleEvent,
  ScheduleEventInput,
  ScheduleSlot,
  ScheduleView,
  Weekday,
} from "../../types";
import { EventForm, type EventFormState } from "../EventForm";
import { Toolbar } from "../Toolbar";
import { FortnightView } from "../views/FortnightView";
import { ListView } from "../views/ListView";
import { MonthView } from "../views/MonthView";
import { WeekView } from "../views/WeekView";

const ALL_VIEWS: ScheduleView[] = ["month", "week", "fortnight", "list"];
const NO_HIDDEN_DAYS: Weekday[] = [];
const NO_CATEGORIES: NonNullable<ScheduleCalendarProps["categories"]> = [];

function minutesOr(value: string | undefined, fallback: number): number {
  return parseTime(value) ?? fallback;
}

function ScheduleCalendarInner<TMeta = unknown>(
  props: ScheduleCalendarProps<TMeta>,
  ref: ForwardedRef<ScheduleCalendarHandle>,
) {
  const {
    events,
    categories = NO_CATEGORIES,
    loading = false,
    hourCycle = "auto",
    defaultEventDuration = 60,
    maxEventsPerDay = 3,
    listRange = "month",
    editable = false,
    eventForm = "builtin",
    theme = "auto",
    compactBreakpoint = 640,
    className,
    style,
  } = props;

  // ── Localização e fuso ─────────────────────────────────────
  const locale = resolveLocale(props.locale);
  const timeZone = useMemo(() => resolveTimeZone(props.timeZone), [props.timeZone]);
  const messages = useMemo(() => resolveMessages(locale, props.messages), [locale, props.messages]);
  const weekStartsOn = props.weekStartsOn ?? getLocaleWeekStart(locale);
  const hiddenDays = useMemo(() => {
    const hidden = (props.hiddenDays ?? NO_HIDDEN_DAYS).filter(
      (d) => Number.isInteger(d) && d >= 0 && d <= 6,
    );
    // Ocultar todos os dias deixaria a grade vazia: nesse caso, ignora.
    return hidden.length === 0 || new Set(hidden).size >= 7 ? NO_HIDDEN_DAYS : hidden;
  }, [props.hiddenDays]);

  // ── Grade de horários ──────────────────────────────────────
  let slotMinTime = minutesOr(props.slotMinTime, 0);
  let slotMaxTime = minutesOr(props.slotMaxTime, 1440);
  if (slotMaxTime <= slotMinTime) [slotMinTime, slotMaxTime] = [0, 1440];
  const slotDuration =
    props.slotDuration && props.slotDuration >= 5 && props.slotDuration <= 240
      ? Math.floor(props.slotDuration)
      : 30;
  const scrollTime = minutesOr(props.scrollTime, 8 * 60);

  // ── Data, visualização e período ───────────────────────────
  const now = useNow();
  const today = todayIn(timeZone, now);

  const views = useMemo(() => {
    const valid = (props.views ?? ALL_VIEWS).filter((v) => ALL_VIEWS.includes(v));
    return valid.length > 0 ? valid : ALL_VIEWS;
  }, [props.views]);

  const [view, setView] = useControllableState<ScheduleView>(
    props.view,
    () => (props.defaultView && views.includes(props.defaultView) ? props.defaultView : views[0]!),
    props.onViewChange,
  );
  const [date, setDate] = useControllableState<DateString>(
    isDateString(props.date) ? props.date : undefined,
    () => (isDateString(props.defaultDate) ? props.defaultDate : todayIn(timeZone)),
    props.onDateChange,
  );

  const rangeOptions = useMemo(() => ({ weekStartsOn, listRange }), [weekStartsOn, listRange]);
  const range = useMemo(() => getViewRange(view, date, rangeOptions), [view, date, rangeOptions]);
  const title = formatViewTitle(view, date, range, locale, listRange);

  const onRangeChange = useLatest(props.onRangeChange);
  useEffect(() => {
    onRangeChange.current?.({ start: range.start, end: range.end, timeZone });
  }, [range.start, range.end, timeZone, onRangeChange]);

  // ── Layout e eventos ───────────────────────────────────────
  const rootRef = useRef<HTMLDivElement>(null);
  const layout = useContainerLayout(rootRef, compactBreakpoint);

  const visibleEvents = useVisibleEvents(events, {
    range,
    timeZone,
    defaultEventDuration,
    categories,
    onInvalidEvent: props.onInvalidEvent,
  }) as NormalizedEvent[];

  // ── Formulário e ações ─────────────────────────────────────
  const [form, setForm] = useState<EventFormState | null>(null);
  const latestProps = useLatest(props);

  const hasCreateTarget = eventForm === "external" ? Boolean(props.onEventCreateRequest) : true;
  const canCreate = editable && hasCreateTarget;

  const isEventEditable = useCallback(
    (event: NormalizedEvent) => event.source.editable ?? editable,
    [editable],
  );

  const openCreate = useCallback(
    (partial: Partial<ScheduleEventInput> = {}) => {
      const startMs = zonedTimeToInstant(date, scrollTime, timeZone);
      const draft: ScheduleEventInput = {
        title: "",
        start: toOffsetDateTime(startMs, timeZone),
        end: toOffsetDateTime(startMs + defaultEventDuration * 60_000, timeZone),
        ...partial,
      } as ScheduleEventInput;

      const p = latestProps.current;
      if (eventForm === "external") {
        p.onEventCreateRequest?.(draft as ScheduleEventInput<TMeta>);
      } else {
        setForm({ mode: "create", draft });
      }
    },
    [date, scrollTime, timeZone, defaultEventDuration, eventForm, latestProps],
  );

  const openCreateOn = useCallback(
    (day: DateString) => {
      const startMs = zonedTimeToInstant(day, scrollTime, timeZone);
      openCreate({
        start: toOffsetDateTime(startMs, timeZone),
        end: toOffsetDateTime(startMs + defaultEventDuration * 60_000, timeZone),
      });
    },
    [openCreate, scrollTime, timeZone, defaultEventDuration],
  );

  const clickDate = useCallback(
    (day: DateString, options: { create?: boolean } = {}) => {
      const p = latestProps.current;
      p.onDateClick?.({
        date: day,
        events: eventsOnDate(visibleEvents, day).map((e) => e.source) as ScheduleEvent<TMeta>[],
        view,
      });
      if (options.create === false) return;
      const slot: ScheduleSlot = { start: day, end: addDays(day, 1), allDay: true };
      p.onSlotSelect?.(slot);
      if (canCreate) openCreate({ start: slot.start, end: slot.end, allDay: true });
    },
    [latestProps, visibleEvents, view, canCreate, openCreate],
  );

  const clickSlot = useCallback(
    (slot: ScheduleSlot) => {
      latestProps.current.onSlotSelect?.(slot);
      if (!canCreate) return;
      const startMs = Date.parse(slot.start);
      openCreate({
        start: slot.start,
        end: toOffsetDateTime(startMs + defaultEventDuration * 60_000, timeZone),
      });
    },
    [latestProps, canCreate, openCreate, defaultEventDuration, timeZone],
  );

  const clickEvent = useCallback(
    (event: NormalizedEvent, day: DateString) => {
      const p = latestProps.current;
      const source = event.source as ScheduleEvent<TMeta>;
      p.onEventClick?.({ event: source, date: day, view });

      const canEdit = isEventEditable(event);
      if (eventForm === "external") {
        if (canEdit) p.onEventEditRequest?.(source);
      } else if (canEdit || editable) {
        setForm({ mode: "edit", event: source as ScheduleEvent, readOnly: !canEdit });
      }
    },
    [latestProps, view, isEventEditable, eventForm, editable],
  );

  // ── Navegação ──────────────────────────────────────────────
  const goToDate = useCallback(
    (next: DateString) => {
      if (isDateString(next)) setDate(next);
    },
    [setDate],
  );
  const prev = useCallback(
    () => setDate(navigateDate(view, date, -1, { listRange })),
    [setDate, view, date, listRange],
  );
  const next = useCallback(
    () => setDate(navigateDate(view, date, 1, { listRange })),
    [setDate, view, date, listRange],
  );
  const goToday = useCallback(() => setDate(todayIn(timeZone)), [setDate, timeZone]);
  const changeView = useCallback(
    (v: ScheduleView) => {
      if (ALL_VIEWS.includes(v)) setView(v);
    },
    [setView],
  );

  useImperativeHandle(
    ref,
    () => ({
      today: goToday,
      prev,
      next,
      goToDate,
      changeView,
      getRange: () => ({ start: range.start, end: range.end, timeZone }),
      openCreateForm: (draft) => openCreate(draft),
    }),
    [goToday, prev, next, goToDate, changeView, range, timeZone, openCreate],
  );

  // ── Contexto ───────────────────────────────────────────────
  const contextValue: ScheduleContextValue = {
    locale,
    timeZone,
    messages,
    hourCycle,
    weekStartsOn,
    hiddenDays,
    view,
    layout,
    date,
    today,
    now,
    categories,
    maxEventsPerDay,
    slotMinTime,
    slotMaxTime,
    slotDuration,
    scrollTime,
    defaultEventDuration,
    renderEvent: props.renderEvent as ScheduleContextValue["renderEvent"],
    canCreate,
    isEventEditable,
    selectDate: goToDate,
    clickDate,
    clickSlot,
    clickEvent,
    openCreate,
    openCreateOn,
  };

  const viewProps = { range, events: visibleEvents, title };

  return (
    <ScheduleProvider value={contextValue}>
      <div
        ref={rootRef}
        className={className ? `oiko-scheduler ${className}` : "oiko-scheduler"}
        style={style}
        data-view={view}
        data-layout={layout}
        data-theme={theme}
        lang={locale}
        aria-busy={loading || undefined}
      >
        <Toolbar
          title={title}
          view={view}
          views={views}
          messages={messages}
          isTodayVisible={rangeContains(range, today)}
          canCreate={canCreate}
          onToday={goToday}
          onPrev={prev}
          onNext={next}
          onViewChange={changeView}
          onCreate={() => openCreateOn(rangeContains(range, today) ? today : date)}
        />

        <div className="oiko-scheduler__progress" hidden={!loading} aria-hidden="true" />

        <div className="oiko-scheduler__body">
          {view === "month" && <MonthView {...viewProps} />}
          {view === "week" && <WeekView {...viewProps} />}
          {view === "fortnight" && <FortnightView {...viewProps} />}
          {view === "list" && <ListView {...viewProps} />}
        </div>

        {form && (
          <EventForm
            key={form.mode === "edit" ? `edit-${form.event.id}` : "create"}
            state={form}
            onClose={() => setForm(null)}
            onCreate={(input) =>
              latestProps.current.onEventCreate?.(input as ScheduleEventInput<TMeta>)
            }
            onUpdate={(event, previous) =>
              latestProps.current.onEventUpdate?.({
                event: event as ScheduleEvent<TMeta>,
                previous: previous as ScheduleEvent<TMeta>,
              })
            }
            onDelete={
              props.onEventDelete
                ? (event) => latestProps.current.onEventDelete?.(event as ScheduleEvent<TMeta>)
                : undefined
            }
          />
        )}
      </div>
    </ScheduleProvider>
  );
}

/**
 * Agenda com visualizações de mês, semana, quinzena e lista.
 *
 * Aceita `ref` com controle imperativo (`ScheduleCalendarHandle`).
 */
export const ScheduleCalendar = forwardRef(ScheduleCalendarInner) as <TMeta = unknown>(
  props: ScheduleCalendarProps<TMeta> & { ref?: Ref<ScheduleCalendarHandle> },
) => ReactElement;
