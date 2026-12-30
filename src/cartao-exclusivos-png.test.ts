import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import {
  ALTURA_CARTAO,
  ESCALA_CARTAO,
  LARGURA_CARTAO,
} from "./cartao-resumo-png";
import {
  atualizarCacheCartaoExclusivos,
  desenharCartaoExclusivos,
  limparCacheCartaoExclusivos,
  montarDadosCartaoExclusivosDaPagina,
  nomeArquivoCartaoExclusivos,
  prepararCartaoExclusivos,
  subtituloCartaoExclusivos,
  tituloCartaoExclusivos,
  type DadosCartaoExclusivos,
} from "./cartao-exclusivos-png";
import {
  ESTADO_EXCLUSIVOS_PADRAO,
  LIMIAR_RARIDADE,
  filtrarOrdenarExclusivos,
  montarExclusivos,
} from "./exclusivos";
import { formatarInteiro, formatarMes } from "./format";
import { decodificarIndice } from "./mm";
import type { IndiceMM } from "./mm";

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const indice: IndiceMM = decodificarIndice(
  ler<Parameters<typeof decodificarIndice>[0]>("mm/indice.json"),
);
const mesFmt = formatarMes(indice.mes || "2026-10");

function mockCtx() {
  return {
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    fillText: vi.fn(),
    measureText: vi.fn((t: string) => ({ width: String(t).length * 8 })),
    beginPath: vi.fn(),
    moveTo: vi.fn(),
    arcTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    clip: vi.fn(),
    arc: vi.fn(),
    font: "",
    fillStyle: "",
    strokeStyle: "",
    lineWidth: 1,
    textBaseline: "top",
    textAlign: "left",
  };
}

function stubCanvas(): HTMLCanvasElement {
  const ctx = mockCtx();
  return {
    width: 0,
    height: 0,
    getContext: () => ctx,
  } as unknown as HTMLCanvasElement;
}

describe("nomeArquivoCartaoExclusivos", () => {
  it("gera nomes para todas, categoria e país", () => {
    expect(nomeArquivoCartaoExclusivos()).toBe("quantos-carros-exclusivos.png");
    expect(nomeArquivoCartaoExclusivos("todas")).toBe(
      "quantos-carros-exclusivos.png",
    );
    expect(nomeArquivoCartaoExclusivos("superesportivos")).toBe(
      "quantos-carros-exclusivos-superesportivos.png",
    );
    expect(nomeArquivoCartaoExclusivos("alto-luxo")).toBe(
      "quantos-carros-exclusivos-alto-luxo.png",
    );
    expect(nomeArquivoCartaoExclusivos("todas", "italia")).toBe(
      "quantos-carros-exclusivos-italia.png",
    );
    expect(nomeArquivoCartaoExclusivos("superesportivos", "italia")).toBe(
      "quantos-carros-exclusivos-superesportivos-italia.png",
    );
  });

  it("inclui slug da busca no nome; vazio não altera", () => {
    expect(nomeArquivoCartaoExclusivos("todas", "", "ferrari")).toBe(
      "quantos-carros-exclusivos-ferrari.png",
    );
    expect(nomeArquivoCartaoExclusivos("todas", "italia", "ferrari")).toBe(
      "quantos-carros-exclusivos-italia-ferrari.png",
    );
    expect(nomeArquivoCartaoExclusivos("motos-exclusivas", "", "ducati")).toBe(
      "quantos-carros-exclusivos-motos-exclusivas-ducati.png",
    );
    expect(nomeArquivoCartaoExclusivos("todas", "", "   ")).toBe(
      "quantos-carros-exclusivos.png",
    );
    expect(nomeArquivoCartaoExclusivos("todas", "", "Ferrari!")).toBe(
      "quantos-carros-exclusivos-ferrari.png",
    );
  });

  it("inclui com-modelo no nome quando ?com_modelo=1", () => {
    expect(nomeArquivoCartaoExclusivos("todas", "", "", true)).toBe(
      "quantos-carros-exclusivos-com-modelo.png",
    );
    expect(
      nomeArquivoCartaoExclusivos("motos-exclusivas", "italia", "", true),
    ).toBe("quantos-carros-exclusivos-motos-exclusivas-italia-com-modelo.png");
    expect(nomeArquivoCartaoExclusivos("todas", "", "ferrari", true)).toBe(
      "quantos-carros-exclusivos-ferrari-com-modelo.png",
    );
  });
});

