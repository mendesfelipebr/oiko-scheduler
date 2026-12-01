import { normalizeEvents } from "./normalize";
import { sortEvents } from "./sort";

const SP = "America/Sao_Paulo";

it("ordena: dia inteiro/vários dias, início, maior duração, título", () => {
  const { events } = normalizeEvents(
    [
      {
        id: "curto",
        title: "B",
        start: "2026-12-06T09:00:00-03:00",
        end: "2026-12-06T10:00:00-03:00",
      },
      { id: "tarde", title: "A", start: "2026-12-06T15:00:00-03:00" },
      {
        id: "longo",
        title: "C",
        start: "2026-12-06T09:00:00-03:00",
        end: "2026-12-06T12:00:00-03:00",
      },
      {
        id: "titulo",
        title: "A",
        start: "2026-12-06T09:00:00-03:00",
        end: "2026-12-06T10:00:00-03:00",
      },
      { id: "diaInteiro", title: "Z", start: "2026-12-06", allDay: true },
      {
        id: "variosDias",
        title: "Y",
        start: "2026-12-05T20:00:00-03:00",
        end: "2026-12-06T08:00:00-03:00",
      },
    ],
    { timeZone: SP },
  );

  expect(sortEvents(events).map((e) => e.key)).toEqual([
    "variosDias",
    "diaInteiro",
    "longo",
    "titulo",
    "curto",
    "tarde",
  ]);
});
