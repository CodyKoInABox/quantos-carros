/**
 * CSS isolado exclusivos-controles-moderno: filtros, painel, geo e sorteio —
 * renderização, separação carros/motos, exclusão de "Sem modelo informado",
 * a11y e isolamento de style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";
import {
  botaoLimparFiltrosExclusivos,
  chipsFiltrosAtivosExclusivosHtml,
  htmlSelectOrdemToolbarExclusivos,
  limparFiltrosExclusivosPreservandoAba,
} from "./exclusivos-filtros";
import {
  botaoCidadeAleatoriaExclusivos,
  botaoEstadoAleatorioExclusivos,
  botaoSortearDueloCidadesExclusivos,
  botaoSortearDueloEstadosExclusivos,
} from "./exclusivos-geo";
import { htmlPainelModeloExclusivo } from "./exclusivos-painel";
import {
  botaoSortearExclusivoListagem,
  poolSorteioExclusivoListagem,
  rotuloBotaoSortearExclusivoListagem,
  sortearExclusivoListagem,
} from "./exclusivos-sorteio";
import {
  ESTADO_EXCLUSIVOS_PADRAO,
  ORDEM_EXCLUSIVOS_PADRAO,
  modeloGenerico,
  tipoExclusivoDaCategoria,
  type EstadoExclusivos,
  type ModeloParaSorteioExclusivos,
} from "./exclusivos";
import type { PegadaExclusivo } from "./exclusivos-detalhe";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("exclusivos-controles-moderno.css");
const filtrosMod = ler("exclusivos-filtros.ts");
const painelMod = ler("exclusivos-painel.ts");
const geoMod = ler("exclusivos-geo.ts");
const sorteioMod = ler("exclusivos-sorteio.ts");
const style = ler("style.css");
const main = ler("main.ts");

function estado(parcial: Partial<EstadoExclusivos> = {}): EstadoExclusivos {
  return {
    ...ESTADO_EXCLUSIVOS_PADRAO,
    ordem: { ...ORDEM_EXCLUSIVOS_PADRAO },
    ...parcial,
  };
}

function modelo(
  parcial: Partial<ModeloParaSorteioExclusivos> &
    Pick<
      ModeloParaSorteioExclusivos,
      "marcaSlug" | "modeloSlug" | "modeloNome"
    >,
): ModeloParaSorteioExclusivos {
  return { total: parcial.total ?? 10, ...parcial };
}

const pegadaVazia: PegadaExclusivo = {
  total: 4,
  qtdCidades: 2,
  qtdUfs: 1,
  qtdRegioes: 1,
  pctCidadeLider: 0.75,
  pctUfLider: 1,
  pctTop3Ufs: 1,
  cidadeLider: {
    codigo: "3550308",
    nome: "São Paulo",
    uf: "SP",
    populacao: 100_000,
    total: 3,
    por100Mil: 3,
    pct: 0.75,
  },
  ufLider: {
    uf: "SP",
    nome: "São Paulo",
    populacao: 100_000,
    total: 4,
    por100Mil: 4,
    pct: 1,
  },
  cidades: [
    {
      codigo: "3550308",
      nome: "São Paulo",
      uf: "SP",
      populacao: 100_000,
      total: 3,
      por100Mil: 3,
      pct: 0.75,
    },
    {
      codigo: "3500105",
      nome: "Adamantina",
      uf: "SP",
      populacao: 25_000,
      total: 1,
      por100Mil: 4,
      pct: 0.25,
    },
  ],
  estados: [
    {
      uf: "SP",
      nome: "São Paulo",
      populacao: 100_000,
      total: 4,
      por100Mil: 4,
      pct: 1,
    },
  ],
  regioes: [
    {
      slug: "sudeste",
      nome: "Sudeste",
      total: 4,
      populacao: 100_000,
      por100Mil: 4,
      pct: 1,
    },
  ],
};

describe("exclusivos-controles-moderno.css (isolamento)", () => {
  it("é importado pelos 4 módulos e não toca style.css / main.ts", () => {
    expect(filtrosMod).toContain('import "./exclusivos-controles-moderno.css"');
    expect(painelMod).toContain('import "./exclusivos-controles-moderno.css"');
    expect(geoMod).toContain('import "./exclusivos-controles-moderno.css"');
    expect(sorteioMod).toContain('import "./exclusivos-controles-moderno.css"');
    expect(filtrosMod).not.toContain('import "./style.css"');
    expect(painelMod).not.toContain('import "./style.css"');
    expect(geoMod).not.toContain('import "./style.css"');
    expect(sorteioMod).not.toContain('import "./style.css"');
    expect(main).not.toContain("exclusivos-controles-moderno");
    expect(style).not.toContain("exclusivos-controles-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre filtros, painel, geo, sorteio, tabular-nums, foco, 360px, escuro, motion e print", () => {
    expect(css).toContain(".exc-ctrl-ordem");
    expect(css).toContain(".exc-ctrl-chips");
    expect(css).toContain(".exc-ctrl-limpar");
    expect(css).toContain(".exc-ctrl-resumo");
    expect(css).toContain(".exc-ctrl-geo");
    expect(css).toContain(".exc-ctrl-geo-acao");
    expect(css).toContain(".exc-ctrl-sortear");
    expect(css).toContain(".exc-sortear-exclusivo");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain('font-feature-settings: "tnum" 1');
    expect(css).toContain(":focus-visible");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(/64rem/);
    expect(css).toMatch(
      /@media \(min-width:\s*40rem\)[\s\S]*\.exc-toolbar-ordem\.exc-ctrl-ordem/,
    );
  });

  it("esconde controles secundários na impressão", () => {
    const print = css.slice(css.indexOf("@media print"));
    expect(print).toContain(".exc-ctrl-chips");
    expect(print).toContain(".exc-ctrl-sortear");
    expect(print).toContain(".exc-ctrl-geo-acao");
    expect(print).toContain("[data-exc-sorteios]");
    expect(print).toContain("display: none !important");
  });
});

describe("contraste AA dos tokens dos controles", () => {
  const claro = {
    texto: "#1f2328",
    suave: "#57606a",
    apagado: "#656d76",
    fundo: "#ffffff",
  };
  const escuro = {
    texto: "#e6edf3",
    suave: "#8b949e",
    apagado: "#8b949e",
    fundo: "#0d1117",
  };

  it("texto, suave e apagado ≥ 4,5:1 no claro e no escuro", () => {
    expect(razaoContraste(claro.texto, claro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(claro.suave, claro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(claro.apagado, claro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.texto, escuro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.suave, escuro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
    expect(razaoContraste(escuro.apagado, escuro.fundo)).toBeGreaterThanOrEqual(
      CONTRASTE_AA_NORMAL,
    );
  });
});

describe("renderização — filtros com divulgação progressiva", () => {
  it("select e chips trazem classes exc-ctrl e aria", () => {
    const select = htmlSelectOrdemToolbarExclusivos(ORDEM_EXCLUSIVOS_PADRAO);
    expect(select).toContain("exc-ctrl-ordem");
    expect(select).toContain('aria-label="Ordenar marcas"');
    expect(select).toContain('for="exc-ordem"');

    const chips = chipsFiltrosAtivosExclusivosHtml(
      estado({ busca: "ferrari" }),
      {
        nomeCidade: null,
        ufCidade: null,
        nomeRegiao: null,
      },
    );
    expect(chips).toContain("exc-ctrl-chips");
    expect(chips).toContain('aria-label="Filtros ativos"');
    expect(chips).toContain("exc-ctrl-limpar");
    expect(chips).toContain('data-exc-remover="busca"');
    expect(botaoLimparFiltrosExclusivos()).toContain("exc-ctrl-limpar");
  });

  it("limpar preserva aba carros vs motos (nunca mistura)", () => {
    const limpoMotos = limparFiltrosExclusivosPreservandoAba(
      estado({
        categoria: "motos-exclusivas",
        busca: "ducati",
        uf: "SP",
      }),
    );
    expect(limpoMotos.categoria).toBe("motos-exclusivas");
    expect(limpoMotos.busca).toBe("");
    expect(tipoExclusivoDaCategoria(limpoMotos.categoria)).toBe("motos");

    const limpoCarros = limparFiltrosExclusivosPreservandoAba(
      estado({ categoria: "superesportivos", busca: "ferrari" }),
    );
    expect(tipoExclusivoDaCategoria(limpoCarros.categoria)).toBe("carros");
    expect(limpoCarros.categoria).not.toBe("motos-exclusivas");
  });
});

describe("renderização — painel com tabular-nums e divulgação progressiva", () => {
  it("KPIs essenciais visíveis; percentuais sob demanda; selo carros≠motos", () => {
    const carros = htmlPainelModeloExclusivo({
      marcaSlug: "ferrari",
      marcaNome: "Ferrari",
      modeloSlug: "488-gtb",
      modeloNome: "488 GTB",
      total: 4,
      comModelo: true,
      tipo: "carros",
      pegada: pegadaVazia,
      bloco: null,
    });
    expect(carros).toContain('data-exc-tipo="carros"');
    expect(carros).toContain("Carro exclusivo");
    expect(carros).not.toContain("Moto exclusiva");
    expect(carros).toContain("exc-ctrl-resumo");
    expect(carros).toContain("exc-ctrl-total");
    expect(carros).toContain("Municípios");
    expect(carros).toContain("Cidade líder");
    expect(carros).toContain("Concentração percentual");
    expect(carros).toContain("% na cidade líder");
    // Divulgação progressiva: percentuais dentro de <details>
    const idxPct = carros.indexOf("Concentração percentual");
    const idxDetails = carros.lastIndexOf("<details", idxPct);
    expect(idxDetails).toBeGreaterThan(-1);
    expect(idxDetails).toBeLessThan(idxPct);

    const motos = htmlPainelModeloExclusivo({
      marcaSlug: "ducati",
      marcaNome: "Ducati",
      modeloSlug: "panigale",
      modeloNome: "Panigale V4",
      total: 4,
      comModelo: true,
      tipo: "motos",
      pegada: pegadaVazia,
      bloco: null,
    });
    expect(motos).toContain('data-exc-tipo="motos"');
    expect(motos).toContain("Moto exclusiva");
    expect(motos).not.toContain("Carro exclusivo");

    // Links territoriais no painel abrem a sub-rota temática de exclusivos.
    for (const html of [carros, motos]) {
      expect(html).toContain('href="#/municipio/3550308-sao-paulo/exclusivos"');
      expect(html).toContain(
        'href="#/municipio/3500105-adamantina/exclusivos"',
      );
      expect(html).not.toContain('href="#/municipio/3550308-sao-paulo"');
      expect(html).not.toContain('href="#/municipio/3500105-adamantina"');
      // Links <a> de estado/região (não data-cartouf-href do cartograma).
      expect(html).toMatch(/<a\b[^>]*\bhref="#\/estado\/SP\/exclusivos"/);
      expect(html).not.toMatch(/<a\b[^>]*\bhref="#\/estado\/SP"/);
      expect(html).toMatch(/<a\b[^>]*\bhref="#\/regiao\/sudeste\/exclusivos"/);
      expect(html).not.toMatch(/<a\b[^>]*\bhref="#\/regiao\/sudeste"/);
    }
  });

  it("concentração minúscula positiva vira < 0,1% (zero real permanece 0,0%)", () => {
    const minuscula: PegadaExclusivo = {
      ...pegadaVazia,
      pctCidadeLider: 0.0004,
      pctTop3Ufs: 0.00004,
      cidades: pegadaVazia.cidades.map((c) => ({ ...c, pct: 0.0004 })),
    };
    const html = htmlPainelModeloExclusivo({
      marcaSlug: "ferrari",
      marcaNome: "Ferrari",
      modeloSlug: "488-gtb",
      modeloNome: "488 GTB",
      total: 4,
      comModelo: true,
      tipo: "carros",
      pegada: minuscula,
      bloco: null,
    });
    expect(html).toContain("% na cidade líder");
    // `esc()` transforma "< 0,1%" em "&lt; 0,1%" no HTML.
    expect(html).toContain("&lt; 0,1%");
    expect(html).not.toMatch(/>0,0%</);
    expect(html).not.toContain("%%");

    const zerada: PegadaExclusivo = {
      ...pegadaVazia,
      pctCidadeLider: 0,
      pctTop3Ufs: 0,
      cidades: pegadaVazia.cidades.map((c) => ({ ...c, pct: 0 })),
    };
    const htmlZero = htmlPainelModeloExclusivo({
      marcaSlug: "ferrari",
      marcaNome: "Ferrari",
      modeloSlug: "488-gtb",
      modeloNome: "488 GTB",
      total: 4,
      comModelo: true,
      tipo: "carros",
      pegada: zerada,
      bloco: null,
    });
    expect(htmlZero).toContain("0,0%");
    expect(htmlZero).not.toContain("&lt; 0,1%");
  });
});

describe("renderização — geo e sorteio (separação + Sem modelo informado)", () => {
  it("botões geo trazem exc-ctrl-geo-acao e data-attrs", () => {
    const cid = botaoCidadeAleatoriaExclusivos([{ codigo: "3550308" }]);
    expect(cid).toContain("exc-ctrl-geo-acao");
    expect(cid).toContain("data-exc-cid-aleatoria");
    expect(cid).toContain("copiar-link");

    const dueloCid = botaoSortearDueloCidadesExclusivos([
      { codigo: "3550308" },
      { codigo: "3304557" },
    ]);
    expect(dueloCid).toContain("exc-ctrl-geo-acao");
    expect(dueloCid).toContain("data-exc-cid-duelo");

    const est = botaoEstadoAleatorioExclusivos([{ uf: "SP" }]);
    expect(est).toContain("exc-ctrl-geo-acao");
    expect(est).toContain("data-exc-est-aleatoria");

    const dueloEst = botaoSortearDueloEstadosExclusivos([
      { uf: "SP" },
      { uf: "RJ" },
    ]);
    expect(dueloEst).toContain("exc-ctrl-geo-acao");
    expect(dueloEst).toContain("data-exc-est-duelo");
  });

  it("sorteio: rótulos por aba, classe discreta e exclui Sem modelo informado", () => {
    expect(rotuloBotaoSortearExclusivoListagem("carros")).toBe(
      "Sortear carro exclusivo",
    );
    expect(rotuloBotaoSortearExclusivoListagem("motos")).toBe(
      "Sortear moto exclusiva",
    );

    const btn = botaoSortearExclusivoListagem("carros", 3);
    expect(btn).toContain("exc-ctrl-sortear");
    expect(btn).toContain("exc-sortear-exclusivo");
    expect(btn).toContain("data-exc-sortear");
    expect(btn).not.toContain(" disabled");

    const generico = modelo({
      marcaSlug: "ferrari",
      modeloSlug: "sem-modelo-informado",
      modeloNome: "Sem modelo informado",
      total: 900,
    });
    const real = modelo({
      marcaSlug: "ferrari",
      modeloSlug: "488-gtb",
      modeloNome: "488 GTB",
      total: 100,
    });
    const pool = poolSorteioExclusivoListagem([generico], [generico, real]);
    expect(pool).toHaveLength(1);
    expect(pool[0]!.modeloSlug).toBe("488-gtb");
    expect(
      pool.every(
        (m) => !modeloGenerico({ nome: m.modeloNome, slug: m.modeloSlug }),
      ),
    ).toBe(true);
    expect(sortearExclusivoListagem([generico], [generico])).toBeNull();
    expect(
      sortearExclusivoListagem([generico], [generico, real], { rng: () => 0 }),
    ).toBe("#/modelo/ferrari/488-gtb");
  });
});
