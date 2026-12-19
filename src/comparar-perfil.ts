/** Perfil da frota lado a lado nos comparadores (municípios, estados e regiões). */

import { celulaLider, gruposCombustivel, lideres, topItens } from "./comparar";
import { idadeMediaAnos, resumirAnosDim, soma } from "./dim";
import type { DimensoesMunicipio, MetaDim } from "./dim";
import { formatarDecimal, formatarInteiro, formatarMes } from "./format";
import { esc } from "./html";
import { pct } from "./municipio-mm";

export const TITULO_PERFIL = "Perfil da frota";

const pctTxt = (v: number | null) => (v === null ? "–" : pct(v, 100));

const GRUPOS_ROTULOS = [
  "Flex (álcool/gasolina)",
  "Gasolina",
  "Diesel",
  "Elétrico / híbrido",
  "Álcool",
];

const NOTA_POTENCIA =
  "Potência em cv. A cilindrada não está nos dados abertos usados aqui.";

/** Monta a tabela de uma seção: primeira coluna, corpo do `<tbody>`. */
export type EnvolverTabela = (primeiraColuna: string, linhas: string) => string;

export interface OpcoesPerfilComparacao {
  /** "cidade" (padrão), "estado" ou "regiao": muda os textos das notas. */
  lugar?: "cidade" | "estado" | "regiao";
  /** Inclui a tabela "Idade (ano de fabricação)". */
  idade?: boolean;
}

/** Valor de uma categoria de uma dimensão de um lugar (0 sem dados ou ausente). */
function qtdDim(
  d: DimensoesMunicipio | null,
  dim: string,
  slug: string,
): number {
  return d?.categorias[dim]?.get(slug) ?? 0;
}

/**
 * Categorias de uma dimensão lado a lado entre os lugares comparados.
 * `ordemOriginal`: mantém a ordem do meta (senão ordena pela soma das quantidades,
 * maior primeiro). Linhas zeradas em todos os lugares são ocultadas.
 * `base`: "dimensao" usa a soma da própria dimensão de cada lugar;
 * "frota" usa a frota total de cada lugar.
 */
function categoriasComparadas(
  meta: MetaDim,
  dim: string,
  dims: (DimensoesMunicipio | null)[],
  opcoes: {
    excluir?: string[];
    n?: number;
    ordemOriginal?: boolean;
    base?: "dimensao" | "frota";
  } = {},
): { slug: string; rotulo: string }[] {
  const excluir = opcoes.excluir ?? [];
  let cats = (meta.dimensoes[dim]?.categorias ?? []).filter(
    (c) => !excluir.includes(c.slug),
  );
  cats = cats.filter((c) => dims.some((d) => qtdDim(d, dim, c.slug) > 0));
  if (!opcoes.ordemOriginal) {
    const total = (slug: string) =>
      dims.reduce((a, d) => a + qtdDim(d, dim, slug), 0);
    cats = [...cats].sort(
      (a, b) =>
        total(b.slug) - total(a.slug) ||
        a.rotulo.localeCompare(b.rotulo, "pt-BR"),
    );
  }
  return cats.slice(0, opcoes.n ?? cats.length);
}

/**
 * HTML da seção "Perfil da frota" de um comparador: Combustível, Cor,
 * Potência, Espécie, Eixos e Restrições (e Idade, se pedido).
 * `envolverTabela` injeta o cabeçalho específico de cada página.
 */
