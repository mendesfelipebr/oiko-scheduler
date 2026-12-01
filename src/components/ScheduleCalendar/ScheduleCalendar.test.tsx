import { render, screen } from "@testing-library/react";
import { ScheduleCalendar } from "./ScheduleCalendar";

describe("ScheduleCalendar", () => {
  it("renderiza com a visualização padrão (mês) em pt-BR", () => {
    const { container } = render(<ScheduleCalendar events={[]} />);

    const root = container.querySelector(".oiko-scheduler");
    expect(root).toHaveAttribute("data-view", "month");
    expect(root).toHaveAttribute("lang", "pt-BR");
    expect(screen.getByText("Mês")).toBeInTheDocument();
  });

  it("usa as mensagens do locale informado", () => {
    render(<ScheduleCalendar events={[]} locale="en-US" view="week" />);
    expect(screen.getByText("Week")).toBeInTheDocument();
  });

  it("aplica className e recebe os eventos", () => {
    const { container } = render(
      <ScheduleCalendar
        className="minha-agenda"
        events={[{ id: "1", title: "Culto", start: "2026-12-06T19:00:00-03:00" }]}
      />,
    );

    expect(container.firstChild).toHaveClass("oiko-scheduler", "minha-agenda");
    expect(screen.getByTestId("oiko-event-count")).toHaveTextContent("1");
  });
});
