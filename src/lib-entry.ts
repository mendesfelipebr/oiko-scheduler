// Entrada usada apenas pelo build do Vite.
// O CSS é importado aqui (e não em index.ts) para que as declarações .d.ts
// publicadas não contenham um import de CSS que o TypeScript do consumidor
// não conseguiria resolver. Quem usa a biblioteca importa "oiko-scheduler/style.css".
import "./styles/index.css";

export * from "./index";
