import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CAPITAIS, REGIOES } from "./regiao-estado";
import type { Dados, Frota, Meta, Municipios } from "./dados";
import {
  atalhosCompararContexto,
  calcularBenchmarkMotorizacao,
  hashCompararPar,
  htmlBlocoContextoMunicipio,
  larguraBarraBenchmark,
  somaFrotaColuna,
  textoRelativoMedia,
} from "./municipio-contexto";

function dadosFake(
  municipios: Municipios,
  frotaPorCodigo: Record<string, number[]>,
  colunas: string[] = ["TOTAL", "AUTOMOVEL"],
): Dados {
  const frota: Frota = {
    mes: "2026-01",
    colunas,
    municipios: frotaPorCodigo,
  };
  const meta = {
    mes_referencia: "2026-01",
    ufs: { SP: "São Paulo", RJ: "Rio de Janeiro", DF: "Distrito Federal" },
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
    tipos: [
      { coluna: "TOTAL", rotulo: "Total" },
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
    ],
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

/** Dataset mínimo: 2 em SP + 1 em RJ para médias estaduais ≠ nacionais. */
function dadosBenchmark(): Dados {
  return dadosFake(
    {
      "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
      "3509502": { nome: "Campinas", uf: "SP", populacao: 500 },
      "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 500 },
    },
    {
      // TOTAL, AUTOMOVEL
      "3550308": [800, 600],
      "3509502": [200, 100],
      "3304557": [100, 50],
    },
  );
}

describe("textoRelativoMedia", () => {
  it("formata acima / abaixo / próximo da média", () => {
    const acima = textoRelativoMedia(114, 100, "SP");
    expect(acima).not.toBeNull();
    expect(acima!.pct).toBeCloseTo(14, 10);
    expect(acima!.texto).toBe("+14% acima da média de SP");

    const abaixo = textoRelativoMedia(86, 100, "Brasil");
    expect(abaixo).not.toBeNull();
    expect(abaixo!.pct).toBeCloseTo(-14, 10);
    expect(abaixo!.texto).toBe("−14% abaixo da média de Brasil");

    expect(textoRelativoMedia(100.2, 100, "SP")!.texto).toBe(
      "próximo da média de SP",
    );
  });

  it("retorna null sem média válida", () => {
    expect(textoRelativoMedia(10, 0, "SP")).toBeNull();
    expect(textoRelativoMedia(Number.NaN, 10, "SP")).toBeNull();
  });
});

describe("calcularBenchmarkMotorizacao — médias exatas", () => {
  const dados = dadosBenchmark();

  it("média estadual = soma frota UF / soma pop UF (não média das taxas)", () => {
    // SP: (800+200)/(1000+500)*1000 = 1000/1500*1000 = 666,666…
    const bench = calcularBenchmarkMotorizacao(dados, "3509502");
    expect(bench).not.toBeNull();
    const somaSp = somaFrotaColuna(dados, "TOTAL", (c) => c.startsWith("35"));
    expect(somaSp).toEqual({ veiculos: 1000, populacao: 1500 });
    expect(bench!.uf.taxa).toBeCloseTo((1000 / 1500) * 1000, 10);
    expect(bench!.uf.taxa).toBeCloseTo(
      (bench!.uf.veiculos / bench!.uf.populacao) * 1000,
      10,
    );

    // Taxa individual de Campinas = 200/500*1000 = 400
    expect(bench!.municipio.taxa).toBeCloseTo(400, 10);
    // Média simples das taxas SP (800 e 400) = 600 ≠ 666,67 agregado
    expect(bench!.uf.taxa).not.toBeCloseTo(600, 5);
  });

  it("média nacional = soma frota BR / soma pop BR", () => {
    const bench = calcularBenchmarkMotorizacao(dados, "3509502");
    const somaBr = somaFrotaColuna(dados, "TOTAL");
    expect(somaBr).toEqual({ veiculos: 1100, populacao: 2000 });
    expect(bench!.brasil.taxa).toBeCloseTo((1100 / 2000) * 1000, 10);
    expect(bench!.vsUf!.texto).toMatch(/abaixo da média de SP/);
    expect(bench!.vsBrasil!.texto).toMatch(/abaixo da média de Brasil/);
  });

  it("município acima da média gera texto com +N%", () => {
    // São Paulo: 800/1000*1000 = 800; média SP ≈ 666,67 → acima
    const bench = calcularBenchmarkMotorizacao(dados, "3550308");
    expect(bench!.vsUf!.pct).toBeGreaterThan(0);
    expect(bench!.vsUf!.texto).toMatch(/^\+\d+% acima da média de SP$/);
  });

  it("código inexistente → null", () => {
    expect(calcularBenchmarkMotorizacao(dados, "0000000")).toBeNull();
  });
});

describe("larguraBarraBenchmark", () => {
  it("proporcional ao máximo e zero sem taxa", () => {
    expect(larguraBarraBenchmark(50, 100)).toBe(50);
    expect(larguraBarraBenchmark(100, 100)).toBe(100);
    expect(larguraBarraBenchmark(null, 100)).toBe(0);
    expect(larguraBarraBenchmark(10, 0)).toBe(0);
  });
});

describe("CAPITAIS × atalhosCompararContexto", () => {
  const municipios = JSON.parse(
    readFileSync(
      new URL("../public/data/municipios.json", import.meta.url),
      "utf8",
    ),
  ) as Municipios;

  /** Frota mínima (só TOTAL) para peers de porte; valores = população. */
  function dadosComCapitais(): Dados {
    const frotaMun: Record<string, number[]> = {};
    for (const [c, m] of Object.entries(municipios)) {
      frotaMun[c] = [Math.max(1, m.populacao)];
    }
    return dadosFake(municipios, frotaMun, ["TOTAL"]);
  }

  it("mapeia as 27 capitais oficiais e não oferece comparar a capital consigo", () => {
    const ufs = REGIOES.flatMap((r) => r.ufs);
    expect(ufs).toHaveLength(27);
    expect(Object.keys(CAPITAIS)).toHaveLength(27);

    const dados = dadosComCapitais();
    for (const [uf, codigo] of Object.entries(CAPITAIS)) {
      expect(municipios[codigo]?.uf).toBe(uf);
      const atalhos = atalhosCompararContexto(dados, codigo);
      expect(atalhos.capital, `capital ${uf}`).toBeNull();
      expect(atalhos.porte.every((p) => p.codigo !== codigo)).toBe(true);
    }
  });

  it("interior → capital do estado com hash #/comparar?cidades=atual,capital", () => {
    const dados = dadosComCapitais();
    // Campinas → São Paulo
    const atalhos = atalhosCompararContexto(dados, "3509502");
    expect(atalhos.capital).not.toBeNull();
    expect(atalhos.capital!.codigo).toBe("3550308");
    expect(atalhos.capital!.nome).toBe("São Paulo");
    expect(atalhos.capital!.hashComparar).toBe(
      "#/comparar?cidades=3509502,3550308",
    );
    expect(atalhos.capital!.hashMunicipio).toMatch(/^#\/municipio\/3550308-/);
  });
});

describe("porte semelhante e links #/comparar", () => {
  it("escolhe 3–4 peers próximos em população e exclui o município atual", () => {
    const dados = dadosFake(
      {
        "3509502": { nome: "Campinas", uf: "SP", populacao: 500_000 },
        "3501608": { nome: "Americana", uf: "SP", populacao: 480_000 },
        "3518800": { nome: "Guarulhos", uf: "SP", populacao: 520_000 },
        "3515004": { nome: "Embu", uf: "SP", populacao: 490_000 },
        "3513009": { nome: "Cotia", uf: "SP", populacao: 510_000 },
        "3519071": { nome: "Hortolândia", uf: "SP", populacao: 50_000 },
        "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 501_000 },
      },
      {
        "3509502": [1],
        "3501608": [1],
        "3518800": [1],
        "3515004": [1],
        "3513009": [1],
        "3519071": [1],
        "3304557": [1],
      },
      ["TOTAL"],
    );
    const atalhos = atalhosCompararContexto(dados, "3509502");
    expect(atalhos.porte.length).toBeGreaterThanOrEqual(3);
    expect(atalhos.porte.length).toBeLessThanOrEqual(4);
    expect(atalhos.porte.every((p) => p.codigo !== "3509502")).toBe(true);
    for (const p of atalhos.porte) {
      expect(p.hashComparar).toBe(`#/comparar?cidades=3509502,${p.codigo}`);
      expect(p.hashComparar).toBe(hashCompararPar("3509502", p.codigo));
      expect(p.hashComparar).toMatch(/^#\/comparar\?cidades=/);
      expect(p.hashComparar).not.toMatch(/[?&]a=/);
      expect(p.hashComparar).not.toMatch(/[?&]b=/);
      expect(p.hashMunicipio).toMatch(new RegExp(`^#/municipio/${p.codigo}-`));
    }
  });

  it("hashCompararPar usa o formato exato de pagina-comparar (cidades=)", () => {
    expect(hashCompararPar("4202404", "4205407")).toBe(
      "#/comparar?cidades=4202404,4205407",
    );
  });
});

describe("htmlBlocoContextoMunicipio", () => {
  it("renderiza barras, textos relativos e atalhos Comparar/Ficha", () => {
    const dados = dadosBenchmark();
    const html = htmlBlocoContextoMunicipio(dados, "3509502");
    expect(html).toContain('id="mun-ctx-titulo"');
    expect(html).toContain("Contexto e comparação rápida");
    expect(html).toContain("mun-blocos-moderno");
    expect(html).toContain("Veículos por 1.000 hab.");
    expect(html).toContain("mun-ctx-barra-mun");
    expect(html).toContain("Média SP");
    expect(html).toContain("Média Brasil");
    expect(html).toContain("Como as médias são calculadas");
    expect(html).toContain("Comparar com…");
    expect(html).toContain("Capital do estado");
    expect(html).toContain("#/comparar?cidades=3509502,3550308");
    expect(html).toContain(">Comparar</a>");
    expect(html).toContain(">Ficha</a>");
    expect(html).toContain("mun-ctx-atalhos-interativos");
  });

  it("na própria capital omite o atalho de capital", () => {
    const dados = dadosBenchmark();
    const html = htmlBlocoContextoMunicipio(dados, "3550308");
    expect(html).toContain("mun-ctx-benchmark");
    expect(html).not.toContain("Capital do estado");
  });

  it("código inexistente → string vazia", () => {
    expect(htmlBlocoContextoMunicipio(dadosBenchmark(), "0000000")).toBe("");
  });
});
