import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Dados } from "./dados";
import {
  acoesRapidasDetalheExclusivo,
  badgesModeloExclusivo,
  contarOutrosExclusivosNoLocal,
  csvDistribuicaoModeloExclusivo,
  filtrarCidadesDetalheExclusivo,
  hashExclusivosGrupoLocal,
  hashPesquisaExclusivoLocal,
  htmlContextoRegistroExclusivo,
  htmlDescobertaExclusivo,
  htmlFichaResumoExclusivo,
  htmlNavDetalheExclusivo,
  lerChaveDetalheExclusivo,
  listaNavegavelDetalheExclusivo,
  marcaCasaComGeo,
  modeloCasaComCidade,
  modeloCasaComUf,
  montarContextoRegistroExclusivo,
  montarDadosCartaoModeloExclusivo,
  montarFichaResumoExclusivo,
  montarIndiceGeoMarca,
  outrosExclusivosMesmaMarca,
  outrosExclusivosNaCidade,
  pegadaDePosicoes,
  pegadaDoModelo,
  posicoesDoModelo,
  resumoConcentracaoExclusivo,
  rotuloRaridadeFichaExclusivo,
  textoResumoDetalheExclusivo,
  totalMarcaNaCidade,
  vizinhosDetalheExclusivo,
  type ItemNavExclusivo,
  type ItemSugestaoExclusivo,
  type PegadaExclusivo,
} from "./exclusivos-detalhe";
import type { ArquivoMarca } from "./mm";

const cssDetalhe = readFileSync(
  new URL("./exclusivos-detalhe.css", import.meta.url),
  "utf8",
);
const cssModerno = readFileSync(
  new URL("./exclusivos-moderno.css", import.meta.url),
  "utf8",
);
const cssDetalheModerno = readFileSync(
  new URL("./exclusivos-detalhe-moderno.css", import.meta.url),
  "utf8",
);
const fonteDetalhe = readFileSync(
  new URL("./exclusivos-detalhe.ts", import.meta.url),
  "utf8",
);
const fontePainel = readFileSync(
  new URL("./exclusivos-painel.ts", import.meta.url),
  "utf8",
);
const fontePerfil = readFileSync(
  new URL("./exclusivos-perfil-local.ts", import.meta.url),
  "utf8",
);
const fonteRaridade = readFileSync(
  new URL("./exclusivos-raridade.ts", import.meta.url),
  "utf8",
);

const dados = {
  meta: {
    ufs: {
      SP: "São Paulo",
      PR: "Paraná",
      RJ: "Rio de Janeiro",
    },
  },
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 100_000 },
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 50_000 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 80_000 },
  },
  frota: {
    colunas: ["TOTAL"],
    municipios: {
      "3550308": [500],
      "4106902": [200],
      "3304557": [400],
    },
  },
} as unknown as Dados;

/** Posições = índice em Object.keys(municipios).sort() → 3304557, 3550308, 4106902. */
const arquivo: ArquivoMarca = {
  marca: 1,
  modelos: [
    {
      modelo: 10,
      cidades: [
        [1, 7], // São Paulo
        [2, 3], // Curitiba
      ],
      anos: null,
      semAno: 0,
      importados: 2,
      versoes: [
        ["GTB", 5],
        ["Spider", 2],
      ],
    },
  ],
};

describe("lerChaveDetalheExclusivo", () => {
  it("aceita marca/modelo canônicos", () => {
    expect(lerChaveDetalheExclusivo("ferrari/488-gtb")).toEqual({
      marcaSlug: "ferrari",
      modeloSlug: "488-gtb",
    });
    expect(lerChaveDetalheExclusivo("x")).toBeNull();
    expect(lerChaveDetalheExclusivo("")).toBeNull();
  });
});

describe("pegadaDoModelo", () => {
  it("agrega cidades/UFs/regiões reais do arquivo da marca", () => {
    const pegada = pegadaDoModelo(dados, arquivo, 10);
    expect(pegada.total).toBe(10);
    expect(pegada.qtdCidades).toBe(2);
    expect(pegada.qtdUfs).toBe(2);
    expect(pegada.cidadeLider?.nome).toBe("São Paulo");
    expect(pegada.cidadeLider?.uf).toBe("SP");
    expect(pegada.pctCidadeLider).toBeCloseTo(0.7);
    expect(pegada.ufLider?.uf).toBe("SP");
    expect(pegada.regioes.map((r) => r.slug).sort()).toEqual([
      "sudeste",
      "sul",
    ]);
  });

  it("devolve vazio para modelo ausente", () => {
    expect(posicoesDoModelo(arquivo, 999).size).toBe(0);
    expect(pegadaDoModelo(dados, arquivo, 999).total).toBe(0);
  });
});

