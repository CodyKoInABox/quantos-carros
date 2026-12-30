/**
 * Rodapé global moderno: CSS isolado + helpers de markup.
 * DOM mínimo sem jsdom/happy-dom (padrão do repo).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  CLASSE_RODAPE_DATA,
  CLASSE_RODAPE_MODERNO,
  LINKS_RODAPE_MAPA_SITE,
  aplicarRodapeModerno,
  extrairOpcoesRodape,
  htmlRodape,
  ligarRodapeModerno,
  sepRodape,
  type OpcoesRodape,
} from "./rodape";
import {
  HASH_BRASIL,
  HASH_DESTAQUES,
  HASH_EXCLUSIVOS,
  HASH_PESQUISA,
  HASH_SOBRE,
  hashRanking,
} from "./rotas";

const ler = (nome: string) =>
  readFileSync(new URL(`./${nome}`, import.meta.url), "utf8");

const OPCOES: OpcoesRodape = {
  senatranUrl: "https://www.gov.br/senatran/exemplo",
  mesReferenciaRotulo: "outubro de 2026",
  modificadoEm: "15/11/2026",
  ibgeMalhaUrl:
    "https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais.html",
  ibgePopUrl: "https://sidra.ibge.gov.br/tabela/6579",
  populacaoAno: 2024,
  veiculosSemMunicipio: 12,
  hashDestaques: HASH_DESTAQUES,
  hashSobre: HASH_SOBRE,
  licenseUrl:
    "https://github.com/CodyKoInABox/quantos-carros/blob/main/LICENSE",
};

function linkFalso(texto: string, href: string) {
  return {
    textContent: texto,
    href,
    getAttribute(nome: string) {
      return nome === "href" ? href : null;
    },
  };
}

function textoRodapeLegado(op: OpcoesRodape): string {
  const publicado = op.modificadoEm ? `, modificado em ${op.modificadoEm}` : "";
  const n = op.veiculosSemMunicipio ?? 0;
  const naoInf =
    n > 0
      ? ` ${n} ${n === 1 ? "veículo" : "veículos"} sem município informado ${
          n === 1 ? "não aparece" : "não aparecem"
        } no mapa.`
      : "";
  return (
    `Fontes: SENATRAN – frota por município e tipo, ${op.mesReferenciaRotulo}` +
    `${publicado}. IBGE – malha municipal e estimativa de população ${op.populacaoAno}.` +
    `${naoInf} Código sob licença GPL-3.0. Dados: SENATRAN e IBGE. ` +
    `Destaques e recordes · Sobre os dados e metodologia · Atalhos`
  );
}

function rodapeLegadoFalso(op: OpcoesRodape = OPCOES) {
  const links = [
    linkFalso(
      `SENATRAN – frota por município e tipo, ${op.mesReferenciaRotulo}`,
      op.senatranUrl,
    ),
    linkFalso("IBGE – malha municipal", op.ibgeMalhaUrl ?? ""),
    linkFalso(
      `estimativa de população ${op.populacaoAno}`,
      op.ibgePopUrl ?? "",
    ),
    linkFalso("GPL-3.0", op.licenseUrl ?? ""),
    linkFalso("Destaques e recordes", op.hashDestaques ?? HASH_DESTAQUES),
    linkFalso("Sobre os dados e metodologia", op.hashSobre ?? HASH_SOBRE),
  ];
  const classes = new Set<string>(["rodape"]);
  let html = "";
  return {
    links,
    get innerHTML() {
      return html;
    },
    set innerHTML(v: string) {
      html = v;
    },
    textContent: textoRodapeLegado(op),
    classList: {
      contains(token: string) {
        return classes.has(token);
      },
      add(...tokens: string[]) {
        for (const t of tokens) classes.add(t);
      },
    },
    querySelectorAll(sel: string) {
      expect(sel).toBe("a");
      return links;
    },
  };
}

describe("rodape-moderno.css", () => {
  it("é importado por rodape.ts / a11y-navegacao e não por style.css/main.ts", () => {
    expect(ler("rodape.ts")).toContain('import "./rodape-moderno.css"');
    expect(ler("rodape.ts")).toContain('import "./rodape-interno-moderno.css"');
    expect(ler("rodape.ts")).toContain('import "./layout-chrome-moderno.css"');
    expect(ler("rodape.ts")).toContain('import "./impressao-moderno.css"');
    expect(ler("a11y-navegacao.ts")).toContain('from "./rodape"');
    expect(ler("a11y-navegacao.ts")).toContain("ligarRodapeModerno");
    expect(ler("style.css")).not.toContain("rodape-moderno");
    expect(ler("main.ts")).not.toContain("rodape-moderno");
    expect(ler("style.css")).not.toContain("rodape-interno-moderno");
    expect(ler("main.ts")).not.toContain("rodape-interno-moderno");
    expect(ler("style.css")).not.toContain("layout-chrome-moderno");
    expect(ler("main.ts")).not.toContain("layout-chrome-moderno");
    expect(ler("style.css")).not.toContain("impressao-moderno");
    expect(ler("main.ts")).not.toContain("impressao-moderno");
    expect(ler("main.ts")).toContain("notaVeiculosSemMunicipioMapa");
    expect(ler("main.ts")).not.toContain("veículo(s)");
    expect(ler("rodape.ts")).toContain("notaVeiculosSemMunicipioMapa");
    expect(ler("rodape.ts")).not.toContain("veículo(s)");
  });

  it("define layout, nav sem órfãos, mobile 360px, tema escuro e print", () => {
    const css = ler("rodape-moderno.css");
    expect(css).toContain(".rodape.rodape-moderno");
    expect(css).toContain(".rodape-competencia");
    expect(css).toContain(".rodape-competencia-fontes");
    expect(css).toContain(".rodape-competencia-mes");
    expect(css).toContain(".rodape-nav");
    expect(css).toContain("white-space: nowrap");
    expect(css).toMatch(/@media \(max-width:\s*360px\)/);
    expect(css).toMatch(
      /@media \(max-width:\s*360px\)[\s\S]*?\.rodape-sep\s*\{\s*display:\s*none/,
    );
    expect(css).toMatch(
      /3\.5rem \+ var\(--altura-nav-mobile[\s\S]*?safe-area-inset-bottom/,
    );
    expect(css).toContain('data-tema="escuro"');
    expect(css).toMatch(/@media print[\s\S]*\.rodape-competencia/);
    expect(css).toMatch(
      /@media print[\s\S]*\.rodape-nav[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("var(--cor-texto-suave)");
    expect(css).toContain("var(--cor-link)");
  });

  it("compacta o rodapé do mapa em uma linha no desktop (~32–40px)", () => {
    const css = ler("rodape-moderno.css");
    expect(css).toMatch(
      /@media \(min-width:\s*601px\)[\s\S]*?body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno/,
    );
    expect(css).toMatch(
      /body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno\s+\.rodape-resumo\s*\{[^}]*flex-wrap:\s*nowrap/s,
    );
    expect(css).toMatch(
      /body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno\s+\.rodape-nav\s*\{[^}]*flex-wrap:\s*nowrap/s,
    );
    expect(css).toMatch(
      /body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno\s+\.rodape-nav\s+a[\s\S]*?min-height:\s*1\.75rem/,
    );
    expect(css).toMatch(
      /body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno\s+\.atalhos-rodape[\s\S]*?min-height:\s*1\.75rem/,
    );
    expect(css).toMatch(
      /body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno\s*\{[^}]*min-height:\s*2rem/s,
    );
    expect(css).toMatch(
      /body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno\s+\.rodape-resumo\s*\{[^}]*align-items:\s*center/s,
    );
    expect(css).toMatch(
      /body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno\s+\.rodape-resumo\s*\{[^}]*gap:\s*0\.5rem\s+1rem/s,
    );
  });

  it("não espreme a nav da Home desktop: resumo sem width 100% e nav sem shrink", () => {
    const css = ler("rodape-moderno.css");
    const bloco601 = css.match(
      /@media \(min-width:\s*601px\)\s*\{([\s\S]*?)\n\}/,
    );
    expect(bloco601).not.toBeNull();
    const desktop = bloco601![1];

    const resumo = desktop.match(
      /body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno\s+\.rodape-resumo\s*\{([^}]*)\}/,
    );
    expect(resumo).not.toBeNull();
    expect(resumo![1]).not.toMatch(/width:\s*100%/);
    expect(resumo![1]).toMatch(/width:\s*auto/);
    expect(resumo![1]).toMatch(/flex:\s*1\s+1\s+auto/);
    expect(resumo![1]).toMatch(/min-width:\s*0/);

    const nav = desktop.match(
      /body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno\s+\.rodape-nav\s*\{([^}]*)\}/,
    );
    expect(nav).not.toBeNull();
    expect(nav![1]).toMatch(/flex:\s*0\s+0\s+auto/);
    expect(nav![1]).toMatch(/flex-shrink:\s*0/);
    expect(nav![1]).not.toMatch(/min-width:\s*0/);

    const navLinks = desktop.match(
      /body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno\s+\.rodape-nav\s+a[\s,][\s\S]*?\{([^}]*)\}/,
    );
    expect(navLinks).not.toBeNull();
    expect(navLinks![1]).toMatch(/flex:\s*0\s+0\s+auto/);
    expect(navLinks![1]).toMatch(/flex-shrink:\s*0/);
  });

  it("separa .rodape-nav de .atalhos-rodape-area no desktop da Home", () => {
    const css = ler("rodape-moderno.css");
    const html = htmlRodape(OPCOES);

    // Markup: div (não p) para a nav permanecer dentro do flex com gap.
    expect(html).toMatch(
      /<div class="rodape-linha rodape-resumo">[\s\S]*class="rodape-nav"[\s\S]*atalhos-rodape-area[\s\S]*<\/div>/,
    );
    expect(html).not.toMatch(/<p class="rodape-linha rodape-resumo">/);

    const bloco601 = css.match(
      /@media \(min-width:\s*601px\)\s*\{([\s\S]*?)\n\}/,
    );
    expect(bloco601).not.toBeNull();
    const desktop = bloco601![1];

    // Footer: column-gap no ritmo da nav (0.9rem).
    const footer = desktop.match(
      /body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno\s*\{([^}]*)\}/,
    );
    expect(footer).not.toBeNull();
    expect(footer![1]).toMatch(/column-gap:\s*0\.9rem/);

    // Resumo: gap horizontal entre nav e Atalhos.
    const resumo = desktop.match(
      /body:not\(\.em-pagina\)\s+\.rodape\.rodape-moderno\s+\.rodape-resumo\s*\{([^}]*)\}/,
    );
    expect(resumo).not.toBeNull();
    expect(resumo![1]).toMatch(/gap:\s*0\.5rem\s+1rem/);
  });
});

describe("htmlRodape / sepRodape", () => {
  it("expõe competência SENATRAN+IBGE, mês e link #/sobre sem · soltos", () => {
    const html = htmlRodape(OPCOES);
    expect(html).toContain('class="rodape-linha rodape-fontes"');
    expect(html).toContain('class="rodape-linha rodape-resumo"');
    expect(html).toContain("Dados: SENATRAN + IBGE");
    expect(html).toContain("outubro de 2026");
    expect(html).toContain(`href="${HASH_SOBRE}"`);
    expect(html).toContain("Sobre os dados e metodologia");
    expect(html).toContain(`href="${HASH_DESTAQUES}"`);
    expect(html).toContain('class="rodape-nav"');
    expect(html).toContain("data-atalhos-ajuda");
    expect(html).toContain(
      "12 veículos sem município informado não aparecem no mapa.",
    );
    expect(html).not.toContain("veículo(s)");
    expect(html).toContain("modificado em");
    expect(html).toContain(`class="${CLASSE_RODAPE_DATA}"`);
    expect(html).toContain("15/11/2026");
    expect(html).not.toMatch(/<\/a>\s*·\s*<a/);
    expect(sepRodape()).toContain('class="rodape-sep"');
    expect(html).toContain(sepRodape());
  });

  it("usa concordância singular/plural na nota de veículos sem município", () => {
    expect(htmlRodape({ ...OPCOES, veiculosSemMunicipio: 1 })).toContain(
      "1 veículo sem município informado não aparece no mapa.",
    );
    expect(htmlRodape({ ...OPCOES, veiculosSemMunicipio: 4 })).toContain(
      "4 veículos sem município informado não aparecem no mapa.",
    );
    expect(htmlRodape({ ...OPCOES, veiculosSemMunicipio: 0 })).not.toContain(
      "sem município informado",
    );
  });

  it("inclui nav rodape-mapa-site com links curtos das seções principais", () => {
    const html = htmlRodape(OPCOES);
    expect(html).toContain(
      '<nav class="rodape-mapa-site" aria-label="Explorar o site">',
    );
    expect(LINKS_RODAPE_MAPA_SITE).toEqual([
      { rotulo: "Mapa", href: "#/" },
      { rotulo: "Pesquisa", href: HASH_PESQUISA },
      { rotulo: "Rankings", href: hashRanking(null) },
      { rotulo: "Brasil", href: HASH_BRASIL },
      { rotulo: "Exclusivos", href: HASH_EXCLUSIVOS },
      { rotulo: "Comparar", href: "#/comparar" },
      { rotulo: "Destaques", href: HASH_DESTAQUES },
      { rotulo: "Sobre", href: HASH_SOBRE },
    ]);
    for (const link of LINKS_RODAPE_MAPA_SITE) {
      expect(html).toContain(`href="${link.href}"`);
      expect(html).toContain(`>${link.rotulo}</a>`);
    }
    // Nav dedicada fica fora do resumo compacto (Home de 1 linha).
    expect(html).toMatch(
      /<\/div>\s*<nav class="rodape-mapa-site" aria-label="Explorar o site">/,
    );
  });

  it("escapa URLs e rótulos perigosos", () => {
    const html = htmlRodape({
      senatranUrl: 'https://x.test/"onclick',
      mesReferenciaRotulo: "outubro <b>2026</b>",
      populacaoAno: 2024,
    });
    expect(html).toContain("https://x.test/&quot;onclick");
    expect(html).toContain("outubro &lt;b&gt;2026&lt;/b&gt;");
    expect(html).not.toContain("<b>2026</b>");
  });
});

describe("extrairOpcoesRodape / aplicarRodapeModerno", () => {
  it("extrai opções do markup legado de main.ts", () => {
    const el = rodapeLegadoFalso();
    const op = extrairOpcoesRodape(el);
    expect(op).not.toBeNull();
    expect(op!.mesReferenciaRotulo).toBe("outubro de 2026");
    expect(op!.populacaoAno).toBe(2024);
    expect(op!.modificadoEm).toBe("15/11/2026");
    expect(op!.veiculosSemMunicipio).toBe(12);
    expect(op!.hashSobre).toBe(HASH_SOBRE);
    expect(op!.hashDestaques).toBe(HASH_DESTAQUES);
    expect(op!.senatranUrl).toContain("senatran");
  });

  it("aplica markup moderno uma vez e é idempotente", () => {
    const el = rodapeLegadoFalso();
    expect(aplicarRodapeModerno(el)).toBe(true);
    expect(el.classList.contains(CLASSE_RODAPE_MODERNO)).toBe(true);
    expect(el.innerHTML).toContain("Dados: SENATRAN + IBGE");
    expect(el.innerHTML).toContain('class="rodape-nav"');
    expect(el.innerHTML).toContain(`href="${HASH_SOBRE}"`);
    expect(aplicarRodapeModerno(el)).toBe(false);
  });

  it("devolve null / false se o markup mínimo faltar", () => {
    const vazio = {
      querySelectorAll: () => [],
      textContent: "sem fontes",
      classList: {
        contains: () => false,
        add: () => undefined,
      },
      innerHTML: "<p>sem fontes</p>",
    };
    expect(extrairOpcoesRodape(vazio)).toBeNull();
    expect(aplicarRodapeModerno(vazio)).toBe(false);
  });
});

describe("ligarRodapeModerno", () => {
  it("é no-op sem #rodape", () => {
    const limpar = ligarRodapeModerno({ getElementById: () => null });
    expect(typeof limpar).toBe("function");
    limpar();
  });

  it("moderniza conteúdo já presente e observa childList", () => {
    const el = rodapeLegadoFalso();
    const observes: unknown[] = [];
    const disconnect = vi.fn();
    vi.stubGlobal(
      "MutationObserver",
      class {
        constructor(private readonly cb: MutationCallback) {
          void this.cb;
        }
        observe(alvo: unknown) {
          observes.push(alvo);
        }
        disconnect() {
          disconnect();
        }
      },
    );

    const limpar = ligarRodapeModerno({
      getElementById(id: string) {
        return id === "rodape" ? el : null;
      },
    });
    expect(el.classList.contains(CLASSE_RODAPE_MODERNO)).toBe(true);
    expect(el.innerHTML).toContain("Dados: SENATRAN + IBGE");
    expect(observes).toHaveLength(1);
    limpar();
    expect(disconnect).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
