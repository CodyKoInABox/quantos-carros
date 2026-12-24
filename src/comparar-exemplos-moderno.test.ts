import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import type { IndiceMM, Marca, Modelo } from "./mm";
import { CAPITAIS } from "./regiao-estado-base";
import {
  MAX_CHIPS_DUELO_POR_GRUPO,
  MAX_CHIPS_PRIMARIOS,
  PARES_COMPARAR_CAPITAIS_DESTAQUE,
  gerarSugestoesDueloPorGrupo,
  gerarSugestoesMunicipiosComparar,
  htmlExemplosCompararVazio,
  htmlExemplosDueloVazio,
} from "./comparar-exemplos-moderno";

const raizRepo = join(dirname(fileURLToPath(import.meta.url)), "..");

function marca(
  id: number,
  slug: string,
  total: number,
  grupo: Marca["grupo"] = "veiculo",
  nome = slug,
): Marca {
  return { id, nome, slug, grupo, total, arquivo: -1 };
}

function modelo(
  id: number,
  marcaId: number,
  slug: string,
  total: number,
  grupo: Modelo["grupo"] = "veiculo",
  nome = slug,
): Modelo {
  return { id, marca: marcaId, nome, slug, grupo, total };
}

function indiceFake(
  marcas: Marca[],
  modelos: Modelo[] = [],
): Pick<IndiceMM, "marcas" | "modelos"> {
  return { marcas, modelos };
}

describe("PARES_COMPARAR_CAPITAIS_DESTAQUE", () => {
  it("usa códigos IBGE de capitais ou destaques conhecidos", () => {
    expect(PARES_COMPARAR_CAPITAIS_DESTAQUE.length).toBeGreaterThanOrEqual(5);
    const capitais = new Set(Object.values(CAPITAIS));
    for (const p of PARES_COMPARAR_CAPITAIS_DESTAQUE) {
      expect(p.codigos[0]).not.toBe(p.codigos[1]);
      expect(p.codigos[0]).toMatch(/^\d{7}$/);
      expect(p.codigos[1]).toMatch(/^\d{7}$/);
      expect(p.rotulo).toMatch(/×/);
      // Pelo menos um lado é capital, ou o par Campinas×Guarulhos.
      const aCap = capitais.has(p.codigos[0]);
      const bCap = capitais.has(p.codigos[1]);
      const destaque = p.codigos[0] === "3509502" && p.codigos[1] === "3518800";
      expect(aCap || bCap || destaque).toBe(true);
    }
  });

  it("códigos existem em public/data/municipios.json", () => {
    const mun = JSON.parse(
      readFileSync(join(raizRepo, "public/data/municipios.json"), "utf8"),
    ) as Record<string, { nome: string; uf: string }>;
    for (const p of PARES_COMPARAR_CAPITAIS_DESTAQUE) {
      expect(mun[p.codigos[0]]).toBeTruthy();
      expect(mun[p.codigos[1]]).toBeTruthy();
    }
  });
});

