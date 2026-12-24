import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  lerEstadoRankingMunicipios,
  montarRankingMunicipios,
} from "./ranking-municipios";
import type { Dados, Frota, Meta, Municipios } from "./dados";
import {
  FAIXAS_PORTE,
  htmlSelectPorteRanking,
  lerPorteQuery,
  municipioNoPorte,
  porteDaPopulacao,
  recortePorteOuGeoAtivo,
  rotuloPorte,
} from "./ranking-porte";

const meta = {
  geradoEm: "2026-10-01",
  mes: "2026-10",
  ufs: { AC: "Acre", SP: "São Paulo" },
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

describe("FAIXAS_PORTE", () => {
  it("expõe os 4 portes + padrão, na ordem pedida (menor → maior)", () => {
    expect(FAIXAS_PORTE.map((f) => f.slug)).toEqual([
      "",
      "ate-20k",
      "20k-100k",
      "100k-500k",
      "acima-500k",
    ]);
    expect(FAIXAS_PORTE[0]!.rotulo).toBe("Todos os portes");
    expect(FAIXAS_PORTE.find((f) => f.slug === "acima-500k")!.rotulo).toBe(
      "Acima de 500 mil hab.",
    );
    expect(FAIXAS_PORTE.find((f) => f.slug === "100k-500k")!.rotulo).toContain(
      "hab.",
    );
  });
});

describe("porteDaPopulacao / municipioNoPorte", () => {
  it("fronteiras exatas e população ausente", () => {
    expect(porteDaPopulacao(0)).toBeNull();
    expect(porteDaPopulacao(-1)).toBeNull();
    expect(porteDaPopulacao(Number.NaN)).toBeNull();
    expect(porteDaPopulacao(1)).toBe("ate-20k");
    expect(porteDaPopulacao(19_999)).toBe("ate-20k");
    expect(porteDaPopulacao(20_000)).toBe("20k-100k");
    expect(porteDaPopulacao(99_999)).toBe("20k-100k");
    expect(porteDaPopulacao(100_000)).toBe("100k-500k");
    expect(porteDaPopulacao(499_999)).toBe("100k-500k");
    expect(porteDaPopulacao(500_000)).toBe("acima-500k");
    expect(porteDaPopulacao(12_000_000)).toBe("acima-500k");
  });

  it("municipioNoPorte: padrão aceita qualquer pop; faixas exigem match", () => {
    expect(municipioNoPorte(0, "")).toBe(true);
    expect(municipioNoPorte(15_000, "")).toBe(true);
    expect(municipioNoPorte(0, "ate-20k")).toBe(false);
    expect(municipioNoPorte(19_999, "ate-20k")).toBe(true);
    expect(municipioNoPorte(20_000, "ate-20k")).toBe(false);
    expect(municipioNoPorte(500_000, "acima-500k")).toBe(true);
    expect(municipioNoPorte(499_999, "acima-500k")).toBe(false);
  });
});

describe("lerPorteQuery", () => {
  it("omite padrão e rejeita inválidos", () => {
    expect(lerPorteQuery(null)).toBe("");
    expect(lerPorteQuery(undefined)).toBe("");
    expect(lerPorteQuery("")).toBe("");
    expect(lerPorteQuery("gigante")).toBe("");
    expect(lerPorteQuery("500k")).toBe("");
  });

  it("aceita slugs canônicos e alias 500k+", () => {
    expect(lerPorteQuery("ate-20k")).toBe("ate-20k");
    expect(lerPorteQuery("20k-100k")).toBe("20k-100k");
    expect(lerPorteQuery("100k-500k")).toBe("100k-500k");
    expect(lerPorteQuery("acima-500k")).toBe("acima-500k");
    expect(lerPorteQuery("500k+")).toBe("acima-500k");
    // URLSearchParams("…porte=500k+") → "500k "
    expect(lerPorteQuery("500k ")).toBe("acima-500k");
  });

  it("integra com lerEstadoRankingMunicipios (preserva demais params)", () => {
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?indicador=por-mil&porte=500k+&uf=sp",
      ),
    ).toMatchObject({
      indicador: "por-mil",
      porte: "acima-500k",
      uf: "SP",
    });
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?indicador=motos-pct&porte=500k%2B&uf=rj",
      ),
    ).toMatchObject({
      indicador: "motos-pct",
      porte: "acima-500k",
      uf: "RJ",
    });
    expect(
      lerEstadoRankingMunicipios(
        "#/ranking/municipios?porte=100k-500k&regiao=sul",
      ),
    ).toMatchObject({ porte: "100k-500k", regiao: "sul", uf: null });
    // Padrão omite ?porte= na serialização (coberto em ranking-municipios).
    expect(
      lerEstadoRankingMunicipios("#/ranking/municipios?porte=xyz"),
    ).toMatchObject({ porte: "" });
  });
});