describe("título e subtítulo", () => {
  it("usa o título geral ou o rótulo da categoria", () => {
    expect(tituloCartaoExclusivos("todas")).toBe("Carros exclusivos");
    expect(tituloCartaoExclusivos("motos-exclusivas")).toBe("Motos exclusivas");
    expect(tituloCartaoExclusivos("superesportivos")).toBe(
      "Superesportivos e hipercarros",
    );
    expect(tituloCartaoExclusivos("eletricos-exclusivos")).toBe(
      "Elétricos exclusivos",
    );
  });

  it('indica a busca no título com — filtro: "…"', () => {
    expect(tituloCartaoExclusivos("todas", "ferrari")).toBe(
      'Carros exclusivos — filtro: "ferrari"',
    );
    expect(tituloCartaoExclusivos("motos-exclusivas", "ducati")).toBe(
      'Motos exclusivas — filtro: "ducati"',
    );
    expect(tituloCartaoExclusivos("todas", "  ")).toBe("Carros exclusivos");
    expect(tituloCartaoExclusivos("todas", "")).toBe("Carros exclusivos");
  });

  it("monta subtítulo com veículos, marcas e raridades quando houver", () => {
    const todas = montarExclusivos(indice, "todas");
    const sub = subtituloCartaoExclusivos(todas);
    expect(sub).toContain("veículo");
    expect(sub).toContain("marca");
    expect(sub).toContain(formatarInteiro(todas.resumo.totalVeiculos));
    expect(sub).toContain(formatarInteiro(todas.resumo.totalMarcas));
    if (todas.resumo.raridades.length > 0) {
      expect(sub).toContain(`raridades (< ${LIMIAR_RARIDADE})`);
      expect(sub).toContain(formatarInteiro(todas.resumo.raridades.length));
    }
  });

  it("inclui o país no subtítulo quando filtrado", () => {
    const todas = montarExclusivos(indice, "todas");
    const sub = subtituloCartaoExclusivos(todas, "italia");
    expect(sub.startsWith("Itália · ")).toBe(true);
    expect(sub).toContain("veículo");
  });

  it("inclui a busca no subtítulo quando filtrado", () => {
    const todas = montarExclusivos(indice, "todas");
    const sub = subtituloCartaoExclusivos(todas, "", "ferrari");
    expect(sub).toContain('filtro: "ferrari"');
    expect(sub).toContain("veículo");
  });
});

