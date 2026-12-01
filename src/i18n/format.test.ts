import {
  capitalize,
  formatDate,
  formatTime,
  formatTimeRange,
  formatViewTitle,
  formatWeekdayShort,
  resolveLocale,
} from "./format";
import { getLocaleWeekStart } from "./locale";

const SP = "America/Sao_Paulo";
const at19 = Date.parse("2026-12-06T19:00:00-03:00");
const at21 = Date.parse("2026-12-06T21:00:00-03:00");

describe("format", () => {
  it("formata datas de calendário sem depender do fuso", () => {
    expect(formatDate("2026-12-06", "pt-BR", { day: "numeric", month: "long" })).toBe(
      "6 de dezembro",
    );
    expect(formatDate("2026-12-06", "en-US", { weekday: "long" })).toBe("Sunday");
  });

  it("formata horários no fuso e ciclo de horas", () => {
    expect(formatTime(at19, "pt-BR", SP)).toBe("19:00");
    expect(formatTime(at19, "pt-BR", "UTC")).toBe("22:00");
    expect(formatTime(at19, "en-US", SP)).toMatch(/^7:00\sPM$/);
    expect(formatTime(at19, "en-US", SP, "24h")).toBe("19:00");
    expect(formatTime(at19, "pt-BR", SP, "12h")).toMatch(/^7:00/);
    expect(formatTimeRange(at19, at21, "pt-BR", SP)).toBe("19:00 – 21:00");
    expect(formatTimeRange(at19, at19, "pt-BR", SP)).toBe("19:00");
  });

  it("formata títulos das visualizações", () => {
    const month = { start: "2026-11-29", end: "2027-01-03" };
    expect(formatViewTitle("month", "2026-12-17", month, "pt-BR")).toBe("Dezembro de 2026");
    expect(formatViewTitle("month", "2026-12-17", month, "en-US")).toBe("December 2026");

    // Intl usa espaços finos em volta do traço.
    const plain = (text: string) => text.replace(/\s/g, " ");
    const fortnight = { start: "2026-11-29", end: "2026-12-13" };
    expect(plain(formatViewTitle("fortnight", "2026-12-02", fortnight, "pt-BR"))).toBe(
      "29 de nov. – 12 de dez. de 2026",
    );
    expect(plain(formatViewTitle("list", "2026-12-02", fortnight, "pt-BR", "fortnight"))).toBe(
      "29 de nov. – 12 de dez. de 2026",
    );
  });

  it("nomes curtos dos dias da semana", () => {
    expect(formatWeekdayShort(0, "pt-BR")).toBe("dom.");
    expect(formatWeekdayShort(1, "en-US")).toBe("Mon");
  });

  it("utilitários de locale", () => {
    expect(capitalize("dezembro", "pt-BR")).toBe("Dezembro");
    expect(resolveLocale("pt-br")).toBe("pt-BR");
    expect(resolveLocale("??")).toBe("en-US");
    expect(resolveLocale(undefined)).toBe("pt-BR");
  });
});

describe("getLocaleWeekStart", () => {
  it("deriva o início da semana do locale", () => {
    expect(getLocaleWeekStart("pt-BR")).toBe(0);
    expect(getLocaleWeekStart("en-US")).toBe(0);
    expect(getLocaleWeekStart("de-DE")).toBe(1);
    expect(getLocaleWeekStart("en-GB")).toBe(1);
    expect(getLocaleWeekStart("inválido!")).toBe(0);
  });
});
