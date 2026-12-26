/**
 * Polimento visual unificado do pódio / vistas / ordenação MM:
 * CSS dedicado, marcador `mm-ranking-ux`, `?com_modelo=1` e exclusão de
 * `"Sem modelo informado"` — isolamento de style.css / main.ts.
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
import { htmlSeletorOrdemMarcas } from "./marcas-ordenacao";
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
  htmlAcoesRapidasCatalogoMM,
  htmlChipsFiltroCatalogoMM,
  htmlKpisCatalogoMM,
  kpisCatalogoMM,
} from "./ranking-mm-ux";
import { controlesMM } from "./ranking-mm-vista";
import { decodificarIndice } from "./mm";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const ler = (rel: string) => readFileSync(join(raiz, rel), "utf8");

const css = ler("src/mm-ranking-ux-moderno.css");
const podioTs = ler("src/mm-podio.ts");
const uxTs = ler("src/ranking-mm-ux.ts");
const vistaTs = ler("src/ranking-mm-vista.ts");
const ordemTs = ler("src/marcas-ordenacao.ts");
const styleCss = ler("src/style.css");
const mainTs = ler("src/main.ts");

const TOTAL_FROTA = 1_000_000;

const marcas: ItemPodioMM[] = [
  { chave: "volkswagen", nome: "Volkswagen", qtd: 200_000, pos: 1 },
  { chave: "fiat", nome: "Fiat", qtd: 150_000, pos: 2 },
  { chave: "chevrolet", nome: "Chevrolet", qtd: 120_000, pos: 3 },
];

const modelos: ItemPodioMM[] = [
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

describe("mm-ranking-ux-moderno.css (isolamento)", () => {
  it("é importado pelos quatro módulos e não toca style.css / main.ts", () => {
    expect(podioTs).toContain('import "./mm-ranking-ux-moderno.css"');
    expect(uxTs).toContain('import "./mm-ranking-ux-moderno.css"');
    expect(vistaTs).toContain('import "./mm-ranking-ux-moderno.css"');
    expect(ordemTs).toContain('import "./mm-ranking-ux-moderno.css"');
    expect(podioTs).not.toContain('import "./style.css"');
    expect(uxTs).not.toContain('import "./style.css"');
    expect(vistaTs).not.toContain('import "./style.css"');
    expect(ordemTs).not.toContain('import "./style.css"');
    expect(styleCss).not.toContain("mm-ranking-ux-moderno");
    expect(styleCss).not.toContain("--mmrux-anel");
    expect(mainTs).not.toContain("mm-ranking-ux-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("cobre pódio, controles, tabular-nums, escuro, 360px, motion e print", () => {
    expect(css).toContain(".mm-podio.mm-ranking-ux");
    expect(css).toContain(".rmm.mm-ranking-ux");
    expect(css).toContain(".cat-mm-kpis.mm-ranking-ux");
    expect(css).toContain(".cat-mm-filtro-chips.mm-ranking-ux");
    expect(css).toContain(".marcas-ord-seletor.mm-ranking-ux");
    expect(css).toContain("--mmrux-anel");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*\.mm-podio-duelo[\s\S]*display:\s*none\s*!important/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.marcas-ord-seletor\.mm-ranking-ux[\s\S]*display:\s*none\s*!important/s,
    );
    expect(css).toMatch(
      /@media \(min-width:\s*641px\)[\s\S]*\.mm-podio-card-1[\s\S]*order:\s*2/s,
    );
  });

  it("chips de exclusivas no mobile usam flex-wrap (Motos exclusivas 100% visível)", () => {
    expect(css).toMatch(
      /@media \(max-width:\s*640px\)[\s\S]*\.cat-mm-filtro-chips\.mm-ranking-ux[\s\S]*flex-wrap:\s*wrap/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*640px\)[\s\S]*\.rm-presets\.cat-mm-filtro-chips\.mm-ranking-ux[\s\S]*overflow-x:\s*visible/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*640px\)[\s\S]*\.cat-mm-filtro-chips\.mm-ranking-ux \.preset-chip[\s\S]*flex:\s*0 1 auto/s,
    );
  });

  it("atalhos do painel Filtros não encolhem nem se sobrepõem em ≤640px", () => {
    expect(css).toMatch(
      /@media \(max-width:\s*640px\)[\s\S]*\.rm-filtros-corpo > \.rm-presets[\s\S]*flex-wrap:\s*wrap/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*640px\)[\s\S]*\.rm-filtros-corpo \.preset-chip[\s\S]*flex:\s*0\s+0\s+auto/s,
    );
  });
});

describe("marcador mm-ranking-ux na renderização", () => {
  it("pódio, KPIs, chips, ações, controles e seletor usam a classe", () => {
    const podio = htmlPodioMM(
      selecionarPodioMM("marcas", marcas, TOTAL_FROTA)!,
    );
    expect(podio).toContain(
      'class="mm-podio mm-ranking-ux marcas-leitura rankings-tabela"',
    );
    expect(podio).toContain("mm-podio-card-1");
    expect(podio).toContain("mm-podio-card-2");
    expect(podio).toContain("mm-podio-card-3");

    const kpis = htmlKpisCatalogoMM({
      marcas: 10,
      modelos: 20,
      frota: 1000,
      frotaIgnorada: 0,
      comModelo: false,
    });
    expect(kpis).toContain("cat-mm-kpis mm-ranking-ux");

    const chips = htmlChipsFiltroCatalogoMM([
      { href: "#/ranking?tipo=marcas", rotulo: "Marcas", ativo: true },
    ]);
    expect(chips).toContain("cat-mm-filtro-chips mm-ranking-ux");

    expect(htmlAcoesRapidasCatalogoMM()).toContain(
      "cat-mm-acoes mm-ranking-ux",
    );

    const controles = controlesMM(
      { ...ESTADO_MM_PADRAO, tipo: "marcas" },
      null,
    );
    expect(controles).toContain("rmm-moderno mm-ranking-ux");
    expect(controles).toContain("mm-ranking-ux");

    expect(htmlSeletorOrdemMarcas("frota")).toContain(
      "marcas-ord-seletor mm-filtros-ordem mm-ranking-ux",
    );
  });
});

describe("produto: ?com_modelo=1 e Sem modelo informado", () => {
  it("pódio de modelos nunca inclui Sem modelo informado", () => {
    const elegiveis = itensElegiveisPodioMM("modelos", modelos);
    expect(elegiveis.map((i) => i.chave)).toEqual([
      "volkswagen/gol",
      "fiat/uno",
      "ford/ka",
    ]);
    const podio = selecionarPodioMM("modelos", modelos, TOTAL_FROTA)!;
    expect(podio.itens).toHaveLength(3);
    expect(
      podio.itens.every((i) => !i.chave.includes(SLUG_SEM_MODELO_INFORMADO)),
    ).toBe(true);
    expect(htmlPodioMM(podio)).not.toContain(NOME_SEM_MODELO_INFORMADO);
  });

  it("atalho Top 1 × Top 2 preserva ?com_modelo=1 em marcas", () => {
    const com = selecionarPodioMM("marcas", marcas, TOTAL_FROTA, {
      comModelo: true,
    })!;
    expect(com.hrefDuelo).toBe(
      "#/comparar/marcas?itens=volkswagen,fiat&com_modelo=1",
    );
    expect(htmlPodioMM(com)).toContain("com_modelo=1");

    const sem = selecionarPodioMM("marcas", marcas, TOTAL_FROTA, {
      comModelo: false,
    })!;
    expect(sem.hrefDuelo).toBe("#/comparar/marcas?itens=volkswagen,fiat");
    expect(sem.hrefDuelo).not.toContain("com_modelo");

    expect(
      hrefDueloPodioMM(
        "modelos",
        [
          { chave: "volkswagen/gol" },
          { chave: "fiat/uno" },
          {
            chave: `fiat/${SLUG_SEM_MODELO_INFORMADO}`,
          },
        ],
        true,
      ),
    ).toBe("#/comparar/modelos?itens=volkswagen/gol,fiat/uno");
  });

  it("ranking MM com com_modelo=1 exclui Sem modelo informado", () => {
    const e = lerEstadoRankingMM("#/ranking?tipo=modelos&com_modelo=1");
    expect(e.comModelo).toBe(true);
    expect(hashRankingMM(null, e)).toContain("com_modelo=1");

    const off = montarRankingMM(
      itensRanking,
      { ...ESTADO_MM_PADRAO, tipo: "modelos" },
      null,
      "modelos",
    );
    const on = montarRankingMM(
      itensRanking,
      { ...ESTADO_MM_PADRAO, tipo: "modelos", comModelo: true },
      null,
      "modelos",
    );
    expect(
      off.linhas.some((l) => l.chave.includes(SLUG_SEM_MODELO_INFORMADO)),
    ).toBe(true);
    expect(
      on.linhas.every((l) => !l.chave.includes(SLUG_SEM_MODELO_INFORMADO)),
    ).toBe(true);

    const podio = selecionarPodioMM("modelos", on.linhas, TOTAL_FROTA, {
      comModelo: true,
    })!;
    expect(podio.hrefDuelo).toContain("volkswagen/gol");
    expect(podio.hrefDuelo).not.toContain(SLUG_SEM_MODELO_INFORMADO);
  });

  it("KPIs e controles refletem o sufixo canônico do filtro", () => {
    const indice = decodificarIndice(
      JSON.parse(ler("public/data/mm/indice.json")),
    );
    const on = kpisCatalogoMM(indice, { comModelo: true });
    expect(on.comModelo).toBe(true);
    expect(on.frotaIgnorada).toBeGreaterThan(0);
    const html = htmlKpisCatalogoMM(on);
    expect(html).toContain("Sem modelo informado");
    expect(html).toContain("mm-ranking-ux");
    expect(SUFIXO_COM_MODELO_ATIVO).toContain("Sem modelo informado");

    const controles = controlesMM(
      { ...ESTADO_MM_PADRAO, tipo: "modelos", comModelo: true },
      null,
    );
    expect(controles).toMatch(/id="rmm-com-modelo"[^>]*checked/);
    expect(controles).toContain("mm-ranking-ux");
  });
});
