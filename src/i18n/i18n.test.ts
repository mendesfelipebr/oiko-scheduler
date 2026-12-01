import { enUS, formatMessage, ptBR, resolveMessages } from "./index";

describe("resolveMessages", () => {
  it("usa o locale exato", () => {
    expect(resolveMessages("pt-BR")).toBe(ptBR);
    expect(resolveMessages("en-US")).toBe(enUS);
  });

  it("cai para o mesmo idioma quando o locale não existe", () => {
    expect(resolveMessages("pt-PT").today).toBe("Hoje");
    expect(resolveMessages("en-GB").today).toBe("Today");
  });

  it("cai para en-US em idiomas sem tradução embutida", () => {
    expect(resolveMessages("es-ES").today).toBe("Today");
  });

  it("aplica mensagens personalizadas por cima das embutidas", () => {
    const messages = resolveMessages("es-ES", { today: "Hoy" });
    expect(messages.today).toBe("Hoy");
    expect(messages.week).toBe("Week");
  });
});

describe("formatMessage", () => {
  it("substitui variáveis e mantém as desconhecidas", () => {
    expect(formatMessage("+{count} mais", { count: 3 })).toBe("+3 mais");
    expect(formatMessage("{a} e {b}", { a: 1 })).toBe("1 e {b}");
  });
});
