# oiko-scheduler

Componente de agenda para React: visualizações de mês, semana, quinzena e lista. Responsivo, com internacionalização e independente de backend.

> Em desenvolvimento (v0.x). A API pode mudar até a 1.0. Especificação: [SPEC.md](./SPEC.md).

## Instalação

```bash
npm install oiko-scheduler
```

## Uso

```jsx
import { ScheduleCalendar } from "oiko-scheduler";
import "oiko-scheduler/style.css";

<ScheduleCalendar
  events={events}
  locale="pt-BR"
  timeZone="America/Sao_Paulo"
  onEventCreate={async (input) => api.post("/events", input)}
/>;
```

A biblioteca cuida da interface e das interações. Salvar os eventos é responsabilidade da aplicação: os callbacks entregam os dados e a aplicação atualiza a prop `events`.

## Desenvolvimento

Requer Node 20.19 ou superior.

```bash
npm install
npm run dev          # demo em examples/demo
npm test             # Vitest em modo watch
npm run check        # typecheck + lint + format + testes
npm run build        # gera dist/
npm run pack:check   # confere o que iria para o npm
```

## Licença

MIT
