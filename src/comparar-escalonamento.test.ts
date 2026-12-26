import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { hashComparar } from "./comparar";
import {
  htmlAtalhoEscalonamento,
  linkCompararCapitaisDosEstados,
  linkCompararEstadosDosMunicipios,
  linkCompararEstadosLideresDasRegioes,
  linkCompararMarcasDosModelos,
  linkCompararModelosLideresDasMarcas,
  linkCompararRegioesDosEstados,
} from "./comparar-escalonamento";
import {
  hashCompararEstados,
  hashCompararMM,
  hashCompararRegioes,
} from "./comparar-mm-rotas";
import { topModelosDaMarcaComparar } from "./comparar-mm";
import { eModeloSemInformacao, NOME_SEM_MODELO_INFORMADO } from "./dados-mm";
import type { Municipios } from "./dados";
import { decodificarIndice } from "./mm";

const json = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const municipios = json<Municipios>("municipios.json");
const indice = decodificarIndice(json("mm/indice.json"));

function marcaPorSlug(slug: string) {
  const m = indice.marcas.find((x) => x.slug === slug);
  if (!m) throw new Error(`marca ${slug}`);
  return { marca: m.id, marcaSlug: m.slug, marcaNome: m.nome };
}

describe("linkCompararEstadosDosMunicipios", () => {
  it("retorna null com menos de 2 municípios", () => {
    expect(linkCompararEstadosDosMunicipios([])).toBeNull();
    expect(linkCompararEstadosDosMunicipios([{ uf: "SP" }])).toBeNull();
  });

  it("retorna null quando todos são da mesma UF", () => {
    expect(
      linkCompararEstadosDosMunicipios([{ uf: "SP" }, { uf: "SP" }]),
    ).toBeNull();
    expect(
      linkCompararEstadosDosMunicipios([
        { uf: "sp" },
        { uf: "SP" },
        { uf: "Sp" },
      ]),
    ).toBeNull();
  });

  it("com 2 municípios de UFs distintas aponta para os estados", () => {
    const r = linkCompararEstadosDosMunicipios([{ uf: "SP" }, { uf: "RJ" }]);
    expect(r).toEqual({
      href: hashCompararEstados(["SP", "RJ"]),
      rotulo: "Comparar os estados (SP × RJ)",
    });
    expect(r!.href).toBe("#/comparar/estados?itens=SP,RJ");
  });

  it("com 3 municípios de 3 UFs distintas preserva a ordem", () => {
    const r = linkCompararEstadosDosMunicipios([
      { uf: "mg" },
      { uf: "SP" },
      { uf: "rj" },
    ]);
    expect(r).toEqual({
      href: hashCompararEstados(["MG", "SP", "RJ"]),
      rotulo: "Comparar os estados (MG × SP × RJ)",
    });
  });

  it("deduplica UFs preservando a ordem (2 de SP + 1 do RJ → SP × RJ)", () => {
    const r = linkCompararEstadosDosMunicipios([
      { uf: "SP" },
      { uf: "SP" },
      { uf: "RJ" },
    ]);
    expect(r).toEqual({
      href: hashCompararEstados(["SP", "RJ"]),
      rotulo: "Comparar os estados (SP × RJ)",
    });
  });

  it("deduplica com a UF repetida no meio", () => {
    const r = linkCompararEstadosDosMunicipios([
      { uf: "RJ" },
      { uf: "SP" },
      { uf: "RJ" },
    ]);
    expect(r!.rotulo).toBe("Comparar os estados (RJ × SP)");
    expect(r!.href).toBe(hashCompararEstados(["RJ", "SP"]));
  });
});

