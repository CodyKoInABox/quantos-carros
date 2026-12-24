import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodificarIndice } from "./mm";
import {
  HASH_DUELO_MODELOS,
  botaoLimparFiltroRanking,
  htmlAcaoPrimariaCatalogoMM,
  htmlAcoesRapidasCatalogoMM,
  htmlCabecalhoLinhaRankingMM,
  htmlCelulaQtdRankingMM,
  htmlChipsFiltroCatalogoMM,
  htmlItemAbrirPesquisaCatalogoMM,
  htmlItensSecundariosCatalogoMM,
  htmlKpisCatalogoMM,
  htmlPosicaoOficialRanking,
  hrefMapaCatalogoMM,
  hrefPesquisaCatalogoMM,
  kpisCatalogoMM,
  larguraBarraRanking,
  maxQtdRankingMM,
  textoSubtituloCatalogoMM,
} from "./ranking-mm-ux";
import {
  ESTADO_MM_PADRAO,
  filtrarLinhasRankingMM,
  montarRankingMM,
  textoContagemRankingMM,
  type ItemRankingMM,
} from "./ranking-mm";

const indice = decodificarIndice(
  JSON.parse(
    readFileSync(
      new URL("../public/data/mm/indice.json", import.meta.url),
      "utf8",
    ),
  ),
);

describe("kpisCatalogoMM", () => {
  it("conta marcas, modelos e frota do índice (grupo veiculo)", () => {
    const k = kpisCatalogoMM(indice);
    expect(k.comModelo).toBe(false);
    expect(k.marcas).toBeGreaterThan(100);
    expect(k.modelos).toBeGreaterThan(1000);
    expect(k.frota).toBe(indice.fonte.total_municipios);
    expect(k.frotaIgnorada).toBe(0);
    expect(k.marcas).toBe(
      indice.marcas.filter((m) => m.grupo === "veiculo").length,
    );
  });

  it("respeita ?com_modelo=1 e nunca conta Sem modelo informado", () => {
    const off = kpisCatalogoMM(indice, { comModelo: false });
    const on = kpisCatalogoMM(indice, { comModelo: true });
    expect(on.comModelo).toBe(true);
    expect(on.modelos).toBeLessThan(off.modelos);
    expect(on.frota).toBeLessThan(off.frota);
    expect(on.frotaIgnorada).toBeGreaterThan(0);
    expect(on.marcas).toBe(off.marcas);
    const html = htmlKpisCatalogoMM(on);
    expect(html).toContain("Marcas");
    expect(html).toContain("Modelos");
    expect(html).toContain("Frota classificada");
    expect(html).toContain("Sem modelo informado");
    expect(html).toContain(on.marcas.toLocaleString("pt-BR"));
  });
});

