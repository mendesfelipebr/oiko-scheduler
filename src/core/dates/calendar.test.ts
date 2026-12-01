import {
  addDays,
  addMonths,
  diffInDays,
  eachDay,
  endOfMonthExclusive,
  getWeekday,
  startOfMonth,
  startOfWeek,
} from "./calendar";

describe("aritmética de datas", () => {
  it("soma dias atravessando mês e ano", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });

  it("não é afetada pelo horário de verão do ambiente", () => {
    // 2018-11-04: início do horário de verão em São Paulo (meia-noite não existiu).
    expect(addDays("2018-11-03", 1)).toBe("2018-11-04");
    expect(addDays("2018-11-04", 1)).toBe("2018-11-05");
  });

  it("soma meses limitando ao último dia do mês", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-12-15", 1)).toBe("2027-01-15");
    expect(addMonths("2026-03-31", -1)).toBe("2026-02-28");
  });

  it("calcula diferença e dia da semana", () => {
    expect(diffInDays("2027-01-01", "2026-12-25")).toBe(7);
    expect(diffInDays("2026-12-25", "2027-01-01")).toBe(-7);
    expect(getWeekday("2026-12-06")).toBe(0); // domingo
    expect(getWeekday("2026-12-05")).toBe(6); // sábado
  });

  it("encontra início da semana e do mês", () => {
    expect(startOfWeek("2026-12-02", 0)).toBe("2026-11-29");
    expect(startOfWeek("2026-12-02", 1)).toBe("2026-11-30");
    expect(startOfWeek("2026-12-06", 0)).toBe("2026-12-06");
    expect(startOfMonth("2026-12-17")).toBe("2026-12-01");
    expect(endOfMonthExclusive("2026-12-17")).toBe("2027-01-01");
  });

  it("lista os dias de um intervalo semiaberto", () => {
    expect(eachDay("2026-12-30", "2027-01-02")).toEqual(["2026-12-30", "2026-12-31", "2027-01-01"]);
    expect(eachDay("2026-12-30", "2026-12-30")).toEqual([]);
  });
});