describe("prepararCartaoExclusivos", () => {
  it("devolve null quando não há marcas", () => {
    const vazio = montarExclusivos(
      { ...indice, marcas: [] },
      "superesportivos",
    );
    expect(prepararCartaoExclusivos(vazio, mesFmt)).toBeNull();
  });

  it("monta top 5 com modelo líder, frações e arquivo (todas)", () => {
    const m = montarExclusivos(indice, "todas");
    const cartao = prepararCartaoExclusivos(m, mesFmt);
    expect(cartao).not.toBeNull();
    expect(cartao!.titulo).toBe("Carros exclusivos");
    expect(cartao!.itens).toHaveLength(5);
    expect(cartao!.itens[0]!.fracao).toBe(1);
    expect(cartao!.itens[0]!.posicao).toBe(1);
    for (const item of cartao!.itens) {
      expect(item.fracao).toBeGreaterThanOrEqual(0);
      expect(item.fracao).toBeLessThanOrEqual(1);
      expect(item.nome.length).toBeGreaterThan(0);
      expect(item.valorTexto.length).toBeGreaterThan(0);
    }
    const lider = m.marcas[0]!;
    expect(cartao!.itens[0]!.nome).toBe(lider.nome);
    if (lider.topModelos[0]) {
      expect(cartao!.itens[0]!.modeloLider).toBe(lider.topModelos[0].nome);
    }
    expect(cartao!.mes).toBe(mesFmt);
    expect(cartao!.fonte).toContain("SENATRAN / RENAVAM");
    expect(cartao!.fonte).toContain("codykoinabox.github.io/quantos-carros");
    expect(cartao!.arquivo).toBe("quantos-carros-exclusivos.png");
    expect(cartao!.categoria).toBe("todas");
    expect(cartao!.pais).toBe("");
    expect(cartao!.comModelo).toBe(false);
    if (m.resumo.raridades.length > 0) {
      expect(cartao!.subtitulo).toContain(`(< ${LIMIAR_RARIDADE})`);
    }
  });

  it("respeita categoria filtrada (superesportivos)", () => {
    const m = montarExclusivos(indice, "superesportivos");
    const cartao = prepararCartaoExclusivos(m, mesFmt);
    expect(cartao).not.toBeNull();
    expect(cartao!.titulo).toBe("Superesportivos e hipercarros");
    expect(cartao!.categoria).toBe("superesportivos");
    expect(cartao!.arquivo).toBe(
      "quantos-carros-exclusivos-superesportivos.png",
    );
    expect(cartao!.itens.length).toBeGreaterThan(0);
    expect(cartao!.itens.length).toBeLessThanOrEqual(5);
    for (const item of cartao!.itens) {
      const marca = m.marcas.find((x) => x.nome === item.nome)!;
      expect(marca.categoria).toBe("superesportivos");
    }
  });

  it("respeita país filtrado no arquivo e subtítulo", () => {
    const m = montarExclusivos(indice, "todas");
    const filtrado = {
      ...m,
      marcas: m.marcas.filter((x) => x.origem.startsWith("Itália")),
    };
    const cartao = prepararCartaoExclusivos(filtrado, mesFmt, "italia");
    expect(cartao).not.toBeNull();
    expect(cartao!.pais).toBe("italia");
    expect(cartao!.arquivo).toBe("quantos-carros-exclusivos-italia.png");
    expect(cartao!.subtitulo.startsWith("Itália · ")).toBe(true);
  });

  it("omite raridades do subtítulo quando o recorte não tem nenhuma", () => {
    const m = montarExclusivos(indice, "todas");
    const semRaros = {
      ...m,
      resumo: { ...m.resumo, raridades: [] },
    };
    const cartao = prepararCartaoExclusivos(semRaros, mesFmt);
    expect(cartao).not.toBeNull();
    expect(cartao!.subtitulo).not.toContain("raridade");
  });

  it("respeita busca no título, subtítulo, totais e nome do arquivo (carros)", () => {
    const base = montarExclusivos(indice, "todas");
    const filtrado = filtrarOrdenarExclusivos(base, {
      ...ESTADO_EXCLUSIVOS_PADRAO,
      busca: "ferrari",
    });
    expect(filtrado.marcas.length).toBeGreaterThan(0);
    const cartao = prepararCartaoExclusivos(filtrado, mesFmt, "", "ferrari");
    expect(cartao).not.toBeNull();
    expect(cartao!.titulo).toBe('Carros exclusivos — filtro: "ferrari"');
    expect(cartao!.subtitulo).toContain('filtro: "ferrari"');
    expect(cartao!.subtitulo).toContain(
      formatarInteiro(filtrado.resumo.totalVeiculos),
    );
    expect(cartao!.subtitulo).toContain(
      formatarInteiro(filtrado.resumo.totalMarcas),
    );
    expect(cartao!.arquivo).toBe("quantos-carros-exclusivos-ferrari.png");
    expect(cartao!.busca).toBe("ferrari");
    expect(cartao!.itens.every((i) => /ferrari/i.test(i.nome))).toBe(true);
    expect(cartao!.titulo).not.toContain("Motos exclusivas");
  });

  it("respeita busca no cartão de Motos exclusivas sem misturar carros", () => {
    const base = montarExclusivos(indice, "motos-exclusivas");
    const filtrado = filtrarOrdenarExclusivos(base, {
      ...ESTADO_EXCLUSIVOS_PADRAO,
      busca: "ducati",
    });
    expect(filtrado.marcas.length).toBeGreaterThan(0);
    const cartao = prepararCartaoExclusivos(filtrado, mesFmt, "", "ducati");
    expect(cartao).not.toBeNull();
    expect(cartao!.titulo).toBe('Motos exclusivas — filtro: "ducati"');
    expect(cartao!.titulo).not.toContain("Carros exclusivos");
    expect(cartao!.categoria).toBe("motos-exclusivas");
    expect(cartao!.arquivo).toBe(
      "quantos-carros-exclusivos-motos-exclusivas-ducati.png",
    );
    expect(cartao!.itens.every((i) => /ducati/i.test(i.nome))).toBe(true);
  });

  it("separa estritamente Carros exclusivos × Motos exclusivas", () => {
    const carros = prepararCartaoExclusivos(
      montarExclusivos(indice, "todas"),
      mesFmt,
    );
    const motos = prepararCartaoExclusivos(
      montarExclusivos(indice, "motos-exclusivas"),
      mesFmt,
    );
    expect(carros).not.toBeNull();
    expect(motos).not.toBeNull();
    expect(carros!.titulo).toBe("Carros exclusivos");
    expect(motos!.titulo).toBe("Motos exclusivas");
    expect(carros!.categoria).not.toBe("motos-exclusivas");
    expect(motos!.categoria).toBe("motos-exclusivas");
    expect(carros!.arquivo).toBe("quantos-carros-exclusivos.png");
    expect(motos!.arquivo).toBe(
      "quantos-carros-exclusivos-motos-exclusivas.png",
    );
    const nomesCarro = new Set(carros!.itens.map((i) => i.nome));
    for (const item of motos!.itens) {
      expect(nomesCarro.has(item.nome)).toBe(false);
    }
  });

  it('nunca destaca "Sem modelo informado" quando há modelo real', () => {
    const base = montarExclusivos(indice, "todas");
    const marca = base.marcas[0]!;
    const comGenerico = {
      ...base,
      marcas: [
        {
          ...marca,
          topModelos: [
            {
              nome: "Sem modelo informado",
              slug: "sem-modelo-informado",
              total: 99_999,
            },
            ...(marca.topModelos[0]
              ? [marca.topModelos[0]]
              : [
                  {
                    nome: "296",
                    slug: "296",
                    total: 10,
                  },
                ]),
          ],
        },
        ...base.marcas.slice(1),
      ],
    };
    const cartao = prepararCartaoExclusivos(comGenerico, mesFmt);
    expect(cartao).not.toBeNull();
    expect(cartao!.itens[0]!.modeloLider).toBeDefined();
    expect(cartao!.itens[0]!.modeloLider).not.toMatch(/sem modelo informado/i);
    expect(cartao!.fonte).toContain("SENATRAN");
    expect(cartao!.fonte).toMatch(/out\/2026|outubro/i);
  });

  it("busca sem matches: null (botões da página desabilitam exportações)", () => {
    const base = montarExclusivos(indice, "todas");
    const vazio = filtrarOrdenarExclusivos(base, {
      ...ESTADO_EXCLUSIVOS_PADRAO,
      busca: "xyzzy-inexistente-42",
    });
    expect(vazio.marcas).toHaveLength(0);
    expect(
      prepararCartaoExclusivos(vazio, mesFmt, "", "xyzzy-inexistente-42"),
    ).toBeNull();
  });
});

