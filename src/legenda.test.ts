import { afterEach, describe, expect, it } from "vitest";
import {
  alternarEstadoLegenda,
  aplicarEstadoLegenda,
  CHAVE_LEGENDA_RECOLHIDA,
  CLASSE_LEGENDA_RECOLHIDA,
  deveIniciarLegendaExpandida,
  formatarExtremaLegenda,
  formatarPctDaFrota,
  formatarRotuloFaixa,
  formatarValorLegenda,
  gradienteCssLegenda,
  htmlCabecalhoLegenda,
  htmlCorpoLegenda,
  htmlItemFaixaLegenda,
  ID_LEGENDA_CORPO,
  prepararRaizLegenda,
  LARGURA_LEGENDA_COMPACTA_PX,
  legendaEstaExpandida,
  lerPreferenciaLegendaExpandida,
  reiniciarPreferenciaLegendaSessao,
  ROTULO_EXPANDIR_LEGENDA,
  ROTULO_LEGENDA_PILULA,
  ROTULO_RECOLHER_LEGENDA,
  salvarPreferenciaLegendaExpandida,
  TEXTO_SEM_DADOS_LEGENDA,
} from "./legenda";
import { legendaLocalizador } from "./municipio";

afterEach(() => {
  reiniciarPreferenciaLegendaSessao();
});

function memoriaLocalStorage(): Storage {
  const mapa = new Map<string, string>();
  return {
    get length() {
      return mapa.size;
    },
    clear() {
      mapa.clear();
    },
    getItem(k: string) {
      return mapa.has(k) ? mapa.get(k)! : null;
    },
    setItem(k: string, v: string) {
      mapa.set(k, String(v));
    },
    removeItem(k: string) {
      mapa.delete(k);
    },
    key() {
      return null;
    },
  };
}

function alvoLegendaFake(expandidaInicial = true) {
  let recolhida = !expandidaInicial;
  let ariaExpanded = expandidaInicial ? "true" : "false";
  let ariaLabel = expandidaInicial
    ? ROTULO_RECOLHER_LEGENDA
    : ROTULO_EXPANDIR_LEGENDA;
  let title = ariaLabel;
  const botao = {
    getAttribute(nome: string) {
      if (nome === "aria-expanded") return ariaExpanded;
      if (nome === "aria-label") return ariaLabel;
      if (nome === "title") return title;
      return null;
    },
    setAttribute(nome: string, valor: string) {
      if (nome === "aria-expanded") ariaExpanded = valor;
      if (nome === "aria-label") ariaLabel = valor;
      if (nome === "title") title = valor;
    },
  };
  return {
    classList: {
      toggle(token: string, force?: boolean) {
        if (token !== CLASSE_LEGENDA_RECOLHIDA) return false;
        if (force === undefined) recolhida = !recolhida;
        else recolhida = force;
        return recolhida;
      },
      contains(token: string) {
        return token === CLASSE_LEGENDA_RECOLHIDA ? recolhida : false;
      },
    },
    querySelector(sel: string) {
      return sel === ".legenda-toggle" ? botao : null;
    },
    botao,
  };
}

describe("legendaLocalizador", () => {
  it("não repete o nome quando a cidade tem o nome do estado", () => {
    expect(legendaLocalizador("São Paulo", "SP", "São Paulo")).toBe(
      "São Paulo em destaque no mapa do estado.",
    );
    expect(legendaLocalizador("Rio de Janeiro", "RJ", "Rio de Janeiro")).toBe(
      "Rio de Janeiro em destaque no mapa do estado.",
    );
  });

  it("cita o estado nos outros casos", () => {
    expect(legendaLocalizador("Campinas", "SP", "São Paulo")).toBe(
      "Localização de Campinas no estado: São Paulo.",
    );
  });

  it("usa Distrito Federal para o DF", () => {
    expect(legendaLocalizador("Brasília", "DF", "Distrito Federal")).toBe(
      "Localização de Brasília no Distrito Federal.",
    );
  });
});

describe("formatarValorLegenda", () => {
  it("formata totais e por 1.000 hab.", () => {
    expect(formatarValorLegenda("total", 12345)).toBe("12.345");
    expect(formatarValorLegenda("por1000", 12.34)).toBe("12,3");
  });

  it("formata quebras de % da frota com o símbolo de porcentagem", () => {
    expect(formatarValorLegenda("pct", 12.5)).toBe("12,5%");
    expect(formatarValorLegenda("pct", 45)).toBe("45%");
    expect(formatarValorLegenda("pct", 0)).toBe("0%");
    expect(formatarValorLegenda("pct", 64.2)).toBe("64,2%");
    expect(formatarValorLegenda("pct", 0.023)).toBe("0,023%");
  });
});

