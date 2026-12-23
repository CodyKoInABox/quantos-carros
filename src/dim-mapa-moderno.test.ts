/**
 * CSS dedicado dim-mapa-moderno + helpers de chips/seletores/status.
 * Isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";
import type { MetaDim } from "./dados-dim";
import {
  categoriasDoMapa,
  dimensoesDoMapa,
  htmlChipsCategoriaMapa,
  htmlChipsDimensaoMapa,
  htmlOpcoesSelectCategoria,
  htmlOpcoesSelectDimensao,
  htmlStatusFiltroDimMapa,
  LIMITE_CHIPS_DIM_MAPA,
  partirCategoriasDimMapa,
} from "./dim-mapa";
import { htmlStatusCamadaAtiva, tituloDaLegenda } from "./camada";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("dim-mapa-moderno.css");
const dimMapaSrc = ler("dim-mapa.ts");
const dimSrc = ler("dim.ts");
const camadaSrc = ler("camada.ts");
const style = ler("style.css");
const main = ler("main.ts");

const meta = JSON.parse(
  readFileSync(
    new URL("../public/data/dim/meta.json", import.meta.url),
    "utf8",
  ),
) as MetaDim;

describe("dim-mapa-moderno.css (isolamento)", () => {
  it("é importado por dim-mapa / dim / camada e não toca style/main", () => {
    expect(dimMapaSrc).toContain('import "./dim-mapa-moderno.css"');
    expect(dimSrc).toContain('import "./dim-mapa-moderno.css"');
    expect(camadaSrc).toContain('import "./dim-mapa-moderno.css"');
    expect(main).not.toContain("dim-mapa-moderno");
    expect(style).not.toContain("dim-mapa-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre chips, status, foco, 360px, escuro, print e motion", () => {
    expect(css).toContain(".dim-mapa-chips");
    expect(css).toContain(".dim-mapa-chip");
    expect(css).toContain(".dim-mapa-mais");
    expect(css).toContain(".filtro-ativo");
    expect(css).toContain("#dimensao");
    expect(css).toContain("#dimensao-valor");
    expect(css).toContain(".mais-filtros");
    expect(css).toContain(".barra-mapa-flutuante");
    expect(css).toContain("tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?overflow-x:\s*clip/s,
    );
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mais-filtros[\s\S]*?display:\s*none\s*!important/s,
    );
    expect(css).toContain("min-height: 2.5rem");
    expect(css).toContain("@media (forced-colors: active)");
  });
});

describe("contraste AA dos tokens usados nos chips/status", () => {
  const claro = { texto: "#0f172a", fundo: "#ffffff", link: "#0969da" };
  const escuro = { texto: "#f1f5f9", fundo: "#0b1120", link: "#60a5fa" };

  it("texto × fundo ≥ 4,5:1 no claro e no escuro", () => {
    expect(razaoContraste(claro.texto, claro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.texto, escuro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });

  it("link × fundo claro ≥ 4,5:1", () => {
    expect(razaoContraste(claro.link, claro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });
});

describe("dimensoesDoMapa / categoriasDoMapa (slugs reais)", () => {
  it("segue meta.mapa sem inventar dimensões", () => {
    const dims = dimensoesDoMapa(meta);
    expect(dims.map((d) => d.dim)).toEqual(meta.mapa);
    expect(dims.map((d) => d.dim)).toEqual([
      "cor",
      "combustivel",
      "potencia",
      "especie",
      "eixos",
      "restricao",
    ]);
    for (const d of dims) {
      expect(meta.dimensoes[d.dim]?.nome).toBe(d.nome);
      expect(meta.dimensoes[d.dim]?.categorias?.length).toBeGreaterThan(0);
    }
  });

  it("categorias usam só slugs oficiais e omitem sem-restricao", () => {
    const cores = categoriasDoMapa(meta, "cor");
    const oficiais = new Set(
      (meta.dimensoes.cor?.categorias ?? []).map((c) => c.slug),
    );
    expect(cores.length).toBeGreaterThan(0);
    for (const c of cores) expect(oficiais.has(c.slug)).toBe(true);

    const restricoes = categoriasDoMapa(meta, "restricao");
    expect(restricoes.every((c) => c.slug !== "sem-restricao")).toBe(true);
    expect(categoriasDoMapa(meta, "ano_fabricacao")).toEqual([]);
    expect(categoriasDoMapa(meta, "inventada")).toEqual([]);
  });
});

describe("chips e divulgação progressiva (renderização / a11y)", () => {
  it("monta chips de dimensão com aria-pressed e data-dim", () => {
    const html = htmlChipsDimensaoMapa(meta, "combustivel");
    expect(html).toContain('class="dim-mapa-chips dim-mapa-chips--dimensoes"');
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Dimensão da frota no mapa"');
    expect(html).toContain('data-dim="combustivel"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Combustível");
    expect(html).toContain("Cor");
    expect(html).not.toMatch(/cruzamento|intersect/i);
  });

  it("parte categorias e coloca o resto em details", () => {
    expect(LIMITE_CHIPS_DIM_MAPA).toBe(8);
    const cats = categoriasDoMapa(meta, "combustivel");
    expect(cats.length).toBeGreaterThan(LIMITE_CHIPS_DIM_MAPA);
    const { visiveis, resto } = partirCategoriasDimMapa(cats);
    expect(visiveis).toHaveLength(8);
    expect(resto.length).toBe(cats.length - 8);

    const html = htmlChipsCategoriaMapa(meta, "combustivel", "eletrico");
    expect(html).toContain('data-valor="eletrico"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('class="dim-mapa-mais"');
    expect(html).toContain(`<summary>Ver todas (${cats.length})</summary>`);
    expect(html).toContain("dim-mapa-mais-corpo");
  });

  it("dimensão curta não abre details", () => {
    const cats = categoriasDoMapa(meta, "especie");
    expect(cats.length).toBeLessThanOrEqual(LIMITE_CHIPS_DIM_MAPA);
    const html = htmlChipsCategoriaMapa(meta, "especie", "carga");
    expect(html).not.toContain("dim-mapa-mais");
    expect(html).toContain('data-valor="carga"');
  });

  it("escapa HTML nos rótulos e no status", () => {
    const fake = {
      mapa: ["x"],
      dimensoes: {
        x: {
          nome: "<img src=x onerror=alert(1)>",
          fonte: "x",
          codificacao: "densa" as const,
          categorias: [{ slug: "a", rotulo: "<b>y</b>" }],
        },
      },
    };
    const chips = htmlChipsDimensaoMapa(fake, null);
    expect(chips).not.toContain("<img");
    expect(chips).toContain("&lt;img");
    expect(htmlStatusFiltroDimMapa("Cor: <script>")).toContain(
      "Cor: &lt;script&gt;",
    );
    expect(htmlStatusFiltroDimMapa("Cor: vermelha")).toContain('role="status"');
    expect(htmlStatusFiltroDimMapa("Cor: vermelha")).toContain("Limpar filtro");
  });
});

describe("selects de dimensão/categoria", () => {
  it("gera options alinhadas ao meta.json", () => {
    const dims = htmlOpcoesSelectDimensao(meta);
    expect(dims).toContain('<option value="">Escolha…</option>');
    expect(dims).toContain('<option value="cor">Cor</option>');
    expect(dims).toContain('<option value="potencia">Potência</option>');
    expect(dims).not.toContain("ano_fabricacao");

    const vals = htmlOpcoesSelectCategoria(meta, "cor");
    expect(vals).toContain('<option value="vermelha">Vermelha</option>');
    expect(vals).toContain('<option value="branca">Branca</option>');
    expect(htmlOpcoesSelectCategoria(meta, "restricao")).not.toContain(
      "sem-restricao",
    );
  });
});

describe("htmlStatusCamadaAtiva / legenda", () => {
  it("monta status com limpar e link opcional", () => {
    const comPagina = htmlStatusCamadaAtiva({
      nome: "Chevrolet Onix",
      pagina: "#/marca/chevrolet/onix",
    });
    expect(comPagina).toContain("Mostrando <strong>Chevrolet Onix</strong>");
    expect(comPagina).toContain('href="#/marca/chevrolet/onix"');
    expect(comPagina).toContain("Limpar filtro");
    expect(comPagina).toContain('role="status"');

    const soNome = htmlStatusCamadaAtiva(
      { nome: "Combustível: Elétrico", pagina: null },
      { limpar: false },
    );
    expect(soNome).toContain("Combustível: Elétrico");
    expect(soNome).not.toContain("Limpar filtro");
    expect(soNome).not.toContain("ver página");
  });

  it("título da legenda permanece tabular-friendly por métrica", () => {
    const c = {
      nome: "Diesel",
      titulo: "Combustível: Diesel",
      base: new Map(),
      pagina: null,
    };
    expect(tituloDaLegenda(c, "total")).toBe("Combustível: Diesel");
    expect(tituloDaLegenda(c, "pct")).toBe("Combustível: Diesel (% da frota)");
    expect(tituloDaLegenda(c, "por1000")).toBe(
      "Combustível: Diesel por 1.000 habitantes",
    );
  });
});
