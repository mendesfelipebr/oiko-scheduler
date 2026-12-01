import { layoutOverlaps } from "./overlap";

describe("layoutOverlaps", () => {
  it("eventos sem conflito ocupam a largura toda", () => {
    const result = layoutOverlaps([
      { id: "a", start: 0, end: 60 },
      { id: "b", start: 60, end: 120 },
    ]);
    expect(result.map((r) => [r.id, r.column, r.columns])).toEqual([
      ["a", 0, 1],
      ["b", 0, 1],
    ]);
  });

  it("eventos simultâneos ficam lado a lado e o grupo compartilha o total de colunas", () => {
    const result = layoutOverlaps([
      { id: "a", start: 0, end: 120 },
      { id: "b", start: 30, end: 60 },
      { id: "c", start: 60, end: 90 }, // reaproveita a coluna de b
      { id: "d", start: 200, end: 230 }, // outro grupo
    ]);
    expect(result.map((r) => [r.id, r.column, r.columns])).toEqual([
      ["a", 0, 2],
      ["b", 1, 2],
      ["c", 1, 2],
      ["d", 0, 1],
    ]);
  });

  it("sobreposição indireta pertence ao mesmo grupo", () => {
    const result = layoutOverlaps([
      { id: "a", start: 0, end: 60 },
      { id: "b", start: 30, end: 90 },
      { id: "c", start: 70, end: 100 },
    ]);
    expect(result.map((r) => [r.id, r.column, r.columns])).toEqual([
      ["a", 0, 2],
      ["b", 1, 2],
      ["c", 0, 2],
    ]);
  });

  it("mantém a ordem recebida", () => {
    const result = layoutOverlaps([
      { id: "tarde", start: 100, end: 120 },
      { id: "manha", start: 0, end: 20 },
    ]);
    expect(result.map((r) => r.id)).toEqual(["tarde", "manha"]);
  });
});
