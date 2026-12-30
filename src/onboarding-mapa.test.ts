import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CHAVE_ONBOARDING_MAPA,
  ROTULO_DISPENSAR_DICA,
  ROTULO_ENTENDI,
  TEXTO_BOAS_VINDAS,
  VALOR_ONBOARDING_DISPENSADO,
  atualizarResumoMapa,
  deveMostrarOnboarding,
  dispensarOnboarding,
  ehDeepLinkMapa,
  hashPesquisaDoMapa,
  onboardingDispensado,
  reiniciarOnboardingSessao,
  rotuloMetricaResumo,
  textoResumoContextual,
  unidadeLegenda,
} from "./onboarding-mapa";
import {
  htmlOnboardingMapa,
  htmlPilulaOnboarding,
  montarOnboardingMapa,
} from "./onboarding-mapa-ui";
import { SELECAO_PADRAO } from "./selecao";

function armazem(inicial: Record<string, string> = {}) {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (k: string) => (k in dados ? dados[k]! : null),
    setItem: (k: string, v: string) => {
      dados[k] = v;
    },
  };
}

const quebrado = {
  getItem: () => {
    throw new Error("bloqueado");
  },
  setItem: () => {
    throw new Error("bloqueado");
  },
};

afterEach(() => {
  reiniciarOnboardingSessao();
});

describe("deep link do mapa", () => {
  it("vazio ou só lixo de tracking não é deep link", () => {
    expect(ehDeepLinkMapa("")).toBe(false);
    expect(ehDeepLinkMapa("?")).toBe(false);
    expect(ehDeepLinkMapa("?utm_source=x")).toBe(false);
  });

  it("cidade, UF, região ou filtro específico são deep link", () => {
    expect(ehDeepLinkMapa("?municipio=3550308")).toBe(true);
    expect(ehDeepLinkMapa("?uf=SP")).toBe(true);
    expect(ehDeepLinkMapa("?regiao=sul")).toBe(true);
    expect(ehDeepLinkMapa("?tipo=automovel")).toBe(true);
    expect(ehDeepLinkMapa("?metrica=pct&dim=cor&valor=vermelha")).toBe(true);
    expect(ehDeepLinkMapa("?marca=ferrari")).toBe(true);
  });
});

describe("primeira visita e dispensa", () => {
  it("mostra na primeira visita sem deep link", () => {
    const a = armazem();
    expect(deveMostrarOnboarding("", a)).toBe(true);
    expect(deveMostrarOnboarding("?", a)).toBe(true);
  });

  it("não mostra com deep link, mesmo sem dispensa", () => {
    const a = armazem();
    expect(deveMostrarOnboarding("?uf=RJ", a)).toBe(false);
    expect(
      deveMostrarOnboarding("?tipo=automovel&metrica=por-1000-habitantes", a),
    ).toBe(false);
  });

  it("dispensa persiste e nunca reaparece", () => {
    const a = armazem();
    expect(dispensarOnboarding(a)).toBe(true);
    expect(a.dados[CHAVE_ONBOARDING_MAPA]).toBe(VALOR_ONBOARDING_DISPENSADO);
    expect(onboardingDispensado(a)).toBe(true);
    expect(deveMostrarOnboarding("", a)).toBe(false);
    reiniciarOnboardingSessao();
    expect(deveMostrarOnboarding("", a)).toBe(false);
  });

  it("com localStorage indisponível: mostra, dispensa na sessão e não volta", () => {
    expect(deveMostrarOnboarding("", null)).toBe(true);
    expect(dispensarOnboarding(null)).toBe(false);
    expect(deveMostrarOnboarding("", null)).toBe(false);
  });

  it("localStorage que lança erro: trata como não dispensado até a sessão", () => {
    expect(onboardingDispensado(quebrado)).toBe(false);
    expect(deveMostrarOnboarding("", quebrado)).toBe(true);
    expect(dispensarOnboarding(quebrado)).toBe(false);
    expect(deveMostrarOnboarding("", quebrado)).toBe(false);
  });
});

