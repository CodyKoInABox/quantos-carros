import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it } from "vitest";
import {
  apenasParametrosMapa,
  buscaMapaGuardada,
  buscaMapaParaLinks,
  canonicalizarBuscaMapa,
  CLASSE_MAPA_SELECAO_UX,
  classesPalcoSelecaoMapa,
  escreverEstadoMapa,
  guardarBuscaMapa,
  lerEstadoMapa,
  navegacaoMapa,
  ordenarParametros,
  semParametrosMapa,
  temParametrosMapa,
  temSelecaoMapaAtiva,
} from "./estado-url-mapa";
import type { ContextoMapa, EstadoMapa } from "./estado-url-mapa";
import { lerPeriodo, PERIODO_ATUAL } from "./linha-tempo";
import { CLASSE_INFO_SELECAO_UX, SELECAO_PADRAO } from "./selecao";

const fonteEstadoUrl = readFileSync(
  new URL("./estado-url-mapa.ts", import.meta.url),
  "utf8",
);

const tipos = [
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
  { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
  { coluna: "CAMINHAO TRATOR", rotulo: "Caminhão-trator" },
];

const ctx: ContextoMapa = {
  tipos,
  municipios: {
    "3550308": { nome: "São Paulo", uf: "SP" },
    "2927408": { nome: "Salvador", uf: "BA" },
  } as unknown as ContextoMapa["municipios"],
  ufs: { SP: "São Paulo", BA: "Bahia" },
};

const meses = ["2013-12", "2014-12", "2020-12", "2026-10"];

const estado = (p: Partial<EstadoMapa> = {}): EstadoMapa => ({
  selecao: { ...SELECAO_PADRAO },
  periodo: PERIODO_ATUAL,
  foco: null,
  ...p,
});

/** Lê a query inteira (seleção, período e foco) como o mapa faz ao abrir. */
function lerTudo(busca: string): EstadoMapa {
  const { selecao, foco } = lerEstadoMapa(busca, ctx);
  return { selecao, periodo: lerPeriodo(busca, meses), foco };
}

describe("escreverEstadoMapa", () => {
  it("deixa a URL padrão limpa, sem parâmetros", () => {
    expect(escreverEstadoMapa(estado())).toBe("");
    expect(escreverEstadoMapa(estado(), "?")).toBe("");
    expect(escreverEstadoMapa(estado(), "?tipo=motocicleta&uf=SP")).toBe("");
  });

  it("escreve os parâmetros na ordem canônica", () => {
    expect(
      escreverEstadoMapa(
        estado({
          selecao: {
            tipo: "MOTOCICLETA",
            metrica: "por1000",
            veiculo: null,
            dimensao: null,
          },
          periodo: { modo: "mes", mes: "2020-12" },
          foco: { tipo: "regiao", slug: "nordeste" },
        }),
        "?regiao=nordeste&mes=2020-12",
      ),
    ).toBe(
      "?tipo=motocicleta&metrica=por-1000-habitantes&mes=2020-12&regiao=nordeste",
    );
  });

  it("mantém parâmetros que não são do mapa", () => {
    expect(
      escreverEstadoMapa(
        estado({ foco: { tipo: "uf", uf: "SP" } }),
        "?utm_source=x&tipo=motocicleta",
      ),
    ).toBe("?uf=SP&utm_source=x");
  });
});

describe("ida e volta do estado do mapa", () => {
  const casos: [string, EstadoMapa][] = [
    [
      "tipo + métrica + recorte + período",
      estado({
        selecao: {
          tipo: "MOTOCICLETA",
          metrica: "por1000",
          veiculo: null,
          dimensao: null,
        },
        periodo: { modo: "mes", mes: "2020-12" },
        foco: { tipo: "regiao", slug: "nordeste" },
      }),
    ],
    [
      "crescimento + estado",
      estado({
        periodo: { modo: "crescimento", de: "2013-12" },
        foco: { tipo: "uf", uf: "SP" },
      }),
    ],
    [
      "marca + métrica por habitante",
      estado({
        selecao: {
          tipo: "TOTAL",
          metrica: "por1000",
          veiculo: { marca: "volkswagen", modelo: null },
          dimensao: null,
        },
      }),
    ],
    [
      "modelo + % da frota + município",
      estado({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: { marca: "volkswagen", modelo: "gol" },
          dimensao: null,
        },
        foco: { tipo: "municipio", codigo: "3550308" },
      }),
    ],
    [
      "dimensão + valor + região",
      estado({
        selecao: {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "combustivel", valor: "eletrico" },
        },
        foco: { tipo: "regiao", slug: "nordeste" },
      }),
    ],
    [
      "tipo + % da frota",
      estado({
        selecao: {
          tipo: "MOTOCICLETA",
          metrica: "pct",
          veiculo: null,
          dimensao: null,
        },
      }),
    ],
    [
      "tipo com hífen",
      estado({
        selecao: {
          tipo: "CAMINHAO TRATOR",
          metrica: "total",
          veiculo: null,
          dimensao: null,
        },
        foco: { tipo: "uf", uf: "BA" },
      }),
    ],
  ];

  for (const [nome, e] of casos) {
    it(nome, () => {
      const busca = escreverEstadoMapa(e);
      expect(busca.startsWith("?")).toBe(true);
      expect(lerTudo(busca)).toEqual(e);
      // Reescrever o que foi lido dá a mesma URL (estável).
      expect(escreverEstadoMapa(lerTudo(busca))).toBe(busca);
      expect(canonicalizarBuscaMapa(busca, ctx, meses)).toBe(busca);
    });
  }
});

