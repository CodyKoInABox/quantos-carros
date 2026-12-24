import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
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
  it("não está vazia e cobre todas as categorias didáticas", () => {
    expect(EXEMPLOS_PESQUISA.length).toBeGreaterThanOrEqual(6);
    const cats = new Set(EXEMPLOS_PESQUISA.map((e) => e.categoria));
    for (const cat of ORDEM_CATEGORIAS_EXEMPLO) {
      expect(cats.has(cat)).toBe(true);
      expect(ROTULOS_CATEGORIA_EXEMPLO[cat].trim().length).toBeGreaterThan(0);
    }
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
      expect(quantidadeCriterios(estado)).toBeGreaterThanOrEqual(1);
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

  it("Carros pretos em Curitiba → cor preta + automóvel + município", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "cor-pretos-curitiba")!;
    const f = filtrosDoExemplo(ex, catalogo);
    expect(f.cor).toBe("preta");
    expect(f.tipo).toBe("AUTOMOVEL");
    expect(f.local).toEqual({ tipo: "municipio", valor: "4106902" });
  });

  it("Elétricos em São Paulo → combustível elétrico + UF SP", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "comb-eletricos-sp")!;
    const f = filtrosDoExemplo(ex, catalogo);
    expect(f.combustivel).toBe("eletrico");
    expect(f.local).toEqual({ tipo: "uf", valor: "SP" });
  });

  it("Veículos de 2024 no Brasil → ano 2024 + Brasil", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "ano-2024-br")!;
    const f = filtrosDoExemplo(ex, catalogo);
    expect(f.anoFab).toBe(2024);
    expect(f.local).toEqual({ tipo: "brasil", valor: "brasil" });
  });

  it("Motos em Fortaleza → motocicleta + município", () => {
    const ex = EXEMPLOS_PESQUISA.find((e) => e.id === "tipo-motos-fortaleza")!;
    const f = filtrosDoExemplo(ex, catalogo);
    expect(f.tipo).toBe("MOTOCICLETA");
    expect(f.local).toEqual({ tipo: "municipio", valor: "2304400" });
  });

  it("Ferrari / Porsche → marca reconhecida", () => {
    const ferrari = EXEMPLOS_PESQUISA.find((e) => e.id === "marca-ferrari-br")!;
    const porsche = EXEMPLOS_PESQUISA.find((e) => e.id === "marca-porsche-bc")!;
    expect(filtrosDoExemplo(ferrari, catalogo).marca).toBe("ferrari");
    expect(filtrosDoExemplo(porsche, catalogo).marca).toBe("porsche");
    expect(filtrosDoExemplo(porsche, catalogo).local).toEqual({
      tipo: "municipio",
      valor: "4202008",
    });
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
  it("expõe 5–6 sugestões curadas sem comparação", () => {
    expect(EXEMPLOS_GALERIA_PESQUISA.length).toBeGreaterThanOrEqual(5);
    expect(EXEMPLOS_GALERIA_PESQUISA.length).toBeLessThanOrEqual(6);
    for (const ex of EXEMPLOS_GALERIA_PESQUISA) {
      expect(ex.categoria).not.toBe("comparacao");
      expect(EXEMPLOS_PESQUISA.some((e) => e.id === ex.id)).toBe(true);
    }
  });
});

describe("htmlGaleriaExemplosPesquisa", () => {
  it("renderiza uma grade única com as sugestões da galeria", () => {
    const html = htmlGaleriaExemplosPesquisa(ESTADO_PESQUISA_PADRAO, {
      aberto: true,
      ctx,
      catalogo,
    });
    expect(html).toContain("data-pq-exemplos");
    expect(html).toContain("Experimente um toque");
    expect(html).toContain('class="pq-exemplos-chips"');
    expect(html).not.toContain("pq-exemplos-grupos");
    expect(html).not.toContain("pq-exemplos-grupo");
    for (const ex of EXEMPLOS_GALERIA_PESQUISA) {
      expect(html).toContain(`data-pq-exemplo="${ex.id}"`);
      expect(html).toContain(ex.rotulo);
      expect(html).toContain(ROTULOS_CATEGORIA_EXEMPLO[ex.categoria]);
    }
    expect(html).not.toContain('data-pq-exemplo="cmp-curitiba-sp"');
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
    expect(html).toContain('aria-label="Exemplo: Carros pretos em Curitiba"');
    expect(html).toContain('id="pq-exemplos-titulo"');
  });
});

describe("CSS galeria exemplos (pesquisa-moderna + ux-moderno)", () => {
  const dir = dirname(fileURLToPath(import.meta.url));
  const css = readFileSync(join(dir, "pesquisa-moderna.css"), "utf8");
  const ux = readFileSync(join(dir, "pesquisa-ux-moderno.css"), "utf8");
  const fonte = readFileSync(join(dir, "pesquisa-exemplos.ts"), "utf8");

  it("define chips tocáveis ≥ 44px com wrap (sem corte horizontal)", () => {
    expect(css).toMatch(/\.pq-exemplo-chip[\s\S]*?min-height:\s*44px/);
    expect(css).toContain(".pq-exemplos-chips");
    expect(css).toMatch(/\.pq-exemplos-chips[\s\S]*?flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.pq-exemplos-chips[\s\S]*?overflow:\s*visible/);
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
