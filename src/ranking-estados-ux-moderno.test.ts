/**
 * Polimento visual/a11y dos rankings de estados: CSS dedicado, porte e
 * região recolhíveis, busca/contagem, destaque e isolamento de style.css.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CLASSE_ESTRELA_FAVORITA,
  CLASSE_FAIXA_DESTAQUE_UX,
  CLASSE_FAIXA_MINHA_CIDADE,
  CLASSE_LINHA_FAVORITA,
  CLASSE_LINHA_MINHA_CIDADE,
  classesLinhaDestaqueRanking,
  htmlBadgeDestaqueRanking,
  htmlFaixaMinhaCidadeRanking,
} from "./ranking-destaque";
import {
  ESTADO_PADRAO,
  botaoSortearDueloEstados,
  filtrarLinhasRankingEstados,
  montarRankingEstados,
  textoContagemRankingEstados,
  type LinhaRankingEstado,
} from "./ranking-estados";
import {
  CLASSE_BUSCA_RANKING_UX,
  CLASSE_CONTAGEM_FILTRO_UX,
  CLASSE_FILTRO_REGIAO_RECOLHIVEL,
  filtrarLinhasRankingRapido,
  htmlCampoBuscaRanking,
  htmlChipsGrandeRegiao,
  htmlContagemFiltroRanking,
  textoMostrandoFiltroRanking,
} from "./ranking-filtro";
import {
  CLASSE_PORTE_RECOLHIVEL,
  FAIXAS_PORTE,
  htmlSelectPorteRanking,
  municipioNoPorte,
  rotuloPorte,
} from "./ranking-porte";
import type { Dados, Frota, Meta, Municipios } from "./dados";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("ranking-estados-ux-moderno.css");
const estados = ler("ranking-estados.ts");
const porte = ler("ranking-porte.ts");
const filtro = ler("ranking-filtro.ts");
const destaque = ler("ranking-destaque.ts");
const main = ler("main.ts");
const style = ler("style.css");

const meta = {
  geradoEm: "2026-10-01",
  mes: "2026-10",
  ufs: { AC: "Acre", SP: "São Paulo", RJ: "Rio de Janeiro" },
  tipos: [{ coluna: "TOTAL", rotulo: "Total" }],
} as unknown as Meta;

function miniDados(muns: Municipios): Dados {
  const f: Frota = {
    mes: "2026-10",
    colunas: ["TOTAL"],
    municipios: Object.fromEntries(Object.keys(muns).map((c) => [c, [1000]])),
  };
  return { meta, municipios: muns, frota: f } as unknown as Dados;
}

const CAMPINAS = {
  codigo: "3509502",
  nome: "Campinas",
  uf: "SP",
  posicao: 14,
};

describe("CSS dedicado ranking-estados-ux-moderno (isolamento)", () => {
  it("é importado pelos quatro módulos e não toca style.css / main.ts", () => {
    expect(estados).toContain('import "./ranking-estados-ux-moderno.css"');
    expect(porte).toContain('import "./ranking-estados-ux-moderno.css"');
    expect(filtro).toContain('import "./ranking-estados-ux-moderno.css"');
    expect(destaque).toContain('import "./ranking-estados-ux-moderno.css"');
    expect(estados).not.toContain('import "./style.css"');
    expect(porte).not.toContain('import "./style.css"');
    expect(filtro).not.toContain('import "./style.css"');
    expect(destaque).not.toContain('import "./style.css"');
    expect(main).not.toContain("ranking-estados-ux-moderno");
    expect(style).not.toContain("ranking-estados-ux-moderno");
    expect(style).not.toContain("--reux-anel");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre tabular-nums, porte/região recolhíveis, foco, escuro, 360px, motion e print", () => {
    expect(css).toContain(".re-tabela");
    expect(css).toContain(".reux-porte");
    expect(css).toContain(".reux-filtro-regiao");
    expect(css).toContain(".reux-busca");
    expect(css).toContain(".reux-destaque");
    expect(css).toContain(".reux-mostrando");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain("border-radius: 999px");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 640px)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("min-height: 40px");
    expect(css).toContain("min-width: 44px");
    expect(css).toContain(".rm-filtros-grade > .reux-porte[open]");
    expect(css).toContain("grid-column: 1 / -1");
    expect(css).toMatch(
      /\.reux-porte\[open\][\s\S]*\.reux-porte-resumo[\s\S]*display:\s*none/s,
    );
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("reux-destaque-entrada");
    expect(css).toMatch(
      /@media print[\s\S]*\.reux-porte[\s\S]*display:\s*none/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.reux-filtro-regiao[\s\S]*display:\s*none/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.reux-busca[\s\S]*display:\s*none/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\[data-re-sortear-duelo\][\s\S]*display:\s*none/s,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation:\s*none/s,
    );
  });

  it("compacta contagem/destaque no mobile ≤640px com toque ≥40px na busca", () => {
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rf-mostrando\.reux-mostrando[\s\S]*?margin-top:\s*0\.22rem/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rm-destaque-faixa\.reux-destaque[\s\S]*?margin-bottom:\s*0\.4rem/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.reux-busca \.rf-busca[\s\S]*?min-height:\s*40px/,
    );
  });

  it("cartão mobile ≤640px: detalhes sem corte e sem rótulo duplicado Mapa", () => {
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.re-tabela\.tabela-cartoes td\.num\[data-rotulo\][\s\S]*?white-space:\s*normal/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.re-tabela\.tabela-cartoes td\.mapa-celula[\s\S]*?overflow-wrap:\s*anywhere/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.re-tabela\.tabela-cartoes td\.mapa-celula::before[\s\S]*?content:\s*none/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.re-tabela\.tabela-cartoes td\.num\[data-rotulo\][\s\S]*?margin-left:\s*0/,
    );
    // Print real (`@media print {`) não redefine o cartão mobile.
    const print = css.slice(css.indexOf("@media print {"));
    expect(print).toContain("@media print {");
    expect(print).not.toMatch(
      /\.re-tabela\.tabela-cartoes td\.mapa-celula::before/,
    );
  });
});

describe("style.css — cartão mobile do ranking de estados", () => {
  it("não usa nth-of-type(2) como valor em .rm-tabela (evita cortar % do Brasil)", () => {
    const inicio = style.indexOf(
      "Celular: cada município do ranking vira um cartão",
    );
    expect(inicio).toBeGreaterThan(-1);
    const bloco = style.slice(inicio, inicio + 2200);
    expect(bloco).toContain(".rm-tabela td.rm-valor-celula");
    expect(bloco).toContain(".rm-tabela td.rm-valor-celula::before");
    expect(bloco).not.toMatch(/\.rm-tabela td\.num:nth-of-type\(2\)\s*\{/);
    expect(bloco).not.toMatch(/\.rm-tabela td\.num:nth-of-type\(2\)::before/);
    expect(bloco).toContain(
      ".rm-tabela:not(.re-tabela) td.rm-valor-celula + td.num[data-rotulo]",
    );
    expect(bloco).toContain(".re-tabela.tabela-cartoes td.num[data-rotulo]");
    expect(bloco).toMatch(
      /\.re-tabela\.tabela-cartoes td\.mapa-celula::before[\s\S]*?content:\s*none/,
    );
  });

  it("oculta ::before de mapa-celula nos cartões (600px e 768px)", () => {
    expect(style).toMatch(
      /\.tabela-cartoes td\.mapa-celula::before\s*\{\s*content:\s*none/,
    );
    const ocorrencias = style.match(
      /\.tabela-cartoes td\.mapa-celula::before/g,
    );
    expect(ocorrencias?.length).toBeGreaterThanOrEqual(2);
  });
});

describe("renderização — porte populacional recolhível", () => {
  it("details fechado no padrão e aberto com faixa ativa", () => {
    const padrao = htmlSelectPorteRanking({ valor: "", id: "rm-porte" });
    expect(padrao).toContain(`class="${CLASSE_PORTE_RECOLHIVEL}"`);
    expect(padrao).toContain("data-reux-porte");
    expect(padrao).toContain("reux-porte-sumario");
    expect(padrao).toContain("Todos os portes");
    expect(padrao).not.toMatch(/<details[^>]*\sopen/);
    expect(padrao).toContain('id="rm-porte"');
    expect(padrao).toContain('aria-label="Filtrar por porte populacional"');

    const ativo = htmlSelectPorteRanking({
      valor: "acima-500k",
      id: "rm-porte",
    });
    expect(ativo).toMatch(/<details class="reux-porte" open/);
    expect(ativo).toContain("Acima de 500 mil hab.");
    expect(ativo).toContain('value="acima-500k" selected');
    expect(FAIXAS_PORTE).toHaveLength(5);
    expect(rotuloPorte("acima-500k")).toBe("Acima de 500 mil hab.");
  });

  it("filtra faixas sem sobreposição", () => {
    expect(municipioNoPorte(15_000, "ate-20k")).toBe(true);
    expect(municipioNoPorte(20_000, "ate-20k")).toBe(false);
    expect(municipioNoPorte(500_000, "acima-500k")).toBe(true);
    expect(municipioNoPorte(0, "ate-20k")).toBe(false);
  });
});

describe("renderização — filtro rápido (região / busca / contagem)", () => {
  it("chips em details com aria-pressed e open só com região ativa", () => {
    const fechado = htmlChipsGrandeRegiao({
      dataPrefixo: "re",
      ariaLabel: "Filtrar por Grande Região",
    });
    expect(fechado).toContain(`class="${CLASSE_FILTRO_REGIAO_RECOLHIVEL}"`);
    expect(fechado).toContain("data-reux-filtro-regiao");
    expect(fechado).not.toMatch(/<details[^>]*\sopen/);
    expect(fechado).toContain("reux-filtro-resumo");
    expect(fechado).toContain(">Todas</span>");
    expect(fechado).toContain('aria-label="Filtrar por Grande Região"');
    expect(fechado).toContain('data-re-regiao-chip=""');

    const aberto = htmlChipsGrandeRegiao({
      ativo: "sudeste",
      dataPrefixo: "re",
    });
    expect(aberto).toMatch(/<details class="reux-filtro-regiao" open/);
    expect(aberto).toContain(">Sudeste</span>");
    expect(aberto).toMatch(
      /data-re-regiao-chip="sudeste"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-re-regiao-chip="sudeste"/,
    );
  });

  it("busca leve com label e limpar; contagem com aria-live", () => {
    const busca = htmlCampoBuscaRanking({
      id: "re-busca",
      dataPrefixo: "re",
      ariaLabel: "Filtrar estado ou UF",
      placeholder: "Filtrar estado ou UF...",
    });
    expect(busca).toContain(`class="rf-busca-wrap ${CLASSE_BUSCA_RANKING_UX}"`);
    expect(busca).toContain("data-reux-busca");
    expect(busca).toContain('for="re-busca"');
    expect(busca).toContain("sr-only");
    expect(busca).toContain(" hidden");

    const contagem = htmlContagemFiltroRanking({
      texto: textoMostrandoFiltroRanking(2, 27, true, "estado", "estados"),
      mostrarLimpar: true,
      dataAttrLimpar: "data-re-limpar",
      notaPosicao: true,
    });
    expect(contagem).toContain(CLASSE_CONTAGEM_FILTRO_UX);
    expect(contagem).toContain('aria-live="polite"');
    expect(contagem).toContain("Mostrando 2 de 27 estados");
    expect(contagem).toContain("posição mantida no ranking completo");
  });

  it("filtra região + busca sem renumerar #N", () => {
    const linhas = [
      { uf: "SP", nome: "São Paulo", posicao: 1 },
      { uf: "PR", nome: "Curitiba", posicao: 5 },
      { uf: "RS", nome: "Porto Alegre", posicao: 6 },
    ];
    const sul = filtrarLinhasRankingRapido(linhas, { regiao: "sul" });
    expect(sul.map((l) => l.uf)).toEqual(["PR", "RS"]);
    expect(sul.map((l) => l.posicao)).toEqual([5, 6]);
  });
});

describe("renderização — destaque de ranking", () => {
  it("faixa com status, live region, classe UX e posição tabular", () => {
    expect(htmlFaixaMinhaCidadeRanking(null)).toBe("");
    const html = htmlFaixaMinhaCidadeRanking(CAMPINAS);
    expect(html).toContain(CLASSE_FAIXA_MINHA_CIDADE);
    expect(html).toContain(CLASSE_FAIXA_DESTAQUE_UX);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Campinas (SP)");
    expect(html).toContain("#14");
    expect(html).toContain("rm-destaque-faixa-pos");
  });

  it("classes e badges priorizam Minha cidade sobre favorita", () => {
    const ctx = {
      minhaCidade: CAMPINAS.codigo,
      favoritas: new Set([CAMPINAS.codigo, "4106902"]),
    };
    expect(classesLinhaDestaqueRanking(CAMPINAS.codigo, ctx)).toBe(
      CLASSE_LINHA_MINHA_CIDADE,
    );
    expect(classesLinhaDestaqueRanking("4106902", ctx)).toBe(
      CLASSE_LINHA_FAVORITA,
    );
    expect(htmlBadgeDestaqueRanking(CAMPINAS.codigo, ctx)).toContain(
      "Sua cidade",
    );
    expect(htmlBadgeDestaqueRanking("4106902", ctx)).toContain(
      CLASSE_ESTRELA_FAVORITA,
    );
    expect(htmlBadgeDestaqueRanking("3550308", ctx)).toBe("");
  });
});

describe("renderização — ranking de estados", () => {
  it("monta linhas com posição e filtra por busca mantendo # oficial", () => {
    const muns: Municipios = {
      "1200013": { nome: "Acrelândia", uf: "AC", populacao: 15_000 },
      "1200401": { nome: "Rio Branco", uf: "AC", populacao: 400_000 },
      "3550308": { nome: "São Paulo", uf: "SP", populacao: 11_000_000 },
      "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 6_000_000 },
    };
    const dados = miniDados(muns);
    const { linhas } = montarRankingEstados(dados, { ...ESTADO_PADRAO });
    expect(linhas.length).toBeGreaterThanOrEqual(3);
    expect(linhas.every((l) => l.posicao >= 1)).toBe(true);

    const filtradas = filtrarLinhasRankingEstados(linhas, "são paulo");
    expect(filtradas.map((l) => l.uf)).toEqual(["SP"]);
    expect(filtradas[0]!.posicao).toBe(
      linhas.find((l) => l.uf === "SP")!.posicao,
    );
  });

  it("contagem e duelo expõem texto acessível", () => {
    expect(textoContagemRankingEstados(2, 27, true)).toBe(
      "Mostrando 2 de 27 estados",
    );
    expect(textoContagemRankingEstados(0, 27, true)).toBe(
      "Nenhum estado corresponde a este filtro",
    );
    const linhas: Pick<LinhaRankingEstado, "uf">[] = [
      { uf: "SP" },
      { uf: "RJ" },
      { uf: "AC" },
    ];
    const btn = botaoSortearDueloEstados(linhas);
    expect(btn).toContain("data-re-sortear-duelo");
    expect(btn).toContain('aria-label="Sortear duelo entre dois estados"');
  });
});

describe("acessibilidade no CSS de estados UX", () => {
  it("define anel de foco e tokens de contraste para claro/escuro", () => {
    expect(css).toContain("--reux-anel");
    expect(css).toContain("--reux-destaque-bg");
    expect(css).toContain("--reux-favorita-bg");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain("prefers-reduced-motion: no-preference");
    expect(css).toContain("prefers-reduced-motion: reduce");
  });
});
