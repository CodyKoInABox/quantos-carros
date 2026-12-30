/** Campo de busca de cidades, marcas e modelos (combobox acessível, navegável pelo teclado). */

import {
  APELIDOS_CIDADE_BUSCA,
  buscar,
  limitarPorTipo,
  moverAtivo,
} from "./busca";
import {
  HASH_BRASIL_ANO_FABRICACAO_INTENCAO,
  HASH_BRASIL_COMBUSTIVEL_INTENCAO,
  HASH_BRASIL_CORES_INTENCAO,
  HASH_BRASIL_HISTORICO_INTENCAO,
  HASH_BRASIL_TIPOS_INTENCAO,
  HASH_COMPARAR_ESTADOS_INTENCAO,
  HASH_COMPARAR_INTENCAO,
  HASH_COMPARAR_MARCAS_INTENCAO,
  HASH_COMPARAR_MODELOS_INTENCAO,
  HASH_COMPARAR_REGIOES_INTENCAO,
  HASH_RANKING_ESTADOS_INTENCAO,
  HASH_RANKING_ESTADOS_MOTOS_INTENCAO,
  HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO,
  HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO,
  HASH_RANKING_INTENCAO,
  HASH_RANKING_MARCAS_INTENCAO,
  HASH_RANKING_MARCAS_MOTOS_INTENCAO,
  HASH_RANKING_MODELOS_INTENCAO,
  HASH_RANKING_MODELOS_MOTOS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO,
  HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO,
  HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO,
  ehHrefBrasilTematicoIntencao,
  ehHrefCompararIntencao,
  ehHrefEstadoRegiaoTematicoIntencao,
  ehHrefMunicipioTematicoIntencao,
  ehHrefRankingIntencao,
  ehHrefTematicoIntencao,
  interpretarIntencaoBuscaGlobal,
} from "./busca-global-intencao";
import {
  itemRankingMmUf,
  itemTemaEstadoRegiao,
  itemTemaMunicipio,
} from "./busca-global-motor";
import { hashComparar } from "./comparar";
import { TEXTO_RESUMO_COPIADO, gerarResumoFavoritas } from "./copiar-resumo";
import { TEXTO_FALHOU, copiarTexto, mostrarAviso } from "./copiar-link";
import {
  baixarCsvFavoritos,
  botaoBaixarCsvFavoritos,
  botaoCartaoPngFavoritos,
  botaoCopiarLinkFavoritos,
  botaoCopiarResumoFavoritos,
  botaoFavorito,
  cidadesFavoritasParaResumo,
  copiarLinkFavoritos,
  lerFavoritos,
  limparFavoritos,
  urlFavoritas,
} from "./favoritos";
import { esc } from "./html";
import { HASH_BRASIL, hashMunicipio } from "./rotas";
import { temaAtual } from "./tema";
import type { ItemBusca } from "./busca";
import type { Frota, Municipios } from "./dados";
import {
  SUGESTOES_RAPIDAS,
  adicionarRecente,
  htmlCabecalhoRecentes,
  htmlCabecalhoSugestoes,
  htmlChipRecente,
  limparRecentes,
  lerRecentes,
  type ItemRecente,
  type TipoRecente,
} from "./recentes-busca";
import "./busca-global-moderno.css";
import "./recentes-busca-moderno.css";

const POR_TIPO = 5;
const LIMITE = 10;

export interface OpcoesBusca {
  /** Carrega itens extras (marcas e modelos) na primeira vez que o campo é usado. */
  carregarMais?: () => Promise<ItemBusca[]>;
  /** id do campo (padrão "busca-cidades"). */
  id?: string;
  rotulo?: string;
  /** Mostra a dica "/" de atalho de teclado na borda direita do campo. */
  dicaAtalho?: boolean;
  /**
   * Com o campo vazio e focado, mostra Favoritas, Recentes (localStorage)
   * ou Sugestões rápidas. Só a busca do topo deve ligar isto.
   */
  painelQuandoVazio?: boolean;
  /** Municípios para resolver nomes/UF das favoritas no painel vazio. */
  municipios?: Municipios;
  /** Frota atual; habilita "Baixar CSV" no painel de Favoritas. */
  frota?: Frota;
  /** Em vez de abrir a página do resultado. */
  aoEscolher?: (item: ItemBusca) => void;
}

/** Dados mínimos de um item da lista de sugestões (exportado para testes). */
export type ItemSugestaoBusca = {
  tipo: string;
  nome: string;
  detalhe: string;
  href: string;
  /** Estrela sutil ao lado do nome (painel Favoritas sem código). */
  estrela?: boolean;
  /** Código IBGE — só municípios; habilita a estrela compacta. */
  codigo?: string;
  /** UF do município (para aria-label / data-favorito-uf). */
  uf?: string;
};

type ItemLista = ItemSugestaoBusca;

type ArmazemFavorito = Parameters<typeof botaoFavorito>[1];

/**
 * Estrela compacta (`soIcone`) para sugestão de município na busca.
 * `tabindex="-1"` evita entrar no ciclo de Tab/setas do combobox;
 * o listener global `ligarBotoesFavorito` sincroniza o estado.
 */
