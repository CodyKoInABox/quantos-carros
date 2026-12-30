import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import {
  hrefDueloPodioMM,
  hrefFichaPodioMM,
  htmlPodioMM,
  itemPodioSemModeloInformado,
  itensElegiveisPodioMM,
  rotuloDueloPodioMM,
  selecionarPodioMM,
  type ItemPodioMM,
} from "./mm-podio";
import { pct } from "./municipio-mm";

const TOTAL_FROTA = 1_000_000;

const marcas: ItemPodioMM[] = [
  { chave: "volkswagen", nome: "Volkswagen", qtd: 200_000, pos: 1 },
  { chave: "fiat", nome: "Fiat", qtd: 150_000, pos: 2 },
  { chave: "chevrolet", nome: "Chevrolet", qtd: 120_000, pos: 3 },
  { chave: "toyota", nome: "Toyota", qtd: 80_000, pos: 4 },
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
  {
    chave: "gm/onix",
    nome: "Chevrolet Onix",
    qtd: 70_000,
    pos: 5,
  },
];

describe("itemPodioSemModeloInformado", () => {
  it("só aplica em modelos e reconhece slug/nome canônicos", () => {
    expect(
      itemPodioSemModeloInformado("marcas", {
        chave: SLUG_SEM_MODELO_INFORMADO,
        nome: NOME_SEM_MODELO_INFORMADO,
      }),
    ).toBe(false);
    expect(
      itemPodioSemModeloInformado("modelos", {
        chave: `fiat/${SLUG_SEM_MODELO_INFORMADO}`,
        nome: `Fiat ${NOME_SEM_MODELO_INFORMADO}`,
      }),
    ).toBe(true);
    expect(
      itemPodioSemModeloInformado("modelos", {
        chave: "volkswagen/gol",
        nome: "Volkswagen Gol",
      }),
    ).toBe(false);
  });
});

