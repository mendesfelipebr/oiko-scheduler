import { useEffect, useRef, useState } from "react";
import { ScheduleCalendar } from "oiko-scheduler";
import type {
  ScheduleCalendarHandle,
  ScheduleEvent,
  ScheduleEventInput,
  ScheduleRange,
  ScheduleView,
} from "oiko-scheduler";
import { churchCategories, churchEvents, type ChurchEventMeta } from "./data/church";
import { ExternalForm } from "./ExternalForm";

type ChurchEvent = ScheduleEvent<ChurchEventMeta>;
type Draft = ScheduleEventInput<ChurchEventMeta> | ChurchEvent;

const views: ScheduleView[] = ["month", "week", "fortnight", "list"];
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Estado inicial pela URL (útil para os testes e2e): ?view=week&theme=dark&width=50&sidebar=0
const params = new URLSearchParams(window.location.search);
const initialView = views.find((v) => v === params.get("view")) ?? "month";
const initialTheme = (["light", "dark", "auto"] as const).find((t) => t === params.get("theme"));

export function App() {
  const [locale, setLocale] = useState(params.get("locale") ?? "pt-BR");
  const [view, setView] = useState<ScheduleView>(initialView);
  const [theme, setTheme] = useState<"light" | "dark" | "auto">(initialTheme ?? "auto");
  const [formMode, setFormMode] = useState<"builtin" | "external">(
    params.get("form") === "external" ? "external" : "builtin",
  );
  const [failSaves, setFailSaves] = useState(params.get("fail") === "1");
  const [sidebar, setSidebar] = useState(params.get("sidebar") !== "0");
  const [width, setWidth] = useState(Number(params.get("width")) || 100);

  const [events, setEvents] = useState<ChurchEvent[]>(churchEvents);
  const [loading, setLoading] = useState(false);
  const [range, setRange] = useState<ScheduleRange | null>(null);
  const [external, setExternal] = useState<Draft | null>(null);
  const calendar = useRef<ScheduleCalendarHandle>(null);

  useEffect(() => {
    if (params.get("open") === "create") calendar.current?.openCreateForm();
  }, []);

  // Simula a API: atraso e, se marcado, falha ao salvar.
  async function api() {
    await wait(600);
    if (failSaves) throw new Error("API simulada: falha ao salvar.");
  }

  async function handleRangeChange(next: ScheduleRange) {
    setRange(next);
    setLoading(true);
    await wait(400);
    setLoading(false);
  }

  async function create(input: ScheduleEventInput<ChurchEventMeta>) {
    await api();
    setEvents((list) => [...list, { ...input, id: crypto.randomUUID() }]);
  }

  async function update({ event }: { event: ChurchEvent }) {
    await api();
    setEvents((list) => list.map((e) => (e.id === event.id ? event : e)));
  }

  async function remove(event: ChurchEvent) {
    await api();
    setEvents((list) => list.filter((e) => e.id !== event.id));
  }

  return (
    <main className="demo">
      <header className="demo__controls">
        <h1>oiko-scheduler</h1>

        <label>
          Idioma
          <select value={locale} onChange={(e) => setLocale(e.target.value)}>
            <option value="pt-BR">pt-BR</option>
            <option value="en-US">en-US</option>
            <option value="de-DE">de-DE (semana na segunda)</option>
          </select>
        </label>

        <label>
          Visualização
          <select value={view} onChange={(e) => setView(e.target.value as ScheduleView)}>
            {views.map((v) => (
              <option key={v} value={v}>
                {v}
              </option>
            ))}
          </select>
        </label>

        <label>
          Tema
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as "light" | "dark" | "auto")}
          >
            <option value="auto">auto</option>
            <option value="light">light</option>
            <option value="dark">dark</option>
          </select>
        </label>

        <label>
          Formulário
          <select
            value={formMode}
            onChange={(e) => setFormMode(e.target.value as "builtin" | "external")}
          >
            <option value="builtin">embutido</option>
            <option value="external">externo (Church Services)</option>
          </select>
        </label>

        <label>
          Largura da agenda: {width}%
          <input
            type="range"
            min={30}
            max={100}
            value={width}
            onChange={(e) => setWidth(Number(e.target.value))}
          />
        </label>

        <label className="demo__check">
          <input type="checkbox" checked={sidebar} onChange={(e) => setSidebar(e.target.checked)} />
          Menu lateral
        </label>

        <label className="demo__check">
          <input
            type="checkbox"
            checked={failSaves}
            onChange={(e) => setFailSaves(e.target.checked)}
          />
          Simular erro da API
        </label>

        <button type="button" onClick={() => calendar.current?.openCreateForm()}>
          ref.openCreateForm()
        </button>
      </header>

      <div className="demo__layout">
        {sidebar && (
          <nav className="demo__sidebar" aria-label="Menu fictício">
            <strong>Church Services</strong>
            <span>Início</span>
            <span>Agenda</span>
            <span>Escalas</span>
            <span>Ministérios</span>
          </nav>
        )}

        <div className="demo__calendar" style={{ width: `${width}%` }}>
          <ScheduleCalendar<ChurchEventMeta>
            ref={calendar}
            events={events}
            categories={churchCategories}
            loading={loading}
            locale={locale}
            timeZone="America/Sao_Paulo"
            view={view}
            onViewChange={setView}
            defaultDate={params.get("date") ?? undefined}
            theme={theme}
            editable
            eventForm={formMode}
            slotMinTime="06:00"
            slotMaxTime="24:00"
            onRangeChange={handleRangeChange}
            onEventCreate={create}
            onEventUpdate={update}
            onEventDelete={remove}
            onEventCreateRequest={(draft) => setExternal(draft)}
            onEventEditRequest={(event) => setExternal(event)}
            onInvalidEvent={(event, reason) => console.warn("Evento inválido", reason, event)}
            onEventClick={(arg) => console.log("onEventClick", arg)}
          />
        </div>
      </div>

      <p className="demo__status">
        Período visível: {range ? `${range.start} → ${range.end} (${range.timeZone})` : "—"} ·{" "}
        {events.length} eventos
      </p>

      {external && (
        <ExternalForm
          value={external}
          onCancel={() => setExternal(null)}
          onSave={async (value) => {
            if ("id" in value) await update({ event: value as ChurchEvent });
            else await create(value);
            setExternal(null);
          }}
        />
      )}
    </main>
  );
}
