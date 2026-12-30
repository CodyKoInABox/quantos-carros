/**
 * UX de `#/destaques`: links pré-filtrados para `#/pesquisa`, chrome dos
 * cartões (badge, contexto, ações) e helpers de filtro. Mantém carros e
 * motos exclusivos estritamente separados e nunca inclui
 * "Sem modelo informado".
 *
 * Importado só pelo chunk de destaques (não pelo bundle inicial).
 */

import "./destaques-ux-moderno.css";
import "./destaques-temas-moderno.css";

import { eModeloSemInformacao } from "./dados-mm";
import {
  MAPA_CARTAO_DESTAQUE,
  ROTULOS_TEMA_DESTAQUES,
  type FiltroDestaques,
  type IdCartaoDestaque,
  type TemaDestaques,
} from "./destaques-temas";
import { formatarInteiro, formatarPorMil } from "./format";
import { esc } from "./html";
import { linkMapa } from "./link-mapa";
import { linkMapaFoco } from "./foco-mapa";
import {
  ESTADO_PESQUISA_PADRAO,
  hashPesquisa,
  type EstadoPesquisa,
  type LocalPesquisa,
} from "./pesquisa";
import { renderizarSkeletonLista } from "./skeleton";

/** Critério de Pesquisa associado a um cartão (sem `local`). */
export type CriterioPesquisaDestaque = Partial<
  Omit<EstadoPesquisa, "local" | "q">
>;

/**
 * Mapa estável cartão → critérios de `#/pesquisa`. Só slugs oficiais das
 * dimensões SENATRAN / tipos / marcas. Cartões sem critério direto (extremos
 * de frota, crescimento, líderes genéricos) usam só o recorte geográfico.
 */
export const CRITERIO_PESQUISA_CARTAO: Readonly<
  Partial<Record<IdCartaoDestaque, CriterioPesquisaDestaque>>