describe("montarIndiceGeoMarca / marcaCasaComGeo", () => {
  it("permite filtrar por região, UF, IBGE de município e texto de cidade", () => {
    const idx = montarIndiceGeoMarca(dados, "ferrari", arquivo);
    expect(marcaCasaComGeo(idx, { regiao: "sul" })).toBe(true);
    expect(marcaCasaComGeo(idx, { regiao: "norte" })).toBe(false);
    expect(marcaCasaComGeo(idx, { uf: "PR" })).toBe(true);
    expect(marcaCasaComGeo(idx, { uf: "AM" })).toBe(false);
    expect(marcaCasaComGeo(idx, { buscaLocal: "curitiba" })).toBe(true);
    expect(marcaCasaComGeo(idx, { buscaLocal: "manaus" })).toBe(false);
    // IBGE exato: arquivo de teste tem SP (3550308) e Curitiba (4106902).
    expect(marcaCasaComGeo(idx, { cidade: "4106902" })).toBe(true);
    expect(marcaCasaComGeo(idx, { cidade: "3550308" })).toBe(true);
    expect(marcaCasaComGeo(idx, { cidade: "2304400" })).toBe(false);
    expect(marcaCasaComGeo(idx, { cidade: "Curitiba" })).toBe(true);
    expect(marcaCasaComGeo(idx, { cidade: "Manaus" })).toBe(false);
    expect(marcaCasaComGeo(undefined, { uf: "SP" })).toBe(false);
    expect(marcaCasaComGeo(undefined, { cidade: "4106902" })).toBe(false);
    expect(marcaCasaComGeo(undefined, {})).toBe(true);
  });

  it("totalMarcaNaCidade devolve unidades no IBGE (ou 0/null)", () => {
    const idx = montarIndiceGeoMarca(dados, "ferrari", arquivo);
    expect(totalMarcaNaCidade(idx, "3550308")).toBeGreaterThan(0);
    expect(totalMarcaNaCidade(idx, "2304400")).toBe(0);
    expect(totalMarcaNaCidade(undefined, "3550308")).toBeNull();
    const pegada = pegadaDoModelo(dados, arquivo, 10);
    expect(modeloCasaComCidade(pegada, "3550308")).toBe(true);
    expect(modeloCasaComCidade(pegada, "2304400")).toBe(false);
    expect(modeloCasaComCidade(null, "3550308")).toBe(false);
    expect(modeloCasaComCidade(pegada, "")).toBe(true);
  });
});

describe("badges e CSV do detalhe", () => {
  it("combina raridade e pegada", () => {
    const pegada = pegadaDePosicoes(
      dados,
      new Map([
        [1, 1],
        [2, 0],
      ]),
    );
    // total 1 na posição 1 = só SP
    const badges = badgesModeloExclusivo(1, pegada);
    expect(badges[0]).toBe("Único no Brasil");
    expect(badges.some((b) => b.startsWith("Em "))).toBe(true);
  });

  it("filtra cidades e gera CSV", () => {
    const pegada = pegadaDoModelo(dados, arquivo, 10);
    expect(filtrarCidadesDetalheExclusivo(pegada.cidades, "curi")).toHaveLength(
      1,
    );
    const csv = csvDistribuicaoModeloExclusivo(pegada.cidades, "2026-10");
    expect(csv).toContain("3550308");
    expect(csv).toContain("Curitiba");
  });

  it("monta link de pesquisa e resumo", () => {
    expect(
      hashPesquisaExclusivoLocal({
        marcaSlug: "ferrari",
        modeloSlug: "roma",
        local: { tipo: "municipio", codigo: "3550308" },
      }),
    ).toContain("local=municipio%3A3550308");
    const texto = textoResumoDetalheExclusivo({
      marcaNome: "Ferrari",
      modeloNome: "Roma",
      total: 10,
      pegada: pegadaDoModelo(dados, arquivo, 10),
      mes: "2026-10",
    });
    expect(texto).toContain("Ferrari Roma");
    expect(texto).toContain("São Paulo");
  });
});

