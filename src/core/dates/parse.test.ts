import {
  formatTimeOfDay,
  hasTimeComponent,
  isDateString,
  isDateTimeString,
  parseDate,
  parseDateTime,
  parseTime,
} from "./parse";

describe("parseDate", () => {
  it("aceita datas válidas", () => {
    expect(parseDate("2026-12-06")).toEqual({ year: 2026, month: 12, day: 6 });
    expect(parseDate("2028-02-29")).toEqual({ year: 2028, month: 2, day: 29 });
  });

  it("rejeita datas inexistentes ou malformadas", () => {
    for (const value of [
      "2026-02-29",
      "2026-13-01",
      "2026-00-10",
      "2026-1-5",
      "06/12/2026",
      "",
      null,
      20261206,
    ]) {
      expect(parseDate(value)).toBeNull();
    }
    expect(isDateString("2026-12-06T10:00:00Z")).toBe(false);
  });
});

describe("parseDateTime", () => {
  it("converte ISO com deslocamento em instante", () => {
    expect(parseDateTime("2026-11-27T19:00:00-03:00")).toBe(Date.UTC(2026, 10, 27, 22));
    expect(parseDateTime("2026-11-27T19:00-03:00")).toBe(Date.UTC(2026, 10, 27, 22));
    expect(parseDateTime("2026-11-27T22:00:00.500Z")).toBe(Date.UTC(2026, 10, 27, 22, 0, 0, 500));
  });

  it("rejeita horário sem deslocamento, só data ou valores fora do intervalo", () => {
    for (const value of [
      "2026-11-27T19:00:00",
      "2026-11-27",
      "2026-11-27T25:00:00Z",
      "2026-02-30T10:00:00Z",
      "2026-11-27T10:00:00+25:00",
      "amanhã",
      undefined,
    ]) {
      expect(isDateTimeString(value)).toBe(false);
    }
  });

  it("detecta componente de horário", () => {
    expect(hasTimeComponent("2026-11-27T19:00")).toBe(true);
    expect(hasTimeComponent("2026-11-27")).toBe(false);
  });
});

describe("parseTime", () => {
  it("converte HH:mm em minutos, aceitando 24:00", () => {
    expect(parseTime("00:00")).toBe(0);
    expect(parseTime("08:30")).toBe(510);
    expect(parseTime("24:00")).toBe(1440);
  });

  it("rejeita horários inválidos", () => {
    for (const value of ["24:30", "8:00", "12:60", "", null]) expect(parseTime(value)).toBeNull();
  });

  it("formata minutos como HH:mm", () => {
    expect(formatTimeOfDay(510)).toBe("08:30");
    expect(formatTimeOfDay(1440)).toBe("24:00");
  });
});
