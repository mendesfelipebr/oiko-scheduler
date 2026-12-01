import { useCallback, useState } from "react";
import { useLatest } from "./useLatest";

/**
 * Estado que funciona em modo controlado (`value` + `onChange`) ou não controlado
 * (`defaultValue`). No modo controlado, o valor só muda quando a aplicação atualiza `value`.
 */
export function useControllableState<T>(
  value: T | undefined,
  defaultValue: T | (() => T),
  onChange?: (value: T) => void,
): [T, (next: T) => void] {
  const [internal, setInternal] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : internal;

  const latest = useLatest({ current, controlled, onChange });

  const setValue = useCallback(
    (next: T) => {
      const { current, controlled, onChange } = latest.current;
      if (Object.is(next, current)) return;
      if (!controlled) setInternal(() => next);
      onChange?.(next);
    },
    [latest],
  );

  return [current, setValue];
}