describe("resumo contextual e link para pesquisa", () => {
  it("monta frases humanas com métrica e lugar", () => {
    expect(
      textoResumoContextual({
        assunto: "Automóveis",
        metrica: "por1000",
        lugar: "Brasil",
      }),
    ).toBe("Automóveis · por 1.000 hab. · Brasil");

    expect(
      textoResumoContextual({
        assunto: "Cor: Vermelha",
        metrica: "pct",
        lugar: "São Paulo",
      }),
    ).toBe("Cor: Vermelha · % da frota · São Paulo");

    expect(
      textoResumoContextual({
        assunto: "Frota total",
        metrica: "total",
        lugar: "Brasil",
      }),
    ).toBe("Frota total · veículos · Brasil");

    expect(
      textoResumoContextual({
        assunto: "Motocicletas",
        metrica: "total",
        lugar: "Região Sul",
        crescimento: true,
      }),
    ).toBe("Motocicletas · crescimento (%) · Região Sul");
  });

  it("rótulos e unidades da legenda em pt-BR", () => {
    expect(rotuloMetricaResumo("por1000")).toBe("por 1.000 hab.");
    expect(rotuloMetricaResumo("pct")).toBe("% da frota");
    expect(rotuloMetricaResumo("total")).toBe("veículos");
    expect(unidadeLegenda("por1000")).toBe("veículos / 1.000 hab.");
    expect(unidadeLegenda("pct")).toBe("% da frota");
    expect(unidadeLegenda("total")).toBe("veículos");
    expect(unidadeLegenda("total", true)).toBe("% de crescimento");
  });

  it("gera #/pesquisa pré-preenchido com o recorte do mapa", () => {
    expect(hashPesquisaDoMapa(SELECAO_PADRAO, null)).toBe("#/pesquisa");

    expect(
      hashPesquisaDoMapa(
        { ...SELECAO_PADRAO, tipo: "AUTOMOVEL", metrica: "por1000" },
        null,
      ),
    ).toBe("#/pesquisa?tipo=automovel");

    expect(hashPesquisaDoMapa(SELECAO_PADRAO, { tipo: "uf", uf: "SP" })).toBe(
      "#/pesquisa?local=uf%3Asp",
    );

    expect(
      hashPesquisaDoMapa(
        {
          tipo: "TOTAL",
          metrica: "pct",
          veiculo: null,
          dimensao: { dim: "cor", valor: "vermelha" },
        },
        { tipo: "uf", uf: "SP" },
      ),
    ).toBe("#/pesquisa?local=uf%3Asp&cor=vermelha");

    expect(
      hashPesquisaDoMapa(
        {
          tipo: "TOTAL",
          metrica: "total",
          veiculo: { marca: "ferrari", modelo: "488-gtb" },
          dimensao: null,
        },
        { tipo: "municipio", codigo: "3550308" },
      ),
    ).toBe("#/pesquisa?local=municipio%3A3550308&marca=ferrari&modelo=488-gtb");

    expect(
      hashPesquisaDoMapa(SELECAO_PADRAO, { tipo: "regiao", slug: "sul" }),
    ).toBe("#/pesquisa?local=regiao%3Asul");
  });
});

/** DOM mínimo (sem jsdom) para exercitar montarOnboardingMapa / atualizarResumoMapa. */
class ElFalso {
  innerHTML = "";
  hidden = false;
  attrs = new Map<string, string>();
  ouvintes: Array<{ tipo: string; fn: (ev: unknown) => void }> = [];

  setAttribute(n: string, v: string) {
    this.attrs.set(n, v);
  }

  addEventListener(tipo: string, fn: (ev: unknown) => void) {
    this.ouvintes.push({ tipo, fn });
  }

