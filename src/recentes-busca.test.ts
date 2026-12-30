import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  ARIA_FAIXA_RECENTES,
  ARIA_FAIXA_SUGESTOES,
  ARIA_LIMPAR_RECENTES,
  CHAVE_RECENTES,
  MAX_RECENTES,
  SUGESTOES_RAPIDAS,
  adicionarRecente,
  htmlBotaoLimparRecentes,
  htmlCabecalhoRecentes,
  htmlCabecalhoSugestoes,
  htmlChipRecente,
  htmlFaixaRecentes,
  htmlFaixaSugestoesRapidas,
  limparRecentes,
  lerRecentes,
  rotuloAriaChipRecente,
  type ItemRecente,
} from "./recentes-busca";

const ler = (nome: string) =>
  readFileSync(new URL(`./${nome}`, import.meta.url), "utf8");

function armazem(inicial: Record<string, string> = {}) {
  const dados = { ...inicial };
  return {
    dados,
    getItem: (k: string) => (k in dados ? dados[k]! : null),
    setItem: (k: string, v: string) => {
      dados[k] = v;
    },
    removeItem: (k: string) => {
      delete dados[k];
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
  removeItem: () => {
    throw new Error("bloqueado");
  },
};

const sp: ItemRecente = {
  tipo: "cidade",
  nome: "São Paulo",
  detalhe: "SP",
  href: "#/municipio/3550308-sao-paulo",
};

const byd: ItemRecente = {
  tipo: "marca",
  nome: "BYD",
  detalhe: "marca",
  href: "#/marca/byd",
};

const gol: ItemRecente = {
  tipo: "modelo",
  nome: "Volkswagen Gol",
  detalhe: "modelo",
  href: "#/modelo/volkswagen/gol",
};

describe("lerRecentes", () => {
  it("devolve lista vazia sem chave", () => {
    expect(lerRecentes(armazem())).toEqual([]);
  });

  it("lê itens válidos", () => {
    const a = armazem({ [CHAVE_RECENTES]: JSON.stringify([sp, byd]) });
    expect(lerRecentes(a)).toEqual([sp, byd]);
  });

  it("recupera de JSON corrompido", () => {
    expect(lerRecentes(armazem({ [CHAVE_RECENTES]: "{não é json" }))).toEqual(
      [],
    );
    expect(lerRecentes(armazem({ [CHAVE_RECENTES]: '"texto"' }))).toEqual([]);
    expect(lerRecentes(armazem({ [CHAVE_RECENTES]: "null" }))).toEqual([]);
  });

  it("ignora entradas inválidas e deduplica por href", () => {
    const a = armazem({
      [CHAVE_RECENTES]: JSON.stringify([
        sp,
        { tipo: "cidade", nome: "", detalhe: "SP", href: "#/x" },
        { tipo: "xyz", nome: "X", detalhe: "", href: "#/y" },
        { ...sp, nome: "SP duplicado" },
        byd,
        null,
        42,
      ]),
    });
    expect(lerRecentes(a)).toEqual([sp, byd]);
  });

  it("não quebra com armazenamento indisponível", () => {
    expect(lerRecentes(null)).toEqual([]);
    expect(lerRecentes(quebrado)).toEqual([]);
  });
});

describe("adicionarRecente", () => {
  it("adiciona no topo", () => {
    const a = armazem();
    expect(adicionarRecente(sp, a)).toEqual([sp]);
    expect(adicionarRecente(byd, a)).toEqual([byd, sp]);
    expect(JSON.parse(a.dados[CHAVE_RECENTES]!)).toEqual([byd, sp]);
  });

  it("deduplica e move para o topo", () => {
    const a = armazem();
    adicionarRecente(sp, a);
    adicionarRecente(byd, a);
    adicionarRecente(gol, a);
    expect(adicionarRecente(sp, a)).toEqual([sp, gol, byd]);
  });

  it(`mantém no máximo ${MAX_RECENTES} itens`, () => {
    const a = armazem();
    for (let i = 0; i < MAX_RECENTES + 3; i++) {
      adicionarRecente(
        {
          tipo: "marca",
          nome: `M${i}`,
          detalhe: "marca",
          href: `#/marca/m${i}`,
        },
        a,
      );
    }
    const lista = lerRecentes(a);
    expect(lista).toHaveLength(MAX_RECENTES);
    expect(lista[0]?.href).toBe(`#/marca/m${MAX_RECENTES + 2}`);
    expect(lista.at(-1)?.href).toBe("#/marca/m3");
  });

  it("funciona sem armazenamento (só devolve a lista em memória)", () => {
    expect(adicionarRecente(sp, null)).toEqual([sp]);
    expect(adicionarRecente(byd, quebrado)).toEqual([byd]);
  });
});

describe("limparRecentes", () => {
  it("apaga a chave", () => {
    const a = armazem({ [CHAVE_RECENTES]: JSON.stringify([sp]) });
    limparRecentes(a);
    expect(a.dados[CHAVE_RECENTES]).toBeUndefined();
    expect(lerRecentes(a)).toEqual([]);
  });

  it("não quebra se o armazenamento falhar", () => {
    expect(() => limparRecentes(null)).not.toThrow();
    expect(() => limparRecentes(quebrado)).not.toThrow();
  });
});

describe("SUGESTOES_RAPIDAS", () => {
  it("tem 4 ou 5 atalhos reais com hrefs de rota", () => {
    expect(SUGESTOES_RAPIDAS.length).toBeGreaterThanOrEqual(4);
    expect(SUGESTOES_RAPIDAS.length).toBeLessThanOrEqual(5);
    expect(SUGESTOES_RAPIDAS.map((s) => s.href)).toEqual([
      "#/municipio/3550308-sao-paulo",
      "#/estado/MG",
      "#/modelo/volkswagen/gol",
      "#/marca/byd",
      "#/destaques",
    ]);
  });
});

describe("markup moderno — chips, ARIA pt-BR e divulgação progressiva", () => {
  it("rotuloAriaChipRecente junta nome e detalhe em pt-BR", () => {
    expect(rotuloAriaChipRecente(sp)).toBe("São Paulo — SP");
    expect(rotuloAriaChipRecente({ nome: "BYD", detalhe: "  " })).toBe("BYD");
    expect(ARIA_FAIXA_RECENTES).toBe("Buscas recentes");
    expect(ARIA_FAIXA_SUGESTOES).toBe("Sugestões rápidas");
    expect(ARIA_LIMPAR_RECENTES).toBe("Limpar buscas recentes");
  });

  it("htmlChipRecente renderiza option enxuta com truncamento e aria-label", () => {
    const longo: ItemRecente = {
      tipo: "cidade",
      nome: 'São José dos "Campos" & região',
      detalhe: "SP",
      href: "#/municipio/3549904-sao-jose-dos-campos",
    };
    const html = htmlChipRecente(longo, 2, "busca-topo");
    expect(html).toContain('id="busca-topo-op-2"');
    expect(html).toContain('role="option"');
    expect(html).toContain('aria-selected="false"');
    expect(html).toContain('class="rb-chip"');
    expect(html).toContain("data-rb-chip");
    expect(html).toContain('data-i="2"');
    expect(html).toContain('data-tipo="cidade"');
    expect(html).toContain(
      'aria-label="São José dos &quot;Campos&quot; &amp; região — SP"',
    );
    expect(html).toContain(
      'title="São José dos &quot;Campos&quot; &amp; região"',
    );
    expect(html).toContain('class="rb-chip-nome"');
    expect(html).toContain('class="rb-chip-detalhe"');
    expect(html).toContain("São José dos &quot;Campos&quot; &amp; região");
    expect(html).not.toContain("btn-favorito");
  });

  it("Limpar só no cabeçalho de recentes, com aria-label claro", () => {
    const limpar = htmlBotaoLimparRecentes();
    expect(limpar).toContain('type="button"');
    expect(limpar).toContain("rb-limpar");
    expect(limpar).toContain("data-busca-limpar");
    expect(limpar).toContain(`aria-label="${ARIA_LIMPAR_RECENTES}"`);
    expect(limpar).toContain(">Limpar</button>");

    const com = htmlCabecalhoRecentes(true);
    expect(com).toContain('class="busca-cabecalho rb-cabecalho"');
    expect(com).toContain('role="presentation"');
    expect(com).toContain('class="rb-titulo">Recentes</span>');
    expect(com).toContain("data-busca-limpar");
    expect(com).toContain(ARIA_LIMPAR_RECENTES);

    const sem = htmlCabecalhoRecentes(false);
    expect(sem).toContain("Recentes");
    expect(sem).not.toContain("data-busca-limpar");
    expect(sem).not.toContain("Limpar");

    const sug = htmlCabecalhoSugestoes();
    expect(sug).toContain("Sugestões rápidas");
    expect(sug).not.toContain("data-busca-limpar");
    expect(sug).not.toContain("Limpar");
  });

  it("htmlFaixaRecentes some quando vazio e monta chips com Limpar quando há histórico", () => {
    expect(htmlFaixaRecentes([])).toBe("");
    const faixa = htmlFaixaRecentes([sp, byd], { id: "busca-cidades" });
    expect(faixa).toContain("rb-cabecalho");
    expect(faixa).toContain(ARIA_LIMPAR_RECENTES);
    expect(faixa).toContain('data-i="0"');
    expect(faixa).toContain('data-i="1"');
    expect(faixa).toContain('aria-label="São Paulo — SP"');
    expect(faixa).toContain('aria-label="BYD — marca"');
    expect(faixa.match(/data-rb-chip/g)).toHaveLength(2);

    const semLimpar = htmlFaixaRecentes([sp], { comLimpar: false });
    expect(semLimpar).not.toContain("data-busca-limpar");
  });

  it("htmlFaixaSugestoesRapidas usa atalhos curados sem botão Limpar", () => {
    const faixa = htmlFaixaSugestoesRapidas({ indiceInicial: 3 });
    expect(faixa).toContain("Sugestões rápidas");
    expect(faixa).not.toContain("data-busca-limpar");
    expect(faixa).toContain('data-i="3"');
    expect(faixa.match(/data-rb-chip/g)).toHaveLength(SUGESTOES_RAPIDAS.length);
    expect(faixa).toContain("São Paulo");
    expect(faixa).toContain("Destaques e recordes");
  });
});

describe("recentes-busca-moderno.css", () => {
  const css = ler("recentes-busca-moderno.css");
  const modulo = ler("recentes-busca.ts");
  const buscaUi = ler("busca-ui.ts");

  it("é importado por recentes-busca.ts e busca-ui.ts, sem tocar style.css/main.ts", () => {
    expect(modulo).toContain('import "./busca-global-moderno.css"');
    expect(modulo).toContain('import "./recentes-busca-moderno.css"');
    expect(buscaUi).toContain('import "./busca-global-moderno.css"');
    expect(buscaUi).toContain('import "./recentes-busca-moderno.css"');
    expect(ler("style.css")).not.toContain("recentes-busca-moderno");
    expect(ler("style.css")).not.toContain("busca-global-moderno");
    expect(ler("main.ts")).not.toContain("recentes-busca-moderno");
    expect(ler("main.ts")).not.toContain("busca-global-moderno");
  });

  it("cobre chips, Limpar, focus-visible, tema escuro, mobile 360px, print e reduced-motion", () => {
    expect(css).toContain(".rb-chip");
    expect(css).toContain(".rb-chip-nome");
    expect(css).toContain(".rb-chip-detalhe");
    expect(css).toContain(".rb-limpar");
    expect(css).toContain(".rb-cabecalho");
    expect(css).toContain(".rb-lista");
    expect(css).toContain("text-overflow: ellipsis");
    expect(css).toContain("min-height: 44px");
    expect(css).toMatch(/\.rb-limpar:focus-visible/);
    expect(css).toMatch(/\.rb-chip:focus-visible/);
    expect(css).toMatch(/:focus\s*\{[\s\S]*?outline:\s*none/);
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("var(--cor-texto)");
    expect(css).toContain("var(--cor-texto-suave)");
    expect(css).toContain("var(--cor-anel-foco");
    expect(css).toMatch(/@media \(max-width: 360px\)/);
    expect(css).toMatch(/@media \(max-width: 360px\)[\s\S]*max-width:\s*100%/);
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*transition:\s*none/,
    );
    expect(css).toMatch(/@media print[\s\S]*\.rb-chip/);
    expect(css).toMatch(/@media print[\s\S]*\.rb-limpar/);
    expect(css).toMatch(/@media print[\s\S]*\[data-busca-limpar\]/);
    expect(css).toMatch(/@media print[\s\S]*display:\s*none\s*!important/);
  });
});
