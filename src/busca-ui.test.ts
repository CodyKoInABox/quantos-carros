/**
 * Testes da estrela compacta nas sugestões de município da busca global,
 * do botão Limpar (confirmação inline), do Sortear duelo no painel de
 * Favoritas e das intenções de frota nacional / rankings na Home.
 */

import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  criarIndice,
  criarIndiceExclusivos,
  criarIndiceLugares,
  criarIndiceVeiculos,
} from "./busca";
import {
  HASH_BRASIL_ANO_FABRICACAO_INTENCAO,
  HASH_BRASIL_COMBUSTIVEL_INTENCAO,
  HASH_BRASIL_CORES_INTENCAO,
  HASH_BRASIL_HISTORICO_INTENCAO,
  HASH_BRASIL_TIPOS_INTENCAO,
  HASH_COMPARAR_INTENCAO,
  HASH_RANKING_ESTADOS_INTENCAO,
  HASH_RANKING_ESTADOS_MOTOS_INTENCAO,
  HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO,
  HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO,
  HASH_RANKING_MARCAS_INTENCAO,
  HASH_RANKING_MARCAS_MOTOS_INTENCAO,
  HASH_RANKING_MODELOS_INTENCAO,
  HASH_RANKING_MODELOS_MOTOS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
  HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
} from "./busca-global-intencao";
import {
  MIN_DUELO_FAVORITAS,
  MS_CONFIRMAR_LIMPAR_FAVORITAS,
  botaoFavoritoSugestaoBusca,
  botaoLimparFavoritas,
  botaoLimparFavoritasConfirmando,
  botaoSortearDueloFavoritas,
  cliqueEhFavoritoSugestao,
  codigosDistintosFavoritas,
  hashSortearDueloFavoritas,
  htmlCabecalhoFavoritas,
  htmlItemSugestaoBusca,
  mostrarBotaoLimparFavoritas,
  mostrarBotaoSortearDueloFavoritas,
  resultadosBuscaHome,
  sincronizarBotaoLimparFavoritas,
  sortearDueloFavoritas,
  sugestoesFrotaRankingHome,
} from "./busca-ui";
import { hashComparar } from "./comparar";
import {
  CHAVE_FAVORITOS,
  ehFavorito,
  ligarBotoesFavorito,
  rotuloAcessivelFavorito,
} from "./favoritos";
import {
  ARIA_LIMPAR_RECENTES,
  SUGESTOES_RAPIDAS,
  htmlCabecalhoRecentes,
  htmlCabecalhoSugestoes,
  htmlChipRecente,
  htmlFaixaRecentes,
  htmlFaixaSugestoesRapidas,
  type ItemRecente,
} from "./recentes-busca";
import { HASH_BRASIL, HASH_EXCLUSIVOS } from "./rotas";

const SP = { codigo: "3550308", nome: "São Paulo", uf: "SP" };
const RJ = { codigo: "3304557", nome: "Rio de Janeiro", uf: "RJ" };
const BH = { codigo: "3106200", nome: "Belo Horizonte", uf: "MG" };
const CWB = { codigo: "4106902", nome: "Curitiba", uf: "PR" };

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

describe("botaoFavoritoSugestaoBusca", () => {
  it("usa soIcone com tabindex=-1 e rótulos contextuais", () => {
    const store = armazem({
      [CHAVE_FAVORITOS]: JSON.stringify([SP.codigo]),
    });
    const hSp = botaoFavoritoSugestaoBusca(SP.codigo, SP.nome, SP.uf, store);
    const hRj = botaoFavoritoSugestaoBusca(RJ.codigo, RJ.nome, RJ.uf, store);

    expect(hSp).toContain('tabindex="-1"');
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

    expect(hRj).toContain('tabindex="-1"');
    expect(hRj).toContain('aria-label="Favoritar Rio de Janeiro (RJ)"');
    expect(hRj).toMatch(
      /data-favorito="3304557"[^>]*aria-pressed="false"|aria-pressed="false"[^>]*data-favorito="3304557"/,
    );
    expect(hRj).toContain("favorito-icone");
    expect(hRj).not.toContain("favorito-icone-cheia");
  });
});

