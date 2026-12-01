import type { ScheduleMessages } from "../types";
import { enUS } from "./messages/en-US";
import { ptBR } from "./messages/pt-BR";

export { enUS, ptBR };
export * from "./format";
export { getLocaleWeekStart } from "./locale";

const builtin: Record<string, ScheduleMessages> = {
  "pt-BR": ptBR,
  "en-US": enUS,
};

/** Idioma base → locale embutido usado quando não há correspondência exata. */
const byLanguage: Record<string, ScheduleMessages> = {
  pt: ptBR,
  en: enUS,
};

/**
 * Resolve as mensagens da interface:
 * 1. locale exato ("pt-BR");
 * 2. mesmo idioma ("pt-PT" → pt-BR);
 * 3. en-US.
 * As mensagens informadas pela aplicação sempre têm prioridade.
 */
export function resolveMessages(
  locale: string,
  overrides?: Partial<ScheduleMessages>,
): ScheduleMessages {
  const language = locale.split("-")[0]?.toLowerCase() ?? "";
  const base = builtin[locale] ?? byLanguage[language] ?? enUS;
  return overrides ? { ...base, ...overrides } : base;
}

/** Substitui {chave} no texto: formatMessage("+{count} mais", { count: 3 }) → "+3 mais". */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}
