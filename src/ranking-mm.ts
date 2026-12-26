/**
 * Ranking explorável de marcas e modelos (#/ranking e #/ranking/<uf>): estado da URL,
 * ordenação, filtros e comparação do top 3 (sem DOM). CSV em `ranking-csv.ts`.
 *
 * Idade média, importados e nº de municípios no Brasil vêm dos arquivos de marca
 * (`mm/marcas/*.json`), carregados só quando uma dessas ordens é escolhida.
 * Os arquivos de UF (`mm/uf/<UF>.json`) só têm quantidades por modelo, então no
 * estado só a ordem por quantidade está disponível.
 *
 * Estilos do explorador em `ranking-mm-moderno.css`.
 */

import "./ranking-mm-moderno.css";

import { normalizar } from "./busca";
import { hashCompararMM } from "./comparar-mm-rotas";
import {
  aplicarComModeloEmParams,
  eModeloSemInformacaoPorChave,
} from "./dados-mm";
import {
  buscarCatalogoExclusivo,
  tipoExclusivoDaCategoria,
  type TipoExclusivo,
} from "./exclusivos";
import { esc } from "./html";
import { consultaCasaComNomeMarca } from "./marcas-busca";
import { carregarMarca, resumirAnos, somarHistogramas } from "./mm";
import type { Histograma, IndiceMM } from "./mm";
import {
  aplicarOrdemMarcasEmParams,
  ehOrdemMarcas,
  estadoDeOrdemMarcas,
  ordemMarcasDeEstado,
} from "./marcas-ordenacao";
import {
  aplicarOrdEmParams,
  formatarOrdUrl,
  parseOrdUrl,
  type EstadoOrdUrl,
} from "./ordenacao-url";
import { slugNome } from "./rotas";

export type TipoRankingMM = "marcas" | "modelos";
/** Critérios legados da URL (`?ordem=mais-novos`) e dos presets. */
export type OrdemRankingMM =
  | "mais-comuns"
  | "mais-novos"
  | "mais-antigos"
  | "mais-importados"
  | "mais-espalhados";

/** Direção da coluna ativa (`asc` | `desc`). */
export type DirecaoOrdemMM = "asc" | "desc";

/**
 * Colunas clicáveis da tabela em `#/ranking` (abas Marcas / Modelos).
 * `nome` = Marca ou Modelo; `qtd` = Quantidade.
 */
export type ColunaOrdemRankingMM =
  "nome" | "qtd" | "modelos" | "idade" | "importados" | "municipios";

/** Ordenação padrão da tabela (`?ord=` omitido): quantidade desc. */
export const ORD_RANKING_MM_PADRAO: EstadoOrdUrl<ColunaOrdemRankingMM> = {
  coluna: "qtd",
  direcao: "desc",
};

const COLUNAS_ORD_RANKING_MM: readonly ColunaOrdemRankingMM[] = [
  "nome",
  "qtd",
  "modelos",
  "idade",
  "importados",
  "municipios",
];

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

/** Opções do seletor e direção padrão no 1º clique (como em `#/ranking/estados`). */
export const ORDENS_COLUNAS_MM: {
  valor: ColunaOrdemRankingMM;
  rotulo: string;
  /** Direção do primeiro clique (texto: A–Z; numérico: maior → menor). */
  ordem: DirecaoOrdemMM;
  /** Precisa dos detalhes nacionais (indisponível em UF). */
  detalhes: boolean;
  /** Só faz sentido na aba Marcas (contagem no índice). */
  soMarcas?: boolean;
}[] = [
  { valor: "qtd", rotulo: "Quantidade", ordem: "desc", detalhes: false },
  {
    valor: "modelos",
    rotulo: "Mais modelos",
    ordem: "desc",
    detalhes: false,
    soMarcas: true,
  },
  { valor: "idade", rotulo: "Idade média", ordem: "desc", detalhes: true },
  {
    valor: "importados",
    rotulo: "% importados",
    ordem: "desc",
    detalhes: true,
  },
  { valor: "municipios", rotulo: "Municípios", ordem: "desc", detalhes: true },
  { valor: "nome", rotulo: "Nome (A–Z)", ordem: "asc", detalhes: false },
];

export function ehColunaOrdemRankingMM(v: string): v is ColunaOrdemRankingMM {
  return ORDENS_COLUNAS_MM.some((o) => o.valor === v);
}

