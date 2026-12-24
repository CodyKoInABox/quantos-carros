import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ATALHOS_DESTINO_PESQUISA,
  CTX_HREF_EXEMPLOS_PESQUISA,
  EXEMPLOS_GALERIA_PESQUISA,
  EXEMPLOS_PESQUISA,
  MUNICIPIOS_EXEMPLOS_PESQUISA,
  ORDEM_CATEGORIAS_EXEMPLO,
  ROTULOS_CATEGORIA_EXEMPLO,
  catalogoExemplosPesquisa,
  deveRecolherExemplosPorPadrao,
  estadoDoExemplo,
  exemploPesquisaValido,
  filtrosDoExemplo,
  htmlAtalhosDestinoPesquisa,
  htmlGaleriaExemplosPesquisa,
} from "./pesquisa-exemplos";
import {
  ESTADO_PESQUISA_PADRAO,
  hashPesquisa,
  quantidadeCriterios,
} from "./pesquisa";
import {
  filtrosParserTemConteudo,
  parsearBuscaRapida,
} from "./pesquisa-parser";

const ctx = CTX_HREF_EXEMPLOS_PESQUISA;
const catalogo = catalogoExemplosPesquisa();

describe("EXEMPLOS_PESQUISA (lista curada)", () => {
  it("não está vazia e cobre intenções cidade / estado / marca-modelo", () => {
    expect(EXEMPLOS_PESQUISA.length).toBeGreaterThanOrEqual(8);
    const cats = new Set(EXEMPLOS_PESQUISA.map((e) => e.categoria));
    for (const cat of ORDEM_CATEGORIAS_EXEMPLO) {
      expect(cats.has(cat)).toBe(true);
      expect(ROTULOS_CATEGORIA_EXEMPLO[cat].trim().length).toBeGreaterThan(0);
    }
    expect(ROTULOS_CATEGORIA_EXEMPLO.cidade).toBe("Cidade");
    expect(ROTULOS_CATEGORIA_EXEMPLO.estado).toBe("Estado");
    expect(ROTULOS_CATEGORIA_EXEMPLO.marcaModelo).toBe("Marca e modelo");
  });

  it("não tem ids, textos ou rótulos vazios/duplicados", () => {
    const ids = EXEMPLOS_PESQUISA.map((e) => e.id);
    const textos = EXEMPLOS_PESQUISA.map((e) => e.texto.trim().toLowerCase());
    const rotulos = EXEMPLOS_PESQUISA.map((e) => e.rotulo.trim().toLowerCase());

    for (const e of EXEMPLOS_PESQUISA) {
      expect(e.id.trim().length).toBeGreaterThan(0);
      expect(e.texto.trim().length).toBeGreaterThan(0);
      expect(e.rotulo.trim().length).toBeGreaterThan(0);
    }

    expect(new Set(ids).size).toBe(ids.length);
    expect(new Set(textos).size).toBe(textos.length);
    expect(new Set(rotulos).size).toBe(rotulos.length);
  });

  it("inclui municípios IBGE reais usados pelos exemplos", () => {
    expect(MUNICIPIOS_EXEMPLOS_PESQUISA.has("4106902")).toBe(true); // Curitiba
    expect(MUNICIPIOS_EXEMPLOS_PESQUISA.has("2304400")).toBe(true); // Fortaleza
    expect(MUNICIPIOS_EXEMPLOS_PESQUISA.has("4202008")).toBe(true); // Balneário
    expect(MUNICIPIOS_EXEMPLOS_PESQUISA.has("3550308")).toBe(true); // São Paulo
  });
});

