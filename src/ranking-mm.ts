/**
 * Ranking explorável de marcas e modelos (#/ranking e #/ranking/<uf>): estado da URL,
 * ordenação, filtros, CSV e comparação do top 3 (sem DOM).
 *
 * Idade média, importados e nº de municípios no Brasil vêm dos arquivos de marca
 * (`mm/marcas/*.json`), carregados só quando uma dessas ordens é escolhida.
 * Os arquivos de UF (`mm/uf/<UF>.json`) só têm quantidades por modelo, então no
 * estado só a ordem por quantidade está disponível.
 */

import { normalizar } from "./busca";
import { hashCompararMM } from "./comparar-mm-rotas";
import { BOM_UTF8, escaparCelulaCsv as campoCsv } from "./csv";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
  eSemModeloInformado,
} from "./dados-mm";
import {
  buscarCatalogoExclusivo,
  tipoExclusivoDaCategoria,
  type TipoExclusivo,
} from "./exclusivos";
import { carregarMarca, resumirAnos, somarHistogramas } from "./mm";
import type { Histograma, IndiceMM } from "./mm";

export type TipoRankingMM = "marcas" | "modelos";
export type OrdemRankingMM =
  | "mais-comuns"
  | "mais-novos"
  | "mais-antigos"
  | "mais-importados"
  | "mais-espalhados";

export interface InfoOrdemMM {
  chave: OrdemRankingMM;
  rotulo: string;
  /** Precisa dos detalhes dos arquivos de marca (só no Brasil). */
  detalhes: boolean;
}

export const ORDENS_MM: readonly InfoOrdemMM[] = [
  {
    chave: "mais-comuns",
    rotulo: "Mais comuns (total de veículos)",
    detalhes: false,
  },
  {
    chave: "mais-novos",
    rotulo: "Mais novos (menor idade média)",
    detalhes: true,
  },
  {
    chave: "mais-antigos",
    rotulo: "Mais antigos (maior idade média)",
    detalhes: true,
  },
  {
    chave: "mais-importados",
    rotulo: "Mais importados (% importados)",
    detalhes: true,
  },
  {
    chave: "mais-espalhados",
    rotulo: "Mais espalhados (nº de municípios)",
    detalhes: true,
  },
];

export const MINIMOS_MM: readonly { valor: number; rotulo: string }[] = [
  { valor: 0, rotulo: "Todos" },
  { valor: 1000, rotulo: "≥ 1.000 veículos" },
  { valor: 10000, rotulo: "≥ 10.000 veículos" },
  { valor: 50000, rotulo: "≥ 50.000 veículos" },
];

/** Frota mínima aplicada sozinha nas ordens por idade/importados, se o usuário não escolheu uma. */
export const MINIMO_AUTOMATICO = 10000;

export const PASSOS_MM: readonly number[] = [50, 100, 200];

export interface EstadoRankingMM {
  /** null: visão padrão (as duas tabelas de sempre). */
  tipo: TipoRankingMM | null;
  ordem: OrdemRankingMM;
  /** Frota mínima; null = não escolhida (pode virar o mínimo automático). */
  min: number | null;
  q: string;
  /**
   * Filtro de exclusivos: `false` = off; `"carros"` / `"motos"` = só aquele
   * grupo. `?exclusivas=1` (legado) equivale a `"carros"`.
   */
  exclusivas: false | TipoExclusivo;
  /**
   * Na aba Modelos, ignora entradas `"Sem modelo informado"` (`?com_modelo=1`).
   * Desligado por padrão (total oficial SENATRAN).
   */
  comModelo: boolean;
}

export const ESTADO_MM_PADRAO: EstadoRankingMM = {
  tipo: null,
  ordem: "mais-comuns",
  min: null,
  q: "",
  exclusivas: false,
  comModelo: false,
};

/** Lê `?exclusivas=` → `false` | `"carros"` | `"motos"`. `1` = carros. */
export function lerFiltroExclusivasMM(
  valor: string | null,
): false | TipoExclusivo {
  if (valor === "1" || valor === "carros") return "carros";
  if (valor === "motos") return "motos";
  return false;
}