/** Direção do primeiro clique (numérico: desc; Nome: A–Z). */
export function direcaoPadraoColunaRankingMM(
  coluna: ColunaOrdemRankingMM,
): DirecaoOrdemMM {
  return ORDENS_COLUNAS_MM.find((o) => o.valor === coluna)?.ordem ?? "desc";
}

/**
 * Próximo estado ao clicar num cabeçalho: 1º clique usa a direção padrão da
 * coluna; novo clique na mesma coluna inverte. Trocar de coluna reinicia.
 */
export function proximaOrdemRankingMM(
  atual: Pick<EstadoRankingMM, "ordenarPor" | "ordem">,
  clicada: ColunaOrdemRankingMM,
): Pick<EstadoRankingMM, "ordenarPor" | "ordem"> {
  if (atual.ordenarPor === clicada) {
    return {
      ordenarPor: clicada,
      ordem: atual.ordem === "asc" ? "desc" : "asc",
    };
  }
  return {
    ordenarPor: clicada,
    ordem: direcaoPadraoColunaRankingMM(clicada),
  };
}

/** Converte critério legado (`mais-novos`, …) em coluna + direção. */
export function deOrdemLegadaMM(
  legado: OrdemRankingMM,
): Pick<EstadoRankingMM, "ordenarPor" | "ordem"> {
  switch (legado) {
    case "mais-comuns":
      return { ordenarPor: "qtd", ordem: "desc" };
    case "mais-novos":
      return { ordenarPor: "idade", ordem: "asc" };
    case "mais-antigos":
      return { ordenarPor: "idade", ordem: "desc" };
    case "mais-importados":
      return { ordenarPor: "importados", ordem: "desc" };
    case "mais-espalhados":
      return { ordenarPor: "municipios", ordem: "desc" };
  }
}

/**
 * Se coluna+direção casam com um critério legado, devolve-o; senão `null`
 * (ex.: Quantidade asc, Nome A–Z).
 */
export function paraOrdemLegadaMM(
  e: Pick<EstadoRankingMM, "ordenarPor" | "ordem">,
): OrdemRankingMM | null {
  if (e.ordenarPor === "qtd" && e.ordem === "desc") return "mais-comuns";
  if (e.ordenarPor === "idade" && e.ordem === "asc") return "mais-novos";
  if (e.ordenarPor === "idade" && e.ordem === "desc") return "mais-antigos";
  if (e.ordenarPor === "importados" && e.ordem === "desc")
    return "mais-importados";
  if (e.ordenarPor === "municipios" && e.ordem === "desc")
    return "mais-espalhados";
  return null;
}

export function colunaPrecisaDetalhesMM(coluna: ColunaOrdemRankingMM): boolean {
  return ORDENS_COLUNAS_MM.find((o) => o.valor === coluna)?.detalhes ?? false;
}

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
  /**
   * Coluna pela qual ordenar. Padrão: quantidade.
   * Na URL canônica: parte de `?ord=`; legado: `&ordenar=<coluna>` ou
   * `?ordem=mais-novos` etc.
   */
  ordenarPor: ColunaOrdemRankingMM;
  /**
   * Direção da ordenação ativa.
   * Na URL canônica: `?ord=<coluna>` / `?ord=<coluna>-asc|desc` (omitido no
   * padrão). Legado ainda lido: `&ordem=asc|desc` ou critérios `mais-novos` etc.
   */
  ordem: DirecaoOrdemMM;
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
   * Desligado por padrão (total oficial SENATRAN), exceto com `exclusivas`
   * ativo — aí o filtro fica ligado (páginas estáticas de modelos exclusivos
   * nunca listam `"Sem modelo informado"`).
   */
  comModelo: boolean;
}

/**
 * Efeito do filtro Ignorar `"Sem modelo informado"` no ranking MM.
 * Ligado com `?com_modelo=1` ou, na aba modelos com `exclusivas` (carros/motos),
 * por padrão — alinhado às páginas estáticas de modelos exclusivos.
 */
export function comModeloEfetivoRankingMM(
  e: Pick<EstadoRankingMM, "tipo" | "exclusivas" | "comModelo">,
  tipo: TipoRankingMM = e.tipo === "marcas" ? "marcas" : "modelos",
): boolean {
  if (e.comModelo) return true;
  return tipo === "modelos" && e.exclusivas !== false;
}

