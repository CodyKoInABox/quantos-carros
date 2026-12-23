import { describe, expect, it } from "vitest";
import {
  camadaDoTipo,
  htmlStatusCamadaAtiva,
  tituloDaLegenda,
  valoresPorPosicao,
} from "./camada";

const tipos = [
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
  { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
];

describe("camada", () => {
  it("nomeia tipos", () => {
    const t = camadaDoTipo(tipos, "TOTAL", new Map());
    expect([t.nome, t.titulo]).toEqual([
      "Veículos (total)",
      "Total de veículos",
    ]);
    expect(camadaDoTipo(tipos, "AUTOMOVEL", new Map()).nome).toBe("Automóvel");
  });

  it("monta o título da legenda por métrica", () => {
    const c = {
      nome: "Chevrolet Onix",
      titulo: "Chevrolet Onix",
      base: new Map(),
      pagina: null,
    };
    expect(tituloDaLegenda(c, "total")).toBe("Chevrolet Onix");
    expect(tituloDaLegenda(c, "por1000")).toBe(
      "Chevrolet Onix por 1.000 habitantes",
    );
    expect(tituloDaLegenda(c, "pct")).toBe("Chevrolet Onix (% da frota)");
    expect(
      tituloDaLegenda(camadaDoTipo(tipos, "MOTOCICLETA", new Map()), "pct"),
    ).toBe("Motocicleta (% da frota)");
    expect(
      tituloDaLegenda(camadaDoTipo(tipos, "AUTOMOVEL", new Map()), "pct"),
    ).toBe("Automóvel (% da frota)");
  });

  it("preenche com zero os municípios sem o veículo", () => {
    const v = valoresPorPosicao(
      { codigos: ["1", "2", "3"] },
      new Map([[1, 7]]),
    );
    expect([...v]).toEqual([
      ["1", 0],
      ["2", 7],
      ["3", 0],
    ]);
  });

  it("monta status da camada ativa com ações acessíveis", () => {
    const html = htmlStatusCamadaAtiva({
      nome: "Automóvel",
      pagina: null,
    });
    expect(html).toContain('class="dim-mapa-status filtro-ativo"');
    expect(html).toContain('role="status"');
    expect(html).toContain("Mostrando <strong>Automóvel</strong>");
    expect(html).toContain("Limpar filtro");
  });
});