export function botaoFavoritoSugestaoBusca(
  codigo: string,
  nome: string,
  uf: string,
  armazem?: ArmazemFavorito,
): string {
  return botaoFavorito(codigo, armazem, {
    nome,
    uf,
    soIcone: true,
  }).replace("<button ", '<button tabindex="-1" ');
}

/** Clique no botão de favoritar: não deve selecionar/navegar o item. */
export function cliqueEhFavoritoSugestao(alvo: EventTarget | null): boolean {
  return !!(alvo as Element | null)?.closest?.("[data-favorito]");
}

/** Timeout para cancelar o estado "Confirmar?" do Limpar favoritas. */
export const MS_CONFIRMAR_LIMPAR_FAVORITAS = 4000;

/** "Limpar" no painel de Favoritas só com 2+ cidades (1 basta o remover da linha). */
export function mostrarBotaoLimparFavoritas(qtdFavoritas: number): boolean {
  return qtdFavoritas >= 2;
}

/**
 * Mínimo de favoritas distintas para "Sortear duelo".
 * Com 0/1 não há comparação; com exatamente 2 o botão Comparar já basta.
 */
export const MIN_DUELO_FAVORITAS = 3;

/** "Sortear duelo" no painel de Favoritas só com ≥ {@link MIN_DUELO_FAVORITAS}. */
export function mostrarBotaoSortearDueloFavoritas(
  qtdFavoritas: number,
): boolean {
  return Number.isFinite(qtdFavoritas) && qtdFavoritas >= MIN_DUELO_FAVORITAS;
}

function clamparRngFavoritas(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndiceFavoritas(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRngFavoritas(rng) * n));
}

/**
 * Códigos distintos (trim), ordem preservada. Ignora vazios e duplicatas.
 */
export function codigosDistintosFavoritas(
  codigos: readonly string[],
): string[] {
  const out: string[] = [];
  const vistos = new Set<string>();
  for (const c of codigos) {
    const t = typeof c === "string" ? c.trim() : "";
    if (!t || vistos.has(t)) continue;
    vistos.add(t);
    out.push(t);
  }
  return out;
}

/**
 * Sorteia 2 códigos IBGE distintos a partir das favoritas.
 *
 * Contrato: exige ≥ {@link MIN_DUELO_FAVORITAS} (=3) códigos distintos.
 * Com menos de 3 (inclui o caso &lt; 2) devolve `null` — com exatamente 2 o
 * Comparar já compara as duas; com 0/1 não há duelo.
 *
 * `rng` deve devolver um número em `[0, 1)` (padrão `Math.random`).
 * Os dois códigos devolvidos estão sempre na lista e são distintos.
 */
export function sortearDueloFavoritas(
  codigos: readonly string[],
  rng: () => number = Math.random,
): [string, string] | null {
  const distintos = codigosDistintosFavoritas(codigos);
  // < 3 cobre também o caso < 2 (contrato explícito do duelo de favoritas).
  if (distintos.length < MIN_DUELO_FAVORITAS) return null;

  const i = escolherIndiceFavoritas(distintos.length, rng);
  const primeiro = distintos[i]!;
  const resto = distintos.filter((_, j) => j !== i);
  const j = escolherIndiceFavoritas(resto.length, rng);
  const segundo = resto[j];
  if (!segundo) return null;
  return [primeiro, segundo];
}

/**
 * Markup do botão "Sortear duelo" do painel de Favoritas
 * (mesmo estilo visual de Comparar).
 */
export function botaoSortearDueloFavoritas(): string {
  const tip = "Sortear duas cidades favoritas para comparar";
  return (
    `<button type="button" class="busca-comparar-fav busca-sortear-duelo-fav" ` +
    `data-busca-sortear-duelo-fav ` +
    `title="${esc(tip)}" aria-label="${esc(tip)}">Sortear duelo</button>`
  );
}

/**
 * Hash `#/comparar?cidades=<c1>,<c2>` do duelo sorteado, ou `null`.
 * O clique no painel fecha o dropdown e navega para este hash.
 */
export function hashSortearDueloFavoritas(
  codigos: readonly string[],
  rng: () => number = Math.random,
): string | null {
  const par = sortearDueloFavoritas(codigos, rng);
  return par ? hashComparar(par) : null;
}

/** Opções do cabeçalho Favoritas (exportação CSV/resumo/PNG/link). */
export type OpcoesCabecalhoFavoritas = {
  /** Inclui Copiar link / resumo / Cartão PNG / Baixar CSV (≥1 favorita). */
  comExportacao?: boolean;
};

/**
 * Markup do cabeçalho "Favoritas" (Comparar, Sortear duelo, …).
 * Exportado para testes do painel sem montar o combobox completo.
 */
export function htmlCabecalhoFavoritas(
  codigos: readonly string[],
  opcoes: OpcoesCabecalhoFavoritas = {},
): string {
  const acoes: string[] = [];
  if (codigos.length >= 2) {
    acoes.push(
      `<button type="button" class="busca-comparar-fav" data-busca-comparar-fav="${esc(hashComparar(codigos.slice(0, 3)))}">Comparar</button>`,
    );
  }
  if (mostrarBotaoSortearDueloFavoritas(codigos.length)) {
    acoes.push(botaoSortearDueloFavoritas());
  }
  if (codigos.length >= 1 && opcoes.comExportacao) {
    acoes.push(botaoCopiarLinkFavoritos());
    acoes.push(botaoCopiarResumoFavoritos());
    acoes.push(botaoCartaoPngFavoritos());
    acoes.push(botaoBaixarCsvFavoritos());
  }
  if (mostrarBotaoLimparFavoritas(codigos.length)) {
    acoes.push(botaoLimparFavoritas());
  }
  return (
    `<li class="busca-cabecalho" role="presentation">` +
    `<span>Favoritas</span>` +
    `<span class="busca-cabecalho-acoes">${acoes.join("")}</span>` +
    `</li>`
  );
}