export const ESTADO_MM_PADRAO: EstadoRankingMM = {
  tipo: null,
  ordenarPor: "qtd",
  ordem: "desc",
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

/** Ordens legadas disponíveis: no estado, só "mais comuns". */
export function ordensDisponiveis(uf: string | null): readonly InfoOrdemMM[] {
  return uf ? ORDENS_MM.filter((o) => !o.detalhes) : ORDENS_MM;
}

/** Colunas disponíveis no seletor/cabeçalhos: no estado, só nome e quantidade. */
export function colunasDisponiveisMM(
  uf: string | null,
): typeof ORDENS_COLUNAS_MM {
  return uf ? ORDENS_COLUNAS_MM.filter((o) => !o.detalhes) : ORDENS_COLUNAS_MM;
}

/** Presets disponíveis: no estado, só os que não precisam de detalhes. */
export function presetsRankingMMDisponiveis(
  uf: string | null,
): readonly PresetRankingMM[] {
  const ordens = new Set(ordensDisponiveis(uf).map((o) => o.chave));
  return PRESETS_RANKING_MM.filter((p) => ordens.has(p.ordem));
}

/**
 * Id do preset disponível para `uf` cujo `tipo` e ordenação casam com o estado,
 * ou `null` se a combinação for customizada. Ignora `min` e `q`.
 */
export function presetRankingMMAtivo(
  estado: EstadoRankingMM,
  uf: string | null,
): string | null {
  const legado = paraOrdemLegadaMM(estado);
  if (!legado) return null;
  for (const p of presetsRankingMMDisponiveis(uf)) {
    if (p.tipo === estado.tipo && p.ordem === legado) return p.id;
  }
  return null;
}

/**
 * Aplica o preset mantendo a busca (`q`). Define `tipo`, coluna/direção e `min`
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
    ...deOrdemLegadaMM(preset.ordem),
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
  const ordRaw = p.get("ord");
  if (ordRaw !== null && ordRaw.trim() !== "") {
    // Canônico: `?ord=coluna` / `?ord=coluna-asc|desc`.
    const lido = parseOrdUrl(
      ordRaw,
      COLUNAS_ORD_RANKING_MM,
      ORD_RANKING_MM_PADRAO,
      direcaoPadraoColunaRankingMM,
    );
    e.ordenarPor = lido.coluna;
    e.ordem = lido.direcao;
  } else {
    // Atalho da listagem de marcas: `?ordem=frota|modelos|nome`.
    const ordemParam = p.get("ordem");
    if (ordemParam && ehOrdemMarcas(ordemParam)) {
      Object.assign(e, estadoDeOrdemMarcas(ordemParam));
      if (e.tipo === null) e.tipo = "marcas";
    } else {
      // Legado: `?ordenar=` + `?ordem=asc|desc`, ou `?ordem=mais-novos` etc.
      const ordenar = p.get("ordenar") ?? "";
      if (ehColunaOrdemRankingMM(ordenar)) {
        e.ordenarPor = ordenar;
        if (ordemParam === "asc" || ordemParam === "desc") e.ordem = ordemParam;
        else e.ordem = direcaoPadraoColunaRankingMM(ordenar);
      } else if (
        ordemParam &&
        ordensDisponiveis(uf).some((o) => o.chave === ordemParam)
      ) {
        Object.assign(e, deOrdemLegadaMM(ordemParam as OrdemRankingMM));
      } else if (ordemParam === "asc" || ordemParam === "desc") {
        e.ordem = ordemParam;
      }
    }
  }
  // Em UF, colunas de detalhe não existem — volta para quantidade.
  if (uf && colunaPrecisaDetalhesMM(e.ordenarPor)) {
    e.ordenarPor = ESTADO_MM_PADRAO.ordenarPor;
    e.ordem = ESTADO_MM_PADRAO.ordem;
  }
  // "Mais modelos" só na aba marcas.
  if (e.ordenarPor === "modelos" && e.tipo !== "marcas") {
    e.ordenarPor = ESTADO_MM_PADRAO.ordenarPor;
    e.ordem = ESTADO_MM_PADRAO.ordem;
  }
  const min = p.get("min");
  if (min !== null && MINIMOS_MM.some((m) => m.valor === Number(min)))
    e.min = Number(min);
  e.exclusivas = lerFiltroExclusivasMM(p.get("exclusivas"));
  e.comModelo = p.get("com_modelo") === "1";
  const outros =
    e.ordenarPor !== ESTADO_MM_PADRAO.ordenarPor ||
    e.ordem !== ESTADO_MM_PADRAO.ordem ||
    e.min !== null ||
    e.exclusivas !== false ||
    e.comModelo ||
    (p.get("q") ?? "") !== "";
  if (e.tipo === null && (tipo === "marcas" || tipo === "modelos" || outros))
    e.tipo = "modelos";
  // Modelos exclusivos: nunca mostrar "Sem modelo informado" por padrão
  // (espelha /rankings/modelos-*-exclusiv*/ e deixa o checkbox coerente).
  if (e.tipo === "modelos" && e.exclusivas !== false) e.comModelo = true;
  if (e.tipo !== null) e.q = (p.get("q") ?? "").trim().slice(0, 80);
  return e;
}

