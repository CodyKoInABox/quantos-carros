import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { formatarPctConcentracao } from "./exclusivos-raridade";
import {
  agregarDistribuicaoRegioesModelo,
  htmlAtalhosModeloRegioes,
  htmlBarrasRegioesModelo,
  htmlSecaoRegioesModelo,
  larguraBarraRegiaoModelo,
  LIMITE_REGIOES_MODELO_VISIVEL,
  partirRegioesModeloVisivel,
  textoLiderRegiaoModelo,
} from "./modelo-regioes";

describe("agregarDistribuicaoRegioesModelo", () => {
  it("agrega as 5 Grandes Regiões, ordena e marca a líder", () => {
    const dist = agregarDistribuicaoRegioesModelo([
      { uf: "SP", qtd: 50 },
      { uf: "RJ", qtd: 10 },
      { uf: "PR", qtd: 20 },
      { uf: "BA", qtd: 15 },
      { uf: "GO", qtd: 4 },
      { uf: "AM", qtd: 1 },
    ]);
    expect(dist.total).toBe(100);
    expect(dist.regioes.map((r) => r.slug)).toEqual([
      "sudeste",
      "sul",
      "nordeste",
      "centro-oeste",
      "norte",
    ]);
    expect(dist.lider?.slug).toBe("sudeste");
    expect(dist.lider?.lider).toBe(true);
    expect(dist.regioes[0]!.unidades).toBe(60);
    expect(dist.regioes[0]!.pct).toBeCloseTo(0.6);
    expect(dist.regioes.filter((r) => r.lider)).toHaveLength(1);
  });

  it("percentuais somam ~100% do total reconhecido", () => {
    const dist = agregarDistribuicaoRegioesModelo([
      { uf: "MG", qtd: 40 },
      { uf: "SC", qtd: 30 },
      { uf: "PE", qtd: 20 },
      { uf: "MT", qtd: 10 },
    ]);
    const somaPct = dist.regioes.reduce((s, r) => s + r.pct, 0);
    expect(somaPct).toBeCloseTo(1, 10);
    expect(dist.regioes.reduce((s, r) => s + r.unidades, 0)).toBe(dist.total);
  });

  it("frota vazia ou só qtd inválida devolve lista vazia", () => {
    expect(agregarDistribuicaoRegioesModelo([])).toEqual({
      total: 0,
      regioes: [],
      lider: null,
    });
    expect(
      agregarDistribuicaoRegioesModelo([
        { uf: "SP", qtd: 0 },
        { uf: "RJ", qtd: -3 },
        { uf: "PR", qtd: Number.NaN },
      ]),
    ).toEqual({ total: 0, regioes: [], lider: null });
  });

  it("ignora UF desconhecida sem inventar região", () => {
    const dist = agregarDistribuicaoRegioesModelo([
      { uf: "SP", qtd: 80 },
      { uf: "XX", qtd: 999 },
      { uf: "", qtd: 50 },
      { uf: "ZZ", qtd: 10 },
    ]);
    expect(dist.total).toBe(80);
    expect(dist.regioes).toHaveLength(1);
    expect(dist.lider?.slug).toBe("sudeste");
    expect(dist.regioes[0]!.pct).toBeCloseTo(1);
  });

  it("omite regiões sem unidades e desempata por nome", () => {
    const dist = agregarDistribuicaoRegioesModelo([
      { uf: "SP", qtd: 10 },
      { uf: "PR", qtd: 10 },
    ]);
    expect(dist.regioes.map((r) => r.slug)).toEqual(["sudeste", "sul"]);
    // Empate em unidades: Sudeste antes de Sul por nome.
    expect(dist.lider?.slug).toBe("sudeste");
  });
});

describe("textoLiderRegiaoModelo / larguraBarra", () => {
  it("formata o destaque da líder e a largura relativa", () => {
    const dist = agregarDistribuicaoRegioesModelo([
      { uf: "SP", qtd: 584 },
      { uf: "PR", qtd: 416 },
    ]);
    expect(textoLiderRegiaoModelo(dist.lider)).toBe(
      `Sudeste concentra ${formatarPctConcentracao(0.584)} da frota deste modelo`,
    );
    expect(textoLiderRegiaoModelo(null)).toBe("");
    expect(larguraBarraRegiaoModelo(584, 584)).toBe(100);
    expect(larguraBarraRegiaoModelo(292, 584)).toBeCloseTo(50);
    expect(larguraBarraRegiaoModelo(0, 584)).toBe(0);
  });
});

