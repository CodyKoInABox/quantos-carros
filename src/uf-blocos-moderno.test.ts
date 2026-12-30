/**
 * Polimento visual/a11y do cartograma e blocos de municípios (UF).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { htmlCartogramaUf, ligarCartogramaUf } from "./mapa-uf-cartograma";
import {
  htmlComUfBlocosMais,
  LIMITE_UF_BLOCOS_VISIVEL,
  partirUfBlocosVisivel,
} from "./municipios-estado";
import {
  htmlCartaoFrotaParecidaEstado,
  htmlListaFrotaParecidaEstado,
  htmlSecaoFrotaParecidaEstado,
  LIMITE_VISIVEL_PARECIDOS,
  municipiosParecidosNoEstado,
  partirParecidosVisivel,
  type MunicipioFrotaEstado,
} from "./municipios-parecidos-estado";

const ler = (nome: string): string =>
  readFileSync(new URL("./" + nome, import.meta.url), "utf8");

const css = ler("uf-blocos-moderno.css");
const cartograma = ler("mapa-uf-cartograma.ts");
const munEstado = ler("municipios-estado.ts");
const munParecidos = ler("municipios-parecidos-estado.ts");
const style = ler("style.css");
const main = ler("main.ts");

function m(
  codigo: string,
  nome: string,
  uf: string,
  total: number,
): MunicipioFrotaEstado {
  return { codigo, nome, uf, total };
}

describe("uf-blocos-moderno.css (import isolado)", () => {
  it("é importado pelos três módulos e não toca style.css / main.ts", () => {
    expect(cartograma).toContain('import "./uf-blocos-moderno.css"');
    expect(munEstado).toContain('import "./uf-blocos-moderno.css"');
    expect(munParecidos).toContain('import "./uf-blocos-moderno.css"');
    expect(main).not.toContain("uf-blocos-moderno");
    expect(style).not.toContain("uf-blocos-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
  });

  it("cobre cartograma, blocos, foco, 360px, escuro, print e motion", () => {
    expect(css).toContain(".cartouf-sigla");
    expect(css).toContain('aria-current="true"');
    expect(css).toContain(":focus-visible");
    expect(css).toContain("tabular-nums");
    expect(css).toContain(".lug-tabela-municipios");
    expect(css).toContain(".lug-mun-mais");
    expect(css).toContain(".uf-blocos-mais");
    expect(css).toContain(".uf-blocos-parecidos");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain("print-color-adjust");
    expect(css).toContain("min-height: 44px");
  });
});

describe("htmlCartogramaUf (estado ativo + a11y)", () => {
  it("marca a UF selecionada com aria-current e aria-pressed", () => {
    const html = htmlCartogramaUf({
      totais: { SP: 70, RJ: 20, PR: 10 },
      ufSelecionada: "SP",
      idPrefixo: "ufb",
    });
    expect(html).toContain('data-cartouf-uf="SP"');
    expect(html).toContain("cartouf-uf--sel");
    expect(html).toContain('aria-current="true"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toMatch(/data-cartouf-uf="SP"[^>]*aria-current="true"/);
    expect(html).not.toMatch(/data-cartouf-uf="RJ"[^>]*aria-current/);
    expect(html).toContain('class="cartouf-sigla"');
    expect(html).toContain('aria-live="polite"');
  });

  it("sem seleção não emite aria-current", () => {
    const html = htmlCartogramaUf({
      totais: { SP: 10 },
      idPrefixo: "ufb2",
    });
    expect(html).not.toContain("aria-current");
    expect(html).toContain('aria-pressed="false"');
  });
});

describe("ligarCartogramaUf (aria-current dinâmico)", () => {
  it("liga e limpa aria-current ao filtrar", () => {
    const attrs = new Map<string, string>([
      ["data-cartouf-uf", "SP"],
      ["data-cartouf-qtd", "10"],
      ["aria-pressed", "false"],
    ]);
    const classes = new Set<string>(["cartouf-uf"]);
    const btn = {
      disabled: false,
      getAttribute(n: string) {
        return attrs.get(n) ?? null;
      },
      setAttribute(n: string, v: string) {
        attrs.set(n, v);
      },
      removeAttribute(n: string) {
        attrs.delete(n);
      },
      classList: {
        toggle(n: string, on?: boolean) {
          if (on === true) classes.add(n);
          else if (on === false) classes.delete(n);
        },
        contains(n: string) {
          return classes.has(n);
        },
      },
      closest(sel: string) {
        return sel === "[data-cartouf-uf]" ? btn : null;
      },
    };
    const clickFns = new Set<EventListener>();
    const root = {
      matches: (s: string) => s === "[data-cartouf]",
      getAttribute: () => "",
      setAttribute() {},
      querySelector: (sel: string) =>
        sel === "[data-cartouf-status]"
          ? { textContent: "" }
          : sel === "[data-cartouf-todas]"
            ? { hidden: true }
            : sel === "[data-cartouf-ver-estado]"
              ? {
                  hidden: true,
                  href: "",
                  textContent: "",
                  setAttribute() {},
                }
              : sel === '[data-cartouf-uf="SP"]'
                ? btn
                : null,
      querySelectorAll: (sel: string) =>
        sel === "[data-cartouf-uf]" ? [btn] : [],
      addEventListener: (t: string, fn: EventListener) => {
        if (t === "click") clickFns.add(fn);
      },
      removeEventListener: (t: string, fn: EventListener) => {
        if (t === "click") clickFns.delete(fn);
      },
      contains: () => true,
    } as unknown as HTMLElement;

    const ctrl = ligarCartogramaUf(root, { onFiltro: () => {} });
    for (const fn of clickFns) fn({ target: btn } as unknown as Event);
    expect(attrs.get("aria-current")).toBe("true");
    expect(attrs.get("aria-pressed")).toBe("true");
    expect(classes.has("cartouf-uf--sel")).toBe(true);

    ctrl.setUf("", true);
    expect(attrs.has("aria-current")).toBe(false);
    expect(attrs.get("aria-pressed")).toBe("false");
    ctrl.destruir();
  });
});

describe("divulgação progressiva (municípios do estado)", () => {
  it("parte no limite e htmlComUfBlocosMais envolve o resto", () => {
    expect(LIMITE_UF_BLOCOS_VISIVEL).toBe(8);
    const itens = Array.from({ length: 10 }, (_, i) => `m${i}`);
    const { visiveis, resto } = partirUfBlocosVisivel(itens);
    expect(visiveis).toHaveLength(8);
    expect(resto).toHaveLength(2);

    expect(htmlComUfBlocosMais("<p>a</p>", null, "Ver todos")).toBe("<p>a</p>");
    const com = htmlComUfBlocosMais("", "<ul></ul>", "Ver mais 2 municípios");
    expect(com).toContain('class="uf-blocos-mais"');
    expect(com).toContain("<summary>Ver mais 2 municípios</summary>");
    expect(com).toContain('class="uf-blocos-mais-corpo"');
  });
});

describe("HTML frota parecida (renderização + a11y)", () => {
  const todos = [
    m("3550308", "São Paulo", "SP", 900),
    m("3509502", "Campinas", "SP", 800),
    m("3518800", "Guarulhos", "SP", 700),
    m("3543402", "Ribeirão Preto", "SP", 600),
    m("3549904", "São José dos Campos", "SP", 500),
    m("3513009", "Cotia", "SP", 400),
  ];

  it("cartão expõe nome, UF, frota tabular e Comparar acessível", () => {
    const html = htmlCartaoFrotaParecidaEstado(todos[1]!, {
      codigoAtual: "3549904",
      nomeAtual: "São José dos Campos",
      totalAtual: 500,
      maxFrota: 900,
    });
    expect(html).toContain('class="pp-item"');
    expect(html).toContain("Campinas");
    expect(html).toContain('class="pp-uf">SP</span>');
    expect(html).toContain("Frota total");
    expect(html).toContain("pp-comparar");
    expect(html).toContain(
      'aria-label="Comparar São José dos Campos com Campinas"',
    );
    expect(html).toContain("#/comparar?cidades=");
  });

  it("lista longa usa details após o limite visível", () => {
    expect(LIMITE_VISIVEL_PARECIDOS).toBe(3);
    const { visiveis, resto } = partirParecidosVisivel(todos, 3);
    expect(visiveis).toHaveLength(3);
    expect(resto).toHaveLength(3);

    const lista = htmlListaFrotaParecidaEstado(todos, {
      codigoAtual: "3549904",
      nomeAtual: "São José dos Campos",
      totalAtual: 500,
      maxFrota: 900,
    });
    expect(lista).toContain('class="pp-lista"');
    expect(lista).toContain('class="uf-blocos-mais"');
    expect(lista).toContain("Ver mais 3 vizinhos");
    expect(lista).toContain('class="uf-blocos-mais-corpo"');
  });

  it("seção completa marca uf-blocos-parecidos e estado ativo da lista", () => {
    const atual = todos[4]!;
    const r = municipiosParecidosNoEstado(atual, todos, 6);
    const html = htmlSecaoFrotaParecidaEstado({
      nomeEstado: "São Paulo",
      nomeAtual: atual.nome,
      codigoAtual: atual.codigo,
      totalAtual: atual.total,
      resultado: r,
    });
    expect(html).toContain("uf-blocos-parecidos");
    expect(html).toContain("Frota parecida em São Paulo");
    expect(html).toContain('aria-labelledby="fp-titulo"');
    expect(html).toContain("Comparar com semelhantes");
    expect(html).toContain("uf-blocos-mais");
  });

  it("sem vizinhos devolve string vazia", () => {
    expect(
      htmlSecaoFrotaParecidaEstado({
        nomeEstado: "DF",
        nomeAtual: "Brasília",
        codigoAtual: "5300108",
        totalAtual: 1000,
        resultado: {
          vizinhas: [],
          paraComparar: [],
          compararSemelhantes: null,
        },
      }),
    ).toBe("");
  });
});
