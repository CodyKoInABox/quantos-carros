/**
 * Célula de marca limpa em `#/exclusivos`: link principal + atalhos
 * sob divulgação progressiva; carros e motos separados; CSS isolado.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  LIMIAR_RARIDADE,
  tipoExclusivoDaCategoria,
  type MarcaExclusiva,
} from "./exclusivos";
import { htmlCelulaMarcaExclusiva } from "./pagina-exclusivos";

(globalThis as { window?: unknown }).window ??= {
  location: { pathname: "/quantos-carros/", search: "", hash: "#/exclusivos" },
};

const pagina = readFileSync(
  new URL("./pagina-exclusivos.ts", import.meta.url),
  "utf8",
);
const css = readFileSync(
  new URL("./exclusivos-celula-moderno.css", import.meta.url),
  "utf8",
);

function marcaStub(
  parcial: Partial<MarcaExclusiva> &
    Pick<MarcaExclusiva, "slug" | "nome" | "total" | "categoria">,
): MarcaExclusiva {
  return {
    slug: parcial.slug,
    nome: parcial.nome,
    total: parcial.total,
    categoria: parcial.categoria,
    origem: parcial.origem ?? "Itália",
    raridade: parcial.raridade ?? parcial.total < LIMIAR_RARIDADE,
    qtdModelos: parcial.qtdModelos ?? 1,
    topModelos: parcial.topModelos ?? [],
    qtdCidades: parcial.qtdCidades,
    qtdUfs: parcial.qtdUfs,
    totalLocal: parcial.totalLocal,
  };
}

describe("CSS dedicado da célula de marca (#/exclusivos)", () => {
  it("página importa exclusivos-celula-moderno.css e não toca style.css/main.ts", () => {
    expect(pagina).toContain('import "./exclusivos-celula-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    expect(pagina).not.toContain('import "./main.ts"');
    expect(css).toContain(".exc-celula-marca");
    expect(css).toContain(".exc-celula-marca-principal");
    expect(css).toContain(".exc-celula-marca-mais");
    expect(css).toContain(".exc-celula-marca-mais-resumo");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toMatch(
      /@media print[\s\S]*\.exc-celula-marca-mais-resumo[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.exc-celula-marca \.exc-acoes[\s\S]*display:\s*none\s*!important/,
    );
  });
});

describe("htmlCelulaMarcaExclusiva — renderização limpa", () => {
  const ferrari = marcaStub({
    slug: "ferrari",
    nome: "Ferrari",
    total: 4,
    categoria: "superesportivos",
    qtdCidades: 3,
    qtdUfs: 2,
    topModelos: [
      { nome: "488 GTB", slug: "488-gtb", total: 2 },
      { nome: "F8 Tributo", slug: "f8-tributo", total: 1 },
    ],
  });

  const ducati = marcaStub({
    slug: "ducati",
    nome: "Ducati",
    total: 8,
    categoria: "motos-exclusivas",
    topModelos: [{ nome: "Panigale V4", slug: "panigale-v4", total: 5 }],
  });

  it("link principal único; atalhos sob details; sem Ver marca duplicado", () => {
    const html = htmlCelulaMarcaExclusiva(ferrari, false);
    expect(html).toContain('class="exc-celula-marca"');
    expect(html).toContain('class="exc-nome-link"');
    expect(html).toContain("#/marca/ferrari");
    expect(html).toContain(">Ferrari</a>");
    expect(html).toContain('<details class="exc-celula-marca-mais">');
    expect(html).toContain("Modelos e mapa");
    expect(html).toContain('class="exc-modelo-link"');
    expect(html).toContain("#/modelo/ferrari/488-gtb");
    expect(html).toContain('class="exc-celula-marca-mapa"');
    expect(html).toContain(">Ver no mapa</a>");
    expect(html).not.toContain(">Ver marca</a>");
    // Um único link de marca (o nome); sem segundo “Ver marca”.
    expect(html.match(/#\/marca\/ferrari/g)?.length).toBe(1);
  });

  it("respeita ?com_modelo= no href da marca (0 desliga; 1 liga)", () => {
    const sem = htmlCelulaMarcaExclusiva(ferrari, false);
    const com = htmlCelulaMarcaExclusiva(ferrari, true);
    // Marca liga o filtro por padrão; comModelo=false propaga override ?com_modelo=0.
    expect(sem).toContain('href="#/marca/ferrari?com_modelo=0"');
    expect(com).toContain("com_modelo=1");
    expect(com).toMatch(/href="[^"]*marca\/ferrari[^"]*com_modelo=1/);
  });

  it("sem topModelos: resumo só Ver no mapa; selos geo compactos", () => {
    const limpa = marcaStub({
      slug: "bugatti",
      nome: "Bugatti",
      total: 1,
      categoria: "superesportivos",
      qtdCidades: 1,
      qtdUfs: 1,
      totalLocal: 1,
      topModelos: [],
    });
    const html = htmlCelulaMarcaExclusiva(limpa, false);
    expect(html).toContain(">Ver no mapa</summary>");
    expect(html).not.toContain("Modelos e mapa");
    expect(html).not.toContain("exc-modelos");
    expect(html).toContain("exc-celula-marca-selos");
    expect(html).toContain("exc-badge-geo");
    expect(html).toContain("nesta cidade");
  });

  it("preserva separação estrita carros vs. motos nos links e categorias", () => {
    expect(tipoExclusivoDaCategoria(ferrari.categoria)).toBe("carros");
    expect(tipoExclusivoDaCategoria(ducati.categoria)).toBe("motos");

    const htmlCarro = htmlCelulaMarcaExclusiva(ferrari, true);
    const htmlMoto = htmlCelulaMarcaExclusiva(ducati, true);

    expect(htmlCarro).toContain("#/marca/ferrari");
    expect(htmlCarro).toContain("#/modelo/ferrari/");
    expect(htmlCarro).not.toContain("ducati");
    expect(htmlCarro).not.toContain("Panigale");

    expect(htmlMoto).toContain("#/marca/ducati");
    expect(htmlMoto).toContain("#/modelo/ducati/panigale-v4");
    expect(htmlMoto).not.toContain("ferrari");
    expect(htmlMoto).not.toContain("488");

    // Mesma estrutura limpa nas duas abas.
    expect(htmlCarro).toContain("exc-celula-marca-mais");
    expect(htmlMoto).toContain("exc-celula-marca-mais");
    expect(htmlCarro).not.toContain(">Ver marca</a>");
    expect(htmlMoto).not.toContain(">Ver marca</a>");
  });

  it("linhaMarcaExclusiva usa a célula moderna", () => {
    expect(pagina).toContain("htmlCelulaMarcaExclusiva(marca, comModelo)");
    expect(pagina).toContain('class="exc-celula-marca"');
  });
});
