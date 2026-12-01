import { getViewRange, navigateDate, rangeContains, rangesOverlap } from "./ranges";

const sunday = { weekStartsOn: 0 as const };
const monday = { weekStartsOn: 1 as const };

describe("getViewRange", () => {
  it("mês: semanas completas que contêm o mês", () => {
    // Dezembro/2026 começa numa terça e termina numa quinta.
    expect(getViewRange("month", "2026-12-17", sunday)).toEqual({
      start: "2026-11-29",
      end: "2027-01-03",
    });
    expect(getViewRange("month", "2026-12-17", monday)).toEqual({
      start: "2026-11-30",
      end: "2027-01-04",
    });
  });

  it("mês: 6 linhas quando necessário e 4 quando o mês cabe exatamente", () => {
    // Agosto/2026: começa no sábado → 6 semanas.
    const aug = getViewRange("month", "2026-08-10", sunday);
    expect(aug).toEqual({ start: "2026-07-26", end: "2026-09-06" });
    // Fevereiro/2026: começa no domingo e tem 28 dias → 4 semanas.
    expect(getViewRange("month", "2026-02-10", sunday)).toEqual({
      start: "2026-02-01",
      end: "2026-03-01",
    });
  });

  it("semana e quinzena a partir de weekStartsOn", () => {
    expect(getViewRange("week", "2026-12-02", sunday)).toEqual({
      start: "2026-11-29",
      end: "2026-12-06",
    });
    expect(getViewRange("fortnight", "2026-12-02", sunday)).toEqual({
      start: "2026-11-29",
      end: "2026-12-13",
    });
    expect(getViewRange("week", "2026-12-06", monday)).toEqual({
      start: "2026-11-30",
      end: "2026-12-07",
    });
  });

  it("lista: mês por padrão, ou o listRange informado", () => {
    expect(getViewRange("list", "2026-12-17", sunday)).toEqual({
      start: "2026-12-01",
      end: "2027-01-01",
    });
    expect(getViewRange("list", "2026-12-17", { ...sunday, listRange: "week" })).toEqual({
      start: "2026-12-13",
      end: "2026-12-20",
    });
    expect(getViewRange("list", "2026-12-17", { ...sunday, listRange: "fortnight" })).toEqual({
      start: "2026-12-13",
      end: "2026-12-27",
    });
  });
});

describe("navigateDate", () => {
  it("avança e volta de acordo com a visualização", () => {
    expect(navigateDate("month", "2026-12-17", 1)).toBe("2027-01-17");
    expect(navigateDate("month", "2026-03-31", -1)).toBe("2026-02-28");
    expect(navigateDate("week", "2026-12-17", 1)).toBe("2026-12-24");
    expect(navigateDate("fortnight", "2026-12-17", -1)).toBe("2026-12-03");
    expect(navigateDate("list", "2026-12-17", 1)).toBe("2027-01-17");
    expect(navigateDate("list", "2026-12-17", 1, { listRange: "week" })).toBe("2026-12-24");
  });
});

describe("intervalos semiabertos", () => {
  it("o fim é exclusivo", () => {
    const range = { start: "2026-12-01", end: "2026-12-02" };
    expect(rangeContains(range, "2026-12-01")).toBe(true);
    expect(rangeContains(range, "2026-12-02")).toBe(false);
    expect(rangesOverlap(0, 10, 10, 20)).toBe(false);
    expect(rangesOverlap(0, 11, 10, 20)).toBe(true);
  });
});
