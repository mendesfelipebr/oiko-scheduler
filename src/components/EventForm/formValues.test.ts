import { eventToFormValues, formValuesToInput, shiftEnd, type FormValues } from "./formValues";

const SP = "America/Sao_Paulo";
const ctx = {
  timeZone: SP,
  defaultEventDuration: 60,
  fallbackDate: "2026-12-02",
  fallbackMinutes: 8 * 60,
};

describe("eventToFormValues", () => {
  it("evento com horário: data e hora no fuso da agenda", () => {
    const values = eventToFormValues(
      { title: "Culto", start: "2026-12-06T22:00:00Z", end: "2026-12-07T00:30:00Z" },
      ctx,
    );
    expect(values).toMatchObject({
      allDay: false,
      startDate: "2026-12-06",
      startTime: "19:00",
      endDate: "2026-12-06",
      endTime: "21:30",
    });
  });

  it("dia inteiro: mostra o último dia (inclusivo)", () => {
    const values = eventToFormValues(
      { title: "Retiro", start: "2026-12-11", end: "2026-12-14", allDay: true },
      ctx,
    );
    expect(values).toMatchObject({ allDay: true, startDate: "2026-12-11", endDate: "2026-12-13" });
  });

  it("rascunho vazio usa data e horário padrão", () => {
    expect(eventToFormValues({}, ctx)).toMatchObject({
      title: "",
      startDate: "2026-12-02",
      startTime: "08:00",
      endTime: "09:00",
    });
  });
});

describe("formValuesToInput", () => {
  const values: FormValues = {
    title: "  Ensaio  ",
    description: "",
    location: "Salão",
    allDay: false,
    startDate: "2026-12-03",
    startTime: "19:30",
    endDate: "2026-12-03",
    endTime: "21:30",
    categoryId: "",
    color: "",
  };

  it("gera ISO com deslocamento e remove campos vazios", () => {
    expect(formValuesToInput(values, {}, SP)).toEqual({
      input: {
        title: "Ensaio",
        location: "Salão",
        start: "2026-12-03T19:30:00-03:00",
        end: "2026-12-03T21:30:00-03:00",
      },
    });
  });

  it("dia inteiro volta a ter end exclusivo", () => {
    const result = formValuesToInput(
      { ...values, allDay: true, startDate: "2026-12-11", endDate: "2026-12-13" },
      {},
      SP,
    );
    expect(result).toEqual({
      input: {
        title: "Ensaio",
        location: "Salão",
        start: "2026-12-11",
        end: "2026-12-14",
        allDay: true,
      },
    });
  });

  it("preserva meta e outros campos da base", () => {
    const base = { title: "x", start: "", meta: { ministry: "Louvor" }, editable: true };
    const result = formValuesToInput({ ...values, location: "" }, base, SP);
    expect(result).toEqual({
      input: {
        title: "Ensaio",
        start: "2026-12-03T19:30:00-03:00",
        end: "2026-12-03T21:30:00-03:00",
        meta: { ministry: "Louvor" },
        editable: true,
      },
    });
  });

  it("valida título e término", () => {
    expect(formValuesToInput({ ...values, title: "  " }, {}, SP)).toEqual({
      error: "errorTitleRequired",
    });
    expect(formValuesToInput({ ...values, endTime: "19:30" }, {}, SP)).toEqual({
      error: "errorEndBeforeStart",
    });
    expect(
      formValuesToInput(
        { ...values, allDay: true, startDate: "2026-12-11", endDate: "2026-12-10" },
        {},
        SP,
      ),
    ).toEqual({ error: "errorEndBeforeStart" });
  });
});

describe("shiftEnd", () => {
  const previous: FormValues = {
    title: "",
    description: "",
    location: "",
    allDay: false,
    startDate: "2026-12-03",
    startTime: "22:00",
    endDate: "2026-12-03",
    endTime: "23:30",
    categoryId: "",
    color: "",
  };

  it("mantém a duração ao mudar o início, atravessando a meia-noite", () => {
    expect(shiftEnd(previous, { ...previous, startTime: "23:00" })).toMatchObject({
      endDate: "2026-12-04",
      endTime: "00:30",
    });
    expect(shiftEnd(previous, { ...previous, startDate: "2026-12-10" })).toMatchObject({
      endDate: "2026-12-10",
      endTime: "23:30",
    });
  });

  it("dia inteiro: mantém a quantidade de dias", () => {
    const allDay = { ...previous, allDay: true, endDate: "2026-12-05" };
    expect(shiftEnd(allDay, { ...allDay, startDate: "2026-12-10" }).endDate).toBe("2026-12-12");
  });
});