describe("linkCompararRegioesDosEstados", () => {
  it("retorna null com menos de 2 estados", () => {
    expect(linkCompararRegioesDosEstados([])).toBeNull();
    expect(linkCompararRegioesDosEstados([{ uf: "SP" }])).toBeNull();
  });

  it("retorna null quando todos são da mesma região", () => {
    expect(
      linkCompararRegioesDosEstados([{ uf: "SP" }, { uf: "RJ" }]),
    ).toBeNull();
    expect(
      linkCompararRegioesDosEstados([{ uf: "SP" }, { uf: "MG" }, { uf: "ES" }]),
    ).toBeNull();
    expect(
      linkCompararRegioesDosEstados([{ uf: "PR" }, { uf: "SC" }, { uf: "RS" }]),
    ).toBeNull();
  });

  it("com 2 estados de regiões distintas aponta para as regiões", () => {
    const r = linkCompararRegioesDosEstados([{ uf: "SP" }, { uf: "PR" }]);
    expect(r).toEqual({
      href: hashCompararRegioes(["sudeste", "sul"]),
      rotulo: "Comparar as regiões (Sudeste × Sul)",
    });
    expect(r!.href).toBe("#/comparar/regioes?itens=sudeste,sul");
  });

  it("com 3 estados de 3 regiões distintas preserva a ordem", () => {
    const r = linkCompararRegioesDosEstados([
      { uf: "BA" },
      { uf: "SP" },
      { uf: "AM" },
    ]);
    expect(r).toEqual({
      href: hashCompararRegioes(["nordeste", "sudeste", "norte"]),
      rotulo: "Comparar as regiões (Nordeste × Sudeste × Norte)",
    });
  });

  it("deduplica regiões preservando a ordem (2 do Sudeste + 1 do Sul)", () => {
    const r = linkCompararRegioesDosEstados([
      { uf: "SP" },
      { uf: "RJ" },
      { uf: "PR" },
    ]);
    expect(r).toEqual({
      href: hashCompararRegioes(["sudeste", "sul"]),
      rotulo: "Comparar as regiões (Sudeste × Sul)",
    });
  });

  it("aceita UF em minúsculas", () => {
    const r = linkCompararRegioesDosEstados([{ uf: "sc" }, { uf: "go" }]);
    expect(r!.rotulo).toBe("Comparar as regiões (Sul × Centro-Oeste)");
    expect(r!.href).toBe(hashCompararRegioes(["sul", "centro-oeste"]));
  });
});

describe("linkCompararMarcasDosModelos", () => {
  it("retorna null com menos de 2 modelos", () => {
    expect(linkCompararMarcasDosModelos([])).toBeNull();
    expect(
      linkCompararMarcasDosModelos([{ marcaSlug: "fiat", marcaNome: "Fiat" }]),
    ).toBeNull();
  });

  it("retorna null quando todos são da mesma marca", () => {
    expect(
      linkCompararMarcasDosModelos([
        { marcaSlug: "fiat", marcaNome: "Fiat" },
        { marcaSlug: "fiat", marcaNome: "Fiat" },
      ]),
    ).toBeNull();
    expect(
      linkCompararMarcasDosModelos([
        { marcaSlug: "volkswagen", marcaNome: "Volkswagen" },
        { marcaSlug: "volkswagen", marcaNome: "Volkswagen" },
        { marcaSlug: "volkswagen", marcaNome: "Volkswagen" },
      ]),
    ).toBeNull();
  });

  it("com 2 modelos de marcas distintas aponta para as marcas", () => {
    const r = linkCompararMarcasDosModelos([
      { marcaSlug: "fiat", marcaNome: "Fiat" },
      { marcaSlug: "volkswagen", marcaNome: "Volkswagen" },
    ]);
    expect(r).toEqual({
      href: hashCompararMM("marcas", ["fiat", "volkswagen"]),
      rotulo: "Comparar as marcas (Fiat × Volkswagen)",
    });
    expect(r!.href).toBe("#/comparar/marcas?itens=fiat,volkswagen");
  });

  it("com 3 modelos de 3 marcas distintas preserva a ordem", () => {
    const r = linkCompararMarcasDosModelos([
      { marcaSlug: "ford", marcaNome: "Ford" },
      { marcaSlug: "fiat", marcaNome: "Fiat" },
      { marcaSlug: "chevrolet", marcaNome: "Chevrolet" },
    ]);
    expect(r).toEqual({
      href: hashCompararMM("marcas", ["ford", "fiat", "chevrolet"]),
      rotulo: "Comparar as marcas (Ford × Fiat × Chevrolet)",
    });
  });

  it("deduplica marcas preservando a ordem (2 Fiat + 1 VW → Fiat × Volkswagen)", () => {
    const r = linkCompararMarcasDosModelos([
      { marcaSlug: "fiat", marcaNome: "Fiat" },
      { marcaSlug: "fiat", marcaNome: "Fiat" },
      { marcaSlug: "volkswagen", marcaNome: "Volkswagen" },
    ]);
    expect(r).toEqual({
      href: hashCompararMM("marcas", ["fiat", "volkswagen"]),
      rotulo: "Comparar as marcas (Fiat × Volkswagen)",
    });
  });

  it("preserva ?com_modelo=1 quando ativo", () => {
    const sem = linkCompararMarcasDosModelos([
      { marcaSlug: "fiat", marcaNome: "Fiat" },
      { marcaSlug: "volkswagen", marcaNome: "Volkswagen" },
    ]);
    expect(sem!.href).toBe("#/comparar/marcas?itens=fiat,volkswagen");
    expect(sem!.href).not.toContain("com_modelo");

    const com = linkCompararMarcasDosModelos(
      [
        { marcaSlug: "fiat", marcaNome: "Fiat" },
        { marcaSlug: "volkswagen", marcaNome: "Volkswagen" },
      ],
      { comModelo: true },
    );
    expect(com!.href).toBe(
      hashCompararMM("marcas", ["fiat", "volkswagen"], { comModelo: true }),
    );
    expect(com!.href).toBe(
      "#/comparar/marcas?itens=fiat,volkswagen&com_modelo=1",
    );
    expect(com!.rotulo).toBe("Comparar as marcas (Fiat × Volkswagen)");
  });

  it("não acrescenta com_modelo quando a opção é falsa ou omitida", () => {
    const a = linkCompararMarcasDosModelos(
      [
        { marcaSlug: "fiat", marcaNome: "Fiat" },
        { marcaSlug: "ford", marcaNome: "Ford" },
      ],
      { comModelo: false },
    );
    expect(a!.href).toBe("#/comparar/marcas?itens=fiat,ford");
  });
});

