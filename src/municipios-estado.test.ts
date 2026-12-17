import { describe, expect, it } from "vitest";
import {
  PASSOS_MUNICIPIOS_ESTADO,
  controlesListaMunicipiosVisiveis,
  ehOrdemMunicipiosEstado,
  fatiarMunicipiosEstado,
  filtrarMunicipiosEstado,
  filtrarMunicipiosPorUf,
  limiteInicialMunicipios,
  ordenarMunicipiosEstado,
  prepararMunicipiosEstado,
  proximoLimiteMunicipios,
  rotuloTodasUfs,
  textoContagemMunicipios,
  ufsOrdenadas,
} from "./municipios-estado";
import type { MunicipioLugar } from "./regiao-estado";

const m = (
  codigo: string,
  nome: string,
  total: number,
  populacao: number,
  uf = "SP",
  porMil: number | null = populacao > 0 ? (total / populacao) * 1000 : null,
): MunicipioLugar => ({
  codigo,
  nome,
  uf,
  total,
  populacao,
  porMil,
});

const lista: MunicipioLugar[] = [
  m("3550308", "São Paulo", 800, 1000),
  m("3509502", "Campinas", 300, 500),
  m("3518800", "Guarulhos", 400, 200),
  m("3549904", "São José dos Campos", 250, 400),
  m("3500105", "Adamantina", 50, 0), // sem população → porMil null
  m("3552205", "Sorocaba", 180, 180),
];

/** Recorte estilo região: UFs do Nordeste (amostra). */
const nordeste: MunicipioLugar[] = [
  m("2927408", "Salvador", 900, 2000, "BA"),
  m("2910800", "Feira de Santana", 200, 500, "BA"),
  m("2304400", "Fortaleza", 700, 1500, "CE"),
  m("2303709", "Caucaia", 120, 300, "CE"),
  m("2611606", "Recife", 500, 1000, "PE"),
  m("2607901", "Jaboatão dos Guararapes", 180, 400, "PE"),
  m("2800308", "Aracaju", 220, 600, "SE"),
  m("2704302", "Maceió", 300, 800, "AL"),
];

describe("filtrarMunicipiosEstado", () => {
  it("busca sem acento nem caixa", () => {
    const r = filtrarMunicipiosEstado(lista, "sao jose");
    expect(r.map((x) => x.nome)).toEqual(["São José dos Campos"]);
  });
  it("aceita acentos na consulta", () => {
    expect(filtrarMunicipiosEstado(lista, "São Paulo")).toHaveLength(1);
  });
  it("texto vazio devolve todos (cópia)", () => {
    const r = filtrarMunicipiosEstado(lista, "  ");
    expect(r).toHaveLength(lista.length);
    expect(r).not.toBe(lista);
  });
  it("casamento parcial", () => {
    expect(filtrarMunicipiosEstado(lista, "sao").map((x) => x.nome)).toEqual([
      "São Paulo",
      "São José dos Campos",
    ]);
  });
});

describe("ordenarMunicipiosEstado", () => {
  it("total decrescente (padrão)", () => {
    expect(ordenarMunicipiosEstado(lista, "total").map((x) => x.nome)).toEqual([
      "São Paulo",
      "Guarulhos",
      "Campinas",
      "São José dos Campos",
      "Sorocaba",
      "Adamantina",
    ]);
  });
  it("porMil decrescente; null no fim", () => {
    const r = ordenarMunicipiosEstado(lista, "porMil");
    expect(r[0]!.nome).toBe("Guarulhos"); // 2000 por mil
    expect(r[r.length - 1]!.nome).toBe("Adamantina");
    expect(r[r.length - 1]!.porMil).toBeNull();
  });
  it("população decrescente; zero/ausente no fim relativo", () => {
    const r = ordenarMunicipiosEstado(lista, "populacao");
    expect(r.map((x) => x.nome)).toEqual([
      "São Paulo",
      "Campinas",
      "São José dos Campos",
      "Guarulhos",
      "Sorocaba",
      "Adamantina",
    ]);
  });
  it("nome A–Z", () => {
    expect(ordenarMunicipiosEstado(lista, "nome").map((x) => x.nome)).toEqual([
      "Adamantina",
      "Campinas",
      "Guarulhos",
      "São José dos Campos",
      "São Paulo",
      "Sorocaba",
    ]);
  });
  it("crescimento opcional; null no fim", () => {
    const cresc = new Map<string, number | null>([
      ["3550308", 10],
      ["3509502", 50],
      ["3518800", null],
    ]);
    const r = ordenarMunicipiosEstado(lista, "crescimento", cresc);
    expect(r[0]!.nome).toBe("Campinas");
    expect(r[1]!.nome).toBe("São Paulo");
    expect(
      r
        .slice(2)
        .every((x) => !cresc.has(x.codigo) || cresc.get(x.codigo) === null),
    ).toBe(true);
  });
  it("não altera a lista original", () => {
    const copia = [...lista];
    ordenarMunicipiosEstado(lista, "total");
    expect(lista.map((x) => x.codigo)).toEqual(copia.map((x) => x.codigo));
  });
});

