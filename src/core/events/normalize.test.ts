import type { ScheduleEvent } from "../../types";
import { DEFAULT_EVENT_COLOR, eventsInRange, eventsOnDate, normalizeEvents } from "./normalize";

const SP = "America/Sao_Paulo";
const categories = [{ id: "culto", label: "Culto", color: "#7c3aed" }];

function one(event: ScheduleEvent, timeZone = SP) {
  const result = normalizeEvents([event], { timeZone, categories });
  expect(result.invalid).toEqual([]);
  return result.events[0]!;
}

describe("normalizeEvents", () => {
  it("evento com horário: dias no fuso da agenda", () => {
    const e = one({
      id: "1",
      title: "Culto",
      start: "2026-12-06T19:00:00-03:00",
      end: "2026-12-06T21:00:00-03:00",
    });
    expect(e).toMatchObject({
      startDate: "2026-12-06",
      endDate: "2026-12-07",
      multiDay: false,
      allDayLane: false,
    });
    expect(e.endMs - e.startMs).toBe(2 * 3_600_000);

    // Mesmo evento visto de Tóquio cai no dia seguinte.
    expect(
      one({ id: "1", title: "Culto", start: "2026-12-06T19:00:00-03:00" }, "Asia/Tokyo").startDate,
    ).toBe("2026-12-07");
  });

  it("aplica a duração padrão sem alterar o dado", () => {
    const event = { id: "1", title: "Reunião", start: "2026-12-05T09:00:00-03:00" };
    const e = one(event);
    expect(e.endMs - e.startMs).toBe(60 * 60_000);
    expect(e.source).toBe(event);
    expect(event).not.toHaveProperty("end");

    const custom = normalizeEvents([event], { timeZone: SP, defaultEventDuration: 30 }).events[0]!;
    expect(custom.endMs - custom.startMs).toBe(30 * 60_000);
  });

  it("evento que atravessa a meia-noite ocupa os dois dias", () => {
    const e = one({
      id: "5",
      title: "Vigília",
      start: "2026-12-18T22:00:00-03:00",
      end: "2026-12-19T02:00:00-03:00",
    });
    expect(e).toMatchObject({
      startDate: "2026-12-18",
      endDate: "2026-12-20",
      multiDay: true,
      allDayLane: false,
    });
  });

  it("evento que termina exatamente à meia-noite não ocupa o dia seguinte", () => {
    const e = one({
      id: "1",
      title: "Noite",
      start: "2026-12-18T22:00:00-03:00",
      end: "2026-12-19T00:00:00-03:00",
    });
    expect(e.endDate).toBe("2026-12-19");
  });

  it("evento com horário de 24 h ou mais vai para a faixa de dia inteiro", () => {
    const e = one({
      id: "1",
      title: "Jejum",
      start: "2026-12-18T06:00:00-03:00",
      end: "2026-12-19T06:00:00-03:00",
    });
    expect(e.allDayLane).toBe(true);
  });

  it("dia inteiro: end exclusivo, ou um único dia sem end", () => {
    const retiro = one({
      id: "4",
      title: "Retiro",
      start: "2026-12-11",
      end: "2026-12-14",
      allDay: true,
    });
    expect(retiro).toMatchObject({
      startDate: "2026-12-11",
      endDate: "2026-12-14",
      multiDay: true,
      allDayLane: true,
    });
    expect(retiro.startMs).toBe(Date.parse("2026-12-11T00:00:00-03:00"));

    expect(one({ id: "2", title: "Folga", start: "2026-12-11", allDay: true }).endDate).toBe(
      "2026-12-12",
    );
    expect(
      one({ id: "3", title: "Folga", start: "2026-12-11", end: "2026-12-11", allDay: true })
        .endDate,
    ).toBe("2026-12-12");
  });

  it("resolve a cor: evento > categoria > padrão", () => {
    const start = "2026-12-11";
    expect(
      one({ id: "1", title: "", start, allDay: true, categoryId: "culto", color: "#be185d" }).color,
    ).toBe("#be185d");
    const fromCategory = one({ id: "1", title: "", start, allDay: true, categoryId: "culto" });
    expect(fromCategory.color).toBe("#7c3aed");
    expect(fromCategory.category?.label).toBe("Culto");
    expect(one({ id: "1", title: "", start, allDay: true, categoryId: "outra" }).color).toBe(
      DEFAULT_EVENT_COLOR,
    );
  });

  it("separa os eventos inválidos com o motivo", () => {
    const bad = { id: "x", title: "Sem horário", start: "2026-12-06" };
    const result = normalizeEvents(
      [bad, { id: "y", title: "Ok", start: "2026-12-06", allDay: true }],
      {
        timeZone: SP,
      },
    );
    expect(result.events.map((e) => e.key)).toEqual(["y"]);
    expect(result.invalid).toEqual([{ event: bad, reason: "missing-time" }]);
  });
});

describe("filtros por período", () => {
  const { events } = normalizeEvents(
    [
      { id: "a", title: "A", start: "2026-12-11", end: "2026-12-14", allDay: true },
      { id: "b", title: "B", start: "2026-12-14T10:00:00-03:00" },
    ],
    { timeZone: SP },
  );

  it("considera o fim exclusivo", () => {
    expect(eventsOnDate(events, "2026-12-13").map((e) => e.key)).toEqual(["a"]);
    expect(eventsOnDate(events, "2026-12-14").map((e) => e.key)).toEqual(["b"]);
    expect(eventsInRange(events, "2026-12-01", "2026-12-11")).toEqual([]);
    expect(eventsInRange(events, "2026-12-13", "2026-12-15")).toHaveLength(2);
  });
});
