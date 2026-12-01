# oiko-scheduler — Especificação v0.1

Componente de agenda para React, independente de backend. Primeiro consumidor: **Church Services / Oikonomia**. Depois, qualquer projeto React.

Contrato em TypeScript: `src/types/index.ts`. Este documento explica as decisões tomadas.

---

## 1. Decisões fechadas

| #   | Tema             | Decisão                                                                                                                                                                                                                       |
| --- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Nome             | Pacote `oiko-scheduler`, componente `ScheduleCalendar`.                                                                                                                                                                       |
| 2   | Estado           | `view` e `date` funcionam em modo **controlado** (`view` + `onViewChange`, `date` + `onDateChange`) ou **não controlado** (`defaultView`, `defaultDate`). Também há controle imperativo via `ref` (`ScheduleCalendarHandle`). |
| 3   | Categorias       | Prop `categories: { id, label, color }[]`. A cor do evento sobrescreve a da categoria.                                                                                                                                        |
| 4   | IDs              | `onEventCreate` recebe `ScheduleEventInput` (sem `id`). A aplicação gera o id ao salvar e devolve o evento em `events`.                                                                                                       |
| 5   | Evento sem `end` | Com horário: exibido com `defaultEventDuration` (padrão 60 min), sem alterar o dado. Dia inteiro: um único dia.                                                                                                               |
| 6   | Fuso horário     | Todo cálculo (dia do evento, posição na grade, "hoje") acontece no `timeZone` da agenda. Padrão: fuso do dispositivo. Biblioteca: `date-fns` v4 + `@date-fns/tz`.                                                             |
| 7   | Recorrência      | Campo `seriesId` reservado desde já. Sem uso na v0.1.                                                                                                                                                                         |

### Regras do modelo de eventos

- Com horário: `start`/`end` em ISO 8601 **com deslocamento** (`2026-11-27T19:00:00-03:00`).
- Dia inteiro (`allDay: true`): `start`/`end` em `YYYY-MM-DD`, com `end` **exclusivo** (mesmo padrão do iCal).
- Todo intervalo da API é semiaberto: `start` incluído, `end` excluído. Vale para eventos, `ScheduleRange` e `ScheduleSlot`.
- Evento inválido (data malformada, `end` antes de `start`, `allDay` com horário) **não quebra a renderização**: é ignorado e reportado em `onInvalidEvent`.
- `meta` é da aplicação. A biblioteca nunca lê esse campo, apenas o devolve nos callbacks.

---

## 2. Melhorias pensando no Church Services

Todas são genéricas. Nada específico de igreja entra no núcleo, e ainda assim cada uma resolve uma necessidade real do Church Services.

1. **`meta` genérico (`ScheduleEvent<TMeta>`)**: o Church Services pode anexar ministério, responsáveis, escala e o id do culto sem que a biblioteca conheça esses conceitos. Com tipagem: `ScheduleEvent<{ ministryId: string }>`.
2. **`location`**: local do evento (templo, salão, sala 2). É comum em qualquer agenda e essencial para cultos e ensaios.
3. **`eventForm="external"`**: o formulário de um culto ou ensaio no Church Services vai precisar de campos próprios (ministério, escala, músicas). Nesse modo, a agenda não abre o formulário embutido e chama `onEventCreateRequest(draft)` / `onEventEditRequest(event)`, para o sistema abrir o modal dele. O formulário embutido continua sendo o padrão para outros projetos.
4. **`onRangeChange` + `loading`**: a agenda informa o período visível (`{ start, end, timeZone }`, com datas `YYYY-MM-DD`). O sistema busca na API apenas esse período em vez de carregar todos os eventos.
5. **Callbacks que aceitam Promise**: `onEventCreate` pode ser `async`. O formulário mostra o carregamento e só fecha quando a API confirmar. Se a promise for rejeitada, o formulário mostra o erro e mantém o que foi digitado.
6. **`editable` por evento**: um culto fixo ou um evento vindo de outra fonte pode ser somente leitura, mesmo com a agenda editável.
7. **`weekStartsOn` derivado do locale**: em pt-BR a semana começa no **domingo**, que é o dia central da agenda de uma igreja.
8. **`slotMinTime` / `slotMaxTime` / `scrollTime`**: limitar a grade semanal (por exemplo, 06:00–23:00) e abrir já rolada em 08:00.
9. **Responsividade pelo container, não pela janela**: no Church Services, a agenda fica ao lado de um menu lateral, então o que importa é a largura disponível para o componente. Usamos `ResizeObserver` + `compactBreakpoint` (padrão 640px).

---

## 3. Comportamento das visualizações

| View        | Período                                            | Layout regular                                                                             | Layout compact                                                              |
| ----------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `month`     | Semanas completas que contêm o mês (5 ou 6 linhas) | Grade 7 colunas, até `maxEventsPerDay` eventos por célula e "+N mais"                      | Grade com pontos coloridos; painel com os eventos do dia selecionado abaixo |
| `week`      | 7 dias a partir de `weekStartsOn`                  | Grade de horários + faixa "dia inteiro" no topo; eventos simultâneos lado a lado           | Rolagem horizontal, ~3 dias visíveis                                        |
| `fortnight` | 14 dias a partir do início da semana da data       | **2 linhas × 7 dias com lista de eventos por dia** (como no mockup), sem grade de horários | Rolagem horizontal                                                          |
| `list`      | `listRange` (padrão: mês)                          | Agrupado por dia, ordenado por início                                                      | Largura total                                                               |

Observação: mês e quinzena compartilham o mesmo componente de grade de dias (`DayGrid`). Só a semana usa a grade de horários (`TimeGrid`).