describe("resumoConcentracaoExclusivo", () => {
  it("calcula % da cidade líder e Top 3 UFs sobre o total do modelo", () => {
    // pos 0=RJ(4), 1=SP(7), 2=PR(3) → total 14; líder SP 50%; Top3 = 100%
    const pegada = pegadaDePosicoes(
      dados,
      new Map([
        [0, 4],
        [1, 7],
        [2, 3],
      ]),
    );
    const conc = resumoConcentracaoExclusivo(pegada);
    expect(conc.total).toBe(14);
    expect(conc.qtdCidades).toBe(3);
    expect(conc.qtdUfs).toBe(3);
    expect(conc.cidadeLider?.uf).toBe("SP");
    expect(conc.pctCidadeLider).toBeCloseTo(7 / 14);
    expect(conc.pctTop3Ufs).toBeCloseTo(1);
    expect(conc.top3Ufs.map((e) => e.uf)).toEqual(["SP", "RJ", "PR"]);
    expect(pegada.pctTop3Ufs).toBeCloseTo(1);
  });

  it("modelo com 1 única unidade/cidade: 100% na líder e 1 UF", () => {
    const pegada = pegadaDePosicoes(dados, new Map([[1, 1]]));
    const conc = resumoConcentracaoExclusivo(pegada);
    expect(conc.total).toBe(1);
    expect(conc.qtdCidades).toBe(1);
    expect(conc.qtdUfs).toBe(1);
    expect(conc.cidadeLider?.nome).toBe("São Paulo");
    expect(conc.pctCidadeLider).toBe(1);
    expect(conc.pctTop3Ufs).toBe(1);
    expect(conc.top3Ufs).toHaveLength(1);
    expect(conc.top3Ufs[0]!.uf).toBe("SP");
  });
});

describe("filtrarCidadesDetalheExclusivo (sem acentos)", () => {
  it("ignora acentos e casa por nome ou UF", () => {
    const pegada = pegadaDoModelo(dados, arquivo, 10);
    expect(
      filtrarCidadesDetalheExclusivo(pegada.cidades, "sao paulo"),
    ).toHaveLength(1);
    expect(filtrarCidadesDetalheExclusivo(pegada.cidades, "SÃO")).toHaveLength(
      1,
    );
    expect(
      filtrarCidadesDetalheExclusivo(pegada.cidades, "curitiba"),
    ).toHaveLength(1);
    expect(filtrarCidadesDetalheExclusivo(pegada.cidades, "pr")).toHaveLength(
      1,
    );
    expect(
      filtrarCidadesDetalheExclusivo(pegada.cidades, "manaus"),
    ).toHaveLength(0);
    expect(filtrarCidadesDetalheExclusivo(pegada.cidades, "")).toHaveLength(
      pegada.cidades.length,
    );
  });
});

describe("ficha-resumo de raridade", () => {
  it("rotula Único / Raríssimo (2–5) / Exclusivo sem inventar totais", () => {
    expect(rotuloRaridadeFichaExclusivo(1)).toBe("Único no Brasil");
    expect(rotuloRaridadeFichaExclusivo(2)).toBe("Raríssimo (2–5)");
    expect(rotuloRaridadeFichaExclusivo(5)).toBe("Raríssimo (2–5)");
    expect(rotuloRaridadeFichaExclusivo(6)).toBe("Exclusivo");
    expect(rotuloRaridadeFichaExclusivo(100)).toBe("Exclusivo");
    expect(rotuloRaridadeFichaExclusivo(0)).toBe("—");
  });

  it("monta KPIs com cidade líder clicável e Ver no mapa", () => {
    const pegada = pegadaDoModelo(dados, arquivo, 10);
    const ficha = montarFichaResumoExclusivo({ total: 10, pegada });
    expect(ficha.unidades).toBe(10);
    expect(ficha.nivelRaridade).toBe("Exclusivo");
    expect(ficha.qtdCidades).toBe(2);
    expect(ficha.qtdEstados).toBe(2);
    expect(ficha.cidadeLider?.nome).toBe("São Paulo");
    expect(ficha.cidadeLider?.codigo).toBe("3550308");
    expect(ficha.cidadeLider?.hrefMunicipio).toBe(
      "#/municipio/3550308-sao-paulo/exclusivos",
    );
    expect(ficha.cidadeLider?.hrefMapa).toContain("municipio=3550308");

    const html = htmlFichaResumoExclusivo(ficha);
    expect(html).toContain("Unidades no Brasil");
    expect(html).toContain("Nível de raridade");
    expect(html).toContain("Cidades");
    expect(html).toContain("Estados");
    expect(html).toContain("#/municipio/3550308-sao-paulo/exclusivos");
    expect(html).not.toContain('href="#/municipio/3550308"');
    expect(html).toContain("Ver no mapa");
    expect(html).toContain("exc-det-kpi");
    expect(html).toContain("exc-det-kpi-mais");
    expect(html).toContain("exc-raridade-legenda");
    expect(html).toContain("<details");
    expect(html).toContain("Cidade líder e mapa");
    expect(html).toContain("O que significam os selos de raridade");
    // Primários fora do details; líder/mapa sob demanda.
    expect(html.indexOf("Unidades no Brasil")).toBeLessThan(
      html.indexOf("exc-det-kpi-mais"),
    );
    expect(html.indexOf("exc-det-kpi-mais")).toBeLessThan(
      html.indexOf(">Cidade líder<"),
    );
  });

  it("Único no Brasil com 1 unidade e 1 cidade", () => {
    const pegada = pegadaDePosicoes(dados, new Map([[1, 1]]));
    const ficha = montarFichaResumoExclusivo({ total: 1, pegada });
    expect(ficha.nivelRaridade).toBe("Único no Brasil");
    expect(ficha.qtdCidades).toBe(1);
    expect(ficha.cidadeLider?.nome).toBe("São Paulo");
  });

  it("ações rápidas apontam município/estado para sub-rota /exclusivos", () => {
    const pegada = pegadaDoModelo(dados, arquivo, 10);
    const acoes = acoesRapidasDetalheExclusivo({
      marcaSlug: "ferrari",
      modeloSlug: "488-gtb",
      comModelo: true,
      cidadeLider: pegada.cidadeLider,
      ufLider: pegada.ufLider,
    });
    expect(acoes.municipio).toBe("#/municipio/3550308-sao-paulo/exclusivos");
    expect(acoes.estado).toBe("#/estado/SP/exclusivos");
    expect(acoes.municipio).not.toBe("#/municipio/3550308");
    expect(acoes.municipio).not.toBe("#/municipio/3550308-sao-paulo");
    expect(acoes.estado).not.toBe("#/estado/SP");
  });
});

