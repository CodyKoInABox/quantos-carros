/**
 * Participações percentuais em `#/exclusivos`: composição (0–100) e
 * separação carros/motos intacta (inclui atalhos de ranking completo).
 */
import { describe, expect, it } from "vitest";
import {
  ESTADO_EXCLUSIVOS_PADRAO,
  tipoExclusivoDaCategoria,
} from "./exclusivos";
import {
  ARIA_DESCOBERTA_EXCLUSIVOS_CARROS,
  ARIA_DESCOBERTA_EXCLUSIVOS_MOTOS,
  HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS,
  HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS,
  HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS,
  HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS,
  atalhosDescobertaExclusivos,
  formatarPctComp,
  hashRankingExclusivas,
  htmlDescobertaExclusivos,
} from "./pagina-exclusivos";

describe("formatarPctComp (composição exclusivos)", () => {
  it("1 casa: zero real, limiar < 0,1% e valores normais", () => {
    expect(formatarPctComp(0)).toBe("0,0%");
    expect(formatarPctComp(-0)).toBe("0,0%");
    expect(formatarPctComp(0.004)).toBe("< 0,1%");
    expect(formatarPctComp(0.04)).toBe("< 0,1%");
    expect(formatarPctComp(0.1)).toBe("0,1%");
    expect(formatarPctComp(12.34)).toBe("12,3%");
  });

  it("não duplica o símbolo %", () => {
    expect(formatarPctComp(0.004)).toBe("< 0,1%");
    expect(formatarPctComp(0.004)).not.toContain("%%");
    expect(formatarPctComp(12.34)).not.toContain("%%");
  });
});

describe("separação carros/motos (exclusivos)", () => {
  it("categorias de carro e moto permanecem em abas distintas", () => {
    expect(tipoExclusivoDaCategoria("superesportivos")).toBe("carros");
    expect(tipoExclusivoDaCategoria("alto-luxo")).toBe("carros");
    expect(tipoExclusivoDaCategoria("motos-exclusivas")).toBe("motos");
    expect(tipoExclusivoDaCategoria(ESTADO_EXCLUSIVOS_PADRAO.categoria)).toBe(
      "carros",
    );
  });
});

describe("atalhos de ranking completo (carros ≠ motos)", () => {
  it("hashRankingExclusivas monta exclusivas=carros|motos sem misturar", () => {
    expect(hashRankingExclusivas("marcas", "carros")).toBe(
      HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS,
    );
    expect(hashRankingExclusivas("modelos", "carros")).toBe(
      HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS,
    );
    expect(hashRankingExclusivas("marcas", "motos")).toBe(
      HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS,
    );
    expect(hashRankingExclusivas("modelos", "motos")).toBe(
      HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS,
    );
    expect(HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS).toContain(
      "exclusivas=carros",
    );
    expect(HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS).toContain(
      "exclusivas=carros",
    );
    expect(HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS).toContain("exclusivas=motos");
    expect(HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS).toContain("exclusivas=motos");
  });

  it("Carros exclusivos renderiza SOMENTE links exclusivas=carros", () => {
    const atalhos = atalhosDescobertaExclusivos("todas");
    expect(atalhos).toHaveLength(2);
    expect(atalhos.map((a) => a.href)).toEqual([
      HASH_RANKING_MARCAS_CARROS_EXCLUSIVOS,
      HASH_RANKING_MODELOS_CARROS_EXCLUSIVOS,
    ]);
    for (const a of atalhos) {
      expect(a.href).toContain("exclusivas=carros");
      expect(a.href).not.toContain("exclusivas=motos");
    }

    const html = htmlDescobertaExclusivos("todas");
    expect(html).toContain(`aria-label="${ARIA_DESCOBERTA_EXCLUSIVOS_CARROS}"`);
    expect(html).toContain(
      'href="#/ranking?tipo=marcas&amp;exclusivas=carros"',
    );
    expect(html).toContain(
      'href="#/ranking?tipo=modelos&amp;exclusivas=carros"',
    );
    expect(html).toContain("Ranking completo de marcas");
    expect(html).toContain("Ranking completo de modelos");
    expect(html).not.toContain("exclusivas=motos");
    expect(html).not.toContain("&amp;exclusivas=motos");

    // Subcategorias de carro também só apontam para exclusivas=carros.
    for (const cat of [
      "superesportivos",
      "alto-luxo",
      "esportivos-iconicos",
      "eletricos-exclusivos",
    ] as const) {
      const hrefs = atalhosDescobertaExclusivos(cat).map((a) => a.href);
      expect(hrefs.every((h) => h.includes("exclusivas=carros"))).toBe(true);
      expect(hrefs.some((h) => h.includes("exclusivas=motos"))).toBe(false);
    }
  });

  it("Motos exclusivas renderiza SOMENTE links exclusivas=motos", () => {
    const atalhos = atalhosDescobertaExclusivos("motos-exclusivas");
    expect(atalhos).toHaveLength(2);
    expect(atalhos.map((a) => a.href)).toEqual([
      HASH_RANKING_MARCAS_MOTOS_EXCLUSIVAS,
      HASH_RANKING_MODELOS_MOTOS_EXCLUSIVAS,
    ]);
    for (const a of atalhos) {
      expect(a.href).toContain("exclusivas=motos");
      expect(a.href).not.toContain("exclusivas=carros");
    }

    const html = htmlDescobertaExclusivos("motos-exclusivas");
    expect(html).toContain(`aria-label="${ARIA_DESCOBERTA_EXCLUSIVOS_MOTOS}"`);
    expect(html).toContain('href="#/ranking?tipo=marcas&amp;exclusivas=motos"');
    expect(html).toContain(
      'href="#/ranking?tipo=modelos&amp;exclusivas=motos"',
    );
    expect(html).toContain("Ranking completo de marcas");
    expect(html).toContain("Ranking completo de modelos");
    expect(html).not.toContain("exclusivas=carros");
    expect(html).not.toContain("&amp;exclusivas=carros");
  });
});
