import { filterHiddenDays } from "../dates/grid";
import { normalizeEvents } from "./normalize";
import { layoutRow, limitRow } from "./segments";

const SP = "America/Sao_Paulo";
// Semana de domingo 06/12 a sábado 12/12/2026.
const week = [
  "2026-12-06",
  "2026-12-07",
  "2026-12-08",
  "2026-12-09",
  "2026-12-10",
  "2026-12-11",
  "2026-12-12",
];

function events(...list: Parameters<typeof normalizeEvents>[0]) {
  return normalizeEvents(list, { timeZone: SP }).events;
}

describe("layoutRow", () => {
  it("evento de vários dias vira um segmento contínuo, cortado no fim da linha", () => {
    const { segments, counts } = layoutRow(
      events({
        id: "retiro",
        title: "Retiro",
        start: "2026-12-11",
        end: "2026-12-14",
        allDay: true,
      }),
      week,
    );
    expect(segments).toHaveLength(1);
    expect(segments[0]).toMatchObject({
      startCol: 5,
      endCol: 7,
      isStart: true,
      isEnd: false,
      lane: 0,
    });
    expect(counts).toEqual([0, 0, 0, 0, 0, 1, 1]);
  });

  it("segmento na linha seguinte não é o início", () => {
    const next = [
      "2026-12-13",
      "2026-12-14",
      "2026-12-15",
      "2026-12-16",
      "2026-12-17",
      "2026-12-18",
      "2026-12-19",
    ];
    const { segments } = layoutRow(
      events({
        id: "retiro",
        title: "Retiro",
        start: "2026-12-11",
        end: "2026-12-14",
        allDay: true,
      }),
      next,
    );
    expect(segments[0]).toMatchObject({ startCol: 0, endCol: 1, isStart: false, isEnd: true });
  });

  it("empilha eventos em pistas sem sobreposição", () => {
    const { segments } = layoutRow(
      events(
        { id: "a", title: "A", start: "2026-12-07", end: "2026-12-10", allDay: true },
        { id: "b", title: "B", start: "2026-12-09T10:00:00-03:00" },
        { id: "c", title: "C", start: "2026-12-10T10:00:00-03:00" },
        { id: "d", title: "D", start: "2026-12-08", end: "2026-12-12", allDay: true },
      ),
      week,
    );
    const lanes = Object.fromEntries(segments.map((s) => [s.event.key, s.lane]));
    expect(lanes).toEqual({ a: 0, d: 1, b: 2, c: 0 });
  });

  it("respeita dias ocultos", () => {
    const weekdays = filterHiddenDays(week, [0, 6]);
    const { segments } = layoutRow(
      events(
        { id: "fds", title: "Fim de semana", start: "2026-12-12", allDay: true },
        { id: "retiro", title: "Retiro", start: "2026-12-11", end: "2026-12-14", allDay: true },
        {
          id: "domingoSegunda",
          title: "Dom-Seg",
          start: "2026-12-06",
          end: "2026-12-08",
          allDay: true,
        },
      ),
      weekdays,
    );
    expect(segments.map((s) => s.event.key).sort()).toEqual(["domingoSegunda", "retiro"]);
    const domSeg = segments.find((s) => s.event.key === "domingoSegunda")!;
    expect(domSeg).toMatchObject({ startCol: 0, endCol: 1, isStart: false, isEnd: true });
  });
});

describe("limitRow", () => {
  const day = (id: string, hour: number) => ({
    id,
    title: id,
    start: `2026-12-08T${String(hour).padStart(2, "0")}:00:00-03:00`,
  });

  it("mostra todos quando cabem", () => {
    const row = layoutRow(events(day("a", 8), day("b", 9), day("c", 10)), week);
    const { visible, hidden } = limitRow(row, 3);
    expect(visible).toHaveLength(3);
    expect(hidden).toEqual([0, 0, 0, 0, 0, 0, 0]);
  });

  it("reserva uma pista para o +N quando excede", () => {
    const row = layoutRow(events(day("a", 8), day("b", 9), day("c", 10), day("d", 11)), week);
    const { visible, hidden } = limitRow(row, 3);
    expect(visible.map((s) => s.event.key)).toEqual(["a", "b"]);
    expect(hidden[2]).toBe(2);
  });

  it("esconde o segmento inteiro se não cabe em algum dos seus dias", () => {
    const row = layoutRow(
      events(
        { id: "L1", title: "L1", start: "2026-12-07", end: "2026-12-10", allDay: true },
        { id: "L2", title: "L2", start: "2026-12-08", end: "2026-12-11", allDay: true },
        day("a", 8),
        day("b", 9),
      ),
      week,
    );
    // Dia 08 tem 4 eventos > 2 → só a pista 0 cabe ali. L2 (pista 1) caberia nos dias
    // 09 e 10, mas some por inteiro e entra no "+N" dos três dias.
    const { visible, hidden } = limitRow(row, 2);
    expect(visible.map((s) => s.event.key)).toEqual(["L1"]);
    expect(hidden).toEqual([0, 0, 3, 1, 1, 0, 0]);
  });

  it("sem limite quando maxPerDay é infinito", () => {
    const row = layoutRow(events(day("a", 8), day("b", 9), day("c", 10), day("d", 11)), week);
    expect(limitRow(row, Infinity).visible).toHaveLength(4);
  });
});