describe("ATALHOS_DESTINO_PESQUISA", () => {
  it("expõe atalhos claros com carros e motos exclusivos separados", () => {
    expect(ATALHOS_DESTINO_PESQUISA.length).toBe(5);
    const porId = Object.fromEntries(
      ATALHOS_DESTINO_PESQUISA.map((a) => [a.id, a]),
    );
    expect(porId["dest-brasil"]?.rotulo).toBe("Brasil inteiro");
    expect(porId["dest-brasil"]?.href).toBe("#/brasil");
    expect(porId["dest-rankings"]?.rotulo).toBe("Rankings");
    expect(porId["dest-rankings"]?.href).toBe("#/ranking");
    expect(porId["dest-comparar"]?.rotulo).toBe("Comparar");
    expect(porId["dest-comparar"]?.href).toBe("#/comparar");
    expect(porId["dest-carros-exc"]?.rotulo).toBe("Carros exclusivos");
    expect(porId["dest-carros-exc"]?.href).toBe("#/exclusivos");
    expect(porId["dest-motos-exc"]?.rotulo).toBe("Motos exclusivas");
    expect(porId["dest-motos-exc"]?.href).toBe(
      "#/exclusivos?cat=motos-exclusivas",
    );
    expect(porId["dest-carros-exc"]?.href).not.toBe(
      porId["dest-motos-exc"]?.href,
    );
  });

  it("htmlAtalhosDestinoPesquisa marca Ir direto para e data-pq-atalho-destino", () => {
    const html = htmlAtalhosDestinoPesquisa();
    expect(html).toContain("Ir direto para");
    expect(html).toContain("pq-exemplos-destino");
    expect(html).toContain("pq-exemplo-atalho");
    for (const a of ATALHOS_DESTINO_PESQUISA) {
      expect(html).toContain(`data-pq-atalho-destino="${a.id}"`);
      expect(html).toContain(`href="${a.href}"`);
      expect(html).toContain(a.rotulo);
    }
  });
});

describe("exemplos × pesquisa-parser / estado", () => {
  it.each(EXEMPLOS_PESQUISA)(
    "resolve filtros válidos: $id ($rotulo)",
    (exemplo) => {
      const filtros = filtrosDoExemplo(exemplo, catalogo);
      expect(filtrosParserTemConteudo(filtros)).toBe(true);

      const direto = parsearBuscaRapida(exemplo.texto, catalogo);
      expect(direto).toEqual(filtros);

      expect(exemploPesquisaValido(exemplo, ctx, catalogo)).toBe(true);

      const estado = estadoDoExemplo(exemplo, ctx, catalogo);
      const temLocalUtil = estado.local.tipo !== "brasil";
      expect(
        quantidadeCriterios(estado) >= 1 ||
          temLocalUtil ||
          estado.comparar !== null,
      ).toBe(true);
      expect(estado.q).toBe(exemplo.texto.trim().slice(0, 120));

      const hash = hashPesquisa(estado);
      expect(hash.startsWith("#/pesquisa")).toBe(true);
      expect(hash).toContain("?");

      if (exemplo.categoria === "comparacao") {
        expect(exemplo.comparar).toBeTruthy();
        expect(estado.comparar).toEqual(exemplo.comparar);
        expect(hash).toContain("comparar=");
      }
    },
  );

  it("Curitiba (pergunta natural) → município IBGE", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "cidade-curitiba")!;
    expect(ex.texto.toLowerCase()).toContain("quantos carros");
    const f = filtrosDoExemplo(ex, catalogo);
    expect(f.local).toEqual({ tipo: "municipio", valor: "4106902" });
    expect(f.tipo).toBe("AUTOMOVEL");
    expect(f.resto).not.toContain("quantos");
  });

  it("Fortaleza → município IBGE", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "cidade-fortaleza")!;
    const f = filtrosDoExemplo(ex, catalogo);
    expect(f.local).toEqual({ tipo: "municipio", valor: "2304400" });
  });

  it("Minas Gerais / Ceará → UF", () => {
    const mg = EXEMPLOS_PESQUISA.find((e) => e.id === "estado-mg")!;
    const ce = EXEMPLOS_PESQUISA.find((e) => e.id === "estado-ce")!;
    expect(filtrosDoExemplo(mg, catalogo).local).toEqual({
      tipo: "uf",
      valor: "MG",
    });
    expect(filtrosDoExemplo(ce, catalogo).local).toEqual({
      tipo: "uf",
      valor: "CE",
    });
  });

  it("Elétricos em São Paulo → combustível elétrico + UF SP", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "estado-eletricos-sp")!;
    const f = filtrosDoExemplo(ex, catalogo);
    expect(f.combustivel).toBe("eletrico");
    expect(f.local).toEqual({ tipo: "uf", valor: "SP" });
  });

  it("Corolla em Curitiba → modelo + município", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "mm-corolla-curitiba")!;
    const f = filtrosDoExemplo(ex, catalogo);
    expect(f.marca).toBe("toyota");
    expect(f.modelo).toBe("corolla");
    expect(f.local).toEqual({ tipo: "municipio", valor: "4106902" });
  });

  it("Ferrari / Porsche / Yamaha → marca reconhecida (incl. plural)", () => {
    const ferrari = EXEMPLOS_PESQUISA.find((e) => e.id === "mm-ferrari-br")!;
    const porsche = EXEMPLOS_PESQUISA.find((e) => e.id === "mm-porsche-bc")!;
    const yamaha = EXEMPLOS_PESQUISA.find((e) => e.id === "mm-yamaha-br")!;
    expect(ferrari.texto.toLowerCase()).toContain("ferraris");
    const fFerrari = filtrosDoExemplo(ferrari, catalogo);
    expect(fFerrari.marca).toBe("ferrari");
    expect(fFerrari.local).toEqual({ tipo: "brasil", valor: "brasil" });
    expect(filtrosDoExemplo(porsche, catalogo).marca).toBe("porsche");
    expect(filtrosDoExemplo(porsche, catalogo).local).toEqual({
      tipo: "municipio",
      valor: "4202008",
    });
    expect(filtrosDoExemplo(yamaha, catalogo).marca).toBe("yamaha");
  });

  it("comparação Curitiba × São Paulo tem segundo município", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "cmp-curitiba-sp")!;
    const estado = estadoDoExemplo(ex, ctx, catalogo);
    expect(estado.local).toEqual({ tipo: "municipio", codigo: "4106902" });
    expect(estado.comparar).toEqual({ tipo: "municipio", codigo: "3550308" });
    expect(estado.tipo).toBe("AUTOMOVEL");
  });
});