/** Frota mínima efetiva (aplica ≥ 10.000 nas ordens por idade e por importados sem escolha). */
export function minimoEfetivo(e: EstadoRankingMM): number {
  if (e.min !== null) return e.min;
  // Exclusivas raramente passam de 10 mil — não aplicar o piso automático.
  if (e.exclusivas) return 0;
  if (e.ordenarPor === "idade" || e.ordenarPor === "importados")
    return MINIMO_AUTOMATICO;
  return 0;
}

export function minimoAutomaticoAplicado(e: EstadoRankingMM): boolean {
  return e.min === null && minimoEfetivo(e) > 0;
}

/** Hash do ranking; só escreve o que difere do padrão (`?ord=` / `?ordem=` omitidos). */
export function hashRankingMM(uf: string | null, e: EstadoRankingMM): string {
  const base = uf ? "#/ranking/" + uf.toLowerCase() : "#/ranking";
  if (e.tipo === null) return base;
  const p = new URLSearchParams();
  p.set("tipo", e.tipo);
  let ordenarPor =
    uf && colunaPrecisaDetalhesMM(e.ordenarPor)
      ? ESTADO_MM_PADRAO.ordenarPor
      : ehColunaOrdemRankingMM(e.ordenarPor)
        ? e.ordenarPor
        : ESTADO_MM_PADRAO.ordenarPor;
  let ordem =
    uf && colunaPrecisaDetalhesMM(e.ordenarPor)
      ? ESTADO_MM_PADRAO.ordem
      : e.ordem;
  if (ordenarPor === "modelos" && e.tipo !== "marcas") {
    ordenarPor = ESTADO_MM_PADRAO.ordenarPor;
    ordem = ESTADO_MM_PADRAO.ordem;
  }
  // Aba marcas + atalho simples → `?ordem=` (omite frota); senão `?ord=`.
  const atalho =
    e.tipo === "marcas" ? ordemMarcasDeEstado({ ordenarPor, ordem }) : null;
  if (atalho !== null) {
    aplicarOrdemMarcasEmParams(p, atalho);
  } else {
    aplicarOrdEmParams(
      p,
      formatarOrdUrl(
        { coluna: ordenarPor, direcao: ordem },
        ORD_RANKING_MM_PADRAO,
        direcaoPadraoColunaRankingMM,
      ),
    );
  }
  if (e.min !== null) p.set("min", String(e.min));
  const exc = valorQueryExclusivasMM(e.exclusivas);
  if (exc) p.set("exclusivas", exc);
  if (e.tipo === "modelos") {
    // Exclusivas força o filtro (URL canônica com ?com_modelo=1; idempotente).
    aplicarComModeloEmParams(p, comModeloEfetivoRankingMM(e, "modelos"));
  }
  if (e.q.trim()) p.set("q", e.q.trim());
  return base + "?" + p.toString().replace(/\+/g, "%20");
}

/**
 * Atualiza o hash de `#/ranking` via `history.replaceState` (não
 * `pushState`, para não poluir o histórico ao digitar letra a letra).
 * Retorna o hash canônico; só chama `replaceState` se mudou.
 */