  removeEventListener(tipo: string, fn: (ev: unknown) => void) {
    this.ouvintes = this.ouvintes.filter(
      (o) => !(o.tipo === tipo && o.fn === fn),
    );
  }

  /** Dispara clique num alvo com `data-onboarding-acao`. */
  clicar(acao: string) {
    const alvo = {
      dataset: { onboardingAcao: acao },
      closest: (sel: string) =>
        sel === "[data-onboarding-acao]" ? alvo : null,
    };
    const ev = {
      target: alvo,
      preventDefault() {},
    };
    for (const o of this.ouvintes.filter((x) => x.tipo === "click")) o.fn(ev);
  }
}

/** Alvo de teclado injetável (document falso) para Escape. */
class TecladoFalso {
  ouvintes: Array<{ tipo: string; fn: (ev: unknown) => void }> = [];

  addEventListener(tipo: string, fn: (ev: unknown) => void) {
    this.ouvintes.push({ tipo, fn });
  }

  removeEventListener(tipo: string, fn: (ev: unknown) => void) {
    this.ouvintes = this.ouvintes.filter(
      (o) => !(o.tipo === tipo && o.fn === fn),
    );
  }

  disparar(
    key: string,
    alvo: { closest?: (sel: string) => unknown } | null = null,
  ) {
    const ev = {
      key,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      target: alvo,
      defaultPrevented: false,
      preventDefault() {
        this.defaultPrevented = true;
      },
    };
    for (const o of this.ouvintes.filter((x) => x.tipo === "keydown")) {
      o.fn(ev);
    }
    return ev;
  }
}