describe("prepararMunicipiosEstado", () => {
  it("filtra e ordena juntos", () => {
    const r = prepararMunicipiosEstado(lista, "sao", "total");
    expect(r.map((x) => x.nome)).toEqual(["São Paulo", "São José dos Campos"]);
  });
  it("combina filtro de UF da região + busca + ordenação", () => {
    const r = prepararMunicipiosEstado(nordeste, "feira", "total", null, "BA");
    expect(r.map((x) => x.nome)).toEqual(["Feira de Santana"]);
  });
  it("UF vazia = todos os municípios da região", () => {
    const r = prepararMunicipiosEstado(nordeste, "", "total", null, "");
    expect(r).toHaveLength(nordeste.length);
    expect(r[0]!.nome).toBe("Salvador");
  });
});

describe("filtro por UF (região)", () => {
  it("ufsOrdenadas e rotuloTodasUfs", () => {
    expect(ufsOrdenadas(["PE", "ba", "CE", "BA"])).toEqual(["BA", "CE", "PE"]);
    expect(rotuloTodasUfs(9)).toBe("Todas as UFs (9)");
  });
  it("filtra só a UF escolhida", () => {
    const r = filtrarMunicipiosPorUf(nordeste, "ce");
    expect(r.map((x) => x.nome)).toEqual(["Fortaleza", "Caucaia"]);
  });
  it("sem UF devolve cópia de todos", () => {
    const r = filtrarMunicipiosPorUf(nordeste, null);
    expect(r).toHaveLength(nordeste.length);
    expect(r).not.toBe(nordeste);
  });
  it("busca sem acento dentro da UF", () => {
    const soBa = filtrarMunicipiosPorUf(nordeste, "BA");
    expect(
      filtrarMunicipiosEstado(soBa, "salvador").map((x) => x.nome),
    ).toEqual(["Salvador"]);
  });
  it("paginação com região grande (estilo Nordeste)", () => {
    const muitos = Array.from({ length: 1794 }, (_, i) =>
      m(String(2900000 + i), `Cidade ${i}`, 1000 - (i % 50), 1000, "BA"),
    );
    const prep = prepararMunicipiosEstado(muitos, "", "porMil", null, "BA");
    expect(prep).toHaveLength(1794);
    expect(limiteInicialMunicipios(prep.length)).toBe(25);
    expect(proximoLimiteMunicipios(25, prep.length)).toBe(75);
    expect(proximoLimiteMunicipios(75, prep.length)).toBe(150);
    expect(proximoLimiteMunicipios(150, prep.length)).toBe(1794);
    expect(fatiarMunicipiosEstado(prep, 25)).toHaveLength(25);
  });
});

describe("paginação", () => {
  it("passos 25 → 75 → 150 → todos", () => {
    expect(PASSOS_MUNICIPIOS_ESTADO).toEqual([25, 75, 150]);
    expect(limiteInicialMunicipios(645)).toBe(25);
    expect(proximoLimiteMunicipios(25, 645)).toBe(75);
    expect(proximoLimiteMunicipios(75, 645)).toBe(150);
    expect(proximoLimiteMunicipios(150, 645)).toBe(645);
    expect(proximoLimiteMunicipios(645, 645)).toBeNull();
  });
  it("não passa do total filtrado", () => {
    expect(proximoLimiteMunicipios(25, 40)).toBe(40);
    expect(limiteInicialMunicipios(10)).toBe(10);
    expect(fatiarMunicipiosEstado(lista, 2)).toHaveLength(2);
  });
  it("texto da contagem", () => {
    expect(textoContagemMunicipios(25, 645)).toBe(
      "Mostrando 25 de 645 municípios",
    );
    expect(textoContagemMunicipios(1, 1)).toBe("Mostrando 1 de 1 município");
  });
});

describe("UF com um município (DF)", () => {
  it("esconde busca e Mostrar mais", () => {
    expect(controlesListaMunicipiosVisiveis(1)).toEqual({
      busca: false,
      mostrarMais: false,
    });
    expect(controlesListaMunicipiosVisiveis(645)).toEqual({
      busca: true,
      mostrarMais: true,
    });
    expect(limiteInicialMunicipios(1)).toBe(1);
  });
});

describe("ehOrdemMunicipiosEstado", () => {
  it("reconhece ordens da UI", () => {
    expect(ehOrdemMunicipiosEstado("total")).toBe(true);
    expect(ehOrdemMunicipiosEstado("nome")).toBe(true);
    expect(ehOrdemMunicipiosEstado("xyz")).toBe(false);
  });
});