export function sincronizarUrlRankingMM(
  uf: string | null,
  e: EstadoRankingMM,
  deps: {
    hashAtual: string;
    replaceState: (data: unknown, unused: string, url: string) => void;
  } = {
    hashAtual: typeof location !== "undefined" ? location.hash : "",
    replaceState: (data, unused, url) => {
      history.replaceState(data, unused, url);
    },
  },
): string {
  const novo = hashRankingMM(uf, e);
  if (novo !== deps.hashAtual) deps.replaceState(null, "", novo);
  return novo;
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
  return eModeloSemInformacaoPorChave(item.chave, item.nome);
}

export interface ItemRankingMM {
  id: number;
  nome: string;
  /** Chave no comparador: slug da marca ou "marca/modelo". */
  chave: string;
  qtd: number;
  /**
   * Contagem de modelos no índice (só marcas). Usada por `ordenarPor:
   * "modelos"`; ausente ou 0 quando não calculada.
   */
  nModelos?: number;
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
  /**
   * Posição no ranking completo (1-based). Mantida ao filtrar por busca —
   * a linha filtrada continua mostrando o `#N` real.
   */
  pos: number;
  detalhe: DetalheMM | null;
  /** Valor da ordem escolhida (idade, % importados, municípios ou quantidade). */
  valor: number | null;
}

/** Valor numérico da coluna ativa (null = indisponível). */
export function valorDaColunaMM(
  coluna: ColunaOrdemRankingMM,
  l: ItemRankingMM,
  d: DetalheMM | null,
): number | null {
  switch (coluna) {
    case "nome":
      return null;
    case "qtd":
      return l.qtd;
    case "modelos":
      return l.nModelos ?? 0;
    case "idade":
      return d?.idade ?? null;
    case "importados":
      return d && l.qtd > 0 ? d.importados / l.qtd : null;
    case "municipios":
      return d?.municipios ?? null;
  }
}

/** @deprecated Use `valorDaColunaMM` + `deOrdemLegadaMM`. */
export function valorDaOrdem(
  ordem: OrdemRankingMM,
  l: ItemRankingMM,
  d: DetalheMM | null,
): number | null {
  return valorDaColunaMM(deOrdemLegadaMM(ordem).ordenarPor, l, d);
}

/**
 * Comparador estável por coluna. Nulls no fim.
 * Desempate: quantidade desc, depois nome A–Z, depois chave.
 */
export function compararLinhasRankingMM(
  estado: Pick<EstadoRankingMM, "ordenarPor" | "ordem">,
): (a: LinhaRankingMM, b: LinhaRankingMM) => number {
  const coluna = ehColunaOrdemRankingMM(estado.ordenarPor)
    ? estado.ordenarPor
    : "qtd";
  const crescente = estado.ordem === "asc";
  const fator = crescente ? 1 : -1;
  const desempate = (a: LinhaRankingMM, b: LinhaRankingMM) =>
    b.qtd - a.qtd ||
    a.nome.localeCompare(b.nome, "pt-BR") ||
    a.chave.localeCompare(b.chave, "pt-BR");
  return (a, b) => {
    if (coluna === "nome") {
      const c = a.nome.localeCompare(b.nome, "pt-BR");
      return fator * c || a.chave.localeCompare(b.chave, "pt-BR");
    }
    const va = a.valor;
    const vb = b.valor;
    if (va === null && vb !== null) return 1;
    if (vb === null && va !== null) return -1;
    if (va === null && vb === null) return desempate(a, b);
    if (va !== vb) return fator * ((va as number) - (vb as number));
    return desempate(a, b);
  };
}

/**
 * Filtra (frota mínima, exclusivas, com_modelo) e ordena. A busca por texto
 * (`e.q`) fica de fora — use {@link filtrarLinhasRankingMM} depois, para
 * preservar a posição real. Itens sem valor para a coluna ativa (ex.: idade
 * não informada) ficam de fora e são contados em `semValor`. Nulls no
 * comparador vão ao fim; desempate determinístico.
 */
