import { useState, type RefObject } from "react";
import type { ScheduleLayout } from "../types";
import { useIsomorphicLayoutEffect } from "./useLatest";

/**
 * Layout pela largura do CONTAINER (não da janela): o calendário pode estar ao lado
 * de um menu lateral. Sem ResizeObserver (ex.: SSR), o layout é "regular".
 */
export function useContainerLayout(
  ref: RefObject<HTMLElement | null>,
  breakpoint: number,
): ScheduleLayout {
  const [width, setWidth] = useState<number | null>(null);

  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;

    setWidth(element.getBoundingClientRect().width || null);
    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setWidth(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return width !== null && width > 0 && width < breakpoint ? "compact" : "regular";
}
