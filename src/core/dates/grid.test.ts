import { chunkWeeks, filterHiddenDays, getGridWeeks, getWeekdayOrder } from "./grid";

describe("grid", () => {
  it("divide o período em semanas", () => {
    const weeks = chunkWeeks({ start: "2026-11-29", end: "2027-01-03" });
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([
      "2026-11-29",
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
    ]);
    expect(weeks[4]?.[6]).toBe("2027-01-02");
  });

  it("remove dias ocultos", () => {
    const week = [
      "2026-11-29",
      "2026-11-30",
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
    ];
    expect(filterHiddenDays(week, [0, 6])).toEqual(week.slice(1, 6));
    expect(getGridWeeks({ start: "2026-11-29", end: "2026-12-13" }, [0, 6])).toHaveLength(2);
  });

  it("ordena os dias da semana a partir de weekStartsOn", () => {
    expect(getWeekdayOrder(0)).toEqual([0, 1, 2, 3, 4, 5, 6]);
    expect(getWeekdayOrder(1)).toEqual([1, 2, 3, 4, 5, 6, 0]);
    expect(getWeekdayOrder(1, [0, 6])).toEqual([1, 2, 3, 4, 5]);
  });
});