export function montarRankingMM(
  itens: readonly ItemRankingMM[],
  e: EstadoRankingMM,
  detalhes: DetalhesMM | null,
  tipo: TipoRankingMM,
): { linhas: LinhaRankingMM[]; semValor: number } {
  const min = minimoEfetivo(e);
  const lista = tipo === "marcas" ? detalhes?.marcas : detalhes?.modelos;
  const coluna = ehColunaOrdemRankingMM(e.ordenarPor) ? e.ordenarPor : "qtd";
  const linhas: LinhaRankingMM[] = [];
  let semValor = 0;
  const ignoraSemModelo = comModeloEfetivoRankingMM(e, tipo);
  for (const it of itens) {
    if (it.qtd < min) continue;
    if (ignoraSemModelo && itemRankingSemModeloInformado(tipo, it)) continue;
    if (e.exclusivas) {
      const cat = buscarCatalogoExclusivo(slugMarcaDoItem(tipo, it));
      if (!cat || tipoExclusivoDaCategoria(cat.categoria) !== e.exclusivas)
        continue;
    }
    const d = lista?.[it.id] ?? null;
    const valor = coluna === "nome" ? it.qtd : valorDaColunaMM(coluna, it, d);
    if (coluna !== "nome" && valor === null) {
      semValor++;
      continue;
    }
    linhas.push({ ...it, pos: 0, detalhe: d, valor });
  }
  linhas.sort(compararLinhasRankingMM(e));
  linhas.forEach((l, i) => (l.pos = i + 1));
  return { linhas, semValor };
}

/**
 * Filtra linhas já ranqueadas sem reordenar nem renumerar `pos`.
 * A consulta casa com o nome (ex.: "citroën", "toyota hilux"); com mais de
 * um termo, cada token precisa aparecer no nome (ex.: "toyota corolla",
 * "honda cg", "fiat"). Acentos e maiúsculas são ignorados (NFD).
 * Em marcas, aceita plurais naturais (`ferraris` → Ferrari) e prefixos
 * (`"quantas ferraris"`, `"carros da volkswagen"`) via {@link consultaCasaComNomeMarca}.
 */
export function filtrarLinhasRankingMM(
  linhas: readonly LinhaRankingMM[],
  consulta: string = "",
): LinhaRankingMM[] {
  const q = normalizar(consulta);
  if (!q) return [...linhas];
  const tokens = q.split(" ").filter(Boolean);
  return linhas.filter((l) => {
    const alvo = normalizar(l.nome);
    if (alvo.includes(q)) return true;
    if (tokens.length > 1 && tokens.every((t) => alvo.includes(t))) return true;
    // Busca natural (plurais / prefixos) — cobre o que o match literal perde.
    return consultaCasaComNomeMarca(consulta, l.nome);
  });
}

/**
 * Contagem ao vivo do ranking de marcas/modelos.
 * Com filtro ativo: `"Mostrando X de Y marcas"` / `"… modelos"`; sem matches:
 * mensagem clara; sem filtro: `"Y marcas"` / `"Y modelos"`.
 */
export function textoContagemRankingMM(
  filtrados: number,
  total: number,
  filtrando: boolean,
  tipo: TipoRankingMM,
): string {
  const n = (x: number) => x.toLocaleString("pt-BR");
  const singular = tipo === "marcas" ? "marca" : "modelo";
  const plural = tipo === "marcas" ? "marcas" : "modelos";
  if (filtrando && filtrados === 0) {
    const artigo = tipo === "marcas" ? "Nenhuma" : "Nenhum";
    return `${artigo} ${singular} corresponde a este filtro`;
  }
  if (filtrando) {
    const rotulo = total === 1 ? singular : plural;
    return `Mostrando ${n(filtrados)} de ${n(total)} ${rotulo}`;
  }
  return n(total) + (total === 1 ? ` ${singular}` : ` ${plural}`);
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

/**
 * Atalho Comparar top 2/3 na ordem já recebida (filtro `?q=` + ordenação
 * `aria-sort`). Em modelos, **nunca** inclui `"Sem modelo informado"` — pula
 * esses registros ao escolher os 2 ou 3 primeiros, independentemente de
 * `?com_modelo=1`. Em marcas, `opcoes.comModelo` preserva `?com_modelo=1` no
 * hash do comparador. Precisa de pelo menos 2 chaves elegíveis; com menos
 * devolve `null` (ocultar o link).
 */
export function atalhoCompararTopRankingMM(
  tipo: TipoRankingMM,
  linhas: readonly Pick<LinhaRankingMM, "chave" | "nome">[],
  opcoes: { comModelo?: boolean } = {},
): { href: string; rotulo: string } | null {
  const chaves: string[] = [];
  for (const l of linhas) {
    if (itemRankingSemModeloInformado(tipo, l)) continue;
    const chave = l.chave.trim();
    if (!chave || chaves.includes(chave)) continue;
    chaves.push(chave);
    if (chaves.length >= 3) break;
  }
  if (chaves.length < 2) return null;
  return {
    href: hashCompararMM(tipo, chaves, {
      comModelo: tipo === "marcas" && !!opcoes.comModelo,
    }),
    rotulo: rotuloCompararTopRankingMM(tipo, chaves.length),
  };
}

/** Rótulo: "Comparar top 3 marcas/modelos" ou "Comparar top 2 …". */
export function rotuloCompararTopRankingMM(
  tipo: TipoRankingMM,
  n: number,
): string {
  const entidade = tipo === "marcas" ? "marcas" : "modelos";
  return n >= 3 ? `Comparar top 3 ${entidade}` : `Comparar top 2 ${entidade}`;
}

/** Link do comparador com os 2 ou 3 primeiros do ranking filtrado. */
export function linkCompararTop3(
  tipo: TipoRankingMM,
  linhas: readonly LinhaRankingMM[],
  opcoes: { comModelo?: boolean } = {},
): string | null {
  return atalhoCompararTopRankingMM(tipo, linhas, opcoes)?.href ?? null;
}

/** Mínimo de itens elegíveis para o duelo em `#/ranking` (marcas/modelos). */
export const MIN_DUELO_RANKING_MM = 2;

function clamparRngRankingMm(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndiceRankingMm(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRngRankingMm(rng) * n));
}

