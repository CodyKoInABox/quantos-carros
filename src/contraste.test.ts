import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  CONTRASTE_AA_NORMAL,
  PARES_CONTRASTE_AA,
  luminanciaRelativa,
  normalizarHex,
  razaoContraste,
} from "./contraste";

describe("contraste WCAG", () => {
  it("normaliza #rgb e rejeita inválidos", () => {
    expect(normalizarHex("#abc")).toBe("#aabbcc");
    expect(normalizarHex("#A1B2C3")).toBe("#a1b2c3");
    expect(normalizarHex("vermelho")).toBeNull();
  });

  it("calcula luminância e razão conhecidas", () => {
    expect(luminanciaRelativa("#ffffff")).toBeCloseTo(1, 5);
    expect(luminanciaRelativa("#000000")).toBeCloseTo(0, 5);
    expect(razaoContraste("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(razaoContraste("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    expect(razaoContraste("x", "#fff")).toBeNull();
  });

  it("todos os pares da paleta passam o limiar declarado", () => {
    for (const par of PARES_CONTRASTE_AA) {
      const r = razaoContraste(par.frente, par.fundo);
      expect(r, par.id).not.toBeNull();
      expect(r!, par.id).toBeGreaterThanOrEqual(par.minimo);
    }
  });

  it("inclui pares AA de #/sobre (selos e hints claro/escuro)", () => {
    const ids = [
      "claro-sobre-selo",
      "claro-sobre-hint",
      "escuro-sobre-selo",
      "escuro-sobre-hint",
    ];
    for (const id of ids) {
      expect(
        PARES_CONTRASTE_AA.some((p) => p.id === id),
        id,
      ).toBe(true);
    }
    const fonte = readFileSync(
      new URL("./contraste.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).toContain('import "./sobre-a11y-ux-moderno.css"');
  });

  it("style.css usa as cores AA auditadas para texto suave e apagado", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    // Tema claro: apagado reforçado para >= 4,5:1 no branco e na superfície.
    expect(css).toMatch(/--cor-apagado:\s*#656d76;/);
    expect(css).toMatch(/--cor-texto-suave:\s*#57606a;/);
    // Tema escuro (bloco data-tema="escuro").
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?--cor-apagado:\s*#94a3b8;/);
    expect(css).toMatch(
      /data-tema="escuro"[\s\S]*?--cor-texto-suave:\s*#a3b1c2;/,
    );
    // Pódio do ranking territorial (claro).
    expect(css).toMatch(/--rm-podio-1-bg:\s*#fef3c7;/);
    expect(css).toMatch(/--rm-podio-1-fg:\s*#78350f;/);
    expect(css).toMatch(/--rm-podio-2-bg:\s*#e5e7eb;/);
    expect(css).toMatch(/--rm-podio-2-fg:\s*#1f2937;/);
    expect(css).toMatch(/--rm-podio-3-bg:\s*#ffedd5;/);
    expect(css).toMatch(/--rm-podio-3-fg:\s*#9a3412;/);
    // Limiar documentado no módulo.
    expect(CONTRASTE_AA_NORMAL).toBe(4.5);
  });

  it("CSS usa tokens AA nos estados ativos que falhavam no tema escuro", () => {
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const ds = readFileSync(
      new URL("./design-system.css", import.meta.url),
      "utf8",
    );
    expect(css).toMatch(
      /\.presets-mapa-grupo\[aria-pressed="true"\][\s\S]*?color:\s*var\(--cor-link\)/,
    );
    // style.css ainda documenta o pill legado; design-system.css neutraliza
    // para o mesmo estilo dos demais itens (ativo só com aria-current).
    expect(css).toMatch(
      /\.nav-topo a\.nav-pesquisa \{\s*color:\s*var\(--cor-link\)/,
    );
    expect(ds).toMatch(
      /\.nav-topo a\.nav-pesquisa(?::visited)?[^{]*\{[^}]*color:\s*var\(--cor-texto-suave\)/,
    );
    expect(css).toMatch(
      /\.nav-topo a\.nav-pesquisa\[aria-current="page"\] \{\s*color:\s*var\(--cor-texto\)/,
    );
    expect(css).toMatch(
      /\.lug-pilula\.atual \{[\s\S]*?background:\s*var\(--cor-acento\)/,
    );
    expect(css).toMatch(/--composicao-pais-brasil:\s*#117733;/);
    expect(css).toMatch(/--composicao-pais-japao:\s*#aaaa00;/);
    expect(css).toMatch(/--composicao-pais-coreia-do-sul:\s*#aa4499;/);
    expect(css).toMatch(/\.composicao-ponto--pais-brasil/);
    expect(css).toMatch(/\.composicao-ponto--pais-japao/);
    expect(css).toMatch(/\.composicao-ponto--pais-coreia-do-sul/);
  });

  it("busca global no mobile não corta a tag UF com ellipsis", () => {
    const css = readFileSync(
      new URL("./busca-global-ui.css", import.meta.url),
      "utf8",
    );
    const estilo = readFileSync(
      new URL("./style.css", import.meta.url),
      "utf8",
    );
    // Regra mobile (após o comentário que documenta o bug antigo max-width:40%).
    expect(css).toMatch(
      /\.busca-global-item-detalhe \{\s*max-width:\s*none;\s*overflow:\s*visible;/,
    );
    expect(css).toMatch(/\.busca-global-item-lado \{\s*flex-shrink:\s*0;\s*\}/);
    expect(estilo).toMatch(/\.tema-botao \{[\s\S]*?width:\s*44px;/);
  });

  it("mark da busca global usa tokens AA em claro e escuro", () => {
    const estilo = readFileSync(
      new URL("./style.css", import.meta.url),
      "utf8",
    );
    const css = readFileSync(
      new URL("./busca-global-ui.css", import.meta.url),
      "utf8",
    );
    expect(estilo).toMatch(/--cor-mark-bg:\s*#fef3c7;/);
    expect(estilo).toMatch(/--cor-mark-fg:\s*#78350f;/);
    expect(estilo).toMatch(
      /data-tema="escuro"[\s\S]*?--cor-mark-bg:\s*#92400e;/,
    );
    expect(estilo).toMatch(
      /data-tema="escuro"[\s\S]*?--cor-mark-fg:\s*#fef3c7;/,
    );
    expect(css).toMatch(
      /\.busca-global-item-titulo mark \{[\s\S]*?background:\s*var\(--(?:cor-mark-bg|bg-ui-mark-bg)\)/,
    );
    expect(css).toMatch(/\.busca-global-input \{[\s\S]*?font-size:\s*16px;/);
    expect(css).toMatch(
      /\.busca-global-limpar-recentes \{[\s\S]*?min-height:\s*44px;/,
    );
  });

  it("controles do mapa têm grupos visuais principais / refinar / ações", () => {
    const html = readFileSync(
      new URL("../index.html", import.meta.url),
      "utf8",
    );
    expect(html).toContain('class="controles-principais"');
    expect(html).toContain('class="controles-refinar"');
    expect(html).toContain('class="controles-acoes"');
    expect(html).toContain('aria-label="Visualização do mapa"');
    expect(html).toContain('aria-label="Filtrar frota"');
    expect(html).toContain('aria-label="Ações do mapa"');
    expect(html).toContain(">Área</span>");
    expect(html).toContain('aria-label="Área do mapa"');
    expect(html).toContain(">Outras características</summary>");
    expect(html).toContain(">Categoria</span>");
    expect(html).toContain(">Opção</span>");
  });
});
