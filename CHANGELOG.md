# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/). Versionamento [SemVer](https://semver.org/lang/pt-BR/).

## [Não publicado]

## [0.2.0] - 2026-12-01

### Adicionado

- `ScheduleEvent.className`: classe CSS extra no elemento do evento, em todas as visualizações (ex.: marcar eventos cancelados).

### Corrigido

- Tema: os valores padrão das variáveis `--oiko-*` agora usam `:where()` (especificidade zero). Uma `className` da aplicação com as variáveis sempre vence, independentemente da ordem de importação do CSS.

## [0.1.0] - 2026-12-01

Primeira versão.

### Adicionado

- Estrutura inicial do projeto (Vite em modo biblioteca, TypeScript, ESLint, Prettier, Vitest).
- Contratos públicos em `src/types`.
- Mensagens pt-BR e en-US.
- Núcleo `core/` sem React: datas de calendário, fusos (`@date-fns/tz`), períodos e navegação por visualização, validação e normalização de eventos, segmentos de eventos de vários dias, sobreposição na grade de horários e ordenação.
- `ScheduleCalendar` com as visualizações mês, semana, quinzena e lista; `view` e `date` controlados ou não; controle por `ref`.
- "+N mais" no mês com popover dos eventos do dia.
- Layout compacto pela largura do container: mês com pontos e painel do dia, semana e quinzena em cartões de dia (sem rolagem horizontal), formulário como painel inferior.
- Formulário embutido (criar, editar, excluir, somente leitura) com suporte a callbacks `async` e exibição de erro; modo `eventForm="external"`.
- `onRangeChange`, `loading`, `onInvalidEvent`, `renderEvent`, `hiddenDays`, `slotMinTime`/`slotMaxTime`/`slotDuration`/`scrollTime`, temas claro/escuro/automático.
- Aplicação de demonstração com cenário "igreja", API simulada (atraso e falha), modo externo e largura ajustável.
- Testes e2e com Playwright (desktop, tablet, celular).
