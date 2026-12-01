# oiko-scheduler

Componente de agenda para React: visualizações de mês, semana, quinzena e lista. Responsivo, com internacionalização e independente de backend.

> Em desenvolvimento (v0.x). A API pode mudar até a 1.0. Especificação: [SPEC.md](./SPEC.md).

## Instalação

```bash
npm install oiko-scheduler
```

Requer `react` e `react-dom` 18 ou superior.

## Uso

```jsx
import { ScheduleCalendar } from "oiko-scheduler";
import "oiko-scheduler/style.css";

<ScheduleCalendar
  events={events}
  categories={[{ id: "culto", label: "Culto", color: "#7c3aed" }]}
  locale="pt-BR"
  timeZone="America/Sao_Paulo"
  editable
  onRangeChange={({ start, end }) => carregarEventos(start, end)}
  onEventCreate={async (input) => api.post("/events", input)}
  onEventUpdate={async ({ event }) => api.put(`/events/${event.id}`, event)}
  onEventDelete={async (event) => api.delete(`/events/${event.id}`)}
/>;
```

A biblioteca cuida da interface e das interações. Salvar os eventos é responsabilidade da aplicação: os callbacks entregam os dados e a aplicação atualiza a prop `events`.

## Eventos

```ts
interface ScheduleEvent<TMeta = unknown> {
  id: string;
  title: string;
  description?: string;
  location?: string;
  start: string; // com horário: "2026-12-06T19:00:00-03:00" · dia inteiro: "2026-12-06"
  end?: string; //  fim EXCLUSIVO (dia inteiro: "2026-12-14" termina no dia 13)
  allDay?: boolean;
  color?: string; // sobrescreve a cor da categoria
  categoryId?: string;
  className?: string; // classe CSS extra no elemento do evento
  editable?: boolean; // sobrescreve `editable` da agenda
  meta?: TMeta; // seus dados; a biblioteca só os devolve nos callbacks
}
```

`className` permite marcar estados da aplicação em todas as visualizações:

```css
.minha-agenda .is-cancelled .oiko-event__title {
  text-decoration: line-through;
}
```

- Horários precisam de **deslocamento** (`-03:00` ou `Z`). Tudo é exibido no `timeZone` da agenda.
- Sem `end`: eventos com horário usam `defaultEventDuration` (60 min); dia inteiro ocupa um dia.
- Eventos inválidos não quebram a agenda: são ignorados e reportados em `onInvalidEvent(event, reason)`, com `reason` igual a `invalid-id`, `invalid-title`, `invalid-start`, `invalid-end`, `missing-time`, `all-day-with-time` ou `end-before-start`.

## Props principais

| Prop                                    | Padrão                | Descrição                                                                                            |
| --------------------------------------- | --------------------- | ---------------------------------------------------------------------------------------------------- |
| `events`                                | —                     | Eventos a exibir.                                                                                    |
| `categories`                            | `[]`                  | `{ id, label, color }[]`.                                                                            |
| `loading`                               | `false`               | Mostra a barra de carregamento.                                                                      |
| `locale`                                | `"pt-BR"`             | Textos e formatos (Intl). Mensagens embutidas: pt-BR e en-US.                                        |
| `messages`                              | —                     | Sobrescreve textos da interface.                                                                     |
| `timeZone`                              | fuso do dispositivo   | IANA, ex.: `"America/Sao_Paulo"`.                                                                    |
| `weekStartsOn`                          | pelo locale           | `0` = domingo. pt-BR e en-US começam no domingo.                                                     |
| `hourCycle`                             | `"auto"`              | `"12h"`, `"24h"` ou pelo locale.                                                                     |
| `view` / `defaultView` / `onViewChange` | `"month"`             | `"month"`, `"week"`, `"fortnight"`, `"list"`. Controlado ou não.                                     |
| `views`                                 | todas                 | Opções do seletor.                                                                                   |
| `date` / `defaultDate` / `onDateChange` | hoje                  | Data de referência (`"YYYY-MM-DD"`). Controlada ou não.                                              |
| `onRangeChange`                         | —                     | `{ start, end, timeZone }` do período visível (fim exclusivo). Chamado na montagem e a cada mudança. |
| `slotMinTime` / `slotMaxTime`           | `"00:00"` / `"24:00"` | Faixa da grade semanal.                                                                              |
| `slotDuration`                          | `30`                  | Minutos por linha da semana.                                                                         |
| `scrollTime`                            | `"08:00"`             | Horário inicial da rolagem na semana.                                                                |
| `hiddenDays`                            | `[]`                  | Dias da semana ocultos (`0`–`6`).                                                                    |
| `maxEventsPerDay`                       | `3`                   | Eventos por dia no mês antes do "+N mais".                                                           |
| `listRange`                             | `"month"`             | Período da lista: `"week"`, `"fortnight"` ou `"month"`.                                              |
| `editable`                              | `false`               | Permite criar e editar.                                                                              |
| `eventForm`                             | `"builtin"`           | `"external"`: em vez do formulário embutido, chama `onEventCreateRequest` / `onEventEditRequest`.    |
| `theme`                                 | `"auto"`              | `"light"`, `"dark"` ou segue o sistema.                                                              |
| `compactBreakpoint`                     | `640`                 | Largura do **container** (px) abaixo da qual o layout fica compacto.                                 |
| `renderEvent`                           | —                     | Conteúdo personalizado do evento (`EventRenderContext`).                                             |

