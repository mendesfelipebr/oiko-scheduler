import { useEffect, useState } from "react";

/** Horário atual, atualizado a cada virada de minuto (para "hoje" e a linha de agora). */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const schedule = () => {
      const delay = 60_000 - (Date.now() % 60_000) + 50;
      timer = setTimeout(() => {
        setNow(Date.now());
        schedule();
      }, delay);
    };
    schedule();
    return () => clearTimeout(timer);
  }, []);

  return now;
}
