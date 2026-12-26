/**
 * Ritmo de leitura marcas/modelos: CSS isolado, ações secundárias recolhidas,
 * `?com_modelo=1` e exclusão de `"Sem modelo informado"` no pódio/duelo.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
  SUFIXO_COM_MODELO_ATIVO,
} from "./dados-mm";
import {
  hrefDueloPodioMM,
  htmlPodioMM,
  itensElegiveisPodioMM,
  selecionarPodioMM,
  type ItemPodioMM,
} from "./mm-podio";
import {
  ESTADO_MM_PADRAO,
  hashRankingMM,
  lerEstadoRankingMM,
  montarRankingMM,
  type ItemRankingMM,
} from "./ranking-mm";
import {
  ROTULO_MAIS_ACOES_RANKING_MM,
  htmlAcoesLeituraRankingMM,
} from "./ranking-mm-ux";
import { controlesMM } from "./ranking-mm-vista";
import { parDueloTopModelosMarca } from "./marca-modelos-ux";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel: string) => readFileSync(join(raiz, rel), "utf8");

const css = ler("src/marcas-leitura-moderno.css");
const vistaTs = ler("src/ranking-mm-vista.ts");
const uxTs = ler("src/ranking-mm-ux.ts");
const podioTs = ler("src/mm-podio.ts");
const paginaTs = ler("src/pagina-mm.ts");
const styleCss = ler("src/style.css");
const mainTs = ler("src/main.ts");
const filtrosTs = ler("src/marcas-filtros.ts");
const buscaTs = ler("src/marcas-busca.ts");

const TOTAL_FROTA = 1_000_000;

const modelosPodio: ItemPodioMM[] = [
  {
    chave: `fiat/${SLUG_SEM_MODELO_INFORMADO}`,
    nome: `Fiat ${NOME_SEM_MODELO_INFORMADO}`,
    qtd: 500_000,
    pos: 1,
  },
  { chave: "volkswagen/gol", nome: "Volkswagen Gol", qtd: 180_000, pos: 2 },
  { chave: "fiat/uno", nome: "Fiat Uno", qtd: 140_000, pos: 3 },
  { chave: "ford/ka", nome: "Ford Ka", qtd: 90_000, pos: 4 },
];

const itensRanking: ItemRankingMM[] = [
  { id: 0, nome: "Volkswagen Gol", chave: "volkswagen/gol", qtd: 9000 },
  { id: 1, nome: "Fiat Uno", chave: "fiat/uno", qtd: 8000 },
  {
    id: 2,
    nome: NOME_SEM_MODELO_INFORMADO,
    chave: `fiat/${SLUG_SEM_MODELO_INFORMADO}`,
    qtd: 7000,
  },
  { id: 3, nome: "Honda CG 160", chave: "honda/cg-160", qtd: 4000 },
];

describe("descoberta de marcas (busca natural + chips)", () => {
  it("vista importa chips/busca e CSS reserva faixa dos atalhos", () => {
    expect(vistaTs).toContain("htmlChipsDescobertaMarcas");
    // Placeholder conciso (auditoria Playwright v32); exemplo longo cortava.
    expect(vistaTs).toContain("Filtrar marca…");
    expect(vistaTs).not.toContain("quantas ferraris");
    expect(filtrosTs).toContain("Mais emplacadas");
    expect(filtrosTs).toContain("Carros exclusivos");
    expect(filtrosTs).toContain("Motos exclusivas");
    expect(buscaTs).toContain("formasTokenMarca");
    expect(buscaTs).not.toContain('import "./busca-ui"');
    expect(css).toContain(".rmm.marcas-leitura > .cat-mm-filtro-chips");
  });
});

describe("marcas-leitura-moderno.css (isolamento)", () => {
  it("é importado pelos módulos de marcas e não toca style.css / main.ts", () => {
    expect(vistaTs).toContain('import "./marcas-leitura-moderno.css"');
    expect(uxTs).toContain('import "./marcas-leitura-moderno.css"');
    expect(podioTs).toContain('import "./marcas-leitura-moderno.css"');
    expect(paginaTs).toContain('import "./marcas-leitura-moderno.css"');
    expect(vistaTs).not.toContain('import "./style.css"');
    expect(uxTs).not.toContain('import "./style.css"');
    expect(podioTs).not.toContain('import "./style.css"');
    expect(paginaTs).not.toContain('import "./style.css"');
    expect(styleCss).not.toContain("marcas-leitura-moderno");
    expect(styleCss).not.toContain("--mlr-anel");
    expect(mainTs).not.toContain("marcas-leitura-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre pódio, ações recolhidas, tabular-nums, escuro, 360px, 64rem e print", () => {
    expect(css).toContain(".rmm.marcas-leitura");
    expect(css).toContain(".mm-podio.marcas-leitura");
    expect(css).toContain(".mm-detalhe.marcas-leitura");
    expect(css).toContain(".mlr-acoes-mais");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain("overflow-wrap: anywhere");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 64rem)");
    expect(css).toContain("@media (min-width: 1200px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(/64rem/);
    expect(css).toContain("focus-within");
    expect(css).toMatch(
      /@media print[\s\S]*\.mlr-acoes[\s\S]*display:\s*none\s*!important/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.mm-podio-duelo[\s\S]*display:\s*none\s*!important/s,
    );
  });

  it("links de marca/modelo são óbvios (hover/focus) e números tabulares", () => {
    expect(css).toContain(".rmm-linha-nome a");
    expect(css).toMatch(
      /\.rmm\.marcas-leitura \.rmm-linha-nome a(?::visited)?[^}]*text-decoration:\s*none/s,
    );
    expect(css).toMatch(
      /\.rmm\.marcas-leitura \.rmm-linha-nome a:hover[\s\S]*text-decoration:\s*underline/,
    );
    expect(css).toMatch(
      /\.rmm\.marcas-leitura \.rmm-linha-nome a:focus-visible[\s\S]*outline:\s*2px solid/,
    );
    expect(css).toMatch(
      /\.mm-detalhe\.marcas-leitura[\s\S]*\[data-mm-modelos-secao\][\s\S]*\.tabela a:focus-visible[\s\S]*outline:\s*2px solid/s,
    );
    expect(css).toMatch(
      /\.mm-podio\.marcas-leitura \.mm-podio-link:hover \.mm-podio-nome[\s\S]*text-decoration:\s*underline/,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*64rem\)[\s\S]*\.mm-podio\.marcas-leitura/,
    );
  });
});

describe("htmlAcoesLeituraRankingMM (divulgação progressiva)", () => {
  it("mantém Comparar visível e recolhe CSV/aleatório/duelo", () => {
    const html = htmlAcoesLeituraRankingMM({
      compararHtml:
        '<a class="cmp-link-cidade rmm-acao-sec" href="#/comparar/modelos?itens=a,b" data-rmm-comparar>Comparar top 2</a>',
      secundariasHtml:
        '<button type="button" data-rmm-csv>Exportar CSV</button>' +
        '<button type="button" data-rmm-modelo-aleatorio>Modelo aleatório</button>' +
        '<button type="button" data-rmm-sortear-duelo>Sortear duelo</button>',
    });
    expect(html).toContain('class="rm-acoes rmm-acoes mlr-acoes"');
    expect(html).toContain('aria-label="Ações do ranking"');
    expect(html).toContain("data-rmm-comparar");
    expect(html).toContain('class="rmm-acoes-mais mlr-acoes-mais"');
    expect(html).toContain(
      `<summary>${ROTULO_MAIS_ACOES_RANKING_MM}</summary>`,
    );
    expect(html).toContain("data-rmm-csv");
    expect(html).toContain("data-rmm-modelo-aleatorio");
    expect(html).toContain("data-rmm-sortear-duelo");
    // Comparar fora do details; secundários dentro.
    const iComparar = html.indexOf("data-rmm-comparar");
    const iDetails = html.indexOf("<details");
    const iCsv = html.indexOf("data-rmm-csv");
    expect(iComparar).toBeGreaterThan(-1);
    expect(iDetails).toBeGreaterThan(iComparar);
    expect(iCsv).toBeGreaterThan(iDetails);
  });

  it("omite a barra quando não há ações", () => {
    expect(htmlAcoesLeituraRankingMM({})).toBe("");
    expect(
      htmlAcoesLeituraRankingMM({ compararHtml: "  ", secundariasHtml: "" }),
    ).toBe("");
  });

  it("vista e ficha usam o marcador marcas-leitura", () => {
    expect(vistaTs).toContain("htmlAcoesLeituraRankingMM");
    expect(vistaTs).toContain("marcas-leitura");
    expect(paginaTs).toContain(
      'class="mm-detalhe mm-moderno marcas-leitura marca-modelo-detalhe"',
    );
    expect(podioTs).toContain("marcas-leitura");
    const html = controlesMM(
      { ...ESTADO_MM_PADRAO, tipo: "modelos", comModelo: true },
      null,
    );
    expect(html).toContain("marcas-leitura");
    expect(html).toContain('id="rmm-com-modelo"');
    expect(html).toMatch(/id="rmm-com-modelo"[^>]*checked/);
  });
});

describe("pódio e duelo excluem Sem modelo informado; com_modelo na URL", () => {
  it("itensElegiveisPodioMM e selecionarPodioMM pulam o genérico", () => {
    const elegiveis = itensElegiveisPodioMM("modelos", modelosPodio);
    expect(
      elegiveis.every((i) => !i.chave.includes(SLUG_SEM_MODELO_INFORMADO)),
    ).toBe(true);
    expect(elegiveis[0]!.chave).toBe("volkswagen/gol");

    const podio = selecionarPodioMM("modelos", modelosPodio, TOTAL_FROTA, {
      comModelo: true,
    });
    expect(podio).not.toBeNull();
    expect(podio!.itens).toHaveLength(3);
    expect(
      podio!.itens.every((i) => !i.chave.includes(SLUG_SEM_MODELO_INFORMADO)),
    ).toBe(true);

    const html = htmlPodioMM(podio!);
    expect(html).toContain("marcas-leitura");
    expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(html).toContain("Volkswagen Gol");

    const duelo = hrefDueloPodioMM("modelos", podio!.itens, true);
    expect(duelo).toContain("volkswagen/gol");
    expect(duelo).toContain("fiat/uno");
    expect(duelo).not.toContain(SLUG_SEM_MODELO_INFORMADO);
  });

  it("montarRankingMM com com_modelo e hash preservam o filtro", () => {
    const on = montarRankingMM(
      itensRanking,
      { ...ESTADO_MM_PADRAO, tipo: "modelos", comModelo: true },
      null,
      "modelos",
    );
    expect(
      on.linhas.every((l) => !l.chave.includes(SLUG_SEM_MODELO_INFORMADO)),
    ).toBe(true);
    expect(on.linhas).toHaveLength(3);

    const e = lerEstadoRankingMM("#/ranking?tipo=modelos&com_modelo=1");
    expect(e.comModelo).toBe(true);
    expect(hashRankingMM(null, e)).toContain("com_modelo=1");
    expect(SUFIXO_COM_MODELO_ATIVO).toContain(NOME_SEM_MODELO_INFORMADO);
  });

  it("duelo Top 1×Top 2 da marca também exclui Sem modelo informado", () => {
    const par = parDueloTopModelosMarca([
      {
        id: SLUG_SEM_MODELO_INFORMADO,
        nome: NOME_SEM_MODELO_INFORMADO,
        qtd: 9999,
      },
      { id: "gol", nome: "Gol", qtd: 500 },
      { id: "fox", nome: "Fox", qtd: 300 },
    ]);
    expect(par).not.toBeNull();
    expect(par!.a.id).toBe("gol");
    expect(par!.b.id).toBe("fox");
  });
});