**Eventos de vários dias:** são divididos em segmentos por dia/semana (`isStart`/`isEnd` no `EventRenderContext`), aparecem como barra contínua no mês e na quinzena e, na semana, na faixa de dia inteiro. Um evento com horário que atravessa a meia-noite aparece nos dois dias.

**Ordenação no dia:** dia inteiro e vários dias primeiro; depois por início; empate pelo de maior duração; depois por título.

---

## 4. Estrutura de pastas

```
oiko-scheduler/
├── src/
│   ├── core/                     # TypeScript puro, sem React — 100% testável
│   │   ├── dates/
│   │   │   ├── timezone.ts       # conversões para o timeZone da agenda
│   │   │   ├── parse.ts          # DateString / DateTimeString → instantes
│   │   │   ├── ranges.ts         # período de cada view, navegação prev/next
│   │   │   └── grid.ts           # semanas do mês, dias da quinzena
│   │   ├── events/
│   │   │   ├── validate.ts       # regras do modelo + motivo do erro
│   │   │   ├── normalize.ts      # aplica fuso, duração padrão, cor final
│   │   │   ├── segments.ts       # quebra de eventos de vários dias
│   │   │   ├── overlap.ts        # colunas para eventos simultâneos (semana)
│   │   │   └── sort.ts
│   │   └── index.ts
│   ├── i18n/
│   │   ├── messages/
│   │   │   ├── pt-BR.ts
│   │   │   └── en-US.ts
│   │   ├── format.ts             # wrappers de Intl.DateTimeFormat
│   │   └── index.ts              # resolve locale + messages
│   ├── hooks/
│   │   ├── useControllableState.ts
│   │   ├── useContainerLayout.ts # ResizeObserver → "compact" | "regular"
│   │   └── useVisibleEvents.ts
│   ├── context/
│   │   └── ScheduleContext.tsx
│   ├── components/
│   │   ├── ScheduleCalendar/     # componente público, orquestra tudo
│   │   ├── Toolbar/              # título, prev/next/hoje, seletor de view
│   │   ├── views/
│   │   │   ├── MonthView/
│   │   │   ├── WeekView/
│   │   │   ├── FortnightView/
│   │   │   └── ListView/
│   │   ├── grids/
│   │   │   ├── DayGrid/          # usado por mês e quinzena
│   │   │   └── TimeGrid/         # usado pela semana
│   │   ├── event/
│   │   │   ├── EventChip/        # aplica renderEvent quando fornecido
│   │   │   └── MoreEventsPopover/
│   │   ├── DayPanel/             # eventos do dia selecionado (compact)
│   │   └── EventForm/            # formulário embutido + modal/painel inferior
│   ├── styles/
│   │   ├── variables.css         # todas as CSS variables (--oiko-*)
│   │   ├── calendar.css
│   │   ├── responsive.css
│   │   └── index.css             # vira "oiko-scheduler/style.css"
│   ├── types/
│   │   └── index.ts
│   └── index.ts                  # exportações públicas
├── examples/
│   └── demo/                     # app Vite; inclui um cenário "igreja" com dados fictícios
├── e2e/                          # Playwright (desktop, tablet, celular)
├── package.json
├── tsconfig.json
├── tsconfig.build.json           # gera os .d.ts
├── vite.config.ts                # modo biblioteca + config do Vitest
├── playwright.config.ts
├── README.md
├── CHANGELOG.md
└── LICENSE                       # MIT
```

Testes unitários ficam ao lado do arquivo (`ranges.test.ts`). A pasta `e2e/` é só para testes de navegador.

---

## 5. Exemplo de uso no Church Services

```jsx
import { ScheduleCalendar } from "oiko-scheduler";
import "oiko-scheduler/style.css";

const categories = [
  { id: "culto", label: "Culto", color: "#7C3AED" },
  { id: "ensaio", label: "Ensaio", color: "#2196F3" },
  { id: "reuniao", label: "Reunião", color: "#F59E0B" },
];

function Agenda() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(false);

  async function handleRangeChange({ start, end }) {
    setLoading(true);
    setEvents(await api.get("/events", { params: { start, end } }));
    setLoading(false);
  }

  return (
    <ScheduleCalendar
      events={events}
      categories={categories}
      loading={loading}
      locale="pt-BR"
      timeZone="America/Sao_Paulo"
      editable
      eventForm="external"
      onRangeChange={handleRangeChange}
      onEventCreateRequest={(draft) => openCultoModal(draft)}
      onEventEditRequest={(event) => openCultoModal(event)}
      onEventUpdate={async ({ event }) => api.put(`/events/${event.id}`, event)}
    />
  );
}
```

O Church Services é JavaScript: funciona normalmente. Os `.d.ts` publicados dão autocomplete no VS Code mesmo sem TypeScript no projeto.

---

## 6. Distribuição

- Build com Vite em modo biblioteca, saída **ESM + CJS**, `.d.ts` e `style.css`.
- `peerDependencies`: `react` e `react-dom` `>=18`. Não são empacotados.
- `dependencies`: `date-fns`, `@date-fns/tz`.
- Tema via CSS variables `--oiko-*`, sobrescrevíveis por CSS comum ou styled-components (`createGlobalStyle`), sem dependência obrigatória.

---

## 7. Fora da v0.1 (arquitetura já preparada)

Arrastar/redimensionar · recorrência (`seriesId`) · pesquisa/filtros · exportação .ics · impressão · feriados · múltiplas agendas.

## 8. Próximo passo

Etapa 1 do plano: criar o repositório (Vite + React + TS, ESLint, Prettier, Vitest) com esta estrutura e o `types/index.ts` já no lugar. Depois, a Etapa 2: `core/dates` e `core/events` com testes.
