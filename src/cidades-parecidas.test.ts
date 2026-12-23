import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  calcularCidadesParecidas,
  diferencaPercentualPorte,
  distanciaPorte,
  elegivel,
  hashCompararMunicipios,
  htmlDeltaPorte,
  htmlMetasSecundariasParecida,
  htmlMiniBarraPorte,
  htmlNomeCidadeParecida,
  larguraBarraProporcional,
  rotuloAriaComparar,
  selecionarParecidas,
  temFrotaValida,
  temPopulacaoValida,
  type EntradaParecida,
} from "./cidades-parecidas";
import type { Dados, Frota, Meta, Municipios } from "./dados";
import {
  CHAVE_FAVORITOS,
  ehFavorito,
  ligarBotoesFavorito,
  rotuloAcessivelFavorito,
} from "./favoritos";

function entrada(
  codigo: string,
  nome: string,
  uf: string,
  populacao: number,
  total: number | null,
): EntradaParecida {
  return { codigo, nome, uf, populacao, total };
}

function dadosFake(
  municipios: Municipios,
  totais: Record<string, number>,
): Dados {
  const frota: Frota = {
    mes: "2026-01",
    colunas: ["TOTAL"],
    municipios: Object.fromEntries(
      Object.entries(totais).map(([c, t]) => [c, [t]]),
    ),
  };
  const meta = {
    mes_referencia: "2026-01",
    ufs: { SP: "São Paulo", DF: "Distrito Federal", RJ: "Rio de Janeiro" },
    populacao: { ano: 2024, fonte: "", url: "" },
    senatran: {
      fonte: "",
      pagina: "",
      arquivo: "",
      url: "",
      modificado_em: null,
      total_nacional: null,
      municipio_nao_informado: { por_uf: {}, total: 0 },
    },
    malha: { fonte: "", url: "" },
    nomes: { fonte: "", url: "" },
    tipos: [{ coluna: "TOTAL", rotulo: "Total" }],
  } as Meta;
  return {
    meta,
    municipios,
    frota,
    topo: {
      type: "Topology",
      objects: { municipios: { type: "GeometryCollection", geometries: [] } },
      arcs: [],
    },
  };
}

describe("temPopulacaoValida / temFrotaValida", () => {
  it("exige população e frota positivas", () => {
    expect(temPopulacaoValida(1)).toBe(true);
    expect(temPopulacaoValida(0)).toBe(false);
    expect(temPopulacaoValida(-3)).toBe(false);
    expect(temFrotaValida(10)).toBe(true);
    expect(temFrotaValida(0)).toBe(false);
    expect(temFrotaValida(null)).toBe(false);
  });
});

describe("distanciaPorte", () => {
  it("usa distância relativa por log quando ambos são positivos", () => {
    expect(distanciaPorte(500_000, 500_000)).toBe(0);
    expect(distanciaPorte(400_000, 500_000)).toBeCloseTo(
      Math.abs(Math.log(400_000 / 500_000)),
    );
    // 400k fica mais perto de 500k do que 100k
    expect(distanciaPorte(400_000, 500_000)).toBeLessThan(
      distanciaPorte(100_000, 500_000),
    );
  });

  it("cai para diferença absoluta sem valores positivos", () => {
    expect(distanciaPorte(0, 100)).toBe(100);
    expect(distanciaPorte(50, 0)).toBe(50);
  });
});

describe("selecionarParecidas", () => {
  const atual = entrada("A", "Atual", "SP", 500_000, 400_000);

  it("escolhe pelos mais próximos em população e exclui a atual", () => {
    const peers = selecionarParecidas(atual, [
      atual,
      entrada("B", "Quase", "SP", 480_000, 1),
      entrada("C", "Longe", "SP", 50_000, 1),
      entrada("D", "Médio", "SP", 520_000, 1),
      entrada("E", "Outro estado", "RJ", 501_000, 1),
    ]);
    // |log(501/500)| < |log(520/500)| < |log(480/500)| < |log(50/500)|
    expect(peers.map((p) => p.codigo)).toEqual(["E", "D", "B", "C"]);
    expect(peers.every((p) => p.codigo !== "A")).toBe(true);
  });

  it("desempata por código quando a distância é igual", () => {
    const peers = selecionarParecidas(
      entrada("Z", "Z", "SP", 100, 10),
      [entrada("20", "Dois", "SP", 200, 1), entrada("10", "Um", "SP", 200, 1)],
      2,
    );
    expect(peers.map((p) => p.codigo)).toEqual(["10", "20"]);
  });

  it("ignora candidatos sem população quando a atual tem população", () => {
    const peers = selecionarParecidas(atual, [
      entrada("B", "Ok", "SP", 490_000, 1),
      entrada("C", "Sem pop", "SP", 0, 999_999),
    ]);
    expect(peers.map((p) => p.codigo)).toEqual(["B"]);
    expect(elegivel(atual, entrada("C", "Sem pop", "SP", 0, 1))).toBe(false);
  });

  it("sem população na atual, ranqueia pela frota total", () => {
    const semPop = entrada("A", "Atual", "SP", 0, 100_000);
    const peers = selecionarParecidas(semPop, [
      entrada("B", "Perto", "SP", 0, 95_000),
      entrada("C", "Longe", "SP", 0, 10_000),
      entrada("D", "Sem frota", "SP", 0, null),
      entrada("E", "Zero", "SP", 0, 0),
    ]);
    expect(peers.map((p) => p.codigo)).toEqual(["B", "C"]);
  });
});

