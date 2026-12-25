/**
 * CSS isolado + markup/helpers UX das páginas estado/região e do card
 * de município selecionado no mapa.
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";
import {
  CLASSE_MAPA_SELECAO_UX,
  classesPalcoSelecaoMapa,
  temSelecaoMapaAtiva,
} from "./estado-url-mapa";
import { attrsLinkMapaUx, CLASSE_LINK_MAPA_UX } from "./link-mapa";
import {
  CLASSE_INFO_SELECAO_UX,
  prepararInfoSelecaoMapa,
  rotuloMetricaSelecao,
  SELECAO_PADRAO,
} from "./selecao";

afterEach(() => {
  vi.unstubAllGlobals();
});

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("pagina-regiao-ux-moderno.css");
const pagina = ler("pagina-regiao-estado.ts");
const selecao = ler("selecao.ts");
const linkMapa = ler("link-mapa.ts");
const estadoUrl = ler("estado-url-mapa.ts");
const style = ler("style.css");
const main = ler("main.ts");

describe("pagina-regiao-ux-moderno.css (isolamento)", () => {
  it("é importado pelos quatro módulos e não toca style.css / main.ts", () => {
    expect(pagina).toContain('import "./pagina-regiao-ux-moderno.css"');
    expect(selecao).toContain('import "./pagina-regiao-ux-moderno.css"');
    expect(linkMapa).toContain('import "./pagina-regiao-ux-moderno.css"');
    expect(estadoUrl).toContain('import "./pagina-regiao-ux-moderno.css"');
    expect(main).not.toContain("pagina-regiao-ux-moderno");
    expect(style).not.toContain("pagina-regiao-ux-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(pagina).not.toContain('import "./style.css"');
  });

  it("cobre hero/KPIs, painéis, card info, escuro, 360px, motion e print", () => {
    expect(css).toContain(".lug-moderno.lug-pagina-ux");
    expect(css).toContain(".lug-kpis-ux");
    expect(css).toContain("tabular-nums");
    expect(css).toContain("font-feature-settings");
    expect(css).toContain(".lug-painel-ux");
    expect(css).toContain(".lug-painel-sumario");
    expect(css).toContain(".info-selecao-ux");
    expect(css).toContain(".mapa-selecao-ux");
    expect(css).toContain(".mapa-palco .info");
    expect(css).toContain(".info-principal-valor");
    expect(css).toContain(".link-mapa-ux");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toContain("print-color-adjust: exact");
    expect(css).toContain("overflow-x: clip");
  });
});

describe("markup página estado/região (observável)", () => {
  it("marca container e hero com lug-pagina-ux / lug-kpis-ux / painéis UX", () => {
    expect(pagina).toContain(
      'container.classList.add("lug-moderno", "lug-pagina-ux")',
    );
    expect(pagina).toContain(
      'container.classList.toggle("lug-pagina-regiao", lugar.tipo === "regiao")',
    );
    expect(pagina).toContain('class="lug-kpis-ux"');
    expect(pagina).toContain('class="lug-painel lug-painel-ux mun-secao-alvo"');
    expect(pagina).toContain("CLASSE_LINK_MAPA_UX");
    expect(pagina).toContain("htmlKpisTerritorio");
    expect(pagina).toContain("htmlOrientacaoEstado");
    expect(pagina).toContain("htmlOrientacaoRegiao");
  });

  it("print esconde a faixa Explorar junto das ações interativas", () => {
    expect(css).toMatch(
      /@media print[\s\S]*?\.lug-descoberta[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toContain(".lug-descoberta-atalho:focus-visible");
  });

  it("hierarquia de headings: h1 no hero e h2/h3 nas seções", () => {
    expect(pagina).toContain('class="municipio-titulo"');
    expect(pagina).toContain('<h1 class="municipio-titulo">');
    expect(pagina).toContain('class="lug-resumo-titulo"');
    expect(pagina).toContain("<h2>Fontes</h2>");
  });

  it("mun-nav-secoes fica fora do header municipio-cabecalho", () => {
    const fn = pagina.indexOf("function secaoHeroLugar(");
    expect(fn).toBeGreaterThan(-1);
    const bloco = pagina.slice(fn, fn + 2400);
    const fechaHeader = bloco.indexOf("`</header>`");
    const navSecoes = bloco.indexOf("htmlNavSecoesTerritorio");
    expect(fechaHeader).toBeGreaterThan(-1);
    expect(navSecoes).toBeGreaterThan(fechaHeader);
  });
});

describe("contraste AA dos tokens tipográficos", () => {
  it("texto e suave passam AA no claro e no escuro", () => {
    expect(razaoContraste("#1f2328", "#ffffff")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#57606a", "#ffffff")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#e2e8f0", "#0f172a")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste("#a3b1c2", "#0f172a")).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });
});

describe("selecao: card do município selecionado", () => {
  it("prepararInfoSelecaoMapa aplica classe UX e a11y", () => {
    const attrs: Record<string, string> = {};
    const classes: string[] = [];
    prepararInfoSelecaoMapa({
      classList: {
        add(...tokens: string[]) {
          classes.push(...tokens);
        },
      },
      setAttribute(n, v) {
        attrs[n] = v;
      },
      getAttribute(n) {
        return attrs[n] ?? null;
      },
    });
    expect(classes).toContain(CLASSE_INFO_SELECAO_UX);
    expect(attrs.role).toBe("region");
    expect(attrs["aria-label"]).toBe("Município selecionado");
  });

  it("não sobrescreve role/aria-label já definidos", () => {
    const attrs: Record<string, string> = {
      role: "dialog",
      "aria-label": "Prévia",
    };
    prepararInfoSelecaoMapa({
      classList: { add() {} },
      setAttribute(n, v) {
        attrs[n] = v;
      },
      getAttribute(n) {
        return attrs[n] ?? null;
      },
    });
    expect(attrs.role).toBe("dialog");
    expect(attrs["aria-label"]).toBe("Prévia");
  });

  it("rotuloMetricaSelecao cobre as três métricas", () => {
    expect(rotuloMetricaSelecao("total")).toBe("total");
    expect(rotuloMetricaSelecao("por1000")).toBe("por 1.000 hab.");
    expect(rotuloMetricaSelecao("pct")).toBe("% da frota");
  });
});

describe("link-mapa: attrs UX", () => {
  it("attrsLinkMapaUx devolve href e classe padrão", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "" },
    });
    const a = attrsLinkMapaUx();
    expect(a.className).toBe(CLASSE_LINK_MAPA_UX);
    expect(a.href).toBe("/quantos-carros/");
  });

  it("attrsLinkMapaUx aceita classe extra", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "" },
    });
    expect(attrsLinkMapaUx("mun-acao").className).toBe(
      `${CLASSE_LINK_MAPA_UX} mun-acao`,
    );
    expect(attrsLinkMapaUx("  ").className).toBe(CLASSE_LINK_MAPA_UX);
  });
});

describe("estado-url-mapa: seleção ativa no palco", () => {
  it("temSelecaoMapaAtiva detecta foco, tipo, métrica, veículo e dimensão", () => {
    expect(
      temSelecaoMapaAtiva({ selecao: { ...SELECAO_PADRAO }, foco: null }),
    ).toBe(false);
    expect(
      temSelecaoMapaAtiva({
        selecao: { ...SELECAO_PADRAO },
        foco: { tipo: "uf", uf: "SP" },
      }),
    ).toBe(true);
    expect(
      temSelecaoMapaAtiva({
        selecao: { ...SELECAO_PADRAO, tipo: "AUTOMOVEL" },
        foco: null,
      }),
    ).toBe(true);
    expect(
      temSelecaoMapaAtiva({
        selecao: { ...SELECAO_PADRAO, metrica: "por1000" },
        foco: null,
      }),
    ).toBe(true);
    expect(
      temSelecaoMapaAtiva({
        selecao: {
          ...SELECAO_PADRAO,
          veiculo: { marca: "fiat", modelo: null },
        },
        foco: null,
      }),
    ).toBe(true);
    expect(
      temSelecaoMapaAtiva({
        selecao: {
          ...SELECAO_PADRAO,
          dimensao: { dim: "combustivel", valor: "eletrico" },
        },
        foco: null,
      }),
    ).toBe(true);
  });

  it("classesPalcoSelecaoMapa só marca quando há seleção/recorte", () => {
    expect(
      classesPalcoSelecaoMapa({ selecao: { ...SELECAO_PADRAO }, foco: null }),
    ).toBe("");
    expect(
      classesPalcoSelecaoMapa({
        selecao: { ...SELECAO_PADRAO, tipo: "MOTOCICLETA" },
        foco: null,
      }),
    ).toBe(`${CLASSE_MAPA_SELECAO_UX} ${CLASSE_INFO_SELECAO_UX}`);
  });
});
