import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { lerRota } from "./rotas";
import {
  abaComparar,
  adicionarItem,
  hashCompararMM,
  hashCompararMMAtualizarItens,
  inverterOrdem,
  lerItensComparar,
  moverItem,
  removerItem,
} from "./comparar-mm-rotas";
import {
  CLASSE_CMP_MM_MODERNO,
  EXEMPLOS_COMPARAR_MM,
  celulaLider,
  contarEstadosLiderados,
  dadosDoItem,
  distribuicaoRegioes,
  lideres,
  marcarCompararMmModerno,
  montarGeo,
  resolverItens,
  resumoMM,
  topEstados,
  topModelosDaMarcaComparar,
  topMunicipios,
  totaisMarcaComModelo,
} from "./comparar-mm";
import {
  eModeloSemInformacao,
  lerComModeloDoHash,
  NOME_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import { buscarCatalogoExclusivoDeChave } from "./exclusivos";
import { decodificarBlocoMarca, decodificarIndice } from "./mm";
import type { Dados } from "./dados";
import { CONTRASTE_AA_NORMAL, razaoContraste } from "./contraste";
import {
  PARES_COMPARAR_MARCAS,
  PARES_COMPARAR_MODELOS,
} from "./comparar-ranking-ux";

const lerSrc = (arquivo: string) =>
  readFileSync(new URL("./" + arquivo, import.meta.url), "utf8");

const json = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const indice = decodificarIndice(json("mm/indice.json"));

describe("rotas do comparador de marcas e modelos", () => {
  it("mantém #/comparar e #/comparar?cidades= na aba cidades", () => {
    expect(lerRota("#/comparar")).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "cidades",
      itens: [],
    });
    expect(lerRota("#/comparar?cidades=3550308,3304557")).toEqual({
      pagina: "comparar",
      cidades: ["3550308", "3304557"],
      aba: "cidades",
      itens: [],
    });
  });

  it("lê as abas marcas, modelos, estados e regiões", () => {
    expect(abaComparar("#/comparar/marcas")).toBe("marcas");
    expect(abaComparar("#/comparar/modelos/")).toBe("modelos");
    expect(abaComparar("#/comparar/estados")).toBe("estados");
    expect(abaComparar("#/comparar/regioes")).toBe("regioes");
    expect(abaComparar("#/compararx")).toBeNull();
    expect(abaComparar("#/comparar/outra")).toBeNull();
    expect(
      lerRota("#/comparar/marcas?itens=volkswagen,fiat,chevrolet"),
    ).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "marcas",
      itens: ["volkswagen", "fiat", "chevrolet"],
    });
    expect(
      lerRota(
        "#/comparar/modelos?itens=volkswagen/gol,fiat/uno,chevrolet/onix",
      ),
    ).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "modelos",
      itens: ["volkswagen/gol", "fiat/uno", "chevrolet/onix"],
    });
    expect(lerRota("#/comparar/marcas")).toMatchObject({
      aba: "marcas",
      itens: [],
    });
  });

  it("remove repetidos, inválidos e limita a 3", () => {
    expect(
      lerItensComparar(
        "#/comparar/marcas?itens=Fiat,fiat,chevrolet,ford,jeep,a%20b,,<x>",
        "marcas",
      ),
    ).toEqual(["fiat", "chevrolet", "ford"]);
    expect(
      lerItensComparar(
        "#/comparar/modelos?itens=volkswagen/gol,gol,fiat/uno/x,fiat/uno,volkswagen/gol",
        "modelos",
      ),
    ).toEqual(["volkswagen/gol", "fiat/uno"]);
    expect(
      lerItensComparar("#/comparar/modelos?itens=volkswagen%2Fgol", "modelos"),
    ).toEqual(["volkswagen/gol"]);
    expect(
      lerItensComparar(
        "#/comparar/marcas?itens=volkswagen,nao-existe",
        "marcas",
        (c) => c === "volkswagen",
      ),
    ).toEqual(["volkswagen"]);
    // A aba errada não lê os itens da outra.
    expect(lerItensComparar("#/comparar/marcas?itens=fiat", "modelos")).toEqual(
      [],
    );
  });

  it("aceita aliases ?marcas= e ?modelos=; ?itens= tem precedência", () => {
    expect(
      lerItensComparar("#/comparar/marcas?marcas=fiat,volkswagen", "marcas"),
    ).toEqual(["fiat", "volkswagen"]);
    expect(
      lerItensComparar(
        "#/comparar/modelos?modelos=fiat/uno,volkswagen/gol",
        "modelos",
      ),
    ).toEqual(["fiat/uno", "volkswagen/gol"]);
    expect(
      lerItensComparar(
        "#/comparar/marcas?itens=&marcas=chevrolet,ford",
        "marcas",
      ),
    ).toEqual(["chevrolet", "ford"]);
    expect(
      lerItensComparar(
        "#/comparar/marcas?itens=fiat,vw&marcas=chevrolet,ford",
        "marcas",
      ),
    ).toEqual(["fiat", "vw"]);
    expect(
      lerItensComparar(
        "#/comparar/modelos?itens=fiat/uno&modelos=volkswagen/gol",
        "modelos",
      ),
    ).toEqual(["fiat/uno"]);
    // Alias da aba errada não vale.
    expect(
      lerItensComparar("#/comparar/marcas?modelos=fiat/uno", "marcas"),
    ).toEqual([]);
    expect(lerRota("#/comparar/marcas?marcas=fiat,volkswagen")).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "marcas",
      itens: ["fiat", "volkswagen"],
    });
    expect(
      lerRota("#/comparar/modelos?modelos=fiat/uno,volkswagen/gol"),
    ).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "modelos",
      itens: ["fiat/uno", "volkswagen/gol"],
    });
  });

  it("escreve a URL e mexe na lista", () => {
    expect(hashCompararMM("marcas", [])).toBe("#/comparar/marcas");
    expect(hashCompararMM("marcas", ["fiat", "fiat", "vw"])).toBe(
      "#/comparar/marcas?itens=fiat,vw",
    );
    expect(hashCompararMM("modelos", ["volkswagen/gol", "fiat/uno"])).toBe(
      "#/comparar/modelos?itens=volkswagen/gol,fiat/uno",
    );
    expect(adicionarItem(["a", "b", "c"], "d")).toEqual(["a", "b", "c"]);
    expect(adicionarItem(["a"], "a")).toEqual(["a"]);
    expect(adicionarItem(["a"], "b")).toEqual(["a", "b"]);
    expect(removerItem(["a", "b"], "a")).toEqual(["b"]);
    expect(moverItem(["a", "b", "c"], 2, -1)).toEqual(["a", "c", "b"]);
    expect(moverItem(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    expect(inverterOrdem(["volkswagen", "fiat", "ford"])).toEqual([
      "ford",
      "fiat",
      "volkswagen",
    ]);
  });

  it("inverte itens no hash preservando com_modelo e outros params", () => {
    expect(
      hashCompararMMAtualizarItens(
        "#/comparar/marcas?itens=vw,fiat&com_modelo=1&uf=sp",
        "marcas",
        inverterOrdem(["vw", "fiat"]),
      ),
    ).toBe("#/comparar/marcas?itens=fiat,vw&com_modelo=1&uf=sp");
    expect(
      hashCompararMMAtualizarItens(
        "#/comparar/modelos?itens=vw/gol,fiat/uno&regiao=sul",
        "modelos",
        inverterOrdem(["vw/gol", "fiat/uno"]),
      ),
    ).toBe("#/comparar/modelos?itens=fiat/uno,vw/gol&regiao=sul");
  });

  it("escreve e lê ?com_modelo=1 só na aba marcas", () => {
    expect(
      hashCompararMM("marcas", ["bugatti", "ferrari"], { comModelo: true }),
    ).toBe("#/comparar/marcas?itens=bugatti,ferrari&com_modelo=1");
    expect(hashCompararMM("marcas", ["bugatti"], { comModelo: true })).toBe(
      "#/comparar/marcas?itens=bugatti&com_modelo=1",
    );
    expect(hashCompararMM("marcas", [], { comModelo: true })).toBe(
      "#/comparar/marcas?com_modelo=1",
    );
    // Na aba modelos o flag é ignorado (filtro só faz sentido em marcas).
    expect(
      hashCompararMM("modelos", ["porsche/911", "ferrari/458"], {
        comModelo: true,
      }),
    ).toBe("#/comparar/modelos?itens=porsche/911,ferrari/458");
    expect(
      lerComModeloDoHash(
        "#/comparar/marcas?itens=bugatti,ferrari&com_modelo=1",
      ),
    ).toBe(true);
    expect(lerComModeloDoHash("#/comparar/marcas?itens=bugatti,ferrari")).toBe(
      false,
    );
    // lerItensComparar ignora com_modelo e mantém os slugs.
    expect(
      lerItensComparar(
        "#/comparar/marcas?itens=bugatti,ferrari&com_modelo=1",
        "marcas",
      ),
    ).toEqual(["bugatti", "ferrari"]);
    expect(
      lerRota("#/comparar/marcas?itens=bugatti,ferrari&com_modelo=1"),
    ).toEqual({
      pagina: "comparar",
      cidades: [],
      aba: "marcas",
      itens: ["bugatti", "ferrari"],
    });
  });
});

