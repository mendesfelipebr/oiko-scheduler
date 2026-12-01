import { resolveMessages } from "../../i18n";
import type { ScheduleCalendarProps } from "../../types";

/**
 * Componente público da biblioteca.
 *
 * Etapa 1: apenas o esqueleto, para validar build, testes e demo.
 * A grade mensal e a navegação entram na Etapa 3.
 */
export function ScheduleCalendar<TMeta = unknown>(props: ScheduleCalendarProps<TMeta>) {
  const {
    events,
    locale = "pt-BR",
    messages,
    view,
    defaultView = "month",
    theme = "auto",
    className,
    style,
  } = props;

  const currentView = view ?? defaultView;
  const t = resolveMessages(locale, messages);

  return (
    <div
      className={className ? `oiko-scheduler ${className}` : "oiko-scheduler"}
      style={style}
      data-view={currentView}
      data-theme={theme}
      lang={locale}
    >
      <div className="oiko-scheduler__placeholder">
        <strong>oiko-scheduler</strong>
        <span>{t[currentView]}</span>
        <span data-testid="oiko-event-count">{events.length}</span>
      </div>
    </div>
  );
}
