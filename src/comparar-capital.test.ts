import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { atalhoCompararComCapital } from "./comparar-capital";
import type { Municipios } from "./dados";
import { acoesInfoMapa } from "./favoritos";
import { CAPITAIS, REGIOES } from "./regiao-estado";

const municipios = JSON.parse(
  readFileSync(
    new URL("../public/data/municipios.json", import.meta.url),
    "utf8",
  ),
) as Municipios;

describe("CAPITAIS × municipios.json", () => {
  it("tem as 27 UFs com código IBGE real no dataset", () => {
    const ufs = REGIOES.flatMap((r) => r.ufs);
    expect(ufs).toHaveLength(27);
    expect(Object.keys(CAPITAIS)).toHaveLength(27);
    for (const uf of ufs) {
      const codigo = CAPITAIS[uf];
      expect(codigo, `capital de ${uf}`).toMatch(/^\d{7}$/);
      const capital = municipios[codigo!];
      expect(
        capital,
        `código ${codigo} (${uf}) em municipios.json`,
      ).toBeDefined();
      expect(capital!.uf).toBe(uf);
      expect(capital!.nome.length).toBeGreaterThan(0);
    }
  });
});

describe("atalhoCompararComCapital", () => {
  it("retorna null na própria capital (incl. Brasília/DF)", () => {
    for (const [uf, codigo] of Object.entries(CAPITAIS)) {
      expect(
        atalhoCompararComCapital(codigo, municipios),
        `capital ${uf} ${codigo}`,
      ).toBeNull();
    }
  });

  it("Blumenau → comparar com Florianópolis", () => {
    const r = atalhoCompararComCapital("4202404", municipios);
    expect(r).toEqual({
      codigo: "4205407",
      nome: "Florianópolis",
      uf: "SC",
      hash: "#/comparar?cidades=4202404,4205407",
      classe: "cmp-atalho-capital dsg-atalho",
    });
  });

  it("Campinas → comparar com São Paulo", () => {
    const r = atalhoCompararComCapital("3509502", municipios);
    expect(r).toEqual({
      codigo: "3550308",
      nome: "São Paulo",
      uf: "SP",
      hash: "#/comparar?cidades=3509502,3550308",
      classe: "cmp-atalho-capital dsg-atalho",
    });
  });

  it("município do interior gera hash [atual, capital] da mesma UF", () => {
    const casos: [string, string, string][] = [
      ["3106200", "3118601", "Belo Horizonte"], // Contagem → BH (MG)
      ["3304557", "3303302", "Rio de Janeiro"], // Niterói → RJ
      ["4314902", "4305108", "Porto Alegre"], // Caxias do Sul → POA
    ];
    for (const [codigoCapital, codigoInterior, nomeCapital] of casos) {
      const interior = municipios[codigoInterior]!;
      const r = atalhoCompararComCapital(codigoInterior, municipios);
      expect(r).not.toBeNull();
      expect(r!.codigo).toBe(codigoCapital);
      expect(r!.nome).toBe(nomeCapital);
      expect(r!.uf).toBe(interior.uf);
      expect(r!.hash).toBe(
        `#/comparar?cidades=${codigoInterior},${codigoCapital}`,
      );
    }
  });

  it("código inexistente ou mapa incompleto → null", () => {
    expect(atalhoCompararComCapital("0000000", municipios)).toBeNull();
    expect(
      atalhoCompararComCapital("4202404", {
        "4202404": { nome: "Blumenau", uf: "SC", populacao: 1 },
      }),
    ).toBeNull();
  });
});

describe("atalhoCompararComCapital no painel do mapa (acoesInfoMapa)", () => {
  it("Blumenau (interior): exibe Comparar com Florianópolis", () => {
    const codigo = "4202404";
    const capital = atalhoCompararComCapital(codigo, municipios);
    expect(capital).not.toBeNull();
    const h = acoesInfoMapa(codigo, "#/municipio/4202404-blumenau", {
      comparar: "#/comparar?cidades=4202404",
      compararCapital: capital,
    });
    expect(h).toContain(`href="${capital!.hash}"`);
    expect(h).toContain(`class="info-link ${capital!.classe}"`);
    expect(h).toContain("cmp-atalho-capital");
    expect(h).toContain("dsg-atalho");
    expect(h).toContain(">Comparar com Florianópolis</a>");
  });

  it("Campinas (interior): exibe Comparar com São Paulo", () => {
    const codigo = "3509502";
    const capital = atalhoCompararComCapital(codigo, municipios);
    const h = acoesInfoMapa(codigo, "#/municipio/3509502-campinas", {
      compararCapital: capital,
    });
    expect(h).toContain('href="#/comparar?cidades=3509502,3550308"');
    expect(h).toContain('class="info-link cmp-atalho-capital dsg-atalho"');
    expect(h).toContain(">Comparar com São Paulo</a>");
  });

  it("capitais (SP, Florianópolis, Brasília): não exibe o atalho", () => {
    const casos = [
      ["3550308", "sao-paulo"],
      ["4205407", "florianopolis"],
      ["5300108", "brasilia"],
    ] as const;
    for (const [codigo, slug] of casos) {
      const capital = atalhoCompararComCapital(codigo, municipios);
      expect(capital, codigo).toBeNull();
      const h = acoesInfoMapa(codigo, `#/municipio/${codigo}-${slug}`, {
        comparar: `#/comparar?cidades=${codigo}`,
        compararCapital: capital,
      });
      expect(h).toContain(">Comparar</a>");
      expect(h).not.toContain("Comparar com");
    }
  });
});

describe("CSS dedicado Comparar territórios (capital)", () => {
  const ler = (arquivo: string) =>
    readFileSync(new URL("./" + arquivo, import.meta.url), "utf8");
  const css = ler("comparar-territorios-moderno.css");
  const dsg = ler("duelo-sugestoes-moderno.css");
  const modulo = ler("comparar-capital.ts");

  it("módulo importa CSS moderno e não edita style.css", () => {
    expect(modulo).toContain('import "./comparar-territorios-moderno.css"');
    expect(modulo).toContain('import "./duelo-sugestoes-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
    expect(modulo).toContain('CLASSE_ATALHO_CAPITAL = "cmp-atalho-capital"');
    expect(modulo).toContain("dsg-atalho");
  });

  it("CSS cobre atalho da capital, foco, escuro, mobile, motion e print", () => {
    expect(css).toContain(".cmp-atalho-capital");
    expect(css).toContain(".lug-mun-comparar-capital");
    expect(css).toContain(".cmp-pagina-limpa.cmp-territorio-moderno");
    expect(css).toContain("tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.cmp-atalho-capital[\s\S]*display:\s*none/,
    );
  });

  it("duelo-sugestoes-moderno.css reforça atalho capital e a11y", () => {
    expect(dsg).toContain(".cmp-atalho-capital");
    expect(dsg).toContain("dsg-atalho");
    expect(dsg).toContain("tabular-nums");
    expect(dsg).toContain(":focus-visible");
    expect(dsg).toContain('data-tema="escuro"');
    expect(dsg).toContain("@media (max-width: 360px)");
    expect(dsg).toContain("@media (prefers-reduced-motion: reduce)");
    expect(dsg).toContain("@media print");
    expect(dsg).toMatch(
      /@media print[\s\S]*\.cmp-atalho-capital[\s\S]*display:\s*none/,
    );
  });
});