/** Escreve o valor de query: carros → `"1"` (legado); motos → `"motos"`. */
export function valorQueryExclusivasMM(
  exclusivas: false | TipoExclusivo,
): string | null {
  if (exclusivas === "carros") return "1";
  if (exclusivas === "motos") return "motos";
  return null;
}

/** Sufixo de arquivo/CSV/PNG: `exclusivas` (carros) ou `exclusivas-motos`. */
export function sufixoArquivoExclusivasMM(
  exclusivas: false | TipoExclusivo,
): string | null {
  if (exclusivas === "carros") return "exclusivas";
  if (exclusivas === "motos") return "exclusivas-motos";
  return null;
}

/** Texto curto no resumo/cartão: `"só carros exclusivos"` / `"só motos exclusivas"`. */
export function rotuloFiltroExclusivasMM(
  exclusivas: false | TipoExclusivo,
): string | null {
  if (exclusivas === "carros") return "só carros exclusivos";
  if (exclusivas === "motos") return "só motos exclusivas";
  return null;
}

/** Preset de um clique no ranking explorável de marcas e modelos. */
export interface PresetRankingMM {
  id: string;
  rotulo: string;
  tipo: TipoRankingMM;
  ordem: OrdemRankingMM;
  /** Piso mínimo de veículos (deve pertencer a `MINIMOS_MM`). */
  minimo: number;
}

/**
 * Combinações curadas de tipo/ordem/mínimo.
 * Puros — sem DOM; a UI só lê a lista e chama `presetRankingMMAtivo` /
 * `aplicarPresetRankingMM`. Em UF, só presets sem detalhes (ver
 * `presetsRankingMMDisponiveis`).
 */
export const PRESETS_RANKING_MM: readonly PresetRankingMM[] = [
  {
    id: "marcas-comuns",
    rotulo: "Marcas mais comuns",
    tipo: "marcas",
    ordem: "mais-comuns",
    minimo: 0,
  },
  {
    id: "modelos-comuns",
    rotulo: "Modelos mais comuns",
    tipo: "modelos",
    ordem: "mais-comuns",
    minimo: 0,
  },
  {
    id: "modelos-novos",
    rotulo: "Modelos mais novos",
    tipo: "modelos",
    ordem: "mais-novos",
    minimo: MINIMO_AUTOMATICO,
  },
  {
    id: "modelos-antigos",
    rotulo: "Modelos mais antigos",
    tipo: "modelos",
    ordem: "mais-antigos",
    minimo: MINIMO_AUTOMATICO,
  },
  {
    id: "modelos-importados",
    rotulo: "Modelos mais importados",
    tipo: "modelos",
    ordem: "mais-importados",
    minimo: MINIMO_AUTOMATICO,
  },
  {
    id: "modelos-espalhados",
    rotulo: "Modelos mais espalhados",
    tipo: "modelos",
    ordem: "mais-espalhados",
    minimo: 0,
  },
];

function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/** UF do ranking de marcas e modelos ("SP"), null para o Brasil; undefined se não é a rota. */
export function ufDaRotaRankingMM(hash: string): string | null | undefined {
  const m = /^#\/rankings?(?:\/([a-z]{2}))?\/?$/i.exec(partesHash(hash)[0]);
  if (!m) return undefined;
  return m[1] ? m[1].toUpperCase() : null;
}

export function infoOrdemMM(chave: OrdemRankingMM): InfoOrdemMM {
  return ORDENS_MM.find((o) => o.chave === chave)!;
}

/** Ordens disponíveis: no estado, só "mais comuns". */
export function ordensDisponiveis(uf: string | null): readonly InfoOrdemMM[] {
  return uf ? ORDENS_MM.filter((o) => !o.detalhes) : ORDENS_MM;
}

/** Presets disponíveis: no estado, só os que não precisam de detalhes. */
export function presetsRankingMMDisponiveis(
  uf: string | null,
): readonly PresetRankingMM[] {
  const ordens = new Set(ordensDisponiveis(uf).map((o) => o.chave));
  return PRESETS_RANKING_MM.filter((p) => ordens.has(p.ordem));
}

/**
 * Id do preset disponível para `uf` cujo `tipo` e `ordem` casam com o estado,
 * ou `null` se a combinação for customizada. Ignora `min` e `q`.
 */