> = {
  "autos-por-mil": { tipo: "AUTOMOVEL" },
  "autos-pct": { tipo: "AUTOMOVEL" },
  "motos-por-mil": { tipo: "MOTOCICLETA" },
  "motos-pct": { tipo: "MOTOCICLETA" },
  "caminhoes-por-mil": { tipo: "CAMINHAO" },
  "caminhoes-pct": { tipo: "CAMINHAO" },
  "onibus-por-mil": { tipo: "ONIBUS" },
  "onibus-pct": { tipo: "ONIBUS" },
  "caminhonetes-por-mil": { tipo: "CAMINHONETE" },
  "caminhonetes-pct": { tipo: "CAMINHONETE" },
  eletricos: { combustivel: "eletrico" },
  diesel: { combustivel: "diesel" },
  gnv: { combustivel: "gas-natural-veicular" },
  flex: { combustivel: "alcool-gasolina" },
  etanol: { combustivel: "alcool" },
  gasolina: { combustivel: "gasolina" },
  "gasolina-eletrico": { combustivel: "gasolina-eletrico" },
  "gasolina-alcool-eletrico": { combustivel: "gasolina-alcool-eletrico" },
  "hibrido-plug-in": { combustivel: "hibrido-plug-in" },
  "gasolina-alcool-gas-natural": {
    combustivel: "gasolina-alcool-gas-natural",
  },
  "gasolina-gas-natural-veicular": {
    combustivel: "gasolina-gas-natural-veicular",
  },
  hibrido: { combustivel: "hibrido" },
  "diesel-eletrico": { combustivel: "diesel-eletrico" },
  "alcool-gas-natural-veicular": {
    combustivel: "alcool-gas-natural-veicular",
  },
  "eletrico-fonte-externa": { combustivel: "eletrico-fonte-externa" },
  "eletrico-fonte-interna": { combustivel: "eletrico-fonte-interna" },
  "gasol-gas-natural-combustivel": {
    combustivel: "gasol-gas-natural-combustivel",
  },
  "gas-metano": { combustivel: "gas-metano" },
  "alcool-gas-natural-combustivel": {
    combustivel: "alcool-gas-natural-combustivel",
  },
  "diesel-gas-natural-veicular": {
    combustivel: "diesel-gas-natural-veicular",
  },
  gasogenio: { combustivel: "gasogenio" },
  "gas-natural-liquefeito": { combustivel: "gas-natural-liquefeito" },
  "diesel-gas-natural-combustivel": {
    combustivel: "diesel-gas-natural-combustivel",
  },
  "celula-combustivel": { combustivel: "celula-combustivel" },
  "etanol-eletrico": { combustivel: "etanol-eletrico" },
  "hibrido-gas-natural-veicular": {
    combustivel: "hibrido-gas-natural-veicular",
  },
  // Alta potência (200+ cv) soma várias faixas — Pesquisa abre no recorte sem
  // slug inventado; faixas individuais usam os slugs oficiais de dim/meta.json.
  "potencia-acima-500": { potencia: "acima-500" },
  "potencia-301-500": { potencia: "301-500" },
  "potencia-201-300": { potencia: "201-300" },
  "potencia-151-200": { potencia: "151-200" },
  "potencia-126-150": { potencia: "126-150" },
  "potencia-101-125": { potencia: "101-125" },
  "potencia-76-100": { potencia: "76-100" },
  "potencia-51-75": { potencia: "51-75" },
  "potencia-21-50": { potencia: "21-50" },
  "potencia-ate-20": { potencia: "ate-20" },
  colecao: { especie: "colecao" },
  carga: { especie: "carga" },
  misto: { especie: "misto" },
  tracao: { especie: "tracao" },
  especial: { especie: "especial" },
  corrida: { especie: "corrida" },
  passageiro: { especie: "passageiro" },
  "alienacao-fiduciaria": { restricao: "alienacao-fiduciaria" },
  // Slug oficial do SENATRAN (com o typo histórico "judical").
  "restricao-judicial": { restricao: "restricao-judical" },
  "restricao-roubo-furto": { restricao: "restricao-por-roubo-e-furto" },
  "sem-restricao": { restricao: "sem-restricao" },
  "beneficio-tributario": {
    restricao: "restricao-beneficiario-tributario",
  },
  arrendamento: { restricao: "arrendamento" },
  "restricao-administrativa": { restricao: "restricao-administrativa" },
  "reserva-de-dominio": { restricao: "reserva-de-dominio" },
  penhor: { restricao: "penhor" },
  "baixa-alienacao-judicial": {
    restricao: "baixa-alienacao-por-ordem-judicial",
  },
  brancos: { cor: "branca" },
  pretos: { cor: "preta" },
  prata: { cor: "prata" },
  vermelhos: { cor: "vermelha" },
  cinza: { cor: "cinza" },
  azul: { cor: "azul" },
  verde: { cor: "verde" },
  amarelo: { cor: "amarela" },
  marrom: { cor: "marrom" },
  laranja: { cor: "laranja" },
  bege: { cor: "bege" },
  dourada: { cor: "dourada" },
  roxa: { cor: "roxa" },
  rosa: { cor: "rosa" },
  grena: { cor: "grena" },
  fantasia: { cor: "fantasia" },
  // Pesados = 3+ eixos; Pesquisa não tem slug agregado — abre no eixos=3.
  pesados: { eixos: "3" },
  "eixos-2": { eixos: "2" },
  "eixos-1": { eixos: "1" },
  "eixos-3": { eixos: "3" },
  "eixos-4": { eixos: "4" },
  "eixos-5-ou-mais": { eixos: "5-ou-mais" },
  "carros-exclusivos": { comModelo: true },
  "motos-exclusivas": { comModelo: true },
  "modelos-lideres": { comModelo: true },
  "modelos-mais-novos": { comModelo: true },
  "modelos-mais-antigos": { comModelo: true },
  "modelos-mais-importados": { comModelo: true },
  "modelos-mais-espalhados": { comModelo: true },
};

/** Local de Pesquisa a partir do recorte geográfico dos Destaques. */
export function localPesquisaDestaques(filtro: FiltroDestaques): LocalPesquisa {
  if (filtro.uf) return { tipo: "uf", uf: filtro.uf.toUpperCase() };
  if (filtro.regiao) return { tipo: "regiao", slug: filtro.regiao };
  return { tipo: "brasil" };
}

/** `#/pesquisa` no recorte atual, com critério opcional. */
export function hashPesquisaDestaques(
  filtro: FiltroDestaques,
  criterio: CriterioPesquisaDestaque = {},
): string {
  return hashPesquisa({
    ...ESTADO_PESQUISA_PADRAO,
    local: localPesquisaDestaques(filtro),
    ...criterio,
  });
}

/** Link `#/pesquisa` pré-filtrado para o cartão (ou só o recorte). */
export function hashPesquisaDoCartaoDestaque(
  id: IdCartaoDestaque,
  filtro: FiltroDestaques,
  extra: CriterioPesquisaDestaque = {},
): string {
  const base = CRITERIO_PESQUISA_CARTAO[id] ?? {};
  return hashPesquisaDestaques(filtro, { ...base, ...extra });
}

/** Âncora "Explorar na Pesquisa" (pt-BR) — ação secundária tipográfica. */
export function linkExplorarNaPesquisa(
  id: IdCartaoDestaque,
  filtro: FiltroDestaques,
  extra: CriterioPesquisaDestaque = {},
): string {
  return (
    `<a class="dst-acao-rapida" data-dst-acao="explorar-na-pesquisa"` +
    ` href="${esc(hashPesquisaDoCartaoDestaque(id, filtro, extra))}"` +
    ` title="Abrir a Pesquisa com o recorte deste destaque">` +
    `Explorar na Pesquisa</a>`
  );
}