describe("ações e filtros do catálogo", () => {
  it("Abrir na Pesquisa no menu Mais ações (com URL dos filtros)", () => {
    const overflow = htmlItemAbrirPesquisaCatalogoMM();
    expect(overflow).toContain("#/pesquisa");
    expect(overflow).toContain("Abrir na Pesquisa");
    expect(overflow).toContain("rm-mais-acoes-item");
    expect(overflow).not.toContain("rm-acao-primaria");
    expect(overflow).not.toContain("Abrir recorte");
    expect(overflow).not.toContain("Exclusivos");

    // Helper legado do botão destacado (não usado no chrome de #/ranking).
    const primaria = htmlAcaoPrimariaCatalogoMM();
    expect(primaria).toContain("rm-acao-primaria");
    expect(primaria).toContain("Abrir na Pesquisa");

    const rapidas = htmlAcoesRapidasCatalogoMM();
    expect(rapidas).toContain("Abrir na Pesquisa");
    expect(rapidas).not.toContain("Exclusivos");
    expect(rapidas).not.toContain("Duelo de Modelos");
    expect(rapidas).not.toContain("Abrir recorte");

    const g = globalThis as {
      window?: { location: { pathname: string; search: string; hash: string } };
    };
    const prev = g.window;
    g.window = {
      location: { pathname: "/quantos-carros/", search: "", hash: "#/ranking" },
    };
    try {
      const hrefSp = hrefPesquisaCatalogoMM("SP");
      expect(hrefSp).toContain("local=uf%3Asp");
      const secundarias = htmlItensSecundariosCatalogoMM("SP", {
        hrefPesquisa: hrefSp,
      });
      expect(secundarias).toContain("Abrir na Pesquisa");
      expect(secundarias).toContain(hrefSp);
      expect(secundarias.indexOf("Abrir na Pesquisa")).toBeLessThan(
        secundarias.indexOf("Exclusivos"),
      );
      expect(secundarias).toContain("#/exclusivos");
      expect(secundarias).toContain(HASH_DUELO_MODELOS);
      expect(secundarias).toContain("Duelo de Modelos");
      expect(secundarias).toContain("Exclusivos");
      expect(secundarias).toContain("Ver no mapa");
      expect(hrefMapaCatalogoMM(null)).toBeTruthy();
      expect(textoSubtituloCatalogoMM({ marcas: 2235, modelos: 9433 })).toBe(
        "2.235 marcas · 9.433 modelos",
      );
    } finally {
      if (prev === undefined) delete g.window;
      else g.window = prev;
    }
    expect(HASH_DUELO_MODELOS).toBe("#/comparar/modelos");
  });

  it("chips de filtro e contagem ao vivo", () => {
    const chips = htmlChipsFiltroCatalogoMM([
      { href: "#/ranking", rotulo: "Visão geral", ativo: true },
      { href: "#/ranking?tipo=marcas", rotulo: "Marcas" },
      { href: "#/ranking?tipo=modelos", rotulo: "Modelos" },
    ]);
    expect(chips).toContain('aria-current="true"');
    expect(chips).toContain("Visão geral");
    expect(chips).toContain("#/ranking?tipo=modelos");

    expect(textoContagemRankingMM(3, 10, true, "marcas")).toBe(
      "Mostrando 3 de 10 marcas",
    );
    expect(textoContagemRankingMM(0, 10, true, "modelos")).toMatch(
      /Nenhum modelo corresponde/,
    );
    expect(textoContagemRankingMM(10, 10, false, "marcas")).toBe("10 marcas");
  });

  it("vista do ranking liga limpar, pódio, barra e atalhos", () => {
    const vista = readFileSync(
      new URL("./ranking-mm-vista.ts", import.meta.url),
      "utf8",
    );
    expect(vista).toContain("textoContagemRankingMM");
    expect(vista).toContain("data-rmm-limpar");
    expect(vista).toContain("htmlLimparFiltrosRankingSeAtivo");
    expect(vista).toContain("limparFiltrosRankingMMPreservandoTipo");
    expect(vista).toContain("htmlCabecalhoLinhaRankingMM");
    expect(vista).toContain("htmlCelulaQtdRankingMM");
    expect(vista).toContain("maxQtdRankingMM");
    expect(vista).toContain("htmlPainelFiltrosRanking");
    expect(vista).toContain("htmlBarraRanking");
    expect(vista).toContain("abasRanking");
    expect(vista).toContain("HASH_DUELO_MODELOS");
    expect(vista).toContain("HASH_PESQUISA");
    expect(vista).toContain('id="rmm"');
    expect(vista).toContain("posição mantida no ranking completo");
  });
});