describe("formatarPctDaFrota", () => {
  it("monta o texto do balão e da barra lateral", () => {
    expect(formatarPctDaFrota(64.2)).toBe("64,2% da frota");
    expect(formatarPctDaFrota(45)).toBe("45% da frota");
  });

  it("zero real permanece 0% da frota", () => {
    expect(formatarPctDaFrota(0)).toBe("0% da frota");
    expect(formatarPctDaFrota(-0)).toBe("0% da frota");
  });

  it("participações positivas < 0,01% viram < 0,01% da frota", () => {
    expect(formatarPctDaFrota(0.0001)).toBe("< 0,01% da frota");
    expect(formatarPctDaFrota(0.004)).toBe("< 0,01% da frota");
    expect(formatarPctDaFrota(0.008)).toBe("< 0,01% da frota");
    expect(formatarPctDaFrota(0.00999)).toBe("< 0,01% da frota");
  });

  it("limiar 0,01% e valores normais mantêm formatação existente", () => {
    expect(formatarPctDaFrota(0.01)).toBe("0,01% da frota");
    expect(formatarPctDaFrota(0.023)).toBe("0,023% da frota");
    expect(formatarPctDaFrota(1.23)).toBe("1,2% da frota");
    expect(formatarPctDaFrota(100)).toBe("100% da frota");
  });

  it("não duplica o símbolo %", () => {
    expect(formatarPctDaFrota(0.004)).toBe("< 0,01% da frota");
    expect(formatarPctDaFrota(0.004)).not.toContain("%%");
    expect(formatarPctDaFrota(64.2)).not.toContain("%%");
  });
});

describe("formatarRotuloFaixa", () => {
  it("formata faixas limpas em pt-BR e evita repetir min=max", () => {
    expect(formatarRotuloFaixa("12.345", "45.678")).toBe("12.345 – 45.678");
    expect(formatarRotuloFaixa("12,5%", "12,5%")).toBe("12,5%");
    expect(formatarRotuloFaixa("0", "0")).toBe("0");
    expect(formatarRotuloFaixa(" 10 ", " 20 ")).toBe("10 – 20");
  });

  it("tolera extremos vazios", () => {
    expect(formatarRotuloFaixa("", "10")).toBe("10");
    expect(formatarRotuloFaixa("10", "")).toBe("10");
    expect(formatarRotuloFaixa("", "")).toBe("");
  });

  it("formatarExtremaLegenda reutiliza o mesmo formato", () => {
    expect(formatarExtremaLegenda("-5%", "50%+")).toBe("-5% – 50%+");
  });
});

describe("gradienteCssLegenda", () => {
  it("monta o gradiente da pílula compacta", () => {
    expect(gradienteCssLegenda(["#fff", "#000"])).toBe(
      "linear-gradient(90deg, #fff, #000)",
    );
    expect(gradienteCssLegenda(["#abc"])).toBe("#abc");
    expect(gradienteCssLegenda([])).toBe("transparent");
  });
});

describe("preferência da legenda (localStorage)", () => {
  it("persiste expandida/recolhida e lê de volta", () => {
    const ls = memoriaLocalStorage();
    expect(salvarPreferenciaLegendaExpandida(false, ls)).toBe(true);
    expect(ls.getItem(CHAVE_LEGENDA_RECOLHIDA)).toBe("1");
    reiniciarPreferenciaLegendaSessao();
    expect(lerPreferenciaLegendaExpandida(ls)).toBe(false);

    expect(salvarPreferenciaLegendaExpandida(true, ls)).toBe(true);
    expect(ls.getItem(CHAVE_LEGENDA_RECOLHIDA)).toBe("0");
    reiniciarPreferenciaLegendaSessao();
    expect(lerPreferenciaLegendaExpandida(ls)).toBe(true);
  });

  it("fallback seguro quando localStorage lança erro", () => {
    const quebrado: Storage = {
      length: 0,
      clear() {},
      getItem() {
        throw new Error("bloqueado");
      },
      setItem() {
        throw new Error("bloqueado");
      },
      removeItem() {},
      key() {
        return null;
      },
    };
    expect(lerPreferenciaLegendaExpandida(quebrado)).toBe(null);
    expect(salvarPreferenciaLegendaExpandida(false, quebrado)).toBe(false);
    // Sessão mantém a escolha mesmo sem storage.
    expect(lerPreferenciaLegendaExpandida(quebrado)).toBe(false);
    expect(salvarPreferenciaLegendaExpandida(true, null)).toBe(false);
    expect(lerPreferenciaLegendaExpandida(null)).toBe(true);
  });

  it("inicia recolhida no mobile e expandida no desktop sem preferência", () => {
    expect(deveIniciarLegendaExpandida(LARGURA_LEGENDA_COMPACTA_PX, null)).toBe(
      false,
    );
    expect(deveIniciarLegendaExpandida(360, null)).toBe(false);
    expect(
      deveIniciarLegendaExpandida(LARGURA_LEGENDA_COMPACTA_PX + 1, null),
    ).toBe(true);
  });

  it("preferência salva vence a largura da tela", () => {
    const ls = memoriaLocalStorage();
    salvarPreferenciaLegendaExpandida(true, ls);
    expect(deveIniciarLegendaExpandida(360, ls)).toBe(true);
    reiniciarPreferenciaLegendaSessao();
    salvarPreferenciaLegendaExpandida(false, ls);
    expect(deveIniciarLegendaExpandida(1200, ls)).toBe(false);
  });
});