describe("EXEMPLOS_GALERIA_PESQUISA", () => {
  it("expõe sugestões por intenção sem comparação", () => {
    expect(EXEMPLOS_GALERIA_PESQUISA.length).toBeGreaterThanOrEqual(8);
    expect(EXEMPLOS_GALERIA_PESQUISA.length).toBeLessThanOrEqual(14);
    for (const ex of EXEMPLOS_GALERIA_PESQUISA) {
      expect(ex.categoria).not.toBe("comparacao");
      expect(EXEMPLOS_PESQUISA.some((e) => e.id === ex.id)).toBe(true);
    }
    const cats = new Set(EXEMPLOS_GALERIA_PESQUISA.map((e) => e.categoria));
    expect(cats.has("cidade")).toBe(true);
    expect(cats.has("estado")).toBe(true);
    expect(cats.has("marcaModelo")).toBe(true);
  });
});

describe("htmlGaleriaExemplosPesquisa", () => {
  it("renderiza atalhos + seções por intenção com chips da galeria", () => {
    const html = htmlGaleriaExemplosPesquisa(ESTADO_PESQUISA_PADRAO, {
      aberto: true,
      ctx,
      catalogo,
    });
    expect(html).toContain("data-pq-exemplos");
    expect(html).toContain("Por onde começar");
    expect(html).toContain("Atalhos para páginas úteis");
    expect(html).toContain("Ir direto para");
    expect(html).toContain("Brasil inteiro");
    expect(html).toContain("Rankings");
    expect(html).toContain("Comparar");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain("Motos exclusivas");
    expect(html).toContain('class="pq-exemplos-grupos"');
    expect(html).toContain('class="pq-exemplos-grupo"');
    expect(html).toContain('class="pq-exemplos-cat"');
    expect(html).toContain("Cidade");
    expect(html).toContain("Estado");
    expect(html).toContain("Marca e modelo");
    for (const ex of EXEMPLOS_GALERIA_PESQUISA) {
      expect(html).toContain(`data-pq-exemplo="${ex.id}"`);
      expect(html).toContain(ex.rotulo);
    }
    expect(html).not.toContain('data-pq-exemplo="cmp-curitiba-sp"');
    expect(html).not.toContain("pq-exemplo-chip-cat");
  });

  it("recolhe por padrão quando já há filtros e mostra toggle", () => {
    const comFiltro = {
      ...ESTADO_PESQUISA_PADRAO,
      combustivel: "eletrico",
      local: { tipo: "uf" as const, uf: "SP" },
    };
    expect(deveRecolherExemplosPorPadrao(comFiltro)).toBe(true);
    const html = htmlGaleriaExemplosPesquisa(comFiltro, {
      aberto: false,
      ctx,
      catalogo,
    });
    expect(html).toContain("pq-exemplos-recolhido");
    expect(html).toContain("Mostrar exemplos");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain("hidden");
  });

  it("sem filtros: galeria aberta sem toggle de poluição", () => {
    expect(deveRecolherExemplosPorPadrao(ESTADO_PESQUISA_PADRAO)).toBe(false);
    const html = htmlGaleriaExemplosPesquisa(ESTADO_PESQUISA_PADRAO, {
      aberto: true,
      ctx,
      catalogo,
    });
    expect(html).not.toContain("pq-exemplos-recolhido");
    expect(html).not.toContain("data-pq-exemplos-toggle");
  });

  it("com histórico recente: recolhe exemplos (sem empilhar blocos)", () => {
    expect(
      deveRecolherExemplosPorPadrao(ESTADO_PESQUISA_PADRAO, {
        temHistorico: true,
      }),
    ).toBe(true);
    const html = htmlGaleriaExemplosPesquisa(ESTADO_PESQUISA_PADRAO, {
      temHistorico: true,
      aberto: false,
      ctx,
      catalogo,
    });
    expect(html).toContain("pq-exemplos-recolhido");
    expect(html).toContain("Mostrar exemplos");
    expect(html).toContain('aria-label="Mostrar exemplos de busca"');
    expect(html).toContain('aria-expanded="false"');
  });

  it("chips e toggle têm aria-label claros em português", () => {
    const html = htmlGaleriaExemplosPesquisa(ESTADO_PESQUISA_PADRAO, {
      aberto: true,
      ctx,
      catalogo,
    });
    expect(html).toContain('aria-label="Exemplos de busca"');
    expect(html).toContain('aria-label="Exemplo: Curitiba"');
    expect(html).toContain('aria-label="Exemplo: Corolla em Curitiba"');
    expect(html).toContain('id="pq-exemplos-titulo"');
    expect(html).toContain('id="pq-ex-cat-cidade"');
    expect(html).toContain('id="pq-ex-cat-destino"');
    expect(html).toContain("Brasil inteiro — panorama nacional");
  });
});

