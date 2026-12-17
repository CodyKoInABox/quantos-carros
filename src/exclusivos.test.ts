import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodificarIndice } from "./mm";
import type { IndiceMM } from "./mm";
import {
  CATALOGO_EXCLUSIVOS,
  COMPARATIVOS_EXCLUSIVOS,
  LIMIAR_RARIDADE,
  chipsCategoriaExclusivos,
  ehRotaExclusivos,
  hashExclusivos,
  lerCategoriaExclusivos,
  montarComparativosExclusivos,
  montarExclusivos,
} from "./exclusivos";
import { HASH_EXCLUSIVOS, lerRota } from "./rotas";

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const indice: IndiceMM = decodificarIndice(
  ler<Parameters<typeof decodificarIndice>[0]>("mm/indice.json"),
);

describe("constantes", () => {
  it("exporta limiar de raridade 10", () => {
    expect(LIMIAR_RARIDADE).toBe(10);
  });

  it("curadoria usa só slugs presentes no índice", () => {
    const noIndice = new Set(indice.marcas.map((m) => m.slug));
    for (const cat of CATALOGO_EXCLUSIVOS) {
      for (const e of cat.marcas) {
        expect(noIndice.has(e.slug), e.slug).toBe(true);
      }
    }
  });

  it("tem 5 comparativos prontos", () => {
    expect(COMPARATIVOS_EXCLUSIVOS).toHaveLength(5);
    expect(COMPARATIVOS_EXCLUSIVOS.map((c) => c.titulo)).toEqual([
      "Ferrari × Lamborghini × McLaren",
      "Rolls-Royce × Bentley × Aston Martin",
      "Porsche × Ferrari × Maserati",
      "Tesla × Rivian × Zeekr",
      "Ducati × MV Agusta × Indian",
    ]);
  });
});

describe("rota #/exclusivos", () => {
  it("reconhece o hash com ou sem barra e query", () => {
    expect(ehRotaExclusivos("#/exclusivos")).toBe(true);
    expect(ehRotaExclusivos("#/exclusivos/")).toBe(true);
    expect(ehRotaExclusivos("#/exclusivos?cat=superesportivos")).toBe(true);
    expect(ehRotaExclusivos("#/exclusivo")).toBe(false);
    expect(ehRotaExclusivos("#/destaques")).toBe(false);
  });

  it("lê a categoria do hash", () => {
    expect(lerCategoriaExclusivos("#/exclusivos")).toBe("todas");
    expect(lerCategoriaExclusivos("#/exclusivos?cat=superesportivos")).toBe(
      "superesportivos",
    );
    expect(lerCategoriaExclusivos("#/exclusivos?cat=alto-luxo")).toBe(
      "alto-luxo",
    );
    expect(lerCategoriaExclusivos("#/exclusivos?cat=inexistente")).toBe(
      "todas",
    );
    expect(lerCategoriaExclusivos("#/outra")).toBe("todas");
  });

  it("monta o hash canônico", () => {
    expect(hashExclusivos()).toBe(HASH_EXCLUSIVOS);
    expect(hashExclusivos("todas")).toBe("#/exclusivos");
    expect(hashExclusivos("motos-exclusivas")).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
  });

  it("lerRota reconhece a página", () => {
    expect(lerRota("#/exclusivos")).toEqual({ pagina: "exclusivos" });
    expect(lerRota("#/exclusivos?cat=porsche")).toEqual({
      pagina: "exclusivos",
    });
  });
});

describe("montarExclusivos", () => {
  it("monta todas as categorias com totais reais e ordenação", () => {
    const m = montarExclusivos(indice, "todas");
    expect(m.categoria).toBe("todas");
    expect(m.grupos.length).toBe(CATALOGO_EXCLUSIVOS.length);
    expect(m.resumo.totalMarcas).toBe(m.marcas.length);
    expect(m.resumo.totalVeiculos).toBe(
      m.marcas.reduce((s, x) => s + x.total, 0),
    );
    expect(m.resumo.lider?.slug).toBe(m.marcas[0]!.slug);

    for (let i = 1; i < m.marcas.length; i++) {
      expect(m.marcas[i - 1]!.total).toBeGreaterThanOrEqual(m.marcas[i]!.total);
    }

    const ferrari = m.marcas.find((x) => x.slug === "ferrari");
    expect(ferrari?.nome).toBe("Ferrari");
    expect(ferrari?.total).toBe(
      indice.marcas.find((x) => x.slug === "ferrari")!.total,
    );

    const mclaren = m.marcas.find((x) => x.slug === "mclaren");
    expect(mclaren?.nome).toBe("McLaren");

    const rolls = m.marcas.find((x) => x.slug === "rolls-royce");
    expect(rolls?.nome).toBe("Rolls-Royce");

    const delorean = m.marcas.find((x) => x.slug === "delorean");
    expect(delorean?.nome).toBe("DeLorean");

    const detomaso = m.marcas.find((x) => x.slug === "detomaso");
    expect(detomaso?.nome).toBe("De Tomaso");
  });

  it("marca raridades com total < LIMIAR_RARIDADE", () => {
    const m = montarExclusivos(indice, "superesportivos");
    for (const marca of m.marcas) {
      expect(marca.raridade).toBe(marca.total < LIMIAR_RARIDADE);
    }
    const raros = m.resumo.raridades.map((r) => r.slug);
    expect(raros).toContain("pagani");
    expect(raros).toContain("spyker");
    expect(raros).not.toContain("ferrari");
  });

  it("filtra por categoria", () => {
    const m = montarExclusivos(indice, "eletricos-exclusivos");
    expect(m.grupos).toHaveLength(1);
    expect(m.grupos[0]!.id).toBe("eletricos-exclusivos");
    expect(m.marcas.every((x) => x.categoria === "eletricos-exclusivos")).toBe(
      true,
    );
    expect(m.marcas.map((x) => x.slug)).toContain("tesla");
    expect(m.marcas.map((x) => x.slug)).not.toContain("ferrari");
  });

  it("ignora slug ausente ou com total 0", () => {
    const fake: IndiceMM = {
      ...indice,
      marcas: indice.marcas.filter((m) => m.slug !== "pagani"),
    };
    const m = montarExclusivos(fake, "superesportivos");
    expect(m.marcas.find((x) => x.slug === "pagani")).toBeUndefined();
  });
});

describe("comparativos e chips", () => {
  it("monta hrefs só com slugs existentes", () => {
    const links = montarComparativosExclusivos(indice);
    expect(links.length).toBe(5);
    for (const l of links) {
      expect(l.slugs.length).toBeGreaterThanOrEqual(2);
      expect(l.href.startsWith("#/comparar/marcas?itens=")).toBe(true);
      for (const s of l.slugs) {
        const m = indice.marcas.find((x) => x.slug === s);
        expect(m && m.total > 0).toBe(true);
      }
    }
    expect(links[0]!.href).toContain("ferrari");
    expect(links[0]!.href).toContain("lamborghini");
    expect(links[0]!.href).toContain("mclaren");
  });

  it("chips de categoria marcam o ativo", () => {
    const chips = chipsCategoriaExclusivos("alto-luxo");
    expect(chips[0]).toMatchObject({
      id: "todas",
      href: "#/exclusivos",
      ativo: false,
    });
    const luxo = chips.find((c) => c.id === "alto-luxo");
    expect(luxo?.ativo).toBe(true);
    expect(luxo?.href).toBe("#/exclusivos?cat=alto-luxo");
  });
});