describe("htmlSecaoRegioesModelo", () => {
  it("renderiza barras, líder e links para #/regiao", () => {
    const html = htmlSecaoRegioesModelo({
      porUf: [
        { uf: "SP", qtd: 60 },
        { uf: "RS", qtd: 40 },
      ],
      marcaSlug: "volkswagen",
      modeloSlug: "gol",
      modeloNome: "Gol",
    });
    expect(html).toContain("data-mm-modelo-regioes");
    expect(html).toContain("mm-detalhe-cartao");
    expect(html).toContain("Distribuição pelas Grandes Regiões");
    expect(html).toContain("Sudeste concentra");
    expect(html).toContain('href="#/regiao/sudeste"');
    expect(html).toContain('href="#/regiao/sul"');
    expect(html).toContain("mm-modelo-regiao-item--lider");
    expect(html).toContain("Abrir no Duelo");
    expect(html).toContain("#/comparar/modelos?itens=volkswagen/gol");
    expect(html).toContain("Abrir na Pesquisa");
    expect(html).toContain("#/pesquisa?marca=volkswagen&amp;modelo=gol");
    expect(htmlBarrasRegioesModelo([])).toBe("");
  });

  it("omite duelo para Sem modelo informado e some com frota vazia", () => {
    expect(
      htmlSecaoRegioesModelo({
        porUf: [],
        marcaSlug: "fiat",
        modeloSlug: "uno",
      }),
    ).toBe("");

    const atalhos = htmlAtalhosModeloRegioes({
      marcaSlug: "fiat",
      modeloSlug: "sem-modelo-informado",
      modeloNome: "Sem modelo informado",
    });
    expect(atalhos).not.toContain("Duelo");
    expect(atalhos).not.toContain("data-mm-modelo-duelo");
    expect(atalhos).toContain("Abrir na Pesquisa");
    expect(atalhos).toContain("marca=fiat");
  });

  it("recolhe regiões além do limite sob details progressivo", () => {
    expect(LIMITE_REGIOES_MODELO_VISIVEL).toBe(3);
    const dist = agregarDistribuicaoRegioesModelo([
      { uf: "SP", qtd: 50 },
      { uf: "RJ", qtd: 10 },
      { uf: "PR", qtd: 20 },
      { uf: "BA", qtd: 15 },
      { uf: "GO", qtd: 4 },
      { uf: "AM", qtd: 1 },
    ]);
    expect(dist.regioes).toHaveLength(5);
    const { visiveis, resto } = partirRegioesModeloVisivel(dist.regioes);
    expect(visiveis).toHaveLength(3);
    expect(resto).toHaveLength(2);

    const barras = htmlBarrasRegioesModelo(dist.regioes);
    expect(barras).toContain("mm-modelo-regioes-mais");
    expect(barras).toContain("Ver mais 2 regiões");
    expect(barras).toContain('href="#/regiao/sudeste"');
    expect(barras).toContain('href="#/regiao/norte"');

    // Com ≤3 regiões, não envolve details.
    const curto = htmlBarrasRegioesModelo(dist.regioes.slice(0, 3));
    expect(curto).not.toContain("mm-modelo-regioes-mais");
  });
});

describe("integração em pagina-mm + CSS moderno", () => {
  it("página de modelo importa e monta a seção de regiões", () => {
    const src = readFileSync(
      new URL("./pagina-mm.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain('from "./modelo-regioes"');
    expect(src).toContain("htmlSecaoRegioesModelo");
    expect(src).toMatch(/htmlSecaoRegioesModelo\s*\(/);
  });

  it("modelo-regioes importa mm-detalhe-moderno.css com regras a11y", () => {
    const fonte = readFileSync(
      new URL("./modelo-regioes.ts", import.meta.url),
      "utf8",
    );
    const css = readFileSync(
      new URL("./mm-detalhe-moderno.css", import.meta.url),
      "utf8",
    );
    expect(fonte).toContain('import "./mm-detalhe-moderno.css"');
    expect(fonte).not.toContain('import "./style.css"');
    expect(css).toContain(".mm-modelo-regioes");
    expect(css).toContain("tabular-nums");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
  });
});
