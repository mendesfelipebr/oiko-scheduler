import { useState } from "react";
import { ScheduleCalendar } from "oiko-scheduler";
import type { ScheduleView } from "oiko-scheduler";
import { churchCategories, churchEvents } from "./data/church";

const views: ScheduleView[] = ["month", "week", "fortnight", "list"];

export function App() {
  const [locale, setLocale] = useState("pt-BR");
  const [view, setView] = useState<ScheduleView>("month");
  const [theme, setTheme] = useState<"light" | "dark" | "auto">("auto");

  return (
    <main className="demo">
      <header className="demo__controls">
        <h1>oiko-scheduler</h1>

        <label>
          Idioma
          <select value={locale} onChange={(e) => setLocale(e.target.value)}>
            <option value="pt-BR">pt-BR</option>
            <option value="en-US">en-US</option>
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
      </header>

      <ScheduleCalendar
        events={churchEvents}
        categories={churchCategories}
        locale={locale}
        timeZone="America/Sao_Paulo"
        view={view}
        onViewChange={setView}
        theme={theme}
        editable
        onDateClick={(arg) => console.log("onDateClick", arg)}
        onEventClick={(arg) => console.log("onEventClick", arg)}
        onRangeChange={(range) => console.log("onRangeChange", range)}
      />
    </main>
  );
}