describe("linkCompararCapitaisDosEstados", () => {
  it("retorna null com menos de 2 estados", () => {
    expect(linkCompararCapitaisDosEstados([], municipios)).toBeNull();
    expect(
      linkCompararCapitaisDosEstados([{ uf: "SP" }], municipios),
    ).toBeNull();
  });

  it("com 2 estados aponta para as capitais no comparador de cidades", () => {
    const r = linkCompararCapitaisDosEstados(
      [{ uf: "SP" }, { uf: "RJ" }],
      municipios,
    );
    expect(r).toEqual({
      href: hashComparar(["3550308", "3304557"]),
      rotulo: "Comparar as capitais (São Paulo × Rio de Janeiro)",
    });
    expect(r!.href).toBe("#/comparar?cidades=3550308,3304557");
  });

  it("com 3 estados preserva a ordem das capitais", () => {
    const r = linkCompararCapitaisDosEstados(
      [{ uf: "mg" }, { uf: "SP" }, { uf: "ba" }],
      municipios,
    );
    expect(r).toEqual({
      href: hashComparar(["3106200", "3550308", "2927408"]),
      rotulo: "Comparar as capitais (Belo Horizonte × São Paulo × Salvador)",
    });
  });

  it("deduplica UFs preservando a ordem", () => {
    const r = linkCompararCapitaisDosEstados(
      [{ uf: "SP" }, { uf: "SP" }, { uf: "RJ" }],
      municipios,
    );
    expect(r).toEqual({
      href: hashComparar(["3550308", "3304557"]),
      rotulo: "Comparar as capitais (São Paulo × Rio de Janeiro)",
    });
  });

  it("omite UF sem capital no dataset e só linka com ≥ 2 capitais", () => {
    const incompleto: Municipios = {
      "3550308": municipios["3550308"]!,
      // Rio de Janeiro (3304557) ausente — fixture incompleta
    };
    expect(
      linkCompararCapitaisDosEstados([{ uf: "SP" }, { uf: "RJ" }], incompleto),
    ).toBeNull();

    const soUma: Municipios = {
      "3550308": municipios["3550308"]!,
      "3304557": municipios["3304557"]!,
    };
    // XX não está em CAPITAIS → omitida; SP e RJ bastam
    const r = linkCompararCapitaisDosEstados(
      [{ uf: "SP" }, { uf: "XX" }, { uf: "RJ" }],
      soUma,
    );
    expect(r!.rotulo).toBe("Comparar as capitais (São Paulo × Rio de Janeiro)");
    expect(r!.href).toBe(hashComparar(["3550308", "3304557"]));
  });

  it("retorna null quando só resta 1 capital resolvida", () => {
    const soSp: Municipios = { "3550308": municipios["3550308"]! };
    expect(
      linkCompararCapitaisDosEstados(
        [{ uf: "SP" }, { uf: "RJ" }, { uf: "PR" }],
        soSp,
      ),
    ).toBeNull();
  });
});

