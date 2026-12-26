/**
 * Polimento visual/a11y dos rankings territoriais: CSS dedicado,
 * tabela de estados, porte populacional, destaque e isolamento.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CLASSE_ESTRELA_FAVORITA,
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
  FAIXAS_PORTE,
  htmlSelectPorteRanking,
  municipioNoPorte,
  rotuloPorte,
} from "./ranking-porte";
import type { Dados, Frota, Meta, Municipios } from "./dados";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("ranking-territorio-moderno.css");
const estados = ler("ranking-estados.ts");
const porte = ler("ranking-porte.ts");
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

describe("CSS dedicado ranking-territorio-moderno (isolamento)", () => {
  it("é importado pelos módulos de estados/porte/destaque e não toca style.css / main.ts", () => {
    expect(estados).toContain('import "./ranking-territorio-moderno.css"');
    expect(porte).toContain('import "./ranking-territorio-moderno.css"');
    expect(destaque).toContain('import "./ranking-territorio-moderno.css"');
    expect(estados).not.toContain('import "./style.css"');
    expect(porte).not.toContain('import "./style.css"');
    expect(destaque).not.toContain('import "./style.css"');
    expect(main).not.toContain("ranking-territorio-moderno");
    expect(style).not.toContain("ranking-territorio-moderno");
    expect(style).not.toContain("--rtm-anel");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre tabular-nums, porte, destaque, focus, escuro, 360px, motion e print", () => {
    expect(css).toContain(".re-tabela");
    expect(css).toContain(".rm-porte-filtro");
    expect(css).toContain(".rm-destaque-faixa");
    expect(css).toContain(".rm-linha-minha-cidade");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain("border-radius: 999px");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 640px)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("rtm-destaque-entrada");
    expect(css).toMatch(
      /@media print[\s\S]*\.rm-porte-filtro[\s\S]*display:\s*none/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\[data-re-sortear-duelo\][\s\S]*display:\s*none/s,
    );
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*animation:\s*none/s,
    );
  });

  it("compacta destaque/contagem no mobile ≤640px com toque ≥40px no porte", () => {
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rm-destaque-faixa[\s\S]*?margin-bottom:\s*0\.4rem/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rm-porte-filtro select[\s\S]*?min-height:\s*40px/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.rm-mostrando\.rf-mostrando[\s\S]*?margin-top:\s*0\.22rem/,
    );
  });

  it("cartão mobile ≤640px: % do Brasil íntegro e sem Mapa: Mapa", () => {
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.re-tabela\.tabela-cartoes td\.num\[data-rotulo\][\s\S]*?white-space:\s*normal/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?\.re-tabela\.tabela-cartoes td\.mapa-celula::before[\s\S]*?content:\s*none/,
    );
    expect(css).toMatch(
      /@media \(max-width: 640px\)[\s\S]*?overflow-wrap:\s*anywhere/,
    );
  });
});

describe("renderização — porte populacional", () => {
  it("select pílula com for/id, rótulo e aria-label", () => {
    const html = htmlSelectPorteRanking({
      valor: "acima-500k",
      id: "rm-porte",
    });
    expect(html).toContain('class="rm-porte-filtro"');
    expect(html).toContain('class="rm-porte-filtro-rotulo"');
    expect(html).toContain('class="reux-porte"');
    expect(html).toContain('for="rm-porte"');
    expect(html).toContain('id="rm-porte"');
    expect(html).toContain('aria-label="Filtrar por porte populacional"');
    expect(html).toContain('value="acima-500k" selected');
    expect(html).toContain("Todos os portes");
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

describe("renderização — destaque de ranking", () => {
  it("faixa com status, live region e posição tabular", () => {
    expect(htmlFaixaMinhaCidadeRanking(null)).toBe("");
    const html = htmlFaixaMinhaCidadeRanking(CAMPINAS);
    expect(html).toContain(CLASSE_FAIXA_MINHA_CIDADE);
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

describe("acessibilidade no CSS territorial", () => {
  it("define anel de foco e tokens de contraste para claro/escuro", () => {
    expect(css).toContain("--rtm-anel");
    expect(css).toContain("--rtm-destaque-bg");
    expect(css).toContain("--rtm-favorita-bg");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain("prefers-reduced-motion: no-preference");
    expect(css).toContain("prefers-reduced-motion: reduce");
  });
});