describe("compatibilidade com links antigos", () => {
  it("aceita os parâmetros antigos em qualquer ordem e caixa", () => {
    expect(lerTudo("?uf=sp")).toEqual(
      estado({ foco: { tipo: "uf", uf: "SP" } }),
    );
    expect(lerTudo("?regiao=nordeste")).toEqual(
      estado({ foco: { tipo: "regiao", slug: "nordeste" } }),
    );
    expect(lerTudo("?municipio=3550308")).toEqual(
      estado({ foco: { tipo: "municipio", codigo: "3550308" } }),
    );
    expect(lerTudo("?comparar=2013-12")).toEqual(
      estado({ periodo: { modo: "crescimento", de: "2013-12" } }),
    );
    expect(lerTudo("?uf=SP&tipo=motocicleta")).toEqual(
      estado({
        selecao: { ...SELECAO_PADRAO, tipo: "MOTOCICLETA" },
        foco: { tipo: "uf", uf: "SP" },
      }),
    );
  });

  it("normaliza a caixa da UF e a ordem sem mudar o sentido", () => {
    expect(canonicalizarBuscaMapa("?uf=sp", ctx, meses)).toBe("?uf=SP");
    expect(canonicalizarBuscaMapa("?uf=SP&tipo=motocicleta", ctx, meses)).toBe(
      "?tipo=motocicleta&uf=SP",
    );
  });
});

describe("valores inválidos", () => {
  it("ignora valores desconhecidos e volta ao padrão", () => {
    expect(
      lerTudo("?tipo=nave&metrica=xyz&uf=ZZ&mes=abc&comparar=1999-01"),
    ).toEqual(estado());
    expect(
      canonicalizarBuscaMapa(
        "?tipo=nave&metrica=xyz&uf=ZZ&mes=abc&comparar=1999-01",
        ctx,
        meses,
      ),
    ).toBe("");
  });

  it("tira município inexistente, modelo sem marca e % da frota sem filtro", () => {
    expect(canonicalizarBuscaMapa("?municipio=1234567", ctx, meses)).toBe("");
    expect(canonicalizarBuscaMapa("?modelo=gol", ctx, meses)).toBe("");
    expect(
      canonicalizarBuscaMapa("?metrica=percentual-da-frota", ctx, meses),
    ).toBe("");
    expect(canonicalizarBuscaMapa("?metrica=pct", ctx, meses)).toBe("");
    expect(canonicalizarBuscaMapa("?tipo=total&metrica=pct", ctx, meses)).toBe(
      "",
    );
  });

  it("mantém tipo + metrica=pct e aceita o slug antigo", () => {
    expect(
      canonicalizarBuscaMapa("?tipo=motocicleta&metrica=pct", ctx, meses),
    ).toBe("?tipo=motocicleta&metrica=pct");
    expect(
      canonicalizarBuscaMapa(
        "?metrica=percentual-da-frota&tipo=automovel",
        ctx,
        meses,
      ),
    ).toBe("?tipo=automovel&metrica=pct");
  });

  it("quando comparar e mes vêm juntos, vale comparar", () => {
    expect(
      canonicalizarBuscaMapa("?mes=2020-12&comparar=2013-12", ctx, meses),
    ).toBe("?comparar=2013-12");
  });

  it("tira repetições e o mês mais recente (igual ao atual)", () => {
    expect(canonicalizarBuscaMapa("?uf=SP&uf=BA", ctx, meses)).toBe("?uf=SP");
    expect(canonicalizarBuscaMapa("?mes=2026-10", ctx, meses)).toBe("");
  });

  it("sem a lista de meses, mantém os parâmetros de período", () => {
    expect(canonicalizarBuscaMapa("?mes=2020-12&uf=sp", ctx, null)).toBe(
      "?mes=2020-12&uf=SP",
    );
    expect(canonicalizarBuscaMapa("?marca=fiat&mes=2020-12", ctx, [])).toBe(
      "?marca=fiat",
    );
  });
});