export function presetRankingMMAtivo(
  estado: EstadoRankingMM,
  uf: string | null,
): string | null {
  for (const p of presetsRankingMMDisponiveis(uf)) {
    if (p.tipo === estado.tipo && p.ordem === estado.ordem) return p.id;
  }
  return null;
}

/**
 * Aplica o preset mantendo a busca (`q`). Define `tipo`, `ordem` e `min`
 * (`minimo` do preset). A restrição de UF fica em `presetsRankingMMDisponiveis`
 * (a UI só oferece os disponíveis).
 */
export function aplicarPresetRankingMM(
  estado: EstadoRankingMM,
  preset: PresetRankingMM,
): EstadoRankingMM {
  return {
    ...estado,
    tipo: preset.tipo,
    ordem: preset.ordem,
    min: preset.minimo,
  };
}

/** Lê o estado do hash; valores inválidos voltam ao padrão. Não aplica o mínimo automático. */
export function lerEstadoRankingMM(hash: string): EstadoRankingMM {
  const e: EstadoRankingMM = { ...ESTADO_MM_PADRAO };
  const uf = ufDaRotaRankingMM(hash);
  if (uf === undefined) return e;
  const p = new URLSearchParams(partesHash(hash)[1]);
  const tipo = p.get("tipo");
  if (tipo === "marcas" || tipo === "modelos") e.tipo = tipo;
  const ordem = p.get("ordem");
  if (ordem && ordensDisponiveis(uf).some((o) => o.chave === ordem))
    e.ordem = ordem as OrdemRankingMM;
  const min = p.get("min");
  if (min !== null && MINIMOS_MM.some((m) => m.valor === Number(min)))
    e.min = Number(min);
  e.exclusivas = lerFiltroExclusivasMM(p.get("exclusivas"));
  e.comModelo = p.get("com_modelo") === "1";
  const outros =
    e.ordem !== "mais-comuns" ||
    e.min !== null ||
    e.exclusivas !== false ||
    e.comModelo ||
    (p.get("q") ?? "") !== "";
  if (e.tipo === null && (tipo === "marcas" || tipo === "modelos" || outros))
    e.tipo = "modelos";
  if (e.tipo !== null) e.q = (p.get("q") ?? "").trim().slice(0, 80);
  return e;
}

/** Frota mínima efetiva (aplica ≥ 10.000 nas ordens por idade e por importados sem escolha). */
export function minimoEfetivo(e: EstadoRankingMM): number {
  if (e.min !== null) return e.min;
  // Exclusivas raramente passam de 10 mil — não aplicar o piso automático.
  if (e.exclusivas) return 0;
  if (
    e.ordem === "mais-novos" ||
    e.ordem === "mais-antigos" ||
    e.ordem === "mais-importados"
  )
    return MINIMO_AUTOMATICO;
  return 0;
}

export function minimoAutomaticoAplicado(e: EstadoRankingMM): boolean {
  return e.min === null && minimoEfetivo(e) > 0;
}

/** Hash do ranking; só escreve o que difere do padrão. */
export function hashRankingMM(uf: string | null, e: EstadoRankingMM): string {
  const base = uf ? "#/ranking/" + uf.toLowerCase() : "#/ranking";
  if (e.tipo === null) return base;
  const p = new URLSearchParams();
  p.set("tipo", e.tipo);
  if (
    e.ordem !== "mais-comuns" &&
    ordensDisponiveis(uf).some((o) => o.chave === e.ordem)
  )
    p.set("ordem", e.ordem);
  if (e.min !== null) p.set("min", String(e.min));
  const exc = valorQueryExclusivasMM(e.exclusivas);
  if (exc) p.set("exclusivas", exc);
  if (e.comModelo && e.tipo === "modelos") p.set("com_modelo", "1");
  if (e.q.trim()) p.set("q", e.q.trim());
  return base + "?" + p.toString().replace(/\+/g, "%20");
}

/**
 * Item de modelo cuja chave aponta para `"Sem modelo informado"`.
 * Só faz sentido na aba `modelos` (chave `marca/slug`).
 */
