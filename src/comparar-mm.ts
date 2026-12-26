/**
 * Comparador de marcas e modelos: contas puras (sem DOM), usando os arquivos de "mm/".
 * Carregado só com o comparador. Estilos modernos: `comparar-mm-moderno.css`
 * + `comparar-fluxo-ux-moderno.css`.
 */

import "./comparar-mm-moderno.css";
import "./comparar-fluxo-ux-moderno.css";

import { celulaLider, lideres } from "./comparar";
import { eModeloSemInformacao, somarModelosDefinidos } from "./dados-mm";
import {
  agrupar,
  cidadesDoRanking,
  montarGeografia,
  porRegiao,
  porUf,
  somarCidades,
  REGIOES,
} from "./mm-geo";
import type { Geografia } from "./mm-geo";
import { resumirAnos, somarHistogramas } from "./mm";
import type { ArquivoMarca, IndiceMM, Modelo } from "./mm";
import type { Dados } from "./dados";

export {
  CLASSE_CMP_FLUXO_UX,
  MAX_ITENS,
  adicionarItem,
  hashCompararMM,
  hashCompararMMAtualizarItens,
  inverterOrdem,
  moverItem,
  removerItem,
} from "./comparar-mm-rotas";
import { CLASSE_CMP_FLUXO_UX } from "./comparar-mm-rotas";
import type { AbaMM } from "./comparar-mm-rotas";
export type { AbaMM };

/**
 * Classe de escopo do CSS moderno (`comparar-mm-moderno.css`).
 * Isolada de `.cmp-moderno` (Duelo) para PRs paralelos.
 */
export const CLASSE_CMP_MM_MODERNO = "cmp-mm-moderno";

/**
 * Marca (ou remove) o container da página com o escopo visual moderno
 * de marcas/modelos. Também aplica `cmp-pagina-limpa` e `cmp-fluxo-ux`
 * para o layout enxuto unificado dos fluxos de comparação.
 */
export function marcarCompararMmModerno(
  container: Element | null | undefined,
  ativo: boolean,
): void {
  if (!container?.classList) return;
  container.classList.toggle(CLASSE_CMP_MM_MODERNO, ativo);
  container.classList.toggle("cmp-pagina-limpa", ativo);
  container.classList.toggle(CLASSE_CMP_FLUXO_UX, ativo);
}

/** Exemplos prontos das abas Marcas e Modelos (slugs do índice). */
export const EXEMPLOS_COMPARAR_MM: Record<AbaMM, string[][]> = {
  marcas: [
    ["volkswagen", "fiat"],
    ["ferrari", "porsche"],
    ["honda", "yamaha"],
    ["toyota", "hyundai", "jeep"],
    ["volkswagen", "fiat", "chevrolet"],
    ["ferrari", "lamborghini", "porsche"],
  ],
  modelos: [
    ["volkswagen/gol", "fiat/uno"],
    ["toyota/corolla", "honda/civic"],
    ["honda/cg", "yamaha/factor"],
    ["volkswagen/gol", "fiat/uno", "chevrolet/onix"],
    ["porsche/911", "ferrari/458"],
  ],
};

/** Ordem das regiões de norte a sul (a agregação vem ordenada pela quantidade). */
export const ORDEM_REGIOES = [
  "Norte",
  "Nordeste",
  "Centro-Oeste",
  "Sudeste",
  "Sul",
];

export interface ItemMM {
  chave: string;
  /** "Volkswagen" ou "Volkswagen Gol". */
  nome: string;
  marcaSlug: string;
  marcaNome: string;
  /** Id do modelo (só na aba modelos). */
  modelo: number | null;
  marca: number;
  total: number;
  /** Posição no ranking nacional (1 = mais comum). */
  posicao: number;
  /** Quantos itens entram no ranking (marcas ou modelos, sem "sem informação"). */
  de: number;
}

