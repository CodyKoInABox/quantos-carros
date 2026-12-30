/**
 * CSS isolado + divulgação progressiva das dimensões da frota SENATRAN
 * (município / estado / região).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { decodificarDimensoes, soma } from "./dim";
import type { MetaDim, NacionalDim } from "./dim";
import { secaoPerfil } from "./pagina-regiao-estado";
import { lugarEstado } from "./regiao-estado";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("dimensoes-frota-moderno.css");
const visual = ler("dim-visual.ts");
const munDim = ler("municipio-dim.ts");
const lugarSrc = ler("pagina-regiao-estado.ts");
const main = ler("main.ts");
const style = ler("style.css");
const brasilModerno = ler("brasil-moderno.css");
const catModerno = ler("pagina-brasil-cat-moderno.css");

const meta = JSON.parse(ler("../public/data/dim/meta.json")) as MetaDim;
const nac = JSON.parse(ler("../public/data/dim/nacional.json")) as NacionalDim;

describe("dimensoes-frota-moderno.css (import isolado)", () => {
  it("é importado por dim-visual.ts e não toca arquivos proibidos", () => {
    expect(visual).toContain('import "./dimensoes-frota-moderno.css"');
    expect(visual).toContain('import "./dimensoes-moderno.css"');
    expect(visual).toContain('import "./dim-visual-moderno.css"');
    expect(main).not.toContain("dimensoes-frota-moderno");
    expect(style).not.toContain("dimensoes-frota-moderno");
    expect(style).not.toContain("dim-frota-secundarias");
    expect(brasilModerno).not.toContain("dimensoes-frota-moderno");
    expect(catModerno).not.toContain("dimensoes-frota-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre tipografia tabular, contraste, headers e breakpoints 1440/720/360", () => {
    expect(css).toContain(".dim-cidade");
    expect(css).toContain(".dim-anos");
    expect(css).toContain(".lug-perfil");
    expect(css).toContain("tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain('data-rotulo="% da frota"');
    expect(css).toContain('data-rotulo="vs. Brasil"');
    expect(css).toContain('data-rotulo="Quantidade"');
    expect(css).toContain('data-rotulo^="Estado"');
    expect(css).toContain(".mm-subcabecalho");
    expect(css).toContain(".dim-frota-secundarias");
    expect(css).toContain(".barra-trilha");
    expect(css).toContain(".lug-barra-br");
    expect(css).toContain(".dim-topo");
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toContain("@media (min-width: 900px)");
    expect(css).toContain("@media (min-width: 1400px)");
    expect(css).toContain("@media (max-width: 720px)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toContain("@media print");
    expect(css).toContain("overflow-x: clip");
  });

  it("print oculta CSV, mapa, pesquisar e summaries de divulgação", () => {
    expect(css).toMatch(
      /@media print[\s\S]*\.dim-frota-secundarias > summary[\s\S]*display:\s*none/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*a\.dim-explorar[\s\S]*display:\s*none/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.mapa-celula[\s\S]*display:\s*none/,
    );
    expect(css).toMatch(/@media print[\s\S]*\.rm-csv[\s\S]*display:\s*none/);
  });
});

describe("divulgação progressiva: espécie / eixos / restrições", () => {
  it("município recolhe secundárias sob details (mesma planilha)", () => {
    expect(munDim).toContain('class="dim-frota-secundarias"');
    expect(munDim).toContain("<summary>Espécie, eixos e restrições</summary>");
    expect(munDim).toContain('class="dim-frota-secundarias-corpo"');
    expect(munDim).toContain('tabelaDim(c, "especie"');
    expect(munDim).toContain('tabelaDim(c, "eixos"');
    expect(munDim).toContain('tabelaDim(c, "restricao"');
    // Não inventar cruzamento entre planilhas SENATRAN.
    expect(munDim).not.toMatch(/cruzamento|intersect|join.*cor.*combustivel/i);
  });

  it("estado/região: details + dim-topo no ranking e 7 títulos", () => {
    expect(lugarSrc).toContain('class="dim-frota-secundarias"');
    expect(lugarSrc).toContain(
      "<summary>Espécie, eixos e restrições</summary>",
    );
    expect(lugarSrc).toContain("classesLinhaDim");
    expect(lugarSrc).toContain("montar(visiveis, true)");

    const lugar = lugarEstado("SP", { SP: "São Paulo" });
    const local = decodificarDimensoes(meta, nac.ufs.SP!);
    const br = decodificarDimensoes(meta, nac.brasil);
    const frotaLocal = soma(local?.categorias.cor?.values() ?? []);
    const frotaBr = soma(br?.categorias.cor?.values() ?? []);
    const html = secaoPerfil(lugar, meta, local, br, {
      local: frotaLocal,
      br: frotaBr,
    });

    expect(html).toContain('class="dim-frota-secundarias"');
    expect(html).toContain("<summary>Espécie, eixos e restrições</summary>");
    expect(html).toContain('class="dim-frota-secundarias-corpo"');
    expect(html).toContain('class="dim-topo"');

    const secundarias = html.indexOf('class="dim-frota-secundarias"');
    const especie = html.indexOf("<h4>Espécie</h4>");
    const eixos = html.indexOf("<h4>Eixos</h4>");
    const restr = html.indexOf("<h4>Restrições</h4>");
    expect(secundarias).toBeGreaterThan(-1);
    expect(especie).toBeGreaterThan(secundarias);
    expect(eixos).toBeGreaterThan(especie);
    expect(restr).toBeGreaterThan(eixos);

    const titulos = [...html.matchAll(/<h4>([^<]+)<\/h4>/g)].map((m) => m[1]);
    expect(titulos).toEqual([
      "Combustível",
      "Cor",
      "Idade (ano de fabricação)",
      "Potência",
      "Espécie",
      "Eixos",
      "Restrições",
    ]);
  });

  it("não inventa cruzamento entre planilhas SENATRAN no perfil do lugar", () => {
    expect(lugarSrc).toContain(
      "gruposCombustivel(local.categorias.combustivel)",
    );
    expect(lugarSrc).toContain("local: frota.local, br: frota.br");
    expect(lugarSrc).not.toMatch(/cruzar planilhas|cor\s*[×x]\s*potência/i);
  });
});
