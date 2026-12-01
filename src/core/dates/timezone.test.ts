import {
  getZonedMinutes,
  isValidTimeZone,
  resolveTimeZone,
  startOfDayInstant,
  toOffsetDateTime,
  todayIn,
  toZonedDate,
  zonedTimeToInstant,
} from "./timezone";

const SP = "America/Sao_Paulo";
const NY = "America/New_York";

describe("timezone", () => {
  it("valida fusos e usa o do dispositivo como reserva", () => {
    expect(isValidTimeZone(SP)).toBe(true);
    expect(isValidTimeZone("Mars/Olympus")).toBe(false);
    expect(isValidTimeZone("")).toBe(false);
    expect(resolveTimeZone(SP)).toBe(SP);
    expect(resolveTimeZone("Mars/Olympus")).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
  });

  it("calcula o dia do instante no fuso da agenda", () => {
    const instant = Date.parse("2026-12-07T01:30:00Z"); // 22:30 de 06/12 em SP
    expect(toZonedDate(instant, SP)).toBe("2026-12-06");
    expect(toZonedDate(instant, "UTC")).toBe("2026-12-07");
    expect(toZonedDate(instant, "Asia/Tokyo")).toBe("2026-12-07");
  });

  it("calcula os minutos do relógio local", () => {
    expect(getZonedMinutes(Date.parse("2026-12-06T19:15:00-03:00"), SP)).toBe(19 * 60 + 15);
    expect(getZonedMinutes(Date.parse("2026-12-06T19:15:00-03:00"), "UTC")).toBe(22 * 60 + 15);
  });

  it("converte data + minutos do fuso em instante", () => {
    expect(zonedTimeToInstant("2026-12-06", 19 * 60, SP)).toBe(
      Date.parse("2026-12-06T19:00:00-03:00"),
    );
    expect(zonedTimeToInstant("2026-12-06", 1440, SP)).toBe(
      Date.parse("2026-12-07T00:00:00-03:00"),
    );
    expect(startOfDayInstant("2026-12-06", SP)).toBe(Date.parse("2026-12-06T00:00:00-03:00"));
  });

  it("respeita o horário de verão", () => {
    // Nova York: 08/03/2026 tem 23 horas.
    const day = startOfDayInstant("2026-03-08", NY);
    const next = startOfDayInstant("2026-03-09", NY);
    expect((next - day) / 3_600_000).toBe(23);
    expect(toOffsetDateTime(zonedTimeToInstant("2026-03-08", 600, NY), NY)).toBe(
      "2026-03-08T10:00:00-04:00",
    );
    expect(toOffsetDateTime(zonedTimeToInstant("2026-03-07", 600, NY), NY)).toBe(
      "2026-03-07T10:00:00-05:00",
    );
  });

  it("gera ISO com deslocamento e calcula hoje", () => {
    expect(toOffsetDateTime(Date.parse("2026-12-06T22:00:00Z"), SP)).toBe(
      "2026-12-06T19:00:00-03:00",
    );
    expect(toOffsetDateTime(Date.parse("2026-12-06T22:00:00Z"), "Asia/Kolkata")).toBe(
      "2026-12-07T03:30:00+05:30",
    );
    expect(todayIn(SP, Date.parse("2026-12-07T02:00:00Z"))).toBe("2026-12-06");
  });
});