describe("Anterior / Próximo exclusivo", () => {
  const carros: ItemNavExclusivo[] = [
    {
      marcaSlug: "ferrari",
      modeloSlug: "488-gtb",
      modeloNome: "488 GTB",
      marcaNome: "Ferrari",
    },
    {
      marcaSlug: "ferrari",
      modeloSlug: "sem-modelo-informado",
      modeloNome: "Sem modelo informado",
      marcaNome: "Ferrari",
    },
    {
      marcaSlug: "lamborghini",
      modeloSlug: "huracan",
      modeloNome: "Huracán",
      marcaNome: "Lamborghini",
    },
    {
      marcaSlug: "mclaren",
      modeloSlug: "720s",
      modeloNome: "720S",
      marcaNome: "McLaren",
    },
  ];

  const motos: ItemNavExclusivo[] = [
    {
      marcaSlug: "ducati",
      modeloSlug: "panigale",
      modeloNome: "Panigale",
      marcaNome: "Ducati",
    },
    {
      marcaSlug: "mv-agusta",
      modeloSlug: "f4",
      modeloNome: "F4",
      marcaNome: "MV Agusta",
    },
  ];

  it("exclui Sem modelo informado da lista navegável", () => {
    const lista = listaNavegavelDetalheExclusivo(carros);
    expect(lista.map((x) => x.modeloSlug)).toEqual([
      "488-gtb",
      "huracan",
      "720s",
    ]);
    expect(lista.some((x) => /sem modelo/i.test(x.modeloNome))).toBe(false);
  });

  it("calcula Anterior/Próximo mantendo só a lista recebida (carros)", () => {
    const meio = vizinhosDetalheExclusivo(carros, {
      marcaSlug: "lamborghini",
      modeloSlug: "huracan",
    });
    expect(meio.total).toBe(3);
    expect(meio.indice).toBe(1);
    expect(meio.anterior?.modeloSlug).toBe("488-gtb");
    expect(meio.proximo?.modeloSlug).toBe("720s");
    expect(meio.anterior?.marcaSlug).not.toBe("ducati");
    expect(meio.proximo?.marcaSlug).not.toBe("ducati");
  });

  it("não mistura motos na navegação de carros e vice-versa", () => {
    const soCarros = vizinhosDetalheExclusivo(carros, {
      marcaSlug: "ferrari",
      modeloSlug: "488-gtb",
    });
    expect(soCarros.proximo?.marcaSlug).toBe("lamborghini");
    expect(
      [soCarros.anterior, soCarros.proximo].every(
        (x) => !x || x.marcaSlug !== "ducati",
      ),
    ).toBe(true);

    const soMotos = vizinhosDetalheExclusivo(motos, {
      marcaSlug: "ducati",
      modeloSlug: "panigale",
    });
    expect(soMotos.proximo?.marcaSlug).toBe("mv-agusta");
    expect(soMotos.anterior).toBeNull();
    expect(
      [soMotos.anterior, soMotos.proximo].every(
        (x) => !x || !["ferrari", "lamborghini"].includes(x.marcaSlug),
      ),
    ).toBe(true);
  });

  it("lista com 1 item: sem Anterior nem Próximo", () => {
    const um: ItemNavExclusivo[] = [
      {
        marcaSlug: "bugatti",
        modeloSlug: "chiron",
        modeloNome: "Chiron",
        marcaNome: "Bugatti",
      },
    ];
    const nav = vizinhosDetalheExclusivo(um, {
      marcaSlug: "bugatti",
      modeloSlug: "chiron",
    });
    expect(nav.total).toBe(1);
    expect(nav.anterior).toBeNull();
    expect(nav.proximo).toBeNull();
    expect(htmlNavDetalheExclusivo(nav)).toBe("");
  });

  it("HTML de navegação usa data-exc-abrir-detalhe e some com 1 item", () => {
    const nav = vizinhosDetalheExclusivo(carros, {
      marcaSlug: "lamborghini",
      modeloSlug: "huracan",
    });
    const html = htmlNavDetalheExclusivo(nav);
    expect(html).toContain("data-exc-det-nav");
    expect(html).toContain('data-exc-abrir-detalhe="ferrari/488-gtb"');
    expect(html).toContain('data-exc-abrir-detalhe="mclaren/720s"');
    expect(html).toContain(">Próximo</button>");
    expect(html).toContain("Próximo exclusivo:");
    expect(html).toMatch(/1 de 3|2 de 3/);
  });
});

