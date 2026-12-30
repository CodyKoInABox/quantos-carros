/**
 * Polimento visual/a11y do ranking MM: CSS dedicado, hierarquia tipográfica,
 * `?com_modelo=1` e isolamento de style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SUFIXO_COM_MODELO_ATIVO } from "./dados-mm";
import {
  ESTADO_MM_PADRAO,
  botaoSortearDueloRankingMm,
  hashRankingMM,
  lerEstadoRankingMM,
  montarRankingMM,
  type ItemRankingMM,
} from "./ranking-mm";
import {
  htmlCabecalhoLinhaRankingMM,
  htmlCelulaQtdRankingMM,
  kpisCatalogoMM,
  maxQtdRankingMM,
} from "./ranking-mm-ux";
import { controlesMM } from "./ranking-mm-vista";

const css = readFileSync(
  new URL("./ranking-mm-moderno.css", import.meta.url),
  "utf8",
);
const mm = readFileSync(new URL("./ranking-mm.ts", import.meta.url), "utf8");
const ux = readFileSync(new URL("./ranking-mm-ux.ts", import.meta.url), "utf8");
const vista = readFileSync(
  new URL("./ranking-mm-vista.ts", import.meta.url),
  "utf8",
);
const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");

const itens: ItemRankingMM[] = [
  { id: 0, nome: "Volkswagen Gol", chave: "volkswagen/gol", qtd: 9000 },
  { id: 1, nome: "Fiat Uno", chave: "fiat/uno", qtd: 8000 },
  {
    id: 2,
    nome: "Sem modelo informado",
    chave: "fiat/sem-modelo-informado",
    qtd: 7000,
  },
  { id: 3, nome: "Honda CG 160", chave: "honda/cg-160", qtd: 4000 },
];

describe("CSS dedicado ranking-mm-moderno (isolamento)", () => {
  it("é importado pelos módulos MM e não toca style.css / main.ts", () => {
    expect(mm).toContain('import "./ranking-mm-moderno.css"');
    expect(ux).toContain('import "./ranking-mm-moderno.css"');
    expect(vista).toContain('import "./ranking-mm-moderno.css"');
    expect(mm).not.toContain('import "./style.css"');
    expect(ux).not.toContain('import "./style.css"');
    expect(vista).not.toContain('import "./style.css"');
    expect(main).not.toContain("ranking-mm-moderno");
    expect(style).not.toContain("rmm-linha-cab");
    expect(style).not.toContain("rmm-moderno");
  });

  it("cobre tabular-nums, hierarquia, focus, escuro, 360px, motion e print", () => {
    expect(css).toContain(".rmm-moderno");
    expect(css).toContain(".rmm-linha-cab");
    expect(css).toContain(".rmm-linha-nome");
    expect(css).toContain(".rmm-acoes");
    expect(css).toContain(".rmm-acao-sec");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toMatch(
      /@media print[\s\S]*\.rmm-acoes[\s\S]*display:\s*none/s,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\[data-rmm-sortear-duelo\][\s\S]*display:\s*none/s,
    );
  });

  it("painel Filtros fica em fluxo no mobile (≤768px) sem sobrepor atalhos", () => {
    expect(css).toMatch(
      /@media \(max-width:\s*768px\)[\s\S]*?\.rmm\.rmm-moderno \.rm-filtros-corpo[\s\S]*?position:\s*static/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*768px\)[\s\S]*?\.rm-filtros-corpo[\s\S]*?box-shadow:\s*none/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*768px\)[\s\S]*?data-tema="escuro"[\s\S]*?\.rm-filtros-corpo[\s\S]*?position:\s*static/s,
    );
  });
});

describe("renderização e hierarquia do ranking MM", () => {
  it("controlesMM usa rmm-moderno e checkbox com_modelo", () => {
    const html = controlesMM(
      { ...ESTADO_MM_PADRAO, tipo: "modelos", comModelo: true },
      null,
    );
    expect(html).toContain(
      'class="secao rmm rmm-moderno mm-ranking-ux marcas-leitura rankings-tabela"',
    );
    expect(html).toContain('id="rmm"');
    expect(html).toContain('id="rmm-com-modelo"');
    expect(html).toContain("checked");
    expect(html).toContain("Sem modelo informado");
    expect(html).toContain("filtro-com-modelo");
    expect(html).toContain("rmm-busca");
    expect(html).toContain('aria-live="polite"');
  });

  it("atalhos do Filtros usam cat-mm-filtro-chips (wrap mobile, sem overlap)", () => {
    const html = controlesMM(
      { ...ESTADO_MM_PADRAO, tipo: "modelos", exclusivas: "carros" },
      null,
    );
    expect(html).toContain(
      'class="rm-presets cat-mm-filtro-chips mm-ranking-ux"',
    );
    expect(html).toContain('aria-label="Atalhos de ranking"');
    expect(html).toContain("Marcas mais comuns");
    expect(html).toContain("Modelos mais comuns");
    expect(html).toContain("Visão geral");
    // Presets ficam dentro do painel (corpo), não cobertos por popover absoluto.
    const iCorpo = html.indexOf("rm-filtros-corpo");
    const iAtalhos = html.indexOf('aria-label="Atalhos de ranking"');
    const iVisao = html.indexOf(">Visão geral</a>");
    expect(iCorpo).toBeGreaterThan(-1);
    expect(iAtalhos).toBeGreaterThan(iCorpo);
    expect(iVisao).toBeGreaterThan(iAtalhos);
  });

  it("cabeçalho da linha separa posição e nome para hierarquia tipográfica", () => {
    const cab = htmlCabecalhoLinhaRankingMM(
      1,
      '<a href="#/modelo/volkswagen/gol">Volkswagen Gol</a>',
    );
    expect(cab).toContain('class="rmm-linha-cab"');
    expect(cab).toContain('class="rmm-linha-nome"');
    expect(cab).toContain("rm-pos-podio-1");
    expect(cab).toContain("#1");
    expect(cab).toContain("Volkswagen Gol");
    expect(cab.indexOf("rm-pos")).toBeLessThan(cab.indexOf("rmm-linha-nome"));
  });

  it("célula de quantidade usa tabular via barra e destaque", () => {
    const max = maxQtdRankingMM(itens);
    const cel = htmlCelulaQtdRankingMM(9000, max, true);
    expect(cel).toContain("rmm-destaque");
    expect(cel).toContain("rm-barra-inline");
    expect(cel).toContain('style="width:100.0%"');
    expect(cel).toContain("9.000");
  });

  it("vista marca ações secundárias e aria-label da tabela", () => {
    expect(vista).toContain("htmlAcoesLeituraRankingMM");
    expect(vista).toContain("rmm-acao-sec");
    expect(vista).toContain("Ranking de marcas");
    expect(vista).toContain("Ranking de modelos");
    expect(vista).toContain("SUFIXO_COM_MODELO_ATIVO");
    expect(vista).toContain(
      'class="secao rmm rmm-moderno mm-ranking-ux marcas-leitura rankings-tabela"',
    );
    expect(ux).toContain("rmm-acoes");
    expect(ux).toContain('aria-label="Ações do ranking"');
    expect(ux).toContain("mlr-acoes-mais");
  });
});

describe("?com_modelo=1 em controles, contagens e atalhos", () => {
  it("ler/hash preservam com_modelo só na aba modelos", () => {
    const e = lerEstadoRankingMM("#/ranking?tipo=modelos&com_modelo=1");
    expect(e.comModelo).toBe(true);
    expect(e.tipo).toBe("modelos");
    expect(hashRankingMM(null, e)).toContain("com_modelo=1");
    expect(
      hashRankingMM(null, { ...e, tipo: "marcas", comModelo: true }),
    ).not.toContain("com_modelo");
  });

  it("exclusivas em modelos liga com_modelo e marca o checkbox", () => {
    for (const hash of [
      "#/ranking?tipo=modelos&exclusivas=carros",
      "#/ranking?tipo=modelos&exclusivas=motos",
    ] as const) {
      const e = lerEstadoRankingMM(hash);
      expect(e.comModelo).toBe(true);
      expect(hashRankingMM(null, e)).toContain("com_modelo=1");
      const html = controlesMM(e, null);
      expect(html).toMatch(/id="rmm-com-modelo"[^>]*checked/);
      expect(html).not.toMatch(/id="rmm-com-modelo"[^>]*disabled/);
    }
  });

  it("montarRankingMM e KPIs ignoram Sem modelo informado", () => {
    const off = montarRankingMM(
      itens,
      { ...ESTADO_MM_PADRAO, tipo: "modelos" },
      null,
      "modelos",
    );
    const on = montarRankingMM(
      itens,
      { ...ESTADO_MM_PADRAO, tipo: "modelos", comModelo: true },
      null,
      "modelos",
    );
    expect(off.linhas.some((l) => l.chave.includes("sem-modelo"))).toBe(true);
    expect(on.linhas.every((l) => !l.chave.includes("sem-modelo"))).toBe(true);
    expect(on.linhas).toHaveLength(off.linhas.length - 1);

    const htmlModelos = controlesMM(
      { ...ESTADO_MM_PADRAO, tipo: "modelos", comModelo: true },
      null,
    );
    expect(htmlModelos).toContain('id="rmm-com-modelo"');
    expect(htmlModelos).toMatch(/id="rmm-com-modelo"[^>]*checked/);

    const htmlMarcas = controlesMM(
      { ...ESTADO_MM_PADRAO, tipo: "marcas", comModelo: true },
      null,
    );
    expect(htmlMarcas).toMatch(/id="rmm-com-modelo"[^>]*disabled/);
  });

  it("atalho Sortear duelo nunca inclui Sem modelo informado", () => {
    const mistos = [
      { chave: "fiat/sem-modelo-informado", nome: "Sem modelo informado" },
      { chave: "volkswagen/gol", nome: "Volkswagen Gol" },
      { chave: "fiat/uno", nome: "Fiat Uno" },
    ];
    const btn = botaoSortearDueloRankingMm(mistos, "modelos");
    expect(btn).toContain("data-rmm-sortear-duelo");
    expect(btn).toContain("rmm-acao-sec");
    expect(btn).toContain('aria-label="Sortear duelo entre dois modelos"');
    // Só Sem modelo + 1 → oculto.
    expect(
      botaoSortearDueloRankingMm(
        [
          {
            chave: "fiat/sem-modelo-informado",
            nome: "Sem modelo informado",
          },
          { chave: "volkswagen/gol", nome: "Volkswagen Gol" },
        ],
        "modelos",
      ),
    ).toBe("");
  });

  it("sufixo canônico do filtro aparece na cópia da vista", () => {
    expect(SUFIXO_COM_MODELO_ATIVO).toContain("Sem modelo informado");
    expect(vista).toContain("SUFIXO_COM_MODELO_ATIVO");
    expect(vista).not.toContain("só com modelo informado");
  });
});

describe("acessibilidade do ranking MM moderno", () => {
  it("CSS exige focus-visible, print sem controles e escuro com contraste", () => {
    expect(css).toMatch(/\.rmm-ordenar:focus-visible/);
    expect(css).toMatch(/\.rmm-acoes a:focus-visible/);
    expect(css).toMatch(/#rmm-com-modelo:focus-visible/);
    expect(css).toMatch(/html\[data-tema="escuro"\][\s\S]*\.rmm-acoes/s);
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*max-width:\s*100%/s,
    );
    expect(css).toContain("prefers-reduced-motion");
  });

  it("controles e botões expõem rótulos acessíveis", () => {
    const html = controlesMM({ ...ESTADO_MM_PADRAO, tipo: "modelos" }, null);
    expect(html).toContain('aria-label="Ordenar por"');
    expect(html).toContain('aria-label="Filtrar modelo ou marca"');
    expect(html).toContain('for="rmm-q"');
    expect(html).toContain('placeholder="Filtrar modelo ou marca..."');
    expect(html).toContain("Notas sobre as colunas");

    const marcas = controlesMM({ ...ESTADO_MM_PADRAO, tipo: "marcas" }, null);
    expect(marcas).toContain('placeholder="Filtrar marca…"');
    expect(marcas).toContain('aria-label="Filtrar marca"');
    expect(marcas).not.toContain("Ex.: ferrari");

    const duelo = botaoSortearDueloRankingMm(
      [
        { chave: "volkswagen/gol", nome: "Volkswagen Gol" },
        { chave: "fiat/uno", nome: "Fiat Uno" },
      ],
      "modelos",
    );
    expect(duelo).toContain("aria-label=");
    expect(duelo).toContain("title=");
  });

  it("KPIs com comModelo não contam Sem modelo informado", async () => {
    const { decodificarIndice } = await import("./mm");
    const indice = decodificarIndice(
      JSON.parse(
        readFileSync(
          new URL("../public/data/mm/indice.json", import.meta.url),
          "utf8",
        ),
      ),
    );
    const off = kpisCatalogoMM(indice, { comModelo: false });
    const on = kpisCatalogoMM(indice, { comModelo: true });
    expect(on.comModelo).toBe(true);
    expect(on.modelos).toBeLessThan(off.modelos);
    expect(on.frotaIgnorada).toBeGreaterThan(0);
  });
});
