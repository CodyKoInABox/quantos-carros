import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import type { IndiceMM, Marca, Modelo } from "./mm";
import {
  DUELOS_POPULARES,
  HASH_DUELO,
  MAX_CHIPS_DUELO_PRIMARIOS,
  MAX_CHIPS_DUELO_VAZIO,
  SUMARIO_DUELO_MAIS,
  botaoDueloAleatorio,
  chaveEhSemModeloInformado,
  chipsDuelosPopulares,
  hashDuelo,
  htmlDuelosPopulares,
  htmlSugestoesDueloVazio,
  listarElegiveisDuelo,
  resolverDuelosPopulares,
  sortearDueloAleatorio,
  type ModeloDueloElegivel,
} from "./duelo-sugestoes";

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

function elegiveis(
  lista: readonly { chave: string; total: number; nome?: string }[],
): ModeloDueloElegivel[] {
  return lista.map((i) => ({
    chave: i.chave,
    total: i.total,
    nome: i.nome ?? i.chave,
  }));
}

/** RNG cíclico determinístico a partir de uma sequência em [0, 1). */
function rngSeq(vals: number[]): () => number {
  let i = 0;
  return () => {
    const v = vals[i % vals.length]!;
    i += 1;
    return v;
  };
}

describe("DUELOS_POPULARES (curadoria)", () => {
  it("tem 5–6 pares com A ≠ B e sem Sem modelo informado", () => {
    expect(DUELOS_POPULARES.length).toBeGreaterThanOrEqual(5);
    expect(DUELOS_POPULARES.length).toBeLessThanOrEqual(6);
    const temas = new Set(DUELOS_POPULARES.map((p) => p.tema));
    expect(temas.has("nacionais")).toBe(true);
    expect(temas.has("picapes")).toBe(true);
    expect(temas.has("motos")).toBe(true);
    expect(temas.has("superesportivos")).toBe(true);
    for (const p of DUELOS_POPULARES) {
      expect(p.itens[0]).not.toBe(p.itens[1]);
      expect(p.itens.join(" ")).not.toMatch(/sem-modelo|Sem modelo informado/i);
      expect(chaveEhSemModeloInformado(p.itens[0])).toBe(false);
      expect(chaveEhSemModeloInformado(p.itens[1])).toBe(false);
      expect(p.grupo === "carros" || p.grupo === "motos").toBe(true);
    }
  });

  it("slugs curados existem em public/data/mm/indice.json", () => {
    const cru = JSON.parse(
      readFileSync(join(raizRepo, "public/data/mm/indice.json"), "utf8"),
    ) as {
      marcas: { slug: string[] };
      modelos: { marca: number[]; slug: string[] };
    };
    const existe = (chave: string) => {
      const [marcaSlug, modeloSlug] = chave.split("/");
      const mi = cru.marcas.slug.indexOf(marcaSlug!);
      if (mi < 0) return false;
      for (let i = 0; i < cru.modelos.slug.length; i++) {
        if (cru.modelos.marca[i] === mi && cru.modelos.slug[i] === modeloSlug)
          return true;
      }
      return false;
    };
    for (const p of DUELOS_POPULARES) {
      expect(existe(p.itens[0])).toBe(true);
      expect(existe(p.itens[1])).toBe(true);
    }
    const html = htmlSugestoesDueloVazio(existe);
    expect(html).toContain("Sugestões rápidas");
    expect(html).toContain("dsg-moderno");
    expect((html.match(/<li>/g) ?? []).length).toBeGreaterThanOrEqual(3);
    // Primários limitados; extras sob <details>.
    expect(html).toContain("dsg-lista");
    expect(html).toContain(SUMARIO_DUELO_MAIS);
  });

  it("hash canônico aponta para o comparador de modelos", () => {
    expect(HASH_DUELO).toBe("#/comparar/modelos");
    expect(hashDuelo(["volkswagen/gol", "fiat/uno"])).toBe(
      "#/comparar/modelos?itens=volkswagen/gol,fiat/uno",
    );
  });
});