describe("linkCompararModelosLideresDasMarcas", () => {
  it("retorna null com menos de 2 marcas", () => {
    expect(linkCompararModelosLideresDasMarcas([], indice)).toBeNull();
    expect(
      linkCompararModelosLideresDasMarcas([marcaPorSlug("fiat")], indice),
    ).toBeNull();
  });

  it("retorna null quando todas as marcas são a mesma", () => {
    const fiat = marcaPorSlug("fiat");
    expect(
      linkCompararModelosLideresDasMarcas([fiat, fiat], indice),
    ).toBeNull();
  });

  it("com 2 marcas aponta para os modelos líderes reais", () => {
    const fiat = marcaPorSlug("fiat");
    const vw = marcaPorSlug("volkswagen");
    const liderFiat = topModelosDaMarcaComparar(
      indice,
      fiat.marca,
      1,
      true,
    )[0]!;
    const liderVw = topModelosDaMarcaComparar(indice, vw.marca, 1, true)[0]!;
    expect(eModeloSemInformacao(liderFiat)).toBe(false);
    expect(eModeloSemInformacao(liderVw)).toBe(false);

    const r = linkCompararModelosLideresDasMarcas([fiat, vw], indice);
    expect(r).toEqual({
      href: hashCompararMM("modelos", [
        `fiat/${liderFiat.slug}`,
        `volkswagen/${liderVw.slug}`,
      ]),
      rotulo: `Comparar modelos líderes (${liderFiat.nome} × ${liderVw.nome})`,
    });
    expect(r!.href).toBe(
      `#/comparar/modelos?itens=fiat/${liderFiat.slug},volkswagen/${liderVw.slug}`,
    );
    expect(r!.href).not.toContain("com_modelo");
  });

  it("com 3 marcas preserva a ordem dos líderes", () => {
    const ford = marcaPorSlug("ford");
    const fiat = marcaPorSlug("fiat");
    const chevy = marcaPorSlug("chevrolet");
    const lFord = topModelosDaMarcaComparar(indice, ford.marca, 1, true)[0]!;
    const lFiat = topModelosDaMarcaComparar(indice, fiat.marca, 1, true)[0]!;
    const lChevy = topModelosDaMarcaComparar(indice, chevy.marca, 1, true)[0]!;

    const r = linkCompararModelosLideresDasMarcas([ford, fiat, chevy], indice);
    expect(r).toEqual({
      href: hashCompararMM("modelos", [
        `ford/${lFord.slug}`,
        `fiat/${lFiat.slug}`,
        `chevrolet/${lChevy.slug}`,
      ]),
      rotulo: `Comparar modelos líderes (${lFord.nome} × ${lFiat.nome} × ${lChevy.nome})`,
    });
  });

  it('sempre exclui "Sem modelo informado" ao escolher o líder', () => {
    const bugatti = marcaPorSlug("bugatti");
    const porsche = marcaPorSlug("porsche");
    const lider = topModelosDaMarcaComparar(
      indice,
      bugatti.marca,
      1,
      false,
    )[0]!;
    expect(lider.nome).not.toBe(NOME_SEM_MODELO_INFORMADO);
    expect(lider.nome).toBe("Chiron");
    expect(eModeloSemInformacao(lider)).toBe(false);

    const r = linkCompararModelosLideresDasMarcas([bugatti, porsche], indice);
    expect(r).not.toBeNull();
    expect(r!.rotulo).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(r!.href).toContain("bugatti/chiron");
    expect(r!.href).toMatch(/porsche\//);
    expect(eModeloSemInformacao({ nome: "Chiron", slug: "chiron" })).toBe(
      false,
    );
  });

  it("preserva ?com_modelo=1 quando ativo", () => {
    const fiat = marcaPorSlug("fiat");
    const vw = marcaPorSlug("volkswagen");
    const liderFiat = topModelosDaMarcaComparar(
      indice,
      fiat.marca,
      1,
      true,
    )[0]!;
    const liderVw = topModelosDaMarcaComparar(indice, vw.marca, 1, true)[0]!;

    const sem = linkCompararModelosLideresDasMarcas([fiat, vw], indice);
    expect(sem!.href).not.toContain("com_modelo");

    const com = linkCompararModelosLideresDasMarcas([fiat, vw], indice, {
      comModelo: true,
    });
    expect(com!.href).toBe(
      `#/comparar/modelos?itens=fiat/${liderFiat.slug},volkswagen/${liderVw.slug}&com_modelo=1`,
    );
    expect(com!.rotulo).toBe(sem!.rotulo);
  });

  it("não acrescenta com_modelo quando a opção é falsa ou omitida", () => {
    const a = linkCompararModelosLideresDasMarcas(
      [marcaPorSlug("fiat"), marcaPorSlug("ford")],
      indice,
      { comModelo: false },
    );
    expect(a!.href).not.toContain("com_modelo");
  });

  it("omite marca sem modelo real e só linka com ≥ 2 líderes", () => {
    const soGenerico = {
      modelos: [
        {
          id: 0,
          marca: 1,
          nome: NOME_SEM_MODELO_INFORMADO,
          slug: "sem-modelo-informado",
          grupo: "sem_informacao" as const,
          total: 10,
        },
        {
          id: 1,
          marca: 2,
          nome: "Uno",
          slug: "uno",
          grupo: "veiculo" as const,
          total: 100,
        },
        {
          id: 2,
          marca: 3,
          nome: "Gol",
          slug: "gol",
          grupo: "veiculo" as const,
          total: 90,
        },
      ],
    };
    // marca 1 só tem Sem modelo → omitida; 2 e 3 bastam
    const r = linkCompararModelosLideresDasMarcas(
      [
        { marca: 1, marcaSlug: "fantasma" },
        { marca: 2, marcaSlug: "fiat" },
        { marca: 3, marcaSlug: "volkswagen" },
      ],
      soGenerico,
    );
    expect(r).toEqual({
      href: hashCompararMM("modelos", ["fiat/uno", "volkswagen/gol"]),
      rotulo: "Comparar modelos líderes (Uno × Gol)",
    });

    expect(
      linkCompararModelosLideresDasMarcas(
        [
          { marca: 1, marcaSlug: "fantasma" },
          { marca: 2, marcaSlug: "fiat" },
        ],
        soGenerico,
      ),
    ).toBeNull();
  });
});

describe("linkCompararEstadosLideresDasRegioes", () => {
  it("retorna null com menos de 2 regiões", () => {
    expect(linkCompararEstadosLideresDasRegioes([], [])).toBeNull();
    expect(
      linkCompararEstadosLideresDasRegioes(
        [{ slug: "sudeste" }],
        [
          { uf: "SP", total: 100 },
          { uf: "MG", total: 50 },
        ],
      ),
    ).toBeNull();
  });

  it("retorna null quando o agregado de estados está vazio", () => {
    expect(
      linkCompararEstadosLideresDasRegioes(
        [{ slug: "sudeste" }, { slug: "sul" }],
        [],
      ),
    ).toBeNull();
  });

  it("retorna null quando só resta 1 UF líder resolvida", () => {
    // Só UFs do Sudeste no agregado → Sul sem líder → 1 UF.
    expect(
      linkCompararEstadosLideresDasRegioes(
        [{ slug: "sudeste" }, { slug: "sul" }],
        [
          { uf: "SP", total: 100 },
          { uf: "MG", total: 40 },
        ],
      ),
    ).toBeNull();
  });

  it("escolhe a UF de maior frota em cada região (2 regiões)", () => {
    const r = linkCompararEstadosLideresDasRegioes(
      [{ slug: "sudeste" }, { slug: "sul" }],
      [
        { uf: "SP", total: 100 },
        { uf: "MG", total: 200 }, // líder do Sudeste
        { uf: "RJ", total: 80 },
        { uf: "PR", total: 50 },
        { uf: "RS", total: 90 }, // líder do Sul
        { uf: "SC", total: 70 },
      ],
    );
    expect(r).toEqual({
      href: hashCompararEstados(["MG", "RS"]),
      rotulo: "Comparar estados líderes (MG × RS)",
    });
    expect(r!.href).toBe("#/comparar/estados?itens=MG,RS");
  });

  it("com 3 regiões preserva a ordem e o líder de cada uma", () => {
    const r = linkCompararEstadosLideresDasRegioes(
      [{ slug: "nordeste" }, { slug: "sudeste" }, { slug: "sul" }],
      [
        { uf: "BA", total: 60 },
        { uf: "CE", total: 90 }, // líder Nordeste
        { uf: "PE", total: 40 },
        { uf: "SP", total: 300 }, // líder Sudeste
        { uf: "MG", total: 100 },
        { uf: "PR", total: 120 }, // líder Sul
        { uf: "RS", total: 110 },
      ],
    );
    expect(r).toEqual({
      href: hashCompararEstados(["CE", "SP", "PR"]),
      rotulo: "Comparar estados líderes (CE × SP × PR)",
    });
  });

  it("deduplica slugs de região e aceita maiúsculas/minúsculas na UF", () => {
    const r = linkCompararEstadosLideresDasRegioes(
      [{ slug: "Sudeste" }, { slug: "sudeste" }, { slug: "sul" }],
      [
        { uf: "sp", total: 10 },
        { uf: "pr", total: 5 },
        { uf: "rs", total: 8 },
      ],
    );
    expect(r).toEqual({
      href: hashCompararEstados(["SP", "RS"]),
      rotulo: "Comparar estados líderes (SP × RS)",
    });
  });

  it("soma totais do mesmo UF quando o agregado vem de municípios", () => {
    const r = linkCompararEstadosLideresDasRegioes(
      [{ slug: "sudeste" }, { slug: "sul" }],
      [
        { uf: "SP", total: 40 },
        { uf: "SP", total: 60 }, // 100
        { uf: "MG", total: 90 },
        { uf: "PR", total: 30 },
        { uf: "PR", total: 25 }, // 55 — líder Sul
        { uf: "RS", total: 50 },
      ],
    );
    expect(r!.rotulo).toBe("Comparar estados líderes (SP × PR)");
    expect(r!.href).toBe(hashCompararEstados(["SP", "PR"]));
  });

  it("omite região sem UF no agregado e só linka com ≥ 2 líderes", () => {
    const r = linkCompararEstadosLideresDasRegioes(
      [{ slug: "norte" }, { slug: "sudeste" }, { slug: "sul" }],
      [
        // Norte ausente
        { uf: "SP", total: 100 },
        { uf: "PR", total: 50 },
      ],
    );
    expect(r).toEqual({
      href: hashCompararEstados(["SP", "PR"]),
      rotulo: "Comparar estados líderes (SP × PR)",
    });
  });
});

describe("htmlAtalhoEscalonamento", () => {
  it("retorna string vazia quando não há link", () => {
    expect(htmlAtalhoEscalonamento(null)).toBe("");
  });

  it("monta a âncora discreta da barra de ações com escape", () => {
    const html = htmlAtalhoEscalonamento({
      href: '#/comparar/estados?itens=SP,RJ&x="y"',
      rotulo: "Comparar os estados (SP × RJ) <x>",
    });
    expect(html).toBe(
      '<a class="cmp-escalonar cmp-ux-escalonar" href="#/comparar/estados?itens=SP,RJ&amp;x=&quot;y&quot;">Comparar os estados (SP × RJ) &lt;x&gt;</a>',
    );
  });

  it("renderiza o HTML do atalho de capitais", () => {
    const link = linkCompararCapitaisDosEstados(
      [{ uf: "SP" }, { uf: "RJ" }],
      municipios,
    );
    const html = htmlAtalhoEscalonamento(link);
    expect(html).toContain('class="cmp-escalonar cmp-ux-escalonar"');
    expect(html).toContain("Comparar as capitais (São Paulo × Rio de Janeiro)");
    expect(html).toContain('href="#/comparar?cidades=3550308,3304557"');
  });

  it("renderiza o HTML do atalho de modelos líderes", () => {
    const link = linkCompararModelosLideresDasMarcas(
      [marcaPorSlug("fiat"), marcaPorSlug("volkswagen")],
      indice,
      { comModelo: true },
    );
    const html = htmlAtalhoEscalonamento(link);
    expect(html).toContain('class="cmp-escalonar cmp-ux-escalonar"');
    expect(html).toContain("Comparar modelos líderes");
    expect(html).toContain("com_modelo=1");
    expect(html).toContain("#/comparar/modelos?itens=");
  });

  it("renderiza o HTML do atalho de estados líderes das regiões", () => {
    const link = linkCompararEstadosLideresDasRegioes(
      [{ slug: "sudeste" }, { slug: "sul" }],
      [
        { uf: "SP", total: 100 },
        { uf: "PR", total: 50 },
      ],
    );
    const html = htmlAtalhoEscalonamento(link);
    expect(html).toContain('class="cmp-escalonar cmp-ux-escalonar"');
    expect(html).toContain("Comparar estados líderes (SP × PR)");
    expect(html).toContain('href="#/comparar/estados?itens=SP,PR"');
  });
});
