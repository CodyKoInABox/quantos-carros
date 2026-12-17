import { describe, expect, it } from "vitest";
import {
  encontrarCidadesSemelhantes,
  renderizarCidadesSemelhantes,
  temPopulacaoValida,
  type MunicipioPorte,
} from "./cidades-semelhantes";

function mun(
  codigo: string,
  nome: string,
  uf: string,
  pop: number,
  total: number,
): MunicipioPorte {
  return { codigo, nome, uf, pop, total };
}

describe("temPopulacaoValida", () => {
  it("exige população finita e positiva", () => {
    expect(temPopulacaoValida(1)).toBe(true);
    expect(temPopulacaoValida(0)).toBe(false);
    expect(temPopulacaoValida(-3)).toBe(false);
    expect(temPopulacaoValida(Number.NaN)).toBe(false);
  });
});

describe("encontrarCidadesSemelhantes", () => {
  const atual = mun("4106902", "Curitiba", "PR", 1_800_000, 1_000_000);

  it("ordena pela menor diferença absoluta de população e exclui a atual", () => {
    const peers = encontrarCidadesSemelhantes(atual, [
      atual,
      mun("1302603", "Manaus", "AM", 1_790_000, 500_000),
      mun("2611606", "Recife", "PE", 1_500_000, 600_000),
      mun("5208707", "Goiânia", "GO", 1_820_000, 700_000),
      mun("4314902", "Porto Alegre", "RS", 1_400_000, 800_000),
      mun("3550308", "São Paulo", "SP", 12_000_000, 9_000_000),
    ]);
    // |10k|, |20k|, |300k|, |400k|, |10.2M|
    expect(peers.map((p) => p.codigo)).toEqual([
      "1302603",
      "5208707",
      "2611606",
      "4314902",
      "3550308",
    ]);
    expect(peers.every((p) => p.codigo !== atual.codigo)).toBe(true);
  });

  it("desempata por maior frota total e depois por código IBGE crescente", () => {
    const peers = encontrarCidadesSemelhantes(
      mun("1000000", "Atual", "SP", 100_000, 50_000),
      [
        mun("1000003", "C", "SP", 110_000, 40_000),
        mun("1000001", "A", "SP", 110_000, 80_000),
        mun("1000002", "B", "SP", 110_000, 80_000),
      ],
      3,
    );
    // mesma |diff|; maior total primeiro; empate de total → código crescente
    expect(peers.map((p) => p.codigo)).toEqual([
      "1000001",
      "1000002",
      "1000003",
    ]);
  });

  it("exclui candidatos sem população válida", () => {
    const peers = encontrarCidadesSemelhantes(atual, [
      mun("1302603", "Manaus", "AM", 1_790_000, 500_000),
      mun("9999999", "Sem pop", "XX", 0, 9_999_999),
      mun("9999998", "Negativa", "XX", -1, 9_999_999),
    ]);
    expect(peers.map((p) => p.codigo)).toEqual(["1302603"]);
  });

  it("retorna [] quando o município atual não tem população válida", () => {
    expect(
      encontrarCidadesSemelhantes(mun("1", "X", "SP", 0, 100), [
        mun("2", "Y", "SP", 50_000, 10),
      ]),
    ).toEqual([]);
    expect(
      encontrarCidadesSemelhantes(mun("1", "X", "SP", -5, 100), [
        mun("2", "Y", "SP", 50_000, 10),
      ]),
    ).toEqual([]);
  });

  it("respeita o limite customizado (padrão 5)", () => {
    const pool = Array.from({ length: 8 }, (_, i) =>
      mun(String(1000000 + i), `C${i}`, "SP", 100_000 + i * 1_000, 10_000 + i),
    );
    const atualLocal = mun("2000000", "Atual", "SP", 100_000, 10_000);
    expect(encontrarCidadesSemelhantes(atualLocal, pool)).toHaveLength(5);
    expect(encontrarCidadesSemelhantes(atualLocal, pool, 2)).toHaveLength(2);
    expect(encontrarCidadesSemelhantes(atualLocal, pool, 0)).toEqual([]);
  });

  it("calcula porMil e diffPorMil quando ambas têm população", () => {
    const peers = encontrarCidadesSemelhantes(
      mun("1", "Atual", "SP", 100_000, 50_000), // 500 / 1000
      [mun("2", "Peer", "RJ", 101_000, 60_600)], // 600 / 1000
    );
    expect(peers).toHaveLength(1);
    expect(peers[0]!.porMil).toBeCloseTo(600);
    expect(peers[0]!.diffPorMil).toBeCloseTo(100);
  });
});

describe("renderizarCidadesSemelhantes", () => {
  const peers = encontrarCidadesSemelhantes(
    mun("4106902", "Curitiba", "PR", 1_800_000, 1_000_000),
    [
      mun("1302603", "Manaus", "AM", 1_790_000, 500_000),
      mun("5208707", "Goiânia", "GO", 1_820_000, 700_000),
      mun("2611606", "Recife", "PE", 1_500_000, 600_000),
    ],
  );

  it("retorna vazio sem peers", () => {
    expect(renderizarCidadesSemelhantes("4106902", [])).toBe("");
  });

  it("escapa HTML em nome e gera URLs canônicas de município e comparar", () => {
    const html = renderizarCidadesSemelhantes(
      "4106902",
      [
        {
          codigo: "1302603",
          nome: `Manaus <script>alert("x")</script>`,
          uf: "AM",
          pop: 1_790_000,
          total: 500_000,
          porMil: 279.3,
          diffPorMil: -276.3,
        },
      ],
      { anoPopulacao: 2024 },
    );
    expect(html).toContain("Cidades de porte semelhante");
    expect(html).toContain(
      "Manaus &lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;",
    );
    expect(html).not.toContain("<script>alert");
    expect(html).toContain(
      'href="#/municipio/1302603-manaus-script-alert-x-script"',
    );
    expect(html).toContain('href="#/comparar?cidades=4106902,1302603"');
    expect(html).toContain(">Comparar</a>");
    expect(html).not.toContain("Comparar top 3");
  });

  it("inclui Comparar top 3 com a atual e as 2 mais próximas", () => {
    const html = renderizarCidadesSemelhantes("4106902", peers, {
      anoPopulacao: 2024,
    });
    expect(html).toContain("Comparar top 3");
    expect(html).toContain('href="#/comparar?cidades=4106902,1302603,5208707"');
    expect(html).toContain("#/comparar?cidades=4106902,1302603");
    expect(html).toContain("#/comparar?cidades=4106902,5208707");
  });
});