/** Posição pelo total (1 = maior): conta quantos têm total maior. */
function posicaoEntre(lista: readonly { total: number }[], id: number): number {
  const t = lista[id]!.total;
  let n = 1;
  for (const x of lista) if (x.total > t) n++;
  return n;
}

/** Resolve as chaves da URL em itens do índice; chaves desconhecidas somem. */
export function resolverItens(
  indice: IndiceMM,
  aba: AbaMM,
  chaves: readonly string[],
): ItemMM[] {
  const out: ItemMM[] = [];
  const totalMarcas = indice.marcas.filter(
    (m) => m.grupo !== "sem_informacao",
  ).length;
  const totalModelos = indice.modelos.filter(
    (m) => m.grupo !== "sem_informacao",
  ).length;
  for (const chave of chaves) {
    if (aba === "marcas") {
      const m = indice.marcas.find((x) => x.slug === chave);
      if (!m || m.grupo === "sem_informacao") continue;
      out.push({
        chave,
        nome: m.nome,
        marcaSlug: m.slug,
        marcaNome: m.nome,
        modelo: null,
        marca: m.id,
        total: m.total,
        posicao: posicaoEntre(indice.marcas, m.id),
        de: totalMarcas,
      });
    } else {
      const [ms, mods] = chave.split("/");
      const marca = indice.marcas.find((x) => x.slug === ms);
      if (!marca) continue;
      const mo = indice.modelos.find(
        (x) => x.marca === marca.id && x.slug === mods,
      );
      if (!mo || mo.grupo === "sem_informacao") continue;
      out.push({
        chave,
        nome: marca.nome + " " + mo.nome,
        marcaSlug: marca.slug,
        marcaNome: marca.nome,
        modelo: mo.id,
        marca: marca.id,
        total: mo.total,
        posicao: posicaoEntre(indice.modelos, mo.id),
        de: totalModelos,
      });
    }
  }
  return out;
}

export interface DadosItem {
  item: ItemMM;
  /** Quantidade por posição de município. */
  porPosicao: Map<number, number>;
  importados: number;
  idadeMedia: number | null;
  /** Soma das quantidades por município. */
  somaCidades: number;
  municipios: number;
  /**
   * Quando `comModelo` na aba marcas: quantos veículos / entradas
   * `"Sem modelo informado"` foram excluídos do total.
   */
  semModeloIgnorados?: { total: number; qtd: number };
}

export interface OpcoesDadosItem {
  /**
   * Na aba marcas, exclui `"Sem modelo informado"` dos totais e da geografia
   * (`?com_modelo=1`). Exige `indice` para resolver nome/slug de cada modelo.
   */
  comModelo?: boolean;
  indice?: Pick<IndiceMM, "modelos">;
}

/**
 * Totais da marca no índice com e sem entradas `"Sem modelo informado"`.
 * Útil para o checkbox e a nota do comparador de marcas.
 */
export function totaisMarcaComModelo(
  indice: Pick<IndiceMM, "modelos">,
  marcaId: number,
): {
  total: number;
  ignorados: number;
  qtdIgnorados: number;
  senatran: number;
} {
  const modelos = indice.modelos.filter((m) => m.marca === marcaId);
  const soma = somarModelosDefinidos(modelos);
  return {
    total: soma.total,
    ignorados: soma.ignorados,
    qtdIgnorados: soma.qtdIgnorados,
    senatran: modelos.reduce((a, m) => a + m.total, 0),
  };
}

/** Modelo principal da marca (nome + total), sem `"Sem modelo informado"`. */
export interface ModeloPrincipalMM {
  nome: string;
  slug: string;
  total: number;
}

/**
 * Até `n` modelos mais comuns da marca (só índice — sem rede).
 * Sempre omite `"Sem modelo informado"` (e equivalentes cobertos por
 * {@link eModeloSemInformacao}) — listas de principais modelos / `ol.cmp-mm-top`
 * nunca exibem a entrada genérica do RENAVAM. O total oficial da marca
 * (SENATRAN) não é alterado aqui; `comModelo` só muda totais via
 * {@link dadosDoItem} / {@link totaisMarcaComModelo}. Mantido na assinatura
 * por compatibilidade de chamada.
 */
