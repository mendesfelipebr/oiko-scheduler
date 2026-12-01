import { useState, type FormEvent } from "react";
import type { ScheduleEvent, ScheduleEventInput } from "oiko-scheduler";
import type { ChurchEventMeta } from "./data/church";

type Value = ScheduleEventInput<ChurchEventMeta> | ScheduleEvent<ChurchEventMeta>;

interface ExternalFormProps {
  value: Value;
  onSave(value: Value): Promise<void>;
  onCancel(): void;
}

/**
 * Simula o modal próprio do Church Services (eventForm="external"):
 * campos específicos, como ministério, que a biblioteca não conhece.
 */
export function ExternalForm({ value, onSave, onCancel }: ExternalFormProps) {
  const [title, setTitle] = useState(value.title);
  const [ministry, setMinistry] = useState(value.meta?.ministry ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSave({ ...value, title: title || "(sem título)", meta: { ministry } });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  }

  return (
    <div
      className="demo-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Modal do Church Services"
    >
      <form onSubmit={submit}>
        <h2>{"id" in value ? "Editar culto" : "Novo culto"} (modal do sistema)</h2>
        <p className="demo-modal__when">
          {value.start} → {value.end ?? "sem término"} {value.allDay ? "(dia inteiro)" : ""}
        </p>
        <label>
          Título
          <input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
        </label>
        <label>
          Ministério
          <select value={ministry} onChange={(e) => setMinistry(e.target.value)}>
            <option value="">—</option>
            <option>Louvor</option>
            <option>Jovens</option>
            <option>Infantil</option>
          </select>
        </label>
        {error && <p className="demo-modal__error">{error}</p>}
        <div className="demo-modal__buttons">
          <button type="button" onClick={onCancel} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" disabled={saving}>
            {saving ? "Salvando…" : "Salvar"}
          </button>
        </div>
      </form>
    </div>
  );
}