describe("contexto geográfico e descoberta sob demanda", () => {
  const sugestoes: ItemSugestaoExclusivo[] = [
    {
      marcaSlug: "ferrari",
      modeloSlug: "488-gtb",
      modeloNome: "488 GTB",
      marcaNome: "Ferrari",
      total: 10,
    },
    {
      marcaSlug: "ferrari",
      modeloSlug: "roma",
      modeloNome: "Roma",
      marcaNome: "Ferrari",
      total: 4,
    },
    {
      marcaSlug: "ferrari",
      modeloSlug: "sem-modelo-informado",
      modeloNome: "Sem modelo informado",
      marcaNome: "Ferrari",
      total: 99,
    },
    {
      marcaSlug: "lamborghini",
      modeloSlug: "huracan",
      modeloNome: "Huracán",
      marcaNome: "Lamborghini",
      total: 8,
    },
    {
      marcaSlug: "ducati",
      modeloSlug: "panigale",
      modeloNome: "Panigale",
      marcaNome: "Ducati",
      total: 3,
    },
  ];

  /** SP=pos1, Curitiba=pos2, RJ=pos0 — ver fixture `dados`. */
  const pegadas = new Map<string, PegadaExclusivo>([
    ["ferrari/488-gtb", pegadaDoModelo(dados, arquivo, 10)],
    ["ferrari/roma", pegadaDePosicoes(dados, new Map([[1, 2]]))], // só SP
    ["lamborghini/huracan", pegadaDePosicoes(dados, new Map([[2, 5]]))], // só PR
    ["ducati/panigale", pegadaDePosicoes(dados, new Map([[1, 1]]))], // SP
  ]);

  it("modeloCasaComUf casa só pela UF da pegada", () => {
    const pegada = pegadaDoModelo(dados, arquivo, 10);
    expect(modeloCasaComUf(pegada, "SP")).toBe(true);
    expect(modeloCasaComUf(pegada, "PR")).toBe(true);
    expect(modeloCasaComUf(pegada, "AM")).toBe(false);
    expect(modeloCasaComUf(null, "SP")).toBe(false);
    expect(modeloCasaComUf(pegada, "")).toBe(true);
  });

  it("outrosExclusivosMesmaMarca exclui atual e Sem modelo informado", () => {
    const outros = outrosExclusivosMesmaMarca(sugestoes, {
      marcaSlug: "ferrari",
      modeloSlug: "488-gtb",
    });
    expect(outros.map((x) => x.modeloSlug)).toEqual(["roma"]);
    expect(outros.some((x) => /sem modelo/i.test(x.modeloNome))).toBe(false);
    expect(outros.some((x) => x.marcaSlug === "lamborghini")).toBe(false);
    expect(outros.some((x) => x.marcaSlug === "ducati")).toBe(false);
  });

  it("outrosExclusivosNaCidade usa só pegadas reais e exclui Sem modelo", () => {
    // Com lista mista (teste): função não mistura sozinha — o chamador filtra.
    const emSpMisto = outrosExclusivosNaCidade(
      sugestoes,
      pegadas,
      { marcaSlug: "ferrari", modeloSlug: "488-gtb" },
      "3550308",
    );
    expect(emSpMisto.map((x) => x.chave).sort()).toEqual([
      "ducati/panigale",
      "ferrari/roma",
    ]);
    expect(emSpMisto.some((x) => x.modeloSlug === "488-gtb")).toBe(false);
    expect(emSpMisto.some((x) => /sem modelo/i.test(x.modeloNome))).toBe(false);

    const soCarros = sugestoes.filter((s) => s.marcaSlug !== "ducati");
    const emSpCarros = outrosExclusivosNaCidade(
      soCarros,
      pegadas,
      { marcaSlug: "ferrari", modeloSlug: "488-gtb" },
      "3550308",
    );
    expect(emSpCarros.every((x) => x.marcaSlug !== "ducati")).toBe(true);
    expect(emSpCarros.map((x) => x.chave)).toEqual(["ferrari/roma"]);
  });

  it("contarOutrosExclusivosNoLocal não mistura e exclui Sem modelo", () => {
    const soCarros = sugestoes.filter((s) => s.marcaSlug !== "ducati");
    expect(
      contarOutrosExclusivosNoLocal(
        soCarros,
        pegadas,
        { marcaSlug: "ferrari", modeloSlug: "488-gtb" },
        { tipo: "municipio", codigo: "3550308" },
      ),
    ).toBe(1); // Roma
    expect(
      contarOutrosExclusivosNoLocal(
        soCarros,
        pegadas,
        { marcaSlug: "ferrari", modeloSlug: "488-gtb" },
        { tipo: "uf", uf: "SP" },
      ),
    ).toBe(1);
    expect(
      contarOutrosExclusivosNoLocal(
        soCarros,
        pegadas,
        { marcaSlug: "ferrari", modeloSlug: "488-gtb" },
        { tipo: "uf", uf: "PR" },
      ),
    ).toBe(1); // Huracán em Curitiba
    expect(
      contarOutrosExclusivosNoLocal(
        soCarros,
        pegadas,
        { marcaSlug: "ferrari", modeloSlug: "488-gtb" },
        { tipo: "municipio", codigo: "4106902" },
      ),
    ).toBe(1); // Huracán
  });

  it("hashExclusivosGrupoLocal preserva aba carros vs motos", () => {
    expect(
      hashExclusivosGrupoLocal("carros", {
        tipo: "municipio",
        codigo: "3550308",
      }),
    ).toContain("cidade=3550308");
    expect(
      hashExclusivosGrupoLocal("carros", {
        tipo: "municipio",
        codigo: "3550308",
      }),
    ).not.toContain("motos-exclusivas");
    expect(
      hashExclusivosGrupoLocal("motos", {
        tipo: "municipio",
        codigo: "3550308",
      }),
    ).toContain("cat=motos-exclusivas");
    expect(hashExclusivosGrupoLocal("motos", { tipo: "uf", uf: "SP" })).toMatch(
      /cat=motos-exclusivas/,
    );
    expect(
      hashExclusivosGrupoLocal("carros", { tipo: "uf", uf: "SP" }),
    ).toContain("uf=sp");
  });

  it("montarContextoRegistroExclusivo traz município, UF, região e contagens", () => {
    const pegada = pegadaDoModelo(dados, arquivo, 10);
    const soCarros = sugestoes.filter((s) => s.marcaSlug !== "ducati");
    const ctx = montarContextoRegistroExclusivo({
      tipo: "carros",
      pegada,
      atual: { marcaSlug: "ferrari", modeloSlug: "488-gtb" },
      itens: soCarros,
      pegadas,
      populacao: 100_000,
    });
    expect(ctx).not.toBeNull();
    expect(ctx!.nome).toBe("São Paulo");
    expect(ctx!.uf).toBe("SP");
    expect(ctx!.codigo).toBe("3550308");
    expect(ctx!.populacao).toBe(100_000);
    expect(ctx!.regiaoNome).toBe("Sudeste");
    expect(ctx!.regiaoSlug).toBe("sudeste");
    expect(ctx!.hrefMunicipio).toBe("#/municipio/3550308-sao-paulo/exclusivos");
    expect(ctx!.hrefEstado).toBe("#/estado/SP/exclusivos");
    expect(ctx!.hrefRegiao).toBe("#/regiao/sudeste/exclusivos");
    expect(ctx!.outrosNaCidade).toBe(1);
    expect(ctx!.outrosNaUf).toBe(1);
    expect(ctx!.hrefExclusivosCidade).not.toContain("motos");

    const html = htmlContextoRegistroExclusivo(ctx!);
    expect(html).toContain("exc-det-ctx");
    expect(html).toContain("Registrado em");
    expect(html).toContain("#/municipio/3550308-sao-paulo/exclusivos");
    expect(html).not.toContain('href="#/municipio/3550308-sao-paulo"');
    expect(html).toContain("#/estado/SP/exclusivos");
    expect(html).not.toContain('href="#/estado/SP"');
    expect(html).toContain("#/regiao/sudeste/exclusivos");
    expect(html).not.toContain('href="#/regiao/sudeste"');
    expect(html).toContain("Sudeste");
    expect(html).toContain("Pop.");
    expect(html).toContain("carros exclusivos");
    expect(html).not.toMatch(/motos exclusivas/i);
  });

  it("contexto de moto exclusiva não fala em carros", () => {
    const pegada = pegadaDePosicoes(dados, new Map([[1, 1]]));
    const motos: ItemSugestaoExclusivo[] = [
      {
        marcaSlug: "ducati",
        modeloSlug: "panigale",
        modeloNome: "Panigale",
        marcaNome: "Ducati",
        total: 1,
      },
      {
        marcaSlug: "mv-agusta",
        modeloSlug: "f4",
        modeloNome: "F4",
        marcaNome: "MV Agusta",
        total: 2,
      },
    ];
    const pegMotos = new Map<string, PegadaExclusivo>([
      ["ducati/panigale", pegada],
      ["mv-agusta/f4", pegadaDePosicoes(dados, new Map([[1, 2]]))],
    ]);
    const ctx = montarContextoRegistroExclusivo({
      tipo: "motos",
      pegada,
      atual: { marcaSlug: "ducati", modeloSlug: "panigale" },
      itens: motos,
      pegadas: pegMotos,
    });
    expect(ctx!.outrosNaCidade).toBe(1);
    const html = htmlContextoRegistroExclusivo(ctx!);
    expect(html).toContain("motos exclusivas");
    expect(html).not.toMatch(/carros exclusivos/i);
    expect(ctx!.hrefExclusivosCidade).toContain("motos-exclusivas");
  });

  it("htmlDescobertaExclusivo só renderiza seções com itens e usa details", () => {
    const mesmaMarca = outrosExclusivosMesmaMarca(sugestoes, {
      marcaSlug: "ferrari",
      modeloSlug: "488-gtb",
    });
    const mesmaCidade = outrosExclusivosNaCidade(
      sugestoes.filter((s) => s.marcaSlug !== "ducati"),
      pegadas,
      { marcaSlug: "ferrari", modeloSlug: "488-gtb" },
      "3550308",
    );
    const html = htmlDescobertaExclusivo({
      mesmaMarca,
      mesmaCidade,
      nomeCidade: "São Paulo",
      codigoCidade: "3550308",
      tipo: "carros",
    });
    expect(html).toContain("Outros carros exclusivos da mesma marca");
    expect(html).toContain("Outros carros exclusivos em São Paulo");
    expect(html).not.toContain("motos exclusivas");
    expect(html).toContain("<details");
    expect(html).toContain('data-exc-abrir-detalhe="ferrari/roma"');
    expect(html).not.toContain("Sem modelo informado");
    expect(html).not.toContain("Panigale");

    const htmlMotos = htmlDescobertaExclusivo({
      mesmaMarca: mesmaMarca.map((m) => ({ ...m })),
      mesmaCidade: [],
      tipo: "motos",
    });
    expect(htmlMotos).toContain("Outras motos exclusivas da mesma marca");
    expect(htmlMotos).not.toContain("carros exclusivos");

    expect(
      htmlDescobertaExclusivo({
        mesmaMarca: [],
        mesmaCidade: [],
        nomeCidade: "São Paulo",
      }),
    ).toBe("");
  });
});