type BotaoLimparFavoritasEl = {
  textContent: string | null;
  setAttribute(name: string, value: string): void;
  removeAttribute(name: string): void;
  getAttribute(name: string): string | null;
};

/** Botão está no estado de confirmação inline (2º clique limpa). */
export function botaoLimparFavoritasConfirmando(
  botao: Pick<BotaoLimparFavoritasEl, "getAttribute">,
): boolean {
  return botao.getAttribute("data-confirmando") === "true";
}

/** Aplica / remove o estado de confirmação inline no botão Limpar. */
export function sincronizarBotaoLimparFavoritas(
  botao: BotaoLimparFavoritasEl,
  confirmando: boolean,
): void {
  if (confirmando) {
    botao.setAttribute("data-confirmando", "true");
    botao.textContent = "Confirmar?";
    botao.setAttribute("aria-label", "Confirmar limpeza das cidades favoritas");
  } else {
    botao.removeAttribute("data-confirmando");
    botao.textContent = "Limpar";
    botao.setAttribute("aria-label", "Limpar cidades favoritas");
  }
}

/**
 * Markup do botão "Limpar" do painel de Favoritas (confirmação inline de
 * dois cliques — sem `window.confirm`).
 */
export function botaoLimparFavoritas(confirmando = false): string {
  if (confirmando) {
    return (
      `<button type="button" class="busca-limpar" data-busca-limpar-fav ` +
      `data-confirmando="true" aria-label="Confirmar limpeza das cidades favoritas">` +
      `Confirmar?</button>`
    );
  }
  return (
    `<button type="button" class="busca-limpar" data-busca-limpar-fav ` +
    `aria-label="Limpar cidades favoritas">Limpar</button>`
  );
}

/**
 * Markup de um item da lista de busca (município pode trazer estrela compacta).
 * Reutiliza `botaoFavorito` só quando `tipo === "cidade"` e há `codigo`+`uf`.
 */
export function htmlItemSugestaoBusca(
  r: ItemSugestaoBusca,
  i: number,
  id = "busca-cidades",
  armazem?: ArmazemFavorito,
): string {
  const comFavorito =
    r.tipo === "cidade" &&
    typeof r.codigo === "string" &&
    /^\d{7}$/.test(r.codigo) &&
    Boolean((r.uf ?? r.detalhe)?.trim());
  const ufFav = (r.uf ?? r.detalhe).trim();
  const fav = comFavorito
    ? botaoFavoritoSugestaoBusca(r.codigo!, r.nome, ufFav, armazem)
    : "";
  return (
    `<li id="${id}-op-${i}" role="option" aria-selected="false" data-i="${i}" data-tipo="${esc(r.tipo)}">` +
    `<span class="busca-nome">` +
    (r.estrela && !fav
      ? `<span class="busca-estrela" aria-hidden="true" title="Favorita">★</span> `
      : "") +
    `${esc(r.nome)}</span>` +
    `<span class="busca-direita">` +
    `<span class="busca-uf busca-badge" data-busca-badge>${esc(r.detalhe)}</span>` +
    (fav ? ` ${fav}` : "") +
    `</span></li>`
  );
}

function deBusca(item: ItemBusca): ItemLista {
  return {
    tipo: item.tipo,
    nome: item.nome,
    detalhe: item.detalhe,
    href: item.hash,
    codigo: item.tipo === "cidade" ? item.codigo : undefined,
    uf: item.tipo === "cidade" ? item.uf : undefined,
  };
}

/**
 * Rótulos das páginas de frota nacional / rankings / dimensões temáticas
 * (paridade Ctrl+K / PRs #934–#938). Só hrefs reais — sem params inventados.
 */
const ROTULO_PAGINA_INTENCAO_HOME: Readonly<
  Record<string, Pick<ItemSugestaoBusca, "tipo" | "nome" | "detalhe">>