/**
 * Itens elegíveis ao duelo no ranking: chave não vazia, sem duplicatas.
 * Em `modelos`, **sempre** exclui `"Sem modelo informado"` (mesmo com
 * `?com_modelo=0`). Em marcas, não filtra por esse critério.
 */
export function itensElegiveisDueloRankingMm(
  itens: readonly Pick<ItemRankingMM, "chave" | "nome">[],
  tipo: TipoRankingMM,
): Pick<ItemRankingMM, "chave" | "nome">[] {
  const out: Pick<ItemRankingMM, "chave" | "nome">[] = [];
  const vistos = new Set<string>();
  for (const it of itens) {
    if (itemRankingSemModeloInformado(tipo, it)) continue;
    const chave = (it.chave ?? "").trim();
    if (!chave || vistos.has(chave)) continue;
    vistos.add(chave);
    out.push({ chave, nome: it.nome });
  }
  return out;
}

/**
 * Sorteia 2 itens distintos do recorte atual e devolve o hash do comparador
 * (`#/comparar/marcas?itens=…` ou `#/comparar/modelos?itens=…`).
 * Em modelos, sempre exclui `"Sem modelo informado"`. Em marcas,
 * `comModelo` preserva `?com_modelo=1` no hash. `null` se houver menos de
 * {@link MIN_DUELO_RANKING_MM} elegíveis.
 * `rng` deve devolver um número em `[0, 1)` (padrão `Math.random`).
 */
export function sortearDueloRankingMm(
  itens: readonly Pick<ItemRankingMM, "chave" | "nome">[],
  tipo: TipoRankingMM,
  rng: () => number = Math.random,
  comModelo = false,
): string | null {
  const elegiveis = itensElegiveisDueloRankingMm(itens, tipo);
  if (elegiveis.length < MIN_DUELO_RANKING_MM) return null;

  const i = escolherIndiceRankingMm(elegiveis.length, rng);
  const primeiro = elegiveis[i]!;
  const resto = elegiveis.filter((_, j) => j !== i);
  const j = escolherIndiceRankingMm(resto.length, rng);
  const segundo = resto[j];
  if (!segundo) return null;

  return hashCompararMM(tipo, [primeiro.chave, segundo.chave], {
    comModelo: tipo === "marcas" && comModelo,
  });
}

/** Só exibe o atalho quando há pelo menos 2 itens elegíveis. */
export function temItensParaDueloRankingMm(qtd: number): boolean {
  return Number.isFinite(qtd) && qtd >= MIN_DUELO_RANKING_MM;
}

/**
 * Botão discreto "Sortear duelo" (estilo Copiar link / Marca aleatória).
 * Devolve string vazia se houver menos de 2 elegíveis no recorte (em modelos,
 * sempre excluindo `"Sem modelo informado"`).
 */