export function topModelosDaMarcaComparar(
  indice: Pick<IndiceMM, "modelos">,
  marcaId: number,
  n = 5,
  comModelo = false,
): ModeloPrincipalMM[] {
  void comModelo;
  const modelos: Modelo[] = indice.modelos.filter(
    (m) => m.marca === marcaId && m.total > 0 && !eModeloSemInformacao(m),
  );
  return modelos
    .slice()
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"))
    .slice(0, Math.max(0, n))
    .map((m) => ({ nome: m.nome, slug: m.slug, total: m.total }));
}

/** Junta os dados do arquivo da marca para um item (a marca inteira ou um modelo). */
export function dadosDoItem(
  item: ItemMM,
  arq: ArquivoMarca,
  anoRef: number,
  opcoes: OpcoesDadosItem = {},
): DadosItem {
  let modelos =
    item.modelo === null
      ? arq.modelos
      : arq.modelos.filter((m) => m.modelo === item.modelo);

  let itemOut = item;
  let semModeloIgnorados: DadosItem["semModeloIgnorados"];

  if (
    opcoes.comModelo &&
    item.modelo === null &&
    opcoes.indice &&
    modelos.length
  ) {
    const comMeta = modelos.map((m) => {
      const meta = opcoes.indice!.modelos[m.modelo]!;
      return {
        bloco: m,
        nome: meta.nome,
        slug: meta.slug,
        total: meta.total,
      };
    });
    const soma = somarModelosDefinidos(comMeta);
    modelos = comMeta
      .filter((m) => !eModeloSemInformacao(m))
      .map((m) => m.bloco);
    itemOut = { ...item, total: soma.total };
    if (soma.qtdIgnorados > 0) {
      semModeloIgnorados = { total: soma.ignorados, qtd: soma.qtdIgnorados };
    }
  }

  const porPosicao = somarCidades(modelos.map((m) => m.cidades));
  const anos = somarHistogramas(modelos.map((m) => m.anos));
  let soma = 0;
  let municipios = 0;
  for (const q of porPosicao.values()) {
    soma += q;
    if (q > 0) municipios++;
  }
  return {
    item: itemOut,
    porPosicao,
    importados: modelos.reduce((a, m) => a + m.importados, 0),
    idadeMedia: resumirAnos(anos, anoRef).idadeMedia,
    somaCidades: soma,
    municipios,
    ...(semModeloIgnorados ? { semModeloIgnorados } : {}),
  };
}

export interface ResumoMM {
  total: number;
  /** Fração da frota brasileira. */
  pctFrota: number | null;
  porMil: number | null;
  posicao: number;
  de: number;
  idadeMedia: number | null;
  /** Fração de importados. */
  pctImportados: number | null;
  municipios: number;
}

export function resumoMM(
  d: DadosItem,
  frotaBr: number,
  populacaoBr: number,
): ResumoMM {
  const total = d.item.total;
  return {
    total,
    pctFrota: frotaBr > 0 ? total / frotaBr : null,
    porMil: populacaoBr > 0 ? (total / populacaoBr) * 1000 : null,
    posicao: d.item.posicao,
    de: d.item.de,
    idadeMedia: d.idadeMedia,
    pctImportados: total > 0 ? d.importados / total : null,
    municipios: d.municipios,
  };
}

export interface LinhaRegiao {
  regiao: string;
  /** Por item: quantidade e fração da frota do próprio item. */
  valores: { qtd: number; pct: number | null }[];
}