export function itemRankingSemModeloInformado(
  tipo: TipoRankingMM,
  item: Pick<ItemRankingMM, "chave" | "nome">,
): boolean {
  if (tipo !== "modelos") return false;
  const i = item.chave.lastIndexOf("/");
  const slug = (i < 0 ? item.chave : item.chave.slice(i + 1))
    .trim()
    .toLowerCase();
  if (!slug || slug === SLUG_SEM_MODELO_INFORMADO) return true;
  return (
    eSemModeloInformado(item.nome) ||
    item.nome.endsWith(" " + NOME_SEM_MODELO_INFORMADO)
  );
}

export interface ItemRankingMM {
  id: number;
  nome: string;
  /** Chave no comparador: slug da marca ou "marca/modelo". */
  chave: string;
  qtd: number;
}

/** Slug da marca: a própria `chave` (marcas) ou o prefixo antes de `/` (modelos). */
export function slugMarcaDoItem(
  tipo: TipoRankingMM,
  item: Pick<ItemRankingMM, "chave">,
): string {
  if (tipo === "marcas") return item.chave;
  const i = item.chave.indexOf("/");
  return i < 0 ? item.chave : item.chave.slice(0, i);
}

export interface DetalheMM {
  /** Idade média em anos; null quando não informada. */
  idade: number | null;
  importados: number;
  municipios: number;
}

export interface DetalhesMM {
  marcas: (DetalheMM | undefined)[];
  modelos: (DetalheMM | undefined)[];
}

export interface LinhaRankingMM extends ItemRankingMM {
  pos: number;
  detalhe: DetalheMM | null;
  /** Valor da ordem escolhida (idade, % importados, municípios ou quantidade). */
  valor: number | null;
}

export function valorDaOrdem(
  ordem: OrdemRankingMM,
  l: ItemRankingMM,
  d: DetalheMM | null,
): number | null {
  switch (ordem) {
    case "mais-comuns":
      return l.qtd;
    case "mais-novos":
    case "mais-antigos":
      return d?.idade ?? null;
    case "mais-importados":
      return d && l.qtd > 0 ? d.importados / l.qtd : null;
    case "mais-espalhados":
      return d?.municipios ?? null;
  }
}

/**
 * Filtra (frota mínima e texto sem acentos) e ordena. Itens sem valor para a ordem
 * (ex.: idade não informada) ficam de fora e são contados em `semValor`.
 */
export function montarRankingMM(
  itens: readonly ItemRankingMM[],
  e: EstadoRankingMM,
  detalhes: DetalhesMM | null,
  tipo: TipoRankingMM,
): { linhas: LinhaRankingMM[]; semValor: number } {
  const min = minimoEfetivo(e);
  const q = normalizar(e.q);
  const lista = tipo === "marcas" ? detalhes?.marcas : detalhes?.modelos;
  const linhas: LinhaRankingMM[] = [];
  let semValor = 0;
  for (const it of itens) {
    if (it.qtd < min) continue;
    if (e.comModelo && itemRankingSemModeloInformado(tipo, it)) continue;
    if (e.exclusivas) {
      const cat = buscarCatalogoExclusivo(slugMarcaDoItem(tipo, it));
      if (!cat || tipoExclusivoDaCategoria(cat.categoria) !== e.exclusivas)
        continue;
    }
    if (q && !normalizar(it.nome).includes(q)) continue;
    const d = lista?.[it.id] ?? null;
    const valor = valorDaOrdem(e.ordem, it, d);
    if (valor === null) {
      semValor++;
      continue;
    }
    linhas.push({ ...it, pos: 0, detalhe: d, valor });
  }
  const crescente = e.ordem === "mais-novos";
  linhas.sort(
    (a, b) =>
      (crescente ? a.valor! - b.valor! : b.valor! - a.valor!) ||
      b.qtd - a.qtd ||
      a.nome.localeCompare(b.nome, "pt-BR"),
  );
  linhas.forEach((l, i) => (l.pos = i + 1));
  return { linhas, semValor };
}

