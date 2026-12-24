/**
 * Filtro rápido de cidade/UF na seção de cidades da página de marca.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  PLACEHOLDER_BUSCA_CIDADES_MARCA,
  TEXTO_VAZIO_BUSCA_CIDADES_MARCA,
  cidadeCorrespondeBuscaCidadeUf,
  filtrarCidadesMarca,
  htmlBuscaCidadesMarca,
  htmlLinhaResultadoBuscaCidadeMarca,
  htmlResultadoBuscaCidadesMarca,
  normalizarBuscaCidadeUf,
  type CidadeBuscaMarca,
} from "./marca-cidades-busca";
import { ranquearCidadesMmComPosicaoOficial } from "./mm-enriquecido";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const CIDADES: CidadeBuscaMarca[] = [
  {
    codigo: "3550308",
    nome: "São Paulo",
    uf: "SP",
    qtd: 120,
    posicaoOficial: 1,
  },
  {
    codigo: "4106902",
    nome: "Curitiba",
    uf: "PR",
    qtd: 80,
    posicaoOficial: 2,
  },
  {
    codigo: "4208203",
    nome: "Balneário Camboriú",
    uf: "SC",
    qtd: 40,
    posicaoOficial: 3,
  },
  {
    codigo: "4205407",
    nome: "Florianópolis",
    uf: "SC",
    qtd: 35,
    posicaoOficial: 4,
  },
  {
    codigo: "3304557",
    nome: "Rio de Janeiro",
    uf: "RJ",
    qtd: 30,
    posicaoOficial: 5,
  },
];

describe("normalizarBuscaCidadeUf", () => {
  it("remove vírgulas, acentos e caixa", () => {
    expect(normalizarBuscaCidadeUf("Curitiba, SP")).toBe("curitiba sp");
    expect(normalizarBuscaCidadeUf("Balneário Camboriú")).toBe(
      "balneario camboriu",
    );
    expect(normalizarBuscaCidadeUf("  São  Paulo  ")).toBe("sao paulo");
  });
});

describe("filtrarCidadesMarca", () => {
  it("filtra por nome da cidade sem acentos", () => {
    expect(
      filtrarCidadesMarca(CIDADES, "sao paulo").map((c) => c.nome),
    ).toEqual(["São Paulo"]);
    expect(
      filtrarCidadesMarca(CIDADES, "BALNEARIO CAMBORIU").map((c) => c.codigo),
    ).toEqual(["4208203"]);
    expect(filtrarCidadesMarca(CIDADES, "Curítiba").map((c) => c.nome)).toEqual(
      ["Curitiba"],
    );
  });

  it("filtra por UF", () => {
    expect(filtrarCidadesMarca(CIDADES, "SC").map((c) => c.nome)).toEqual([
      "Balneário Camboriú",
      "Florianópolis",
    ]);
    expect(filtrarCidadesMarca(CIDADES, "pr").map((c) => c.nome)).toEqual([
      "Curitiba",
    ]);
  });

  it("aceita combinação cidade + UF (com ou sem vírgula)", () => {
    expect(
      filtrarCidadesMarca(CIDADES, "Curitiba, SP").map((c) => c.nome),
    ).toEqual([]);
    expect(
      filtrarCidadesMarca(CIDADES, "Curitiba, PR").map((c) => c.nome),
    ).toEqual(["Curitiba"]);
    expect(
      filtrarCidadesMarca(CIDADES, "balneario camboriu sc").map((c) => c.nome),
    ).toEqual(["Balneário Camboriú"]);
    expect(cidadeCorrespondeBuscaCidadeUf(CIDADES[1]!, "Curitiba PR")).toBe(
      true,
    );
  });

  it("preserva ranking (posição oficial) ao filtrar", () => {
    const ranqueadas = ranquearCidadesMmComPosicaoOficial(
      CIDADES.map(({ codigo, nome, uf, qtd }) => ({
        codigo,
        nome,
        uf,
        qtd,
      })),
    );
    const filtradas = filtrarCidadesMarca(ranqueadas, "SC");
    expect(filtradas.map((c) => [c.nome, c.posicaoOficial])).toEqual([
      ["Balneário Camboriú", 3],
      ["Florianópolis", 4],
    ]);
    // Ordem de entrada preservada; não renumerar.
    expect(filtradas[0]!.posicaoOficial).toBe(3);
  });

  it("estado vazio quando nada corresponde", () => {
    expect(filtrarCidadesMarca(CIDADES, "xyzzy")).toEqual([]);
    expect(filtrarCidadesMarca(CIDADES, "Curitiba SC")).toEqual([]);
    const html = htmlResultadoBuscaCidadesMarca([], "xyzzy");
    expect(html).toContain(TEXTO_VAZIO_BUSCA_CIDADES_MARCA);
    expect(html).toContain("data-mm-cidades-busca-vazio");
  });

  it("texto vazio devolve cópia rasa de todas", () => {
    const out = filtrarCidadesMarca(CIDADES, "  ");
    expect(out.map((c) => c.codigo)).toEqual(CIDADES.map((c) => c.codigo));
    expect(out).not.toBe(CIDADES);
    expect(htmlResultadoBuscaCidadesMarca(CIDADES, "")).toBe("");
  });
});

describe("htmlBuscaCidadesMarca / resultado", () => {
  it("usa placeholder com exemplo Curitiba, SP e botão Limpar", () => {
    expect(PLACEHOLDER_BUSCA_CIDADES_MARCA).toContain("Curitiba, SP");
    const vazio = htmlBuscaCidadesMarca();
    expect(vazio).toContain(`placeholder="${PLACEHOLDER_BUSCA_CIDADES_MARCA}"`);
    expect(vazio).toContain('type="search"');
    expect(vazio).toContain("data-mm-cidades-busca-secao-limpar");
    expect(vazio).toContain(" hidden>");
    const preenchido = htmlBuscaCidadesMarca({ valor: "curitiba" });
    expect(preenchido).toContain('value="curitiba"');
    expect(preenchido).not.toContain(" hidden>");
  });

  it("renderiza total, #rank e link #/municipio/:cod", () => {
    const linha = htmlLinhaResultadoBuscaCidadeMarca(CIDADES[2]!);
    expect(linha).toContain("#3");
    expect(linha).toContain("#/municipio/4208203");
    expect(linha).toContain("Balneário Camboriú");
    expect(linha).toContain("SC");
    expect(linha).toContain("40");
    const painel = htmlResultadoBuscaCidadesMarca(
      filtrarCidadesMarca(CIDADES, "curitiba"),
      "curitiba",
      { totalLista: CIDADES.length },
    );
    expect(painel).toContain("#2");
    expect(painel).toContain("#/municipio/4106902");
    expect(painel).toContain("posição mantida no ranking completo");
  });
});

describe("integração na página de marca", () => {
  it("pagina-mm e CSS ligam a busca da seção (print incluso)", () => {
    const pagina = ler("./pagina-mm.ts");
    const css = ler("./marca-modelo-detalhe-moderno.css");
    expect(pagina).toContain('from "./marca-cidades-busca"');
    expect(pagina).toContain("htmlBuscaCidadesMarca");
    expect(pagina).toContain("data-mm-cidades-busca-secao");
    expect(pagina).toContain("filtrarCidadesMarca");
    expect(css).toContain(".mm-cidades-busca-secao");
    expect(css).toContain("[data-mm-cidades-busca-painel]");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mm-cidades-busca-secao[\s\S]*?display:\s*none\s*!important/,
    );
    expect(css).toContain("max-width: min(64rem, 100%)");
    expect(css).toContain('html[data-tema="escuro"]');
  });

  it("placeholder alinhado em htmlFiltroRapidoBuscaCidadesMM", () => {
    const geo = ler("./mm-geo.ts");
    expect(geo).toContain(PLACEHOLDER_BUSCA_CIDADES_MARCA);
  });
});