describe("calcularCidadesParecidas", () => {
  it("prefere a mesma UF e monta a URL de comparar com as 2 mais próximas", () => {
    const municipios: Municipios = {
      "3509502": { nome: "Campinas", uf: "SP", populacao: 500_000 },
      "3501608": { nome: "Americana", uf: "SP", populacao: 480_000 },
      "3518800": { nome: "Guarulhos", uf: "SP", populacao: 520_000 },
      "3534401": { nome: "Osasco", uf: "SP", populacao: 450_000 },
      "3547809": { nome: "Santo André", uf: "SP", populacao: 540_000 },
      "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 501_000 },
    };
    const totais: Record<string, number> = {
      "3509502": 400_000,
      "3501608": 300_000,
      "3518800": 310_000,
      "3534401": 290_000,
      "3547809": 320_000,
      "3304557": 500_000,
    };
    const r = calcularCidadesParecidas(
      dadosFake(municipios, totais),
      "3509502",
    );
    expect(r).not.toBeNull();
    expect(r!.escopo).toBe("uf");
    expect(r!.subtitulo).toBe("Mesmo porte em SP");
    expect(r!.peers).toHaveLength(4);
    expect(r!.peers.every((p) => p.uf === "SP")).toBe(true);
    expect(r!.peers.map((p) => p.codigo)).not.toContain("3509502");
    // |log(520/500)| < |log(480/500)| → Guarulhos antes de Americana
    expect(r!.peers.map((p) => p.codigo)).toEqual([
      "3518800",
      "3501608",
      "3547809",
      "3534401",
    ]);
    expect(r!.hashCompararTop2).toBe(
      "#/comparar?cidades=3509502,3518800,3501608",
    );
    expect(r!.peers[0]!.hashComparar).toBe(
      "#/comparar?cidades=3509502,3518800",
    );
    expect(r!.peers[0]!.hash).toBe("#/municipio/3518800-guarulhos");
  });

  it("em Brasília/DF (só 1 município) cai para o Brasil", () => {
    const municipios: Municipios = {
      "5300108": { nome: "Brasília", uf: "DF", populacao: 3_000_000 },
      "3550308": { nome: "São Paulo", uf: "SP", populacao: 12_000_000 },
      "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 6_000_000 },
      "3106200": { nome: "Belo Horizonte", uf: "MG", populacao: 2_500_000 },
      "2927408": { nome: "Salvador", uf: "BA", populacao: 2_800_000 },
      "2304400": { nome: "Fortaleza", uf: "CE", populacao: 2_700_000 },
    };
    const totais = Object.fromEntries(
      Object.keys(municipios).map((c) => [c, 1_000_000]),
    );
    const r = calcularCidadesParecidas(
      dadosFake(municipios, totais),
      "5300108",
    );
    expect(r!.escopo).toBe("brasil");
    expect(r!.subtitulo).toBe("Mesmo porte no Brasil");
    expect(r!.peers).toHaveLength(4);
    expect(r!.peers.map((p) => p.codigo)).not.toContain("5300108");
    // Mais próximas em população de 3M: Salvador 2.8M, Fortaleza 2.7M, BH 2.5M…
    expect(r!.peers[0]!.codigo).toBe("2927408");
    expect(r!.peers[1]!.codigo).toBe("2304400");
    expect(r!.hashCompararTop2).toBe(
      "#/comparar?cidades=5300108,2927408,2304400",
    );
  });

  it("com população zero, usa frota e ainda exclui a atual", () => {
    const municipios: Municipios = {
      "1000001": { nome: "Sem Pop", uf: "SP", populacao: 0 },
      "1000002": { nome: "A", uf: "SP", populacao: 0 },
      "1000003": { nome: "B", uf: "SP", populacao: 0 },
      "1000004": { nome: "C", uf: "SP", populacao: 0 },
      "1000005": { nome: "D", uf: "SP", populacao: 0 },
    };
    const totais = {
      "1000001": 100_000,
      "1000002": 98_000,
      "1000003": 102_000,
      "1000004": 50_000,
      "1000005": 200_000,
    };
    const r = calcularCidadesParecidas(
      dadosFake(municipios, totais),
      "1000001",
    );
    expect(r!.escopo).toBe("uf");
    // |log(102k/100k)| < |log(98k/100k)|
    expect(r!.peers.map((p) => p.codigo)).toEqual([
      "1000003",
      "1000002",
      "1000004",
      "1000005",
    ]);
    expect(r!.hashCompararTop2).toBe(
      "#/comparar?cidades=1000001,1000003,1000002",
    );
  });

  it("retorna null para código inexistente", () => {
    expect(calcularCidadesParecidas(dadosFake({}, {}), "9999999")).toBeNull();
  });
});