### Interações

| Ação                                                  | Callbacks                                   | Com `editable`                                                |
| ----------------------------------------------------- | ------------------------------------------- | ------------------------------------------------------------- |
| Clique em um dia (mês, quinzena, faixa "dia inteiro") | `onDateClick`, `onSlotSelect` (dia inteiro) | Abre a criação de um evento de dia inteiro                    |
| Clique em um horário (semana)                         | `onSlotSelect`                              | Abre a criação com o horário clicado                          |
| Clique em um evento                                   | `onEventClick`                              | Abre a edição (somente leitura se `event.editable === false`) |
| Botão "Adicionar evento"                              | —                                           | Abre a criação no `scrollTime`                                |

No modo `eventForm="external"`, as aberturas viram `onEventCreateRequest(draft)` e `onEventEditRequest(event)`; eventos somente leitura não chamam `onEventEditRequest`.

Os callbacks de escrita (`onEventCreate`, `onEventUpdate`, `onEventDelete`) podem retornar uma Promise: o formulário fica em carregamento, fecha quando ela resolve e, se ela for rejeitada, mostra `error.message` e mantém o que foi digitado. Na edição, o evento devolvido mantém `id`, `meta` e os outros campos que o formulário não conhece.

### Controle por `ref`

```tsx
const ref = useRef<ScheduleCalendarHandle>(null);
<ScheduleCalendar ref={ref} events={events} />;

ref.current?.next();
ref.current?.goToDate("2026-12-25");
ref.current?.changeView("week");
ref.current?.getRange(); // { start, end, timeZone }
ref.current?.openCreateForm({ title: "Culto especial" });
```

## Layout responsivo

O layout segue a largura do **container** em que a agenda está (via `ResizeObserver`), não a da janela: ao lado de um menu lateral, ela se adapta ao espaço que realmente tem.

| View     | Regular                                               | Compacto                                                    |
| -------- | ----------------------------------------------------- | ----------------------------------------------------------- |
| Mês      | Grade com até `maxEventsPerDay` eventos e "+N mais"   | Pontos coloridos + painel com os eventos do dia selecionado |
| Semana   | Grade de horários com eventos simultâneos lado a lado | Cartões de dia com os horários                              |
| Quinzena | 2 × 7 dias com todos os eventos de cada dia           | Cartões de dia (14)                                         |
| Lista    | Agrupada por dia                                      | Largura total                                               |

## Tema

Todas as cores, tamanhos e espaçamentos são CSS variables `--oiko-*` (veja `src/styles/variables.css`). Os valores padrão têm especificidade zero, então basta declará-las no elemento da agenda, via `className`, ou num seletor que chegue até ele (`.wrapper .oiko-scheduler`):

```css
/* <ScheduleCalendar className="minha-agenda" … /> */
.minha-agenda {
  --oiko-color-primary: #7c3aed;
  --oiko-slot-height: 3rem;
  --oiko-time-grid-height: 40rem; /* altura da área rolável da semana */
}
```

## Desenvolvimento

Requer Node 20.19 ou superior.

```bash
npm install
npm run dev          # demo em examples/demo
npm test             # Vitest em modo watch
npm run check        # typecheck + lint + format + testes
npm run build        # gera dist/
npm run pack:check   # confere o que iria para o npm
npm run test:e2e     # Playwright (desktop, tablet, celular)
```

Antes do primeiro `test:e2e`, instale o navegador e as dependências do sistema:

```bash
npx playwright install --with-deps chromium   # usa sudo para instalar libnss3 e afins
```

A demo aceita parâmetros na URL, usados pelos testes e2e: `?view=week&date=2026-12-20&theme=dark&width=40&sidebar=0&form=external&fail=1&open=create`.

### Publicar uma versão

```bash
npm version patch            # ou minor/major: atualiza package.json e cria a tag git
# mova as entradas de "Não publicado" do CHANGELOG para a nova versão
npm publish                  # roda check + build antes (prepublishOnly)
```

## Licença

MIT
