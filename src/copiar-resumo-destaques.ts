/**
 * Texto plano do "Copiar resumo" de `#/destaques`.
 *
 * Fica separado de `copiar-resumo.ts` porque só a página de Destaques usa este
 * texto, e ele depende do catálogo de temas/cartões (`destaques-temas.ts`).
 * Assim o carregamento inicial do mapa não baixa esse catálogo.
 */

import {
  ROTULOS_TEMA_DESTAQUES,
  TEMA_DESTAQUES_PADRAO,
  cartaoPertenceAoTema,
  type IdCartaoDestaque,
  type TemaDestaques,
} from "./destaques-temas";
import { SUFIXO_COM_MODELO_ATIVO } from "./filtro-modelo";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";

const pctVar = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

export interface ItemResumoDestaqueMunicipio {
  /** Nome do município (ex.: `"Brasília"`). */
  nome: string;
  uf: string;
  /** Valor numérico (taxa por 1.000 ou variação %). */
  valor: number;
}

export interface ItemResumoDestaqueMarca {
  nome: string;
  total: number;
}

export interface ItemResumoDestaqueModelo {
  /** Nome completo exibido (ex.: `"Volkswagen Gol"`). */
  nome: string;
  total: number;
}

/** Campo do resumo → cartão de `#/destaques` (para filtrar por `?tema=`). */
const CARTAO_CAMPO_RESUMO_DESTAQUES = {
  autosPorMil: "autos-por-mil",
  motosPorMil: "motos-por-mil",
  caminhoesPorMil: "caminhoes-por-mil",
  crescimento: "crescimento",
  marcaLider: "marcas-lideres",
  modeloLider: "modelos-lideres",
  carroExclusivo: "carros-exclusivos",
  motoExclusiva: "motos-exclusivas",
} as const satisfies Record<string, IdCartaoDestaque>;

export interface DadosResumoDestaques {
  /**
   * Recorte geográfico já rotulado
   * (ex.: `"Brasil"`, `"São Paulo (SP)"`, `"Região Nordeste"`).
   */
  recorte: string;
  mes: string;
  /**
   * Tema ativo (`?tema=`). Omitido/`"todos"` = comportamento anterior
   * (todas as linhas disponíveis, sem rótulo de tema no título).
   */
  tema?: TemaDestaques;
  /**
   * Busca textual ativa na página. Omitida/vazia = sem menção no título e
   * só o filtro de tema (comportamento anterior). Com texto: acrescenta
   * `— filtro: "…"` no título e restringe às linhas cujo cartão está em
   * `idsBusca` (quando informado) ou só ao tema.
   */
  busca?: string;
  /**
   * IDs dos cartões que passam na busca (`filtrarCartoesPorBusca`).
   * Omitido = só filtra por tema (como antes). Com busca ativa, a página
   * passa o conjunto para omitir campos que não batem.
   */
  idsBusca?: ReadonlySet<IdCartaoDestaque>;
  /** Líder em automóveis por 1.000 hab.; null/omitido = omitir. */
  autosPorMil?: ItemResumoDestaqueMunicipio | null;
  /** Líder em motos por 1.000 hab.; null/omitido = omitir. */
  motosPorMil?: ItemResumoDestaqueMunicipio | null;
  /** Líder em caminhões por 1.000 hab.; null/omitido = omitir. */
  caminhoesPorMil?: ItemResumoDestaqueMunicipio | null;
  /** Maior crescimento 2013 → 2026 (%); null/omitido = omitir. */
  crescimento?: ItemResumoDestaqueMunicipio | null;
  marcaLider?: ItemResumoDestaqueMarca | null;
  modeloLider?: ItemResumoDestaqueModelo | null;
  /**
   * Líder de Carros exclusivos — nunca misturar/somar com Motos exclusivas.
   */
  carroExclusivo?: ItemResumoDestaqueMarca | null;
  /**
   * Líder de Motos exclusivas — nunca misturar/somar com Carros exclusivos.
   */
  motoExclusiva?: ItemResumoDestaqueMarca | null;
  /** Quando `?com_modelo=1` (Ignorar “Sem modelo informado”). */
  comModelo?: boolean;
  url: string;
}

function cidadeUfResumo(m: ItemResumoDestaqueMunicipio): string {
  return `${m.nome} (${m.uf})`;
}

