import { useId } from "react";
import type { ScheduleMessages, ScheduleView } from "../../types";

export interface ToolbarProps {
  title: string;
  view: ScheduleView;
  views: ScheduleView[];
  messages: ScheduleMessages;
  /** A data de hoje já está no período visível. */
  isTodayVisible: boolean;
  canCreate: boolean;
  onToday(): void;
  onPrev(): void;
  onNext(): void;
  onViewChange(view: ScheduleView): void;
  onCreate(): void;
}

/** Título, navegação (anterior/hoje/próximo), seletor de visualização e "Adicionar evento". */
export function Toolbar({
  title,
  view,
  views,
  messages,
  isTodayVisible,
  canCreate,
  onToday,
  onPrev,
  onNext,
  onViewChange,
  onCreate,
}: ToolbarProps) {
  const titleId = useId();

  return (
    <div className="oiko-toolbar" role="toolbar" aria-labelledby={titleId}>
      <div className="oiko-toolbar__nav">
        <button
          type="button"
          className="oiko-button"
          onClick={onToday}
          aria-disabled={isTodayVisible || undefined}
        >
          {messages.today}
        </button>
        <button
          type="button"
          className="oiko-icon-button"
          onClick={onPrev}
          aria-label={messages.previous}
          title={messages.previous}
        >
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
            <path d="M12.5 15 7.5 10l5-5" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
        <button
          type="button"
          className="oiko-icon-button"
          onClick={onNext}
          aria-label={messages.next}
          title={messages.next}
        >
          <svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
            <path d="m7.5 15 5-5-5-5" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        </button>
      </div>

      <h2 id={titleId} className="oiko-toolbar__title" aria-live="polite">
        {title}
      </h2>

      <div className="oiko-toolbar__actions">
        {views.length > 1 && (
          <div className="oiko-segmented" role="group">
            {views.map((v) => (
              <button
                key={v}
                type="button"
                className="oiko-segmented__item"
                aria-pressed={v === view}
                onClick={() => onViewChange(v)}
              >
                {messages[v]}
              </button>
            ))}
          </div>
        )}
        {canCreate && (
          <button
            type="button"
            className="oiko-button oiko-button--primary"
            onClick={onCreate}
            aria-label={messages.addEvent}
            title={messages.addEvent}
          >
            <span aria-hidden="true">+</span>
            <span className="oiko-toolbar__create-label">{messages.addEvent}</span>
          </button>
        )}
      </div>
    </div>
  );
}