describe("gerarSugestoesMunicipiosComparar", () => {
  it("só devolve pares presentes no predicado existe", () => {
    const ok = new Set([
      CAPITAIS.SP!,
      CAPITAIS.RJ!,
      CAPITAIS.PR!,
      CAPITAIS.RS!,
    ]);
    const chips = gerarSugestoesMunicipiosComparar((c) => ok.has(c));
    expect(chips.length).toBeGreaterThanOrEqual(1);
    for (const c of chips) {
      expect(c.href).toMatch(/^#\/comparar\?cidades=/);
      expect(c.rotulo).toMatch(/×/);
    }
    expect(chips.some((c) => c.rotulo.includes("São Paulo"))).toBe(true);
  });

  it("retorna vazio se nenhum par existe", () => {
    expect(gerarSugestoesMunicipiosComparar(() => false)).toEqual([]);
  });
});

describe("gerarSugestoesDueloPorGrupo", () => {
  const idxCompleto = indiceFake(
    [
      marca(0, "volkswagen", 100, "veiculo", "Volkswagen"),
      marca(1, "fiat", 80, "veiculo", "Fiat"),
      marca(2, "honda", 90, "veiculo", "Honda"),
      marca(3, "yamaha", 70, "veiculo", "Yamaha"),
      marca(4, "toyota", 60, "veiculo", "Toyota"),
      marca(5, "chevrolet", 50, "veiculo", "Chevrolet"),
    ],
    [
      modelo(0, 0, "gol", 50, "veiculo", "Gol"),
      modelo(1, 1, "uno", 40, "veiculo", "Uno"),
      modelo(2, 2, "cg", 30, "veiculo", "CG"),
      modelo(3, 3, "factor", 25, "veiculo", "Factor"),
      modelo(4, 4, "corolla", 35, "veiculo", "Corolla"),
      modelo(5, 2, "civic", 28, "veiculo", "Civic"),
      modelo(
        6,
        1,
        SLUG_SEM_MODELO_INFORMADO,
        999,
        "veiculo",
        NOME_SEM_MODELO_INFORMADO,
      ),
      modelo(7, 5, "onix", 20, "veiculo", "Onix"),
    ],
  );

  it("nunca mistura carros e motos na mesma lista", () => {
    const { carros, motos } = gerarSugestoesDueloPorGrupo(idxCompleto);
    expect(carros.length).toBeGreaterThanOrEqual(1);
    expect(motos.length).toBeGreaterThanOrEqual(1);
    for (const c of carros) {
      expect(c.grupo).toBe("carros");
      expect(c.href).toContain("#/comparar/modelos?itens=");
      expect(c.rotulo.toLowerCase()).not.toContain("cg");
      expect(c.rotulo.toLowerCase()).not.toContain("factor");
    }
    for (const m of motos) {
      expect(m.grupo).toBe("motos");
      expect(m.href).toContain("#/comparar/modelos?itens=");
      expect(m.rotulo.toLowerCase()).not.toMatch(/gol|uno|corolla|civic/);
    }
  });

  it(`nunca sugere "${NOME_SEM_MODELO_INFORMADO}"`, () => {
    const { carros, motos } = gerarSugestoesDueloPorGrupo(idxCompleto);
    const todos = [...carros, ...motos];
    expect(todos.length).toBeGreaterThan(0);
    for (const c of todos) {
      expect(c.rotulo).not.toMatch(/sem modelo informado/i);
      expect(c.href).not.toContain(SLUG_SEM_MODELO_INFORMADO);
      expect(JSON.stringify(c)).not.toContain(NOME_SEM_MODELO_INFORMADO);
    }
  });

  it("filtra pares ausentes do índice", () => {
    const idx = indiceFake(
      [marca(0, "honda", 10), marca(1, "yamaha", 10)],
      [modelo(0, 0, "cg", 5), modelo(1, 1, "factor", 4)],
    );
    const { carros, motos } = gerarSugestoesDueloPorGrupo(idx);
    expect(carros).toEqual([]);
    expect(motos.length).toBeGreaterThanOrEqual(1);
    expect(motos[0]!.rotulo).toMatch(/CG/);
  });

  it("aceita predicado existe sem misturar grupos", () => {
    const existe = (chave: string) =>
      chave === "volkswagen/gol" ||
      chave === "fiat/uno" ||
      chave === "honda/cg" ||
      chave === "yamaha/factor" ||
      chave === "fiat/" + SLUG_SEM_MODELO_INFORMADO;
    const { carros, motos } = gerarSugestoesDueloPorGrupo(existe);
    expect(carros.every((c) => c.grupo === "carros")).toBe(true);
    expect(motos.every((c) => c.grupo === "motos")).toBe(true);
    expect(
      [...carros, ...motos].some((c) =>
        c.href.includes(SLUG_SEM_MODELO_INFORMADO),
      ),
    ).toBe(false);
  });
});

describe("htmlExemplosCompararVazio / htmlExemplosDueloVazio", () => {
  it("renderiza divulgacao progressiva com poucos chips primarios", () => {
    const html = htmlExemplosCompararVazio(() => true);
    expect(html).toContain("cmp-ex-moderno");
    expect(html).toContain("Capitais e destaques");
    expect(html).toContain("cmp-sugestoes-vazias");
    expect(html).toContain("preset-chip");
    // Primários ≤ MAX; extras sob details.
    const primarios = html.match(
      /aria-label="Capitais e destaques"[\s\S]*?<\/div>/,
    )?.[0];
    expect(primarios).toBeTruthy();
    const nPrimarios = (primarios!.match(/<li>/g) ?? []).length;
    expect(nPrimarios).toBeLessThanOrEqual(MAX_CHIPS_PRIMARIOS);
    expect(html).toContain("<details");
    expect(html).toContain("Mais sugestões");
  });

  it("duelo separa faixas data-grupo carros e motos", () => {
    const html = htmlExemplosDueloVazio(() => true);
    expect(html).toContain('data-grupo="carros"');
    expect(html).toContain('data-grupo="motos"');
    expect(html).toContain("Duelos de carros");
    expect(html).toContain("Duelos de motos");
    expect(html).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(html).not.toContain(SLUG_SEM_MODELO_INFORMADO);
    // Cada faixa principal respeita o teto por grupo.
    for (const g of ["carros", "motos"] as const) {
      const re = new RegExp(`data-grupo="${g}" role="group"[\\s\\S]*?<\\/div>`);
      const faixa = html.match(re)?.[0];
      expect(faixa).toBeTruthy();
      const n = (faixa!.match(/<li>/g) ?? []).length;
      expect(n).toBeLessThanOrEqual(MAX_CHIPS_DUELO_POR_GRUPO);
    }
  });

  it("html vazio quando nada resolve", () => {
    expect(htmlExemplosCompararVazio(() => false)).toBe("");
    expect(htmlExemplosDueloVazio(() => false)).toBe("");
  });
});

describe("contrato CSS / imports", () => {
  const ler = (arquivo: string) =>
    readFileSync(new URL("./" + arquivo, import.meta.url), "utf8");

  it("módulo importa CSS dedicado e páginas usam os helpers", () => {
    const mod = ler("comparar-exemplos-moderno.ts");
    const css = ler("comparar-exemplos-moderno.css");
    const paginaComparar = ler("pagina-comparar.ts");
    const paginaDuelo = ler("pagina-comparar-mm.ts");

    expect(mod).toContain('import "./comparar-exemplos-moderno.css"');
    expect(css).toContain(".cmp-ex-moderno");
    expect(css).toContain("@media print");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("display: none !important");

    expect(paginaComparar).toContain("htmlExemplosCompararVazio");
    expect(paginaDuelo).toContain("htmlExemplosDueloVazio");
    expect(paginaComparar).not.toContain('import "./style.css"');
    expect(paginaDuelo).not.toContain('import "./style.css"');
  });

  it("CSS usa coluna 64rem, foco, motion e grade escaneável sem overflow", () => {
    const css = ler("comparar-exemplos-moderno.css");

    expect(css).toContain("max-width: 100%");
    expect(css).toContain("@media (min-width: 64rem)");
    expect(css).toContain("@media (min-width: 520px)");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain(".cmp-ex-moderno-chip");
    expect(css).toContain(".cmp-ex-moderno-rotulo");
    expect(css).toMatch(
      /\.cmp-ex-moderno-lista[\s\S]*grid-template-columns:\s*repeat\(auto-fit/,
    );
    expect(css).toMatch(
      /@media \(max-width: 360px\)[\s\S]*\.cmp-ex-moderno[\s\S]*overflow-x:\s*clip/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.cmp-ex-moderno[\s\S]*display:\s*none\s*!important/,
    );
  });
});