export function botaoSortearDueloRankingMm(
  itens: readonly Pick<ItemRankingMM, "chave" | "nome">[],
  tipo: TipoRankingMM,
): string {
  const qtd = itensElegiveisDueloRankingMm(itens, tipo).length;
  if (!temItensParaDueloRankingMm(qtd)) return "";
  const deModelos = tipo === "modelos";
  const tip = deModelos
    ? "Sortear dois modelos distintos deste recorte para comparar"
    : "Sortear duas marcas distintas deste recorte para comparar";
  const aria = deModelos
    ? "Sortear duelo entre dois modelos"
    : "Sortear duelo entre duas marcas";
  return (
    `<button type="button" class="copiar-link rmm-acao-sec" data-rmm-sortear-duelo ` +
    `data-sortear-duelo title="${esc(tip)}" aria-label="${esc(aria)}">` +
    `Sortear duelo</button>`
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
    const tipo = a;
    const chavesIn = b as readonly string[];
    const unicas: string[] = [];
    for (const chave of chavesIn) {
      if (
        !chave ||
        unicas.includes(chave) ||
        itemRankingSemModeloInformado(tipo, { chave, nome: chave })
      )
        continue;
      unicas.push(chave);
      if (unicas.length >= 3) break;
    }
    if (unicas.length < 2) return null;
    return hashCompararMM(tipo, unicas);
  }

  const indice = a;
  const tipo = b as "marca" | "modelo";
  const itens = c ?? [];
  const chaves: string[] = [];
  for (const item of itens) {
    let chave: string | undefined;
    let nome = "";
    if (tipo === "marca") {
      const slug = indice.marcas[item.id]?.slug;
      if (slug) chave = slug;
    } else {
      const modelo = indice.modelos[item.id];
      const marca = modelo ? indice.marcas[modelo.marca] : undefined;
      if (modelo?.slug && marca?.slug) {
        chave = `${marca.slug}/${modelo.slug}`;
        nome = `${marca.nome} ${modelo.nome}`;
      }
    }
    if (
      !chave ||
      chaves.includes(chave) ||
      (tipo === "modelo" &&
        itemRankingSemModeloInformado("modelos", { chave, nome }))
    )
      continue;
    chaves.push(chave);
    if (chaves.length >= 3) break;
  }
  if (chaves.length < 2) return null;
  return {
    href: hashCompararMM(tipo === "marca" ? "marcas" : "modelos", chaves),
    n: chaves.length,
  };
}

/** Slug da ordenação ativa para nomes de arquivo (CSV/PNG). */
export function slugOrdemArquivoMM(
  e: Pick<EstadoRankingMM, "ordenarPor" | "ordem">,
): string {
  const legado = paraOrdemLegadaMM(e);
  if (legado) return legado;
  const padraoDir = direcaoPadraoColunaRankingMM(e.ordenarPor);
  return e.ordenarPor + (e.ordem !== padraoDir ? "-" + e.ordem : "");
}

/**
 * Slug seguro/curto da busca textual para nomes de arquivo CSV.
 * Vazio quando a consulta está em branco. Ex.: `"Citroën!"` → `"citroen"`.
 */
export function slugBuscaRankingMM(consulta: string, maxLen = 40): string {
  const s = slugNome(consulta.trim());
  if (!s) return "";
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen).replace(/-+$/, "");
}

/** Texto curto da ordenação ativa (resumo / cartão / subtítulo). */
export function rotuloOrdemAtivaMM(
  e: Pick<EstadoRankingMM, "ordenarPor" | "ordem" | "tipo">,
): string {
  const legado = paraOrdemLegadaMM(e);
  if (legado) return infoOrdemMM(legado).rotulo;
  if (e.ordenarPor === "modelos") {
    return e.ordem === "asc" ? "Menos modelos" : "Mais modelos";
  }
  if (e.ordenarPor === "nome") {
    const quem = e.tipo === "marcas" ? "Marca" : "Modelo";
    return e.ordem === "asc" ? `${quem} A–Z` : `${quem} Z–A`;
  }
  const col = ORDENS_COLUNAS_MM.find((o) => o.valor === e.ordenarPor);
  const nome = col?.rotulo ?? e.ordenarPor;
  return nome + (e.ordem === "asc" ? " · menor → maior" : " · maior → menor");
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