describe("separação dos parâmetros", () => {
  it("reconhece, separa e ordena", () => {
    expect(temParametrosMapa("?utm_source=x")).toBe(false);
    expect(temParametrosMapa("?uf=SP")).toBe(true);
    expect(semParametrosMapa("?tipo=motocicleta&utm_source=x&uf=SP")).toBe(
      "?utm_source=x",
    );
    expect(apenasParametrosMapa("?utm_source=x&uf=SP&tipo=motocicleta")).toBe(
      "?uf=SP&tipo=motocicleta",
    );
    expect(ordenarParametros("?uf=SP&utm_source=x&tipo=motocicleta")).toBe(
      "?tipo=motocicleta&uf=SP&utm_source=x",
    );
    expect(ordenarParametros("")).toBe("");
  });
});

describe("mapa e páginas por hash", () => {
  beforeEach(() => guardarBuscaMapa(""));

  it("guarda só a parte do mapa", () => {
    guardarBuscaMapa("?tipo=motocicleta&utm_source=x");
    expect(buscaMapaGuardada()).toBe("?tipo=motocicleta");
  });

  it("links para o mapa usam a URL atual ou, sem parâmetros do mapa, a guardada", () => {
    guardarBuscaMapa("?tipo=motocicleta");
    expect(buscaMapaParaLinks("")).toBe("?tipo=motocicleta");
    expect(buscaMapaParaLinks("?utm_source=x")).toBe("?tipo=motocicleta");
    expect(buscaMapaParaLinks("?uf=SP")).toBe("?uf=SP");
  });

  it("ao sair do mapa, tira os parâmetros do mapa", () => {
    expect(navegacaoMapa(false, "?tipo=motocicleta&uf=SP", "")).toEqual({
      acao: "trocar",
      busca: "",
      reaplicar: false,
    });
    expect(navegacaoMapa(false, "?tipo=motocicleta&utm_source=x", "")).toEqual({
      acao: "trocar",
      busca: "?utm_source=x",
      reaplicar: false,
    });
    expect(navegacaoMapa(false, "", "?tipo=motocicleta")).toEqual({
      acao: "manter",
    });
  });

  it("ao voltar ao mapa sem parâmetros, restaura o estado guardado", () => {
    expect(navegacaoMapa(true, "", "?tipo=motocicleta&uf=SP")).toEqual({
      acao: "trocar",
      busca: "?tipo=motocicleta&uf=SP",
      reaplicar: true,
    });
    expect(navegacaoMapa(true, "", "")).toEqual({ acao: "manter" });
    expect(navegacaoMapa(true, "?tipo=automovel", "?uf=SP")).toEqual({
      acao: "manter",
    });
  });

  it("link 'Ver no mapa' só com recorte mantém os filtros guardados", () => {
    expect(
      navegacaoMapa(
        true,
        "?municipio=3550308",
        "?tipo=motocicleta&metrica=por-1000-habitantes&uf=BA",
      ),
    ).toEqual({
      acao: "trocar",
      busca: "?tipo=motocicleta&metrica=por-1000-habitantes&municipio=3550308",
      reaplicar: true,
    });
    // Sem filtros guardados, nada muda.
    expect(navegacaoMapa(true, "?municipio=3550308", "?uf=BA")).toEqual({
      acao: "manter",
    });
    // Link de marca/modelo é um filtro novo: não mistura.
    expect(navegacaoMapa(true, "?marca=fiat", "?uf=BA")).toEqual({
      acao: "manter",
    });
  });
});

describe("UX seleção no mapa (pagina-regiao-ux-moderno)", () => {
  it("importa o CSS isolado", () => {
    expect(fonteEstadoUrl).toContain('import "./pagina-regiao-ux-moderno.css"');
  });

  it("temSelecaoMapaAtiva e classesPalcoSelecaoMapa refletem o estado", () => {
    expect(
      temSelecaoMapaAtiva({ selecao: { ...SELECAO_PADRAO }, foco: null }),
    ).toBe(false);
    expect(
      classesPalcoSelecaoMapa({
        selecao: { ...SELECAO_PADRAO },
        foco: null,
      }),
    ).toBe("");
    expect(
      classesPalcoSelecaoMapa({
        selecao: { ...SELECAO_PADRAO },
        foco: { tipo: "municipio", codigo: "3550308" },
      }),
    ).toBe(`${CLASSE_MAPA_SELECAO_UX} ${CLASSE_INFO_SELECAO_UX}`);
  });
});
