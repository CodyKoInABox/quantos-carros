/**
 * Filtro temático enxuto de `#/destaques`: pílulas, URL compartilhável e
 * separação estrita carros × motos exclusivos.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  CARTOES_DESTAQUES,
  FILTRO_DESTAQUES_PADRAO,
  ROTULOS_TEMA_DESTAQUES,
  TEMAS_DESTAQUES,
  TEMA_DESTAQUES_PADRAO,
  atalhosTemaDestaques,
  cartaoPertenceAoTema,
  contagemCartoesPorTema,
  filtrarCartoesPorTema,
  hashDestaques,
  lerTemaDestaques,
  resolverTemaDestaques,
  sincronizarUrlDestaques,
  temaEnxutoDoCartao,
} from "./destaques";
import { ALIASES_TEMA_DESTAQUES } from "./destaques-temas";
import { idsExclusivosSeparados } from "./destaques-ux";

const raiz = join(dirname(fileURLToPath(import.meta.url)));

describe("temas enxutos de #/destaques", () => {
  it("lista pílulas pt-BR na ordem canônica", () => {
    expect([...TEMAS_DESTAQUES]).toEqual([
      "todos",
      "recordes",
      "curiosidades",
      "carros-exclusivos",
      "motos-exclusivas",
    ]);
    expect(ROTULOS_TEMA_DESTAQUES.todos).toBe("Todos");
    expect(ROTULOS_TEMA_DESTAQUES.recordes).toBe("Recordes");
    expect(ROTULOS_TEMA_DESTAQUES.curiosidades).toBe("Curiosidades");
    expect(ROTULOS_TEMA_DESTAQUES["carros-exclusivos"]).toBe(
      "Carros exclusivos",
    );
    expect(ROTULOS_TEMA_DESTAQUES["motos-exclusivas"]).toBe("Motos exclusivas");
  });

  it("cobre o catálogo sem lacunas: recordes ∪ curiosidades ∪ exclusivos", () => {
    const porTema = contagemCartoesPorTema();
    expect(porTema.todos).toBe(CARTOES_DESTAQUES.length);
    expect(porTema.recordes).toBe(13);
    expect(porTema["carros-exclusivos"]).toBe(1);
    expect(porTema["motos-exclusivas"]).toBe(1);
    expect(porTema.curiosidades).toBe(porTema.todos - porTema.recordes - 2);
    expect(
      porTema.recordes +
        porTema.curiosidades +
        porTema["carros-exclusivos"] +
        porTema["motos-exclusivas"],
    ).toBe(porTema.todos);
  });

  it("recordes = seção municípios; exclusivos nunca compartilham tema", () => {
    for (const c of filtrarCartoesPorTema("recordes")) {
      expect(c.secao).toBe("municipios");
      expect(temaEnxutoDoCartao(c.id, c.secao)).toBe("recordes");
    }
    const { carros, motos } = idsExclusivosSeparados();
    expect(temaEnxutoDoCartao(carros, "marcas")).toBe("carros-exclusivos");
    expect(temaEnxutoDoCartao(motos, "marcas")).toBe("motos-exclusivas");
    expect(cartaoPertenceAoTema(carros, "carros-exclusivos")).toBe(true);
    expect(cartaoPertenceAoTema(motos, "motos-exclusivas")).toBe(true);
    expect(cartaoPertenceAoTema(carros, "motos-exclusivas")).toBe(false);
    expect(cartaoPertenceAoTema(motos, "carros-exclusivos")).toBe(false);
    expect(filtrarCartoesPorTema("carros-exclusivos").map((c) => c.id)).toEqual(
      [carros],
    );
    expect(filtrarCartoesPorTema("motos-exclusivas").map((c) => c.id)).toEqual([
      motos,
    ]);
  });
});

describe("URL compartilhável (?tema=)", () => {
  it("omite tema=todos e serializa temas canônicos", () => {
    expect(hashDestaques(FILTRO_DESTAQUES_PADRAO, "todos")).toBe("#/destaques");
    expect(hashDestaques(FILTRO_DESTAQUES_PADRAO, "recordes")).toBe(
      "#/destaques?tema=recordes",
    );
    expect(hashDestaques(FILTRO_DESTAQUES_PADRAO, "carros-exclusivos")).toBe(
      "#/destaques?tema=carros-exclusivos",
    );
    expect(
      hashDestaques({ regiao: null, uf: "PR" }, "motos-exclusivas", "ducati"),
    ).toBe("#/destaques?uf=pr&tema=motos-exclusivas&q=ducati");
  });

  it("resolve aliases legados para o tema enxuto", () => {
    expect(resolverTemaDestaques("frota-tipos")).toBe("recordes");
    expect(resolverTemaDestaques("combustiveis")).toBe("curiosidades");
    expect(resolverTemaDestaques("cores")).toBe("curiosidades");
    expect(resolverTemaDestaques("anos-potencia")).toBe("curiosidades");
    expect(resolverTemaDestaques("especie-restricoes")).toBe("curiosidades");
    expect(resolverTemaDestaques("exclusivos")).toBe("carros-exclusivos");
    expect(lerTemaDestaques("#/destaques?tema=combustiveis")).toBe(
      "curiosidades",
    );
    expect(lerTemaDestaques("#/destaques?tema=frota-tipos")).toBe("recordes");
    expect(lerTemaDestaques("#/destaques?tema=exclusivos")).toBe(
      "carros-exclusivos",
    );
    expect(Object.keys(ALIASES_TEMA_DESTAQUES).length).toBeGreaterThan(0);
  });

  it("atalhosTemaDestaques: aria-ready, contagens e hrefs compartilháveis", () => {
    const chips = atalhosTemaDestaques();
    expect(chips.map((c) => c.id)).toEqual([...TEMAS_DESTAQUES]);
    expect(chips[0]!.ativo).toBe(true);
    expect(chips[0]!.id).toBe(TEMA_DESTAQUES_PADRAO);
    expect(chips.filter((c) => c.ativo)).toHaveLength(1);
    const contagens = contagemCartoesPorTema();
    for (const c of chips) {
      expect(c.contagem).toBe(contagens[c.id]);
      expect(c.rotulo).toBe(ROTULOS_TEMA_DESTAQUES[c.id]);
      expect(lerTemaDestaques(c.href)).toBe(c.id);
    }
    const ativos = atalhosTemaDestaques(
      { regiao: "sul", uf: null },
      "curiosidades",
      "flex",
    );
    expect(ativos.find((c) => c.id === "curiosidades")!.ativo).toBe(true);
    expect(ativos.find((c) => c.id === "curiosidades")!.href).toBe(
      "#/destaques?regiao=sul&tema=curiosidades&q=flex",
    );
    expect(ativos.find((c) => c.id === "todos")!.href).toBe(
      "#/destaques?regiao=sul&q=flex",
    );
  });

  it("sincronizarUrlDestaques atualiza sem pushState", () => {
    const calls: string[] = [];
    const hash = sincronizarUrlDestaques(
      FILTRO_DESTAQUES_PADRAO,
      "recordes",
      "",
      {
        hashAtual: "#/destaques",
        replaceState: (_d, _u, url) => {
          calls.push(url);
        },
      },
    );
    expect(hash).toBe("#/destaques?tema=recordes");
    expect(calls).toEqual(["#/destaques?tema=recordes"]);
  });
});

describe("CSS isolado do filtro temático", () => {
  const css = () => readFileSync(join(raiz, "destaques-filtros.css"), "utf8");

  it("garante alvos ≥44px, reduced-motion e ocultação em print", () => {
    const texto = css();
    expect(texto).toMatch(/min-height:\s*44px/);
    expect(texto).toMatch(/min-width:\s*44px/);
    expect(texto).toContain("prefers-reduced-motion");
    expect(texto).toMatch(/@media print/);
    expect(texto).toMatch(/\.dst-temas[\s\S]*display:\s*none/);
    expect(texto).toContain("overflow-x: auto");
    // Estilos do estado ativo via atributo ARIA (não só classe).
    expect(texto).toContain('[aria-pressed="true"]');
  });

  it("pagina-destaques usa formatarPercentual para participações (não pct1)", () => {
    const fonte = readFileSync(join(raiz, "pagina-destaques.ts"), "utf8");
    expect(fonte).toContain("formatarPercentual");
    expect(fonte).toMatch(/case "pct":\s*return formatarPercentual\(v\);/);
    expect(fonte).toContain("formatarPercentual(r.pctBrasil)");
    expect(fonte).toContain("formatarPercentual(m.pctImportados * 100)");
    expect(fonte).toContain("formatarPercentual(cat.pct)");
    // Variações com sinal continuam em pctVar (sem piso < 0,1%).
    expect(fonte).toContain("pctVar");
    expect(fonte).toMatch(/case "pct-variacao":\s*return pctVar\.format\(v\)/);
    expect(fonte).not.toMatch(/const pct1 = new Intl\.NumberFormat/);
  });

  it("pagina-destaques importa o CSS dedicado (não style.css)", () => {
    const fonte = readFileSync(join(raiz, "pagina-destaques.ts"), "utf8");
    expect(fonte).toContain('import "./destaques-filtros.css"');
    expect(fonte).toContain("dst-filtros-temas");
    expect(fonte).toContain("aria-pressed");
    expect(fonte).toContain("data-dst-tema");
  });
});
