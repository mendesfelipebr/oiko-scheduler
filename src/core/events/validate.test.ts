import type { ScheduleEvent } from "../../types";
import { validateEvent } from "./validate";

const base = { id: "1", title: "Culto" };
const check = (event: Partial<ScheduleEvent> & Record<string, unknown>) =>
  validateEvent({ ...base, ...event } as ScheduleEvent);

describe("validateEvent", () => {
  it("aceita eventos válidos", () => {
    expect(check({ start: "2026-12-06T19:00:00-03:00" })).toBeNull();
    expect(
      check({ start: "2026-12-06T19:00:00-03:00", end: "2026-12-06T21:00:00-03:00" }),
    ).toBeNull();
    expect(
      check({ start: "2026-12-06T19:00:00-03:00", end: "2026-12-06T19:00:00-03:00" }),
    ).toBeNull();
    expect(check({ start: "2026-12-11", end: "2026-12-14", allDay: true })).toBeNull();
    expect(check({ start: "2026-12-11", allDay: true })).toBeNull();
    expect(check({ id: 7 as unknown as string, start: "2026-12-11", allDay: true })).toBeNull();
    expect(check({ title: "", start: "2026-12-11", allDay: true })).toBeNull();
  });

  it("rejeita id e título inválidos", () => {
    expect(check({ id: "", start: "2026-12-11", allDay: true })).toBe("invalid-id");
    expect(check({ id: undefined, start: "2026-12-11", allDay: true })).toBe("invalid-id");
    expect(check({ title: undefined, start: "2026-12-11", allDay: true })).toBe("invalid-title");
  });

  it("rejeita datas malformadas", () => {
    expect(check({ start: "ontem" })).toBe("invalid-start");
    expect(check({ start: "2026-12-06T19:00:00-03:00", end: "depois" })).toBe("invalid-end");
    expect(check({ start: "2026-12-06T19:00:00" })).toBe("invalid-start");
  });

  it("rejeita evento com horário sem horário e dia inteiro com horário", () => {
    expect(check({ start: "2026-12-06" })).toBe("missing-time");
    expect(check({ start: "2026-12-06T19:00:00-03:00", end: "2026-12-07" })).toBe("missing-time");
    expect(check({ start: "2026-12-06T19:00:00-03:00", allDay: true })).toBe("all-day-with-time");
    expect(check({ start: "2026-12-06", end: "2026-12-07T10:00:00Z", allDay: true })).toBe(
      "all-day-with-time",
    );
  });

  it("rejeita fim antes do início", () => {
    expect(check({ start: "2026-12-06T19:00:00-03:00", end: "2026-12-06T18:00:00-03:00" })).toBe(
      "end-before-start",
    );
    expect(check({ start: "2026-12-06", end: "2026-12-05", allDay: true })).toBe(
      "end-before-start",
    );
  });
});
