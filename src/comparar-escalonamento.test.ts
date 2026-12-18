import { describe, expect, it } from "vitest";
import {
  htmlAtalhoEscalonamento,
  linkCompararEstadosDosMunicipios,
  linkCompararMarcasDosModelos,
  linkCompararRegioesDosEstados,
} from "./comparar-escalonamento";
import {
  hashCompararEstados,
  hashCompararMM,
  hashCompararRegioes,
} from "./comparar-mm-rotas";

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
    const r = linkCompararEstadosDosMunicipios([
      { uf: "SP" },
      { uf: "RJ" },
    ]);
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
      linkCompararRegioesDosEstados([
        { uf: "SP" },
        { uf: "MG" },
        { uf: "ES" },
      ]),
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
      linkCompararMarcasDosModelos([
        { marcaSlug: "fiat", marcaNome: "Fiat" },
      ]),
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

describe("htmlAtalhoEscalonamento", () => {
  it("retorna string vazia quando não há link", () => {
    expect(htmlAtalhoEscalonamento(null)).toBe("");
  });

  it("monta o trecho discreto da barra de ações com escape", () => {
    const html = htmlAtalhoEscalonamento({
      href: '#/comparar/estados?itens=SP,RJ&x="y"',
      rotulo: 'Comparar os estados (SP × RJ) <x>',
    });
    expect(html.startsWith(" · ")).toBe(true);
    expect(html).toContain('class="cmp-escalonar"');
    expect(html).toContain('href="#/comparar/estados?itens=SP,RJ&amp;x=&quot;y&quot;"');
    expect(html).toContain("Comparar os estados (SP × RJ) &lt;x&gt;");
  });
});
