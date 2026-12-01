// Pós-build: adiciona extensões aos imports relativos dos .d.ts em dist/.
//
// O tsc mantém os caminhos como estão no código ("./components/ScheduleCalendar").
// Bundlers resolvem isso, mas projetos TypeScript com moduleResolution "node16" ou
// "nodenext" exigem o caminho completo ("./components/ScheduleCalendar/index.js").
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const dist = resolve(dirname(fileURLToPath(import.meta.url)), "../dist");
const SPECIFIER = /(\bfrom\s+|\bimport\s*\(\s*|\bimport\s+)(["'])(\.{1,2}\/[^"']+)\2/g;

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* walk(path);
    else if (name.endsWith(".d.ts")) yield path;
  }
}

function withExtension(file, specifier) {
  if (/\.(js|mjs|cjs|json|css)$/.test(specifier)) return specifier;
  const base = resolve(dirname(file), specifier);
  if (existsSync(`${base}.d.ts`)) return `${specifier}.js`;
  if (existsSync(join(base, "index.d.ts"))) return `${specifier}/index.js`;
  throw new Error(`fix-dts-imports: não encontrei "${specifier}" a partir de ${file}`);
}

let changed = 0;
for (const file of walk(dist)) {
  const source = readFileSync(file, "utf8");
  const output = source.replace(
    SPECIFIER,
    (_, prefix, quote, specifier) => `${prefix}${quote}${withExtension(file, specifier)}${quote}`,
  );
  if (output !== source) {
    writeFileSync(file, output);
    changed++;
  }
}
console.log(`fix-dts-imports: ${changed} arquivo(s) ajustado(s).`);