describe("montarDadosCartaoModeloExclusivo", () => {
  it("monta cartão de carro exclusivo sem misturar motos", () => {
    const pegada = pegadaDoModelo(dados, arquivo, 10);
    const cartao = montarDadosCartaoModeloExclusivo({
      tipo: "carros",
      marcaNome: "Ferrari",
      modeloNome: "488 GTB",
      marcaSlug: "ferrari",
      modeloSlug: "488-gtb",
      total: 10,
      pegada,
    });
    expect(cartao.categoria).toBe("Carro exclusivo");
    expect(cartao.titulo).toBe("Ferrari 488 GTB");
    expect(cartao.subtitulo).toMatch(/Carro exclusivo/);
    expect(cartao.subtitulo).not.toMatch(/Moto/i);
    expect(cartao.partesArquivo[0]).toBe("carro-exclusivo");
    expect(cartao.metricas[0]!.rotulo).toBe("Unidades no Brasil");
    expect(cartao.metricas[0]!.valor).toBe("10");
    expect(cartao.metricas.some((m) => m.rotulo === "Cidade líder")).toBe(true);
    expect(
      cartao.metricas.some(
        (m) => m.rotulo === "Top 3 UFs" || m.rotulo === "UF",
      ),
    ).toBe(true);
  });

  it("monta cartão de moto exclusiva sem misturar carros", () => {
    const pegada = pegadaDePosicoes(dados, new Map([[1, 1]]));
    const cartao = montarDadosCartaoModeloExclusivo({
      tipo: "motos",
      marcaNome: "MV Agusta",
      modeloNome: "F4",
      marcaSlug: "mv-agusta",
      modeloSlug: "f4",
      total: 1,
      pegada,
    });
    expect(cartao.categoria).toBe("Moto exclusiva");
    expect(cartao.titulo).toBe("MV Agusta F4");
    expect(cartao.subtitulo).toContain("Moto exclusiva");
    expect(cartao.subtitulo).toContain("Único no Brasil");
    expect(cartao.subtitulo).not.toMatch(/Carro/i);
    expect(cartao.partesArquivo[0]).toBe("moto-exclusiva");
    expect(cartao.partesArquivo).toEqual(["moto-exclusiva", "mv-agusta", "f4"]);
    expect(cartao.metricas[0]!.valor).toBe("1");
  });
});

