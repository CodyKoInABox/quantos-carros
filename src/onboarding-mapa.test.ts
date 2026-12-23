import { afterEach, describe, expect, it } from "vitest";
import {
  CHAVE_ONBOARDING_MAPA,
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
import { htmlOnboardingMapa, montarOnboardingMapa } from "./onboarding-mapa-ui";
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

describe("UI do onboarding e do resumo", () => {
  it("html do banner traz texto curto e atalhos limpos", () => {
    const html = htmlOnboardingMapa();
    expect(html).toContain(TEXTO_BOAS_VINDAS);
    expect(html).toContain("Pesquisa avançada");
    expect(html).toContain('href="#/pesquisa"');
    expect(html).toContain('data-onboarding-acao="fechar"');
    expect(html).not.toContain("Carros exclusivos");
  });

  it("html com KPIs mostra frota heroica e atalho Minha cidade", () => {
    const html = htmlOnboardingMapa({
      frotaTotal: "133,8 mi",
      kpis: [
        { rotulo: "Automóveis", valor: "60 mi" },
        { rotulo: "Motos", valor: "30 mi" },
        { rotulo: "Carros/hab.", valor: "0,30" },
      ],
    });
    expect(html).toContain("Frota do Brasil");
    expect(html).toContain("133,8 mi");
    expect(html).toContain("Automóveis");
    expect(html).toContain("Minha cidade");
    expect(html).toContain('data-onboarding-acao="minha-cidade"');
  });

  it("montarOnboardingMapa dispensa ao fechar e aciona a busca", () => {
    const a = armazem();
    const raiz = new ElFalso();
    let buscas = 0;
    montarOnboardingMapa({
      raiz: raiz as unknown as HTMLElement,
      abrirBusca: () => {
        buscas++;
      },
      armazem: a,
    });
    expect(raiz.hidden).toBe(false);
    expect(raiz.innerHTML).toContain(TEXTO_BOAS_VINDAS);
    expect(raiz.attrs.get("role")).toBe("region");

    raiz.clicar("busca");
    expect(buscas).toBe(1);
    expect(raiz.hidden).toBe(true);
    expect(raiz.innerHTML).toBe("");
    expect(a.dados[CHAVE_ONBOARDING_MAPA]).toBe(VALOR_ONBOARDING_DISPENSADO);
  });

  it("atualizarResumoMapa preenche texto e link", () => {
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