describe("htmlItemSugestaoBusca", () => {
  it("renderiza estrela só em sugestões de município (não estado/marca/modelo)", () => {
    const store = armazem();
    const cidade = htmlItemSugestaoBusca(
      {
        tipo: "cidade",
        nome: SP.nome,
        detalhe: SP.uf,
        href: `#/municipio/${SP.codigo}-sao-paulo`,
        codigo: SP.codigo,
        uf: SP.uf,
      },
      0,
      "busca-cidades",
      store,
    );
    const estado = htmlItemSugestaoBusca(
      {
        tipo: "estado",
        nome: "São Paulo",
        detalhe: "SP",
        href: "#/estado/SP",
      },
      1,
    );
    const marca = htmlItemSugestaoBusca(
      {
        tipo: "marca",
        nome: "Chevrolet",
        detalhe: "marca",
        href: "#/marca/chevrolet",
      },
      2,
    );
    const modelo = htmlItemSugestaoBusca(
      {
        tipo: "modelo",
        nome: "Onix",
        detalhe: "modelo · Chevrolet",
        href: "#/modelo/chevrolet/onix",
      },
      3,
    );
    const regiao = htmlItemSugestaoBusca(
      {
        tipo: "regiao",
        nome: "Sudeste",
        detalhe: "região",
        href: "#/regiao/sudeste",
      },
      4,
    );

    expect(cidade).toContain('data-tipo="cidade"');
    expect(cidade).toContain('data-favorito="3550308"');
    expect(cidade).toContain("btn-favorito");
    expect(cidade).toContain('class="busca-direita"');
    expect(cidade).toContain('aria-pressed="false"');
    expect(cidade).toContain('aria-label="Favoritar São Paulo (SP)"');

    for (const h of [estado, marca, modelo, regiao]) {
      expect(h).not.toContain("data-favorito");
      expect(h).not.toContain("btn-favorito");
    }
  });

  it("mostra estado favorita vs. não favorita (aria-pressed e ícone)", () => {
    const store = armazem({
      [CHAVE_FAVORITOS]: JSON.stringify([SP.codigo]),
    });
    const hSp = htmlItemSugestaoBusca(
      {
        tipo: "cidade",
        nome: SP.nome,
        detalhe: SP.uf,
        href: `#/municipio/${SP.codigo}-sao-paulo`,
        codigo: SP.codigo,
        uf: SP.uf,
      },
      0,
      "busca-cidades",
      store,
    );
    const hRj = htmlItemSugestaoBusca(
      {
        tipo: "cidade",
        nome: RJ.nome,
        detalhe: RJ.uf,
        href: `#/municipio/${RJ.codigo}-rio-de-janeiro`,
        codigo: RJ.codigo,
        uf: RJ.uf,
      },
      1,
      "busca-cidades",
      store,
    );

    expect(hSp).toContain('aria-pressed="true"');
    expect(hSp).toContain("favorito-icone-cheia");
    expect(hSp).toContain('aria-label="Remover São Paulo (SP) das favoritas"');
    expect(hRj).toContain('aria-pressed="false"');
    expect(hRj).not.toContain("favorito-icone-cheia");
    expect(hRj).toContain('aria-label="Favoritar Rio de Janeiro (RJ)"');
  });

  it("módulo e CSS integram a estrela na busca (soIcone, print)", () => {
    const modulo = readFileSync(
      new URL("./busca-ui.ts", import.meta.url),
      "utf8",
    );
    expect(modulo).toContain("botaoFavorito");
    expect(modulo).toContain("soIcone: true");
    expect(modulo).toContain("tabindex");
    expect(modulo).toContain("cliqueEhFavoritoSugestao");
    expect(modulo).toContain("stopPropagation");
    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain(".busca-lista .btn-favorito");
    expect(css).toContain(".busca-direita");
    // Já oculto em @media print via .btn-favorito / [data-favorito].
    expect(css).toMatch(/@media print[\s\S]*\.btn-favorito/);
  });
});

describe("cliqueEhFavoritoSugestao", () => {
  it("identifica clique na estrela sem confundir com o item", () => {
    const botao = {
      closest(sel: string) {
        return sel === "[data-favorito]" ? botao : null;
      },
    };
    const li = {
      closest(sel: string) {
        return sel === "li[data-i]" ? li : null;
      },
    };
    expect(cliqueEhFavoritoSugestao(botao as unknown as EventTarget)).toBe(
      true,
    );
    expect(cliqueEhFavoritoSugestao(li as unknown as EventTarget)).toBe(false);
    expect(cliqueEhFavoritoSugestao(null)).toBe(false);
  });

  it("alterna favorito no clique sem acionar seleção do item", () => {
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

    let selecionou = false;
    const aoClicarLista = (ev: { target: unknown }) => {
      // Espelha o early-return de `criarBusca` antes de `escolher`.
      if (cliqueEhFavoritoSugestao(ev.target as EventTarget)) return;
      selecionou = true;
    };

    const aoMudar = vi.fn();
    const limpar = ligarBotoesFavorito(raiz, aoMudar, store);

    aoClicarLista({ target: botao });
    for (const fn of ouvintes) fn({ target: botao } as unknown as Event);

    expect(selecionou).toBe(false);
    expect(ehFavorito(SP.codigo, store)).toBe(true);
    expect(botao.getAttribute("aria-pressed")).toBe("true");
    expect(botao.getAttribute("aria-label")).toBe(
      "Remover São Paulo (SP) das favoritas",
    );
    expect(span.textContent).toBe("Favorita");
    expect(iconeHtml).toBe("cheia");
    expect(aoMudar).toHaveBeenCalledTimes(1);

    limpar();
  });
});

function botaoLimparFake(confirmando = false) {
  const attrs = new Map<string, string>();
  if (confirmando) attrs.set("data-confirmando", "true");
  attrs.set(
    "aria-label",
    confirmando
      ? "Confirmar limpeza das cidades favoritas"
      : "Limpar cidades favoritas",
  );
  let texto = confirmando ? "Confirmar?" : "Limpar";
  return {
    get textContent() {
      return texto;
    },
    set textContent(v: string | null) {
      texto = v ?? "";
    },
    getAttribute(n: string) {
      return attrs.get(n) ?? null;
    },
    setAttribute(n: string, v: string) {
      attrs.set(n, v);
    },
    removeAttribute(n: string) {
      attrs.delete(n);
    },
  };
}