describe("CSS/a11y do detalhe e painel de exclusivos", () => {
  it("detalhe, perfil e raridade importam o CSS moderno isolado (não style.css)", () => {
    expect(fonteDetalhe).toContain('import "./exclusivos-moderno.css"');
    expect(fonteDetalhe).toContain('import "./exclusivos-detalhe-moderno.css"');
    expect(fontePerfil).toContain('import "./exclusivos-detalhe-moderno.css"');
    expect(fonteRaridade).toContain(
      'import "./exclusivos-detalhe-moderno.css"',
    );
    expect(fontePainel).toContain('import "./exclusivos-moderno.css"');
    expect(fontePainel).toContain('import "./exclusivos-detalhe.css"');
    expect(fonteDetalhe).not.toContain('import "./style.css"');
    expect(fontePerfil).not.toContain('import "./style.css"');
    expect(fonteRaridade).not.toContain('import "./style.css"');
    expect(fontePainel).not.toContain('import "./style.css"');
  });

  it("detalhe.css cobre contraste escuro, 360px, focus, reduced-motion e print", () => {
    expect(cssDetalhe).toContain(":focus-visible");
    expect(cssDetalhe).toContain("font-variant-numeric: tabular-nums");
    expect(cssDetalhe).toContain('data-tema="escuro"');
    expect(cssDetalhe).toContain("@media (max-width: 360px)");
    expect(cssDetalhe).toContain("@media (prefers-reduced-motion: reduce)");
    expect(cssDetalhe).toMatch(
      /@media print[\s\S]*\.exc-det-nav[\s\S]*display:\s*none\s*!important/,
    );
    expect(cssDetalhe).toMatch(
      /@media print[\s\S]*\.exc-det-sug-atalho[\s\S]*display:\s*none\s*!important/,
    );
  });

  it("detalhe-moderno.css reforça KPIs, perfil, raridade, a11y e print", () => {
    expect(cssDetalheModerno).toContain(".exc-det-kpi");
    expect(cssDetalheModerno).toContain(".exc-det-kpi-mais");
    expect(cssDetalheModerno).toContain(".exc-perfil-local");
    expect(cssDetalheModerno).toContain(".exc-perfil-mais");
    expect(cssDetalheModerno).toContain(".exc-badge-raridade");
    expect(cssDetalheModerno).toContain(".exc-raridade-legenda");
    expect(cssDetalheModerno).toContain("font-variant-numeric: tabular-nums");
    expect(cssDetalheModerno).toContain(":focus-visible");
    expect(cssDetalheModerno).toContain('data-tema="escuro"');
    expect(cssDetalheModerno).toContain("@media (max-width: 360px)");
    expect(cssDetalheModerno).toContain(
      "@media (prefers-reduced-motion: reduce)",
    );
    expect(cssDetalheModerno).toMatch(
      /@media print[\s\S]*\.exc-det-nav[\s\S]*display:\s*none\s*!important/,
    );
    expect(cssDetalheModerno).toMatch(
      /@media print[\s\S]*\.exc-perfil-acoes[\s\S]*display:\s*none\s*!important/,
    );
    expect(cssDetalheModerno).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("moderno.css reforça nav/resumo tabulares e oculta nav na impressão", () => {
    expect(cssModerno).toContain(".exc-det-nav-pos");
    expect(cssModerno).toContain(".exc-det-resumo dd");
    expect(cssModerno).toContain("font-variant-numeric: tabular-nums");
    expect(cssModerno).toMatch(
      /@media print[\s\S]*\.exc-det-nav[\s\S]*display:\s*none\s*!important/,
    );
  });

  it("painel marca data-exc-tipo e selo sem misturar carros/motos", () => {
    expect(fontePainel).toContain('data-exc-tipo="${esc(d.tipo)}"');
    expect(fontePainel).toContain('"Moto exclusiva"');
    expect(fontePainel).toContain('"Carro exclusivo"');
    expect(fontePainel).toContain("ROTULO_GRUPO_EXCLUSIVOS");
  });
});
