import {
  useEffect,
  useId,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { useSchedule } from "../../context/ScheduleContext";
import { DEFAULT_EVENT_COLOR } from "../../core/events/normalize";
import type { ScheduleEvent, ScheduleEventInput } from "../../types";
import { eventToFormValues, formValuesToInput, shiftEnd, type FormValues } from "./formValues";

export type EventFormState =
  | { mode: "create"; draft: ScheduleEventInput }
  | { mode: "edit"; event: ScheduleEvent; readOnly: boolean };

export interface EventFormProps {
  state: EventFormState;
  onCreate?: (input: ScheduleEventInput) => unknown;
  onUpdate?: (event: ScheduleEvent, previous: ScheduleEvent) => unknown;
  onDelete?: (event: ScheduleEvent) => unknown;
  onClose(): void;
}

const FALLBACK_COLOR = "#64748b";

/**
 * Formulário embutido em um modal (painel inferior no layout compacto).
 * Callbacks podem retornar Promise: o formulário espera, e mostra o erro se ela for rejeitada.
 */
export function EventForm({ state, onCreate, onUpdate, onDelete, onClose }: EventFormProps) {
  const ctx = useSchedule();
  const { messages, timeZone, categories, layout } = ctx;
  const titleId = useId();
  const fieldId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  const source = state.mode === "create" ? state.draft : state.event;
  const readOnly = state.mode === "edit" && state.readOnly;

  const [values, setValues] = useState<FormValues>(() =>
    eventToFormValues(source, {
      timeZone,
      defaultEventDuration: ctx.defaultEventDuration,
      fallbackDate: ctx.date,
      fallbackMinutes: ctx.scrollTime,
    }),
  );
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // Foco inicial e devolução do foco ao fechar.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const first = dialogRef.current?.querySelector<HTMLElement>(
      "input:not([disabled]), button:not([disabled])",
    );
    first?.focus();
    return () => {
      if (previous?.isConnected) previous.focus();
    };
  }, []);

  function update(patch: Partial<FormValues>) {
    setValues((current) => {
      const next = { ...current, ...patch };
      const startChanged =
        ("startDate" in patch && patch.startDate !== current.startDate) ||
        ("startTime" in patch && patch.startTime !== current.startTime);
      return startChanged ? shiftEnd(current, next) : next;
    });
  }

  async function run(action: () => unknown) {
    setPending(true);
    setError(null);
    try {
      await action();
      onClose();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : messages.errorGeneric);
      setPending(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (pending || readOnly) return;

    const result = formValuesToInput(values, source, timeZone);
    if ("error" in result) {
      setError(messages[result.error]);
      return;
    }
    if (state.mode === "create") {
      void run(() => onCreate?.(result.input));
    } else {
      const { input } = result;
      void run(() => onUpdate?.({ ...input, id: state.event.id }, state.event));
    }
  }

  function handleKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape" && !pending) {
      e.stopPropagation();
      onClose();
      return;
    }
    if (e.key !== "Tab") return;
    // Mantém o foco dentro do modal.
    const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
    );
    if (!focusable || focusable.length === 0) return;
    const first = focusable[0] as HTMLElement;
    const last = focusable[focusable.length - 1] as HTMLElement;
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  }

  const category = categories.find((c) => c.id === values.categoryId);
  const effectiveColor = values.color || category?.color || "";
  const disabled = readOnly || pending;
  const heading =
    state.mode === "create" ? messages.addEvent : readOnly ? source.title : messages.editEvent;

  const field = (name: string, label: string, control: ReactNode, wide = false) => (
    <div className={wide ? "oiko-field oiko-field--wide" : "oiko-field"}>
      <label htmlFor={`${fieldId}-${name}`}>{label}</label>
      {control}
    </div>
  );

  return (
    <div
      className={layout === "compact" ? "oiko-modal oiko-modal--sheet" : "oiko-modal"}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !pending) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="oiko-modal__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-busy={pending || undefined}
        onKeyDown={handleKeyDown}
      >
        <form className="oiko-form" onSubmit={handleSubmit} noValidate>
          <header className="oiko-form__header">
            <h2 id={titleId} className="oiko-form__title">
              {heading}
            </h2>
            <button
              type="button"
              className="oiko-icon-button"
              aria-label={messages.close}
              onClick={onClose}
              disabled={pending}
            >
              <span aria-hidden="true">×</span>
            </button>
          </header>

          <div className="oiko-form__body">
            {field(
              "title",
              messages.fieldTitle,
              <input
                id={`${fieldId}-title`}
                type="text"
                value={values.title}
                onChange={(e) => update({ title: e.target.value })}
                disabled={disabled}
                required
                aria-invalid={error === messages.errorTitleRequired || undefined}
              />,
              true,
            )}

            <div className="oiko-field oiko-field--wide oiko-field--check">
              <input
                id={`${fieldId}-allday`}
                type="checkbox"
                checked={values.allDay}
                onChange={(e) => update({ allDay: e.target.checked })}
                disabled={disabled}
              />
              <label htmlFor={`${fieldId}-allday`}>{messages.fieldAllDay}</label>
            </div>

            <fieldset className="oiko-form__when" disabled={disabled}>
              <legend className="oiko-visually-hidden">
                {messages.fieldStart} / {messages.fieldEnd}
              </legend>
              {field(
                "start-date",
                messages.fieldStart,
                <div className="oiko-form__datetime">
                  <input
                    id={`${fieldId}-start-date`}
                    type="date"
                    value={values.startDate}
                    onChange={(e) => update({ startDate: e.target.value })}
                  />
                  {!values.allDay && (
                    <input
                      type="time"
                      aria-label={`${messages.fieldStart} (hh:mm)`}
                      value={values.startTime}
                      onChange={(e) => update({ startTime: e.target.value })}
                    />
                  )}
                </div>,
              )}
              {field(
                "end-date",
                messages.fieldEnd,
                <div className="oiko-form__datetime">
                  <input
                    id={`${fieldId}-end-date`}
                    type="date"
                    value={values.endDate}
                    onChange={(e) => update({ endDate: e.target.value })}
                    aria-invalid={error === messages.errorEndBeforeStart || undefined}
                  />
                  {!values.allDay && (
                    <input
                      type="time"
                      aria-label={`${messages.fieldEnd} (hh:mm)`}
                      value={values.endTime}
                      onChange={(e) => update({ endTime: e.target.value })}
                      aria-invalid={error === messages.errorEndBeforeStart || undefined}
                    />
                  )}
                </div>,
              )}
            </fieldset>

            {field(
              "location",
              messages.fieldLocation,
              <input
                id={`${fieldId}-location`}
                type="text"
                value={values.location}
                onChange={(e) => update({ location: e.target.value })}
                disabled={disabled}
              />,
              true,
            )}

            {categories.length > 0 &&
              field(
                "category",
                messages.fieldCategory,
                <select
                  id={`${fieldId}-category`}
                  value={values.categoryId}
                  onChange={(e) => update({ categoryId: e.target.value })}
                  disabled={disabled}
                >
                  <option value="">—</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>,
              )}

            {field(
              "color",
              messages.fieldColor,
              <div className="oiko-form__color">
                <input
                  id={`${fieldId}-color`}
                  type="color"
                  value={toHex(effectiveColor) ?? FALLBACK_COLOR}
                  onChange={(e) => update({ color: e.target.value })}
                  disabled={disabled}
                />
                <span
                  className="oiko-form__swatch"
                  style={{ background: effectiveColor || DEFAULT_EVENT_COLOR }}
                  aria-hidden="true"
                />
                {values.color && !disabled && (
                  <button
                    type="button"
                    className="oiko-icon-button oiko-icon-button--small"
                    aria-label={`${messages.fieldColor}: ${category?.label ?? "—"}`}
                    onClick={() => update({ color: "" })}
                  >
                    <span aria-hidden="true">↺</span>
                  </button>
                )}
              </div>,
            )}

            {field(
              "description",
              messages.fieldDescription,
              <textarea
                id={`${fieldId}-description`}
                rows={3}
                value={values.description}
                onChange={(e) => update({ description: e.target.value })}
                disabled={disabled}
              />,
              true,
            )}
          </div>

          {error && (
            <p className="oiko-form__error" role="alert">
              {error}
            </p>
          )}

          {confirmingDelete ? (
            <footer className="oiko-form__footer oiko-form__footer--confirm">
              <p className="oiko-form__confirm-text">{messages.deleteConfirm}</p>
              <div className="oiko-form__buttons">
                <button
                  type="button"
                  className="oiko-button"
                  onClick={() => setConfirmingDelete(false)}
                  disabled={pending}
                >
                  {messages.cancel}
                </button>
                <button
                  type="button"
                  className="oiko-button oiko-button--danger"
                  disabled={pending}
                  onClick={() => state.mode === "edit" && void run(() => onDelete?.(state.event))}
                >
                  {messages.deleteEvent}
                </button>
              </div>
            </footer>
          ) : (
            <footer className="oiko-form__footer">
              {state.mode === "edit" && !readOnly && onDelete && (
                <button
                  type="button"
                  className="oiko-button oiko-button--danger-text"
                  onClick={() => setConfirmingDelete(true)}
                  disabled={pending}
                >
                  {messages.deleteEvent}
                </button>
              )}
              <div className="oiko-form__buttons">
                {readOnly ? (
                  <button type="button" className="oiko-button" onClick={onClose}>
                    {messages.close}
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      className="oiko-button"
                      onClick={onClose}
                      disabled={pending}
                    >
                      {messages.cancel}
                    </button>
                    <button
                      type="submit"
                      className="oiko-button oiko-button--primary"
                      disabled={pending}
                    >
                      {pending && <span className="oiko-spinner" aria-hidden="true" />}
                      {messages.save}
                    </button>
                  </>
                )}
              </div>
            </footer>
          )}
        </form>
      </div>
    </div>
  );
}

/** `<input type="color">` só aceita "#rrggbb". */
function toHex(color: string): string | null {
  if (/^#[0-9a-f]{6}$/i.test(color)) return color.toLowerCase();
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(color);
  if (short)
    return `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`.toLowerCase();
  return null;
}