describe("selecionarPodioMM", () => {
  it("exclui Sem modelo informado no pódio de modelos", () => {
    const podio = selecionarPodioMM("modelos", modelos, TOTAL_FROTA);
    expect(podio).not.toBeNull();
    expect(podio!.itens).toHaveLength(3);
    expect(podio!.itens.map((i) => i.chave)).toEqual([
      "volkswagen/gol",
      "fiat/uno",
      "ford/ka",
    ]);
    expect(
      podio!.itens.some((i) => i.chave.includes(SLUG_SEM_MODELO_INFORMADO)),
    ).toBe(false);
    expect(itensElegiveisPodioMM("modelos", modelos)[0]!.chave).toBe(
      "volkswagen/gol",
    );
  });

  it("calcula percentual real sobre o total da categoria", () => {
    const podio = selecionarPodioMM("marcas", marcas, TOTAL_FROTA)!;
    expect(podio.itens[0]!.participacao).toBeCloseTo(0.2, 6);
    expect(podio.itens[1]!.participacao).toBeCloseTo(0.15, 6);
    expect(podio.itens[2]!.participacao).toBeCloseTo(0.12, 6);
    const html = htmlPodioMM(podio);
    expect(html).toContain(pct(200_000, TOTAL_FROTA));
    expect(html).toContain(pct(150_000, TOTAL_FROTA));
    expect(html).toContain(pct(120_000, TOTAL_FROTA));
  });

  it("gera links de ficha #/marca e #/modelo", () => {
    expect(hrefFichaPodioMM("marcas", "volkswagen")).toBe("#/marca/volkswagen");
    expect(hrefFichaPodioMM("modelos", "volkswagen/gol")).toBe(
      "#/modelo/volkswagen/gol",
    );
    const marcasHtml = htmlPodioMM(
      selecionarPodioMM("marcas", marcas, TOTAL_FROTA)!,
    );
    const modelosHtml = htmlPodioMM(
      selecionarPodioMM("modelos", modelos, TOTAL_FROTA)!,
    );
    expect(marcasHtml).toContain('href="#/marca/volkswagen"');
    expect(marcasHtml).toContain('href="#/marca/fiat"');
    expect(marcasHtml).toContain('data-mm-podio="marcas"');
    expect(modelosHtml).toContain('href="#/modelo/volkswagen/gol"');
    expect(modelosHtml).toContain('href="#/modelo/fiat/uno"');
    expect(modelosHtml).toContain('data-mm-podio="modelos"');
  });

  it("oferece Duelar #1 × #2 com hash do comparador", () => {
    const podio = selecionarPodioMM("marcas", marcas, TOTAL_FROTA)!;
    expect(podio.hrefDuelo).toBe("#/comparar/marcas?itens=volkswagen,fiat");
    expect(rotuloDueloPodioMM(podio)).toBe("Duelar #1 × #2");
    const html = htmlPodioMM(podio);
    expect(html).toContain("Duelar #1 × #2");
    expect(html).toContain("data-mm-podio-duelo");
    expect(html).toContain(podio.hrefDuelo!);
    expect(html).toContain(
      'class="mm-podio mm-ranking-ux marcas-leitura rankings-tabela"',
    );

    expect(
      hrefDueloPodioMM("modelos", [
        { chave: "volkswagen/gol" },
        { chave: "fiat/uno" },
      ]),
    ).toBe("#/comparar/modelos?itens=volkswagen/gol,fiat/uno");
  });

  it("preserva ?com_modelo=1 no duelo de marcas e exclui Sem modelo do atalho", () => {
    const com = selecionarPodioMM("marcas", marcas, TOTAL_FROTA, {
      comModelo: true,
    })!;
    expect(com.hrefDuelo).toBe(
      "#/comparar/marcas?itens=volkswagen,fiat&com_modelo=1",
    );
    expect(hrefDueloPodioMM("marcas", marcas, true)).toBe(
      "#/comparar/marcas?itens=volkswagen,fiat&com_modelo=1",
    );

    const podioModelos = selecionarPodioMM("modelos", modelos, TOTAL_FROTA)!;
    expect(podioModelos.hrefDuelo).toBe(
      "#/comparar/modelos?itens=volkswagen/gol,fiat/uno",
    );
    expect(podioModelos.hrefDuelo).not.toContain(SLUG_SEM_MODELO_INFORMADO);
  });

  it("adapta o pódio quando o filtro deixa 1–2 itens", () => {
    const filtradas = marcas.slice(0, 2);
    const podio = selecionarPodioMM("marcas", filtradas, TOTAL_FROTA, {
      nacionais: marcas,
      preferirNacionalSeVazio: true,
    })!;
    expect(podio.nacional).toBe(false);
    expect(podio.rotulo).toBe("Top 3");
    expect(podio.itens).toHaveLength(2);
    expect(podio.hrefDuelo).toBe("#/comparar/marcas?itens=volkswagen,fiat");
  });

  it("com filtro vazio usa Top 3 no Brasil quando nacionais existem", () => {
    const podio = selecionarPodioMM("marcas", [], TOTAL_FROTA, {
      nacionais: marcas,
      preferirNacionalSeVazio: true,
    })!;
    expect(podio.nacional).toBe(true);
    expect(podio.rotulo).toBe("Top 3 no Brasil");
    expect(podio.itens).toHaveLength(3);
    expect(htmlPodioMM(podio)).toContain("Top 3 no Brasil");
  });
});

describe("integração nas listagens #/ranking?tipo=marcas|modelos", () => {
  it("ranking-mm-vista monta o pódio nas abas marcas e modelos", () => {
    const vista = readFileSync(
      new URL("./ranking-mm-vista.ts", import.meta.url),
      "utf8",
    );
    expect(vista).toContain('from "./mm-podio"');
    expect(vista).toContain("selecionarPodioMM");
    expect(vista).toContain("htmlPodioMM");
    expect(vista).toContain("faixaPodio");
  });

  it("medals reutilizam contraste WCAG AA --rm-podio-*", () => {
    const html = htmlPodioMM(selecionarPodioMM("marcas", marcas, TOTAL_FROTA)!);
    expect(html).toContain("rm-pos-podio-1");
    expect(html).toContain("rm-pos-podio-2");
    expect(html).toContain("rm-pos-podio-3");
    expect(html).toContain('title="Volkswagen"');
  });
});