describe("alternância recolhido/expandido (aria-expanded)", () => {
  it("aplica aria-expanded, aria-controls e a classe recolhida", () => {
    const alvo = alvoLegendaFake(true);
    aplicarEstadoLegenda(alvo, false);
    expect(alvo.classList.contains(CLASSE_LEGENDA_RECOLHIDA)).toBe(true);
    expect(alvo.botao.getAttribute("aria-expanded")).toBe("false");
    expect(alvo.botao.getAttribute("aria-label")).toBe(ROTULO_EXPANDIR_LEGENDA);
    expect(alvo.botao.getAttribute("title")).toBe(ROTULO_EXPANDIR_LEGENDA);

    aplicarEstadoLegenda(alvo, true);
    expect(alvo.classList.contains(CLASSE_LEGENDA_RECOLHIDA)).toBe(false);
    expect(alvo.botao.getAttribute("aria-expanded")).toBe("true");
    expect(alvo.botao.getAttribute("aria-label")).toBe(ROTULO_RECOLHER_LEGENDA);
    expect(alvo.botao.getAttribute("title")).toBe(ROTULO_RECOLHER_LEGENDA);
  });

  it("alterna, persiste e reporta o novo estado", () => {
    const ls = memoriaLocalStorage();
    const alvo = alvoLegendaFake(true);
    expect(legendaEstaExpandida(alvo)).toBe(true);

    const depois = alternarEstadoLegenda(alvo, ls);
    expect(depois).toBe(false);
    expect(alvo.botao.getAttribute("aria-expanded")).toBe("false");
    expect(ls.getItem(CHAVE_LEGENDA_RECOLHIDA)).toBe("1");

    const deNovo = alternarEstadoLegenda(alvo, ls);
    expect(deNovo).toBe(true);
    expect(alvo.botao.getAttribute("aria-expanded")).toBe("true");
    expect(ls.getItem(CHAVE_LEGENDA_RECOLHIDA)).toBe("0");
  });
});

describe("html da legenda", () => {
  it("inclui pílula Legenda, aria-controls e nota de sem dados", () => {
    const cab = htmlCabecalhoLegenda(
      "Total de veículos",
      "veículos",
      "1 – 100",
      false,
      ["#eff3ff", "#08519c"],
    );
    expect(cab).toContain(`aria-expanded="false"`);
    expect(cab).toContain(`aria-controls="${ID_LEGENDA_CORPO}"`);
    expect(cab).toContain(`aria-label="${ROTULO_EXPANDIR_LEGENDA}"`);
    expect(cab).toContain(`title="${ROTULO_EXPANDIR_LEGENDA}"`);
    expect(cab).toContain(ROTULO_LEGENDA_PILULA);
    expect(cab).toContain("legenda-gradiente");
    expect(cab).toContain("linear-gradient(90deg, #eff3ff, #08519c)");
    expect(cab).toContain("Total de veículos");
    expect(cab).toContain("veículos");

    const corpo = htmlCorpoLegenda({
      itensHtml: htmlItemFaixaLegenda("#abc", "ok"),
      nota: "out/2026",
      semDados: true,
      corSemDados: "#e0e0e0",
    });
    expect(corpo).toContain(`id="${ID_LEGENDA_CORPO}"`);
    expect(corpo).toContain('aria-hidden="true"');
    expect(corpo).toContain("legenda-faixa-rotulo");
    expect(corpo).toContain(TEXTO_SEM_DADOS_LEGENDA);
    expect(corpo).toContain("out/2026");
    expect(corpo).toContain("#e0e0e0");
  });

  it("prepararRaizLegenda reforça region acessível", () => {
    const attrs = new Map<string, string>();
    prepararRaizLegenda({
      getAttribute: (n) => (attrs.has(n) ? attrs.get(n)! : null),
      setAttribute: (n, v) => {
        attrs.set(n, v);
      },
    });
    expect(attrs.get("role")).toBe("region");
    expect(attrs.get("aria-label")).toBe(ROTULO_LEGENDA_PILULA);
  });
});
