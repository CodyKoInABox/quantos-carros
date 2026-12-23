import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hashCompararEstados } from "./comparar-mm-rotas";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";
import {
  compararRankingFrotaEstado,
  estadosFrotaParecida,
  estadosMaisProximosPorFrota,
  htmlCartaoEstadoParecido,
  htmlListaEstadosParecidos,
  htmlSecaoEstadosFrotaParecida,
  LIMITE_VISIVEL_ESTADOS_PARECIDOS,
  partirEstadosParecidosVisivel,
  type EstadoFrota,
} from "./estados-parecidos";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");
const css = ler("./brasil-estados-ux-moderno.css");
const modulo = ler("./estados-parecidos.ts");
const style = ler("./style.css");
const main = ler("./main.ts");

function e(uf: string, nome: string, total: number): EstadoFrota {
  return { uf, nome, total };
}

/**
 * Ranking nacional fictício (27 UFs), frota 2700…100.
 * Posições: SP=1º, …, SC=6º, GO=8º, …, RR=27º.
 */
function rankingNacional(): EstadoFrota[] {
  return [
    e("SP", "São Paulo", 2700),
    e("MG", "Minas Gerais", 2600),
    e("PR", "Paraná", 2500),
    e("RS", "Rio Grande do Sul", 2400),
    e("RJ", "Rio de Janeiro", 2300),
    e("SC", "Santa Catarina", 2200),
    e("BA", "Bahia", 2100),
    e("GO", "Goiás", 2000),
    e("PE", "Pernambuco", 1900),
    e("CE", "Ceará", 1800),
    e("MT", "Mato Grosso", 1700),
    e("DF", "Distrito Federal", 1600),
    e("ES", "Espírito Santo", 1500),
    e("PA", "Pará", 1400),
    e("MS", "Mato Grosso do Sul", 1300),
    e("MA", "Maranhão", 1200),
    e("PB", "Paraíba", 1100),
    e("RN", "Rio Grande do Norte", 1000),
    e("AL", "Alagoas", 900),
    e("PI", "Piauí", 800),
    e("AM", "Amazonas", 700),
    e("SE", "Sergipe", 600),
    e("RO", "Rondônia", 500),
    e("TO", "Tocantins", 400),
    e("AC", "Acre", 300),
    e("AP", "Amapá", 200),
    e("RR", "Roraima", 100),
  ];
}

describe("compararRankingFrotaEstado", () => {
  it("ordena por frota desc e desempatada por sigla UF", () => {
    const lista = [
      e("RJ", "Rio de Janeiro", 100),
      e("PR", "Paraná", 100),
      e("SP", "São Paulo", 200),
    ];
    expect(
      [...lista].sort(compararRankingFrotaEstado).map((x) => x.uf),
    ).toEqual(["SP", "PR", "RJ"]);
  });
});

describe("estadosFrotaParecida", () => {
  const todos = rankingNacional();

  it("meio do ranking (SC): vizinhos balanceados por posição", () => {
    const atual = e("SC", "Santa Catarina", 2200);
    const r = estadosFrotaParecida(atual, todos, 6);
    // índice 5 → 3 acima + 3 abaixo: PR, RS, RJ | BA, GO, PE
    expect(r.vizinhas.map((v) => v.uf)).toEqual([
      "PR",
      "RS",
      "RJ",
      "BA",
      "GO",
      "PE",
    ]);
    expect(r.vizinhas.map((v) => v.uf)).not.toContain("SC");
  });

  it("meio do ranking (GO): vizinhos balanceados por posição", () => {
    const atual = e("GO", "Goiás", 2000);
    const r = estadosFrotaParecida(atual, todos, 6);
    // índice 7 → 3 acima + 3 abaixo: RJ, SC, BA | PE, CE, MT
    expect(r.vizinhas.map((v) => v.uf)).toEqual([
      "RJ",
      "SC",
      "BA",
      "PE",
      "CE",
      "MT",
    ]);
  });

  it("1º lugar (SP): completa com os abaixo", () => {
    const atual = e("SP", "São Paulo", 2700);
    const r = estadosFrotaParecida(atual, todos, 6);
    expect(r.vizinhas.map((v) => v.uf)).toEqual([
      "MG",
      "PR",
      "RS",
      "RJ",
      "SC",
      "BA",
    ]);
  });

  it("último lugar (RR): completa com os acima", () => {
    const atual = e("RR", "Roraima", 100);
    const r = estadosFrotaParecida(atual, todos, 6);
    expect(r.vizinhas.map((v) => v.uf)).toEqual([
      "AM",
      "SE",
      "RO",
      "TO",
      "AC",
      "AP",
    ]);
  });

  it("gera lista e hash para Comparar com semelhantes", () => {
    const atual = e("SC", "Santa Catarina", 2200);
    const r = estadosFrotaParecida(atual, todos);
    // |2300-2200|=100 (RJ) e |2100-2200|=100 (BA); empate por frota desc → RJ, BA
    expect(r.paraComparar.map((v) => v.uf)).toEqual(["RJ", "BA"]);
    expect(r.compararSemelhantes).toBe(hashCompararEstados(["SC", "RJ", "BA"]));
    expect(r.compararSemelhantes!.startsWith("#/comparar/estados?itens=")).toBe(
      true,
    );
  });

  it("UF ausente do ranking retorna lista vazia", () => {
    const r = estadosFrotaParecida(e("XX", "Desconhecida", 1), todos);
    expect(r).toEqual({
      vizinhas: [],
      paraComparar: [],
      compararSemelhantes: null,
    });
  });

  it("com uma só UF retorna lista vazia", () => {
    const sozinha = [e("SP", "São Paulo", 2700)];
    expect(estadosFrotaParecida(sozinha[0]!, sozinha)).toEqual({
      vizinhas: [],
      paraComparar: [],
      compararSemelhantes: null,
    });
  });
});

