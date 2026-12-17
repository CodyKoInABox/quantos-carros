// Confere os orçamentos de tamanho (gzip) dos arquivos de dados do site.
// Uso: node scripts/verificar-dados.mjs
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { gzipSync } from "node:zlib";

const DADOS = "public/data";
const KB = 1000;

/** [padrão, limite por arquivo em bytes gzip] — o primeiro que casar vale. */
const ORCAMENTOS = [
  [/^municipios\.topo\.json$/, 1200 * KB],
  [/^mm\/indice\.json$/, 250 * KB],
  [/^mm\/uf\//, 50 * KB],
  [/^mm\/cidades\//, 150 * KB],
  [/^mm\/marcas\//, 400 * KB],
  [/^mm\/fotos\.json$/, 30 * KB],
  [/^dim\/(meta|nacional)\.json$/, 50 * KB],
  [/^dim\/uf\//, 300 * KB],
  [/^dim\/mapa\//, 200 * KB],
  [/^historico\/(meta|nacional)\.json$/, 60 * KB],
  [/^historico\/tipo\//, 250 * KB],
  [/^historico\/uf\//, 150 * KB],
  [/./, 300 * KB],
];
/** Soma por diretório (gzip). */
const ORCAMENTOS_GRUPO = [
  ["dim/", 2500 * KB],
  ["historico/", 1800 * KB],
];
/** Soma de todos os arquivos (gzip). */
const ORCAMENTO_TOTAL = 15_000 * KB;

function arquivos(dir) {
  return readdirSync(dir).flatMap((nome) => {
    const p = join(dir, nome);
    return statSync(p).isDirectory() ? arquivos(p) : [p];
  });
}

let total = 0;
const estouros = [];
const porGrupo = new Map();
for (const p of arquivos(DADOS)) {
  const rel = relative(DADOS, p).replaceAll("\\", "/");
  const gz = gzipSync(readFileSync(p), { level: 9 }).length;
  total += gz;
  const limite = ORCAMENTOS.find(([re]) => re.test(rel))[1];
  if (gz > limite) estouros.push(`${rel}: ${gz} B > ${limite} B`);
  const grupo = rel
    .split("/")
    .slice(0, 2)
    .join("/")
    .replace(/\.json$/, "");
  const g = porGrupo.get(grupo) ?? { n: 0, gz: 0, maior: 0 };
  g.n += 1;
  g.gz += gz;
  g.maior = Math.max(g.maior, gz);
  porGrupo.set(grupo, g);
}

for (const [grupo, g] of [...porGrupo].sort()) {
  console.log(
    `${grupo}: ${g.n} arquivo(s), ${(g.gz / KB).toFixed(0)} KB gzip, maior ${(g.maior / KB).toFixed(0)} KB`,
  );
}
console.log(
  `Total: ${(total / KB).toFixed(0)} KB gzip (limite ${ORCAMENTO_TOTAL / KB} KB)`,
);
for (const [prefixo, limite] of ORCAMENTOS_GRUPO) {
  let soma = 0;
  for (const p of arquivos(DADOS)) {
    const rel = relative(DADOS, p).replaceAll("\\", "/");
    if (rel.startsWith(prefixo))
      soma += gzipSync(readFileSync(p), { level: 9 }).length;
  }
  console.log(
    `Grupo ${prefixo}: ${(soma / KB).toFixed(0)} KB gzip (limite ${limite / KB} KB)`,
  );
  if (soma > limite) estouros.push(`${prefixo}: ${soma} B > ${limite} B`);
}
if (total > ORCAMENTO_TOTAL)
  estouros.push(`total: ${total} B > ${ORCAMENTO_TOTAL} B`);
if (estouros.length) {
  console.error("Arquivos acima do orçamento:\n" + estouros.join("\n"));
  process.exit(1);
}