describe("UI do onboarding e do resumo", () => {
  it("html da pílula é enxuto: Brasil + fechar acessível, sem card antigo", () => {
    const html = htmlOnboardingMapa();
    expect(html).toContain("onboarding-mapa-pilula");
    expect(html).toContain("Brasil");
    expect(html).toContain('data-onboarding-acao="fechar"');
    expect(html).toContain(`aria-label="${ROTULO_DISPENSAR_DICA}"`);
    expect(html).toContain(`title="${ROTULO_ENTENDI}"`);
    expect(html).not.toContain(TEXTO_BOAS_VINDAS);
    expect(html).not.toContain("Pesquisa avançada");
    expect(html).not.toContain("Carros exclusivos");
    expect(html).not.toContain("onboarding-mapa-kpis");
  });

  it("html com frota mostra pílula compacta e atalho Minha cidade", () => {
    const html = htmlOnboardingMapa({
      frotaTotal: "133.826.984",
      kpis: [
        { rotulo: "Automóveis", valor: "60 mi" },
        { rotulo: "Motos", valor: "30 mi" },
        { rotulo: "Carros/hab.", valor: "0,30" },
      ],
    });
    expect(html).toContain("Brasil");
    expect(html).toContain("133.826.984");
    expect(html).toContain("veículos");
    expect(html).toContain("Minha cidade");
    expect(html).toContain('data-onboarding-acao="minha-cidade"');
    expect(html).not.toContain("Automóveis");
    expect(html).not.toContain("onboarding-mapa-kpi");
  });

  it("htmlPilulaOnboarding monta a linha compacta", () => {
    expect(htmlPilulaOnboarding({ frotaTotal: "133.826.984" })).toContain(
      "133.826.984",
    );
    expect(htmlPilulaOnboarding({ frotaTotal: "1" })).toContain("veículos");
  });

  it("montarOnboardingMapa dispensa ao fechar", () => {
    const a = armazem();
    const raiz = new ElFalso();
    const teclado = new TecladoFalso();
    montarOnboardingMapa({
      raiz: raiz as unknown as HTMLElement,
      abrirBusca: () => {},
      dados: { frotaTotal: "10" },
      armazem: a,
      alvoTeclado: teclado,
    });
    expect(raiz.hidden).toBe(false);
    expect(raiz.innerHTML).toContain("Brasil");
    expect(raiz.innerHTML).toContain("10");
    expect(raiz.attrs.get("role")).toBe("region");
    expect(raiz.attrs.get("aria-label")).toBe("Frota do Brasil");
    expect(teclado.ouvintes.some((o) => o.tipo === "keydown")).toBe(true);

    raiz.clicar("fechar");
    expect(raiz.hidden).toBe(true);
    expect(raiz.innerHTML).toBe("");
    expect(a.dados[CHAVE_ONBOARDING_MAPA]).toBe(VALOR_ONBOARDING_DISPENSADO);
    expect(teclado.ouvintes).toHaveLength(0);
  });

  it("montarOnboardingMapa dispensa com Escape", () => {
    const a = armazem();
    const raiz = new ElFalso();
    const teclado = new TecladoFalso();
    let dispensas = 0;
    montarOnboardingMapa({
      raiz: raiz as unknown as HTMLElement,
      abrirBusca: () => {},
      dados: { frotaTotal: "10" },
      armazem: a,
      alvoTeclado: teclado,
      aoDispensar: () => {
        dispensas++;
      },
    });
    const ev = teclado.disparar("Escape");
    expect(ev.defaultPrevented).toBe(true);
    expect(raiz.hidden).toBe(true);
    expect(raiz.innerHTML).toBe("");
    expect(dispensas).toBe(1);
    expect(a.dados[CHAVE_ONBOARDING_MAPA]).toBe(VALOR_ONBOARDING_DISPENSADO);
    // Escape repetido após dispensa é no-op.
    teclado.disparar("Escape");
    expect(dispensas).toBe(1);
  });

  it("Escape não dispensa quando o foco está num campo editável", () => {
    const a = armazem();
    const raiz = new ElFalso();
    const teclado = new TecladoFalso();
    montarOnboardingMapa({
      raiz: raiz as unknown as HTMLElement,
      abrirBusca: () => {},
      dados: { frotaTotal: "10" },
      armazem: a,
      alvoTeclado: teclado,
    });
    const input = {
      closest: (sel: string) =>
        sel === "input, textarea, select, [contenteditable=true]"
          ? input
          : null,
    };
    const ev = teclado.disparar("Escape", input);
    expect(ev.defaultPrevented).toBe(false);
    expect(raiz.hidden).toBe(false);
    expect(a.dados[CHAVE_ONBOARDING_MAPA]).toBeUndefined();
  });

  it("montarOnboardingMapa aciona Minha cidade sem dispensar a pílula", async () => {
    const a = armazem();
    const raiz = new ElFalso();
    let cidades = 0;
    montarOnboardingMapa({
      raiz: raiz as unknown as HTMLElement,
      abrirBusca: () => {},
      abrirMinhaCidade: () => {
        cidades++;
      },
      dados: { frotaTotal: "133.826.984" },
      armazem: a,
      alvoTeclado: null,
    });
    raiz.clicar("minha-cidade");
    // import("./minha-cidade") é async; sem painel montado cai no fallback.
    await vi.waitFor(() => {
      expect(cidades).toBe(1);
    });
    // Troca/localização abre o painel; a pílula permanece até o ×.
    expect(raiz.hidden).toBe(false);
    expect(a.dados[CHAVE_ONBOARDING_MAPA]).toBeUndefined();
  });

  it("atualizarResumoMapa preenche texto e link (API preservada)", () => {
    const raiz = new ElFalso();
    atualizarResumoMapa(
      raiz as unknown as HTMLElement,
      "Automóveis · por 1.000 hab. · Brasil",
      "#/pesquisa?tipo=automovel",
    );
    expect(raiz.hidden).toBe(false);
    expect(raiz.innerHTML).toContain("Automóveis · por 1.000 hab. · Brasil");
    expect(raiz.innerHTML).toContain("Abrir na Pesquisa");
    expect(raiz.innerHTML).toContain('href="#/pesquisa?tipo=automovel"');
    expect(raiz.attrs.get("role")).toBe("status");
  });
});