describe("CSS galeria exemplos (pesquisa-moderna + ux-moderno)", () => {
  const dir = dirname(fileURLToPath(import.meta.url));
  const css = readFileSync(join(dir, "pesquisa-moderna.css"), "utf8");
  const ux = readFileSync(join(dir, "pesquisa-ux-moderno.css"), "utf8");
  const disc = readFileSync(
    join(dir, "pesquisa-descoberta-moderno.css"),
    "utf8",
  );
  const fonte = readFileSync(join(dir, "pesquisa-exemplos.ts"), "utf8");

  it("define chips tocáveis ≥ 44px com wrap (sem corte horizontal)", () => {
    expect(css).toMatch(/\.pq-exemplo-chip[\s\S]*?min-height:\s*44px/);
    expect(css).toContain(".pq-exemplos-chips");
    expect(css).toMatch(/\.pq-exemplos-chips[\s\S]*?flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.pq-exemplos-chips[\s\S]*?overflow:\s*visible/);
  });

  it("descoberta agrupa por intenção com wrap e atalhos (sem scroll-x)", () => {
    expect(disc).toContain(".pq-exemplos-grupos");
    expect(disc).toContain(".pq-exemplos-grupo");
    expect(disc).toContain(".pq-exemplos-cat");
    expect(disc).toContain(".pq-exemplos-destino");
    expect(disc).toContain(".pq-exemplo-atalho");
    expect(disc).toMatch(/\.pq-exemplos-chips[\s\S]*?flex-wrap:\s*wrap/);
    expect(disc).toMatch(/overflow-x:\s*clip/);
  });

  it("respeita prefers-reduced-motion e some em @media print", () => {
    expect(css).toMatch(
      /prefers-reduced-motion:\s*reduce[\s\S]*?\.pq-exemplo-chip/,
    );
    expect(css).toMatch(/@media print[\s\S]*\.pq-exemplos/);
  });

  it("importa CSS UX/descoberta e hierarquiza exemplos sob histórico", () => {
    expect(fonte).toContain('import "./pesquisa-ux-moderno.css"');
    expect(fonte).toContain('import "./pesquisa-descoberta-moderno.css"');
    expect(ux).toContain(":has(.pq-recentes)");
    expect(ux).toContain("prefers-reduced-motion");
    expect(ux).toMatch(/@media print[\s\S]*\.pq-exemplos/);
    expect(ux).toContain('data-tema="escuro"');
  });

  it("markup de descoberta inclui pq-descoberta e aria-live", () => {
    const html = htmlGaleriaExemplosPesquisa(ESTADO_PESQUISA_PADRAO, {
      aberto: true,
      ctx,
      catalogo,
    });
    expect(html).toContain('class="pq-exemplos pq-descoberta"');
    expect(html).toContain("data-pq-exemplos-status");
    expect(html).toContain('aria-live="polite"');
  });
});