describe("botão Limpar favoritas (confirmação inline)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("só aparece com 2 ou mais favoritas", () => {
    expect(mostrarBotaoLimparFavoritas(0)).toBe(false);
    expect(mostrarBotaoLimparFavoritas(1)).toBe(false);
    expect(mostrarBotaoLimparFavoritas(2)).toBe(true);
    expect(mostrarBotaoLimparFavoritas(5)).toBe(true);
  });

  it("monta markup normal e de confirmação", () => {
    const normal = botaoLimparFavoritas();
    expect(normal).toContain('type="button"');
    expect(normal).toContain("busca-limpar");
    expect(normal).toContain("data-busca-limpar-fav");
    expect(normal).toContain('aria-label="Limpar cidades favoritas"');
    expect(normal).toContain(">Limpar</button>");
    expect(normal).not.toContain("data-confirmando");
    expect(normal).not.toContain("Confirmar?");

    const conf = botaoLimparFavoritas(true);
    expect(conf).toContain('data-confirmando="true"');
    expect(conf).toContain(
      'aria-label="Confirmar limpeza das cidades favoritas"',
    );
    expect(conf).toContain(">Confirmar?</button>");
  });

  it("1º clique entra em confirmação; 2º confirma (helpers)", () => {
    const botao = botaoLimparFake();
    expect(botaoLimparFavoritasConfirmando(botao)).toBe(false);

    sincronizarBotaoLimparFavoritas(botao, true);
    expect(botaoLimparFavoritasConfirmando(botao)).toBe(true);
    expect(botao.textContent).toBe("Confirmar?");
    expect(botao.getAttribute("aria-label")).toBe(
      "Confirmar limpeza das cidades favoritas",
    );
    expect(botao.getAttribute("data-confirmando")).toBe("true");

    // 2º passo: limparFavoritos() + re-render do painel (testado em favoritos);
    // aqui só garantimos o reset do estado do botão após confirmar.
    sincronizarBotaoLimparFavoritas(botao, false);
    expect(botaoLimparFavoritasConfirmando(botao)).toBe(false);
    expect(botao.textContent).toBe("Limpar");
    expect(botao.getAttribute("data-confirmando")).toBeNull();
    expect(botao.getAttribute("aria-label")).toBe("Limpar cidades favoritas");
  });

  it("cancela confirmação após o timeout (~4s)", () => {
    vi.useFakeTimers();
    const botao = botaoLimparFake();
    sincronizarBotaoLimparFavoritas(botao, true);
    expect(botaoLimparFavoritasConfirmando(botao)).toBe(true);

    const timer = setTimeout(() => {
      if (botaoLimparFavoritasConfirmando(botao)) {
        sincronizarBotaoLimparFavoritas(botao, false);
      }
    }, MS_CONFIRMAR_LIMPAR_FAVORITAS);

    vi.advanceTimersByTime(MS_CONFIRMAR_LIMPAR_FAVORITAS - 1);
    expect(botaoLimparFavoritasConfirmando(botao)).toBe(true);
    vi.advanceTimersByTime(1);
    expect(botaoLimparFavoritasConfirmando(botao)).toBe(false);
    expect(botao.textContent).toBe("Limpar");
    clearTimeout(timer);
  });

  it("Escape / fechar painel voltam ao estado Limpar", () => {
    const botao = botaoLimparFake(true);
    expect(botaoLimparFavoritasConfirmando(botao)).toBe(true);
    // Espelha cancelarConfirmacaoLimparFav / Escape no criarBusca.
    sincronizarBotaoLimparFavoritas(botao, false);
    expect(botaoLimparFavoritasConfirmando(botao)).toBe(false);
    expect(botao.textContent).toBe("Limpar");
  });

  it("painel de Favoritas e CSS cobrem Limpar (≥2) e confirmação", () => {
    const modulo = readFileSync(
      new URL("./busca-ui.ts", import.meta.url),
      "utf8",
    );
    expect(modulo).toContain("mostrarBotaoLimparFavoritas");
    expect(modulo).toContain("botaoLimparFavoritas()");
    expect(modulo).toContain("MS_CONFIRMAR_LIMPAR_FAVORITAS");
    expect(modulo).toContain("data-confirmando");
    expect(modulo).toContain("Confirmar limpeza das cidades favoritas");
    expect(modulo).toContain("limparFavoritos()");
    // Só entra na barra de ações com ≥ 2.
    expect(modulo).toMatch(
      /mostrarBotaoLimparFavoritas\(codigos\.length\)[\s\S]*botaoLimparFavoritas\(\)/,
    );

    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain('.busca-limpar[data-confirmando="true"]');
    expect(css).toContain("var(--cor-negativo)");
    expect(css).toMatch(/@media print[\s\S]*\[data-busca-limpar-fav\]/);
    expect(css).toMatch(/@media print[\s\S]*\.busca-limpar/);
  });
});

describe("sortearDueloFavoritas", () => {
  const tres = [SP.codigo, RJ.codigo, BH.codigo];
  const quatro = [...tres, CWB.codigo];

  it(`contrato: null com 0, 1 ou 2 códigos (< ${MIN_DUELO_FAVORITAS} e < 2)`, () => {
    expect(MIN_DUELO_FAVORITAS).toBe(3);
    expect(sortearDueloFavoritas([])).toBeNull();
    expect(sortearDueloFavoritas([SP.codigo])).toBeNull();
    expect(sortearDueloFavoritas([SP.codigo, RJ.codigo])).toBeNull();
    // Duplicatas não contam: 2 distintos com ruído → ainda < 3.
    expect(
      sortearDueloFavoritas([SP.codigo, SP.codigo, RJ.codigo, "  "]),
    ).toBeNull();
  });

  it("com ≥ 3 devolve exatamente 2 códigos distintos presentes na lista", () => {
    const par = sortearDueloFavoritas(tres, () => 0);
    expect(par).not.toBeNull();
    expect(par!).toHaveLength(2);
    expect(par![0]).not.toBe(par![1]);
    expect(tres).toContain(par![0]);
    expect(tres).toContain(par![1]);

    for (let k = 0; k < 40; k++) {
      const p = sortearDueloFavoritas(quatro)!;
      expect(p[0]).not.toBe(p[1]);
      expect(quatro).toContain(p[0]);
      expect(quatro).toContain(p[1]);
    }
  });

  it("respeita rng determinístico e ignora duplicatas/vazios", () => {
    // rng=0 → índices 0 e 0 do resto → [SP, RJ]
    expect(sortearDueloFavoritas(tres, () => 0)).toEqual([
      SP.codigo,
      RJ.codigo,
    ]);
    expect(
      sortearDueloFavoritas(
        ["", SP.codigo, SP.codigo, RJ.codigo, "  ", BH.codigo],
        () => 0,
      ),
    ).toEqual([SP.codigo, RJ.codigo]);

    expect(sortearDueloFavoritas(quatro, () => 0.9999)).toEqual([
      CWB.codigo,
      BH.codigo,
    ]);
  });

  it("codigosDistintosFavoritas preserva ordem e remove repetidos", () => {
    expect(
      codigosDistintosFavoritas([
        "  ",
        SP.codigo,
        RJ.codigo,
        SP.codigo,
        BH.codigo,
      ]),
    ).toEqual([SP.codigo, RJ.codigo, BH.codigo]);
  });
});