function campoResumoVisivel(
  campo: keyof typeof CARTAO_CAMPO_RESUMO_DESTAQUES,
  tema: TemaDestaques,
  idsBusca?: ReadonlySet<IdCartaoDestaque>,
): boolean {
  const id = CARTAO_CAMPO_RESUMO_DESTAQUES[campo];
  if (idsBusca) return idsBusca.has(id);
  return cartaoPertenceAoTema(id, tema);
}

/**
 * Texto plano do resumo de `#/destaques` (6–8 linhas) para colar em apps.
 * Reflete o recorte geográfico, o tema (`?tema=`) quando ativo, a busca
 * textual quando houver, e, se houver, líderes de carros e motos exclusivos
 * em rótulos separados (nunca somados).
 */
export function resumoTextoDestaques(d: DadosResumoDestaques): string {
  const tema = d.tema ?? TEMA_DESTAQUES_PADRAO;
  const mesFmt = formatarMes(d.mes);
  const comTema = tema !== TEMA_DESTAQUES_PADRAO;
  const nucleo = comTema
    ? `${d.recorte} · ${ROTULOS_TEMA_DESTAQUES[tema]}`
    : d.recorte;
  const busca = (d.busca ?? "").trim();
  const nucleoComBusca = busca ? `${nucleo} — filtro: "${busca}"` : nucleo;
  const titulo = d.comModelo
    ? `Destaques da frota — ${nucleoComBusca} (${mesFmt}, ${SUFIXO_COM_MODELO_ATIVO})`
    : `Destaques da frota — ${nucleoComBusca} (${mesFmt})`;
  const linhas: string[] = [titulo];
  const ids = d.idsBusca;

  if (d.autosPorMil && campoResumoVisivel("autosPorMil", tema, ids)) {
    linhas.push(
      `Automóveis/1.000 hab.: ${cidadeUfResumo(d.autosPorMil)} — ${formatarPorMil(d.autosPorMil.valor)}`,
    );
  }
  if (d.motosPorMil && campoResumoVisivel("motosPorMil", tema, ids)) {
    linhas.push(
      `Motos/1.000 hab.: ${cidadeUfResumo(d.motosPorMil)} — ${formatarPorMil(d.motosPorMil.valor)}`,
    );
  }
  if (d.caminhoesPorMil && campoResumoVisivel("caminhoesPorMil", tema, ids)) {
    linhas.push(
      `Caminhões/1.000 hab.: ${cidadeUfResumo(d.caminhoesPorMil)} — ${formatarPorMil(d.caminhoesPorMil.valor)}`,
    );
  }
  if (d.crescimento && campoResumoVisivel("crescimento", tema, ids)) {
    linhas.push(
      `Crescimento 2013 → 2026: ${cidadeUfResumo(d.crescimento)} — ${pctVar.format(d.crescimento.valor)}%`,
    );
  }

  const frota: string[] = [];
  if (d.marcaLider && campoResumoVisivel("marcaLider", tema, ids)) {
    frota.push(
      `Marca líder: ${d.marcaLider.nome} (${formatarInteiro(d.marcaLider.total)})`,
    );
  }
  if (d.modeloLider && campoResumoVisivel("modeloLider", tema, ids)) {
    frota.push(
      `Modelo líder: ${d.modeloLider.nome} (${formatarInteiro(d.modeloLider.total)})`,
    );
  }
  if (frota.length) linhas.push(frota.join(" · "));

  // Carros e motos exclusivos: rótulos distintos, nunca somados num só total.
  const exclusivos: string[] = [];
  if (d.carroExclusivo && campoResumoVisivel("carroExclusivo", tema, ids)) {
    exclusivos.push(
      `Carros exclusivos: ${d.carroExclusivo.nome} (${formatarInteiro(d.carroExclusivo.total)})`,
    );
  }
  if (d.motoExclusiva && campoResumoVisivel("motoExclusiva", tema, ids)) {
    exclusivos.push(
      `Motos exclusivas: ${d.motoExclusiva.nome} (${formatarInteiro(d.motoExclusiva.total)})`,
    );
  }
  if (exclusivos.length) linhas.push(exclusivos.join(" · "));

  linhas.push("");
  linhas.push(d.url);
  return linhas.join("\n");
}