describe("CSS dedicado mm-podio-moderno", () => {
  const css = readFileSync(
    new URL("./mm-podio-moderno.css", import.meta.url),
    "utf8",
  );
  const fonte = readFileSync(new URL("./mm-podio.ts", import.meta.url), "utf8");
  const detalhe = readFileSync(
    new URL("./mm-detalhe-ui.ts", import.meta.url),
    "utf8",
  );

  it("é importado por mm-podio e mm-detalhe-ui (isolamento)", () => {
    expect(fonte).toContain('import "./mm-podio-moderno.css"');
    expect(detalhe).toContain('import "./mm-podio-moderno.css"');
    expect(fonte).not.toContain('import "./style.css"');
  });

  it("grid 3 colunas, empilhamento mobile e truncamento de nomes", () => {
    expect(css).toContain(".mm-podio-lista");
    expect(css).toMatch(
      /\.mm-podio-lista\s*\{[^}]*grid-template-columns:\s*repeat\(3,/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*640px\)\s*\{[^}]*\.mm-podio-lista[^}]*grid-template-columns:\s*1fr/s,
    );
    expect(css).toMatch(/\.mm-podio-nome\s*\{[^}]*text-overflow:\s*ellipsis/s);
    expect(css).toMatch(/\.mm-podio-qtd\s*\{[^}]*tabular-nums/s);
    expect(css).toMatch(/\.mm-podio-pct\s*\{[^}]*tabular-nums/s);
    expect(css).toMatch(/\.mm-podio-medalha\s*\{[^}]*tabular-nums/s);
    expect(css).toMatch(/min-height:\s*44px/);
  });

  it("bordas ouro/prata/bronze, elevação e hover/focus-within", () => {
    expect(css).toContain("--mm-podio-ouro");
    expect(css).toContain("--mm-podio-prata");
    expect(css).toContain("--mm-podio-bronze");
    expect(css).toMatch(/\.mm-podio-card-1\s*\{[^}]*border-color:/s);
    expect(css).toMatch(/\.mm-podio-card-2\s*\{[^}]*border-color:/s);
    expect(css).toMatch(/\.mm-podio-card-3\s*\{[^}]*border-color:/s);
    expect(css).toMatch(
      /\.mm-podio-card-1 \.mm-podio-medalha\s*\{[^}]*border-color:/s,
    );
    expect(css).toContain("--mm-podio-sombra-hover");
    expect(css).toMatch(/\.mm-podio-card:hover/);
    expect(css).toMatch(/\.mm-podio-card:focus-within/);
    expect(css).toMatch(/\.mm-podio-card\s*\{[^}]*transition:/s);
  });

  it("modo escuro, focus-visible, 360px, reduced-motion e print", () => {
    expect(css).toContain('html[data-tema="escuro"]');
    expect(css).toMatch(/html\[data-tema="escuro"\][\s\S]*\.mm-podio-card-1/);
    expect(css).toMatch(/\.mm-podio-link:focus-visible/);
    expect(css).toMatch(/\.mm-podio-duelo:focus-visible/);
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*\.mm-podio[\s\S]*max-width:\s*100%/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*overflow-x:\s*clip/s,
    );
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media \(prefers-reduced-motion:\s*reduce\)[\s\S]*transition:\s*none/s,
    );
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toMatch(/@media print\s*\{[\s\S]*\.mm-podio-duelo/);
    expect(css).toMatch(/@media print[\s\S]*\.mm-detalhe \.mm-detalhe-acoes/);
  });
});