describe("estadosMaisProximosPorFrota", () => {
  it("prioriza menor |Δ frota|", () => {
    const atual = e("SC", "Santa Catarina", 500);
    const proximos = estadosMaisProximosPorFrota(atual, [
      atual,
      e("GO", "Goiás", 510),
      e("RR", "Roraima", 100),
      e("BA", "Bahia", 505),
    ]);
    expect(proximos.map((p) => p.uf)).toEqual(["BA", "GO"]);
  });
});

describe("markup moderno dos cartões de estados parecidos", () => {
  const atual = e("SC", "Santa Catarina", 2200);
  const todos = rankingNacional();
  const r = estadosFrotaParecida(atual, todos);

  it("partirEstadosParecidosVisivel respeita o limite padrão", () => {
    expect(LIMITE_VISIVEL_ESTADOS_PARECIDOS).toBe(3);
    const { visiveis, resto } = partirEstadosParecidosVisivel(r.vizinhas);
    expect(visiveis).toHaveLength(3);
    expect(resto).toHaveLength(3);
    expect([...visiveis, ...resto].map((v) => v.uf)).toEqual(
      r.vizinhas.map((v) => v.uf),
    );
  });

  it("cartão preserva link real, frota e Comparar 1-clique", () => {
    const html = htmlCartaoEstadoParecido(r.vizinhas[0]!, {
      ufAtual: atual.uf,
      nomeAtual: atual.nome,
      totalAtual: atual.total,
      maxFrota: Math.max(atual.total, ...r.vizinhas.map((v) => v.total)),
    });
    expect(html).toContain('href="#/estado/PR"');
    expect(html).toContain("Paraná");
    expect(html).toContain("ep-uf");
    expect(html).toContain("Frota total");
    expect(html).toContain("2.500");
    expect(html).toContain("ep-comparar");
    expect(html).toContain('href="#/comparar/estados?itens=');
    expect(html).toContain("aria-label=");
    expect(html).toContain("ep-barra-trilha");
    expect(html).toContain("ep-delta");
  });

  it("lista usa divulgação progressiva (Ver mais estados)", () => {
    const html = htmlListaEstadosParecidos(r.vizinhas, {
      ufAtual: atual.uf,
      nomeAtual: atual.nome,
      totalAtual: atual.total,
      maxFrota: 2700,
    });
    expect(html).toContain("ep-lista");
    expect(html).toContain('<details class="ep-mais">');
    expect(html).toContain("Ver mais 3 estados");
    expect((html.match(/ep-item/g) ?? []).length).toBe(6);
  });

  it("seção completa: título, a11y e atalho Comparar com semelhantes", () => {
    const html = htmlSecaoEstadosFrotaParecida({
      nomeAtual: atual.nome,
      ufAtual: atual.uf,
      totalAtual: atual.total,
      resultado: r,
    });
    expect(html).toContain("ep-secao");
    expect(html).toContain('id="ep-titulo"');
    expect(html).toContain('aria-labelledby="ep-titulo"');
    expect(html).toContain("Estados de frota parecida");
    expect(html).toContain("Comparar com semelhantes");
    expect(html).toContain(r.compararSemelhantes!);
    expect(html).toContain("Diferença percentual frente a Santa Catarina");
  });

  it("sem vizinhos devolve string vazia", () => {
    expect(
      htmlSecaoEstadosFrotaParecida({
        nomeAtual: "Só",
        ufAtual: "XX",
        totalAtual: 1,
        resultado: {
          vizinhas: [],
          paraComparar: [],
          compararSemelhantes: null,
        },
      }),
    ).toBe("");
  });
});

describe("CSS dedicado brasil-estados-ux-moderno (estados-parecidos)", () => {
  it("módulo importa CSS isolado e não edita style.css/main.ts", () => {
    expect(modulo).toContain('import "./brasil-estados-ux-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
    expect(main).not.toContain("brasil-estados-ux-moderno");
    expect(style).not.toContain("brasil-estados-ux-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("define cartões, tabular-nums, foco, dark, 360px, motion e print", () => {
    expect(css).toContain(".ep-secao");
    expect(css).toContain(".ep-item");
    expect(css).toContain(".ep-mais");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*\.ep-comparar[\s\S]*display:\s*none/,
    );
    expect(css).toMatch(/@media print[\s\S]*\.ep-mais[\s\S]*display:\s*none/);
  });
});

describe("contraste AA dos tokens brasil-estados-ux", () => {
  const claro = {
    texto: "#1f2328",
    suave: "#57606a",
    fundo: "#ffffff",
    link: "#0969da",
  };
  const escuro = {
    texto: "#e2e8f0",
    suave: "#a3b1c2",
    fundo: "#0f172a",
    link: "#93c5fd",
  };

  it("texto, texto suave e links ≥ 4,5:1 em claro e escuro", () => {
    for (const [nome, frente, fundo] of [
      ["claro-texto", claro.texto, claro.fundo],
      ["claro-suave", claro.suave, claro.fundo],
      ["claro-link", claro.link, claro.fundo],
      ["escuro-texto", escuro.texto, escuro.fundo],
      ["escuro-suave", escuro.suave, escuro.fundo],
      ["escuro-link", escuro.link, escuro.fundo],
    ] as const) {
      const razao = razaoContraste(frente, fundo);
      expect(razao, nome).not.toBeNull();
      expect(razao!, nome).toBeGreaterThanOrEqual(CONTRASTE_AA_NORMAL);
    }
  });
});
