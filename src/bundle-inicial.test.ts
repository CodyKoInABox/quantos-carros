import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as copiarResumoDestaques from "./copiar-resumo-destaques";
import * as destaques from "./destaques";
import * as temas from "./destaques-temas";
import * as mes from "./mes-crescimento";

const ler = (arquivo: string) =>
  readFileSync(new URL(arquivo, import.meta.url), "utf8");

/** Imports estáticos de valor (ignora `import type`, apagado na compilação). */
function importsDeValor(arquivo: string): string[] {
  const fonte = ler(arquivo);
  const re = /^import\s+(type\s+)?[\s\S]*?from\s+"(\.[^"]+)";/gm;
  return [...fonte.matchAll(re)].filter((m) => !m[1]).map((m) => m[2]);
}

describe("chunk inicial sem o cálculo dos Destaques", () => {
  it("presets do mapa não importam destaques.ts", () => {
    expect(importsDeValor("./presets-mapa.ts")).not.toContain("./destaques");
    expect(importsDeValor("./presets-mapa.ts")).toContain("./mes-crescimento");
  });

  it("copiar-resumo.ts não importa destaques.ts nem o catálogo de temas", () => {
    const imports = importsDeValor("./copiar-resumo.ts");
    expect(imports).not.toContain("./destaques");
    expect(imports).not.toContain("./destaques-temas");
    expect(imports).not.toContain("./copiar-resumo-destaques");
  });

  it("páginas de estado e região montam links com destaques-temas", () => {
    const imports = importsDeValor("./pagina-regiao-estado.ts");
    expect(imports).not.toContain("./destaques");
    expect(imports).toContain("./destaques-temas");
  });

  it("módulos leves não importam destaques.ts", () => {
    expect(importsDeValor("./destaques-temas.ts")).not.toContain("./destaques");
    expect(importsDeValor("./mes-crescimento.ts")).toEqual([]);
  });
});

describe("reexports mantêm a API de destaques.ts", () => {
  it("mês base do crescimento", () => {
    expect(mes.MES_COMPARAR_CRESCIMENTO).toBe("2013-12");
    expect(destaques.MES_COMPARAR_CRESCIMENTO).toBe(
      mes.MES_COMPARAR_CRESCIMENTO,
    );
  });

  it("temas e catálogo são os mesmos objetos", () => {
    expect(destaques.CARTOES_DESTAQUES).toBe(temas.CARTOES_DESTAQUES);
    expect(destaques.TEMAS_DESTAQUES).toBe(temas.TEMAS_DESTAQUES);
    expect(destaques.ROTULOS_TEMA_DESTAQUES).toBe(temas.ROTULOS_TEMA_DESTAQUES);
    expect(destaques.cartaoPertenceAoTema).toBe(temas.cartaoPertenceAoTema);
    expect(destaques.ehTemaDestaques).toBe(temas.ehTemaDestaques);
    expect(destaques.filtrarCartoesPorTema).toBe(temas.filtrarCartoesPorTema);
  });

  it("hash de #/destaques é o mesmo", () => {
    expect(destaques.hashDestaques).toBe(temas.hashDestaques);
    expect(destaques.FILTRO_DESTAQUES_PADRAO).toBe(
      temas.FILTRO_DESTAQUES_PADRAO,
    );
    expect(temas.hashDestaques({ regiao: null, uf: "SP" })).toBe(
      "#/destaques?uf=sp",
    );
    expect(temas.cartaoPertenceAoTema("diesel", "combustivel")).toBe(true);
    expect(temas.cartaoPertenceAoTema("diesel", "tipos-veiculo")).toBe(false);
  });

  it("resumo de texto dos Destaques continua filtrando por tema", () => {
    const base = {
      recorte: "Brasil",
      mes: "2026-10",
      autosPorMil: { nome: "Belo Horizonte", uf: "MG", valor: 767 },
      marcaLider: { nome: "Honda", total: 100 },
      url: "https://exemplo/#/destaques",
    };
    const todos = copiarResumoDestaques.resumoTextoDestaques(base);
    expect(todos).toContain("Automóveis/1.000 hab.: Belo Horizonte (MG)");
    expect(todos).toContain("Marca líder: Honda");
    const combustivel = copiarResumoDestaques.resumoTextoDestaques({
      ...base,
      tema: "combustivel",
    });
    expect(combustivel).toContain("Brasil · Combustível");
    expect(combustivel).not.toContain("Automóveis/1.000 hab.");
    expect(combustivel).not.toContain("Marca líder");
  });
});