> = {
  [HASH_BRASIL]: {
    tipo: "brasil",
    nome: "Brasil",
    detalhe: "visão geral do país",
  },
  [HASH_BRASIL_COMBUSTIVEL_INTENCAO]: {
    tipo: "brasil",
    nome: "Combustível no Brasil",
    detalhe: "elétricos, híbridos, flex…",
  },
  [HASH_BRASIL_CORES_INTENCAO]: {
    tipo: "brasil",
    nome: "Cores no Brasil",
    detalhe: "cores mais comuns da frota",
  },
  [HASH_BRASIL_ANO_FABRICACAO_INTENCAO]: {
    tipo: "brasil",
    nome: "Ano de fabricação no Brasil",
    detalhe: "idade da frota nacional",
  },
  [HASH_BRASIL_TIPOS_INTENCAO]: {
    tipo: "brasil",
    nome: "Tipos de veículos no Brasil",
    detalhe: "automóveis, caminhões, ônibus…",
  },
  [HASH_BRASIL_HISTORICO_INTENCAO]: {
    tipo: "brasil",
    nome: "Histórico no Brasil",
    detalhe: "evolução da frota nacional",
  },
  [HASH_RANKING_INTENCAO]: {
    tipo: "ranking",
    nome: "Rankings",
    detalhe: "página",
  },
  [HASH_RANKING_MUNICIPIOS_INTENCAO]: {
    tipo: "ranking",
    nome: "Ranking de municípios",
    detalhe: "página",
  },
  [HASH_RANKING_ESTADOS_INTENCAO]: {
    tipo: "ranking",
    nome: "Ranking de estados",
    detalhe: "página",
  },
  [HASH_RANKING_MUNICIPIOS_POR_HABITANTE_INTENCAO]: {
    tipo: "ranking",
    nome: "Carros por habitante",
    detalhe: "ranking · municípios",
  },
  [HASH_RANKING_ESTADOS_POR_HABITANTE_INTENCAO]: {
    tipo: "ranking",
    nome: "Estados por habitante",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_MUNICIPIOS_MOTOS_POR_HABITANTE_INTENCAO]: {
    tipo: "ranking",
    nome: "Motos por habitante",
    detalhe: "ranking · municípios",
  },
  [HASH_RANKING_ESTADOS_MOTOS_POR_HABITANTE_INTENCAO]: {
    tipo: "ranking",
    nome: "Estados · motos por habitante",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_MUNICIPIOS_MOTOS_INTENCAO]: {
    tipo: "ranking",
    nome: "Cidades com mais motos",
    detalhe: "ranking · municípios",
  },
  [HASH_RANKING_ESTADOS_MOTOS_INTENCAO]: {
    tipo: "ranking",
    nome: "Estados com mais motos",
    detalhe: "ranking · estados",
  },
  [HASH_RANKING_MARCAS_INTENCAO]: {
    tipo: "ranking",
    nome: "Ranking de marcas",
    detalhe: "ranking · marcas",
  },
  [HASH_RANKING_MODELOS_INTENCAO]: {
    tipo: "ranking",
    nome: "Ranking de modelos",
    detalhe: "ranking · modelos",
  },
  [HASH_RANKING_MARCAS_MOTOS_INTENCAO]: {
    tipo: "ranking",
    nome: "Marcas de motos",
    detalhe: "ranking · motos",
  },
  [HASH_RANKING_MODELOS_MOTOS_INTENCAO]: {
    tipo: "ranking",
    nome: "Modelos de motos",
    detalhe: "ranking · motos",
  },
  [HASH_COMPARAR_INTENCAO]: {
    tipo: "ranking",
    nome: "Comparar",
    detalhe: "cidades lado a lado",
  },
  [HASH_COMPARAR_ESTADOS_INTENCAO]: {
    tipo: "ranking",
    nome: "Comparar estados",
    detalhe: "estados lado a lado",
  },
  [HASH_COMPARAR_REGIOES_INTENCAO]: {
    tipo: "ranking",
    nome: "Comparar regiões",
    detalhe: "regiões lado a lado",
  },
  [HASH_COMPARAR_MARCAS_INTENCAO]: {
    tipo: "ranking",
    nome: "Comparar marcas",
    detalhe: "marcas lado a lado",
  },
  [HASH_COMPARAR_MODELOS_INTENCAO]: {
    tipo: "ranking",
    nome: "Comparar modelos",
    detalhe: "modelos lado a lado",
  },
};

/**
 * Sugestões de frota nacional, rankings e dimensões temáticas (Brasil /
 * estado / região / município — inclui histórico e exclusivos de UF/região)
 * para a barra da Home, reusando `interpretarIntencaoBuscaGlobal`
 * (mesmo destino que o Ctrl+K).
 * Exclusivos de município / motos / marca+local / modelo ficam em `buscar()`.
 * Municípios precisam de `ctx.municipios` (UFs caem no fallback IBGE).
 */
