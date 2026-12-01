/**
 * Eventos simultâneos na grade de horários: cada evento recebe uma coluna dentro
 * do seu grupo de sobreposição, para serem exibidos lado a lado.
 */

export interface TimedItem {
  /** Início e fim visuais (em qualquer unidade, ex.: minutos). `end` é exclusivo. */
  start: number;
  end: number;
}

export interface OverlapPlacement {
  /** Coluna do evento, a partir de 0. */
  column: number;
  /** Total de colunas do grupo. */
  columns: number;
}

/**
 * Agrupa eventos que se sobrepõem (direta ou indiretamente) e distribui cada grupo em
 * colunas, reaproveitando a primeira coluna livre. Mantém a ordem recebida no resultado.
 */
export function layoutOverlaps<T extends TimedItem>(items: readonly T[]): (T & OverlapPlacement)[] {
  const order = items
    .map((item, index) => ({ item, index }))
    .sort((a, b) => a.item.start - b.item.start || b.item.end - a.item.end || a.index - b.index);

  const placed: (T & OverlapPlacement)[] = new Array(items.length);
  let group: { index: number; column: number }[] = [];
  let columnEnds: number[] = [];
  let groupEnd = -Infinity;

  const closeGroup = () => {
    for (const { index, column } of group) {
      placed[index] = { ...(items[index] as T), column, columns: columnEnds.length };
    }
    group = [];
    columnEnds = [];
  };

  for (const { item, index } of order) {
    if (item.start >= groupEnd) {
      closeGroup();
      groupEnd = -Infinity;
    }
    let column = columnEnds.findIndex((end) => end <= item.start);
    if (column === -1) column = columnEnds.length;
    columnEnds[column] = item.end;
    group.push({ index, column });
    groupEnd = Math.max(groupEnd, item.end);
  }
  closeGroup();

  return placed;
}
