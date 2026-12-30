/**
 * CSS isolado + markup observável da evolução histórica e listas compactas.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { CLASSE_EVOLUCAO_UX } from "./historico";
import {
  CLASSE_LISTA_COMPACTA_UX,
  htmlEstruturaLista,
  type OpcoesLista,
} from "./lista";
import {
  htmlBadgeCrescimento,
  rotuloSrDirecaoCrescimento,
} from "./mes-crescimento";
import {
  ORDEM_PADRAO_HISTORICO_MUNICIPIO,
  htmlVariacaoMun,
  linhasHistoricoMunicipioCsv,
  secaoEvolucaoPlaceholder,
  tabelaHistoricoMunicipioHtml,
} from "./municipio-historico";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel: string) => readFileSync(join(raiz, rel), "utf8");

const css = ler("src/municipio-evolucao-ux-moderno.css");
const munTs = ler("src/municipio-historico.ts");
const histTs = ler("src/historico.ts");
const mesTs = ler("src/mes-crescimento.ts");
const listaTs = ler("src/lista.ts");
const styleCss = ler("src/style.css");
const mainTs = ler("src/main.ts");

const opcoesLista: OpcoesLista = {
  id: "teste",
  cabecalho: '<tr><th>Nome</th><th class="num">Qtd</th></tr>',
  ordens: [
    { chave: "qtd", rotulo: "Quantidade" },
    { chave: "nome", rotulo: "Nome", crescente: true },
  ],
  rotuloBusca: "Buscar município",
};

describe("municipio-evolucao-ux-moderno.css (isolamento)", () => {
  it("é importado pelos quatro módulos e não toca style.css / main.ts", () => {
    expect(munTs).toContain('import "./municipio-evolucao-ux-moderno.css"');
    expect(histTs).toContain('import "./municipio-evolucao-ux-moderno.css"');
    expect(mesTs).toContain('import "./municipio-evolucao-ux-moderno.css"');
    expect(listaTs).toContain('import "./municipio-evolucao-ux-moderno.css"');
    expect(styleCss).not.toContain("municipio-evolucao-ux-moderno");
    expect(styleCss).not.toContain("--meux-anel");
    expect(mainTs).not.toContain("municipio-evolucao-ux-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
    expect(importsDeValor(mesTs)).toEqual([]);
  });

  it("cobre badges, lista, tabular-nums, escuro, 360px, motion e print", () => {
    expect(css).toContain(".mun-evolucao-ux");
    expect(css).toContain(".lista-compacta-ux");
    expect(css).toContain(".meu-var-badge");
    expect(css).toContain(".meu-var-simbolo");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("var(--cor-positivo)");
    expect(css).toContain("var(--cor-negativo)");
    expect(css).toMatch(
      /@media print[\s\S]*\.lista-compacta-ux\s*>\s*\.lista-controles[\s\S]*display:\s*none\s*!important/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.lista-compacta-ux\s*>\s*\.botao-mais[\s\S]*display:\s*none\s*!important/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.mun-evolucao-ux\s+\.ev-cabecalho-acoes[\s\S]*display:\s*none\s*!important/s,
    );
  });
});

describe("marcadores mun-evolucao-ux / lista-compacta-ux", () => {
  it("constantes e placeholder da evolução usam o marcador", () => {
    expect(CLASSE_EVOLUCAO_UX).toBe("mun-evolucao-ux");
    expect(CLASSE_LISTA_COMPACTA_UX).toBe("lista-compacta-ux");
    expect(secaoEvolucaoPlaceholder("3550308")).toContain("mun-evolucao-ux");
    expect(munTs).toContain(
      'class="secao evolucao mun-hist-moderno ${CLASSE_EVOLUCAO_UX}"',
    );
  });

  it("htmlEstruturaLista envolve controles na lista compacta", () => {
    const html = htmlEstruturaLista(opcoesLista);
    expect(html).toContain('class="lista-compacta-ux"');
    expect(html).toContain("data-lista-ux");
    expect(html).toContain('id="teste-busca"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("lista-controles");
    expect(html).toContain("botao-mais");
    expect(html).toContain("tabela-cartoes");
    expect(html).toContain("Buscar município");
    expect(html).toContain("Quantidade");
    expect(html).not.toContain('id="teste-grupo"');

    const comUf = htmlEstruturaLista(
      {
        ...opcoesLista,
        filtroGrupo: { rotulo: "Estado", todos: "Todos os estados" },
      },
      ["PR", "SP"],
    );
    expect(comUf).toContain('id="teste-grupo"');
    expect(comUf).toContain("Todos os estados");
    expect(comUf).toContain("PR");
    expect(comUf).toContain("SP");
  });
});

describe("htmlBadgeCrescimento / htmlVariacaoMun (a11y)", () => {
  it("badge de crescimento inclui símbolo, data-direcao e sr-only", () => {
    const sobe = htmlBadgeCrescimento(12.34);
    expect(sobe).toContain('class="meu-var-badge sobe"');
    expect(sobe).toContain('data-direcao="sobe"');
    expect(sobe).toContain('aria-hidden="true">▲</span>');
    expect(sobe).toContain("+12,3%");
    expect(sobe).toContain('<span class="sr-only"> (alta)</span>');

    const desce = htmlBadgeCrescimento(-4);
    expect(desce).toContain("desce");
    expect(desce).toContain('data-direcao="desce"');
    expect(desce).toContain("▼");
    expect(desce).toContain('<span class="sr-only"> (baixa)</span>');

    const estavel = htmlBadgeCrescimento(0);
    expect(estavel).toContain('data-direcao="estavel"');
    expect(estavel).toContain("=");
    expect(estavel).toContain('<span class="sr-only"> (estável)</span>');

    const vazio = htmlBadgeCrescimento(null);
    expect(vazio).toContain('data-direcao="indefinido"');
    expect(vazio).not.toContain("sr-only");
    expect(vazio).not.toContain("meu-var-simbolo");
  });

  it("rotuloSrDirecaoCrescimento cobre os casos", () => {
    expect(rotuloSrDirecaoCrescimento("sobe")).toBe(" (alta)");
    expect(rotuloSrDirecaoCrescimento("desce")).toBe(" (baixa)");
    expect(rotuloSrDirecaoCrescimento("estavel")).toBe(" (estável)");
    expect(rotuloSrDirecaoCrescimento("indefinido")).toBe("");
  });

  it("htmlVariacaoMun usa badge com símbolo e texto escapado", () => {
    const sobe = htmlVariacaoMun(12, "+1,20%");
    expect(sobe).toContain('class="ev-var mun-hist-var meu-var-badge sobe"');
    expect(sobe).toContain('data-direcao="sobe"');
    expect(sobe).toContain("meu-var-simbolo");
    expect(sobe).toContain("meu-var-texto");
    expect(sobe).toContain("+1,20%");
    expect(sobe).toContain('<span class="sr-only"> (alta)</span>');

    expect(htmlVariacaoMun(1, "<img src=x>")).toContain("&lt;img");
    expect(htmlVariacaoMun(1, "<img src=x>")).not.toContain("<img");
  });

  it("tabela histórica marca variações mensais com badge", () => {
    const linhas = linhasHistoricoMunicipioCsv(
      [
        { mes: "2013-12", valor: 100 },
        { mes: "2014-12", valor: 120 },
        { mes: "2015-12", valor: 90 },
      ],
      (mes) => mes,
    );
    const html = tabelaHistoricoMunicipioHtml(
      linhas,
      ORDEM_PADRAO_HISTORICO_MUNICIPIO,
    );
    expect(html).toContain("meu-var-badge");
    expect(html).toContain('data-direcao="sobe"');
    expect(html).toContain('data-direcao="desce"');
    expect(html).toContain('<span class="sr-only"> (alta)</span>');
    expect(html).toContain('<span class="sr-only"> (baixa)</span>');
  });
});

/** Imports estáticos de valor (ignora `import type` e side-effect CSS). */
function importsDeValor(fonte: string): string[] {
  const re = /^import\s+(type\s+)?[\s\S]*?from\s+"(\.[^"]+)";/gm;
  return [...fonte.matchAll(re)].filter((m) => !m[1]).map((m) => m[2]!);
}