export function sugestoesFrotaRankingHome(
  consulta: string,
  ctx?: {
    municipios?: Municipios;
    ufs?: Readonly<Record<string, string>>;
    /** Índice de marcas/modelos para duelos `#/comparar/marcas|modelos`. */
    marcas?: readonly ItemBusca[];
  },
): ItemSugestaoBusca[] {
  const municipios = ctx?.municipios ?? {};
  const ufs = ctx?.ufs ?? {};
  const marcas = ctx?.marcas;
  const intencao = interpretarIntencaoBuscaGlobal(consulta, {
    municipios,
    ufs,
    apelidos: APELIDOS_CIDADE_BUSCA,
    marcas,
  });
  const out: ItemSugestaoBusca[] = [];
  const vistos = new Set<string>();
  for (const href of intencao.paginasPrioritarias) {
    if (
      href !== HASH_BRASIL &&
      !ehHrefRankingIntencao(href) &&
      !ehHrefCompararIntencao(href) &&
      !ehHrefBrasilTematicoIntencao(href) &&
      !ehHrefEstadoRegiaoTematicoIntencao(href) &&
      !ehHrefMunicipioTematicoIntencao(href)
    ) {
      continue;
    }
    if (vistos.has(href)) continue;
    const rotuloFixo = ROTULO_PAGINA_INTENCAO_HOME[href];
    if (rotuloFixo) {
      vistos.add(href);
      out.push({ ...rotuloFixo, href });
      continue;
    }
    // Comparar com pares (`?itens=` / `?cidades=`) — rótulo dinâmico.
    if (ehHrefCompararIntencao(href) && href.includes("?")) {
      const base = href.split("?")[0] ?? href;
      const params = new URLSearchParams(href.split("?")[1] ?? "");
      if (base === HASH_COMPARAR_INTENCAO && params.has("cidades")) {
        const lista = (params.get("cidades") ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        const rotulos = lista.map((cod) => municipios[cod]?.nome ?? cod);
        vistos.add(href);
        out.push({
          tipo: "ranking",
          nome:
            rotulos.length >= 2
              ? `Comparar ${rotulos.join(" e ")}`
              : "Comparar",
          detalhe: "cidades lado a lado",
          href,
        });
        continue;
      }
      const itens = params.get("itens");
      const lista = (itens ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const rotulos =
        base === HASH_COMPARAR_MODELOS_INTENCAO
          ? lista.map((c) => c.split("/")[1] || c)
          : lista;
      const detalhe =
        base === HASH_COMPARAR_ESTADOS_INTENCAO
          ? "estados lado a lado"
          : base === HASH_COMPARAR_REGIOES_INTENCAO
            ? "regiões lado a lado"
            : base === HASH_COMPARAR_MARCAS_INTENCAO
              ? "marcas lado a lado"
              : base === HASH_COMPARAR_MODELOS_INTENCAO
                ? "modelos lado a lado"
                : "lado a lado";
      const nomePadrao =
        base === HASH_COMPARAR_ESTADOS_INTENCAO
          ? "Comparar estados"
          : base === HASH_COMPARAR_REGIOES_INTENCAO
            ? "Comparar regiões"
            : base === HASH_COMPARAR_MARCAS_INTENCAO
              ? "Comparar marcas"
              : base === HASH_COMPARAR_MODELOS_INTENCAO
                ? "Comparar modelos"
                : "Comparar";
      vistos.add(href);
      out.push({
        tipo: "ranking",
        nome:
          rotulos.length >= 2 ? `Comparar ${rotulos.join(" e ")}` : nomePadrao,
        detalhe,
        href,
      });
      continue;
    }
    const ctxTema = { municipios, ufs };
    const rankingMmUf = itemRankingMmUf(href, ctxTema);
    if (rankingMmUf) {
      vistos.add(href);
      out.push({
        tipo: "ranking",
        nome: rankingMmUf.titulo,
        detalhe: rankingMmUf.detalhe,
        href,
      });
      continue;
    }
    const temaEst = itemTemaEstadoRegiao(href, ctxTema);
    if (temaEst) {
      vistos.add(href);
      out.push({
        tipo: href.startsWith("#/regiao/") ? "regiao" : "estado",
        nome: temaEst.titulo,
        detalhe: temaEst.detalhe,
        href,
      });
      continue;
    }
    const temaMun = itemTemaMunicipio(href, ctxTema);
    if (!temaMun) continue;
    const codMatch = /^#\/municipio\/(\d{7})/i.exec(href);
    const codigo = codMatch?.[1];
    const mun = codigo ? municipios[codigo] : undefined;
    vistos.add(href);
    out.push({
      tipo: "cidade",
      nome: temaMun.titulo,
      detalhe: temaMun.detalhe,
      href,
      ...(codigo ? { codigo, uf: mun?.uf } : {}),
    });
  }
  return out;
}

/**
 * Resultados da busca da Home: intenções de frota/ranking no topo + fuzzy
 * (`buscar`), deduplicado por href. Mantém exclusivos / marca+local / modelo
 * de `buscar` e nunca inventa rotas.
 */
export function resultadosBuscaHome(
  consulta: string,
  indice: ItemBusca[],
  opcoes: {
    /** Liga sugestões de frota nacional / rankings (só a busca do topo). */
    comFrotaRanking?: boolean;
    /** Municípios para intenções temáticas `#/municipio/<cod>/<tema>`. */
    municipios?: Municipios;
    /** Nomes de UF (opcional; senão fallback IBGE na intenção). */
    ufs?: Readonly<Record<string, string>>;
    porTipo?: number;
    limite?: number;
  } = {},
): {
  sugestoes: ItemSugestaoBusca[];
  itensBusca: Array<ItemBusca | undefined>;
} {
  const porTipo = opcoes.porTipo ?? POR_TIPO;
  const limite = opcoes.limite ?? LIMITE;
  const municipios = opcoes.municipios ?? {};
  const ufs = opcoes.ufs ?? {};
  const marcasIndice = indice.filter(
    (i) => i.tipo === "marca" || i.tipo === "modelo",
  );
  const intencaoHome = opcoes.comFrotaRanking
    ? interpretarIntencaoBuscaGlobal(consulta, {
        municipios,
        ufs,
        apelidos: APELIDOS_CIDADE_BUSCA,
        marcas: marcasIndice,
      })
    : null;
  const prioridade = opcoes.comFrotaRanking
    ? sugestoesFrotaRankingHome(consulta, {
        municipios,
        ufs,
        marcas: marcasIndice,
      })
    : [];
  const hrefPrioridade = new Set(prioridade.map((s) => s.href));
  // Intenção estrutural limpa (comparar/ranking/tema): não mistura fuzzy.
  const suprimirFuzzy =
    !!intencaoHome &&
    !intencaoHome.consultaBusca.trim() &&
    intencaoHome.paginasPrioritarias.some(
      (h) =>
        ehHrefCompararIntencao(h) ||
        ehHrefRankingIntencao(h) ||
        ehHrefTematicoIntencao(h),
    );
  const fuzzy = suprimirFuzzy
    ? []
    : limitarPorTipo(buscar(indice, consulta, 200), porTipo, limite).filter(
        (it) => !hrefPrioridade.has(it.hash),
      );

  const sugestoes: ItemSugestaoBusca[] = [];
  const itens: Array<ItemBusca | undefined> = [];
  for (const s of prioridade) {
    if (sugestoes.length >= limite) break;
    sugestoes.push(s);
    itens.push(undefined);
  }
  for (const it of fuzzy) {
    if (sugestoes.length >= limite) break;
    sugestoes.push(deBusca(it));
    itens.push(it);
  }
  return { sugestoes, itensBusca: itens };
}

function deRecente(item: ItemRecente): ItemLista {
  return {
    tipo: item.tipo,
    nome: item.nome,
    detalhe: item.detalhe,
    href: item.href,
  };
}

function comoRecente(item: ItemLista): ItemRecente | null {
  const tipos: TipoRecente[] = [
    "cidade",
    "marca",
    "modelo",
    "estado",
    "regiao",
    "brasil",
    "destaques",
    "exclusivos",
  ];
  if (!tipos.includes(item.tipo as TipoRecente)) return null;
  return {
    tipo: item.tipo as TipoRecente,
    nome: item.nome,
    detalhe: item.detalhe,
    href: item.href,
  };
}

/**
 * Cria a busca dentro de `container`. Escolher um resultado abre a página dele.
 */
export function criarBusca(
  container: HTMLElement,
  indiceInicial: ItemBusca[],
  opcoes: OpcoesBusca = {},
): { limpar: () => void } {
  // CSS das listas de sugestões em chunk próprio (fora do index-*.css crítico).
  void import("./autocomplete-busca-moderno.css");
  const id = opcoes.id ?? "busca-cidades";
  const rotulo = opcoes.rotulo ?? "Buscar cidade, marca ou modelo";
  const painelVazio = !!opcoes.painelQuandoVazio;
  const municipios = opcoes.municipios;
  const frota = opcoes.frota;
  let indice = indiceInicial;
  container.classList.add("busca", "busca-moderna", "ac-busca");
  container.innerHTML =
    `<label class="sr-only" for="${id}">${esc(rotulo)}</label>` +
    `<input id="${id}" type="search" placeholder="${esc(rotulo)}…" autocomplete="off" spellcheck="false"` +
    ` role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-lista"` +
    (opcoes.dicaAtalho ? ` aria-keyshortcuts="/"` : "") +
    ` />` +
    (opcoes.dicaAtalho
      ? `<kbd class="busca-atalho" aria-hidden="true" title="Aperte / para buscar">/</kbd>`
      : "") +
    `<ul id="${id}-lista" class="busca-lista ac-lista" role="listbox" aria-label="Resultados da busca" hidden></ul>`;
  const input = container.querySelector<HTMLInputElement>("input")!;
  const lista = container.querySelector<HTMLUListElement>("ul")!;
  let resultados: ItemLista[] = [];
  /** Paralelo a `resultados` no modo busca; `undefined` = sugestão de página (frota/ranking). */
  let itensBusca: Array<ItemBusca | undefined> = [];
  let ativo = -1;
  let carregandoMais: Promise<void> | null = null;
  let maisCarregados = !opcoes.carregarMais;
  /** "busca" | "painel" — painel = Favoritas / Recentes / Sugestões. */
  let modo: "busca" | "painel" = "busca";
  /** Timer do estado "Confirmar?" do Limpar favoritas (~4s). */
  let timerConfirmacaoLimparFav: ReturnType<typeof setTimeout> | null = null;

  const marcarAtivo = () => {
    const itens = lista.querySelectorAll<HTMLElement>("li[data-i]");
    itens.forEach((li, i) => {
      li.setAttribute("aria-selected", String(i === ativo));
      if (i === ativo) li.scrollIntoView({ block: "nearest" });
    });
    if (ativo >= 0)
      input.setAttribute("aria-activedescendant", `${id}-op-${ativo}`);
    else input.removeAttribute("aria-activedescendant");
  };

  const cancelarConfirmacaoLimparFav = () => {
    if (timerConfirmacaoLimparFav != null) {
      clearTimeout(timerConfirmacaoLimparFav);
      timerConfirmacaoLimparFav = null;
    }
    const botao = lista.querySelector<HTMLButtonElement>(
      "[data-busca-limpar-fav]",
    );
    if (botao && botaoLimparFavoritasConfirmando(botao)) {
      sincronizarBotaoLimparFavoritas(botao, false);
    }
  };

  const fechar = () => {
    cancelarConfirmacaoLimparFav();
    lista.hidden = true;
    lista.classList.remove("rb-lista");
    input.setAttribute("aria-expanded", "false");
    ativo = -1;
    marcarAtivo();
  };

  const limpar = () => {
    input.value = "";
    resultados = [];
    itensBusca = [];
    modo = "busca";
    fechar();
  };

  const htmlItem = (r: ItemLista, i: number) => htmlItemSugestaoBusca(r, i, id);

  const cabecalhoFavoritas = (codigos: string[]) =>
    htmlCabecalhoFavoritas(codigos, {
      comExportacao: !!(frota && municipios),
    });

  const favoritasValidas = (): string[] => {
    if (!municipios) return [];
    return lerFavoritos().filter((c) => c in municipios);
  };

  const pintarHtml = (itens: ItemLista[], html: string, comChips = false) => {
    resultados = itens;
    ativo = -1;
    lista.classList.toggle("rb-lista", comChips);
    lista.innerHTML = html;
    lista.hidden = false;
    input.setAttribute("aria-expanded", "true");
    marcarAtivo();
  };

  const pintarLista = (itens: ItemLista[]) => {
    const aviso =
      modo === "busca" && !maisCarregados
        ? `<li class="busca-vazio" role="option" aria-disabled="true">Carregando marcas e modelos…</li>`
        : "";
    const corpo = itens.map(htmlItem).join("");
    if (!corpo && !aviso) {
      pintarHtml(
        [],
        `<li class="busca-vazio" role="option" aria-disabled="true">Nada encontrado</li>`,
      );
      return;
    }
    pintarHtml(itens, corpo + aviso);
  };

  const mostrarVazio = () => {
    if (!painelVazio) {
      fechar();
      return;
    }
    modo = "painel";
    const favs = favoritasValidas();
    const recentes = lerRecentes();
    const partes: string[] = [];
    const itens: ItemLista[] = [];

    if (favs.length && municipios) {
      partes.push(cabecalhoFavoritas(favs));
      for (const c of favs) {
        const m = municipios[c]!;
        const item: ItemLista = {
          tipo: "cidade",
          nome: m.nome,
          detalhe: m.uf,
          href: hashMunicipio(c, m.nome),
          codigo: c,
          uf: m.uf,
        };
        partes.push(htmlItem(item, itens.length));
        itens.push(item);
      }
    }

    if (recentes.length) {
      partes.push(htmlCabecalhoRecentes(true));
      for (const r of recentes) {
        const item = deRecente(r);
        partes.push(htmlChipRecente(r, itens.length, id));
        itens.push(item);
      }
    } else {
      partes.push(htmlCabecalhoSugestoes());
      for (const r of SUGESTOES_RAPIDAS) {
        const item = deRecente(r);
        partes.push(htmlChipRecente(r, itens.length, id));
        itens.push(item);
      }
    }

    pintarHtml(itens, partes.join(""), true);
  };

  const atualizar = () => {
    const q = input.value.trim();
    if (!q) {
      itensBusca = [];
      if (painelVazio && document.activeElement === input) mostrarVazio();
      else fechar();
      return;
    }
    modo = "busca";
    // Frota nacional / rankings / temas territoriais: mesma intenção do Ctrl+K.
    const { sugestoes, itensBusca: paralelos } = resultadosBuscaHome(
      input.value,
      indice,
      {
        comFrotaRanking: painelVazio,
        municipios,
        porTipo: POR_TIPO,
        limite: LIMITE,
      },
    );
    itensBusca = paralelos;
    pintarLista(sugestoes);
  };

  const garantirMais = () => {
    if (maisCarregados || carregandoMais || !opcoes.carregarMais) return;
    carregandoMais = opcoes
      .carregarMais()
      .then((mais) => {
        indice = indiceInicial.concat(mais);
        maisCarregados = true;
        if (document.activeElement === input && input.value.trim()) atualizar();
      })
      .catch((e: unknown) => {
        console.error(e);
        maisCarregados = true;
      });
  };

  const escolher = (i: number) => {
    const r = resultados[i];
    if (!r) return;
    if (painelVazio) {
      const recente = comoRecente(r);
      if (recente) adicionarRecente(recente);
    }
    const original = modo === "busca" ? itensBusca[i] : undefined;
    limpar();
    input.blur();
    if (opcoes.aoEscolher && original) opcoes.aoEscolher(original);
    else window.location.hash = r.href;
  };

  input.addEventListener("input", () => {
    garantirMais();
    atualizar();
  });
  input.addEventListener("focus", () => {
    garantirMais();
    if (input.value.trim()) atualizar();
    else if (painelVazio) mostrarVazio();
  });
  input.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (lista.hidden) {
        if (input.value.trim()) atualizar();
        else if (painelVazio) mostrarVazio();
      }
      if (!resultados.length) return;
      e.preventDefault();
      ativo = moverAtivo(
        ativo,
        e.key === "ArrowDown" ? 1 : -1,
        resultados.length,
      );
      marcarAtivo();
    } else if (e.key === "Enter") {
      if (lista.hidden || !resultados.length) return;
      e.preventDefault();
      escolher(ativo >= 0 ? ativo : 0);
    } else if (e.key === "Escape") {
      const limparFav = lista.querySelector<HTMLButtonElement>(
        "[data-busca-limpar-fav]",
      );
      if (limparFav && botaoLimparFavoritasConfirmando(limparFav)) {
        e.preventDefault();
        cancelarConfirmacaoLimparFav();
        return;
      }
      if (!lista.hidden) fechar();
      else limpar();
    }
  });
  lista.addEventListener("mousedown", (e) => {
    // Mantém o foco no campo até o clique ser tratado.
    e.preventDefault();
    // Estrela: não deixa o mousedown “roubar” o foco nem fechar o dropdown.
    if (cliqueEhFavoritoSugestao(e.target)) e.stopPropagation();
  });
  lista.addEventListener("click", (e) => {
    const alvo = e.target as HTMLElement;
    // Favoritar/desfavoritar: `ligarBotoesFavorito` trata; não navega.
    if (cliqueEhFavoritoSugestao(alvo)) return;
    const limparFavBtn = alvo.closest<HTMLButtonElement>(
      "[data-busca-limpar-fav]",
    );
    if (limparFavBtn) {
      e.preventDefault();
      if (botaoLimparFavoritasConfirmando(limparFavBtn)) {
        if (timerConfirmacaoLimparFav != null) {
          clearTimeout(timerConfirmacaoLimparFav);
          timerConfirmacaoLimparFav = null;
        }
        limparFavoritos();
        mostrarVazio();
        return;
      }
      sincronizarBotaoLimparFavoritas(limparFavBtn, true);
      if (timerConfirmacaoLimparFav != null) {
        clearTimeout(timerConfirmacaoLimparFav);
      }
      timerConfirmacaoLimparFav = setTimeout(() => {
        timerConfirmacaoLimparFav = null;
        if (
          limparFavBtn.isConnected &&
          botaoLimparFavoritasConfirmando(limparFavBtn)
        ) {
          sincronizarBotaoLimparFavoritas(limparFavBtn, false);
        }
      }, MS_CONFIRMAR_LIMPAR_FAVORITAS);
      return;
    }
    if (alvo.closest("[data-busca-limpar]")) {
      e.preventDefault();
      limparRecentes();
      mostrarVazio();
      return;
    }
    if (alvo.closest("[data-busca-baixar-csv-fav]")) {
      e.preventDefault();
      if (frota && municipios) {
        const favs = favoritasValidas();
        if (favs.length >= 1) baixarCsvFavoritos(favs, { municipios, frota });
      }
      return;
    }
    if (alvo.closest("[data-busca-cartao-png-fav]")) {
      e.preventDefault();
      if (!frota || !municipios) return;
      const favs = favoritasValidas();
      if (favs.length < 1) return;
      // Gerador do cartão PNG só é carregado no clique.
      const cidades = cidadesFavoritasParaResumo(favs, { municipios, frota });
      const mes = frota.mes;
      const tema = temaAtual();
      void import("./cartao-favoritas-png")
        .then((cartao) => {
          const modelo = cartao.prepararCartaoFavoritasPng(cidades, mes);
          if (!modelo) return;
          return cartao.baixarCartaoFavoritasPng(modelo, tema);
        })
        .catch((erro: unknown) => {
          console.error(erro);
        });
      return;
    }
    const copiarLink = alvo.closest<HTMLElement>(
      "[data-busca-copiar-link-fav]",
    );
    if (copiarLink) {
      e.preventDefault();
      if (!municipios) return;
      const favs = favoritasValidas();
      if (favs.length < 1) return;
      void copiarLinkFavoritos(copiarLink, favs, municipios);
      return;
    }
    const copiarResumo = alvo.closest<HTMLElement>(
      "[data-busca-copiar-resumo-fav]",
    );
    if (copiarResumo) {
      e.preventDefault();
      if (!frota || !municipios) return;
      const favs = favoritasValidas();
      if (favs.length < 1) return;
      const texto = gerarResumoFavoritas({
        mes: frota.mes,
        cidades: cidadesFavoritasParaResumo(favs, { municipios, frota }),
        url: urlFavoritas(favs, municipios),
      });
      if (!texto) return;
      void copiarTexto(texto).then((ok) =>
        mostrarAviso(copiarResumo, ok ? TEXTO_RESUMO_COPIADO : TEXTO_FALHOU),
      );
      return;
    }
    const comparar = alvo.closest<HTMLElement>("[data-busca-comparar-fav]");
    if (comparar) {
      e.preventDefault();
      const href = comparar.getAttribute("data-busca-comparar-fav");
      if (href) {
        limpar();
        input.blur();
        window.location.hash = href;
      }
      return;
    }
    if (alvo.closest("[data-busca-sortear-duelo-fav]")) {
      e.preventDefault();
      const href = hashSortearDueloFavoritas(favoritasValidas());
      if (href) {
        limpar();
        input.blur();
        window.location.hash = href;
      }
      return;
    }
    const li = alvo.closest<HTMLElement>("li[data-i]");
    if (li) escolher(Number(li.dataset.i));
  });
  input.addEventListener("blur", () => {
    window.setTimeout(() => {
      // Não fecha se o campo já voltou a ter foco (ex.: atalho "/" logo após escolher).
      if (document.activeElement === input) return;
      fechar();
    }, 100);
  });
  window.addEventListener("hashchange", limpar);
  return { limpar };
}