describe("diferencaPercentualPorte", () => {
  it("formata +/− em inteiro e marca empate como mesmo porte", () => {
    expect(diferencaPercentualPorte(104, 100)).toEqual({
      pct: 4,
      rotulo: "+4%",
      classe: "mais",
    });
    expect(diferencaPercentualPorte(98, 100)).toEqual({
      pct: -2,
      rotulo: "−2%",
      classe: "menos",
    });
    const empate = diferencaPercentualPorte(100.2, 100);
    expect(empate.classe).toBe("igual");
    expect(empate.rotulo).toBe("mesmo porte");
    expect(empate.pct).toBeCloseTo(0.2);
  });

  it("trata divisão por zero, null e valores inválidos", () => {
    expect(diferencaPercentualPorte(10, 0)).toEqual({
      pct: null,
      rotulo: "–",
      classe: "nulo",
    });
    expect(diferencaPercentualPorte(null, 100).classe).toBe("nulo");
    expect(diferencaPercentualPorte(50, null).classe).toBe("nulo");
    expect(diferencaPercentualPorte(Number.NaN, 10).classe).toBe("nulo");
    expect(diferencaPercentualPorte(10, Number.POSITIVE_INFINITY).classe).toBe(
      "nulo",
    );
  });
});

describe("larguraBarraProporcional", () => {
  it("escala 0–100 frente ao máximo e corta acima de 100", () => {
    expect(larguraBarraProporcional(50, 100)).toBe(50);
    expect(larguraBarraProporcional(100, 100)).toBe(100);
    expect(larguraBarraProporcional(25, 100)).toBe(25);
    expect(larguraBarraProporcional(200, 100)).toBe(100);
  });

  it("retorna 0 em bordas (zero, null, max inválido)", () => {
    expect(larguraBarraProporcional(0, 100)).toBe(0);
    expect(larguraBarraProporcional(null, 100)).toBe(0);
    expect(larguraBarraProporcional(50, 0)).toBe(0);
    expect(larguraBarraProporcional(Number.NaN, 100)).toBe(0);
    expect(larguraBarraProporcional(-10, 100)).toBe(0);
  });
});

describe("hash e aria do Comparar 1-clique", () => {
  it("gera #/comparar?cidades=atual,peer e rótulo acessível", () => {
    expect(hashCompararMunicipios("3550308", "3304557")).toBe(
      "#/comparar?cidades=3550308,3304557",
    );
    expect(rotuloAriaComparar("São Paulo", "Rio de Janeiro")).toBe(
      "Comparar São Paulo com Rio de Janeiro",
    );
  });

  it("ignora códigos inválidos e cai para #/comparar se nenhum sobrar", () => {
    // Código vazio é descartado; o peer válido permanece sozinho.
    expect(hashCompararMunicipios("", "3304557")).toBe(
      "#/comparar?cidades=3304557",
    );
    expect(hashCompararMunicipios("abc", "def")).toBe("#/comparar");
  });
});