/** Mapa do recorte geográfico ativo. */
export function hrefMapaRecorteDestaques(filtro: FiltroDestaques): string {
  if (filtro.uf) return linkMapaFoco({ tipo: "uf", uf: filtro.uf });
  if (filtro.regiao)
    return linkMapaFoco({ tipo: "regiao", slug: filtro.regiao });
  return linkMapa();
}

/** Badge do tema do cartão (nunca "Todos"). */
export function badgeTemaCartao(id: IdCartaoDestaque): string {
  const meta = MAPA_CARTAO_DESTAQUE.get(id);
  if (!meta) return "";
  const rotulo = ROTULOS_TEMA_DESTAQUES[meta.tema];
  return (
    `<span class="dst-badge" data-dst-tema-badge="${esc(meta.tema)}">` +
    `${esc(rotulo)}</span>`
  );
}

/**
 * Contexto curto de comparação com a média / Brasil a partir de números
 * oficiais já calculados (nunca inventa valores).
 */
export function textoContextoComparacao(opcoes: {
  liderNome?: string;
  liderUf?: string;
  valorLider?: number;
  mediaBrasil?: number | null;
  formato?: "inteiro" | "por-mil" | "pct" | "pct-variacao";
  rotuloMedia?: string;
}): string {
  const partes: string[] = [];
  if (opcoes.liderNome) {
    const uf = opcoes.liderUf ? ` (${opcoes.liderUf})` : "";
    partes.push(`Líder: ${opcoes.liderNome}${uf}`);
  }
  const media = opcoes.mediaBrasil;
  if (
    typeof media === "number" &&
    Number.isFinite(media) &&
    typeof opcoes.valorLider === "number" &&
    Number.isFinite(opcoes.valorLider)
  ) {
    const fmt = opcoes.formato ?? "pct";
    const fmtNum = (v: number): string => {
      switch (fmt) {
        case "inteiro":
          return formatarInteiro(v);
        case "por-mil":
          return formatarPorMil(v);
        case "pct":
        case "pct-variacao":
          return (
            new Intl.NumberFormat("pt-BR", {
              minimumFractionDigits: 1,
              maximumFractionDigits: 1,
            }).format(v) + "%"
          );
      }
    };
    const rotulo = opcoes.rotuloMedia ?? "média do Brasil";
    if (media > 0 && fmt !== "pct-variacao") {
      const razao = opcoes.valorLider / media;
      if (razao >= 1.05) {
        partes.push(
          `${fmtNum(opcoes.valorLider)} · ${razao.toLocaleString("pt-BR", { maximumFractionDigits: 1 })}× a ${rotulo} (${fmtNum(media)})`,
        );
      } else {
        partes.push(
          `${fmtNum(opcoes.valorLider)} · ${rotulo}: ${fmtNum(media)}`,
        );
      }
    } else {
      partes.push(`${rotulo}: ${fmtNum(media)}`);
    }
  }
  return partes.join(" · ");
}

/** HTML do contexto (omitido se vazio). */
export function htmlContextoComparacao(texto: string): string {
  const t = texto.trim();
  if (!t) return "";
  return `<p class="dst-contexto" data-dst-contexto>${esc(t)}</p>`;
}

/**
 * Garante que listas de modelos destacados nunca incluam
 * "Sem modelo informado".
 */
export function filtrarModelosInformados<
  T extends { nome: string; slug: string },
>(itens: readonly T[]): T[] {
  return itens.filter((m) => !eModeloSemInformacao(m));
}

/** Primeiro modelo com nome informado (ou null). */
export function primeiroModeloInformado<
  T extends { nome: string; slug: string },
>(itens: readonly T[]): T | null {
  return filtrarModelosInformados(itens)[0] ?? null;
}

/** Skeleton compacto dentro de um cartão em carregamento. */
export function htmlSkeletonCartaoDestaque(linhas = 3): string {
  return renderizarSkeletonLista(linhas);
}

/** Tema canônico do cartão (para `data-dst-tema`). */
export function temaDoCartao(
  id: IdCartaoDestaque,
): Exclude<TemaDestaques, "todos"> | null {
  return MAPA_CARTAO_DESTAQUE.get(id)?.tema ?? null;
}

/**
 * Carros e motos exclusivos nunca compartilham o mesmo cartão / total.
 * Helper usado nos testes de garantia.
 */
export function idsExclusivosSeparados(): {
  carros: IdCartaoDestaque;
  motos: IdCartaoDestaque;
} {
  return { carros: "carros-exclusivos", motos: "motos-exclusivas" };
}
