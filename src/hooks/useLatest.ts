import { useEffect, useLayoutEffect, useRef } from "react";

/** useLayoutEffect no navegador, useEffect no servidor (evita o aviso de SSR). */
export const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

/** Ref sempre com o valor mais recente, para callbacks usados dentro de efeitos. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useIsomorphicLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}
