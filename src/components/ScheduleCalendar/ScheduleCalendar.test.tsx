import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createRef, type ReactElement } from "react";
import type { ScheduleCalendarHandle, ScheduleEvent, ScheduleView } from "../../types";
import { ScheduleCalendar } from "./ScheduleCalendar";

const SP = "America/Sao_Paulo";

const events: ScheduleEvent[] = [
  {
    id: "1",
    title: "Culto de domingo",
    location: "Templo",
    start: "2026-12-06T19:00:00-03:00",
    end: "2026-12-06T21:00:00-03:00",
    categoryId: "culto",
    editable: false,
  },
  {
    id: "2",
    title: "Ensaio do louvor",
    start: "2026-12-03T19:30:00-03:00",
    end: "2026-12-03T21:30:00-03:00",
    categoryId: "ensaio",
  },
  { id: "4", title: "Retiro de jovens", start: "2026-12-11", end: "2026-12-14", allDay: true },
];

const categories = [
  { id: "culto", label: "Culto", color: "#7c3aed" },
  { id: "ensaio", label: "Ensaio", color: "#2563eb" },
];

const base = { timeZone: SP, defaultDate: "2026-12-02", categories };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-02T15:00:00Z"));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("ScheduleCalendar — mês", () => {
  it("renderiza o mês com título, dias da semana a partir de domingo e 5 semanas", () => {
    const { container } = render(<ScheduleCalendar events={events} {...base} />);

    expect(screen.getByRole("heading", { name: "Dezembro de 2026" })).toBeInTheDocument();
    const headers = screen.getAllByRole("columnheader").map((h) => h.textContent);
    expect(headers[0]).toBe("dom.");
    expect(container.querySelectorAll(".oiko-daygrid__week")).toHaveLength(5);

    const root = container.querySelector(".oiko-scheduler");
    expect(root).toHaveAttribute("data-view", "month");
    expect(root).toHaveAttribute("lang", "pt-BR");
  });

  it("mostra eventos com horário e eventos de vários dias", () => {
    render(<ScheduleCalendar events={events} {...base} />);
    expect(
      screen.getByRole("button", { name: "Culto de domingo, 19:00 – 21:00, Templo" }),
    ).toBeInTheDocument();
    // O retiro (sex 11 a dom 13/12) atravessa a virada da semana: dois segmentos contínuos.
    const parts = screen.getAllByRole("button", { name: /^Retiro de jovens/ });
    expect(parts).toHaveLength(2);
    expect(parts[0]).toHaveClass("oiko-event--bar", "oiko-event--continues-after");
    expect(parts[1]).toHaveClass("oiko-event--bar", "oiko-event--continues-before");
    expect(parts[0]!.style.gridColumn).toBe("6 / 8");
  });

  it("aplica a cor da categoria no evento", () => {
    render(<ScheduleCalendar events={events} {...base} />);
    const chip = screen.getByRole("button", { name: /^Ensaio do louvor/ });
    expect(chip.style.getPropertyValue("--oiko-event-color")).toBe("#2563eb");
  });

  it("navega entre meses e informa o período visível", async () => {
    const user = userEvent.setup();
    const onRangeChange = vi.fn();
    const onDateChange = vi.fn();
    render(
      <ScheduleCalendar
        events={[]}
        {...base}
        onRangeChange={onRangeChange}
        onDateChange={onDateChange}
      />,
    );

    expect(onRangeChange).toHaveBeenLastCalledWith({
      start: "2026-11-29",
      end: "2027-01-03",
      timeZone: SP,
    });

    await user.click(screen.getByRole("button", { name: "Próximo" }));
    expect(screen.getByRole("heading", { name: "Janeiro de 2027" })).toBeInTheDocument();
    expect(onDateChange).toHaveBeenLastCalledWith("2027-01-02");
    expect(onRangeChange).toHaveBeenLastCalledWith({
      start: "2026-12-27",
      end: "2027-02-07",
      timeZone: SP,
    });

    await user.click(screen.getByRole("button", { name: "Hoje" }));
    expect(screen.getByRole("heading", { name: "Dezembro de 2026" })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Anterior" }));
    expect(screen.getByRole("heading", { name: "Novembro de 2026" })).toBeInTheDocument();
  });

  it("mostra +N mais e abre a lista completa do dia", async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 5 }, (_, i) => ({
      id: `m${i}`,
      title: `Evento ${i}`,
      start: `2026-12-09T0${i + 1}:00:00-03:00`,
    }));
    render(<ScheduleCalendar events={many} {...base} />);

    // Limite 3: dia com 5 eventos mostra 2 e "+3 mais".
    expect(screen.getAllByRole("button", { name: /^Evento \d/ })).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "+3 mais" }));

    const dialog = screen.getByRole("dialog", { name: "Quarta-feira, 9 de dezembro" });
    expect(within(dialog).getAllByRole("button", { name: /^Evento \d/ })).toHaveLength(5);

    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("chama onDateClick e onEventClick", async () => {
    const user = userEvent.setup();
    const onDateClick = vi.fn();
    const onEventClick = vi.fn();
    render(
      <ScheduleCalendar
        events={events}
        {...base}
        onDateClick={onDateClick}
        onEventClick={onEventClick}
      />,
    );

    await user.click(screen.getByRole("button", { name: "domingo, 6 de dezembro de 2026" }));
    expect(onDateClick).toHaveBeenCalledWith({
      date: "2026-12-06",
      events: [events[0]],
      view: "month",
    });

    await user.click(screen.getAllByRole("button", { name: /^Retiro de jovens/ })[1]!);
    expect(onEventClick).toHaveBeenCalledWith({
      event: events[2],
      date: "2026-12-13",
      view: "month",
    });
    // Clique no evento não dispara o clique no dia.
    expect(onDateClick).toHaveBeenCalledTimes(1);
  });

  it("ignora eventos inválidos e os reporta", () => {
    const onInvalidEvent = vi.fn();
    const bad = { id: "x", title: "Sem horário", start: "2026-12-05" };
    render(
      <ScheduleCalendar events={[...events, bad]} {...base} onInvalidEvent={onInvalidEvent} />,
    );
    expect(onInvalidEvent).toHaveBeenCalledWith(bad, "missing-time");
    expect(screen.queryByText("Sem horário")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Culto de domingo/ })).toBeInTheDocument();
  });

  it("aplica a className do evento em todas as visualizações", async () => {
    const user = userEvent.setup();
    const cancelled = { ...events[1]!, className: "is-cancelled foo" };
    render(<ScheduleCalendar events={[cancelled]} {...base} />);

    for (const view of ["Mês", "Semana", "Quinzena", "Lista"]) {
      await user.click(screen.getByRole("button", { name: view }));
      // A semana de 02/12 contém o ensaio do dia 03.
      expect(screen.getByRole("button", { name: /^Ensaio do louvor/ })).toHaveClass(
        "oiko-event",
        "is-cancelled",
        "foo",
      );
    }
  });

  it("usa o locale informado", () => {
    render(<ScheduleCalendar events={[]} {...base} locale="en-US" />);
    expect(screen.getByRole("heading", { name: "December 2026" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Today" })).toBeInTheDocument();
  });

  it("aplica className e renderEvent personalizado", () => {
    const { container } = render(
      <ScheduleCalendar
        events={events}
        {...base}
        className="minha-agenda"
        renderEvent={({ event, color, isStart }) => (
          <span data-testid={`custom-${event.id}`} data-color={color} data-start={isStart}>
            ★ {event.title}
          </span>
        )}
      />,
    );
    expect(container.firstChild).toHaveClass("oiko-scheduler", "minha-agenda");
    expect(screen.getByTestId("custom-1")).toHaveAttribute("data-color", "#7c3aed");
    expect(screen.getByTestId("custom-1")).toHaveTextContent("★ Culto de domingo");
  });
});

describe("ScheduleCalendar — visualizações", () => {
  it("modo controlado: chama onViewChange sem trocar sozinho", async () => {
    const user = userEvent.setup();
    const onViewChange = vi.fn();
    const { rerender } = render(
      <ScheduleCalendar events={[]} {...base} view="month" onViewChange={onViewChange} />,
    );
    await user.click(screen.getByRole("button", { name: "Semana" }));
    expect(onViewChange).toHaveBeenCalledWith("week");
    expect(screen.getByRole("button", { name: "Mês" })).toHaveAttribute("aria-pressed", "true");

    rerender(<ScheduleCalendar events={[]} {...base} view="week" onViewChange={onViewChange} />);
    expect(screen.getByRole("button", { name: "Semana" })).toHaveAttribute("aria-pressed", "true");
  });

  it("limita o seletor às views informadas", () => {
    const views: ScheduleView[] = ["month", "list"];
    render(<ScheduleCalendar events={[]} {...base} views={views} />);
    expect(screen.getByRole("button", { name: "Lista" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Semana" })).not.toBeInTheDocument();
  });

  it("semana: grade de horários, faixa de dia inteiro e seleção de horário", async () => {
    const user = userEvent.setup();
    const onSlotSelect = vi.fn();
    const { container } = render(
      <ScheduleCalendar
        events={events}
        {...base}
        defaultView="week"
        defaultDate="2026-12-11"
        onSlotSelect={onSlotSelect}
      />,
    );

    // Intl usa espaços finos em volta do traço.
    expect(screen.getByRole("heading", { level: 2 }).textContent?.replace(/\s/g, " ")).toBe(
      "6 – 12 de dez. de 2026",
    );
    const block = screen.getByRole("button", { name: "Culto de domingo, 19:00 – 21:00, Templo" });
    expect(block).toHaveClass("oiko-event--block");
    expect(block.style.top).toBe(`${(19 / 24) * 100}%`);

    const allDay = container.querySelector(".oiko-timegrid__allday-events");
    expect(within(allDay as HTMLElement).getByRole("button", { name: /^Retiro/ })).toBeVisible();

    const slot = container.querySelector('[data-date="2026-12-08"] [data-time="10:00"]');
    await user.click(slot as HTMLElement);
    expect(onSlotSelect).toHaveBeenCalledWith({
      start: "2026-12-08T10:00:00-03:00",
      end: "2026-12-08T10:30:00-03:00",
      allDay: false,
    });
  });

  it("semana: respeita slotMinTime/slotMaxTime e hiddenDays", () => {
    const { container } = render(
      <ScheduleCalendar
        events={events}
        {...base}
        defaultView="week"
        defaultDate="2026-12-06"
        slotMinTime="06:00"
        slotMaxTime="22:00"
        hiddenDays={[6]}
      />,
    );
    expect(container.querySelectorAll(".oiko-timegrid__col")).toHaveLength(6);
    expect(
      container.querySelectorAll('[data-date="2026-12-06"] .oiko-timegrid__slot'),
    ).toHaveLength(32);
    const block = screen.getByRole("button", { name: /^Culto de domingo/ });
    expect(block.style.top).toBe(`${((19 - 6) / 16) * 100}%`);
  });

  it("evento que atravessa a meia-noite aparece nos dois dias da semana", () => {
    render(
      <ScheduleCalendar
        events={[
          {
            id: "v",
            title: "Vigília",
            start: "2026-12-18T22:00:00-03:00",
            end: "2026-12-19T02:00:00-03:00",
          },
        ]}
        {...base}
        defaultView="week"
        defaultDate="2026-12-18"
      />,
    );
    const parts = screen.getAllByRole("button", { name: /^Vigília/ });
    expect(parts).toHaveLength(2);
    expect(parts[0]).toHaveClass("oiko-event--continues-after");
    expect(parts[1]).toHaveClass("oiko-event--continues-before");
  });

  it("quinzena: 2 linhas com todos os eventos de cada dia", () => {
    const many = Array.from({ length: 5 }, (_, i) => ({
      id: `m${i}`,
      title: `Evento ${i}`,
      start: `2026-12-09T0${i + 1}:00:00-03:00`,
    }));
    const { container } = render(
      <ScheduleCalendar events={many} {...base} defaultView="fortnight" />,
    );
    expect(container.querySelectorAll(".oiko-daygrid__week")).toHaveLength(2);
    expect(screen.getAllByRole("button", { name: /^Evento \d/ })).toHaveLength(5);
    expect(screen.queryByText(/mais/)).not.toBeInTheDocument();
  });

  it("lista: agrupada por dia e mensagem quando vazia", async () => {
    const user = userEvent.setup();
    render(<ScheduleCalendar events={events} {...base} defaultView="list" />);

    const headings = screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent);
    expect(headings).toEqual([
      "Quinta-feira, 3 de dezembro",
      "Domingo, 6 de dezembro",
      "Sexta-feira, 11 de dezembro",
      "Sábado, 12 de dezembro",
      "Domingo, 13 de dezembro",
    ]);

    await user.click(screen.getByRole("button", { name: "Próximo" }));
    expect(screen.getByText("Nenhum evento")).toBeInTheDocument();
  });
});

describe("ScheduleCalendar — edição", () => {
  it("cria evento pelo formulário embutido", async () => {
    const user = userEvent.setup();
    const onEventCreate = vi.fn();
    render(<ScheduleCalendar events={events} {...base} editable onEventCreate={onEventCreate} />);

    await user.click(screen.getByRole("button", { name: "Adicionar evento" }));
    const dialog = screen.getByRole("dialog", { name: "Adicionar evento" });

    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Informe um título.");
    expect(onEventCreate).not.toHaveBeenCalled();

    await user.type(within(dialog).getByLabelText("Título"), "Reunião de oração");
    await user.type(within(dialog).getByLabelText("Local"), "Sala 2");
    await user.selectOptions(within(dialog).getByLabelText("Categoria"), "culto");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));

    expect(onEventCreate).toHaveBeenCalledWith({
      title: "Reunião de oração",
      location: "Sala 2",
      categoryId: "culto",
      start: "2026-12-02T08:00:00-03:00",
      end: "2026-12-02T09:00:00-03:00",
    });
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });

  it("clique em um dia abre a criação de evento de dia inteiro", async () => {
    const user = userEvent.setup();
    const onEventCreate = vi.fn();
    render(<ScheduleCalendar events={[]} {...base} editable onEventCreate={onEventCreate} />);

    await user.click(screen.getByRole("button", { name: "terça-feira, 15 de dezembro de 2026" }));
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByLabelText("Dia inteiro")).toBeChecked();
    await user.type(within(dialog).getByLabelText("Título"), "Mutirão");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));

    expect(onEventCreate).toHaveBeenCalledWith({
      title: "Mutirão",
      start: "2026-12-15",
      end: "2026-12-16",
      allDay: true,
    });
  });

  it("aguarda a Promise e mostra o erro se ela for rejeitada", async () => {
    const user = userEvent.setup();
    let reject: (error: Error) => void = () => {};
    const onEventCreate = vi.fn(
      () =>
        new Promise<void>((_, r) => {
          reject = r;
        }),
    );
    render(<ScheduleCalendar events={[]} {...base} editable onEventCreate={onEventCreate} />);

    await user.click(screen.getByRole("button", { name: "Adicionar evento" }));
    const dialog = screen.getByRole("dialog");
    await user.type(within(dialog).getByLabelText("Título"), "Culto especial");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));

    expect(dialog).toHaveAttribute("aria-busy", "true");
    expect(within(dialog).getByRole("button", { name: "Salvar" })).toBeDisabled();

    await act(async () => reject(new Error("Servidor indisponível")));
    expect(within(dialog).getByRole("alert")).toHaveTextContent("Servidor indisponível");
    expect(within(dialog).getByLabelText("Título")).toHaveValue("Culto especial");
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("edita e exclui eventos, preservando campos desconhecidos", async () => {
    const user = userEvent.setup();
    const onEventUpdate = vi.fn();
    const onEventDelete = vi.fn();
    const withMeta = { ...events[1]!, meta: { ministry: "Louvor" } };
    render(
      <ScheduleCalendar
        events={[withMeta]}
        {...base}
        editable
        onEventUpdate={onEventUpdate}
        onEventDelete={onEventDelete}
      />,
    );

    await user.click(screen.getByRole("button", { name: /^Ensaio do louvor/ }));
    let dialog = screen.getByRole("dialog", { name: "Editar evento" });
    const title = within(dialog).getByLabelText("Título");
    await user.clear(title);
    await user.type(title, "Ensaio geral");
    await user.click(within(dialog).getByRole("button", { name: "Salvar" }));

    expect(onEventUpdate).toHaveBeenCalledWith({
      event: { ...withMeta, title: "Ensaio geral" },
      previous: withMeta,
    });

    await user.click(screen.getByRole("button", { name: /^Ensaio do louvor/ }));
    dialog = screen.getByRole("dialog");
    await user.click(within(dialog).getByRole("button", { name: "Excluir evento" }));
    expect(within(dialog).getByText(/Tem certeza/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Excluir evento" }));
    expect(onEventDelete).toHaveBeenCalledWith(withMeta);
  });

  it("evento com editable: false abre somente leitura", async () => {
    const user = userEvent.setup();
    render(<ScheduleCalendar events={events} {...base} editable onEventUpdate={vi.fn()} />);

    await user.click(screen.getByRole("button", { name: /^Culto de domingo/ }));
    const dialog = screen.getByRole("dialog", { name: "Culto de domingo" });
    expect(within(dialog).getByLabelText("Título")).toBeDisabled();
    expect(within(dialog).queryByRole("button", { name: "Salvar" })).not.toBeInTheDocument();
    await user.click(within(dialog).getAllByRole("button", { name: "Fechar" })[1]!);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("sem editable, clicar em eventos e dias não abre formulário", async () => {
    const user = userEvent.setup();
    render(<ScheduleCalendar events={events} {...base} />);
    await user.click(screen.getByRole("button", { name: /^Ensaio do louvor/ }));
    await user.click(screen.getByRole("button", { name: "terça-feira, 15 de dezembro de 2026" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Adicionar evento" })).not.toBeInTheDocument();
  });

  it('eventForm="external" delega criação e edição para a aplicação', async () => {
    const user = userEvent.setup();
    const onEventCreateRequest = vi.fn();
    const onEventEditRequest = vi.fn();
    render(
      <ScheduleCalendar
        events={events}
        {...base}
        editable
        eventForm="external"
        onEventCreateRequest={onEventCreateRequest}
        onEventEditRequest={onEventEditRequest}
      />,
    );

    await user.click(screen.getByRole("button", { name: "terça-feira, 15 de dezembro de 2026" }));
    expect(onEventCreateRequest).toHaveBeenCalledWith({
      title: "",
      start: "2026-12-15",
      end: "2026-12-16",
      allDay: true,
    });

    await user.click(screen.getByRole("button", { name: /^Ensaio do louvor/ }));
    expect(onEventEditRequest).toHaveBeenCalledWith(events[1]);

    // Evento somente leitura: não pede edição.
    await user.click(screen.getByRole("button", { name: /^Culto de domingo/ }));
    expect(onEventEditRequest).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("ScheduleCalendar — ref e layout", () => {
  it("expõe controle imperativo", async () => {
    const ref = createRef<ScheduleCalendarHandle>();
    const onEventCreateRequest = vi.fn();
    render(
      <ScheduleCalendar
        ref={ref}
        events={[]}
        {...base}
        editable
        eventForm="external"
        onEventCreateRequest={onEventCreateRequest}
      />,
    );

    act(() => ref.current!.next());
    expect(screen.getByRole("heading", { name: "Janeiro de 2027" })).toBeInTheDocument();
    expect(ref.current!.getRange()).toEqual({
      start: "2026-12-27",
      end: "2027-02-07",
      timeZone: SP,
    });

    act(() => ref.current!.changeView("week"));
    act(() => ref.current!.goToDate("2026-12-25"));
    expect(ref.current!.getRange()).toEqual({
      start: "2026-12-20",
      end: "2026-12-27",
      timeZone: SP,
    });

    act(() => ref.current!.today());
    expect(ref.current!.getRange().start).toBe("2026-11-29");

    act(() => ref.current!.openCreateForm({ title: "Novo" }));
    expect(onEventCreateRequest).toHaveBeenCalledWith({
      title: "Novo",
      start: "2026-12-02T08:00:00-03:00",
      end: "2026-12-02T09:00:00-03:00",
    });
  });

  it("layout compacto pela largura do container: pontos e painel do dia", async () => {
    const user = userEvent.setup();
    const observers: ResizeObserverCallback[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(cb: ResizeObserverCallback) {
          observers.push(cb);
        }
        observe() {}
        disconnect() {}
      },
    );

    const { container } = render(
      <ScheduleCalendar events={events} {...base} defaultDate="2026-12-06" />,
    );
    act(() => {
      for (const cb of observers) {
        cb([{ contentRect: { width: 400 } } as ResizeObserverEntry], {} as ResizeObserver);
      }
    });

    const root = container.querySelector(".oiko-scheduler");
    expect(root).toHaveAttribute("data-layout", "compact");
    const panel = screen.getByRole("region", { name: "Domingo, 6 de dezembro" });
    expect(within(panel).getByRole("button", { name: /^Culto de domingo/ })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^quinta-feira, 3 de dezembro de 2026/ }));
    const next = screen.getByRole("region", { name: "Quinta-feira, 3 de dezembro" });
    expect(within(next).getByRole("button", { name: /^Ensaio do louvor/ })).toBeInTheDocument();

    act(() => {
      for (const cb of observers) {
        cb([{ contentRect: { width: 900 } } as ResizeObserverEntry], {} as ResizeObserver);
      }
    });
    expect(root).toHaveAttribute("data-layout", "regular");
    vi.unstubAllGlobals();
  });
});

describe("ScheduleCalendar — semana e quinzena no celular", () => {
  function renderCompact(ui: ReactElement) {
    const observers: ResizeObserverCallback[] = [];
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(cb: ResizeObserverCallback) {
          observers.push(cb);
        }
        observe() {}
        disconnect() {}
      },
    );
    const result = render(ui);
    act(() => {
      for (const cb of observers) {
        cb([{ contentRect: { width: 390 } } as ResizeObserverEntry], {} as ResizeObserver);
      }
    });
    return result;
  }

  afterEach(() => vi.unstubAllGlobals());

  it("semana: um cartão por dia com horários, sem grade de horários", async () => {
    const user = userEvent.setup();
    const onEventCreateRequest = vi.fn();
    const vigilia = {
      id: "v",
      title: "Vigília",
      start: "2026-12-18T22:00:00-03:00",
      end: "2026-12-19T02:00:00-03:00",
    };
    const { container } = renderCompact(
      <ScheduleCalendar
        events={[...events, vigilia]}
        {...base}
        defaultView="week"
        defaultDate="2026-12-18"
        editable
        eventForm="external"
        onEventCreateRequest={onEventCreateRequest}
      />,
    );

    expect(container.querySelector(".oiko-timegrid")).toBeNull();
    expect(container.querySelectorAll(".oiko-daycards__day")).toHaveLength(7);

    const sexta = screen.getByRole("listitem", { name: "sexta-feira, 18 de dezembro" });
    expect(within(sexta).getByRole("button", { name: /^Vigília/ })).toHaveTextContent(
      "22:00Vigília",
    );
    const sabado = screen.getByRole("listitem", { name: "sábado, 19 de dezembro" });
    expect(within(sabado).getByRole("button", { name: /^Vigília/ })).toHaveTextContent(
      "Vigília→ 02:00",
    );
    const terca = screen.getByRole("listitem", { name: "terça-feira, 15 de dezembro" });
    expect(within(terca).getByText("Nenhum evento")).toBeInTheDocument();

    await user.click(
      within(sexta).getByRole("button", {
        name: "Adicionar evento: sexta-feira, 18 de dezembro",
      }),
    );
    expect(onEventCreateRequest).toHaveBeenCalledWith({
      title: "",
      start: "2026-12-18T08:00:00-03:00",
      end: "2026-12-18T09:00:00-03:00",
    });
  });

  it("quinzena: 14 cartões com os horários", () => {
    const { container } = renderCompact(
      <ScheduleCalendar events={events} {...base} defaultView="fortnight" />,
    );
    expect(container.querySelectorAll(".oiko-daycards__day")).toHaveLength(14);
    const domingo = screen.getByRole("listitem", { name: "domingo, 6 de dezembro" });
    expect(within(domingo).getByRole("button", { name: /^Culto de domingo/ })).toHaveTextContent(
      "19:00",
    );
  });
});
