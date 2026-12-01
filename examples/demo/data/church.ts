// Dados fictícios para testar o calendário no cenário do Church Services.
// Ficam na demo, não na biblioteca: o núcleo não conhece conceitos de igreja.
import type { ScheduleCategory, ScheduleEvent } from "oiko-scheduler";

export interface ChurchEventMeta {
  ministry?: string;
}

export const churchCategories: ScheduleCategory[] = [
  { id: "culto", label: "Culto", color: "#7c3aed" },
  { id: "ensaio", label: "Ensaio", color: "#2563eb" },
  { id: "reuniao", label: "Reunião", color: "#d97706" },
  { id: "evento", label: "Evento", color: "#059669" },
];

export const churchEvents: ScheduleEvent<ChurchEventMeta>[] = [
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
    description: "Repertório do culto de domingo",
    location: "Salão",
    start: "2026-12-03T19:30:00-03:00",
    end: "2026-12-03T21:30:00-03:00",
    categoryId: "ensaio",
    meta: { ministry: "Louvor" },
  },
  {
    id: "3",
    title: "Reunião de liderança",
    start: "2026-12-05T09:00:00-03:00",
    categoryId: "reuniao",
  },
  {
    id: "4",
    title: "Retiro de jovens",
    start: "2026-12-11",
    end: "2026-12-14",
    allDay: true,
    categoryId: "evento",
    meta: { ministry: "Jovens" },
  },
  {
    id: "5",
    title: "Vigília",
    description: "Atravessa a meia-noite",
    start: "2026-12-18T22:00:00-03:00",
    end: "2026-12-19T02:00:00-03:00",
    categoryId: "culto",
    color: "#be185d",
  },
  {
    id: "6",
    title: "Cantata de Natal",
    location: "Templo",
    start: "2026-12-24T20:00:00-03:00",
    end: "2026-12-24T22:00:00-03:00",
    categoryId: "evento",
  },
];
