/**
 * Polimento visual/a11y de zoom, região e foco do mapa.
 * CSS isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import {
  ROTULO_VER_BRASIL_TODO,
  descreverFoco,
  htmlAvisoFoco,
} from "./foco-mapa";
import {
  ROTULO_AFASTAR,
  ROTULO_APROXIMAR,
  ROTULO_CENTRALIZAR,
  ROTULO_GRUPO_ZOOM,
  htmlControlesZoomMapa,
} from "./mapa-zoom-controles";
import {
  IDS_ZOOM_REGIAO_PRIMARIAS,
  OPCOES_ZOOM_REGIAO,
  ROTULO_GRUPO_ZOOM_REGIAO,
  ROTULO_MAIS_REGIOES,
  ariaLabelZoomRegiao,
  ativoZoomRegiaoNasExtras,
  htmlZoomRegiao,
  partirZoomRegiao,
} from "./mapa-zoom-regiao";

const dir = dirname(fileURLToPath(import.meta.url));
const ler = (arquivo: string) => readFileSync(join(dir, arquivo), "utf8");

const css = ler("mapa-zoom-moderno.css");
const zoomModulo = ler("mapa-zoom-controles.ts");
const regiaoModulo = ler("mapa-zoom-regiao.ts");
const focoModulo = ler("foco-mapa.ts");
const main = ler("main.ts");
const style = ler("style.css");

describe("mapa-zoom-moderno.css (isolamento)", () => {
  it("é importado pelos três módulos e não por style.css / main.ts", () => {
    expect(zoomModulo).toContain('import "./mapa-zoom-moderno.css"');
    expect(regiaoModulo).toContain('import "./mapa-zoom-moderno.css"');
    expect(focoModulo).toContain('import "./mapa-zoom-moderno.css"');
    expect(main).not.toContain("mapa-zoom-moderno");
    expect(style).not.toContain("mapa-zoom-moderno");
  });

  it("zoom: alvos ≥40/44px, focus-visible, escuro, 360px, motion e print", () => {
    expect(css).toContain(".mapa-zoom-controles");
    expect(css).toContain(".mapa-zoom-btn");
    expect(css).toContain(".mapa-zoom-btn--reset");
    expect(css).toMatch(/min-width:\s*40px/);
    expect(css).toMatch(/min-height:\s*40px/);
    expect(css).toMatch(/min-width:\s*44px/);
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(
      /\.mapa-zoom-btn:focus-visible\s*\{[\s\S]*?outline:\s*2px solid/s,
    );
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?\.mapa-zoom-controles/);
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mapa-zoom-controles[\s\S]*?display:\s*none\s*!important/s,
    );
  });

  it("região: divulgação progressiva, ativo nítido e focus-visible", () => {
    expect(css).toContain(".mapa-zoom-regiao-pilula");
    expect(css).toContain(".mapa-zoom-regiao-mais");
    expect(css).toContain(".mapa-zoom-regiao-mais-corpo");
    expect(css).toMatch(
      /\.mapa-zoom-regiao-pilula\[aria-pressed="true"\]\s*\{/s,
    );
    expect(css).toMatch(
      /\.mapa-zoom-regiao-pilula:focus-visible\s*\{[\s\S]*?outline:\s*2px solid/s,
    );
    expect(css).toMatch(
      /\.mapa-zoom-regiao-mais\s*>\s*summary:focus-visible\s*\{/s,
    );
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?\.mapa-zoom-regiao/);
  });

  it("foco: banner com alvos, focus-visible, escuro e print", () => {
    expect(css).toContain(".foco-mapa");
    expect(css).toContain(".foco-mapa-resumo");
    expect(css).toContain(".foco-brasil");
    expect(css).toContain(".foco-fechar");
    expect(css).toMatch(/font-variant-numeric:\s*tabular-nums/);
    expect(css).toMatch(
      /\.foco-mapa\s+\.foco-brasil:focus-visible[\s\S]*?outline:\s*2px solid/s,
    );
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?\.foco-mapa/);
    expect(css).toMatch(
      /@media print[\s\S]*?\.foco-brasil[\s\S]*?display:\s*none\s*!important/s,
    );
  });
});

describe("ARIA / HTML dos controles de zoom", () => {
  it("mantém group + aria-labels e titles em português", () => {
    const html = htmlControlesZoomMapa();
    expect(html).toContain('role="group"');
    expect(html).toContain(`aria-label="${ROTULO_GRUPO_ZOOM}"`);
    expect(html).toContain(`aria-label="${ROTULO_APROXIMAR}"`);
    expect(html).toContain(`aria-label="${ROTULO_AFASTAR}"`);
    expect(html).toContain(`aria-label="${ROTULO_CENTRALIZAR}"`);
    expect(ROTULO_APROXIMAR).toMatch(/aproximar/i);
    expect(ROTULO_AFASTAR).toMatch(/afastar/i);
    expect(ROTULO_CENTRALIZAR.toLowerCase()).toContain("brasil");
  });
});

describe("divulgação progressiva das regiões", () => {
  it("separa primárias e extras sem perder opções", () => {
    const { primarias, extras } = partirZoomRegiao();
    expect(primarias.map((o) => o.id)).toEqual([...IDS_ZOOM_REGIAO_PRIMARIAS]);
    expect(extras.map((o) => o.id)).toEqual(["norte", "centro-oeste"]);
    expect(primarias.length + extras.length).toBe(OPCOES_ZOOM_REGIAO.length);
  });

  it("htmlZoomRegiao expõe details e aria-labels claros", () => {
    const html = htmlZoomRegiao("sudeste");
    expect(html).toContain(`aria-label="${ROTULO_GRUPO_ZOOM_REGIAO}"`);
    expect(html).toContain("<details");
    expect(html).toContain(`class="mapa-zoom-regiao-mais"`);
    expect(html).toContain(ROTULO_MAIS_REGIOES);
    expect(html).toContain('data-zoom-regiao="sudeste"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain(
      `aria-label="${ariaLabelZoomRegiao(OPCOES_ZOOM_REGIAO[0]!)}"`,
    );
    expect(html).not.toMatch(/<details[^>]*\sopen/);
  });

  it("abre details quando o ativo está nas extras", () => {
    expect(
      ativoZoomRegiaoNasExtras("norte", [
        OPCOES_ZOOM_REGIAO.find((o) => o.id === "norte")!,
      ]),
    ).toBe(true);
    const html = htmlZoomRegiao("norte");
    expect(html).toMatch(/<details class="mapa-zoom-regiao-mais" open>/);
    expect(html).toMatch(/data-zoom-regiao="norte"[^>]*aria-pressed="true"/);
  });
});

describe("htmlAvisoFoco / a11y do banner", () => {
  const municipios = {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 1 },
  };
  const ufs = { SP: "São Paulo" };

  it("expõe rótulos em português e escapa HTML", () => {
    const d = descreverFoco(
      { tipo: "municipio", codigo: "3550308" },
      municipios,
      ufs,
    );
    const html = htmlAvisoFoco(d, "1.000 veículos · <script>x</script>");
    expect(html).toContain("São Paulo (SP)");
    expect(html).toContain("foco-mapa-resumo");
    expect(html).toContain("foco-mapa-abrir");
    expect(html).toContain(`aria-label="${ROTULO_VER_BRASIL_TODO}"`);
    expect(html).toContain(`>${ROTULO_VER_BRASIL_TODO}</button>`);
    expect(html).toContain("foco-fechar");
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("<script>x</script>");
    expect(ROTULO_VER_BRASIL_TODO.toLowerCase()).toContain("brasil");
  });
});