describe("chaveEhSemModeloInformado", () => {
  it("detecta slug, caminho e nome canônicos", () => {
    expect(chaveEhSemModeloInformado(SLUG_SEM_MODELO_INFORMADO)).toBe(true);
    expect(chaveEhSemModeloInformado("fiat/" + SLUG_SEM_MODELO_INFORMADO)).toBe(
      true,
    );
    expect(chaveEhSemModeloInformado(NOME_SEM_MODELO_INFORMADO)).toBe(true);
    expect(chaveEhSemModeloInformado("volkswagen/gol")).toBe(false);
  });
});

describe("resolverDuelosPopulares", () => {
  it("resolve só pares presentes no índice de teste", () => {
    const idx = indiceFake(
      [
        marca(0, "volkswagen", 100, "veiculo", "Volkswagen"),
        marca(1, "fiat", 80, "veiculo", "Fiat"),
        marca(2, "honda", 90, "veiculo", "Honda"),
        marca(3, "yamaha", 70, "veiculo", "Yamaha"),
      ],
      [
        modelo(0, 0, "gol", 50, "veiculo", "Gol"),
        modelo(1, 1, "uno", 40, "veiculo", "Uno"),
        modelo(2, 2, "cg", 60, "veiculo", "CG"),
        modelo(3, 3, "factor", 30, "veiculo", "Factor"),
        modelo(
          4,
          1,
          SLUG_SEM_MODELO_INFORMADO,
          99,
          "veiculo",
          NOME_SEM_MODELO_INFORMADO,
        ),
      ],
    );
    const todos = resolverDuelosPopulares(idx);
    expect(todos.map((d) => d.rotulo)).toEqual([
      "Volkswagen Gol × Fiat Uno",
      "Honda CG × Yamaha Factor",
    ]);
    expect(todos.every((d) => d.itens[0] !== d.itens[1])).toBe(true);
    expect(
      todos.every(
        (d) =>
          !chaveEhSemModeloInformado(d.itens[0]) &&
          !chaveEhSemModeloInformado(d.itens[1]),
      ),
    ).toBe(true);

    const carros = resolverDuelosPopulares(idx, "carros");
    expect(carros).toHaveLength(1);
    expect(carros[0]!.grupo).toBe("carros");
    const motos = resolverDuelosPopulares(idx, "motos");
    expect(motos).toHaveLength(1);
    expect(motos[0]!.grupo).toBe("motos");
  });

  it("aceita predicado existe e ignora pares incompletos", () => {
    const existe = (chave: string) =>
      chave === "volkswagen/gol" || chave === "fiat/uno";
    const r = resolverDuelosPopulares(existe);
    expect(r).toHaveLength(1);
    expect(r[0]!.href).toContain("volkswagen/gol");
    expect(resolverDuelosPopulares(() => false)).toEqual([]);
  });

  it("listarElegiveisDuelo nunca inclui Sem modelo informado nem reboques", () => {
    const idx = indiceFake(
      [
        marca(0, "vw", 10),
        marca(1, "x", 1, "sem_informacao"),
        marca(2, "randon", 50, "reboque"),
      ],
      [
        modelo(0, 0, "gol", 5),
        modelo(
          1,
          0,
          SLUG_SEM_MODELO_INFORMADO,
          9,
          "veiculo",
          NOME_SEM_MODELO_INFORMADO,
        ),
        modelo(2, 1, "lixo", 1),
        modelo(3, 2, "sr", 40, "reboque"),
      ],
    );
    const lista = listarElegiveisDuelo(idx);
    expect(lista.map((e) => e.chave)).toEqual(["vw/gol"]);
    expect(
      lista.some(
        (e) =>
          chaveEhSemModeloInformado(e.chave) ||
          e.nome === NOME_SEM_MODELO_INFORMADO,
      ),
    ).toBe(false);
  });
});

