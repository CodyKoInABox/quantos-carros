/**
 * Sorteio contextual da listagem principal de `#/exclusivos`.
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  CATALOGO_EXCLUSIVOS,
  filtrarModelosExclusivos,
  montarExclusivos,
  modeloGenerico,
  topModelosExclusivos,
  type ModeloParaSorteioExclusivos,
} from "./exclusivos";
import {
  botaoSortearExclusivoListagem,
  chaveSorteioExclusivoListagem,
  poolSorteioExclusivoListagem,
  rotuloBotaoSortearExclusivoListagem,
  sortearExclusivoListagem,
  tituloBotaoSortearExclusivoListagem,
} from "./exclusivos-sorteio";
import { decodificarIndice } from "./mm";
import type { IndiceMM } from "./mm";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const indice: IndiceMM = decodificarIndice(
  ler<Parameters<typeof decodificarIndice>[0]>("mm/indice.json"),
);

const modelo = (
  parcial: Partial<ModeloParaSorteioExclusivos> &
    Pick<
      ModeloParaSorteioExclusivos,
      "marcaSlug" | "modeloSlug" | "modeloNome"
    >,
): ModeloParaSorteioExclusivos => ({
  total: parcial.total ?? 10,
  ...parcial,
});

describe("rótulos do botão Sortear exclusivo", () => {
  it("reflete a aba ativa (carros vs motos)", () => {
    expect(rotuloBotaoSortearExclusivoListagem("carros")).toBe(
      "Sortear carro exclusivo",
    );
    expect(rotuloBotaoSortearExclusivoListagem("motos")).toBe(
      "Sortear moto exclusiva",
    );
    expect(tituloBotaoSortearExclusivoListagem("carros")).toContain(
      "sem misturar motos",
    );
    expect(tituloBotaoSortearExclusivoListagem("motos")).toContain(
      "sem misturar carros",
    );
  });

  it("HTML com classe, data-attr, aria e disabled quando vazio", () => {
    const carros = botaoSortearExclusivoListagem("carros", 3);
    expect(carros).toContain("exc-sortear-exclusivo");
    expect(carros).toContain("exc-ctrl-sortear");
    expect(carros).toContain("data-exc-sortear");
    expect(carros).toContain(">Sortear carro exclusivo</button>");
    expect(carros).toContain(
      'aria-label="Abrir um carro exclusivo aleatório deste recorte (sem misturar motos)"',
    );
    expect(carros).not.toContain(" disabled");

    const motos = botaoSortearExclusivoListagem("motos", 2);
    expect(motos).toContain(">Sortear moto exclusiva</button>");
    expect(motos).not.toContain("Sortear carro exclusivo");

    const vazio = botaoSortearExclusivoListagem("carros", 0);
    expect(vazio).toContain(" disabled");
    expect(vazio).toContain("Sortear carro exclusivo");

    expect(botaoSortearExclusivoListagem("carros", 1, "onclick=x")).toBe("");
  });
});

describe("poolSorteioExclusivoListagem / Sem modelo informado", () => {
  it("exclui Sem modelo informado e usa filtro antes do fallback da aba", () => {
    const generico = modelo({
      marcaSlug: "ferrari",
      modeloSlug: "sem-modelo-informado",
      modeloNome: "Sem modelo informado",
      total: 900,
    });
    const real = modelo({
      marcaSlug: "ferrari",
      modeloSlug: "488-gtb",
      modeloNome: "488 GTB",
      total: 100,
    });
    const outro = modelo({
      marcaSlug: "lamborghini",
      modeloSlug: "huracan",
      modeloNome: "Huracán",
      total: 80,
    });

    const soGenerico = poolSorteioExclusivoListagem([generico], [generico]);
    expect(soGenerico).toEqual([]);

    const poolFiltro = poolSorteioExclusivoListagem([real], [real, outro]);
    expect(poolFiltro).toHaveLength(1);
    expect(chaveSorteioExclusivoListagem(poolFiltro[0]!)).toBe(
      "ferrari/488-gtb",
    );

    const fallback = poolSorteioExclusivoListagem(
      [generico],
      [generico, real, outro],
    );
    expect(fallback.map(chaveSorteioExclusivoListagem).sort()).toEqual([
      "ferrari/488-gtb",
      "lamborghini/huracan",
    ]);
    expect(
      fallback.every(
        (m) => !modeloGenerico({ nome: m.modeloNome, slug: m.modeloSlug }),
      ),
    ).toBe(true);
  });
});

describe("sortearExclusivoListagem", () => {
  const a = modelo({
    marcaSlug: "a",
    modeloSlug: "x",
    modeloNome: "X",
  });
  const b = modelo({
    marcaSlug: "b",
    modeloSlug: "y",
    modeloNome: "Y",
  });
  const c = modelo({
    marcaSlug: "c",
    modeloSlug: "z",
    modeloNome: "Z",
  });
  const sem = modelo({
    marcaSlug: "a",
    modeloSlug: "sem-modelo-informado",
    modeloNome: "Sem modelo informado",
    total: 999,
  });

  it("retorna null / desabilita quando não há elegíveis", () => {
    expect(sortearExclusivoListagem([])).toBeNull();
    expect(sortearExclusivoListagem([sem], [sem])).toBeNull();
    expect(botaoSortearExclusivoListagem("motos", 0)).toContain(" disabled");
  });

  it("é determinístico com rng e evita repetir o último com ≥ 2 elegíveis", () => {
    expect(
      sortearExclusivoListagem([a, b, c], [a, b, c], { rng: () => 0 }),
    ).toBe("#/modelo/a/x");
    expect(
      sortearExclusivoListagem([a, b, c], [a, b, c], { rng: () => 0.5 }),
    ).toBe("#/modelo/b/y");
    expect(
      sortearExclusivoListagem([a, b, c], [a, b, c], { rng: () => 0.9999 }),
    ).toBe("#/modelo/c/z");
    expect(
      sortearExclusivoListagem([a, b, c], [a, b, c], { rng: () => 1 }),
    ).toBe("#/modelo/c/z");
    expect(
      sortearExclusivoListagem([a, b, c], [a, b, c], { rng: () => -0.5 }),
    ).toBe("#/modelo/a/x");

    for (let i = 0; i < 40; i++) {
      const hash = sortearExclusivoListagem([a, b, c], [a, b, c], {
        excluirChave: "a/x",
      });
      expect(hash).not.toBe("#/modelo/a/x");
      expect(["#/modelo/b/y", "#/modelo/c/z"]).toContain(hash);
    }

    // Com 1 elegível, pode repetir o último.
    expect(
      sortearExclusivoListagem([a], [a], {
        excluirChave: "a/x",
        rng: () => 0,
      }),
    ).toBe("#/modelo/a/x");
  });

  it("respeita o filtro ativo e cai na aba quando o filtro zera", () => {
    expect(sortearExclusivoListagem([b], [a, b, c], { rng: () => 0 })).toBe(
      "#/modelo/b/y",
    );
    expect(sortearExclusivoListagem([sem], [a, b], { rng: () => 0 })).toBe(
      "#/modelo/a/x",
    );
  });
});

describe("separação carros vs motos no índice real", () => {
  const slugsMotos = () =>
    new Set(
      CATALOGO_EXCLUSIVOS.find((c) => c.id === "motos-exclusivas")!.marcas.map(
        (m) => m.slug,
      ),
    );

  it("sorteio na aba carros nunca devolve moto e vice-versa", () => {
    const motosSlugs = slugsMotos();
    const carros = montarExclusivos(indice, "todas").marcas;
    const motos = montarExclusivos(indice, "motos-exclusivas").marcas;
    const modelosCarros = topModelosExclusivos(
      indice,
      carros,
      Infinity,
      false,
    ).itens;
    const modelosMotos = topModelosExclusivos(
      indice,
      motos,
      Infinity,
      false,
    ).itens;

    expect(modelosCarros.length).toBeGreaterThan(0);
    expect(modelosMotos.length).toBeGreaterThan(0);

    for (let i = 0; i < 25; i++) {
      const hCarro = sortearExclusivoListagem(modelosCarros)!;
      expect(hCarro).toMatch(/^#\/modelo\//);
      const slugCarro = hCarro.slice("#/modelo/".length).split("/")[0]!;
      expect(motosSlugs.has(slugCarro), slugCarro).toBe(false);

      const hMoto = sortearExclusivoListagem(modelosMotos)!;
      const slugMoto = hMoto.slice("#/modelo/".length).split("/")[0]!;
      expect(motosSlugs.has(slugMoto), slugMoto).toBe(true);
    }
  });

  it("filtro de busca restringe o pool (com fallback da aba)", () => {
    const carros = montarExclusivos(indice, "todas").marcas;
    const todos = topModelosExclusivos(indice, carros, Infinity, false).itens;
    const filtrados = filtrarModelosExclusivos(todos, "xyzzy-inexistente-qc");
    expect(filtrados).toHaveLength(0);

    const hashFallback = sortearExclusivoListagem(filtrados, todos, {
      rng: () => 0,
    });
    expect(hashFallback).toMatch(/^#\/modelo\//);

    const um = filtrarModelosExclusivos(todos, todos[0]!.modeloNome);
    expect(um.length).toBeGreaterThan(0);
    const pool = poolSorteioExclusivoListagem(um, todos);
    expect(
      pool.every((m) => um.some((u) => u.modeloSlug === m.modeloSlug)),
    ).toBe(true);
  });
});

describe("wiring na página e CSS (mobile / print / contraste)", () => {
  it("pagina-exclusivos usa o botão contextual e o módulo de sorteio", () => {
    const pagina = readFileSync(join(raiz, "src/pagina-exclusivos.ts"), "utf8");
    expect(pagina).toContain("botaoSortearExclusivoListagem");
    expect(pagina).toContain("sortearExclusivoListagem");
    expect(pagina).toContain("data-exc-sortear");
    expect(pagina).toContain("exclusivos-sorteio");
    expect(pagina).not.toMatch(/data-exc-aleatoria[\s\S]*Marca aleatória/);
  });

  it("CSS: alvo ≥44px, disabled AA, oculto em @media print, sem overflow 360px", () => {
    const css = readFileSync(
      join(raiz, "src/exclusivos-controles-moderno.css"),
      "utf8",
    );
    const mod = readFileSync(join(raiz, "src/exclusivos-sorteio.ts"), "utf8");
    expect(mod).toContain('import "./exclusivos-controles-moderno.css"');
    expect(css).toMatch(/\.exc-sortear-exclusivo/);
    expect(css).toMatch(/\.exc-ctrl-sortear/);
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(
      /\.exc-sortear-exclusivo[\s\S]*?:disabled|\.exc-ctrl-sortear:disabled/,
    );
    expect(css).toMatch(/@media print[\s\S]*\[data-exc-sorteios\]/);
    expect(css).toMatch(
      /@media\s*\(max-width:\s*360px\)[\s\S]*\.exc-sortear-exclusivo/,
    );
  });
});