export interface ResumoRankingMM {
  /** Quantidade de linhas do recorte filtrado (não só a página exibida). */
  itens: number;
  /** Soma de `l.qtd` em `linhas`. */
  veiculos: number;
  /** Participação do recorte na frota do lugar; null se `totalFrota` ≤ 0. */
  pctFrota: number | null;
  /** Média ponderada por `qtd` das idades informadas; null sem detalhes. */
  idadeMedia: number | null;
  /** % de importados no recorte com detalhe; null sem detalhes. */
  pctImportados: number | null;
}

/** Totais do recorte filtrado de marcas/modelos (todas as linhas, não só a página). */
export function resumirRankingMM(
  linhas: readonly LinhaRankingMM[],
  totalFrota: number,
  comDetalhes: boolean,
): ResumoRankingMM {
  if (linhas.length === 0) {
    return {
      itens: 0,
      veiculos: 0,
      pctFrota: null,
      idadeMedia: null,
      pctImportados: null,
    };
  }
  let veiculos = 0;
  let somaIdade = 0;
  let pesoIdade = 0;
  let somaImportados = 0;
  let somaComDetalhe = 0;
  for (const l of linhas) {
    veiculos += l.qtd;
    if (comDetalhes) {
      if (l.detalhe?.idade != null) {
        somaIdade += l.detalhe.idade * l.qtd;
        pesoIdade += l.qtd;
      }
      if (l.detalhe != null && l.qtd > 0) {
        somaImportados += l.detalhe.importados;
        somaComDetalhe += l.qtd;
      }
    }
  }
  return {
    itens: linhas.length,
    veiculos,
    pctFrota: totalFrota > 0 ? (veiculos / totalFrota) * 100 : null,
    idadeMedia: comDetalhes && pesoIdade > 0 ? somaIdade / pesoIdade : null,
    pctImportados:
      comDetalhes && somaComDetalhe > 0
        ? (somaImportados / somaComDetalhe) * 100
        : null,
  };
}

/** Próximo tamanho de página: 50 → 100 → 200 → tudo. */
export function proximoLimite(atual: number, total: number): number {
  for (const p of PASSOS_MM) if (p > atual) return Math.min(p, total);
  return total;
}

/** Link do comparador com os 3 primeiros do ranking filtrado. */
export function linkCompararTop3(
  tipo: TipoRankingMM,
  linhas: readonly LinhaRankingMM[],
): string | null {
  if (linhas.length < 2) return null;
  return hashCompararMM(
    tipo,
    linhas.slice(0, 3).map((l) => l.chave),
  );
}

/**
 * Link do comparador a partir de chaves já resolvidas (slug da marca ou
 * "marca/modelo"). Precisa de pelo menos 2 chaves válidas; no máximo 3.
 */
export function linkCompararTopMM(
  tipo: TipoRankingMM,
  chaves: readonly string[],
): string | null;

/**
 * Link do comparador com os até 3 primeiros da visão geral (marcas/modelos
 * por id no índice). Precisa de pelo menos 2 chaves válidas e sem duplicatas.
 */
export function linkCompararTopMM(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
  tipo: "marca" | "modelo",
  itens: readonly { id: number }[],
): { href: string; n: number } | null;

export function linkCompararTopMM(
  a: TipoRankingMM | Pick<IndiceMM, "marcas" | "modelos">,
  b: readonly string[] | "marca" | "modelo",
  c?: readonly { id: number }[],
): string | null | { href: string; n: number } {
  if (typeof a === "string") {
    const chavesIn = b as readonly string[];
    const unicas: string[] = [];
    for (const chave of chavesIn) {
      if (!chave || unicas.includes(chave)) continue;
      unicas.push(chave);
      if (unicas.length >= 3) break;
    }
    if (unicas.length < 2) return null;
    return hashCompararMM(a, unicas);
  }

  const indice = a;
  const tipo = b as "marca" | "modelo";
  const itens = c ?? [];
  const chaves: string[] = [];
  for (const item of itens) {
    let chave: string | undefined;
    if (tipo === "marca") {
      const slug = indice.marcas[item.id]?.slug;
      if (slug) chave = slug;
    } else {
      const modelo = indice.modelos[item.id];
      const marca = modelo ? indice.marcas[modelo.marca] : undefined;
      if (modelo?.slug && marca?.slug) chave = `${marca.slug}/${modelo.slug}`;
    }
    if (!chave || chaves.includes(chave)) continue;
    chaves.push(chave);
    if (chaves.length >= 3) break;
  }
  if (chaves.length < 2) return null;
  return {
    href: hashCompararMM(tipo === "marca" ? "marcas" : "modelos", chaves),
    n: chaves.length,
  };
}