describe("cache da página e wiring", () => {
  it("usa o cache da página no download e valida a categoria/país/busca do hash", () => {
    limparCacheCartaoExclusivos();
    const m = montarExclusivos(indice, "superesportivos");
    const cartao = prepararCartaoExclusivos(m, mesFmt)!;
    atualizarCacheCartaoExclusivos({ dados: cartao });
    expect(
      montarDadosCartaoExclusivosDaPagina("#/exclusivos?cat=superesportivos"),
    ).toEqual(cartao);
    expect(montarDadosCartaoExclusivosDaPagina("#/exclusivos")).toBeNull();
    expect(montarDadosCartaoExclusivosDaPagina("#/destaques")).toBeNull();
    expect(
      montarDadosCartaoExclusivosDaPagina(
        "#/exclusivos?cat=superesportivos&pais=italia",
      ),
    ).toBeNull();
    expect(
      montarDadosCartaoExclusivosDaPagina(
        "#/exclusivos?cat=superesportivos&q=ferrari",
      ),
    ).toBeNull();
    limparCacheCartaoExclusivos();
    expect(
      montarDadosCartaoExclusivosDaPagina("#/exclusivos?cat=superesportivos"),
    ).toBeNull();

    const comPais = prepararCartaoExclusivos(m, mesFmt, "italia")!;
    atualizarCacheCartaoExclusivos({ dados: comPais });
    expect(
      montarDadosCartaoExclusivosDaPagina(
        "#/exclusivos?cat=superesportivos&pais=italia",
      ),
    ).toEqual(comPais);
    expect(
      montarDadosCartaoExclusivosDaPagina("#/exclusivos?cat=superesportivos"),
    ).toBeNull();

    const comBusca = prepararCartaoExclusivos(m, mesFmt, "", "ferrari")!;
    atualizarCacheCartaoExclusivos({ dados: comBusca });
    expect(
      montarDadosCartaoExclusivosDaPagina(
        "#/exclusivos?cat=superesportivos&q=ferrari",
      ),
    ).toEqual(comBusca);
    expect(
      montarDadosCartaoExclusivosDaPagina("#/exclusivos?cat=superesportivos"),
    ).toBeNull();

    const comModelo = prepararCartaoExclusivos(m, mesFmt, "", "", true)!;
    expect(comModelo.comModelo).toBe(true);
    expect(comModelo.arquivo).toContain("com-modelo");
    atualizarCacheCartaoExclusivos({ dados: comModelo });
    expect(
      montarDadosCartaoExclusivosDaPagina(
        "#/exclusivos?cat=superesportivos&com_modelo=1",
      ),
    ).toEqual(comModelo);
    expect(
      montarDadosCartaoExclusivosDaPagina("#/exclusivos?cat=superesportivos"),
    ).toBeNull();
  });

  it("botão Baixar cartão PNG segue o padrão visual compartilhado", () => {
    const html = botaoBaixarCartao();
    expect(html).toContain("data-baixar-cartao");
    expect(html).toContain("data-copiar-cartao");
    expect(html).toContain("Baixar cartão PNG");
    expect(html).toContain("Copiar imagem");
  });

  it("pagina-exclusivos e main conectam o cartão PNG", () => {
    const pagina = readFileSync(
      new URL("./pagina-exclusivos.ts", import.meta.url),
      "utf8",
    );
    const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
    const resumo = readFileSync(
      new URL("./cartao-resumo-png.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("botaoBaixarCartao");
    expect(pagina).toContain("atualizarCacheCartaoExclusivos");
    expect(pagina).toContain("prepararCartaoExclusivos");
    expect(pagina).toContain("limparCacheCartaoExclusivos");
    expect(pagina).toContain("atualizarBotoesExportacaoExclusivos");
    expect(pagina).toContain("estado.busca");
    expect(main).toContain("[data-baixar-cartao], [data-copiar-cartao]");
    expect(main).toContain("cartao-resumo-png");
    expect(main).toContain("baixarCartaoDaPagina");
    expect(main).toContain("copiarCartaoDaPagina");
    expect(resumo).toContain("cartao-exclusivos-png");
    expect(resumo).toContain("tentarBaixarCartaoExclusivos");
    expect(resumo).toContain("tentarCopiarCartaoExclusivos");
  });

  it("desabilita CSV / Copiar resumo / Cartão PNG com 0 marcas e reabilita", () => {
    const pagina = readFileSync(
      new URL("./pagina-exclusivos.ts", import.meta.url),
      "utf8",
    );
    expect(pagina).toContain("atualizarBotoesExportacaoExclusivos");
    expect(pagina).toContain('"[data-baixar-csv]"');
    expect(pagina).toContain('"[data-copiar-resumo]"');
    expect(pagina).toContain('"[data-baixar-cartao]"');
    expect(pagina).toContain("botao.disabled = !ativo");
    expect(pagina).toContain("filtrado.marcas.length > 0");
    expect(pagina).toContain("m.marcas.length > 0");
  });
});

describe("desenharCartaoExclusivos", () => {
  const amostra: DadosCartaoExclusivos = {
    titulo: "Carros exclusivos",
    subtitulo: "12.345 veículos · 28 marcas · 5 raridades (< 10)",
    itens: [
      {
        posicao: 1,
        nome: "Porsche",
        modeloLider: "Cayenne",
        valorTexto: "45.000",
        fracao: 1,
      },
      {
        posicao: 2,
        nome: "Ferrari",
        modeloLider: "296",
        valorTexto: "3.200",
        fracao: 0.07,
      },
      {
        posicao: 3,
        nome: "Lamborghini",
        modeloLider: "Urus",
        valorTexto: "2.100",
        fracao: 0.05,
      },
      {
        posicao: 4,
        nome: "McLaren",
        valorTexto: "800",
        fracao: 0.02,
      },
      {
        posicao: 5,
        nome: "Pagani",
        valorTexto: "4",
        fracao: 0.001,
      },
    ],
    mes: "outubro de 2026",
    fonte:
      "SENATRAN / RENAVAM · out/2026 · codykoinabox.github.io/quantos-carros",
    arquivo: "quantos-carros-exclusivos.png",
    categoria: "todas",
    pais: "",
    busca: "",
    comModelo: false,
  };

  it("mantém badge de carro vs moto estritamente separados", () => {
    const canvas = stubCanvas();
    desenharCartaoExclusivos(amostra, "claro", canvas);
    const textosCarro = (
      canvas.getContext("2d")!.fillText as ReturnType<typeof vi.fn>
    ).mock.calls.map((c) => c[0]);
    expect(textosCarro).toContain("Carro exclusivo");
    expect(textosCarro).not.toContain("Moto exclusiva");

    const moto: DadosCartaoExclusivos = {
      ...amostra,
      titulo: "Motos exclusivas",
      categoria: "motos-exclusivas",
      arquivo: "quantos-carros-exclusivos-motos-exclusivas.png",
    };
    const canvasMoto = stubCanvas();
    desenharCartaoExclusivos(moto, "claro", canvasMoto);
    const textosMoto = (
      canvasMoto.getContext("2d")!.fillText as ReturnType<typeof vi.fn>
    ).mock.calls.map((c) => c[0]);
    expect(textosMoto).toContain("Moto exclusiva");
    expect(textosMoto).toContain("Motos exclusivas");
    expect(textosMoto).not.toContain("Carro exclusivo");
  });

  it("preenche o canvas em 2× 1200×630 nos temas claro e escuro", () => {
    for (const tema of ["claro", "escuro"] as const) {
      const canvas = stubCanvas();
      const out = desenharCartaoExclusivos(amostra, tema, canvas);
      expect(out.width).toBe(LARGURA_CARTAO * ESCALA_CARTAO);
      expect(out.height).toBe(ALTURA_CARTAO * ESCALA_CARTAO);
      expect(out.width).toBe(2400);
      expect(out.height).toBe(1260);
      const ctx = out.getContext("2d")!;
      expect(ctx.fillRect).toHaveBeenCalled();
      const textos = (ctx.fillText as ReturnType<typeof vi.fn>).mock.calls.map(
        (c) => c[0],
      );
      expect(textos).toContain("Quantos Carros");
      expect(textos).toContain("Carro exclusivo");
      expect(textos).toContain("Carros exclusivos");
      expect(textos.some((t) => String(t).includes("Porsche"))).toBe(true);
      expect(textos.some((t) => String(t).includes("Cayenne"))).toBe(true);
      expect(textos).toContain(amostra.fonte);
    }
  });

  it("trunca limpo nomes longos de marca/modelo sem misturar carros e motos", () => {
    const longo: DadosCartaoExclusivos = {
      ...amostra,
      itens: [
        {
          posicao: 1,
          nome: "Automobili Lamborghini Squadra Corse Super Trofeo",
          modeloLider: "Huracán Super Trofeo EVO2 Edição Especial Extrema",
          valorTexto: "12",
          fracao: 1,
        },
      ],
    };
    const canvas = stubCanvas();
    desenharCartaoExclusivos(longo, "claro", canvas);
    const textos = (
      canvas.getContext("2d")!.fillText as ReturnType<typeof vi.fn>
    ).mock.calls.map((c) => String(c[0]));
    expect(textos).toContain("Carro exclusivo");
    expect(textos).not.toContain("Moto exclusiva");
    const rotulo = textos.find(
      (t) => t.includes("Lamborghini") || t.endsWith("…"),
    );
    expect(rotulo).toBeDefined();
    // Rótulo desenhado cabe na coluna (mock: 8px/char; coluna ~360*2).
    expect(rotulo!.length * 8).toBeLessThanOrEqual(360 * 2 + 8);
  });
});