describe("painel Recentes / Sugestões rápidas (chips modernos)", () => {
  const sp: ItemRecente = {
    tipo: "cidade",
    nome: "São Paulo",
    detalhe: "SP",
    href: "#/municipio/3550308-sao-paulo",
  };

  it("integra helpers de recentes-busca com ARIA pt-BR e Limpar só com histórico", () => {
    const recentes = htmlFaixaRecentes([sp]);
    expect(recentes).toContain("rb-chip");
    expect(recentes).toContain(`aria-label="${ARIA_LIMPAR_RECENTES}"`);
    expect(recentes).toContain("data-busca-limpar");
    expect(htmlCabecalhoRecentes(true)).toContain(ARIA_LIMPAR_RECENTES);
    expect(htmlCabecalhoSugestoes()).not.toContain("data-busca-limpar");

    const sugestoes = htmlFaixaSugestoesRapidas();
    expect(sugestoes).toContain("Sugestões rápidas");
    expect(sugestoes).not.toContain("data-busca-limpar");
    expect(sugestoes.match(/data-rb-chip/g)).toHaveLength(
      SUGESTOES_RAPIDAS.length,
    );

    const chip = htmlChipRecente(sp, 0);
    expect(chip).toContain('role="option"');
    expect(chip).toContain('aria-label="São Paulo — SP"');
    expect(chip).toContain("rb-chip-nome");
  });

  it("busca-ui importa CSS isolado e usa chips no painel vazio (não style.css)", () => {
    const modulo = readFileSync(
      new URL("./busca-ui.ts", import.meta.url),
      "utf8",
    );
    expect(modulo).toContain('import "./busca-global-moderno.css"');
    expect(modulo).toContain('import "./recentes-busca-moderno.css"');
    expect(modulo).toContain('import("./autocomplete-busca-moderno.css")');
    expect(modulo).toContain(
      'classList.add("busca", "busca-moderna", "ac-busca")',
    );
    expect(modulo).toContain("htmlCabecalhoRecentes");
    expect(modulo).toContain("htmlCabecalhoSugestoes");
    expect(modulo).toContain("htmlChipRecente");
    expect(modulo).toContain('classList.toggle("rb-lista"');
    expect(modulo).toContain('classList.remove("rb-lista")');
    expect(modulo).toMatch(
      /recentes\.length[\s\S]*htmlCabecalhoRecentes\(true\)[\s\S]*htmlChipRecente/,
    );
    expect(modulo).toMatch(
      /htmlCabecalhoSugestoes\(\)[\s\S]*SUGESTOES_RAPIDAS[\s\S]*htmlChipRecente/,
    );

    const css = readFileSync(
      new URL("./recentes-busca-moderno.css", import.meta.url),
      "utf8",
    );
    expect(css).toContain(".rb-chip");
    expect(css).toMatch(/@media \(max-width: 360px\)/);
    expect(css).toMatch(/:focus-visible/);
    expect(css).toMatch(/prefers-reduced-motion: reduce/);
    expect(css).toMatch(/@media print[\s\S]*\.rb-chip/);
    expect(css).toContain('data-tema="escuro"');

    const moderno = readFileSync(
      new URL("./busca-global-moderno.css", import.meta.url),
      "utf8",
    );
    expect(moderno).toContain(".busca.busca-moderna");
    expect(moderno).toContain('aria-selected="true"');
    expect(moderno).toContain("font-variant-numeric: tabular-nums");

    const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(style).not.toContain("recentes-busca-moderno");
    expect(style).not.toContain("busca-global-moderno");
    expect(style).not.toContain(".rb-chip-nome");
  });
});