describe("sortearDueloAleatorio", () => {
  it("sempre devolve A ≠ B e nunca Sem modelo informado", () => {
    const lista = elegiveis([
      { chave: "vw/gol", total: 5000, nome: "VW Gol" },
      { chave: "fiat/uno", total: 4000, nome: "Fiat Uno" },
      { chave: "toyota/corolla", total: 3000, nome: "Toyota Corolla" },
      {
        chave: "fiat/" + SLUG_SEM_MODELO_INFORMADO,
        total: 99999,
        nome: NOME_SEM_MODELO_INFORMADO,
      },
    ]);
    for (let i = 0; i < 40; i++) {
      const s = sortearDueloAleatorio(lista, { rng: () => Math.random() });
      expect(s).not.toBeNull();
      expect(s!.a.chave).not.toBe(s!.b.chave);
      expect(chaveEhSemModeloInformado(s!.a.chave)).toBe(false);
      expect(chaveEhSemModeloInformado(s!.b.chave)).toBe(false);
      expect(s!.a.nome).not.toBe(NOME_SEM_MODELO_INFORMADO);
      expect(s!.b.nome).not.toBe(NOME_SEM_MODELO_INFORMADO);
      expect(s!.hash).toMatch(/^#\/comparar\/modelos\?itens=/);
    }
  });

  it("retorna null com lista vazia, unitária ou só Sem modelo informado", () => {
    expect(sortearDueloAleatorio([])).toBeNull();
    expect(
      sortearDueloAleatorio(elegiveis([{ chave: "vw/gol", total: 1 }])),
    ).toBeNull();
    expect(
      sortearDueloAleatorio(
        elegiveis([
          {
            chave: "fiat/" + SLUG_SEM_MODELO_INFORMADO,
            total: 10,
            nome: NOME_SEM_MODELO_INFORMADO,
          },
          {
            chave: "vw/" + SLUG_SEM_MODELO_INFORMADO,
            total: 8,
            nome: NOME_SEM_MODELO_INFORMADO,
          },
        ]),
      ),
    ).toBeNull();
  });

  it("sorteia o único par possível com exatamente 2 elegíveis", () => {
    const lista = elegiveis([
      { chave: "a/x", total: 10, nome: "A X" },
      { chave: "b/y", total: 5, nome: "B Y" },
    ]);
    const s = sortearDueloAleatorio(lista, { rng: rngSeq([0, 0]) });
    expect(s).not.toBeNull();
    expect(new Set([s!.a.chave, s!.b.chave])).toEqual(new Set(["a/x", "b/y"]));
  });

  it("evita repetir o par excluído quando há alternativas", () => {
    const lista = elegiveis([
      { chave: "a/1", total: 5000 },
      { chave: "b/2", total: 4000 },
      { chave: "c/3", total: 3000 },
    ]);
    for (let i = 0; i < 20; i++) {
      const s = sortearDueloAleatorio(lista, {
        excluir: ["a/1", "b/2"],
        rng: () => Math.random(),
      });
      expect(s).not.toBeNull();
      const par = [s!.a.chave, s!.b.chave].sort().join(",");
      expect(par).not.toBe("a/1,b/2");
    }
  });
});

describe("HTML de chips e botão", () => {
  it("monta faixas de chips a partir do índice e botão com alvo de toque", () => {
    const idx = indiceFake(
      [
        marca(0, "volkswagen", 100, "veiculo", "Volkswagen"),
        marca(1, "fiat", 80, "veiculo", "Fiat"),
        marca(2, "honda", 90, "veiculo", "Honda"),
        marca(3, "yamaha", 70, "veiculo", "Yamaha"),
      ],
      [
        modelo(0, 0, "gol", 50, "veiculo", "Gol"),
        modelo(1, 1, "uno", 40, "veiculo", "Uno"),
        modelo(2, 2, "cg", 60, "veiculo", "CG"),
        modelo(3, 3, "factor", 30, "veiculo", "Factor"),
      ],
    );
    const html = htmlDuelosPopulares(idx);
    expect(html).toContain('class="dsg-moderno"');
    expect(html).toContain("Duelos populares · carros");
    expect(html).toContain("Duelos populares · motos");
    expect(html).toContain("Volkswagen Gol × Fiat Uno");
    expect(html).toContain("Honda CG × Yamaha Factor");
    expect(html).toContain("#/comparar/modelos?itens=volkswagen/gol,fiat/uno");
    expect(html).toContain("dsg-chip");
    expect(html).toContain('data-grupo="carros"');
    expect(html).toContain('data-grupo="motos"');
    expect(html).not.toMatch(/Sem modelo informado/i);

    const chips = chipsDuelosPopulares(resolverDuelosPopulares(idx));
    expect(chips.length).toBe(2);

    const botao = botaoDueloAleatorio();
    expect(botao).toContain("Duelo aleatório");
    expect(botao).toContain("duelo-aleatorio");
    expect(botao).toContain("dsg-controle");
    expect(botao).toContain("data-mm-sortear-duelo");
    expect(botao).toContain("data-sortear-duelo");
    expect(botao).toContain('aria-label="Duelo aleatório"');
    expect(botaoDueloAleatorio("data-invalido!")).toBe("");
  });

  it("estado vazio do Duelo: divulgação progressiva sem Sem modelo informado", () => {
    const idx = indiceFake(
      [
        marca(0, "volkswagen", 100, "veiculo", "Volkswagen"),
        marca(1, "fiat", 80, "veiculo", "Fiat"),
        marca(2, "honda", 90, "veiculo", "Honda"),
        marca(3, "yamaha", 70, "veiculo", "Yamaha"),
        marca(4, "toyota", 60, "veiculo", "Toyota"),
      ],
      [
        modelo(0, 0, "gol", 50, "veiculo", "Gol"),
        modelo(1, 1, "uno", 40, "veiculo", "Uno"),
        modelo(2, 2, "cg", 60, "veiculo", "CG"),
        modelo(3, 3, "factor", 30, "veiculo", "Factor"),
        modelo(4, 4, "corolla", 45, "veiculo", "Corolla"),
        modelo(5, 2, "civic", 35, "veiculo", "Civic"),
      ],
    );
    const html = htmlSugestoesDueloVazio(idx);
    expect(html).toContain("Sugestões rápidas");
    expect(html).toContain("cmp-sugestoes-vazias");
    expect(html).toContain("dsg-moderno");
    expect(html).toContain("Volkswagen Gol × Fiat Uno");
    expect(html).toContain("#/comparar/modelos?itens=");
    expect(html).not.toMatch(/Sem modelo informado/i);
    expect(html).not.toContain("Duelos populares ·");
    // Com ≤3 resolvidos, tudo fica na faixa primária (sem details).
    expect((html.match(/<li>/g) ?? []).length).toBeLessThanOrEqual(
      MAX_CHIPS_DUELO_VAZIO,
    );
    expect(html).not.toContain(`<details class="dsg-mais">`);

    // Com curadoria completa (6 pares), extras sob <details>.
    const completo = htmlSugestoesDueloVazio(() => true);
    expect(completo).toContain(`<details class="dsg-mais">`);
    expect(completo).toContain(`<summary>${SUMARIO_DUELO_MAIS}</summary>`);
    expect((completo.match(/<li>/g) ?? []).length).toBeGreaterThan(
      MAX_CHIPS_DUELO_VAZIO,
    );
    expect(MAX_CHIPS_DUELO_VAZIO).toBe(3);
    expect(MAX_CHIPS_DUELO_PRIMARIOS).toBe(2);
    expect(htmlSugestoesDueloVazio(() => false)).toBe("");
  });

  it("divulgação progressiva: carros extras sob Mais carros", () => {
    const existe = (chave: string) =>
      [
        "volkswagen/gol",
        "fiat/uno",
        "toyota/corolla",
        "honda/civic",
        "fiat/strada",
        "volkswagen/saveiro",
        "honda/cg",
        "yamaha/factor",
      ].includes(chave);
    const html = htmlDuelosPopulares(existe);
    expect(html).toContain('<details class="dsg-mais" data-grupo="carros">');
    expect(html).toContain("<summary>Mais carros</summary>");
    expect(html).toContain("Volkswagen Gol × Fiat Uno");
    expect(html).toContain("Fiat Strada × Volkswagen Saveiro");
  });
});