describe("comparação de marcas e modelos", () => {
  const dados = {
    municipios: json("municipios.json"),
    frota: json("frota/" + indice.mes + ".json"),
    meta: json("meta.json"),
  } as unknown as Dados;

  const arquivo = (marca: number) => {
    const m = indice.marcas[marca]!;
    if (m.arquivo < 0)
      return decodificarBlocoMarca(
        marca,
        json("mm/marcas/" + m.slug + ".json"),
      );
    const o = json<{ marcas: Record<string, never> }>(
      "mm/marcas/outras-" + m.arquivo + ".json",
    );
    return decodificarBlocoMarca(marca, o.marcas[String(marca)]!);
  };

  const carregar = (aba: "marcas" | "modelos", chaves: string[]) =>
    resolverItens(indice, aba, chaves).map((item) =>
      dadosDoItem(item, arquivo(item.marca), 2026),
    );

  it("resolve marcas e modelos pelos slugs", () => {
    const ms = resolverItens(indice, "marcas", [
      "volkswagen",
      "nao-existe",
      "fiat",
    ]);
    expect(ms.map((m) => m.nome)).toEqual(["Volkswagen", "Fiat"]);
    expect(ms[0]!.posicao).toBe(2);
    expect(ms[1]!.posicao).toBe(3);
    const mos = resolverItens(indice, "modelos", [
      "volkswagen/gol",
      "fiat/uno",
      "chevrolet/onix",
      "fiat/nao-existe",
    ]);
    expect(mos.map((m) => m.nome)).toEqual([
      "Volkswagen Gol",
      "Fiat Uno",
      "Chevrolet Onix",
    ]);
    expect(mos[0]!.total).toBe(
      indice.modelos.find((m) => m.id === mos[0]!.modelo)!.total,
    );
  });

  it("resolve todos os slugs de EXEMPLOS_COMPARAR_MM no índice", () => {
    for (const [aba, listas] of Object.entries(EXEMPLOS_COMPARAR_MM) as [
      "marcas" | "modelos",
      string[][],
    ][]) {
      for (const lista of listas) {
        const itens = resolverItens(indice, aba, lista);
        expect(itens.map((i) => i.chave)).toEqual(lista);
      }
    }
  });

  it("reconhece metadados exclusivos nos exemplos de superesportivos", () => {
    const marcas = ["ferrari", "lamborghini", "porsche"];
    for (const slug of marcas) {
      expect(buscarCatalogoExclusivoDeChave(slug)).not.toBeNull();
    }
    const modelos = ["porsche/911", "ferrari/458"];
    for (const chave of modelos) {
      const info = buscarCatalogoExclusivoDeChave(chave);
      expect(info).not.toBeNull();
      expect(info!.slug).toBe(chave.split("/")[0]);
    }
    expect(buscarCatalogoExclusivoDeChave("volkswagen")).toBeNull();
    expect(buscarCatalogoExclusivoDeChave("volkswagen/gol")).toBeNull();
  });

  it("soma a marca inteira e bate com o total do índice", () => {
    const [vw] = carregar("marcas", ["volkswagen"]);
    expect(vw!.somaCidades).toBe(vw!.item.total);
    expect(vw!.municipios).toBeGreaterThan(5000);
    expect(vw!.idadeMedia).toBeGreaterThan(0);
  });

  it("calcula o resumo, as regiões e os tops de um modelo", () => {
    const geo = montarGeo(dados);
    const ds = carregar("modelos", ["volkswagen/gol", "fiat/uno"]);
    expect(ds[0]!.somaCidades).toBe(ds[0]!.item.total);
    const pop = geo.populacao.reduce((a, b) => a + b, 0);
    const r = resumoMM(ds[0]!, indice.fonte.total_municipios, pop);
    expect(r.total).toBe(ds[0]!.item.total);
    expect(r.pctFrota).toBeCloseTo(r.total / indice.fonte.total_municipios, 10);
    expect(r.porMil).toBeCloseTo((r.total / pop) * 1000, 8);
    expect(r.municipios).toBe(ds[0]!.municipios);
    expect(r.pctImportados).toBeGreaterThanOrEqual(0);

    const regioes = distribuicaoRegioes(geo, ds);
    expect(regioes.map((l) => l.regiao)).toEqual([
      "Norte",
      "Nordeste",
      "Centro-Oeste",
      "Sudeste",
      "Sul",
    ]);
    for (let i = 0; i < ds.length; i++) {
      const soma = regioes.reduce((a, l) => a + l.valores[i]!.qtd, 0);
      expect(soma).toBe(ds[i]!.somaCidades);
      const pcts = regioes.reduce((a, l) => a + (l.valores[i]!.pct ?? 0), 0);
      expect(pcts).toBeCloseTo(1, 8);
    }

    const ufs = topEstados(geo, ds[0]!, dados.meta.ufs);
    expect(ufs).toHaveLength(5);
    expect(ufs[0]!.chave).toBe("SP");
    expect(ufs[0]!.nome).toBe("São Paulo");
    for (let i = 1; i < ufs.length; i++)
      expect(ufs[i - 1]!.qtd).toBeGreaterThanOrEqual(ufs[i]!.qtd);
    const cidades = topMunicipios(geo, ds[0]!);
    expect(cidades).toHaveLength(5);
    expect(cidades[0]!.nome).toBe("São Paulo");
    expect(cidades[0]!.uf).toBe("SP");

    const duelo = contarEstadosLiderados(geo, ds[0]!, ds[1]!);
    expect(duelo.a + duelo.b + duelo.empates).toBeGreaterThan(0);
    expect(duelo.ufsPresentesA).toBeGreaterThan(0);
    expect(duelo.ufsPresentesB).toBeGreaterThan(0);
    expect(duelo.a + duelo.b + duelo.empates).toBeLessThanOrEqual(27);
    // Gol costuma liderar mais estados que Uno.
    expect(duelo.a).toBeGreaterThan(duelo.b);
  });

  it("inverterOrdem troca A ↔ B no hash do duelo", () => {
    expect(inverterOrdem(["volkswagen/gol", "fiat/uno"])).toEqual([
      "fiat/uno",
      "volkswagen/gol",
    ]);
    expect(
      hashCompararMMAtualizarItens(
        "#/comparar/modelos?itens=volkswagen/gol,fiat/uno",
        "modelos",
        inverterOrdem(["volkswagen/gol", "fiat/uno"]),
      ),
    ).toBe("#/comparar/modelos?itens=fiat/uno,volkswagen/gol");
  });

  it("com_modelo: Bugatti 51→1 (Chiron) e recalcula resumo/geo", () => {
    const bugatti = indice.marcas.find((m) => m.slug === "bugatti")!;
    const totais = totaisMarcaComModelo(indice, bugatti.id);
    expect(totais.senatran).toBe(51);
    expect(totais.ignorados).toBe(50);
    expect(totais.total).toBe(1);
    expect(totais.qtdIgnorados).toBe(1);

    // Lista de principais modelos nunca inclui a entrada genérica, mesmo
    // sem ?com_modelo=1 — o total oficial SENATRAN permanece intacto abaixo.
    const topOficial = topModelosDaMarcaComparar(indice, bugatti.id, 5, false);
    expect(topOficial).toEqual([{ nome: "Chiron", slug: "chiron", total: 1 }]);
    const topFiltrado = topModelosDaMarcaComparar(indice, bugatti.id, 5, true);
    expect(topFiltrado).toEqual([{ nome: "Chiron", slug: "chiron", total: 1 }]);

    const [item] = resolverItens(indice, "marcas", ["bugatti"]);
    const arq = arquivo(item!.marca);
    const oficial = dadosDoItem(item!, arq, 2026);
    expect(oficial.item.total).toBe(51);
    expect(oficial.somaCidades).toBe(51);
    expect(oficial.semModeloIgnorados).toBeUndefined();

    const filtrado = dadosDoItem(item!, arq, 2026, {
      comModelo: true,
      indice,
    });
    expect(filtrado.item.total).toBe(1);
    expect(filtrado.somaCidades).toBe(1);
    expect(filtrado.semModeloIgnorados).toEqual({ total: 50, qtd: 1 });

    const pop = montarGeo(dados).populacao.reduce((a, b) => a + b, 0);
    const r = resumoMM(filtrado, indice.fonte.total_municipios, pop);
    expect(r.total).toBe(1);
    expect(r.pctFrota).toBeCloseTo(1 / indice.fonte.total_municipios, 12);
    expect(r.porMil).toBeCloseTo((1 / pop) * 1000, 12);
  });

  it("com_modelo: marca sem entradas genéricas não muda o total", () => {
    const [byd] = resolverItens(indice, "marcas", ["byd"]);
    const t = totaisMarcaComModelo(indice, byd!.marca);
    expect(t.qtdIgnorados).toBe(0);
    expect(t.total).toBe(t.senatran);
    const arq = arquivo(byd!.marca);
    const filtrado = dadosDoItem(byd!, arq, 2026, {
      comModelo: true,
      indice,
    });
    expect(filtrado.item.total).toBe(byd!.total);
    expect(filtrado.somaCidades).toBe(byd!.total);
    expect(filtrado.semModeloIgnorados).toBeUndefined();
  });
});