describe("busca instantânea, barra e com_modelo no ranking MM", () => {
  const itens: ItemRankingMM[] = [
    { id: 0, nome: "Volkswagen Gol", chave: "volkswagen/gol", qtd: 9000 },
    { id: 1, nome: "Fiat Uno", chave: "fiat/uno", qtd: 8000 },
    { id: 2, nome: "Citroën C3", chave: "citroen/c3", qtd: 7000 },
    { id: 3, nome: "Toyota Corolla", chave: "toyota/corolla", qtd: 6000 },
    {
      id: 4,
      nome: "Sem modelo informado",
      chave: "fiat/sem-modelo-informado",
      qtd: 5000,
    },
    { id: 5, nome: "Honda CG 160", chave: "honda/cg-160", qtd: 4000 },
  ];

  it("busca sem acentos preserva a posição oficial no ranking completo", () => {
    const { linhas } = montarRankingMM(
      itens,
      { ...ESTADO_MM_PADRAO, tipo: "modelos" },
      null,
      "modelos",
    );
    const c3 = linhas.find((l) => l.chave === "citroen/c3")!;
    expect(c3.pos).toBe(3);

    const filtradas = filtrarLinhasRankingMM(linhas, "citroen");
    expect(filtradas).toHaveLength(1);
    expect(filtradas[0]!.pos).toBe(3);
    expect(filtradas[0]!.pos).toBe(c3.pos);

    const semAcento = filtrarLinhasRankingMM(linhas, "CITROEN");
    const comAcento = filtrarLinhasRankingMM(linhas, "Citroën");
    expect(semAcento.map((l) => l.chave)).toEqual(
      comAcento.map((l) => l.chave),
    );
    expect(semAcento[0]!.pos).toBe(3);

    // Badge oficial #3 — nunca vira #1 só porque o filtro deixou um item.
    const cab = htmlCabecalhoLinhaRankingMM(
      filtradas[0]!.pos,
      '<a href="#/modelo/citroen/c3">Citroën C3</a>',
    );
    expect(cab).toContain("rmm-linha-cab");
    expect(cab).toContain("rmm-linha-nome");
    expect(cab).toContain("rm-pos-podio-3");
    expect(cab).toContain("#3");
    expect(cab).not.toContain("#1");
    expect(htmlPosicaoOficialRanking(88)).toContain("#88");
  });

  it("calcula largura proporcional da barra (0, empate e parcial)", () => {
    expect(maxQtdRankingMM([])).toBe(0);
    expect(maxQtdRankingMM([{ qtd: 0 }, { qtd: 0 }])).toBe(0);
    expect(maxQtdRankingMM([{ qtd: 10 }, { qtd: 40 }, { qtd: 25 }])).toBe(40);

    const lider = maxQtdRankingMM(itens);
    expect(lider).toBe(9000);
    expect(larguraBarraRanking(0, lider)).toBe(0);
    expect(larguraBarraRanking(9000, lider)).toBe(100); // empate / líder
    expect(larguraBarraRanking(4500, lider)).toBe(50);
    expect(larguraBarraRanking(null, lider)).toBe(0);
    expect(larguraBarraRanking(100, 0)).toBe(0);

    const celLider = htmlCelulaQtdRankingMM(9000, lider, true);
    expect(celLider).toContain('style="width:100.0%"');
    expect(celLider).toContain("rmm-destaque");
    expect(celLider).toContain('data-rotulo="Quantidade"');
    expect(celLider).toContain("rm-barra-inline");

    const celZero = htmlCelulaQtdRankingMM(0, lider);
    expect(celZero).toContain('style="width:0.0%"');
    expect(celZero).not.toContain("rmm-destaque");
  });

  it('respeita ?com_modelo=1 e ignora "Sem modelo informado"', () => {
    const semFiltro = montarRankingMM(
      itens,
      { ...ESTADO_MM_PADRAO, tipo: "modelos" },
      null,
      "modelos",
    );
    const comFiltro = montarRankingMM(
      itens,
      { ...ESTADO_MM_PADRAO, tipo: "modelos", comModelo: true },
      null,
      "modelos",
    );
    expect(semFiltro.linhas.some((l) => l.chave.includes("sem-modelo"))).toBe(
      true,
    );
    expect(comFiltro.linhas.every((l) => !l.chave.includes("sem-modelo"))).toBe(
      true,
    );
    expect(comFiltro.linhas).toHaveLength(semFiltro.linhas.length - 1);

    // Busca sobre o ranking com_modelo ainda preserva posições oficiais.
    const honda = comFiltro.linhas.find((l) => l.chave === "honda/cg-160")!;
    const filtradas = filtrarLinhasRankingMM(comFiltro.linhas, "honda");
    expect(filtradas).toHaveLength(1);
    expect(filtradas[0]!.pos).toBe(honda.pos);
    expect(filtradas[0]!.nome).not.toMatch(/Sem modelo informado/i);
  });

  it("botão Limpar usa data-rmm-limpar e rótulo curto", () => {
    const btn = botaoLimparFiltroRanking("data-rmm-limpar");
    expect(btn).toContain("data-rmm-limpar");
    expect(btn).toContain(">Limpar<");
    expect(
      botaoLimparFiltroRanking("data-rmm-limpar", "Limpar filtro"),
    ).toContain("Limpar filtro");
  });
});