describe("rotuloPorte / htmlSelectPorteRanking", () => {
  it("rotuloPorte some no padrão", () => {
    expect(rotuloPorte("")).toBeNull();
    expect(rotuloPorte("ate-20k")).toBe("Até 20 mil hab.");
  });

  it("select compacto com label, for/id, aria-label e opção selecionada", () => {
    const html = htmlSelectPorteRanking({
      valor: "100k-500k",
      id: "rm-porte",
    });
    expect(html).toContain('class="reux-porte"');
    expect(html).toContain('class="rm-porte-filtro"');
    expect(html).toContain('class="rm-porte-filtro-rotulo"');
    expect(html).toContain('for="rm-porte"');
    expect(html).toContain('id="rm-porte"');
    expect(html).toContain('aria-label="Filtrar por porte populacional"');
    expect(html).toContain('value="100k-500k" selected');
    expect(html).toContain("Todos os portes");
    expect(html).toContain("Acima de 500 mil hab.");
    expect(html).toMatch(/<details class="reux-porte" open/);
    expect(html).toContain("100 mil a 500 mil hab.");
  });
});

describe("recortePorteOuGeoAtivo", () => {
  it("detecta porte/UF/pop/região para estado vazio com Limpar filtros", () => {
    const base = lerEstadoRankingMunicipios("#/ranking/municipios");
    expect(recortePorteOuGeoAtivo(base)).toBe(false);
    expect(recortePorteOuGeoAtivo({ ...base, porte: "acima-500k" })).toBe(true);
    expect(recortePorteOuGeoAtivo({ ...base, uf: "AC" })).toBe(true);
    expect(recortePorteOuGeoAtivo({ ...base, pop: 10_000 })).toBe(true);
    expect(recortePorteOuGeoAtivo({ ...base, regiao: "norte" })).toBe(true);
    expect(
      recortePorteOuGeoAtivo({ ...base, porte: "acima-500k", uf: "AC" }),
    ).toBe(true);
  });
});

describe("integração com filtros existentes", () => {
  it("UF + porte sem municípios → ranking vazio; município sem pop fora das faixas", () => {
    const muns: Municipios = {
      "1200013": { nome: "Acrelândia", uf: "AC", populacao: 15_000 },
      "1200401": { nome: "Rio Branco", uf: "AC", populacao: 400_000 },
      "3550308": { nome: "São Paulo", uf: "SP", populacao: 11_000_000 },
      "9999999": { nome: "SemPop", uf: "AC", populacao: 0 },
    };
    const dados = miniDados(muns);
    const vazio = montarRankingMunicipios(dados, {
      ...lerEstadoRankingMunicipios("#/ranking/municipios"),
      porte: "acima-500k",
      uf: "AC",
    });
    expect(vazio.linhas).toEqual([]);

    const ate20 = montarRankingMunicipios(dados, {
      ...lerEstadoRankingMunicipios("#/ranking/municipios"),
      porte: "ate-20k",
      uf: "AC",
    });
    expect(ate20.linhas.map((l) => l.nome)).toEqual(["Acrelândia"]);
    expect(ate20.linhas.every((l) => l.populacao > 0)).toBe(true);

    const todos = montarRankingMunicipios(dados, {
      ...lerEstadoRankingMunicipios("#/ranking/municipios"),
      uf: "AC",
    });
    expect(todos.linhas.map((l) => l.nome).sort()).toEqual([
      "Acrelândia",
      "Rio Branco",
      "SemPop",
    ]);
  });
});

describe("ranking-porte.css", () => {
  it("cobre contraste, reduced-motion, print e 360px+", () => {
    const css = readFileSync(
      new URL("./ranking-porte.css", import.meta.url),
      "utf8",
    );
    expect(css).toContain(".rm-porte-filtro");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("@media print");
    expect(css).toMatch(/max-width:\s*420px/);
    expect(css).toContain("min-height: 44px");
  });

  it("módulo da página importa o CSS isolado e limpa porte/UF no vazio", () => {
    const pagina = readFileSync(
      new URL("./pagina-ranking-municipios.ts", import.meta.url),
      "utf8",
    );
    const mod = readFileSync(
      new URL("./ranking-porte.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain('import "./ranking-porte.css"');
    expect(mod).toContain('import "./ranking-territorio-moderno.css"');
    expect(mod).toContain('import "./ranking-estados-ux-moderno.css"');
    expect(pagina).toContain("htmlSelectPorteRanking");
    expect(pagina).toContain("limparFiltrosRankingMunicipiosPreservandoTipo");
    expect(pagina).toContain("temFiltrosRankingMunicipiosAtivos");
    expect(pagina).toContain("Nenhum município corresponde a estes filtros.");
  });
});