/** Distribuição por região (ordem fixa, de norte a sul) de cada item. */
export function distribuicaoRegioes(
  geo: Geografia,
  itens: readonly DadosItem[],
): LinhaRegiao[] {
  const nomes = new Set(Object.values(REGIOES));
  const porItem = itens.map((d) => {
    const g = agrupar(geo, d.porPosicao, porRegiao(geo));
    const total = g.reduce((a, x) => a + x.qtd, 0);
    return new Map(g.map((x) => [x.chave, { qtd: x.qtd, total }]));
  });
  return ORDEM_REGIOES.filter((r) => nomes.has(r)).map((regiao) => ({
    regiao,
    valores: porItem.map((m) => {
      const v = m.get(regiao);
      return {
        qtd: v?.qtd ?? 0,
        pct: v && v.total > 0 ? v.qtd / v.total : null,
      };
    }),
  }));
}

export interface TopLugar {
  chave: string;
  nome: string;
  uf: string | null;
  qtd: number;
  /** Fração da frota do próprio item. */
  pct: number | null;
}

/** Os n estados com mais veículos do item. */
export function topEstados(
  geo: Geografia,
  d: DadosItem,
  nomesUf: Record<string, string>,
  n = 5,
): TopLugar[] {
  const total = d.somaCidades;
  return agrupar(geo, d.porPosicao, porUf(geo))
    .filter((g) => g.qtd > 0)
    .slice(0, n)
    .map((g) => ({
      chave: g.chave,
      nome: nomesUf[g.chave] ?? g.chave,
      uf: g.chave,
      qtd: g.qtd,
      pct: total > 0 ? g.qtd / total : null,
    }));
}

/** Contagem de UFs em que A ou B lidera (duelo 1×1), além da presença. */
export interface ContagemEstadosLiderados {
  a: number;
  b: number;
  empates: number;
  /** UFs com pelo menos 1 veículo de A. */
  ufsPresentesA: number;
  /** UFs com pelo menos 1 veículo de B. */
  ufsPresentesB: number;
}

/**
 * Por UF, compara a frota de A e B e conta vitórias / empates / presença.
 * Usa os mesmos `porPosicao` já carregados no duelo (sem baixar `mm/uf/*`).
 */
export function contarEstadosLiderados(
  geo: Geografia,
  a: DadosItem,
  b: DadosItem,
): ContagemEstadosLiderados {
  const mapa = (d: DadosItem) =>
    new Map(
      agrupar(geo, d.porPosicao, porUf(geo)).map((g) => [g.chave, g.qtd]),
    );
  const ga = mapa(a);
  const gb = mapa(b);
  const ufs = new Set<string>([...ga.keys(), ...gb.keys()]);
  let liderA = 0;
  let liderB = 0;
  let empates = 0;
  let presentesA = 0;
  let presentesB = 0;
  for (const uf of ufs) {
    const qa = ga.get(uf) ?? 0;
    const qb = gb.get(uf) ?? 0;
    if (qa > 0) presentesA++;
    if (qb > 0) presentesB++;
    if (qa === 0 && qb === 0) continue;
    if (qa > qb) liderA++;
    else if (qb > qa) liderB++;
    else empates++;
  }
  return {
    a: liderA,
    b: liderB,
    empates,
    ufsPresentesA: presentesA,
    ufsPresentesB: presentesB,
  };
}

/** Os n municípios com mais veículos do item. */
export function topMunicipios(geo: Geografia, d: DadosItem, n = 5): TopLugar[] {
  const total = d.somaCidades;
  return cidadesDoRanking(geo, d.porPosicao)
    .filter((c) => c.qtd > 0)
    .sort((a, b) => b.qtd - a.qtd || a.nome.localeCompare(b.nome, "pt-BR"))
    .slice(0, n)
    .map((c) => ({
      chave: c.codigo,
      nome: c.nome,
      uf: c.uf,
      qtd: c.qtd,
      pct: total > 0 ? c.qtd / total : null,
    }));
}

export function montarGeo(dados: Dados): Geografia {
  return montarGeografia(dados);
}

export { celulaLider, lideres };