export function htmlPerfilComparacaoLugares(
  meta: MetaDim,
  nomes: readonly string[],
  dims: (DimensoesMunicipio | null)[],
  envolverTabela: EnvolverTabela,
  opcoes: OpcoesPerfilComparacao = {},
): string {
  const lugar = opcoes.lugar ?? "cidade";
  const tabela = (titulo: string, linhas: string) =>
    envolverTabela(titulo, linhas);
  const linhaPct = (
    rotulo: string,
    vals: ({ qtd: number; pct: number | null } | undefined)[],
  ) => {
    const lid = new Set(lideres(vals.map((v) => v?.pct ?? null)));
    return (
      `<tr><th scope="row">${esc(rotulo)}</th>` +
      vals
        .map((v, i) =>
          celulaLider(
            "num",
            nomes[i]!,
            v
              ? `${pctTxt(v.pct)} <span class="cmp-tipo-qtd">${formatarInteiro(v.qtd)}</span>`
              : "–",
            lid.has(i),
          ),
        )
        .join("") +
      "</tr>"
    );
  };
  const comb = dims.map((d) => gruposCombustivel(d?.categorias.combustivel));
  const linhasComb = GRUPOS_ROTULOS.map((rotulo, g) =>
    linhaPct(
      rotulo,
      comb.map((c, k) => (dims[k] ? c[g] : undefined)),
    ),
  ).join("");
  const cores = dims.map((d) => {
    const m = d?.categorias.cor;
    if (!m) return [];
    const cats = meta.dimensoes.cor?.categorias ?? [];
    const total = [...m.values()].reduce((a, b) => a + b, 0);
    return topItens(
      cats
        .filter((c) => !["sem-informacao", "nao-identificado"].includes(c.slug))
        .map((c) => ({
          chave: c.slug,
          rotulo: c.rotulo,
          qtd: m.get(c.slug) ?? 0,
        })),
      total,
      3,
    );
  });
  const linhasCor = [0, 1, 2]
    .map(
      (k) =>
        `<tr><th scope="row">${k + 1}ª cor</th>` +
        cores
          .map((t, i) => {
            const it = t[k];
            return `<td class="cmp-top" data-rotulo="${esc(nomes[i]!)}">${
              it
                ? `${esc(it.rotulo)}<span class="cmp-top-pct">${pctTxt(it.pct)}</span>`
                : "–"
            }</td>`;
          })
          .join("") +
        "</tr>",
    )
    .join("");

  // Frota total de cada lugar: soma de uma dimensão que conta cada veículo
  // uma vez (combustível; se faltar, espécie ou potência).
  const frotaTotal = (d: DimensoesMunicipio | null): number => {
    if (!d) return 0;
    for (const dim of ["combustivel", "especie", "potencia"]) {
      const m = d.categorias[dim];
      if (m) return soma(m.values());
    }
    return 0;
  };
  const tabelaDim = (
    titulo: string,
    dim: string,
    opcoesDim: Parameters<typeof categoriasComparadas>[3] = {},
    nota = "",
  ) => {
    const cats = categoriasComparadas(meta, dim, dims, opcoesDim);
    const linhas = cats
      .map((c) =>
        linhaPct(
          c.rotulo,
          dims.map((d) => {
            const m = d?.categorias[dim];
            if (!d || !m) return undefined;
            const qtd = m.get(c.slug) ?? 0;
            const total =
              opcoesDim.base === "frota" ? frotaTotal(d) : soma(m.values());
            return { qtd, pct: total > 0 ? (qtd / total) * 100 : null };
          }),
        ),
      )
      .join("");
    return tabela(titulo, linhas) + (nota ? `<p class="nota">${nota}</p>` : "");
  };
  const espaco = `<div class="cmp-espaco"></div>`;
  const nomeLugar = lugar === "regiao" ? "região" : lugar;
  const notaRestricoes = `Um veículo pode ter mais de uma restrição. As porcentagens usam a frota de cada ${nomeLugar} como base; "Sem restrição" não é mostrada.`;
  return (
    `<section class="secao"><h3>${TITULO_PERFIL}</h3>` +
    tabela("Combustível", linhasComb) +
    espaco +
    tabela("Cor", linhasCor) +
    (opcoes.idade ? espaco + tabelaIdade(meta, nomes, dims, tabela) : "") +
    espaco +
    tabelaDim("Potência", "potencia", { ordemOriginal: true }, NOTA_POTENCIA) +
    espaco +
    tabelaDim("Espécie", "especie", { n: 10 }) +
    espaco +
    tabelaDim("Eixos", "eixos", { ordemOriginal: true }) +
    espaco +
    tabelaDim(
      "Restrições",
      "restricao",
      { excluir: ["sem-restricao"], n: 8, base: "frota" },
      notaRestricoes,
    ) +
    `<p class="nota">% da frota ${
      lugar === "estado"
        ? "do estado"
        : lugar === "regiao"
          ? "da região"
          : "da cidade"
    } e quantidade (${esc(formatarMes(meta.mes))}). Elétrico / híbrido soma todas as combinações com eletricidade. Em destaque, a maior participação.` +
    (lugar !== "cidade" ? " Fonte: SENATRAN." : "") +
    `</p></section>`
  );
}

/** Tabela "Idade (ano de fabricação)": idade média, ano mediano, ≤ 5 e > 20 anos. */
function tabelaIdade(
  meta: MetaDim,
  nomes: readonly string[],
  dims: (DimensoesMunicipio | null)[],
  tabela: (titulo: string, linhas: string) => string,
): string {
  const anoRef = Number(meta.mes.slice(0, 4));
  const anos = dims.map((d) => d?.anos.ano_fabricacao);
  const faixa = (
    m: Map<number, number> | undefined,
    teste: (idade: number) => boolean,
  ): number | null => {
    if (!m) return null;
    let n = 0;
    let t = 0;
    for (const [ano, q] of m) {
      if (ano <= 0) continue;
      t += q;
      if (teste(anoRef - ano)) n += q;
    }
    return t > 0 ? (n / t) * 100 : null;
  };
  const linha = (
    rotulo: string,
    vals: (number | null)[],
    texto: (v: number) => string,
  ) => {
    const lid = new Set(lideres(vals));
    return (
      `<tr><th scope="row">${esc(rotulo)}</th>` +
      vals
        .map((v, i) =>
          celulaLider(
            "num",
            nomes[i]!,
            v === null ? "–" : texto(v),
            lid.has(i),
          ),
        )
        .join("") +
      "</tr>"
    );
  };
  const comAno = (v: number) => `${formatarDecimal(v)} anos`;
  const linhas =
    linha(
      "Idade média",
      anos.map((m) => (m ? idadeMediaAnos(m, anoRef) : null)),
      (v) => comAno(v),
    ) +
    linha(
      "Ano mediano de fabricação",
      anos.map((m) => (m ? resumirAnosDim(m).mediana : null)),
      (v) => String(v),
    ) +
    linha(
      "Com até 5 anos",
      anos.map((m) => faixa(m, (i) => i <= 5)),
      pctTxt,
    ) +
    linha(
      "Com mais de 20 anos",
      anos.map((m) => faixa(m, (i) => i > 20)),
      pctTxt,
    );
  return (
    tabela("Idade (ano de fabricação)", linhas) +
    `<p class="nota">Idade pelo ano de fabricação, com referência em ${anoRef}. Em destaque, o maior valor.</p>`
  );
}