function numeroCsv(v: number, casas: number): string {
  return v.toFixed(casas).replace(".", ",");
}

/** CSV (UTF-8 com BOM, separador ";") do ranking filtrado inteiro, na ordem mostrada. */
export function csvRankingMM(
  linhas: readonly LinhaRankingMM[],
  tipo: TipoRankingMM,
  comDetalhes: boolean,
): string {
  const cab = ["Posição", tipo === "marcas" ? "Marca" : "Modelo", "Quantidade"];
  if (comDetalhes)
    cab.push("Idade média (anos)", "Importados", "% importados", "Municípios");
  const out = [cab.map(campoCsv).join(";")];
  for (const l of linhas) {
    const campos: (string | number)[] = [l.pos, l.nome, l.qtd];
    if (comDetalhes) {
      const d = l.detalhe;
      campos.push(
        d?.idade != null ? numeroCsv(d.idade, 1) : "",
        d ? d.importados : "",
        d && l.qtd > 0 ? numeroCsv((d.importados / l.qtd) * 100, 1) : "",
        d ? d.municipios : "",
      );
    }
    out.push(campos.map(campoCsv).join(";"));
  }
  return BOM_UTF8 + out.join("\r\n") + "\r\n";
}

export function nomeArquivoCsvMM(
  uf: string | null,
  tipo: TipoRankingMM,
  e: EstadoRankingMM,
): string {
  const min = minimoEfetivo(e);
  return (
    [
      "ranking",
      tipo,
      uf ? uf.toLowerCase() : "brasil",
      e.ordem,
      min > 0 ? "min-" + min : null,
      sufixoArquivoExclusivasMM(e.exclusivas),
      e.comModelo ? "com-modelo" : null,
    ]
      .filter(Boolean)
      .join("-") + ".csv"
  );
}

// ---------- detalhes nacionais (arquivos de marca) ----------

function detalhe(
  anos: Histograma | null,
  anoRef: number,
  importados: number,
  municipios: number,
  idadeMinima: number,
): DetalheMM {
  const r = resumirAnos(anos, anoRef);
  return {
    idade: r.total >= idadeMinima ? r.idadeMedia : null,
    importados,
    municipios,
  };
}

let detalhesPromise: Promise<DetalhesMM> | null = null;

/** Carrega todos os arquivos de marca (uma vez) e resume cada marca e modelo no Brasil. */
export function carregarDetalhesMM(indice: IndiceMM): Promise<DetalhesMM> {
  if (!detalhesPromise) {
    detalhesPromise = (async () => {
      const anoRef = Number(indice.mes.slice(0, 4));
      const ids = indice.marcas.map((m) => m.id);
      const detalhes: DetalhesMM = {
        marcas: new Array<DetalheMM | undefined>(indice.marcas.length),
        modelos: new Array<DetalheMM | undefined>(indice.modelos.length),
      };
      let proximo = 0;
      const trabalhar = async () => {
        while (proximo < ids.length) {
          const id = ids[proximo++]!;
          const arq = await carregarMarca(indice, id);
          const cidadesMarca = new Set<number>();
          let importados = 0;
          for (const m of arq.modelos) {
            const cidades = new Set<number>();
            for (const [p, q] of m.cidades) if (q > 0) cidades.add(p);
            for (const p of cidades) cidadesMarca.add(p);
            importados += m.importados;
            detalhes.modelos[m.modelo] = detalhe(
              m.anos,
              anoRef,
              m.importados,
              cidades.size,
              indice.idadeMinima,
            );
          }
          detalhes.marcas[id] = detalhe(
            somarHistogramas(arq.modelos.map((m) => m.anos)),
            anoRef,
            importados,
            cidadesMarca.size,
            indice.idadeMinima,
          );
        }
      };
      await Promise.all(Array.from({ length: 8 }, trabalhar));
      return detalhes;
    })();
    detalhesPromise.catch(() => (detalhesPromise = null));
  }
  return detalhesPromise;
}