describe("estrela de favoritar em Cidades de porte parecido (#/municipio)", () => {
  const SP = {
    codigo: "3550308",
    nome: "São Paulo",
    uf: "SP",
    hash: "#/municipio/3550308-sao-paulo",
  };
  const RJ = {
    codigo: "3304557",
    nome: "Rio de Janeiro",
    uf: "RJ",
    hash: "#/municipio/3304557-rio-de-janeiro",
  };

  function armazem(inicial: Record<string, string> = {}) {
    const store = { ...inicial };
    return {
      getItem: (k: string) => (k in store ? store[k]! : null),
      setItem: (k: string, v: string) => {
        store[k] = v;
      },
      removeItem: (k: string) => {
        delete store[k];
      },
    };
  }

  it("renderiza estrela favorita vs. não (aria-pressed e label contextual)", () => {
    const store = armazem({
      [CHAVE_FAVORITOS]: JSON.stringify([SP.codigo]),
    });
    const hSp = htmlNomeCidadeParecida(SP, { armazem: store });
    const hRj = htmlNomeCidadeParecida(RJ, { armazem: store });

    expect(hSp).toContain('data-favorito="3550308"');
    expect(hSp).toContain('data-favorito-nome="São Paulo"');
    expect(hSp).toContain('data-favorito-uf="SP"');
    expect(hSp).toContain('aria-label="Remover São Paulo (SP) das favoritas"');
    expect(hSp).toContain('title="Remover São Paulo (SP) das favoritas"');
    expect(hSp).toMatch(
      /data-favorito="3550308"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-favorito="3550308"/,
    );
    expect(hSp).toContain("favorito-icone-cheia");
    expect(hSp).toContain('class="sr-only"');
    expect(hSp).toContain("btn-favorito");
    expect(hSp).toContain("pp-nome-fav");
    expect(hSp).toContain("São Paulo");
    expect(hSp).toContain(`href="#/municipio/3550308-sao-paulo"`);
    expect(hSp).toContain('class="pp-uf"');

    expect(hRj).toContain('data-favorito="3304557"');
    expect(hRj).toContain('data-favorito-nome="Rio de Janeiro"');
    expect(hRj).toContain('data-favorito-uf="RJ"');
    expect(hRj).toContain('aria-label="Favoritar Rio de Janeiro (RJ)"');
    expect(hRj).toContain('title="Favoritar Rio de Janeiro (RJ)"');
    expect(hRj).toMatch(
      /data-favorito="3304557"[^>]*aria-pressed="false"|aria-pressed="false"[^>]*data-favorito="3304557"/,
    );
    expect(hRj).toContain("favorito-icone");
    expect(hRj).not.toContain("favorito-icone-cheia");
  });

  it("página do município usa htmlNomeCidadeParecida nos cartões", () => {
    const pagina = readFileSync(
      new URL("./municipio.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("htmlNomeCidadeParecida");
    expect(pagina).toContain("htmlDeltaPorte");
    expect(pagina).toContain("htmlMiniBarraPorte");
    expect(pagina).toContain("htmlMetasSecundariasParecida");
    expect(pagina).toContain("pp-item");
    expect(pagina).toContain("Cidades de porte parecido");
    expect(pagina).toContain("rotuloAriaComparar");
    expect(pagina).toContain("pp-comparativo");
    const modulo = readFileSync(
      new URL("./cidades-parecidas.ts", import.meta.url),
      "utf8",
    );
    expect(modulo).toContain("soIcone: true");
    expect(modulo).toContain("botaoFavorito");
    expect(modulo).toContain('import "./parecidas-moderno.css"');
    expect(modulo).toContain('import "./composicao-parecidas-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
    expect(modulo).not.toContain("Sem modelo informado");
    const cssBase = readFileSync(
      new URL("./style.css", import.meta.url),
      "utf8",
    );
    expect(cssBase).toContain(".pp-item .btn-favorito");
    expect(cssBase).toContain(".pp-barra-trilha");
    expect(cssBase).toMatch(/\.pp-comparar\s*\{[^}]*min-height:\s*44px/s);
    expect(cssBase).toMatch(/@media print[\s\S]*\.pp-comparar/);
    const cssModerno = readFileSync(
      new URL("./parecidas-moderno.css", import.meta.url),
      "utf8",
    );
    expect(cssModerno).toContain(".pp-secao");
    expect(cssModerno).toContain(".pp-mais");
    expect(cssModerno).toContain('data-tema="escuro"');
    expect(cssModerno).toContain(":focus-visible");
    expect(cssModerno).toContain("@media (prefers-reduced-motion: reduce)");
    expect(cssModerno).toContain("@media print");
    expect(cssModerno).toContain("@media (max-width: 360px)");
    expect(cssModerno).toMatch(/min-height:\s*44px/);
    expect(cssBase).not.toContain("parecidas-moderno");
    expect(cssBase).not.toContain("composicao-parecidas-moderno");
    const cssComp = readFileSync(
      new URL("./composicao-parecidas-moderno.css", import.meta.url),
      "utf8",
    );
    expect(cssComp).toContain("tabular-nums");
    expect(cssComp).toContain(".pp-secao");
    expect(cssComp).toContain("@media print");
  });

  it("alterna favorito no clique e atualiza aria-pressed/label", () => {
    const store = armazem();
    const attrs = new Map<string, string>([
      ["data-favorito", SP.codigo],
      ["data-favorito-nome", SP.nome],
      ["data-favorito-uf", SP.uf],
      ["aria-pressed", "false"],
      ["aria-label", rotuloAcessivelFavorito(false, SP.nome, SP.uf)],
      ["title", rotuloAcessivelFavorito(false, SP.nome, SP.uf)],
    ]);
    const span = { textContent: "Favoritar" };
    let iconeHtml = "vazia";
    const botao = {
      getAttribute: (n: string) => attrs.get(n) ?? null,
      setAttribute: (n: string, v: string) => {
        attrs.set(n, v);
      },
      querySelector: (sel: string) => {
        if (sel === "span") return span;
        if (sel === ".favorito-icone") {
          return {
            get className() {
              return iconeHtml === "cheia"
                ? "favorito-icone favorito-icone-cheia"
                : "favorito-icone";
            },
            set outerHTML(html: string) {
              iconeHtml = html.includes("favorito-icone-cheia")
                ? "cheia"
                : "vazia";
            },
          };
        }
        return null;
      },
      insertAdjacentHTML() {
        /* no-op */
      },
      closest(sel: string) {
        return sel === "[data-favorito]" ? botao : null;
      },
    };
    const ouvintes = new Set<EventListener>();
    const raiz = {
      addEventListener(_t: string, fn: EventListener) {
        ouvintes.add(fn);
      },
      removeEventListener(_t: string, fn: EventListener) {
        ouvintes.delete(fn);
      },
      querySelectorAll(sel: string) {
        return sel === "[data-favorito]" ? [botao] : [];
      },
    } as unknown as ParentNode;
    const aoMudar = vi.fn();
    const limpar = ligarBotoesFavorito(raiz, aoMudar, store);

    for (const fn of ouvintes) fn({ target: botao } as unknown as Event);
    expect(ehFavorito(SP.codigo, store)).toBe(true);
    expect(botao.getAttribute("aria-pressed")).toBe("true");
    expect(botao.getAttribute("aria-label")).toBe(
      "Remover São Paulo (SP) das favoritas",
    );
    expect(botao.getAttribute("title")).toBe(
      "Remover São Paulo (SP) das favoritas",
    );
    expect(span.textContent).toBe("Favorita");
    expect(iconeHtml).toBe("cheia");
    expect(aoMudar).toHaveBeenCalledTimes(1);

    for (const fn of ouvintes) fn({ target: botao } as unknown as Event);
    expect(ehFavorito(SP.codigo, store)).toBe(false);
    expect(botao.getAttribute("aria-pressed")).toBe("false");
    expect(botao.getAttribute("aria-label")).toBe("Favoritar São Paulo (SP)");
    expect(aoMudar).toHaveBeenCalledTimes(2);

    limpar();
  });
});

describe("markup moderno dos cartões de porte parecido", () => {
  it("htmlDeltaPorte e htmlMiniBarraPorte usam classes pp-*", () => {
    expect(htmlDeltaPorte(104, 100)).toContain("pp-delta-mais");
    expect(htmlDeltaPorte(104, 100)).toContain("+4%");
    expect(htmlDeltaPorte(100.2, 100)).toContain("mesmo porte");
    expect(htmlMiniBarraPorte(50, 100)).toContain("pp-barra-trilha");
    expect(htmlMiniBarraPorte(50, 100)).toContain("width:50.0%");
    expect(htmlMiniBarraPorte(null, 100)).toContain("width:0.0%");
  });

  it("htmlMetasSecundariasParecida usa details e escapa HTML", () => {
    const html = htmlMetasSecundariasParecida([
      { rotulo: "População (2024)", valor: "500.000" },
      { rotulo: "Veículos <1.000>", valor: "10 & 20" },
    ]);
    expect(html).toContain('<details class="pp-mais">');
    expect(html).toContain("<summary>Mais números</summary>");
    expect(html).toContain('class="pp-metas"');
    expect(html).toContain("População (2024)");
    expect(html).toContain("500.000");
    expect(html).toContain("Veículos &lt;1.000&gt;");
    expect(html).toContain("10 &amp; 20");
    expect(html).not.toContain("Sem modelo informado");
  });

  it("htmlMetasSecundariasParecida vazio não rende nada", () => {
    expect(htmlMetasSecundariasParecida([])).toBe("");
  });
});