describe("destaque do líder (marcas/modelos)", () => {
  it("monta HTML com Maior valor e Melhor posição", () => {
    const totais = [100, 40, 100];
    const lidTot = new Set(lideres(totais));
    const htmlTot = totais
      .map((v, i) => celulaLider("num", "X", String(v), lidTot.has(i)))
      .join("");
    expect(htmlTot).toContain('title="Maior valor"');
    expect(htmlTot.match(/cmp-lider/g)).toHaveLength(2);

    const pos = [3, 1, 5];
    const lidPos = new Set(lideres(pos, true));
    const htmlPos = pos
      .map((v, i) => celulaLider("num", "Y", `${v}º`, lidPos.has(i), true))
      .join("");
    expect(htmlPos).toContain('title="Melhor posição"');
    expect(htmlPos).toMatch(
      /class="num cmp-lider" title="Melhor posição"[^>]*>1º/,
    );
  });

  it("anuncia o destaque sem depender só de cor (sr-only + title)", () => {
    const html = celulaLider("num", "Fiat", "100", true);
    expect(html).toContain('title="Maior valor"');
    expect(html).toContain('class="sr-only"');
    expect(html).toContain("(destaque)");
    expect(html).toContain('data-rotulo="Fiat"');
  });
});

describe("CSS dedicado comparar-mm-moderno", () => {
  const css = lerSrc("comparar-mm-moderno.css");
  const modulo = lerSrc("comparar-mm.ts");
  const pagina = lerSrc("pagina-comparar-mm.ts");
  const main = lerSrc("main.ts");
  const style = lerSrc("style.css");

  it("comparar-mm importa o CSS isolado e não edita style.css/main.ts", () => {
    expect(modulo).toContain('import "./comparar-mm-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
    expect(main).not.toContain("comparar-mm-moderno");
    expect(style).not.toContain("comparar-mm-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).toContain(".cmp-mm-moderno");
    expect(css).toContain(".cmp-mm-cartoes");
    expect(css).toContain(".cmp-mm-cartao");
    expect(css).toContain(".cmp-mm-top-val");
  });

  it("página aplica marcarCompararMmModerno em marcas e modelos", () => {
    expect(pagina).toContain("marcarCompararMmModerno");
    expect(pagina).toContain('import "./comparar-duelo-moderno.css"');
    expect(pagina).not.toContain('import "./style.css"');
    // Duelo continua com cmp-moderno; marcas não dependem dele.
    expect(pagina).toContain('classList?.add("cmp-moderno")');
    expect(pagina).toContain('classList?.remove("cmp-moderno")');
  });

  it("cobre tabular-nums, foco, tema escuro, mobile 360, motion e print", () => {
    expect(css).toContain("tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("text-decoration");
    expect(css).toContain(".cmp-placar-lider");
    expect(css).toContain(".cmp-tabela td.cmp-lider");
    expect(css).toContain(".cmp-placar-diff");
  });

  it("impressão oculta controles interativos", () => {
    const blocoPrint = css.slice(css.indexOf("@media print"));
    expect(blocoPrint).toContain(".cmp-seletor");
    expect(blocoPrint).toContain(".lista-controles");
    expect(blocoPrint).toContain(".cmp-placar-acoes");
    expect(blocoPrint).toContain(".cmp-inverter-selecao");
    expect(blocoPrint).toContain("display: none !important");
  });

  it("mobile 360px força min-width 0 nos blocos comparativos", () => {
    const bloco360 = css.slice(css.indexOf("@media (max-width: 360px)"));
    expect(bloco360).toContain(".cmp-mm-cartoes");
    expect(bloco360).toContain(".cmp-mm-cartao");
    expect(bloco360).toContain("min-width: 0");
    expect(bloco360).toContain("max-width: 100%");
  });

  it("360px: cartões/fichas em 1 coluna sem cortar nome nem selo de exclusivos", () => {
    const bloco360 = css.slice(css.indexOf("@media (max-width: 360px)"));
    const fim360 = bloco360.search(/\n@media /);
    const mobile = fim360 === -1 ? bloco360 : bloco360.slice(0, fim360);

    expect(mobile).toMatch(
      /\.cmp-mm-cartoes\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/,
    );
    expect(mobile).toMatch(
      /\.cmp-fichas\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/,
    );
    expect(mobile).toMatch(/\.cmp-ficha\s*\{[\s\S]*?flex-wrap:\s*wrap/);
    expect(mobile).toMatch(
      /\.cmp-ficha a[\s\S]*?white-space:\s*normal[\s\S]*?overflow-wrap:\s*anywhere/,
    );
    expect(mobile).toContain(".cmp-exc-chip");
    expect(mobile).toContain(".exc-selo-mm");
    expect(mobile).toContain(".exc-selo-link");
    expect(mobile).toMatch(/\.cmp-ficha-acoes\s*\{[^}]*flex-direction:\s*row/);
    expect(mobile).toMatch(/\.cmp-ficha-acoes\s*\{[^}]*flex-wrap:\s*nowrap/);
    expect(mobile).toMatch(/\.cmp-ficha-acoes\s*\{[^}]*width:\s*max-content/);
    expect(mobile).not.toMatch(
      /\.cmp-ficha-acoes\s*\{[^}]*flex-wrap:\s*wrap(?:\s|;|})/,
    );
    expect(mobile).toMatch(/\.cmp-ficha-acoes button\s*\{[^}]*width:\s*auto/);
    expect(mobile).toMatch(
      /\.cmp-ficha-acoes button\s*\{[^}]*flex:\s*0\s+0\s+auto/,
    );
    expect(mobile).not.toMatch(
      /\.cmp-ficha-acoes button\s*\{[^}]*width:\s*100%/,
    );
    expect(mobile).not.toMatch(/text-overflow:\s*ellipsis/);
  });

  it("marcarCompararMmModerno liga e desliga o escopo", () => {
    expect(CLASSE_CMP_MM_MODERNO).toBe("cmp-mm-moderno");
    const el = {
      classList: {
        _set: new Set<string>(),
        toggle(nome: string, forcar?: boolean) {
          if (forcar) this._set.add(nome);
          else this._set.delete(nome);
        },
        contains(nome: string) {
          return this._set.has(nome);
        },
      },
    };
    marcarCompararMmModerno(el as unknown as Element, true);
    expect(el.classList.contains(CLASSE_CMP_MM_MODERNO)).toBe(true);
    expect(el.classList.contains("cmp-pagina-limpa")).toBe(true);
    expect(el.classList.contains("cmp-fluxo-ux")).toBe(true);
    marcarCompararMmModerno(el as unknown as Element, false);
    expect(el.classList.contains(CLASSE_CMP_MM_MODERNO)).toBe(false);
    expect(el.classList.contains("cmp-pagina-limpa")).toBe(false);
    expect(el.classList.contains("cmp-fluxo-ux")).toBe(false);
    marcarCompararMmModerno(null, true);
  });

  it("importa comparar-fluxo-ux-moderno.css além do CSS MM", () => {
    expect(modulo).toContain('import "./comparar-fluxo-ux-moderno.css"');
    expect(modulo).toContain("CLASSE_CMP_FLUXO_UX");
  });

  it("pares de contraste AA (claro/escuro) do design system", () => {
    const pares: [string, string][] = [
      ["#0f172a", "#f8fafc"],
      ["#475569", "#f8fafc"],
      ["#f1f5f9", "#0b1120"],
      ["#94a3b8", "#0b1120"],
    ];
    for (const [frente, fundo] of pares) {
      const r = razaoContraste(frente, fundo);
      expect(r).not.toBeNull();
      expect(r!).toBeGreaterThanOrEqual(CONTRASTE_AA_NORMAL);
    }
  });
});

describe("regras de produto (carros ≠ motos, com_modelo)", () => {
  it("EXEMPLOS_COMPARAR_MM separa pares de carros e de motos", () => {
    const marcas = EXEMPLOS_COMPARAR_MM.marcas;
    expect(marcas).toContainEqual(["volkswagen", "fiat"]);
    expect(marcas).toContainEqual(["honda", "yamaha"]);
    expect(marcas).toContainEqual(["ferrari", "porsche"]);
    // Nunca mistura Honda (moto) com Volkswagen (carro) no mesmo exemplo.
    for (const lista of marcas) {
      const temHondaYamaha =
        lista.includes("honda") || lista.includes("yamaha");
      const temCarroPopular =
        lista.includes("volkswagen") ||
        lista.includes("fiat") ||
        lista.includes("chevrolet");
      if (temHondaYamaha && temCarroPopular) {
        expect(lista).toEqual([]); // falha explícita
      }
    }
  });

  it("PARES_COMPARAR_* mantém carros/motos e ?com_modelo=1 só em exclusivos", () => {
    const motosMarca = PARES_COMPARAR_MARCAS.find(
      (p) => p.itens[0] === "honda" && p.itens[1] === "yamaha",
    );
    expect(motosMarca?.comModelo).toBe(false);
    const exclusivos = PARES_COMPARAR_MARCAS.find(
      (p) => p.itens[0] === "ferrari" && p.itens[1] === "porsche",
    );
    expect(exclusivos?.comModelo).toBe(true);
    for (const p of PARES_COMPARAR_MODELOS) {
      expect(p.grupo === "carros" || p.grupo === "motos").toBe(true);
      expect(p.rotulo).not.toMatch(new RegExp(NOME_SEM_MODELO_INFORMADO, "i"));
      for (const chave of p.itens) {
        expect(chave).not.toMatch(/sem-modelo/i);
      }
    }
    const grupos = new Set(PARES_COMPARAR_MODELOS.map((p) => p.grupo));
    expect(grupos.has("carros")).toBe(true);
    expect(grupos.has("motos")).toBe(true);
  });

  it("hash com_modelo=1 só na aba marcas; Sem modelo fica fora do top filtrado", () => {
    expect(
      hashCompararMM("marcas", ["ferrari", "porsche"], { comModelo: true }),
    ).toContain("com_modelo=1");
    expect(
      hashCompararMM("modelos", ["honda/cg", "yamaha/factor"], {
        comModelo: true,
      }),
    ).not.toContain("com_modelo");
    const bugatti = indice.marcas.find((m) => m.slug === "bugatti")!;
    const top = topModelosDaMarcaComparar(indice, bugatti.id, 5, true);
    expect(top.every((m) => m.nome !== NOME_SEM_MODELO_INFORMADO)).toBe(true);
  });
});

describe("principais modelos em #/comparar/marcas (ol.cmp-mm-top)", () => {
  it('nunca inclui "Sem modelo informado" (com ou sem com_modelo)', () => {
    for (const slug of ["ferrari", "porsche", "bugatti"] as const) {
      const marca = indice.marcas.find((m) => m.slug === slug)!;
      for (const comModelo of [false, true] as const) {
        const top = topModelosDaMarcaComparar(indice, marca.id, 5, comModelo);
        expect(top.every((m) => !eModeloSemInformacao(m))).toBe(true);
        expect(top.every((m) => m.nome !== NOME_SEM_MODELO_INFORMADO)).toBe(
          true,
        );
        expect(
          top.every(
            (m) => !m.nome.toLowerCase().endsWith(" sem modelo informado"),
          ),
        ).toBe(true);
      }
    }
  });

  it("mantém o total SENATRAN da marca intacto ao filtrar o top (Bugatti 51)", () => {
    const bugatti = indice.marcas.find((m) => m.slug === "bugatti")!;
    expect(bugatti.total).toBe(51);
    const totais = totaisMarcaComModelo(indice, bugatti.id);
    expect(totais.senatran).toBe(51);
    expect(totais.ignorados).toBe(50);
    expect(totais.total).toBe(1);

    const top = topModelosDaMarcaComparar(indice, bugatti.id, 5, false);
    expect(top).toEqual([{ nome: "Chiron", slug: "chiron", total: 1 }]);
    // Top filtrado ≠ total da marca: 1 (Chiron) vs 51 SENATRAN.
    expect(top.reduce((a, m) => a + m.total, 0)).toBe(1);
    expect(totais.senatran).toBe(bugatti.total);
  });

  it("estado vazio limpo quando a marca só tem Sem modelo informado", () => {
    const indiceSoSem = {
      modelos: [
        {
          id: 1,
          marca: 99,
          slug: "sem-modelo-informado",
          nome: NOME_SEM_MODELO_INFORMADO,
          grupo: "veiculo",
          total: 42,
        },
        {
          id: 2,
          marca: 99,
          slug: "fantasma",
          nome: "Bugatti Sem modelo informado",
          grupo: "veiculo",
          total: 7,
        },
      ],
    } as Pick<typeof indice, "modelos">;
    expect(topModelosDaMarcaComparar(indiceSoSem, 99, 5, false)).toEqual([]);
    expect(topModelosDaMarcaComparar(indiceSoSem, 99, 5, true)).toEqual([]);
  });
});