describe("botão Sortear duelo no painel de Favoritas", () => {
  it("só aparece com ≥ 3 favoritas (mostrar + markup)", () => {
    expect(mostrarBotaoSortearDueloFavoritas(0)).toBe(false);
    expect(mostrarBotaoSortearDueloFavoritas(1)).toBe(false);
    expect(mostrarBotaoSortearDueloFavoritas(2)).toBe(false);
    expect(mostrarBotaoSortearDueloFavoritas(3)).toBe(true);
    expect(mostrarBotaoSortearDueloFavoritas(5)).toBe(true);
    expect(mostrarBotaoSortearDueloFavoritas(Number.NaN)).toBe(false);

    const btn = botaoSortearDueloFavoritas();
    expect(btn).toContain('type="button"');
    expect(btn).toContain("busca-comparar-fav");
    expect(btn).toContain("busca-sortear-duelo-fav");
    expect(btn).toContain("data-busca-sortear-duelo-fav");
    expect(btn).toContain(
      'title="Sortear duas cidades favoritas para comparar"',
    );
    expect(btn).toContain(
      'aria-label="Sortear duas cidades favoritas para comparar"',
    );
    expect(btn).toContain(">Sortear duelo</button>");
  });

  it("DOM do cabeçalho: ausente com 1–2 favoritas, presente ao lado de Comparar com ≥ 3", () => {
    const uma = htmlCabecalhoFavoritas([SP.codigo]);
    expect(uma).toContain("Favoritas");
    expect(uma).not.toContain("data-busca-comparar-fav");
    expect(uma).not.toContain("data-busca-sortear-duelo-fav");
    expect(uma).not.toContain("Sortear duelo");

    const duas = htmlCabecalhoFavoritas([SP.codigo, RJ.codigo]);
    expect(duas).toContain("data-busca-comparar-fav");
    expect(duas).toContain(">Comparar</button>");
    expect(duas).not.toContain("data-busca-sortear-duelo-fav");
    expect(duas).not.toContain("Sortear duelo");

    const tres = htmlCabecalhoFavoritas([SP.codigo, RJ.codigo, BH.codigo]);
    expect(tres).toContain("data-busca-comparar-fav");
    expect(tres).toContain("data-busca-sortear-duelo-fav");
    expect(tres).toContain(">Sortear duelo</button>");
    // Ao lado de Comparar: Comparar vem antes do duelo na barra de ações.
    const iCmp = tres.indexOf("data-busca-comparar-fav");
    const iDuelo = tres.indexOf("data-busca-sortear-duelo-fav");
    expect(iCmp).toBeGreaterThanOrEqual(0);
    expect(iDuelo).toBeGreaterThan(iCmp);
  });

  it("clique resolve #/comparar?cidades=<c1>,<c2> com 2 favoritas distintas e fecha o painel", () => {
    const codigos = [SP.codigo, RJ.codigo, BH.codigo, CWB.codigo];
    const href = hashSortearDueloFavoritas(codigos, () => 0);
    expect(href).toBe(hashComparar([SP.codigo, RJ.codigo]));
    expect(href).toMatch(/^#\/comparar\?cidades=\d{7},\d{7}$/);

    const m = href!.match(/^#\/comparar\?cidades=(\d{7}),(\d{7})$/);
    expect(m).not.toBeNull();
    expect(m![1]).not.toBe(m![2]);
    expect(codigos).toContain(m![1]!);
    expect(codigos).toContain(m![2]!);

    // Com < 3 não navega (null → handler não chama limpar/hash).
    expect(hashSortearDueloFavoritas([SP.codigo, RJ.codigo])).toBeNull();

    const modulo = readFileSync(
      new URL("./busca-ui.ts", import.meta.url),
      "utf8",
    );
    // Handler: sorteia, fecha o painel (limpar) e navega — igual ao Comparar.
    expect(modulo).toMatch(
      /data-busca-sortear-duelo-fav[\s\S]*hashSortearDueloFavoritas\(favoritasValidas\(\)\)[\s\S]*limpar\(\)[\s\S]*window\.location\.hash = href/,
    );
    expect(modulo).toContain("htmlCabecalhoFavoritas(codigos");
    expect(modulo).toMatch(
      /mostrarBotaoSortearDueloFavoritas\(codigos\.length\)[\s\S]*botaoSortearDueloFavoritas\(\)/,
    );

    const css = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    expect(css).toContain(".busca-sortear-duelo-fav");
    expect(css).toMatch(/@media print[\s\S]*\[data-busca-sortear-duelo-fav\]/);
    expect(css).toMatch(/@media print[\s\S]*\.busca-sortear-duelo-fav/);
    expect(css).toMatch(/@media print[\s\S]*\.busca-cabecalho-acoes/);
  });
});

describe("intenções frota nacional / rankings na busca da Home", () => {
  const municipiosHome = {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 12_000_000 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 6_000_000 },
    "4106902": { nome: "Curitiba", uf: "PR", populacao: 1_800_000 },
    "3509502": { nome: "Campinas", uf: "SP", populacao: 1_200_000 },
    "3106200": { nome: "Belo Horizonte", uf: "MG", populacao: 2_500_000 },
    "4314902": { nome: "Porto Alegre", uf: "RS", populacao: 1_400_000 },
    "2611606": { nome: "Recife", uf: "PE", populacao: 1_500_000 },
    "2304400": { nome: "Fortaleza", uf: "CE", populacao: 2_400_000 },
    "4205407": { nome: "Florianópolis", uf: "SC", populacao: 500_000 },
    "5208707": { nome: "Goiânia", uf: "GO", populacao: 1_400_000 },
    "2927408": { nome: "Salvador", uf: "BA", populacao: 2_400_000 },
    "3548500": { nome: "Santos", uf: "SP", populacao: 430_000 },
    "3543402": { nome: "Ribeirão Preto", uf: "SP", populacao: 700_000 },
    "4209102": { nome: "Joinville", uf: "SC", populacao: 590_000 },
  };
  const ufsHome = {
    SP: "São Paulo",
    PR: "Paraná",
    MG: "Minas Gerais",
    RS: "Rio Grande do Sul",
    PE: "Pernambuco",
    CE: "Ceará",
    SC: "Santa Catarina",
    GO: "Goiás",
    RJ: "Rio de Janeiro",
    BA: "Bahia",
  };
  const indiceMun = criarIndice(municipiosHome);
  const lugares = criarIndiceLugares(ufsHome);
  const exclusivos = criarIndiceExclusivos();
  const veiculos = criarIndiceVeiculos({
    marcas: [
      {
        id: 0,
        nome: "Ferrari",
        slug: "ferrari",
        grupo: "veiculo",
        total: 200,
        arquivo: -1,
      },
      {
        id: 1,
        nome: "Porsche",
        slug: "porsche",
        grupo: "veiculo",
        total: 180,
        arquivo: -1,
      },
      {
        id: 2,
        nome: "Toyota",
        slug: "toyota",
        grupo: "veiculo",
        total: 800,
        arquivo: -1,
      },
      {
        id: 3,
        nome: "Honda",
        slug: "honda",
        grupo: "veiculo",
        total: 700,
        arquivo: -1,
      },
      {
        id: 4,
        nome: "BMW",
        slug: "bmw",
        grupo: "veiculo",
        total: 300,
        arquivo: -1,
      },
      {
        id: 5,
        nome: "Mercedes-Benz",
        slug: "mercedes-benz",
        grupo: "veiculo",
        total: 280,
        arquivo: -1,
      },
      {
        id: 6,
        nome: "Volkswagen",
        slug: "volkswagen",
        grupo: "veiculo",
        total: 1000,
        arquivo: -1,
      },
      {
        id: 7,
        nome: "Fiat",
        slug: "fiat",
        grupo: "veiculo",
        total: 900,
        arquivo: -1,
      },
      {
        id: 8,
        nome: "Chevrolet",
        slug: "chevrolet",
        grupo: "veiculo",
        total: 850,
        arquivo: -1,
      },
      {
        id: 9,
        nome: "Hyundai",
        slug: "hyundai",
        grupo: "veiculo",
        total: 600,
        arquivo: -1,
      },
      {
        id: 10,
        nome: "Sem modelo informado",
        slug: "sem-modelo-informado",
        grupo: "veiculo",
        total: 9999,
        arquivo: -1,
      },
    ],
    modelos: [
      {
        id: 0,
        nome: "488",
        slug: "488",
        marca: 0,
        grupo: "veiculo",
        total: 50,
      },
      {
        id: 1,
        nome: "Onix",
        slug: "onix",
        marca: 8,
        grupo: "veiculo",
        total: 400,
      },
      {
        id: 2,
        nome: "HB20",
        slug: "hb20",
        marca: 9,
        grupo: "veiculo",
        total: 350,
      },
      {
        id: 3,
        nome: "Gol",
        slug: "gol",
        marca: 6,
        grupo: "veiculo",
        total: 500,
      },
      {
        id: 4,
        nome: "Palio",
        slug: "palio",
        marca: 7,
        grupo: "veiculo",
        total: 300,
      },
      {
        id: 5,
        nome: "Sem modelo informado",
        slug: "sem-modelo-informado",
        marca: 0,
        grupo: "veiculo",
        total: 1,
      },
    ],
  });
  const indice = [...indiceMun, ...lugares, ...exclusivos, ...veiculos];
  const ctxHome = {
    municipios: municipiosHome,
    ufs: ufsHome,
    marcas: veiculos,
  };

  it.each([
    ["quantos carros no brasil", HASH_BRASIL],
    ["quantas motos no brasil", HASH_BRASIL],
    ["frota do brasil", HASH_BRASIL],
    ["cidades com mais carros", HASH_RANKING_MUNICIPIOS_INTENCAO],
    ["carros por habitante", HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO],
    [
      "cidades com mais carros por habitante",
      HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
    ],
    ["cidades com mais motos", HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO],
    [
      "motos por habitante",
      HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "cidades com mais motos por habitante",
      HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "motocicletas por 1000 habitantes",
      HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    ["motos por mil hab", HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO],
    [
      "ranking motos per capita",
      HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    ["estados com mais carros", HASH_RANKING_ESTADOS_INTENCAO],
    ["estados com mais veiculos", HASH_RANKING_ESTADOS_INTENCAO],
    ["estados com mais motos", HASH_RANKING_ESTADOS_MOTOS_INTENCAO],
    ["ranking de estados", HASH_RANKING_ESTADOS_INTENCAO],
    [
      "ranking de estados por habitante",
      HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "estados com mais motos por habitante",
      HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "ufs com mais motos por mil habitantes",
      HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    [
      "estados motos per capita",
      HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO,
    ],
    ["ranking de cidades", HASH_RANKING_MUNICIPIOS_INTENCAO],
    ["ranking de municipios", HASH_RANKING_MUNICIPIOS_INTENCAO],
    ["ranking de marcas", HASH_RANKING_MARCAS_INTENCAO],
    ["marcas mais populares", HASH_RANKING_MARCAS_INTENCAO],
    ["marcas com mais carros no brasil", HASH_RANKING_MARCAS_INTENCAO],
    ["modelos mais populares no brasil", HASH_RANKING_MODELOS_INTENCAO],
    ["carros mais comuns no brasil", HASH_RANKING_MODELOS_INTENCAO],
    ["motos mais comuns no brasil", HASH_RANKING_MODELOS_MOTOS_INTENCAO],
    ["marcas com mais motos", HASH_RANKING_MARCAS_MOTOS_INTENCAO],
    ["comparar sp e rj", "#/comparar/estados?itens=SP,RJ"],
    ["sp x mg", "#/comparar/estados?itens=SP,MG"],
    ["sao paulo vs parana", "#/comparar/estados?itens=SP,PR"],
    ["comparar bahia e ceara", "#/comparar/estados?itens=BA,CE"],
    ["comparar sudeste e sul", "#/comparar/regioes?itens=sudeste,sul"],
    ["norte vs nordeste", "#/comparar/regioes?itens=norte,nordeste"],
    ["sudeste x centro-oeste", "#/comparar/regioes?itens=sudeste,centro-oeste"],
    ["comparar ferrari e porsche", "#/comparar/marcas?itens=ferrari,porsche"],
    ["toyota x honda", "#/comparar/marcas?itens=toyota,honda"],
    ["bmw vs mercedes", "#/comparar/marcas?itens=bmw,mercedes-benz"],
    ["volkswagen contra fiat", "#/comparar/marcas?itens=volkswagen,fiat"],
    ["onix vs hb20", "#/comparar/modelos?itens=chevrolet/onix,hyundai/hb20"],
    ["gol x palio", "#/comparar/modelos?itens=volkswagen/gol,fiat/palio"],
    ["comparar campinas e curitiba", "#/comparar?cidades=3509502,4106902"],
    ["curitiba vs porto alegre", "#/comparar?cidades=4106902,4314902"],
    ["santos x ribeirao preto", "#/comparar?cidades=3548500,3543402"],
    ["belo horizonte contra salvador", "#/comparar?cidades=3106200,2927408"],
    [
      "comparar florianopolis e joinville",
      "#/comparar?cidades=4205407,4209102",
    ],
    ["sao paulo x curitiba", "#/comparar?cidades=3550308,4106902"],
    ["sao paulo x rio de janeiro", "#/comparar/estados?itens=SP,RJ"],
    ["campinas sp x curitiba pr", "#/comparar?cidades=3509502,4106902"],
    ["comparar cidades", HASH_COMPARAR_INTENCAO],
    ["carros eletricos no brasil", HASH_BRASIL_COMBUSTIVEL_INTENCAO],
    ["quantos carros eletricos no brasil", HASH_BRASIL_COMBUSTIVEL_INTENCAO],
    ["Carros Híbridos no Brasil", HASH_BRASIL_COMBUSTIVEL_INTENCAO],
    ["frota por combustivel", HASH_BRASIL_COMBUSTIVEL_INTENCAO],
    ["cores de carros no brasil", HASH_BRASIL_CORES_INTENCAO],
    ["cor mais comum de carro", HASH_BRASIL_CORES_INTENCAO],
    ["carros brancos no brasil", HASH_BRASIL_CORES_INTENCAO],
    ["idade da frota", HASH_BRASIL_ANO_FABRICACAO_INTENCAO],
    ["ano de fabricacao no brasil", HASH_BRASIL_ANO_FABRICACAO_INTENCAO],
    ["tipos de veiculos no brasil", HASH_BRASIL_TIPOS_INTENCAO],
    ["quantos caminhoes no brasil", HASH_BRASIL_TIPOS_INTENCAO],
    ["frota por tipo", HASH_BRASIL_TIPOS_INTENCAO],
    ["evolucao da frota no brasil", HASH_BRASIL_HISTORICO_INTENCAO],
    ["historico de carros no brasil", HASH_BRASIL_HISTORICO_INTENCAO],
    ["crescimento da frota brasileira", HASH_BRASIL_HISTORICO_INTENCAO],
    ["evolucao de veiculos no brasil", HASH_BRASIL_HISTORICO_INTENCAO],
    ["historico da frota brasil", HASH_BRASIL_HISTORICO_INTENCAO],
    ["combustivel em sp", "#/estado/SP/combustivel"],
    ["carros eletricos em sao paulo", "#/estado/SP/combustivel"],
    ["cores de carros em minas gerais", "#/estado/MG/cores"],
    ["cores no nordeste", "#/regiao/nordeste/cores"],
    ["ano de fabricacao em sc", "#/estado/SC/ano-fabricacao"],
    ["idade da frota no sul", "#/regiao/sul/ano-fabricacao"],
    ["tipos de veiculos no rio de janeiro", "#/estado/RJ/tipos-de-veiculos"],
    [
      "tipos de veiculos no centro-oeste",
      "#/regiao/centro-oeste/tipos-de-veiculos",
    ],
    ["marcas mais comuns em sp", "#/ranking/sp?tipo=marcas"],
    ["marcas no nordeste", "#/regiao/nordeste/marcas"],
    ["modelos mais comuns em sp", "#/ranking/sp?tipo=modelos&com_modelo=1"],
    ["modelos no sudeste", "#/regiao/sudeste/modelos"],
    ["marcas de motos em SP", "#/ranking/sp?tipo=marcas&exclusivas=motos"],
    [
      "motos mais comuns em MG",
      "#/ranking/mg?tipo=modelos&exclusivas=motos&com_modelo=1",
    ],
    ["evolucao da frota em sp", "#/estado/SP/historico"],
    ["historico de carros em minas gerais", "#/estado/MG/historico"],
    ["evolucao da frota no sudeste", "#/regiao/sudeste/historico"],
    ["historico de veiculos no sul", "#/regiao/sul/historico"],
    ["crescimento da frota no nordeste", "#/regiao/nordeste/historico"],
    ["exclusivos em sp", "#/estado/SP/exclusivos"],
    ["carros exclusivos em santa catarina", "#/estado/SC/exclusivos"],
    ["exclusivos no sul", "#/regiao/sul/exclusivos"],
    ["marcas mais vendidas em curitiba", "#/municipio/4106902/marcas"],
    ["marcas em campinas", "#/municipio/3509502/marcas"],
    ["modelos mais comuns em belo horizonte", "#/municipio/3106200/modelos"],
    ["combustivel em porto alegre", "#/municipio/4314902/combustivel"],
    ["carros eletricos em curitiba", "#/municipio/4106902/combustivel"],
    ["cores de carros em recife", "#/municipio/2611606/cores"],
    ["ano de fabricacao em fortaleza", "#/municipio/2304400/ano-fabricacao"],
    ["idade da frota em florianopolis", "#/municipio/4205407/ano-fabricacao"],
    ["tipos de veiculos em goiania", "#/municipio/5208707/tipos-de-veiculos"],
    ["historico da frota em campinas", "#/municipio/3509502/historico"],
    ["evolucao da frota em curitiba", "#/municipio/4106902/historico"],
  ])("sugestões: “%s” → %s", (q, href) => {
    const sugs = sugestoesFrotaRankingHome(q, ctxHome);
    expect(sugs.length).toBeGreaterThanOrEqual(1);
    expect(sugs[0]?.href).toBe(href);
    expect(sugs[0]?.nome.length).toBeGreaterThan(0);
    const { sugestoes } = resultadosBuscaHome(q, indice, {
      comFrotaRanking: true,
      municipios: municipiosHome,
      ufs: ufsHome,
    });
    expect(sugestoes[0]?.href).toBe(href);
  });

  it("sem comFrotaRanking não injeta rankings (filtro de veículo / pickers)", () => {
    expect(
      resultadosBuscaHome("cidades com mais carros", indice, {
        comFrotaRanking: false,
        municipios: municipiosHome,
      }).sugestoes,
    ).toEqual([]);
    expect(sugestoesFrotaRankingHome("cidades com mais carros")[0]?.href).toBe(
      HASH_RANKING_MUNICIPIOS_INTENCAO,
    );
  });

  it("não confunde ranking de frota com exclusivos; carros ≠ motos", () => {
    const ranking = resultadosBuscaHome("cidades com mais carros", indice, {
      comFrotaRanking: true,
      municipios: municipiosHome,
    }).sugestoes;
    expect(ranking[0]?.href).toBe(HASH_RANKING_MUNICIPIOS_INTENCAO);
    expect(ranking.some((s) => s.href.startsWith(HASH_EXCLUSIVOS))).toBe(false);

    const carrosExc = resultadosBuscaHome(
      "carros exclusivos em curitiba",
      indice,
      { comFrotaRanking: true, municipios: municipiosHome },
    ).sugestoes;
    expect(carrosExc[0]?.href).toBe("#/exclusivos?cidade=4106902");
    expect(carrosExc[0]?.href).not.toContain("motos-exclusivas");
    expect(carrosExc[0]?.href).not.toBe("#/municipio/4106902/exclusivos");

    const motosExc = resultadosBuscaHome(
      "motos exclusivas em curitiba",
      indice,
      { comFrotaRanking: true, municipios: municipiosHome },
    ).sugestoes;
    expect(motosExc[0]?.href).toBe(
      "#/exclusivos?cat=motos-exclusivas&cidade=4106902",
    );
    expect(motosExc[0]?.href).not.toBe("#/exclusivos?cidade=4106902");

    const carrosUf = resultadosBuscaHome("exclusivos em sp", indice, {
      comFrotaRanking: true,
      municipios: municipiosHome,
      ufs: ufsHome,
    }).sugestoes;
    expect(carrosUf[0]?.href).toBe("#/estado/SP/exclusivos");
    expect(carrosUf[0]?.href).not.toContain("motos-exclusivas");

    const motosReg = resultadosBuscaHome("motos raras no sudeste", indice, {
      comFrotaRanking: true,
      municipios: municipiosHome,
      ufs: ufsHome,
    }).sugestoes;
    expect(motosReg[0]?.href).toBe(
      "#/exclusivos?cat=motos-exclusivas&regiao=sudeste",
    );
    expect(motosReg[0]?.href).not.toBe("#/regiao/sudeste/exclusivos");
  });

  it("mantém cidade/UF/marca e exclui Sem modelo informado", () => {
    expect(
      resultadosBuscaHome("curitiba", indice, {
        comFrotaRanking: true,
        municipios: municipiosHome,
      }).sugestoes[0]?.href,
    ).toContain("curitiba");
    expect(
      resultadosBuscaHome("parana", indice, {
        comFrotaRanking: true,
        municipios: municipiosHome,
      }).sugestoes[0]?.tipo,
    ).toBe("estado");
    expect(
      resultadosBuscaHome("ferrari", indice, {
        comFrotaRanking: true,
        municipios: municipiosHome,
      }).sugestoes[0]?.href,
    ).toBe("#/marca/ferrari");

    const todas = resultadosBuscaHome("sem modelo", indice, {
      comFrotaRanking: true,
      municipios: municipiosHome,
    }).sugestoes;
    for (const s of todas) {
      expect(s.nome.toLowerCase()).not.toContain("sem modelo informado");
      expect(s.href).not.toContain("sem-modelo-informado");
    }
  });

  it("criarBusca da Home liga comFrotaRanking e municípios", () => {
    const modulo = readFileSync(
      new URL("./busca-ui.ts", import.meta.url),
      "utf8",
    );
    expect(modulo).toContain("resultadosBuscaHome");
    expect(modulo).toContain("sugestoesFrotaRankingHome");
    expect(modulo).toContain("interpretarIntencaoBuscaGlobal");
    expect(modulo).toContain("ehHrefMunicipioTematicoIntencao");
    expect(modulo).toMatch(
      /resultadosBuscaHome\([\s\S]*comFrotaRanking:\s*painelVazio/,
    );
    expect(modulo).toMatch(/resultadosBuscaHome\([\s\S]*municipios(?:,|\s*\})/);
  });
});
