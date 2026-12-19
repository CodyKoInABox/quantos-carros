/**
 * Destaques e recordes do Brasil: contas puras a partir dos dados já existentes
 * (frota, histórico, dimensões, marcas/modelos). Inclui o HTML do nome + estrela
 * compacta nas linhas de município dos cartões de `#/destaques`.
 */

import { normalizar } from "./busca";
import type { Dados } from "./dados";
import type { CategoriaDim, NacionalDim } from "./dim";
import type { MapaDim } from "./dim-mapa";
import {
  exclusivosDoBrasil,
  filtrarExclusivosPorGrupo,
  type TipoExclusivo,
} from "./exclusivos";
import { botaoFavorito } from "./favoritos";
import { esc } from "./html";
import type { IndiceMM } from "./mm";
import {
  deOrdemLegadaMM,
  ESTADO_MM_PADRAO,
  hashRankingMM,
  linkCompararTopMM,
  MINIMO_AUTOMATICO,
  montarRankingMM,
  type DetalhesMM,
  type ItemRankingMM,
  type OrdemRankingMM,
} from "./ranking-mm";
import {
  montarRankingMunicipios,
  reconciliarRegiaoUf,
  type ExtrasRanking,
  type LinhaRankingMunicipio,
} from "./ranking-municipios";
import { REGIOES, agregarLugar, regiaoPorSlug } from "./regiao-estado";
import { HASH_DESTAQUES, hashMunicipio, slugNome } from "./rotas";

/** Reexport para testes dos atalhos MM nos cartões de destaques. */
export { linkCompararTopMM, MINIMO_AUTOMATICO };

/** População mínima para recordes de densidade, crescimento e eletrificação. */
export const POP_MINIMA_DESTAQUES = 50_000;

export { HASH_DESTAQUES };

/** Mês base do mapa de crescimento (primeiro recorte da série histórica). */
export const MES_COMPARAR_CRESCIMENTO = "2013-12";

/** Recorte geográfico da página `#/destaques` (Brasil, região ou UF). */
export interface FiltroDestaques {
  regiao: string | null;
  uf: string | null;
}

export const FILTRO_DESTAQUES_PADRAO: FiltroDestaques = {
  regiao: null,
  uf: null,
};

/**
 * Temas dos cartões em `#/destaques` (filtro navegável via `?tema=`).
 * `"todos"` é o padrão e omite o parâmetro na URL.
 */
export const TEMAS_DESTAQUES = [
  "todos",
  "frota-motorizacao",
  "tipos-veiculo",
  "combustivel",
  "perfil-restricoes",
  "marcas-modelos",
] as const;

export type TemaDestaques = (typeof TEMAS_DESTAQUES)[number];

export const TEMA_DESTAQUES_PADRAO: TemaDestaques = "todos";

/** Rótulos curtos dos chips de tema. */
export const ROTULOS_TEMA_DESTAQUES: Record<TemaDestaques, string> = {
  todos: "Todos",
  "frota-motorizacao": "Frota e motorização",
  "tipos-veiculo": "Tipos de veículo",
  combustivel: "Combustível",
  "perfil-restricoes": "Perfil e restrições",
  "marcas-modelos": "Marcas e modelos",
};

/** Seção visual da página onde o cartão aparece. */
export type SecaoDestaques = "municipios" | "evolucao" | "marcas";

/** Identificador estável de cada cartão (100% cobertos por um tema). */
export type IdCartaoDestaque =
  | "maior-frota"
  | "menor-frota"
  | "menos-veiculos-por-mil"
  | "autos-por-mil"
  | "autos-pct"
  | "motos-por-mil"
  | "motos-pct"
  | "caminhoes-por-mil"
  | "caminhoes-pct"
  | "onibus-por-mil"
  | "onibus-pct"
  | "caminhonetes-por-mil"
  | "caminhonetes-pct"
  | "crescimento"
  | "menor-crescimento"
  | "eletricos"
  | "diesel"
  | "gnv"
  | "flex"
  | "etanol"
  | "gasolina"
  | "gasolina-eletrico"
  | "gasolina-alcool-eletrico"
  | "hibrido-plug-in"
  | "gasolina-alcool-gas-natural"
  | "gasolina-gas-natural-veicular"
  | "hibrido"
  | "diesel-eletrico"
  | "alcool-gas-natural-veicular"
  | "eletrico-fonte-externa"
  | "eletrico-fonte-interna"
  | "gasol-gas-natural-combustivel"
  | "gas-metano"
  | "alcool-gas-natural-combustivel"
  | "diesel-gas-natural-veicular"
  | "gasogenio"
  | "gas-natural-liquefeito"
  | "diesel-gas-natural-combustivel"
  | "celula-combustivel"
  | "etanol-eletrico"
  | "hibrido-gas-natural-veicular"
  | "alta-potencia"
  | "potencia-acima-500"
  | "potencia-301-500"
  | "potencia-201-300"
  | "potencia-151-200"
  | "potencia-126-150"
  | "potencia-101-125"
  | "potencia-76-100"
  | "potencia-51-75"
  | "potencia-21-50"
  | "potencia-ate-20"
  | "colecao"
  | "carga"
  | "misto"
  | "tracao"
  | "especial"
  | "corrida"
  | "passageiro"
  | "alienacao-fiduciaria"
  | "restricao-judicial"
  | "restricao-roubo-furto"
  | "sem-restricao"
  | "beneficio-tributario"
  | "arrendamento"
  | "restricao-administrativa"
  | "reserva-de-dominio"
  | "penhor"
  | "baixa-alienacao-judicial"
  | "brancos"
  | "pretos"
  | "prata"
  | "vermelhos"
  | "cinza"
  | "azul"
  | "verde"
  | "amarelo"
  | "marrom"
  | "laranja"
  | "bege"
  | "dourada"
  | "roxa"
  | "rosa"
  | "grena"
  | "fantasia"
  | "pesados"
  | "eixos-2"
  | "eixos-1"
  | "eixos-3"
  | "eixos-4"
  | "eixos-5-ou-mais"
  | "cor-predominante"
  | "combustivel-predominante"
  | "marcas-lideres"
  | "modelos-lideres"
  | "marcas-mais-novas"
  | "marcas-mais-antigas"
  | "marcas-mais-importadas"
  | "marcas-mais-espalhadas"
  | "modelos-mais-novos"
  | "modelos-mais-antigos"
  | "modelos-mais-importados"
  | "modelos-mais-espalhados"
  | "carros-exclusivos"
  | "motos-exclusivas";

export interface CartaoDestaqueMeta {
  id: IdCartaoDestaque;
  /** Tema temático (nunca `"todos"`). */
  tema: Exclude<TemaDestaques, "todos">;
  secao: SecaoDestaques;
}

/**
 * Catálogo completo dos cartões de `#/destaques`. Todo cartão pertence a
 * exatamente um tema (além de `"todos"`).
 */
export const CARTOES_DESTAQUES: readonly CartaoDestaqueMeta[] = [
  { id: "maior-frota", tema: "frota-motorizacao", secao: "municipios" },
  { id: "menor-frota", tema: "frota-motorizacao", secao: "municipios" },
  {
    id: "menos-veiculos-por-mil",
    tema: "frota-motorizacao",
    secao: "municipios",
  },
  { id: "autos-por-mil", tema: "tipos-veiculo", secao: "municipios" },
  { id: "autos-pct", tema: "tipos-veiculo", secao: "municipios" },
  { id: "motos-por-mil", tema: "tipos-veiculo", secao: "municipios" },
  { id: "motos-pct", tema: "tipos-veiculo", secao: "municipios" },
  { id: "caminhoes-por-mil", tema: "tipos-veiculo", secao: "municipios" },
  { id: "caminhoes-pct", tema: "tipos-veiculo", secao: "municipios" },
  { id: "onibus-por-mil", tema: "tipos-veiculo", secao: "municipios" },
  { id: "onibus-pct", tema: "tipos-veiculo", secao: "municipios" },
  { id: "caminhonetes-por-mil", tema: "tipos-veiculo", secao: "municipios" },
  { id: "caminhonetes-pct", tema: "tipos-veiculo", secao: "municipios" },
  { id: "crescimento", tema: "frota-motorizacao", secao: "evolucao" },
  { id: "menor-crescimento", tema: "frota-motorizacao", secao: "evolucao" },
  { id: "eletricos", tema: "combustivel", secao: "evolucao" },
  { id: "diesel", tema: "combustivel", secao: "evolucao" },
  { id: "gnv", tema: "combustivel", secao: "evolucao" },
  { id: "flex", tema: "combustivel", secao: "evolucao" },
  { id: "etanol", tema: "combustivel", secao: "evolucao" },
  { id: "gasolina", tema: "combustivel", secao: "evolucao" },
  // Híbridos logo depois dos combustíveis convencionais (eletrificados começam aqui).
  { id: "gasolina-eletrico", tema: "combustivel", secao: "evolucao" },
  { id: "gasolina-alcool-eletrico", tema: "combustivel", secao: "evolucao" },
  { id: "hibrido-plug-in", tema: "combustivel", secao: "evolucao" },
  {
    id: "gasolina-alcool-gas-natural",
    tema: "combustivel",
    secao: "evolucao",
  },
  {
    id: "gasolina-gas-natural-veicular",
    tema: "combustivel",
    secao: "evolucao",
  },
  { id: "hibrido", tema: "combustivel", secao: "evolucao" },
  { id: "diesel-eletrico", tema: "combustivel", secao: "evolucao" },
  {
    id: "alcool-gas-natural-veicular",
    tema: "combustivel",
    secao: "evolucao",
  },
  {
    id: "eletrico-fonte-externa",
    tema: "combustivel",
    secao: "evolucao",
  },
  {
    id: "eletrico-fonte-interna",
    tema: "combustivel",
    secao: "evolucao",
  },
  {
    id: "gasol-gas-natural-combustivel",
    tema: "combustivel",
    secao: "evolucao",
  },
  {
    id: "gas-metano",
    tema: "combustivel",
    secao: "evolucao",
  },
  {
    id: "alcool-gas-natural-combustivel",
    tema: "combustivel",
    secao: "evolucao",
  },
  {
    id: "diesel-gas-natural-veicular",
    tema: "combustivel",
    secao: "evolucao",
  },
  {
    id: "gasogenio",
    tema: "combustivel",
    secao: "evolucao",
  },
  {
    id: "gas-natural-liquefeito",
    tema: "combustivel",
    secao: "evolucao",
  },
  {
    id: "diesel-gas-natural-combustivel",
    tema: "combustivel",
    secao: "evolucao",
  },
  {
    id: "celula-combustivel",
    tema: "combustivel",
    secao: "evolucao",
  },
  {
    id: "etanol-eletrico",
    tema: "combustivel",
    secao: "evolucao",
  },
  {
    id: "hibrido-gas-natural-veicular",
    tema: "combustivel",
    secao: "evolucao",
  },
  { id: "alta-potencia", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "potencia-acima-500", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "potencia-301-500", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "potencia-201-300", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "potencia-151-200", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "potencia-126-150", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "potencia-101-125", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "potencia-76-100", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "potencia-51-75", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "potencia-21-50", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "potencia-ate-20", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "colecao", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "carga", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "misto", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "tracao", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "especial", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "corrida", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "passageiro", tema: "perfil-restricoes", secao: "evolucao" },
  {
    id: "alienacao-fiduciaria",
    tema: "perfil-restricoes",
    secao: "evolucao",
  },
  {
    id: "restricao-judicial",
    tema: "perfil-restricoes",
    secao: "evolucao",
  },
  {
    id: "restricao-roubo-furto",
    tema: "perfil-restricoes",
    secao: "evolucao",
  },
  {
    id: "sem-restricao",
    tema: "perfil-restricoes",
    secao: "evolucao",
  },
  {
    id: "beneficio-tributario",
    tema: "perfil-restricoes",
    secao: "evolucao",
  },
  {
    id: "arrendamento",
    tema: "perfil-restricoes",
    secao: "evolucao",
  },
  {
    id: "restricao-administrativa",
    tema: "perfil-restricoes",
    secao: "evolucao",
  },
  {
    id: "reserva-de-dominio",
    tema: "perfil-restricoes",
    secao: "evolucao",
  },
  { id: "penhor", tema: "perfil-restricoes", secao: "evolucao" },
  {
    id: "baixa-alienacao-judicial",
    tema: "perfil-restricoes",
    secao: "evolucao",
  },
  { id: "brancos", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "pretos", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "prata", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "vermelhos", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "cinza", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "azul", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "verde", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "amarelo", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "marrom", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "laranja", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "bege", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "dourada", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "roxa", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "rosa", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "grena", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "fantasia", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "pesados", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "eixos-2", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "eixos-1", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "eixos-3", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "eixos-4", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "eixos-5-ou-mais", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "cor-predominante", tema: "perfil-restricoes", secao: "evolucao" },
  { id: "combustivel-predominante", tema: "combustivel", secao: "evolucao" },
  { id: "marcas-lideres", tema: "marcas-modelos", secao: "marcas" },
  { id: "modelos-lideres", tema: "marcas-modelos", secao: "marcas" },
  { id: "marcas-mais-novas", tema: "marcas-modelos", secao: "marcas" },
  { id: "marcas-mais-antigas", tema: "marcas-modelos", secao: "marcas" },
  { id: "marcas-mais-importadas", tema: "marcas-modelos", secao: "marcas" },
  { id: "marcas-mais-espalhadas", tema: "marcas-modelos", secao: "marcas" },
  { id: "modelos-mais-novos", tema: "marcas-modelos", secao: "marcas" },
  { id: "modelos-mais-antigos", tema: "marcas-modelos", secao: "marcas" },
  { id: "modelos-mais-importados", tema: "marcas-modelos", secao: "marcas" },
  { id: "modelos-mais-espalhados", tema: "marcas-modelos", secao: "marcas" },
  { id: "carros-exclusivos", tema: "marcas-modelos", secao: "marcas" },
  { id: "motos-exclusivas", tema: "marcas-modelos", secao: "marcas" },
];

const SET_TEMAS_DESTAQUES = new Set<string>(TEMAS_DESTAQUES);
const MAPA_CARTAO_DESTAQUE = new Map(
  CARTOES_DESTAQUES.map((c) => [c.id, c] as const),
);

/** `true` se o slug é um tema válido de `#/destaques`. */
export function ehTemaDestaques(valor: string): valor is TemaDestaques {
  return SET_TEMAS_DESTAQUES.has(valor);
}

/**
 * Cartões visíveis no tema. `"todos"` devolve o catálogo inteiro; demais
 * temas devolvem só os cartões daquela categoria.
 */
export function filtrarCartoesPorTema(
  tema: TemaDestaques,
): readonly CartaoDestaqueMeta[] {
  if (tema === "todos") return CARTOES_DESTAQUES;
  return CARTOES_DESTAQUES.filter((c) => c.tema === tema);
}

/** O cartão entra no tema ativo? (`"todos"` aceita qualquer um). */
export function cartaoPertenceAoTema(
  id: IdCartaoDestaque,
  tema: TemaDestaques,
): boolean {
  if (tema === "todos") return true;
  return MAPA_CARTAO_DESTAQUE.get(id)?.tema === tema;
}

/** Há cartão da seção no tema? Usado para omitir seções vazias. */
export function secaoTemCartoesNoTema(
  secao: SecaoDestaques,
  tema: TemaDestaques,
): boolean {
  return filtrarCartoesPorTema(tema).some((c) => c.secao === secao);
}

/** Contagem de cartões por tema (inclui `"todos"` = total do catálogo). */
export function contagemCartoesPorTema(): Record<TemaDestaques, number> {
  const out = {
    todos: CARTOES_DESTAQUES.length,
    "frota-motorizacao": 0,
    "tipos-veiculo": 0,
    combustivel: 0,
    "perfil-restricoes": 0,
    "marcas-modelos": 0,
  } satisfies Record<TemaDestaques, number>;
  for (const c of CARTOES_DESTAQUES) out[c.tema]++;
  return out;
}

const UFS_VALIDAS = new Set(REGIOES.flatMap((r) => r.ufs));

function partesHash(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/**
 * Lê o filtro geográfico do hash. UF válida tem precedência sobre região;
 * valores inválidos caem no padrão Brasil.
 */
export function lerFiltroDestaques(hash: string): FiltroDestaques {
  if (!ehRotaDestaques(hash)) return { ...FILTRO_DESTAQUES_PADRAO };
  const p = new URLSearchParams(partesHash(hash)[1]);
  const ufRaw = p.get("uf")?.toUpperCase() ?? "";
  const uf = /^[A-Z]{2}$/.test(ufRaw) && UFS_VALIDAS.has(ufRaw) ? ufRaw : null;
  const reg = p.get("regiao")?.toLowerCase() ?? "";
  const regiao = regiaoPorSlug(reg)?.slug ?? null;
  return reconciliarRegiaoUf(regiao, uf);
}

/**
 * Lê o tema temático do hash (`?tema=`). Valores inválidos / ausentes caem
 * em `"todos"`.
 */
export function lerTemaDestaques(hash: string): TemaDestaques {
  if (!ehRotaDestaques(hash)) return TEMA_DESTAQUES_PADRAO;
  const raw = (new URLSearchParams(partesHash(hash)[1]).get("tema") ?? "")
    .trim()
    .toLowerCase();
  if (!raw || raw === "todos") return TEMA_DESTAQUES_PADRAO;
  return ehTemaDestaques(raw) ? raw : TEMA_DESTAQUES_PADRAO;
}

/** Limite da busca textual na URL (mesmo teto de exclusivos / ranking MM). */
export const MAX_BUSCA_DESTAQUES = 80;

/**
 * Lê a busca textual do hash (`?q=`). Trim de espaços; vazia quando ausente
 * ou só whitespace. Fora de `#/destaques`, devolve `""`.
 */
export function lerBuscaDestaques(hash: string): string {
  if (!ehRotaDestaques(hash)) return "";
  return (new URLSearchParams(partesHash(hash)[1]).get("q") ?? "")
    .trim()
    .slice(0, MAX_BUSCA_DESTAQUES);
}

/**
 * Hash canônico de `#/destaques` com recorte (UF ou região, mutuamente
 * exclusivos), tema opcional (`?tema=` omitido quando `"todos"`) e busca
 * textual opcional (`?q=` omitido quando vazio após trim).
 */
export function hashDestaques(
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
  tema: TemaDestaques = TEMA_DESTAQUES_PADRAO,
  q: string = "",
): string {
  const { regiao, uf } = reconciliarRegiaoUf(filtro.regiao, filtro.uf);
  const p = new URLSearchParams();
  if (uf) p.set("uf", uf.toLowerCase());
  else if (regiao) p.set("regiao", regiao);
  if (tema !== TEMA_DESTAQUES_PADRAO && ehTemaDestaques(tema))
    p.set("tema", tema);
  const busca = q.trim().slice(0, MAX_BUSCA_DESTAQUES);
  if (busca) p.set("q", busca);
  const qs = p.toString().replace(/\+/g, "%20");
  return qs ? HASH_DESTAQUES + "?" + qs : HASH_DESTAQUES;
}

/**
 * Atualiza o hash de `#/destaques` via `history.replaceState` (não
 * `pushState`, para não poluir o histórico ao digitar letra a letra).
 * Retorna o hash canônico; só chama `replaceState` se mudou.
 */
export function sincronizarUrlDestaques(
  filtro: FiltroDestaques,
  tema: TemaDestaques,
  q: string,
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
  const novo = hashDestaques(filtro, tema, q);
  if (novo !== deps.hashAtual) deps.replaceState(null, "", novo);
  return novo;
}

/** Há recorte estadual ou regional ativo? */
export function temRecorteDestaques(filtro: FiltroDestaques): boolean {
  return !!(filtro.uf || filtro.regiao);
}

/** Chip de atalho Brasil / região na página de destaques. */
export interface AtalhoRegiaoDestaque {
  id: string;
  rotulo: string;
  href: string;
  ativo: boolean;
}

/**
 * Seis chips rápidos: Brasil + as 5 regiões (mesma ordem de `REGIOES`).
 * Com UF selecionada, nenhum chip fica ativo. Preserva tema e busca (`q`)
 * ativos na URL.
 */
export function atalhosRegiaoDestaques(
  filtro: FiltroDestaques,
  tema: TemaDestaques = TEMA_DESTAQUES_PADRAO,
  q: string = "",
): AtalhoRegiaoDestaque[] {
  const { regiao, uf } = reconciliarRegiaoUf(filtro.regiao, filtro.uf);
  const brasil: AtalhoRegiaoDestaque = {
    id: "brasil",
    rotulo: "Brasil",
    href: hashDestaques(FILTRO_DESTAQUES_PADRAO, tema, q),
    ativo: !uf && !regiao,
  };
  return [
    brasil,
    ...REGIOES.map((r) => ({
      id: r.slug,
      rotulo: r.nome,
      href: hashDestaques({ regiao: r.slug, uf: null }, tema, q),
      ativo: !uf && regiao === r.slug,
    })),
  ];
}

/** Chip de filtro por tema temático em `#/destaques`. */
export interface AtalhoTemaDestaque {
  id: TemaDestaques;
  rotulo: string;
  href: string;
  ativo: boolean;
  contagem: number;
}

/**
 * Chips de tema (Todos + categorias), preservando o recorte geográfico e a
 * busca textual (`q`), com a contagem de cartões de cada categoria.
 */
export function atalhosTemaDestaques(
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
  tema: TemaDestaques = TEMA_DESTAQUES_PADRAO,
  q: string = "",
): AtalhoTemaDestaque[] {
  const contagens = contagemCartoesPorTema();
  return TEMAS_DESTAQUES.map((id) => ({
    id,
    rotulo: ROTULOS_TEMA_DESTAQUES[id],
    href: hashDestaques(filtro, id, q),
    ativo: tema === id,
    contagem: contagens[id],
  }));
}

/**
 * Título canônico + sinônimos de busca por cartão (a normalização NFD cuida
 * de acentos). Inclui termos da nota/subtítulo quando ajudam a achar o cartão
 * (ex.: "placa preta" → coleção).
 */
export const BUSCA_CARTAO_DESTAQUE: Readonly<
  Record<IdCartaoDestaque, { titulo: string; sinonimos?: readonly string[] }>
> = {
  "maior-frota": { titulo: "Maior frota", sinonimos: ["frota"] },
  "menor-frota": { titulo: "Menor frota", sinonimos: ["frota"] },
  "menos-veiculos-por-mil": {
    titulo: "Menos veículos por 1.000 hab.",
    sinonimos: ["motorização", "menos veículos"],
  },
  "autos-por-mil": {
    titulo: "Mais automóveis por 1.000 hab.",
    sinonimos: ["automóveis", "carros"],
  },
  "autos-pct": {
    titulo: "Maior fatia de automóveis",
    sinonimos: ["automóveis", "carros"],
  },
  "motos-por-mil": {
    titulo: "Mais motocicletas por 1.000 hab.",
    sinonimos: ["motos", "motocicletas"],
  },
  "motos-pct": {
    titulo: "Maior fatia de motocicletas",
    sinonimos: ["motos", "motocicletas"],
  },
  "caminhoes-por-mil": {
    titulo: "Mais caminhões por 1.000 hab.",
    sinonimos: ["caminhões"],
  },
  "caminhoes-pct": {
    titulo: "Maior fatia de caminhões",
    sinonimos: ["caminhões"],
  },
  "onibus-por-mil": {
    titulo: "Mais ônibus por 1.000 hab.",
    sinonimos: ["ônibus"],
  },
  "onibus-pct": {
    titulo: "Maior fatia de ônibus",
    sinonimos: ["ônibus"],
  },
  "caminhonetes-por-mil": {
    titulo: "Mais caminhonetes por 1.000 hab.",
    sinonimos: ["caminhonetes", "picapes"],
  },
  "caminhonetes-pct": {
    titulo: "Maior fatia de caminhonetes",
    sinonimos: ["caminhonetes", "picapes"],
  },
  crescimento: {
    titulo: "Maior crescimento 2013 → 2026",
    sinonimos: ["crescimento", "variação"],
  },
  "menor-crescimento": {
    titulo: "Menor crescimento 2013 → 2026",
    sinonimos: [
      "crescimento",
      "menor",
      "lento",
      "estagnação",
      "queda",
      "evolução",
      "histórico",
    ],
  },
  eletricos: {
    titulo: "Mais elétricos e híbridos (%)",
    sinonimos: ["elétricos", "híbridos", "eletrificação"],
  },
  diesel: {
    titulo: "Mais veículos a diesel (%)",
    sinonimos: ["diesel"],
  },
  gnv: {
    titulo: "Mais veículos a GNV (%)",
    sinonimos: ["gnv", "gás natural"],
  },
  flex: {
    titulo: "Mais veículos flex (%)",
    sinonimos: ["flex", "álcool gasolina"],
  },
  etanol: {
    titulo: "Mais veículos a etanol (%)",
    sinonimos: ["etanol", "álcool"],
  },
  gasolina: {
    titulo: "Mais veículos a gasolina (%)",
    sinonimos: ["gasolina"],
  },
  "gasolina-eletrico": {
    titulo: "Mais veículos híbridos gasolina/elétrico (%)",
    sinonimos: [
      "hibrido",
      "híbrido",
      "hibridos",
      "híbridos",
      "gasolina eletrico",
      "gasolina elétrico",
      "gasolina/eletrico",
      "gasolina/elétrico",
      "hev",
      "eletrificado",
      "eletrificados",
      "combustivel",
      "combustível",
    ],
  },
  "gasolina-alcool-eletrico": {
    titulo: "Mais veículos híbridos flex (%)",
    sinonimos: [
      "hibrido flex",
      "híbrido flex",
      "hibridos flex",
      "híbridos flex",
      "gasolina alcool eletrico",
      "gasolina álcool elétrico",
      "flex eletrico",
      "flex elétrico",
      "hibrido",
      "híbrido",
      "etanol eletrico",
      "etanol elétrico",
      "combustivel",
      "combustível",
    ],
  },
  "hibrido-plug-in": {
    titulo: "Mais veículos híbridos plug-in (%)",
    sinonimos: [
      "hibrido plug-in",
      "híbrido plug-in",
      "hibrido plugin",
      "híbrido plugin",
      "plug-in",
      "plugin",
      "phev",
      "hibrido",
      "híbrido",
      "hibridos",
      "híbridos",
      "eletrificado",
      "eletrificados",
      "recarregavel",
      "recarregável",
      "combustivel",
      "combustível",
    ],
  },
  "gasolina-alcool-gas-natural": {
    titulo: "Mais veículos flex + GNV (%)",
    sinonimos: [
      "flex gnv",
      "flex + gnv",
      "trifuel",
      "tri-fuel",
      "tetrafuel",
      "gasolina alcool gas natural",
      "gasolina álcool gás natural",
      "gnv flex",
      "gas natural flex",
      "gás natural flex",
      "combustivel",
      "combustível",
    ],
  },
  "gasolina-gas-natural-veicular": {
    titulo: "Mais veículos gasolina + GNV (%)",
    sinonimos: [
      "gasolina gnv",
      "gasolina + gnv",
      "gasolina/gnv",
      "gnv gasolina",
      "gasolina gas natural",
      "gasolina gás natural",
      "gasolina gas natural veicular",
      "gasolina gás natural veicular",
      "bicombustivel gnv",
      "bicombustível gnv",
      "combustivel",
      "combustível",
    ],
  },
  hibrido: {
    titulo: "Mais veículos híbridos (%)",
    sinonimos: [
      "hibrido",
      "híbrido",
      "hibridos",
      "híbridos",
      "hibrido puro",
      "híbrido puro",
      "categoria hibrido",
      "categoria híbrido",
      "combustivel",
      "combustível",
    ],
  },
  "diesel-eletrico": {
    titulo: "Mais veículos híbridos diesel/elétrico (%)",
    sinonimos: [
      "diesel eletrico",
      "diesel elétrico",
      "diesel/eletrico",
      "diesel/elétrico",
      "hibrido diesel",
      "híbrido diesel",
      "onibus hibrido",
      "ônibus híbrido",
      "caminhao hibrido",
      "caminhão híbrido",
      "combustivel",
      "combustível",
    ],
  },
  "alcool-gas-natural-veicular": {
    titulo: "Mais veículos álcool + GNV (%)",
    sinonimos: [
      "alcool gnv",
      "álcool gnv",
      "alcool + gnv",
      "álcool + gnv",
      "alcool/gnv",
      "álcool/gnv",
      "etanol gnv",
      "etanol + gnv",
      "gnv alcool",
      "gnv álcool",
      "gnv etanol",
      "alcool gas natural",
      "álcool gás natural",
      "combustivel",
      "combustível",
    ],
  },
  "eletrico-fonte-externa": {
    titulo: "Mais veículos elétricos (fonte externa) (%)",
    sinonimos: [
      "eletrico fonte externa",
      "elétrico fonte externa",
      "fonte externa",
      "eletricos fonte externa",
      "elétricos fonte externa",
      "eletrico tomada",
      "elétrico tomada",
      "eletrico puro",
      "elétrico puro",
      "bev",
      "combustivel",
      "combustível",
    ],
  },
  "eletrico-fonte-interna": {
    titulo: "Mais veículos elétricos (fonte interna) (%)",
    sinonimos: [
      "eletrico fonte interna",
      "elétrico fonte interna",
      "fonte interna",
      "eletricos fonte interna",
      "elétricos fonte interna",
      "bateria interna",
      "combustivel",
      "combustível",
    ],
  },
  "gasol-gas-natural-combustivel": {
    titulo: "Mais veículos gasolina / gás natural (%)",
    sinonimos: [
      "gasolina gas natural",
      "gasolina gás natural",
      "gasolina/gas natural",
      "gasolina/gás natural",
      "gasol gas natural",
      "gasolina gas natural combustivel",
      "gasolina gás natural combustível",
      "gas natural gasolina",
      "gás natural gasolina",
      "combustivel",
      "combustível",
    ],
  },
  "gas-metano": {
    titulo: "Mais veículos a gás metano (%)",
    sinonimos: [
      "gas metano",
      "gás metano",
      "metano",
      "biometano",
      "combustivel",
      "combustível",
    ],
  },
  "alcool-gas-natural-combustivel": {
    titulo: "Mais veículos álcool / gás natural (%)",
    sinonimos: [
      "alcool gas natural",
      "álcool gás natural",
      "alcool/gas natural",
      "álcool/gás natural",
      "etanol gas natural",
      "etanol gás natural",
      "alcool gas natural combustivel",
      "álcool gás natural combustível",
      "gas natural alcool",
      "gás natural álcool",
      "combustivel",
      "combustível",
    ],
  },
  "diesel-gas-natural-veicular": {
    titulo: "Mais veículos diesel + GNV (%)",
    sinonimos: [
      "diesel gnv",
      "diesel + gnv",
      "diesel/gnv",
      "gnv diesel",
      "diesel gas natural veicular",
      "diesel gás natural veicular",
      "combustivel",
      "combustível",
    ],
  },
  gasogenio: {
    titulo: "Mais veículos a gasogênio (%)",
    sinonimos: [
      "gasogenio",
      "gasogênio",
      "gas de madeira",
      "gás de madeira",
      "combustivel",
      "combustível",
    ],
  },
  "gas-natural-liquefeito": {
    titulo: "Mais veículos a GNL (%)",
    sinonimos: [
      "gnl",
      "gas natural liquefeito",
      "gás natural liquefeito",
      "liquefeito",
      "lng",
      "combustivel",
      "combustível",
    ],
  },
  "diesel-gas-natural-combustivel": {
    titulo: "Mais veículos diesel / gás natural (%)",
    sinonimos: [
      "diesel gas natural",
      "diesel gás natural",
      "diesel/gas natural",
      "diesel/gás natural",
      "diesel gas natural combustivel",
      "diesel gás natural combustível",
      "gas natural diesel",
      "gás natural diesel",
      "combustivel",
      "combustível",
    ],
  },
  "celula-combustivel": {
    titulo: "Mais veículos a célula de combustível (%)",
    sinonimos: [
      "celula combustivel",
      "célula de combustível",
      "celula de combustivel",
      "célula combustível",
      "celulas de combustivel",
      "hidrogenio",
      "hidrogênio",
      "fuel cell",
      "combustivel",
      "combustível",
    ],
  },
  "etanol-eletrico": {
    titulo: "Mais veículos etanol / elétrico (%)",
    sinonimos: [
      "etanol eletrico",
      "etanol elétrico",
      "etanol/eletrico",
      "etanol/elétrico",
      "etanol eletrico hibrido",
      "etanol elétrico híbrido",
      "eletrico etanol",
      "elétrico etanol",
      "combustivel",
      "combustível",
    ],
  },
  "hibrido-gas-natural-veicular": {
    titulo: "Mais veículos híbrido + GNV (%)",
    sinonimos: [
      "hibrido gnv",
      "híbrido gnv",
      "hibrido + gnv",
      "híbrido + gnv",
      "hibrido/gnv",
      "híbrido/gnv",
      "hibrido gas natural veicular",
      "híbrido gás natural veicular",
      "hibrido/gas natural veicular",
      "híbrido/gás natural veicular",
      "gnv hibrido",
      "gnv híbrido",
      "combustivel",
      "combustível",
    ],
  },
  "alta-potencia": {
    titulo: "Mais veículos de alta potência (200+ cv, %)",
    sinonimos: ["alta potência", "cv", "potência"],
  },
  "potencia-acima-500": {
    titulo: "Mais veículos acima de 500 cv (%)",
    sinonimos: [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "acima 500",
      "500+",
      "500 cv",
      "supercarro",
      "superesportivo",
      "carreta",
      "caminhao pesado",
      "caminhão pesado",
    ],
  },
  "potencia-301-500": {
    titulo: "Mais veículos de 301 a 500 cv (%)",
    sinonimos: [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "301",
      "500",
      "301-500",
      "esportivo",
      "premium",
      "v6",
      "v8",
      "caminhao",
      "caminhão",
    ],
  },
  "potencia-201-300": {
    titulo: "Mais veículos de 201 a 300 cv (%)",
    sinonimos: [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "201",
      "300",
      "201-300",
      "turbo",
      "picape",
      "caminhonete",
      "suv grande",
      "esportivo",
    ],
  },
  "potencia-151-200": {
    titulo: "Mais veículos de 151 a 200 cv (%)",
    sinonimos: [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "151",
      "200",
      "151-200",
      "medio",
      "médio",
      "turbo",
      "esportivo",
    ],
  },
  "potencia-126-150": {
    titulo: "Mais veículos de 126 a 150 cv (%)",
    sinonimos: [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "126",
      "150",
      "126-150",
      "medio",
      "médio",
      "suv",
      "sedan",
    ],
  },
  "potencia-101-125": {
    titulo: "Mais veículos de 101 a 125 cv (%)",
    sinonimos: [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "101",
      "125",
      "101-125",
      "intermediario",
      "intermediário",
      "compacto",
      "hatch",
    ],
  },
  "potencia-76-100": {
    titulo: "Mais veículos de 76 a 100 cv (%)",
    sinonimos: [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "76",
      "100",
      "76-100",
      "popular",
      "1.0",
      "1.4",
      "economico",
      "econômico",
    ],
  },
  "potencia-51-75": {
    titulo: "Mais veículos de 51 a 75 cv (%)",
    sinonimos: [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "51",
      "75",
      "51-75",
      "entrada",
      "basico",
      "básico",
      "subcompacto",
    ],
  },
  "potencia-21-50": {
    titulo: "Mais veículos de 21 a 50 cv (%)",
    sinonimos: [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "21",
      "50",
      "21-50",
      "baixa",
      "leve",
      "moto media",
      "moto média",
      "fusca",
    ],
  },
  "potencia-ate-20": {
    titulo: "Mais veículos de até 20 cv (%)",
    sinonimos: [
      "potencia",
      "potência",
      "cv",
      "cavalos",
      "ate 20",
      "até 20",
      "ate-20",
      "20 cv",
      "cinquentinha",
      "ciclomotor",
      "motoneta",
      "moto pequena",
    ],
  },
  colecao: {
    titulo: "Mais veículos de coleção (por 100 mil hab.)",
    sinonimos: [
      "coleção",
      "placa preta",
      "antigomobilismo",
      "veículos de coleção",
    ],
  },
  carga: {
    titulo: "Mais veículos de carga (%)",
    sinonimos: ["carga", "frete", "transporte", "espécie"],
  },
  misto: {
    titulo: "Mais veículos mistos (%)",
    sinonimos: ["misto", "mistos", "especie", "utilitario", "camioneta", "suv"],
  },
  tracao: {
    titulo: "Mais veículos de tração (%)",
    sinonimos: [
      "tracao",
      "cavalo",
      "carreta",
      "caminhao",
      "trator",
      "especie",
      "logistica",
    ],
  },
  especial: {
    titulo: "Mais veículos especiais (%)",
    sinonimos: [
      "especial",
      "especiais",
      "ambulancia",
      "viatura",
      "bombeiro",
      "motorhome",
      "especie",
    ],
  },
  corrida: {
    titulo: "Mais veículos de corrida (%)",
    sinonimos: [
      "corrida",
      "competicao",
      "pista",
      "esportivo",
      "automobilismo",
      "especie",
    ],
  },
  passageiro: {
    titulo: "Mais veículos de passageiros (%)",
    sinonimos: [
      "passageiro",
      "passageiros",
      "especie",
      "espécie",
      "transporte",
      "passeio",
    ],
  },
  "alienacao-fiduciaria": {
    titulo: "Mais veículos financiados (alienação fiduciária, %)",
    sinonimos: ["financiados", "alienação fiduciária", "financiamento"],
  },
  "restricao-judicial": {
    titulo: "Mais veículos com restrição judicial (%)",
    sinonimos: ["restrição judicial", "judicial"],
  },
  "restricao-roubo-furto": {
    titulo: "Mais veículos com restrição de roubo/furto (%)",
    sinonimos: ["roubo", "furto", "restrição", "segurança"],
  },
  "sem-restricao": {
    titulo: "Mais veículos sem restrição (%)",
    sinonimos: ["sem restrição", "livre", "quitado", "regular", "restrição"],
  },
  "beneficio-tributario": {
    titulo: "Mais benefício tributário (%)",
    sinonimos: [
      "benefício",
      "tributário",
      "pcd",
      "isenção",
      "restrição",
      "táxi",
    ],
  },
  arrendamento: {
    titulo: "Mais veículos em leasing (%)",
    sinonimos: ["arrendamento", "leasing", "locação", "restrição"],
  },
  "restricao-administrativa": {
    titulo: "Mais veículos com restrição administrativa (%)",
    sinonimos: [
      "administrativa",
      "restrição",
      "bloqueio",
      "detran",
      "impedimento",
    ],
  },
  "reserva-de-dominio": {
    titulo: "Mais veículos com reserva de domínio (%)",
    sinonimos: [
      "reserva",
      "domínio",
      "reserva de domínio",
      "restrição",
      "gravame",
      "financiamento",
    ],
  },
  penhor: {
    titulo: "Mais veículos com penhor (%)",
    sinonimos: [
      "penhor",
      "penhora",
      "garantia",
      "restrição",
      "gravame",
      "crédito",
    ],
  },
  "baixa-alienacao-judicial": {
    titulo: "Mais veículos com baixa de alienação judicial (%)",
    sinonimos: [
      "baixa",
      "alienacao",
      "alienação",
      "judicial",
      "ordem",
      "justica",
      "justiça",
      "restricao",
      "restrição",
      "gravame",
    ],
  },
  brancos: {
    titulo: "Mais veículos brancos (%)",
    sinonimos: ["brancos", "cor branca"],
  },
  pretos: {
    titulo: "Mais veículos pretos (%)",
    sinonimos: ["pretos", "cor preta"],
  },
  prata: {
    titulo: "Mais veículos prata (%)",
    sinonimos: ["prata", "cor prata"],
  },
  vermelhos: {
    titulo: "Mais veículos vermelhos (%)",
    sinonimos: ["vermelhos", "vermelha", "cor vermelha"],
  },
  cinza: {
    titulo: "Mais veículos cinza (%)",
    sinonimos: ["cinza", "grafite", "cor cinza"],
  },
  azul: {
    titulo: "Mais veículos azuis (%)",
    sinonimos: ["azul", "azuis", "cor", "cores", "pintura"],
  },
  verde: {
    titulo: "Mais veículos verdes (%)",
    sinonimos: ["verde", "verdes", "cor", "cores", "esmeralda", "musgo"],
  },
  amarelo: {
    titulo: "Mais veículos amarelos (%)",
    sinonimos: [
      "amarelo",
      "amarelos",
      "amarela",
      "cor",
      "cores",
      "taxi",
      "ouro",
    ],
  },
  marrom: {
    titulo: "Mais veículos marrons (%)",
    sinonimos: [
      "marrom",
      "marrons",
      "cor",
      "cores",
      "cafe",
      "bronze",
      "terracota",
    ],
  },
  laranja: {
    titulo: "Mais veículos laranjas (%)",
    sinonimos: [
      "laranja",
      "laranjas",
      "alaranjado",
      "cor",
      "cores",
      "cobre",
      "tangerina",
    ],
  },
  bege: {
    titulo: "Mais veículos beges (%)",
    sinonimos: ["bege", "beges", "creme", "areia", "champanhe", "cor", "cores"],
  },
  dourada: {
    titulo: "Mais veículos dourados (%)",
    sinonimos: [
      "dourado",
      "dourados",
      "dourada",
      "douradas",
      "ouro",
      "cor",
      "cores",
    ],
  },
  roxa: {
    titulo: "Mais veículos roxos (%)",
    sinonimos: [
      "roxo",
      "roxos",
      "roxa",
      "roxas",
      "violeta",
      "lilas",
      "purpura",
      "cor",
      "cores",
    ],
  },
  rosa: {
    titulo: "Mais veículos rosas (%)",
    sinonimos: ["rosa", "rosas", "pink", "magenta", "cor", "cores"],
  },
  grena: {
    titulo: "Mais veículos grená (%)",
    sinonimos: ["grena", "grená", "vinho", "bordo", "bordô", "cor", "cores"],
  },
  fantasia: {
    titulo: "Mais veículos fantasia (%)",
    sinonimos: [
      "fantasia",
      "fantasias",
      "multicolorido",
      "multicolorida",
      "envelopado",
      "plotado",
      "cor",
      "cores",
    ],
  },
  pesados: {
    titulo: "Mais veículos pesados (3+ eixos, %)",
    sinonimos: ["pesados", "eixos"],
  },
  "eixos-2": {
    titulo: "Mais veículos de 2 eixos (%)",
    sinonimos: [
      "eixos",
      "eixo",
      "2 eixos",
      "dois eixos",
      "passeio",
      "automovel",
      "automóvel",
      "toco",
      "caminhao toco",
    ],
  },
  "eixos-1": {
    titulo: "Mais veículos de 1 eixo (%)",
    sinonimos: [
      "eixos",
      "eixo",
      "1 eixo",
      "um eixo",
      "eixo unico",
      "eixo único",
      "reboque",
      "semirreboque",
      "semi-reboque",
      "carreta",
      "moto",
      "motocicleta",
    ],
  },
  "eixos-3": {
    titulo: "Mais veículos de 3 eixos (%)",
    sinonimos: [
      "eixos",
      "eixo",
      "3 eixos",
      "tres eixos",
      "três eixos",
      "caminhao",
      "caminhão",
      "truck",
      "onibus",
      "ônibus",
    ],
  },
  "eixos-4": {
    titulo: "Mais veículos de 4 eixos (%)",
    sinonimos: [
      "eixos",
      "eixo",
      "4 eixos",
      "quatro eixos",
      "caminhao",
      "caminhão",
      "truck",
      "onibus",
      "ônibus",
    ],
  },
  "eixos-5-ou-mais": {
    titulo: "Mais veículos de 5 ou mais eixos (%)",
    sinonimos: [
      "eixos",
      "eixo",
      "5 ou mais eixos",
      "cinco ou mais eixos",
      "5+ eixos",
      "caminhao",
      "caminhão",
      "truck",
      "onibus",
      "ônibus",
    ],
  },
  "cor-predominante": {
    titulo: "Cor predominante",
    sinonimos: ["cor"],
  },
  "combustivel-predominante": {
    titulo: "Combustível predominante",
    sinonimos: ["combustível"],
  },
  "marcas-lideres": {
    titulo: "Marcas líderes",
    sinonimos: ["marcas"],
  },
  "modelos-lideres": {
    titulo: "Modelos líderes",
    sinonimos: ["modelos"],
  },
  "marcas-mais-novas": {
    titulo: "Marcas com frota mais nova",
    sinonimos: ["marcas", "idade", "mais novas"],
  },
  "marcas-mais-antigas": {
    titulo: "Marcas com frota mais antiga",
    sinonimos: ["marcas", "idade", "mais antigas"],
  },
  "marcas-mais-importadas": {
    titulo: "Marcas mais importadas",
    sinonimos: ["marcas", "importadas", "importados"],
  },
  "marcas-mais-espalhadas": {
    titulo: "Marcas mais espalhadas no Brasil",
    sinonimos: ["marcas", "espalhadas"],
  },
  "modelos-mais-novos": {
    titulo: "Modelos com frota mais nova",
    sinonimos: ["modelos", "idade", "mais novos"],
  },
  "modelos-mais-antigos": {
    titulo: "Modelos com frota mais antiga",
    sinonimos: ["modelos", "idade", "mais antigos"],
  },
  "modelos-mais-importados": {
    titulo: "Modelos mais importados",
    sinonimos: ["modelos", "importados"],
  },
  "modelos-mais-espalhados": {
    titulo: "Modelos mais espalhados no Brasil",
    sinonimos: ["modelos", "espalhados"],
  },
  "carros-exclusivos": {
    titulo: "Carros exclusivos",
    sinonimos: ["exclusivos", "superesportivos"],
  },
  "motos-exclusivas": {
    titulo: "Motos exclusivas",
    sinonimos: ["exclusivas", "motos exclusivas"],
  },
};

function textoMunicipiosBusca(
  linhas: readonly RecordeMunicipio[],
  extra: RecordeMunicipio | null = null,
): string {
  const partes: string[] = [];
  for (const l of linhas) partes.push(l.nome, l.uf);
  if (extra) partes.push(extra.nome, extra.uf);
  return partes.join(" ");
}

function textoMarcasBusca(itens: readonly { nome: string }[]): string {
  return itens.map((m) => m.nome).join(" ");
}

function textoModelosBusca(
  itens: readonly { nome: string; marcaNome: string }[],
): string {
  return itens.map((m) => `${m.marcaNome} ${m.nome}`).join(" ");
}

function textoCategoriaBusca(cat: CategoriaPredominante | null): string {
  return cat ? `${cat.rotulo} ${cat.slug}` : "";
}

/**
 * Conteúdo dinâmico do cartão (municípios/UF no pódio, marcas, modelos,
 * categoria predominante) para a busca instantânea.
 */
export function textoDinamicoCartaoDestaque(
  id: IdCartaoDestaque,
  d: DestaquesCalculados,
): string {
  switch (id) {
    case "maior-frota":
      return textoMunicipiosBusca([], d.maiorFrota);
    case "menor-frota":
      return textoMunicipiosBusca([], d.menorFrota);
    case "menos-veiculos-por-mil":
      return textoMunicipiosBusca(d.menosVeiculosPorMil);
    case "autos-por-mil":
      return textoMunicipiosBusca(d.autosPorMil, d.autosPorMilGeral);
    case "autos-pct":
      return textoMunicipiosBusca(d.autosPct);
    case "motos-por-mil":
      return textoMunicipiosBusca(d.motosPorMil);
    case "motos-pct":
      return textoMunicipiosBusca(d.motosPct);
    case "caminhoes-por-mil":
      return textoMunicipiosBusca(d.caminhoesPorMil);
    case "caminhoes-pct":
      return textoMunicipiosBusca(d.caminhoesPct);
    case "onibus-por-mil":
      return textoMunicipiosBusca(d.onibusPorMil);
    case "onibus-pct":
      return textoMunicipiosBusca(d.onibusPct);
    case "caminhonetes-por-mil":
      return textoMunicipiosBusca(d.caminhonetesPorMil);
    case "caminhonetes-pct":
      return textoMunicipiosBusca(d.caminhonetesPct);
    case "crescimento":
      return textoMunicipiosBusca(d.crescimento);
    case "menor-crescimento":
      return textoMunicipiosBusca(d.menorCrescimento);
    case "eletricos":
      return textoMunicipiosBusca(d.eletricos);
    case "diesel":
      return textoMunicipiosBusca(d.diesel);
    case "gnv":
      return textoMunicipiosBusca(d.gnv);
    case "flex":
      return textoMunicipiosBusca(d.flex);
    case "etanol":
      return textoMunicipiosBusca(d.etanol);
    case "gasolina":
      return textoMunicipiosBusca(d.gasolina);
    case "gasolina-eletrico":
      return textoMunicipiosBusca(d.gasolinaEletrico);
    case "gasolina-alcool-eletrico":
      return textoMunicipiosBusca(d.gasolinaAlcoolEletrico);
    case "hibrido-plug-in":
      return textoMunicipiosBusca(d.hibridoPlugIn);
    case "gasolina-alcool-gas-natural":
      return textoMunicipiosBusca(d.flexGnv);
    case "gasolina-gas-natural-veicular":
      return textoMunicipiosBusca(d.gasolinaGnv);
    case "hibrido":
      return textoMunicipiosBusca(d.hibrido);
    case "diesel-eletrico":
      return textoMunicipiosBusca(d.dieselEletrico);
    case "alcool-gas-natural-veicular":
      return textoMunicipiosBusca(d.alcoolGnv);
    case "eletrico-fonte-externa":
      return textoMunicipiosBusca(d.eletricoFonteExterna);
    case "eletrico-fonte-interna":
      return textoMunicipiosBusca(d.eletricoFonteInterna);
    case "gasol-gas-natural-combustivel":
      return textoMunicipiosBusca(d.gasolinaGasNatural);
    case "gas-metano":
      return textoMunicipiosBusca(d.gasMetano);
    case "alcool-gas-natural-combustivel":
      return textoMunicipiosBusca(d.alcoolGasNatural);
    case "diesel-gas-natural-veicular":
      return textoMunicipiosBusca(d.dieselGnv);
    case "gasogenio":
      return textoMunicipiosBusca(d.gasogenio);
    case "gas-natural-liquefeito":
      return textoMunicipiosBusca(d.gnl);
    case "diesel-gas-natural-combustivel":
      return textoMunicipiosBusca(d.dieselGasNatural);
    case "celula-combustivel":
      return textoMunicipiosBusca(d.celulaCombustivel);
    case "etanol-eletrico":
      return textoMunicipiosBusca(d.etanolEletrico);
    case "hibrido-gas-natural-veicular":
      return textoMunicipiosBusca(d.hibridoGnv);
    case "alta-potencia":
      return textoMunicipiosBusca(d.altaPotencia);
    case "potencia-acima-500":
      return textoMunicipiosBusca(d.potenciaAcima500);
    case "potencia-301-500":
      return textoMunicipiosBusca(d.potencia301a500);
    case "potencia-201-300":
      return textoMunicipiosBusca(d.potencia201a300);
    case "potencia-151-200":
      return textoMunicipiosBusca(d.potencia151a200);
    case "potencia-126-150":
      return textoMunicipiosBusca(d.potencia126a150);
    case "potencia-101-125":
      return textoMunicipiosBusca(d.potencia101a125);
    case "potencia-76-100":
      return textoMunicipiosBusca(d.potencia76a100);
    case "potencia-51-75":
      return textoMunicipiosBusca(d.potencia51a75);
    case "potencia-21-50":
      return textoMunicipiosBusca(d.potencia21a50);
    case "potencia-ate-20":
      return textoMunicipiosBusca(d.potenciaAte20);
    case "colecao":
      return textoMunicipiosBusca(d.colecao);
    case "carga":
      return textoMunicipiosBusca(d.carga);
    case "misto":
      return textoMunicipiosBusca(d.misto);
    case "tracao":
      return textoMunicipiosBusca(d.tracao);
    case "especial":
      return textoMunicipiosBusca(d.especial);
    case "corrida":
      return textoMunicipiosBusca(d.corrida);
    case "passageiro":
      return textoMunicipiosBusca(d.passageiro);
    case "alienacao-fiduciaria":
      return textoMunicipiosBusca(d.alienacaoFiduciaria);
    case "restricao-judicial":
      return textoMunicipiosBusca(d.restricaoJudicial);
    case "restricao-roubo-furto":
      return textoMunicipiosBusca(d.restricaoRouboFurto);
    case "sem-restricao":
      return textoMunicipiosBusca(d.semRestricao);
    case "beneficio-tributario":
      return textoMunicipiosBusca(d.beneficioTributario);
    case "arrendamento":
      return textoMunicipiosBusca(d.arrendamento);
    case "restricao-administrativa":
      return textoMunicipiosBusca(d.restricaoAdministrativa);
    case "reserva-de-dominio":
      return textoMunicipiosBusca(d.reservaDeDominio);
    case "penhor":
      return textoMunicipiosBusca(d.penhor);
    case "baixa-alienacao-judicial":
      return textoMunicipiosBusca(d.baixaAlienacaoJudicial);
    case "brancos":
      return textoMunicipiosBusca(d.brancos);
    case "pretos":
      return textoMunicipiosBusca(d.pretos);
    case "prata":
      return textoMunicipiosBusca(d.prata);
    case "vermelhos":
      return textoMunicipiosBusca(d.vermelhos);
    case "cinza":
      return textoMunicipiosBusca(d.cinza);
    case "azul":
      return textoMunicipiosBusca(d.azul);
    case "verde":
      return textoMunicipiosBusca(d.verde);
    case "amarelo":
      return textoMunicipiosBusca(d.amarelo);
    case "marrom":
      return textoMunicipiosBusca(d.marrom);
    case "laranja":
      return textoMunicipiosBusca(d.laranja);
    case "bege":
      return textoMunicipiosBusca(d.bege);
    case "dourada":
      return textoMunicipiosBusca(d.dourada);
    case "roxa":
      return textoMunicipiosBusca(d.roxa);
    case "rosa":
      return textoMunicipiosBusca(d.rosa);
    case "grena":
      return textoMunicipiosBusca(d.grena);
    case "fantasia":
      return textoMunicipiosBusca(d.fantasia);
    case "pesados":
      return textoMunicipiosBusca(d.pesados);
    case "eixos-2":
      return textoMunicipiosBusca(d.eixos2);
    case "eixos-1":
      return textoMunicipiosBusca(d.eixos1);
    case "eixos-3":
      return textoMunicipiosBusca(d.eixos3);
    case "eixos-4":
      return textoMunicipiosBusca(d.eixos4);
    case "eixos-5-ou-mais":
      return textoMunicipiosBusca(d.eixos5OuMais);
    case "cor-predominante":
      return textoCategoriaBusca(d.corPredominante);
    case "combustivel-predominante":
      return textoCategoriaBusca(d.combustivelPredominante);
    case "marcas-lideres":
      return textoMarcasBusca(d.marcas);
    case "modelos-lideres":
      return textoModelosBusca(d.modelos);
    case "marcas-mais-novas":
      return textoMarcasBusca(d.marcasMaisNovas);
    case "marcas-mais-antigas":
      return textoMarcasBusca(d.marcasMaisAntigas);
    case "marcas-mais-importadas":
      return textoMarcasBusca(d.marcasMaisImportadas);
    case "marcas-mais-espalhadas":
      return textoMarcasBusca(d.marcasMaisEspalhadas);
    case "modelos-mais-novos":
      return textoModelosBusca(d.modelosMaisNovos);
    case "modelos-mais-antigos":
      return textoModelosBusca(d.modelosMaisAntigos);
    case "modelos-mais-importados":
      return textoModelosBusca(d.modelosMaisImportados);
    case "modelos-mais-espalhados":
      return textoModelosBusca(d.modelosMaisEspalhados);
    case "carros-exclusivos":
      return textoMarcasBusca(d.exclusivasCarros);
    case "motos-exclusivas":
      return textoMarcasBusca(d.exclusivasMotos);
  }
}

/**
 * Texto completo de busca do cartão: título, sinônimos, rótulo do tema e
 * conteúdo dinâmico (cidades/UF, marcas/modelos).
 */
export function textoBuscaCartaoDestaque(
  id: IdCartaoDestaque,
  d: DestaquesCalculados,
): string {
  const meta = BUSCA_CARTAO_DESTAQUE[id];
  const cartao = MAPA_CARTAO_DESTAQUE.get(id);
  const temaRotulo = cartao ? ROTULOS_TEMA_DESTAQUES[cartao.tema] : "";
  return [
    meta.titulo,
    ...(meta.sinonimos ?? []),
    temaRotulo,
    textoDinamicoCartaoDestaque(id, d),
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * O cartão corresponde à consulta? Insensível a maiúsculas e acentos (NFD).
 * Com mais de um termo, cada token precisa aparecer no texto de busca
 * (ex.: `"sao paulo"`, `"eletrico"`, `"placa preta"`).
 */
export function cartaoCorrespondeABusca(
  id: IdCartaoDestaque,
  consulta: string,
  d: DestaquesCalculados,
): boolean {
  const q = normalizar(consulta);
  if (!q) return true;
  const alvo = normalizar(textoBuscaCartaoDestaque(id, d));
  if (alvo.includes(q)) return true;
  const tokens = q.split(" ").filter(Boolean);
  return tokens.length > 1 && tokens.every((t) => alvo.includes(t));
}

/**
 * Cartões do tema ativo que passam na busca instantânea (ordem do catálogo).
 * Consulta vazia = todos os cartões do tema.
 */
export function filtrarCartoesPorBusca(
  tema: TemaDestaques,
  consulta: string,
  d: DestaquesCalculados,
): IdCartaoDestaque[] {
  return filtrarCartoesPorTema(tema)
    .filter((c) => cartaoCorrespondeABusca(c.id, consulta, d))
    .map((c) => c.id);
}

/**
 * Slug seguro/curto da busca textual para nomes de arquivo (CSV/PNG).
 * Vazio quando a consulta está em branco. Ex.: `"Diesel!"` → `"diesel"`.
 */
export function slugBuscaDestaques(consulta: string, maxLen = 40): string {
  const s = slugNome(consulta.trim());
  if (!s) return "";
  if (s.length <= maxLen) return s;
  return s.slice(0, maxLen).replace(/-+$/, "");
}

/**
 * Contagem ao vivo dos cartões em `#/destaques`.
 * Com filtro ativo: `"Mostrando X de Y destaques"`; sem matches: mensagem
 * clara; sem filtro: `"Y destaques"` / `"1 destaque"`.
 */
export function textoContagemDestaques(
  filtrados: number,
  total: number,
  filtrando: boolean,
): string {
  const n = (x: number) => x.toLocaleString("pt-BR");
  if (filtrando && filtrados === 0)
    return "Nenhum destaque corresponde a este filtro";
  if (filtrando) {
    const rotulo = total === 1 ? "destaque" : "destaques";
    return `Mostrando ${n(filtrados)} de ${n(total)} ${rotulo}`;
  }
  return n(total) + (total === 1 ? " destaque" : " destaques");
}

/** Há cartão da seção entre os IDs visíveis? Usado para omitir seções vazias. */
export function secaoTemCartoesVisiveis(
  secao: SecaoDestaques,
  idsVisiveis: ReadonlySet<IdCartaoDestaque>,
): boolean {
  return CARTOES_DESTAQUES.some(
    (c) => c.secao === secao && idsVisiveis.has(c.id),
  );
}

/** Totais agregados do recorte geográfico em `#/destaques`. */
export interface ResumoRecorteDestaques {
  municipios: number;
  populacao: number;
  frota: number;
  porMil: number | null;
  autosPorMil: number | null;
  /** Só quando há recorte (UF ou região); null no Brasil inteiro. */
  pctBrasil: number | null;
}

/**
 * Soma municípios, população, frota e automóveis do recorte e deriva taxas.
 * `pctBrasil` é null sem recorte (evita redundância no modo Brasil).
 */
export function resumirRecorteDestaques(
  dados: Dados,
  filtro: FiltroDestaques,
): ResumoRecorteDestaques {
  const { regiao, uf } = reconciliarRegiaoUf(filtro.regiao, filtro.uf);
  let ufs: readonly string[] | null = null;
  if (uf) ufs = [uf];
  else if (regiao) ufs = regiaoPorSlug(regiao)?.ufs ?? null;

  const a = agregarLugar(dados, ufs);
  const iAuto = dados.frota.colunas.indexOf("AUTOMOVEL");
  const automoveis = iAuto >= 0 ? (a.colunas[iAuto] ?? 0) : 0;
  const porMil = a.populacao > 0 ? (a.total / a.populacao) * 1000 : null;
  const autosPorMil =
    a.populacao > 0 ? (automoveis / a.populacao) * 1000 : null;

  let pctBrasil: number | null = null;
  if (temRecorteDestaques({ regiao, uf })) {
    const br = agregarLugar(dados, null);
    if (br.total > 0) pctBrasil = (a.total / br.total) * 100;
  }

  return {
    municipios: a.municipios,
    populacao: a.populacao,
    frota: a.total,
    porMil,
    autosPorMil,
    pctBrasil,
  };
}

/** Rótulo curto do recorte para títulos (ex.: "Paraná", "Região Nordeste"). */
export function rotuloRecorteDestaques(
  filtro: FiltroDestaques,
  ufs: Record<string, string>,
): string | null {
  if (filtro.uf) return ufs[filtro.uf] ?? filtro.uf;
  if (filtro.regiao) {
    const r = regiaoPorSlug(filtro.regiao);
    return r ? `Região ${r.nome}` : null;
  }
  return null;
}

/** Título principal da página conforme o recorte. */
export function tituloDestaques(
  filtro: FiltroDestaques,
  ufs: Record<string, string>,
): string {
  const rotulo = rotuloRecorteDestaques(filtro, ufs);
  if (!rotulo) return "Destaques e recordes do Brasil";
  return `Destaques e recordes — ${rotulo}`;
}

function anexarFocoMapa(
  params: URLSearchParams,
  filtro: FiltroDestaques,
): void {
  if (filtro.uf) params.set("uf", filtro.uf);
  else if (filtro.regiao) params.set("regiao", filtro.regiao);
}
export interface RecordeMunicipio {
  codigo: string;
  nome: string;
  uf: string;
  populacao: number;
  total: number;
  valor: number;
  /** Contagem absoluta opcional (ex.: motocicletas) para cartões de participação. */
  absoluto?: number;
  /** Rótulo da contagem absoluta (ex.: "motos", "caminhões"). */
  absolutoRotulo?: string;
}

/**
 * Link do município + estrela compacta (+ UF) nas linhas dos cartões de
 * pódio / extremos de `#/destaques`. Reutiliza `botaoFavorito` (`soIcone`);
 * o listener global `ligarBotoesFavorito` sincroniza cliques sem recarregar
 * a página (inclusive quando a mesma cidade aparece em vários cartões).
 */
export function htmlNomeMunicipioDestaques(
  m: Pick<RecordeMunicipio, "codigo" | "nome" | "uf">,
  opcoes: {
    armazem?: Parameters<typeof botaoFavorito>[1];
    /** Inclui `(UF)` após a estrela (padrão true). */
    mostrarUf?: boolean;
  } = {},
): string {
  const mostrarUf = opcoes.mostrarUf !== false;
  return (
    `<a href="${esc(hashMunicipio(m.codigo, m.nome))}">${esc(m.nome)}</a> ` +
    botaoFavorito(m.codigo, opcoes.armazem, {
      nome: m.nome,
      uf: m.uf,
      soIcone: true,
    }) +
    (mostrarUf ? ` <span class="dst-uf">(${esc(m.uf)})</span>` : "")
  );
}

export interface ItemMarcaDestaque {
  nome: string;
  slug: string;
  total: number;
}

/** Marca com idade média nacional (só no recorte Brasil, com detalhes MM). */
export interface ItemMarcaIdadeDestaque extends ItemMarcaDestaque {
  /** Idade média em anos (mesmo critério do ranking `#/ranking`). */
  idade: number;
  /** Ano médio de fabricação (= ano de referência − idade). */
  anoMedio: number;
}

/** Marca pelo % de importados (só no recorte Brasil, com detalhes MM). */
export interface ItemMarcaImportadosDestaque extends ItemMarcaDestaque {
  /** Fração de veículos importados (0–1), mesmo critério do ranking. */
  pctImportados: number;
}

/** Marca pelo nº de municípios (só no recorte Brasil, com detalhes MM). */
export interface ItemMarcaEspalhadosDestaque extends ItemMarcaDestaque {
  /** Nº de municípios com a marca no Brasil. */
  municipios: number;
}

export interface ItemModeloDestaque {
  nome: string;
  slug: string;
  marcaNome: string;
  marcaSlug: string;
  total: number;
}

/** Modelo com idade média nacional (só no recorte Brasil, com detalhes MM). */
export interface ItemModeloIdadeDestaque extends ItemModeloDestaque {
  /** Idade média em anos (mesmo critério do ranking `#/ranking`). */
  idade: number;
  /** Ano médio de fabricação (= ano de referência − idade). */
  anoMedio: number;
}

/** Modelo pelo % de importados (só no recorte Brasil, com detalhes MM). */
export interface ItemModeloImportadosDestaque extends ItemModeloDestaque {
  /** Fração de veículos importados (0–1), mesmo critério do ranking. */
  pctImportados: number;
}

/** Modelo pelo nº de municípios (só no recorte Brasil, com detalhes MM). */
export interface ItemModeloEspalhadosDestaque extends ItemModeloDestaque {
  /** Nº de municípios com o modelo no Brasil. */
  municipios: number;
}

export interface CategoriaPredominante {
  slug: string;
  rotulo: string;
  qtd: number;
  pct: number;
}

export interface DestaquesCalculados {
  maiorFrota: RecordeMunicipio | null;
  menorFrota: RecordeMunicipio | null;
  autosPorMil: RecordeMunicipio[];
  /** Líder geral (qualquer população) quando diferente do 1º com ≥ 50 mil hab. */
  autosPorMilGeral: RecordeMunicipio | null;
  /** Maior % de automóveis na frota (≥ 50 mil hab.). */
  autosPct: RecordeMunicipio[];
  motosPorMil: RecordeMunicipio[];
  /** Maior % de motocicletas na frota (≥ 50 mil hab.). */
  motosPct: RecordeMunicipio[];
  /** Mais caminhões por 1.000 hab. (≥ 50 mil hab.). */
  caminhoesPorMil: RecordeMunicipio[];
  /** Maior % de caminhões na frota (≥ 50 mil hab.). */
  caminhoesPct: RecordeMunicipio[];
  /** Mais ônibus por 1.000 hab. (≥ 50 mil hab.). */
  onibusPorMil: RecordeMunicipio[];
  /** Maior % de ônibus na frota (≥ 50 mil hab.). */
  onibusPct: RecordeMunicipio[];
  /** Mais caminhonetes por 1.000 hab. (≥ 50 mil hab.). */
  caminhonetesPorMil: RecordeMunicipio[];
  /** Maior % de caminhonetes na frota (≥ 50 mil hab.). */
  caminhonetesPct: RecordeMunicipio[];
  /**
   * Menos veículos por 1.000 hab. (≥ 50 mil hab., frota e pop. > 0).
   * Ordenação ascendente — municípios menos motorizados.
   */
  menosVeiculosPorMil: RecordeMunicipio[];
  crescimento: RecordeMunicipio[];
  /**
   * Menor crescimento 2013 → 2026 (%) — mesmos critérios de `crescimento`
   * (≥ 50 mil hab., frota inicial > 0), ordenação ascendente (inclui queda).
   */
  menorCrescimento: RecordeMunicipio[];
  eletricos: RecordeMunicipio[];
  /**
   * Mais veículos a diesel (%) — só a categoria `diesel` (≥ 50 mil hab.).
   * Reusa o mesmo `combustivel.json` dos elétricos (sem download extra).
   */
  diesel: RecordeMunicipio[];
  /**
   * Mais veículos a GNV (%) — soma das categorias com gás natural (≥ 50 mil
   * hab.). Reusa o mesmo `combustivel.json` dos elétricos.
   */
  gnv: RecordeMunicipio[];
  /**
   * Mais veículos flex (%) — só a categoria `alcool-gasolina` (≥ 50 mil hab.).
   * Reusa o mesmo `combustivel.json` dos elétricos (sem download extra).
   */
  flex: RecordeMunicipio[];
  /**
   * Mais veículos a etanol (%) — só a categoria `alcool` (≥ 50 mil hab.).
   * Reusa o mesmo `combustivel.json` dos elétricos (sem download extra).
   */
  etanol: RecordeMunicipio[];
  /**
   * Mais veículos a gasolina (%) — só a categoria `gasolina` (≥ 50 mil hab.).
   * Reusa o mesmo `combustivel.json` dos elétricos (sem download extra).
   */
  gasolina: RecordeMunicipio[];
  /**
   * Mais veículos híbridos gasolina/elétrico (%) — só a categoria
   * `gasolina-eletrico` (≥ 50 mil hab.). Denominador = frota total da dimensão
   * combustível, igual a `diesel` / `flex` / `etanol` / `gasolina`. Reusa o
   * mesmo `combustivel.json` dos elétricos (sem download extra).
   */
  gasolinaEletrico: RecordeMunicipio[];
  /**
   * Mais veículos híbridos flex (%) — só a categoria
   * `gasolina-alcool-eletrico` (≥ 50 mil hab.). Denominador = frota total da
   * dimensão combustível, igual a `gasolinaEletrico`. Reusa o mesmo
   * `combustivel.json` dos elétricos (sem download extra).
   */
  gasolinaAlcoolEletrico: RecordeMunicipio[];
  /**
   * Mais veículos híbridos plug-in (%) — só a categoria `hibrido-plug-in`
   * (≥ 50 mil hab.). Denominador = frota total da dimensão combustível,
   * igual a `gasolinaEletrico` e `gasolinaAlcoolEletrico`. Reusa o mesmo
   * `combustivel.json` dos elétricos (sem download extra).
   */
  hibridoPlugIn: RecordeMunicipio[];
  /**
   * Mais veículos flex + GNV (%) — só a categoria
   * `gasolina-alcool-gas-natural` (≥ 50 mil hab.). Denominador = frota
   * total da dimensão combustível, igual a `hibridoPlugIn`. Reusa o mesmo
   * `combustivel.json` dos elétricos (sem download extra).
   */
  flexGnv: RecordeMunicipio[];
  /**
   * Mais veículos gasolina + GNV (%) — só a categoria
   * `gasolina-gas-natural-veicular` (≥ 50 mil hab.). Denominador = frota
   * total da dimensão combustível, igual a `flexGnv`. Reusa o mesmo
   * `combustivel.json` dos elétricos (sem download extra).
   */
  gasolinaGnv: RecordeMunicipio[];
  /**
   * Mais veículos híbridos (%) — só a categoria SENATRAN `HIBRIDO`
   * (`slug === "hibrido"`, ≥ 50 mil hab.), distinta de `GASOLINA/ELETRICO`,
   * `GASOLINA/ALCOOL/ELETRICO` e `HIBRIDO PLUG-IN`. Denominador = frota
   * total da dimensão combustível, igual a `gasolinaGnv`. Reusa o mesmo
   * `combustivel.json` dos elétricos (sem download extra).
   */
  hibrido: RecordeMunicipio[];
  /**
   * Mais veículos híbridos diesel/elétrico (%) — só a categoria SENATRAN
   * `DIESEL/ELETRICO` (`slug === "diesel-eletrico"`, ≥ 50 mil hab.),
   * distinta de `DIESEL` e de `HIBRIDO`. Denominador = frota total da
   * dimensão combustível, igual a `hibrido`. Reusa o mesmo
   * `combustivel.json` dos elétricos (sem download extra).
   */
  dieselEletrico: RecordeMunicipio[];
  /**
   * Mais veículos álcool + GNV (%) — só a categoria
   * `alcool-gas-natural-veicular` (≥ 50 mil hab.), distinta de álcool
   * puro e das outras misturas com gás natural. Denominador = frota
   * total da dimensão combustível, igual a `gasolinaGnv`. Reusa o mesmo
   * `combustivel.json` dos elétricos (sem download extra).
   */
  alcoolGnv: RecordeMunicipio[];
  /**
   * Mais veículos elétricos (fonte externa) (%) — só a categoria
   * `eletrico-fonte-externa` (≥ 50 mil hab.), distinta do agregado
   * `eletricos` (elétricos e híbridos) e das outras categorias elétricas
   * (fonte interna, híbridos). Denominador = frota total da dimensão
   * combustível, igual a `alcoolGnv`. Reusa o mesmo `combustivel.json`
   * dos elétricos (sem download extra).
   */
  eletricoFonteExterna: RecordeMunicipio[];
  /**
   * Mais veículos elétricos (fonte interna) (%) — só a categoria
   * `eletrico-fonte-interna` (≥ 50 mil hab.), distinta do agregado
   * `eletricos` (elétricos e híbridos) e das outras categorias elétricas
   * (fonte externa, híbridos). Denominador = frota total da dimensão
   * combustível, igual a `eletricoFonteExterna`. Reusa o mesmo
   * `combustivel.json` dos elétricos (sem download extra).
   */
  eletricoFonteInterna: RecordeMunicipio[];
  /**
   * Mais veículos gasolina / gás natural (%) — só a categoria
   * `gasol-gas-natural-combustivel` (≥ 50 mil hab.), distinta de
   * `gasolina-gas-natural-veicular` (“Gasolina / Gás natural veicular
   * (GNV)”). Denominador = frota total da dimensão combustível, igual a
   * `eletricoFonteInterna`. Reusa o mesmo `combustivel.json` dos
   * elétricos (sem download extra).
   */
  gasolinaGasNatural: RecordeMunicipio[];
  /**
   * Mais veículos a gás metano (%) — só a categoria `gas-metano`
   * (≥ 50 mil hab.). Denominador = frota total da dimensão combustível,
   * igual a `gasolinaGasNatural`. Reusa o mesmo `combustivel.json` dos
   * elétricos (sem download extra).
   */
  gasMetano: RecordeMunicipio[];
  /**
   * Mais veículos álcool / gás natural (%) — só a categoria
   * `alcool-gas-natural-combustivel` (≥ 50 mil hab.). Denominador = frota
   * total da dimensão combustível, igual a `gasMetano`. Reusa o mesmo
   * `combustivel.json` dos elétricos (sem download extra).
   */
  alcoolGasNatural: RecordeMunicipio[];
  /**
   * Mais veículos diesel + GNV (%) — só a categoria
   * `diesel-gas-natural-veicular` (≥ 50 mil hab.), distinta de diesel
   * puro e das outras misturas com gás natural. Denominador = frota
   * total da dimensão combustível, igual a `alcoolGnv`. Reusa o mesmo
   * `combustivel.json` dos elétricos (sem download extra).
   */
  dieselGnv: RecordeMunicipio[];
  /**
   * Mais veículos a gasogênio (%) — só a categoria `gasogenio`
   * (≥ 50 mil hab.). Denominador = frota total da dimensão combustível,
   * igual a `dieselGnv`. Reusa o mesmo `combustivel.json` dos elétricos
   * (sem download extra).
   */
  gasogenio: RecordeMunicipio[];
  /**
   * Mais veículos a GNL (%) — só a categoria `gas-natural-liquefeito`
   * (≥ 50 mil hab.). Denominador = frota total da dimensão combustível,
   * igual a `gasogenio`. Reusa o mesmo `combustivel.json` dos elétricos
   * (sem download extra).
   */
  gnl: RecordeMunicipio[];
  /**
   * Mais veículos diesel / gás natural (%) — só a categoria
   * `diesel-gas-natural-combustivel` (≥ 50 mil hab.). Denominador = frota
   * total da dimensão combustível, igual a `gnl`. Reusa o mesmo
   * `combustivel.json` dos elétricos (sem download extra).
   */
  dieselGasNatural: RecordeMunicipio[];
  /**
   * Mais veículos a célula de combustível (%) — só a categoria
   * `celula-combustivel` (≥ 50 mil hab.). Denominador = frota total da
   * dimensão combustível, igual a `dieselGasNatural`. Reusa o mesmo
   * `combustivel.json` dos elétricos (sem download extra).
   */
  celulaCombustivel: RecordeMunicipio[];
  /**
   * Mais veículos etanol / elétrico (%) — só a categoria
   * `etanol-eletrico` (≥ 50 mil hab.). Denominador = frota total da
   * dimensão combustível, igual a `celulaCombustivel`. Reusa o mesmo
   * `combustivel.json` dos elétricos (sem download extra).
   */
  etanolEletrico: RecordeMunicipio[];
  /**
   * Mais veículos híbrido + GNV (%) — só a categoria
   * `hibrido-gas-natural-veicular` (≥ 50 mil hab.). Denominador = frota
   * total da dimensão combustível, igual a `etanolEletrico`. Reusa o mesmo
   * `combustivel.json` dos elétricos (sem download extra).
   */
  hibridoGnv: RecordeMunicipio[];
  /**
   * Mais veículos de alta potência (200+ cv, %) — soma de `201-300`,
   * `301-500` e `acima-500` (≥ 50 mil hab.). Denominador = frota total da
   * dimensão potência (todas as faixas, inclusive `nao-informada`), igual ao
   * critério de combustível.
   */
  altaPotencia: RecordeMunicipio[];
  /**
   * Mais veículos acima de 500 cv (%) — só a faixa `acima-500` (≥ 50 mil hab.).
   * Denominador = frota total da dimensão potência (todas as faixas,
   * inclusive `nao-informada`), igual ao critério de `altaPotencia`.
   */
  potenciaAcima500: RecordeMunicipio[];
  /**
   * Mais veículos de 301 a 500 cv (%) — só a faixa `301-500` (≥ 50 mil hab.).
   * Denominador = frota total da dimensão potência (todas as faixas,
   * inclusive `nao-informada`), igual ao critério de `altaPotencia`.
   */
  potencia301a500: RecordeMunicipio[];
  /**
   * Mais veículos de 201 a 300 cv (%) — só a faixa `201-300` (≥ 50 mil hab.).
   * Denominador = frota total da dimensão potência (todas as faixas,
   * inclusive `nao-informada`), igual ao critério de `altaPotencia`.
   */
  potencia201a300: RecordeMunicipio[];
  /**
   * Mais veículos de 151 a 200 cv (%) — só a faixa `151-200` (≥ 50 mil hab.).
   * Denominador = frota total da dimensão potência (todas as faixas,
   * inclusive `nao-informada`), igual ao critério de `altaPotencia`.
   */
  potencia151a200: RecordeMunicipio[];
  /**
   * Mais veículos de 126 a 150 cv (%) — só a faixa `126-150` (≥ 50 mil hab.).
   * Denominador = frota total da dimensão potência (todas as faixas,
   * inclusive `nao-informada`), igual ao critério de `altaPotencia`.
   */
  potencia126a150: RecordeMunicipio[];
  /**
   * Mais veículos de 101 a 125 cv (%) — só a faixa `101-125` (≥ 50 mil hab.).
   * Denominador = frota total da dimensão potência (todas as faixas,
   * inclusive `nao-informada`), igual ao critério de `altaPotencia`.
   */
  potencia101a125: RecordeMunicipio[];
  /**
   * Mais veículos de 76 a 100 cv (%) — só a faixa `76-100` (≥ 50 mil hab.).
   * Denominador = frota total da dimensão potência (todas as faixas,
   * inclusive `nao-informada`), igual ao critério de `altaPotencia`.
   */
  potencia76a100: RecordeMunicipio[];
  /**
   * Mais veículos de 51 a 75 cv (%) — só a faixa `51-75` (≥ 50 mil hab.).
   * Denominador = frota total da dimensão potência (todas as faixas,
   * inclusive `nao-informada`), igual ao critério de `altaPotencia`.
   */
  potencia51a75: RecordeMunicipio[];
  /**
   * Mais veículos de 21 a 50 cv (%) — só a faixa `21-50` (≥ 50 mil hab.).
   * Denominador = frota total da dimensão potência (todas as faixas,
   * inclusive `nao-informada`), igual ao critério de `altaPotencia`.
   */
  potencia21a50: RecordeMunicipio[];
  /**
   * Mais veículos de até 20 cv (%) — só a faixa `ate-20` (≥ 50 mil hab.).
   * Denominador = frota total da dimensão potência (todas as faixas,
   * inclusive `nao-informada`), igual ao critério de `altaPotencia`.
   */
  potenciaAte20: RecordeMunicipio[];
  /**
   * Mais veículos de coleção (por 100 mil hab.) — categoria `colecao` em
   * espécie (≥ 50 mil hab., ignora `colecao === 0`).
   */
  colecao: RecordeMunicipio[];
  /**
   * Mais veículos de carga (%) — categoria `carga` em espécie (≥ 50 mil hab.).
   * Denominador = frota total da dimensão espécie (todas as categorias,
   * inclusive sem informação), igual ao critério de combustível/cor/eixos.
   */
  carga: RecordeMunicipio[];
  /**
   * Mais veículos mistos (%) — categoria `misto` em espécie (≥ 50 mil hab.).
   * Denominador = frota total da dimensão espécie (todas as categorias,
   * inclusive sem informação), igual ao critério de combustível/cor/eixos /
   * carga.
   */
  misto: RecordeMunicipio[];
  /**
   * Mais veículos de tração (%) — categoria `tracao` em espécie (≥ 50 mil hab.).
   * Denominador = frota total da dimensão espécie (todas as categorias,
   * inclusive sem informação), igual ao critério de combustível/cor/eixos /
   * carga / misto.
   */
  tracao: RecordeMunicipio[];
  /**
   * Mais veículos especiais (%) — categoria `especial` em espécie (≥ 50 mil hab.).
   * Denominador = frota total da dimensão espécie (todas as categorias,
   * inclusive sem informação), igual ao critério de combustível/cor/eixos /
   * carga / misto / tração.
   */
  especial: RecordeMunicipio[];
  /**
   * Mais veículos de corrida (%) — categoria `corrida` em espécie (≥ 50 mil hab.).
   * Denominador = frota total da dimensão espécie (todas as categorias,
   * inclusive sem informação), igual ao critério de combustível/cor/eixos /
   * carga / misto / tração / especial.
   */
  corrida: RecordeMunicipio[];
  /**
   * Mais veículos de passageiros (%) — categoria `passageiro` em espécie (≥ 50 mil hab.).
   * Denominador = frota total da dimensão espécie (todas as categorias,
   * inclusive sem informação), igual ao critério de combustível/cor/eixos /
   * carga / misto / tração / especial / corrida.
   */
  passageiro: RecordeMunicipio[];
  /**
   * Mais veículos financiados (alienação fiduciária, %) — categoria
   * `alienacao-fiduciaria` em restrição (≥ 50 mil hab.). Denominador = frota
   * real (`TOTAL`), não a soma das colunas de restrição (um veículo pode ter
   * mais de uma).
   */
  alienacaoFiduciaria: RecordeMunicipio[];
  /**
   * Mais veículos com restrição judicial (%) — categoria `restricao-judical`
   * (slug SENATRAN; rótulo “judicial”) (≥ 50 mil hab.). Mesmo denominador de
   * frota real que `alienacaoFiduciaria`.
   */
  restricaoJudicial: RecordeMunicipio[];
  /**
   * Mais veículos com restrição de roubo/furto (%) — categoria
   * `restricao-por-roubo-e-furto` (≥ 50 mil hab.). Mesmo denominador de frota
   * real que `alienacaoFiduciaria` / `restricaoJudicial`.
   */
  restricaoRouboFurto: RecordeMunicipio[];
  /**
   * Mais veículos sem restrição (%) — categoria `sem-restricao` (≥ 50 mil
   * hab.). Mesmo denominador de frota real que `alienacaoFiduciaria` /
   * `restricaoJudicial` / `restricaoRouboFurto`.
   */
  semRestricao: RecordeMunicipio[];
  /**
   * Mais benefício tributário (%) — categoria
   * `restricao-beneficiario-tributario` (isenção fiscal: PCD, táxis etc.)
   * (≥ 50 mil hab.). Mesmo denominador de frota real que
   * `alienacaoFiduciaria` / `restricaoJudicial` / `restricaoRouboFurto` /
   * `semRestricao`.
   */
  beneficioTributario: RecordeMunicipio[];
  /**
   * Mais veículos em leasing (%) — categoria `arrendamento` (arrendamento /
   * leasing) (≥ 50 mil hab.). Mesmo denominador de frota real que
   * `alienacaoFiduciaria` / `restricaoJudicial` / `restricaoRouboFurto` /
   * `semRestricao` / `beneficioTributario`.
   */
  arrendamento: RecordeMunicipio[];
  /**
   * Mais veículos com restrição administrativa (%) — categoria
   * `restricao-administrativa` (≥ 50 mil hab.). Mesmo denominador de frota
   * real que `alienacaoFiduciaria` / `restricaoJudicial` /
   * `restricaoRouboFurto` / `semRestricao` / `beneficioTributario` /
   * `arrendamento`.
   */
  restricaoAdministrativa: RecordeMunicipio[];
  /**
   * Mais veículos com reserva de domínio (%) — categoria
   * `reserva-de-dominio` (≥ 50 mil hab.). Mesmo denominador de frota real
   * que `alienacaoFiduciaria` / `restricaoJudicial` /
   * `restricaoRouboFurto` / `semRestricao` / `beneficioTributario` /
   * `arrendamento` / `restricaoAdministrativa`.
   */
  reservaDeDominio: RecordeMunicipio[];
  /**
   * Mais veículos com penhor (%) — categoria `penhor` (≥ 50 mil hab.).
   * Mesmo denominador de frota real que `alienacaoFiduciaria` /
   * `restricaoJudicial` / `restricaoRouboFurto` / `semRestricao` /
   * `beneficioTributario` / `arrendamento` /
   * `restricaoAdministrativa` / `reservaDeDominio`.
   */
  penhor: RecordeMunicipio[];
  /**
   * Mais veículos com baixa de alienação judicial (%) — categoria
   * `baixa-alienacao-por-ordem-judicial` (≥ 50 mil hab.). Mesmo
   * denominador de frota real que `alienacaoFiduciaria` /
   * `restricaoJudicial` / `restricaoRouboFurto` / `semRestricao` /
   * `beneficioTributario` / `arrendamento` /
   * `restricaoAdministrativa` / `reservaDeDominio` / `penhor`.
   */
  baixaAlienacaoJudicial: RecordeMunicipio[];
  /**
   * Mais veículos brancos (%) — categoria `branca` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência.
   */
  brancos: RecordeMunicipio[];
  /**
   * Mais veículos pretos (%) — categoria `preta` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos.
   */
  pretos: RecordeMunicipio[];
  /**
   * Mais veículos prata (%) — categoria `prata` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos /
   * pretos.
   */
  prata: RecordeMunicipio[];
  /**
   * Mais veículos vermelhos (%) — categoria `vermelha` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos /
   * pretos / prata.
   */
  vermelhos: RecordeMunicipio[];
  /**
   * Mais veículos cinza (%) — categoria `cinza` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos /
   * pretos / prata / vermelhos.
   */
  cinza: RecordeMunicipio[];
  /**
   * Mais veículos azuis (%) — categoria `azul` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos /
   * pretos / prata / vermelhos / cinza.
   */
  azul: RecordeMunicipio[];
  /**
   * Mais veículos verdes (%) — categoria `verde` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos /
   * pretos / prata / vermelhos / cinza / azul.
   */
  verde: RecordeMunicipio[];
  /**
   * Mais veículos amarelos (%) — categoria `amarela` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos /
   * pretos / prata / vermelhos / cinza / azul / verde.
   */
  amarelo: RecordeMunicipio[];
  /**
   * Mais veículos marrons (%) — categoria `marrom` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos /
   * pretos / prata / vermelhos / cinza / azul / verde / amarelo.
   */
  marrom: RecordeMunicipio[];
  /**
   * Mais veículos laranjas (%) — categoria `laranja` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos /
   * pretos / prata / vermelhos / cinza / azul / verde / amarelo / marrom.
   */
  laranja: RecordeMunicipio[];
  /**
   * Mais veículos beges (%) — categoria `bege` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos /
   * pretos / prata / vermelhos / cinza / azul / verde / amarelo / marrom /
   * laranja.
   */
  bege: RecordeMunicipio[];
  /**
   * Mais veículos dourados (%) — categoria `dourada` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos /
   * pretos / prata / vermelhos / cinza / azul / verde / amarelo / marrom /
   * laranja / bege.
   */
  dourada: RecordeMunicipio[];
  /**
   * Mais veículos roxos (%) — categoria `roxa` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos /
   * pretos / prata / vermelhos / cinza / azul / verde / amarelo / marrom /
   * laranja / bege / dourada.
   */
  roxa: RecordeMunicipio[];
  /**
   * Mais veículos rosas (%) — categoria `rosa` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos /
   * pretos / prata / vermelhos / cinza / azul / verde / amarelo / marrom /
   * laranja / bege / dourada / roxa.
   */
  rosa: RecordeMunicipio[];
  /**
   * Mais veículos grená (%) — categoria `grena` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos /
   * pretos / prata / vermelhos / cinza / azul / verde / amarelo / marrom /
   * laranja / bege / dourada / roxa / rosa.
   */
  grena: RecordeMunicipio[];
  /**
   * Mais veículos fantasia (%) — categoria `fantasia` em cor (≥ 50 mil hab.).
   * Denominador = frota total da dimensão cor (todas as cores, inclusive
   * sem informação), igual ao critério de combustível/potência / brancos /
   * pretos / prata / vermelhos / cinza / azul / verde / amarelo / marrom /
   * laranja / bege / dourada / roxa / rosa / grená.
   */
  fantasia: RecordeMunicipio[];
  /**
   * Mais veículos pesados (3+ eixos, %) — soma de `3`, `4` e `5-ou-mais`
   * (≥ 50 mil hab.). Denominador = frota total da dimensão eixos (todas as
   * faixas, inclusive `nao-informado`).
   */
  pesados: RecordeMunicipio[];
  /**
   * Mais veículos de 2 eixos (%) — só a faixa `2` (≥ 50 mil hab.).
   * Denominador = frota total da dimensão eixos (todas as faixas, inclusive
   * `nao-informado`), igual ao critério de `pesados`.
   */
  eixos2: RecordeMunicipio[];
  /**
   * Mais veículos de 1 eixo (%) — só a faixa `1` (≥ 50 mil hab.).
   * Denominador = frota total da dimensão eixos (todas as faixas, inclusive
   * `nao-informado`), igual ao critério de `pesados` e `eixos2`.
   */
  eixos1: RecordeMunicipio[];
  /**
   * Mais veículos de 3 eixos (%) — só a faixa `3` (≥ 50 mil hab.).
   * Denominador = frota total da dimensão eixos (todas as faixas, inclusive
   * `nao-informado`), igual ao critério de `pesados`, `eixos2` e `eixos1`.
   */
  eixos3: RecordeMunicipio[];
  /**
   * Mais veículos de 4 eixos (%) — só a faixa `4` (≥ 50 mil hab.).
   * Denominador = frota total da dimensão eixos (todas as faixas, inclusive
   * `nao-informado`), igual ao critério de `pesados`, `eixos2`, `eixos1` e
   * `eixos3`.
   */
  eixos4: RecordeMunicipio[];
  /**
   * Mais veículos de 5 ou mais eixos (%) — só a faixa `5-ou-mais`
   * (≥ 50 mil hab.). Denominador = frota total da dimensão eixos (todas as
   * faixas, inclusive `nao-informado`), igual ao critério de `pesados`,
   * `eixos2`, `eixos1`, `eixos3` e `eixos4`.
   */
  eixos5OuMais: RecordeMunicipio[];
  marcas: ItemMarcaDestaque[];
  modelos: ItemModeloDestaque[];
  /** Top carros exclusivos (superesportivos / alto luxo / etc.). */
  exclusivasCarros: ItemMarcaDestaque[];
  /** Top motos exclusivas (Ducati, Harley-Davidson, …). */
  exclusivasMotos: ItemMarcaDestaque[];
  /**
   * Top marcas com frota mais nova (menor idade média). Só no Brasil, com
   * detalhes MM e frota ≥ `MINIMO_AUTOMATICO`; vazio fora disso.
   */
  marcasMaisNovas: ItemMarcaIdadeDestaque[];
  /**
   * Top marcas com frota mais antiga (maior idade média). Mesmo critério de
   * `marcasMaisNovas`.
   */
  marcasMaisAntigas: ItemMarcaIdadeDestaque[];
  /**
   * Top modelos com frota mais nova (menor idade média). Só no Brasil, com
   * detalhes MM, frota ≥ `MINIMO_AUTOMATICO` e sem `"Sem modelo informado"`;
   * vazio fora disso.
   */
  modelosMaisNovos: ItemModeloIdadeDestaque[];
  /**
   * Top modelos com frota mais antiga (maior idade média). Mesmo critério de
   * `modelosMaisNovos`.
   */
  modelosMaisAntigos: ItemModeloIdadeDestaque[];
  /**
   * Top marcas mais importadas (% importados). Só no Brasil, com detalhes MM
   * e frota ≥ `MINIMO_AUTOMATICO`; vazio fora disso.
   */
  marcasMaisImportadas: ItemMarcaImportadosDestaque[];
  /**
   * Top marcas mais espalhadas (nº de municípios). Só no Brasil, com detalhes
   * MM e frota ≥ `MINIMO_AUTOMATICO`; vazio fora disso.
   */
  marcasMaisEspalhadas: ItemMarcaEspalhadosDestaque[];
  /**
   * Top modelos mais importados (% importados). Só no Brasil, com detalhes MM,
   * frota ≥ `MINIMO_AUTOMATICO` e sem `"Sem modelo informado"`; vazio fora disso.
   */
  modelosMaisImportados: ItemModeloImportadosDestaque[];
  /**
   * Top modelos mais espalhados (nº de municípios). Só no Brasil, com detalhes
   * MM, frota ≥ `MINIMO_AUTOMATICO` e sem `"Sem modelo informado"`; vazio fora
   * disso.
   */
  modelosMaisEspalhados: ItemModeloEspalhadosDestaque[];
  corPredominante: CategoriaPredominante | null;
  combustivelPredominante: CategoriaPredominante | null;
}

/** Mapa denso de uma dimensão (potência, espécie, …) + slugs das categorias. */
export type ExtraMapaDim = {
  mapa: MapaDim;
  categorias: readonly string[];
} | null;

export interface ExtrasDestaques {
  historico?: ExtrasRanking["historico"];
  combustivel?: ExtrasRanking["combustivel"];
  /** Potência por município (`dim/mapa/potencia.json`). */
  potencia?: ExtraMapaDim;
  /** Espécie por município (`dim/mapa/especie.json`) — cartões coleção / carga / misto / tração / especial / corrida / passageiro. */
  especie?: ExtraMapaDim;
  /** Restrição por município (`dim/mapa/restricao.json`). */
  restricao?: ExtraMapaDim;
  /** Cor por município (`dim/mapa/cor.json`) — cartões brancos / pretos / prata / vermelhos / cinza / azul / verde / amarelo / marrom / laranja / bege / dourada / roxa / rosa / grená / fantasia. */
  cor?: ExtraMapaDim;
  /** Eixos por município (`dim/mapa/eixos.json`) — cartão “Mais veículos pesados”. */
  eixos?: ExtraMapaDim;
  indice?: IndiceMM | null;
  /** Idades/importados/municípios das marcas (só Brasil; ver `carregarDetalhesMM`). */
  detalhes?: DetalhesMM | null;
  nacionalDim?: NacionalDim | null;
  categoriasCor?: readonly CategoriaDim[];
  categoriasCombustivel?: readonly CategoriaDim[];
}

/**
 * A página `#/destaques`? Aceita barra final e ignora query
 * (`?uf=`, `?regiao=`, `?tema=`, `?q=`).
 */
export function ehRotaDestaques(hash: string): boolean {
  const caminho =
    hash.indexOf("?") >= 0 ? hash.slice(0, hash.indexOf("?")) : hash;
  return /^#\/destaques\/?$/i.test(caminho);
}

/** Link do mapa no modo crescimento desde o primeiro recorte. */
export function linkMapaCrescimento(
  pathname: string,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
): string {
  const p = new URLSearchParams();
  p.set("comparar", MES_COMPARAR_CRESCIMENTO);
  anexarFocoMapa(p, filtro);
  return `${pathname}?${p.toString()}`;
}

/** Link do mapa na métrica "% da frota" para automóveis. */
export function linkMapaAutomoveisPct(
  pathname: string,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
): string {
  const p = new URLSearchParams();
  p.set("tipo", "automovel");
  p.set("metrica", "pct");
  anexarFocoMapa(p, filtro);
  return `${pathname}?${p.toString()}`;
}

/** Link do mapa na métrica "% da frota" para motocicletas. */
export function linkMapaMotosPct(
  pathname: string,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
): string {
  const p = new URLSearchParams();
  p.set("tipo", "motocicleta");
  p.set("metrica", "pct");
  anexarFocoMapa(p, filtro);
  return `${pathname}?${p.toString()}`;
}

/** Link do mapa na métrica "% da frota" para caminhões. */
export function linkMapaCaminhoesPct(
  pathname: string,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
): string {
  const p = new URLSearchParams();
  p.set("tipo", "caminhao");
  p.set("metrica", "pct");
  anexarFocoMapa(p, filtro);
  return `${pathname}?${p.toString()}`;
}

/** Link do mapa na métrica "% da frota" para ônibus. */
export function linkMapaOnibusPct(
  pathname: string,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
): string {
  const p = new URLSearchParams();
  p.set("tipo", "onibus");
  p.set("metrica", "pct");
  anexarFocoMapa(p, filtro);
  return `${pathname}?${p.toString()}`;
}

/** Link do mapa na métrica "% da frota" para caminhonetes. */
export function linkMapaCaminhonetesPct(
  pathname: string,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
): string {
  const p = new URLSearchParams();
  p.set("tipo", "caminhonete");
  p.set("metrica", "pct");
  anexarFocoMapa(p, filtro);
  return `${pathname}?${p.toString()}`;
}

/**
 * Link do mapa numa dimensão densa (ex.: `?dim=potencia&valor=201-300`).
 * Usado pelos cartões sem indicador dedicado no ranking de municípios.
 * Com `metrica: "pct"`, abre na métrica "% da frota" (ex.: cartão carga).
 */
export function linkMapaDimensao(
  pathname: string,
  dim: string,
  valor: string,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
  metrica?: "pct",
): string {
  const p = new URLSearchParams();
  p.set("dim", dim);
  p.set("valor", valor);
  if (metrica === "pct") p.set("metrica", "pct");
  anexarFocoMapa(p, filtro);
  return `${pathname}?${p.toString()}`;
}

/**
 * Link do mapa na dimensão combustível (ex.: `?dim=combustivel&valor=diesel`).
 * Usado pelos cartões de diesel / GNV / flex / etanol / gasolina — não há
 * indicador de ranking dedicado.
 */
export function linkMapaCombustivel(
  pathname: string,
  valor: string,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
): string {
  return linkMapaDimensao(pathname, "combustivel", valor, filtro);
}

/**
 * Categoria Diesel pura (`slug === "diesel"`). Misturas (diesel/elétrico,
 * diesel/GNV) ficam de fora — o cartão deixa isso explícito na nota.
 */
export const SLUG_DIESEL = "diesel";

export const SLUGS_DIESEL: readonly string[] = [SLUG_DIESEL];

/**
 * Categorias com gás natural veicular (GNV) / gás natural / metano / GNL,
 * conforme `public/data/dim/meta.json`. Inclui misturas (gasolina+GNV,
 * diesel+GNV, híbrido+GNV, flex+GNV etc.).
 */
export const SLUGS_GNV: readonly string[] = [
  "gas-natural-veicular",
  "gasolina-alcool-gas-natural",
  "gasolina-gas-natural-veicular",
  "alcool-gas-natural-veicular",
  "diesel-gas-natural-veicular",
  "hibrido-gas-natural-veicular",
  "gasol-gas-natural-combustivel",
  "alcool-gas-natural-combustivel",
  "diesel-gas-natural-combustivel",
  "gas-metano",
  "gas-natural-liquefeito",
];

/**
 * Categoria flex pura (`slug === "alcool-gasolina"`, rótulo “Álcool /
 * Gasolina (flex)”). Misturas (flex+GNV, híbrido flex) ficam de fora.
 */
export const SLUG_FLEX = "alcool-gasolina";

export const SLUGS_FLEX: readonly string[] = [SLUG_FLEX];

/**
 * Categoria álcool/etanol pura (`slug === "alcool"`, rótulo “Álcool”).
 * Misturas (álcool+GNV, etanol/elétrico) ficam de fora.
 */
export const SLUG_ETANOL = "alcool";

export const SLUGS_ETANOL: readonly string[] = [SLUG_ETANOL];

/**
 * Categoria gasolina pura (`slug === "gasolina"`, rótulo “Gasolina”).
 * Misturas (flex, gasolina+GNV, gasolina/elétrico) ficam de fora.
 */
export const SLUG_GASOLINA = "gasolina";

export const SLUGS_GASOLINA: readonly string[] = [SLUG_GASOLINA];

/**
 * Categoria híbrida gasolina/elétrico pura (`slug === "gasolina-eletrico"`,
 * rótulo “Gasolina / Elétrico (híbrido)”). Outros híbridos (híbrido flex,
 * diesel/elétrico, plug-in, “Híbrido”) ficam de fora.
 */
export const SLUG_GASOLINA_ELETRICO = "gasolina-eletrico";

export const SLUGS_GASOLINA_ELETRICO: readonly string[] = [
  SLUG_GASOLINA_ELETRICO,
];

/**
 * Categoria híbrida flex (`slug === "gasolina-alcool-eletrico"`,
 * rótulo “Gasolina / Álcool / Elétrico (híbrido flex)”). Outros híbridos
 * (gasolina/elétrico, diesel/elétrico, plug-in, “Híbrido”) ficam de fora.
 */
export const SLUG_GASOLINA_ALCOOL_ELETRICO = "gasolina-alcool-eletrico";

export const SLUGS_GASOLINA_ALCOOL_ELETRICO: readonly string[] = [
  SLUG_GASOLINA_ALCOOL_ELETRICO,
];

/**
 * Categoria híbrida plug-in (`slug === "hibrido-plug-in"`,
 * rótulo “Híbrido plug-in”). Outros híbridos (gasolina/elétrico,
 * híbrido flex, diesel/elétrico, “Híbrido”) ficam de fora.
 */
export const SLUG_HIBRIDO_PLUG_IN = "hibrido-plug-in";

export const SLUGS_HIBRIDO_PLUG_IN: readonly string[] = [SLUG_HIBRIDO_PLUG_IN];

/**
 * Categoria flex + GNV (`slug === "gasolina-alcool-gas-natural"`,
 * rótulo “Gasolina / Álcool / Gás natural (flex + GNV)”). Flex puro,
 * gasolina+GNV, álcool+GNV e outras misturas com gás natural ficam de fora.
 */
export const SLUG_FLEX_GNV = "gasolina-alcool-gas-natural";

export const SLUGS_FLEX_GNV: readonly string[] = [SLUG_FLEX_GNV];

/**
 * Categoria gasolina + GNV (`slug === "gasolina-gas-natural-veicular"`,
 * rótulo “Gasolina / Gás natural veicular (GNV)”). Gasolina pura,
 * flex+GNV, álcool+GNV e outras misturas com gás natural ficam de fora.
 */
export const SLUG_GASOLINA_GNV = "gasolina-gas-natural-veicular";

export const SLUGS_GASOLINA_GNV: readonly string[] = [SLUG_GASOLINA_GNV];

/**
 * Categoria híbrido (`slug === "hibrido"`, rótulo “Híbrido”, bruto
 * SENATRAN `HIBRIDO`). Gasolina/elétrico, gasolina/álcool/elétrico,
 * híbrido plug-in e outras categorias híbridas ficam de fora.
 */
export const SLUG_HIBRIDO = "hibrido";

export const SLUGS_HIBRIDO: readonly string[] = [SLUG_HIBRIDO];

/**
 * Categoria diesel/elétrico híbrido (`slug === "diesel-eletrico"`, rótulo
 * “Diesel / Elétrico (híbrido)”, bruto SENATRAN `DIESEL/ELETRICO`).
 * Diesel puro e a categoria “Híbrido” ficam de fora.
 */
export const SLUG_DIESEL_ELETRICO = "diesel-eletrico";

export const SLUGS_DIESEL_ELETRICO: readonly string[] = [SLUG_DIESEL_ELETRICO];

/**
 * Categoria álcool + GNV (`slug === "alcool-gas-natural-veicular"`,
 * rótulo “Álcool / Gás natural veicular (GNV)”). Álcool puro,
 * flex+GNV, gasolina+GNV e outras misturas com gás natural ficam de fora.
 */
export const SLUG_ALCOOL_GNV = "alcool-gas-natural-veicular";

export const SLUGS_ALCOOL_GNV: readonly string[] = [SLUG_ALCOOL_GNV];

/**
 * Categoria elétrico (fonte externa) (`slug === "eletrico-fonte-externa"`,
 * rótulo “Elétrico (fonte externa)”). Só essa categoria; o agregado
 * `eletricos`, “Elétrico”, “Elétrico (fonte interna)” e os híbridos ficam
 * de fora.
 */
export const SLUG_ELETRICO_FONTE_EXTERNA = "eletrico-fonte-externa";

export const SLUGS_ELETRICO_FONTE_EXTERNA: readonly string[] = [
  SLUG_ELETRICO_FONTE_EXTERNA,
];

/**
 * Categoria elétrico (fonte interna) (`slug === "eletrico-fonte-interna"`,
 * rótulo “Elétrico (fonte interna)”). Só essa categoria; o agregado
 * `eletricos`, “Elétrico”, “Elétrico (fonte externa)” e os híbridos ficam
 * de fora.
 */
export const SLUG_ELETRICO_FONTE_INTERNA = "eletrico-fonte-interna";

export const SLUGS_ELETRICO_FONTE_INTERNA: readonly string[] = [
  SLUG_ELETRICO_FONTE_INTERNA,
];

/**
 * Categoria gasolina / gás natural (`slug === "gasol-gas-natural-combustivel"`,
 * rótulo “Gasolina / Gás natural”). Só essa categoria; “Gasolina / Gás
 * natural veicular (GNV)”, GNV puro e as outras misturas com gás natural
 * ficam de fora.
 */
export const SLUG_GASOLINA_GAS_NATURAL = "gasol-gas-natural-combustivel";

export const SLUGS_GASOLINA_GAS_NATURAL: readonly string[] = [
  SLUG_GASOLINA_GAS_NATURAL,
];

/**
 * Categoria gás metano (`slug === "gas-metano"`, rótulo “Gás metano”).
 * Só essa categoria; as categorias com gás natural / GNV ficam de fora.
 */
export const SLUG_GAS_METANO = "gas-metano";

export const SLUGS_GAS_METANO: readonly string[] = [SLUG_GAS_METANO];

/**
 * Categoria álcool / gás natural (`slug === "alcool-gas-natural-combustivel"`,
 * rótulo “Álcool / Gás natural”). Só essa categoria; distinta de
 * “Álcool / Gás natural veicular (GNV)” (`alcool-gas-natural-veicular`).
 */
export const SLUG_ALCOOL_GAS_NATURAL = "alcool-gas-natural-combustivel";

export const SLUGS_ALCOOL_GAS_NATURAL: readonly string[] = [
  SLUG_ALCOOL_GAS_NATURAL,
];

/**
 * Categoria diesel + GNV (`slug === "diesel-gas-natural-veicular"`,
 * rótulo “Diesel / Gás natural veicular (GNV)”). Diesel puro,
 * “Diesel / Gás natural” (`diesel-gas-natural-combustivel`) e outras
 * misturas com gás natural ficam de fora.
 */
export const SLUG_DIESEL_GNV = "diesel-gas-natural-veicular";

export const SLUGS_DIESEL_GNV: readonly string[] = [SLUG_DIESEL_GNV];

/**
 * Categoria gasogênio (`slug === "gasogenio"`, rótulo “Gasogênio”).
 * Só essa categoria; as demais categorias de combustível ficam de fora.
 */
export const SLUG_GASOGENIO = "gasogenio";

export const SLUGS_GASOGENIO: readonly string[] = [SLUG_GASOGENIO];

/**
 * Categoria gás natural liquefeito (`slug === "gas-natural-liquefeito"`,
 * rótulo “Gás natural liquefeito (GNL)”).
 * Só essa categoria; as demais categorias de combustível ficam de fora.
 */
export const SLUG_GNL = "gas-natural-liquefeito";

export const SLUGS_GNL: readonly string[] = [SLUG_GNL];

/**
 * Categoria diesel / gás natural (`slug === "diesel-gas-natural-combustivel"`,
 * rótulo “Diesel / Gás natural”). Só essa categoria; distinta de diesel
 * puro e de “Diesel / Gás natural veicular (GNV)”
 * (`diesel-gas-natural-veicular`).
 */
export const SLUG_DIESEL_GAS_NATURAL = "diesel-gas-natural-combustivel";

export const SLUGS_DIESEL_GAS_NATURAL: readonly string[] = [
  SLUG_DIESEL_GAS_NATURAL,
];

/**
 * Categoria célula de combustível (`slug === "celula-combustivel"`,
 * rótulo “Célula de combustível”). Só essa categoria.
 */
export const SLUG_CELULA_COMBUSTIVEL = "celula-combustivel";

export const SLUGS_CELULA_COMBUSTIVEL: readonly string[] = [
  SLUG_CELULA_COMBUSTIVEL,
];

/**
 * Categoria etanol / elétrico (`slug === "etanol-eletrico"`,
 * rótulo “Etanol / Elétrico (híbrido)”). Só essa categoria.
 */
export const SLUG_ETANOL_ELETRICO = "etanol-eletrico";

export const SLUGS_ETANOL_ELETRICO: readonly string[] = [SLUG_ETANOL_ELETRICO];

/**
 * Categoria híbrido + GNV (`slug === "hibrido-gas-natural-veicular"`,
 * rótulo “Híbrido / Gás natural veicular (GNV)”). Só essa categoria.
 */
export const SLUG_HIBRIDO_GNV = "hibrido-gas-natural-veicular";

export const SLUGS_HIBRIDO_GNV: readonly string[] = [SLUG_HIBRIDO_GNV];

const SET_DIESEL = new Set<string>(SLUGS_DIESEL);
const SET_GNV = new Set<string>(SLUGS_GNV);
const SET_FLEX = new Set<string>(SLUGS_FLEX);
const SET_ETANOL = new Set<string>(SLUGS_ETANOL);
const SET_GASOLINA = new Set<string>(SLUGS_GASOLINA);

/** `true` só para a categoria Diesel pura (`diesel`). */
export function ehCategoriaDiesel(slug: string): boolean {
  return SET_DIESEL.has(slug);
}

/** `true` para qualquer categoria de GNV / gás natural do meta. */
export function ehCategoriaGnv(slug: string): boolean {
  return SET_GNV.has(slug);
}

/** `true` só para a categoria flex pura (`alcool-gasolina`). */
export function ehCategoriaFlex(slug: string): boolean {
  return SET_FLEX.has(slug);
}

/** `true` só para a categoria álcool/etanol pura (`alcool`). */
export function ehCategoriaEtanol(slug: string): boolean {
  return SET_ETANOL.has(slug);
}

/** `true` só para a categoria gasolina pura (`gasolina`). */
export function ehCategoriaGasolina(slug: string): boolean {
  return SET_GASOLINA.has(slug);
}

/**
 * Participação (%) dos slugs pedidos na frota de combustível do município.
 * Mesmo critério de `eletricosPorCodigo`: denominador = soma de todas as
 * categorias da linha (inclui `sem-informacao` / `nao-identificado` se
 * presentes no mapa).
 */
export function pctSlugsCombustivelPorCodigo(
  mapa: MapaDim,
  categorias: readonly string[],
  slugs: readonly string[],
): Map<string, number | null> {
  const indices = slugs.map((s) => categorias.indexOf(s)).filter((i) => i >= 0);
  if (indices.length === 0)
    throw new Error("Nenhuma categoria de combustível encontrada nos slugs");
  const out = new Map<string, number | null>();
  mapa.municipios.forEach((codigo, i) => {
    const linha = mapa.v[i] ?? [];
    const total = linha.reduce((a, b) => a + b, 0);
    const parte = indices.reduce((a, j) => a + (linha[j] ?? 0), 0);
    out.set(String(codigo), total > 0 ? (parte / total) * 100 : null);
  });
  return out;
}

/**
 * Top N municípios por % de combustível (slugs), com piso populacional e
 * recorte Brasil / região / UF — espelha `topDoRanking` + `eletricos`.
 */
export function topPorPctCombustivel(
  dados: Dados,
  mapa: MapaDim,
  categorias: readonly string[],
  slugs: readonly string[],
  n = 3,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
  pop = POP_MINIMA_DESTAQUES,
): RecordeMunicipio[] {
  const pctMap = pctSlugsCombustivelPorCodigo(mapa, categorias, slugs);
  const { regiao, uf } = reconciliarRegiaoUf(filtro.regiao, filtro.uf);
  const ufsRegiao =
    !uf && regiao ? new Set(regiaoPorSlug(regiao)?.ufs ?? []) : null;
  const cTotal = dados.frota.colunas.indexOf("TOTAL");
  const linhas: RecordeMunicipio[] = [];
  for (const [codigo, m] of Object.entries(dados.municipios)) {
    if (uf && m.uf !== uf) continue;
    if (ufsRegiao && !ufsRegiao.has(m.uf)) continue;
    if (pop > 0 && m.populacao < pop) continue;
    const valor = pctMap.get(codigo);
    if (valor === null || valor === undefined) continue;
    linhas.push({
      codigo,
      nome: m.nome,
      uf: m.uf,
      populacao: m.populacao,
      total: dados.frota.municipios[codigo]?.[cTotal] ?? 0,
      valor,
    });
  }
  linhas.sort(
    (a, b) =>
      b.valor - a.valor ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo, "pt-BR"),
  );
  return linhas.slice(0, n);
}

/**
 * Faixas de alta potência (200+ cv) em `dim/meta.json` → dimensão `potencia`.
 * Soma de `201-300`, `301-500` e `acima-500`.
 */
export const SLUGS_ALTA_POTENCIA: readonly string[] = [
  "201-300",
  "301-500",
  "acima-500",
];

/** Primeira faixa do grupo 200+ cv — alvo do link “Ver no mapa”. */
export const SLUG_ALTA_POTENCIA_MAPA = "201-300";

/**
 * Faixa "Acima de 500 cv" em `dim/meta.json` → dimensão `potencia`.
 * Slug: `acima-500`.
 */
export const SLUG_POTENCIA_ACIMA_500 = "acima-500";

/**
 * Faixa "301 a 500 cv" em `dim/meta.json` → dimensão `potencia`.
 * Slug: `301-500`.
 */
export const SLUG_POTENCIA_301_500 = "301-500";

/**
 * Faixa "201 a 300 cv" em `dim/meta.json` → dimensão `potencia`.
 * Slug: `201-300`.
 */
export const SLUG_POTENCIA_201_300 = "201-300";

/**
 * Faixa "151 a 200 cv" em `dim/meta.json` → dimensão `potencia`.
 * Slug: `151-200`.
 */
export const SLUG_POTENCIA_151_200 = "151-200";

/**
 * Faixa "126 a 150 cv" em `dim/meta.json` → dimensão `potencia`.
 * Slug: `126-150`.
 */
export const SLUG_POTENCIA_126_150 = "126-150";

/**
 * Faixa "101 a 125 cv" em `dim/meta.json` → dimensão `potencia`.
 * Slug: `101-125`.
 */
export const SLUG_POTENCIA_101_125 = "101-125";

/**
 * Faixa "76 a 100 cv" em `dim/meta.json` → dimensão `potencia`.
 * Slug: `76-100`.
 */
export const SLUG_POTENCIA_76_100 = "76-100";

/**
 * Faixa "51 a 75 cv" em `dim/meta.json` → dimensão `potencia`.
 * Slug: `51-75`.
 */
export const SLUG_POTENCIA_51_75 = "51-75";

/**
 * Faixa "21 a 50 cv" em `dim/meta.json` → dimensão `potencia`.
 * Slug: `21-50`.
 */
export const SLUG_POTENCIA_21_50 = "21-50";

/**
 * Faixa "Até 20 cv" em `dim/meta.json` → dimensão `potencia`.
 * Slug: `ate-20`.
 */
export const SLUG_POTENCIA_ATE_20 = "ate-20";

/** Espécie Coleção (placa preta / antigomobilismo) em `dim/meta.json`. */
export const SLUG_COLECAO = "colecao";

/** Espécie Carga em `dim/meta.json` → dimensão `especie`. */
export const SLUG_CARGA = "carga";

/** Espécie Misto em `dim/meta.json` → dimensão `especie`. */
export const SLUG_MISTO = "misto";

/** Espécie Tração em `dim/meta.json` → dimensão `especie`. */
export const SLUG_TRACAO = "tracao";

/** Espécie Especial em `dim/meta.json` → dimensão `especie`. */
export const SLUG_ESPECIAL = "especial";

/** Espécie Corrida em `dim/meta.json` → dimensão `especie`. */
export const SLUG_CORRIDA = "corrida";

/** Espécie Passageiro em `dim/meta.json` → dimensão `especie`. */
export const SLUG_PASSAGEIRO = "passageiro";

/** Alienação fiduciária (financiamento) em `dim/meta.json` → `restricao`. */
export const SLUG_ALIENACAO_FIDUCIARIA = "alienacao-fiduciaria";

/**
 * Restrição judicial em `dim/meta.json` → `restricao`.
 * Slug SENATRAN histórico: `restricao-judical` (sem “i”); rótulo oficial
 * “Restrição judicial”.
 */
export const SLUG_RESTRICAO_JUDICIAL = "restricao-judical";

/**
 * Restrição por roubo e furto em `dim/meta.json` → `restricao`.
 * Slug: `restricao-por-roubo-e-furto`; rótulo oficial “Restrição por roubo e
 * furto”.
 */
export const SLUG_RESTRICAO_ROUBO_FURTO = "restricao-por-roubo-e-furto";

/**
 * Sem restrição em `dim/meta.json` → `restricao`.
 * Slug: `sem-restricao`; rótulo oficial “Sem restrição”.
 */
export const SLUG_SEM_RESTRICAO = "sem-restricao";

/**
 * Benefício tributário (isenção fiscal: PCD, táxis etc.) em `dim/meta.json`
 * → `restricao`. Slug: `restricao-beneficiario-tributario`; rótulo oficial
 * “Restrição de beneficiário tributário”.
 */
export const SLUG_BENEFICIO_TRIBUTARIO = "restricao-beneficiario-tributario";

/**
 * Arrendamento (leasing) em `dim/meta.json` → `restricao`.
 * Slug: `arrendamento`; rótulo oficial “Arrendamento”.
 */
export const SLUG_ARRENDAMENTO = "arrendamento";

/**
 * Restrição administrativa em `dim/meta.json` → `restricao`.
 * Slug: `restricao-administrativa`; rótulo oficial “Restrição administrativa”.
 */
export const SLUG_RESTRICAO_ADMINISTRATIVA = "restricao-administrativa";

/**
 * Reserva de domínio em `dim/meta.json` → `restricao`.
 * Slug: `reserva-de-dominio`; rótulo oficial “Reserva de domínio”.
 */
export const SLUG_RESERVA_DE_DOMINIO = "reserva-de-dominio";

/**
 * Penhor em `dim/meta.json` → `restricao`.
 * Slug: `penhor`; rótulo oficial “Penhor”.
 */
export const SLUG_PENHOR = "penhor";

/**
 * Baixa de alienação por ordem judicial em `dim/meta.json` → `restricao`.
 * Slug: `baixa-alienacao-por-ordem-judicial`; rótulo oficial
 * “Baixa de alienação por ordem judicial”.
 */
export const SLUG_BAIXA_ALIENACAO_JUDICIAL =
  "baixa-alienacao-por-ordem-judicial";

/** Cor Branca em `dim/meta.json` → dimensão `cor`. */
export const SLUG_BRANCA = "branca";

/** Cor Preta em `dim/meta.json` → dimensão `cor`. */
export const SLUG_PRETA = "preta";

/** Cor Prata em `dim/meta.json` → dimensão `cor`. */
export const SLUG_PRATA = "prata";

/** Cor Vermelha em `dim/meta.json` → dimensão `cor`. */
export const SLUG_VERMELHA = "vermelha";

/** Cor Cinza em `dim/meta.json` → dimensão `cor`. */
export const SLUG_CINZA = "cinza";

/** Cor Azul em `dim/meta.json` → dimensão `cor`. */
export const SLUG_AZUL = "azul";

/** Cor Verde em `dim/meta.json` → dimensão `cor`. */
export const SLUG_VERDE = "verde";

/** Cor Amarela em `dim/meta.json` → dimensão `cor`. */
export const SLUG_AMARELA = "amarela";

/** Cor Marrom em `dim/meta.json` → dimensão `cor`. */
export const SLUG_MARROM = "marrom";

/** Cor Laranja em `dim/meta.json` → dimensão `cor`. */
export const SLUG_LARANJA = "laranja";

/** Cor Bege em `dim/meta.json` → dimensão `cor`. */
export const SLUG_BEGE = "bege";

/** Cor Dourada em `dim/meta.json` → dimensão `cor`. */
export const SLUG_DOURADA = "dourada";

/** Cor Roxa em `dim/meta.json` → dimensão `cor`. */
export const SLUG_ROXA = "roxa";

/** Cor Rosa em `dim/meta.json` → dimensão `cor`. */
export const SLUG_ROSA = "rosa";

/** Cor Grená em `dim/meta.json` → dimensão `cor`. */
export const SLUG_GRENA = "grena";

/** Cor Fantasia em `dim/meta.json` → dimensão `cor`. */
export const SLUG_FANTASIA = "fantasia";

/**
 * Faixas de veículos pesados (3+ eixos) em `dim/meta.json` → `eixos`.
 * Soma de `3`, `4` e `5-ou-mais` (rótulos: “3 eixos”, “4 eixos”,
 * “5 ou mais eixos”).
 */
export const SLUGS_EIXOS_PESADOS: readonly string[] = ["3", "4", "5-ou-mais"];

/** Primeira faixa do grupo 3+ eixos — alvo do link “Ver no mapa”. */
export const SLUG_EIXOS_PESADOS_MAPA = "3";

/**
 * Categoria "2 eixos" em `dim/meta.json` → dimensão `eixos`.
 * Slug: `2`.
 */
export const SLUG_2_EIXOS = "2";

/**
 * Categoria "1 eixo" em `dim/meta.json` → dimensão `eixos`.
 * Slug: `1`.
 */
export const SLUG_1_EIXO = "1";

/**
 * Categoria "3 eixos" em `dim/meta.json` → dimensão `eixos`.
 * Slug: `3`.
 */
export const SLUG_3_EIXOS = "3";

/**
 * Categoria "4 eixos" em `dim/meta.json` → dimensão `eixos`.
 * Slug: `4`.
 */
export const SLUG_4_EIXOS = "4";

/**
 * Categoria "5 ou mais eixos" em `dim/meta.json` → dimensão `eixos`.
 * Slug: `5-ou-mais`.
 */
export const SLUG_5_OU_MAIS_EIXOS = "5-ou-mais";

/**
 * Top N municípios por % de uma categoria de restrição sobre a frota real
 * (`TOTAL` em `frota`), não sobre a soma das colunas de restrição — um veículo
 * pode ter mais de uma restrição (≥ piso populacional).
 */
export function topPorPctRestricaoSobreFrota(
  dados: Dados,
  mapa: MapaDim,
  categorias: readonly string[],
  slug: string,
  n = 3,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
  pop = POP_MINIMA_DESTAQUES,
): RecordeMunicipio[] {
  const iCat = categorias.indexOf(slug);
  if (iCat < 0)
    throw new Error(`Categoria de restrição '${slug}' não encontrada`);
  const { regiao, uf } = reconciliarRegiaoUf(filtro.regiao, filtro.uf);
  const ufsRegiao =
    !uf && regiao ? new Set(regiaoPorSlug(regiao)?.ufs ?? []) : null;
  const cTotal = dados.frota.colunas.indexOf("TOTAL");
  const qtdPorCodigo = new Map<string, number>();
  mapa.municipios.forEach((codigo, i) => {
    qtdPorCodigo.set(String(codigo), mapa.v[i]?.[iCat] ?? 0);
  });
  const linhas: RecordeMunicipio[] = [];
  for (const [codigo, m] of Object.entries(dados.municipios)) {
    if (uf && m.uf !== uf) continue;
    if (ufsRegiao && !ufsRegiao.has(m.uf)) continue;
    if (pop > 0 && m.populacao < pop) continue;
    const total = dados.frota.municipios[codigo]?.[cTotal] ?? 0;
    if (total <= 0) continue;
    const qtd = qtdPorCodigo.get(codigo) ?? 0;
    linhas.push({
      codigo,
      nome: m.nome,
      uf: m.uf,
      populacao: m.populacao,
      total,
      valor: (qtd / total) * 100,
    });
  }
  linhas.sort(
    (a, b) =>
      b.valor - a.valor ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo, "pt-BR"),
  );
  return linhas.slice(0, n);
}

/**
 * Top N municípios por veículos de coleção por 100 mil hab. (≥ piso pop.,
 * ignora `colecao === 0`). `absoluto` = quantidade na categoria.
 */
export function topColecaoPor100Mil(
  dados: Dados,
  mapa: MapaDim,
  categorias: readonly string[],
  n = 3,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
  pop = POP_MINIMA_DESTAQUES,
): RecordeMunicipio[] {
  const iColecao = categorias.indexOf(SLUG_COLECAO);
  if (iColecao < 0)
    throw new Error("Categoria de espécie 'colecao' não encontrada");
  const { regiao, uf } = reconciliarRegiaoUf(filtro.regiao, filtro.uf);
  const ufsRegiao =
    !uf && regiao ? new Set(regiaoPorSlug(regiao)?.ufs ?? []) : null;
  const cTotal = dados.frota.colunas.indexOf("TOTAL");
  const qtdPorCodigo = new Map<string, number>();
  mapa.municipios.forEach((codigo, i) => {
    qtdPorCodigo.set(String(codigo), mapa.v[i]?.[iColecao] ?? 0);
  });
  const linhas: RecordeMunicipio[] = [];
  for (const [codigo, m] of Object.entries(dados.municipios)) {
    if (uf && m.uf !== uf) continue;
    if (ufsRegiao && !ufsRegiao.has(m.uf)) continue;
    if (pop > 0 && m.populacao < pop) continue;
    if (m.populacao <= 0) continue;
    const qtd = qtdPorCodigo.get(codigo) ?? 0;
    if (qtd <= 0) continue;
    linhas.push({
      codigo,
      nome: m.nome,
      uf: m.uf,
      populacao: m.populacao,
      total: dados.frota.municipios[codigo]?.[cTotal] ?? 0,
      valor: (qtd / m.populacao) * 100_000,
      absoluto: qtd,
      absolutoRotulo: "de coleção",
    });
  }
  linhas.sort(
    (a, b) =>
      b.valor - a.valor ||
      a.nome.localeCompare(b.nome, "pt-BR") ||
      a.codigo.localeCompare(b.codigo, "pt-BR"),
  );
  return linhas.slice(0, n);
}

/** Ranking explorável de marcas/modelos já na aba `modelos`. */
export function hashRankingModelosDestaques(): string {
  return hashRankingMM(null, { ...ESTADO_MM_PADRAO, tipo: "modelos" });
}

/** Ranking de marcas por idade média (`mais-novos` / `mais-antigos`). */
export function hashRankingMarcasIdadeDestaques(
  ordem: Extract<OrdemRankingMM, "mais-novos" | "mais-antigos">,
): string {
  return hashRankingMM(null, {
    ...ESTADO_MM_PADRAO,
    tipo: "marcas",
    ...deOrdemLegadaMM(ordem),
  });
}

/**
 * Ranking de modelos por idade média (`mais-novos` / `mais-antigos`),
 * sempre com `com_modelo=1` (sem `"Sem modelo informado"`).
 */
export function hashRankingModelosIdadeDestaques(
  ordem: Extract<OrdemRankingMM, "mais-novos" | "mais-antigos">,
): string {
  return hashRankingMM(null, {
    ...ESTADO_MM_PADRAO,
    tipo: "modelos",
    ...deOrdemLegadaMM(ordem),
    comModelo: true,
  });
}

/** Ranking de marcas por % importados (`mais-importados`). */
export function hashRankingMarcasImportadosDestaques(): string {
  return hashRankingMM(null, {
    ...ESTADO_MM_PADRAO,
    tipo: "marcas",
    ...deOrdemLegadaMM("mais-importados"),
  });
}

/**
 * Ranking de marcas por nº de municípios (`mais-espalhados`), com o mesmo
 * piso ≥ `MINIMO_AUTOMATICO` usado no cartão de destaques (o ranking não
 * aplica esse mínimo sozinho nessa ordem).
 */
export function hashRankingMarcasEspalhadosDestaques(): string {
  return hashRankingMM(null, {
    ...ESTADO_MM_PADRAO,
    tipo: "marcas",
    ...deOrdemLegadaMM("mais-espalhados"),
    min: MINIMO_AUTOMATICO,
  });
}

/**
 * Ranking de modelos por % importados (`mais-importados`), sempre com
 * `com_modelo=1` (sem `"Sem modelo informado"`).
 */
export function hashRankingModelosImportadosDestaques(): string {
  return hashRankingMM(null, {
    ...ESTADO_MM_PADRAO,
    tipo: "modelos",
    ...deOrdemLegadaMM("mais-importados"),
    comModelo: true,
  });
}

/**
 * Ranking de modelos por nº de municípios (`mais-espalhados`), com o mesmo
 * piso ≥ `MINIMO_AUTOMATICO` do cartão e `com_modelo=1`.
 */
export function hashRankingModelosEspalhadosDestaques(): string {
  return hashRankingMM(null, {
    ...ESTADO_MM_PADRAO,
    tipo: "modelos",
    ...deOrdemLegadaMM("mais-espalhados"),
    min: MINIMO_AUTOMATICO,
    comModelo: true,
  });
}

function deLinha(l: LinhaRankingMunicipio): RecordeMunicipio {
  return {
    codigo: l.codigo,
    nome: l.nome,
    uf: l.uf,
    populacao: l.populacao,
    total: l.total,
    valor: l.valor!,
  };
}

/** Top N do ranking de municípios (já filtrado e ordenado). */
export function topDoRanking(
  dados: Dados,
  indicador: Parameters<typeof montarRankingMunicipios>[1]["indicador"],
  pop: number,
  n: number,
  extras: ExtrasRanking = {},
  ordem: "desc" | "asc" = "desc",
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
  tipo = "TOTAL",
): RecordeMunicipio[] {
  const { regiao, uf } = reconciliarRegiaoUf(filtro.regiao, filtro.uf);
  const r = montarRankingMunicipios(
    dados,
    {
      indicador,
      tipo,
      regiao,
      uf,
      pop,
      porte: "",
      ordem: { coluna: "valor", crescente: ordem === "asc" },
      q: "",
    },
    extras,
  );
  return r.linhas.slice(0, n).map(deLinha);
}

/**
 * Líder geral de automóveis por 1.000 hab. (sem piso de população), só se a
 * população for menor que o piso usado no pódio filtrado.
 */
export function liderGeralMenorQuePiso(
  dados: Dados,
  indicador: "automoveis-por-mil" | "motocicletas-por-mil",
  piso: number,
  filtrado: RecordeMunicipio | null,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
): RecordeMunicipio | null {
  const geral =
    topDoRanking(dados, indicador, 0, 1, {}, "desc", filtro)[0] ?? null;
  if (!geral || geral.populacao >= piso) return null;
  if (filtrado && geral.codigo === filtrado.codigo) return null;
  return geral;
}

/** Top N marcas do grupo "veiculo", por total; empate → nome (pt-BR). */
export function topMarcas(indice: IndiceMM, n = 3): ItemMarcaDestaque[] {
  return [...indice.marcas]
    .filter((m) => m.grupo === "veiculo")
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"))
    .slice(0, n)
    .map((m) => ({ nome: m.nome, slug: m.slug, total: m.total }));
}

/**
 * Top N marcas do grupo "veiculo" por idade média nacional.
 * Reusa `montarRankingMM` com o mínimo automático (≥ 10.000) das ordens por
 * idade — evita marcas minúsculas distorcendo o pódio.
 */
export function topMarcasPorIdade(
  indice: IndiceMM,
  detalhes: DetalhesMM,
  ordem: Extract<OrdemRankingMM, "mais-novos" | "mais-antigos">,
  n = 5,
): ItemMarcaIdadeDestaque[] {
  const itens: ItemRankingMM[] = indice.marcas
    .filter((m) => m.grupo === "veiculo")
    .map((m) => ({
      id: m.id,
      nome: m.nome,
      chave: m.slug,
      qtd: m.total,
    }));
  const { linhas } = montarRankingMM(
    itens,
    { ...ESTADO_MM_PADRAO, tipo: "marcas", ...deOrdemLegadaMM(ordem) },
    detalhes,
    "marcas",
  );
  const anoRef = Number(indice.mes.slice(0, 4));
  return linhas.slice(0, n).map((l) => {
    const idade = l.valor!;
    return {
      nome: l.nome,
      slug: l.chave,
      total: l.qtd,
      idade,
      anoMedio: anoRef - idade,
    };
  });
}

/** Top N marcas com frota mais nova (menor idade média / maior ano médio). */
export function topMarcasFrotaMaisNova(
  indice: IndiceMM,
  detalhes: DetalhesMM,
  n = 5,
): ItemMarcaIdadeDestaque[] {
  return topMarcasPorIdade(indice, detalhes, "mais-novos", n);
}

/** Top N marcas com frota mais antiga (maior idade média / menor ano médio). */
export function topMarcasFrotaMaisAntiga(
  indice: IndiceMM,
  detalhes: DetalhesMM,
  n = 5,
): ItemMarcaIdadeDestaque[] {
  return topMarcasPorIdade(indice, detalhes, "mais-antigos", n);
}

/**
 * Top N marcas do grupo "veiculo" por % de importados.
 * Reusa `montarRankingMM` com o mínimo automático (≥ 10.000).
 */
export function topMarcasMaisImportadas(
  indice: IndiceMM,
  detalhes: DetalhesMM,
  n = 5,
): ItemMarcaImportadosDestaque[] {
  const itens: ItemRankingMM[] = indice.marcas
    .filter((m) => m.grupo === "veiculo")
    .map((m) => ({
      id: m.id,
      nome: m.nome,
      chave: m.slug,
      qtd: m.total,
    }));
  const { linhas } = montarRankingMM(
    itens,
    {
      ...ESTADO_MM_PADRAO,
      tipo: "marcas",
      ...deOrdemLegadaMM("mais-importados"),
    },
    detalhes,
    "marcas",
  );
  return linhas.slice(0, n).map((l) => ({
    nome: l.nome,
    slug: l.chave,
    total: l.qtd,
    pctImportados: l.valor!,
  }));
}

/**
 * Top N marcas do grupo "veiculo" por nº de municípios no Brasil.
 * Reusa `montarRankingMM` com piso explícito ≥ `MINIMO_AUTOMATICO` (nessa
 * ordem o ranking não aplica o mínimo sozinho).
 */
export function topMarcasMaisEspalhadas(
  indice: IndiceMM,
  detalhes: DetalhesMM,
  n = 5,
): ItemMarcaEspalhadosDestaque[] {
  const itens: ItemRankingMM[] = indice.marcas
    .filter((m) => m.grupo === "veiculo")
    .map((m) => ({
      id: m.id,
      nome: m.nome,
      chave: m.slug,
      qtd: m.total,
    }));
  const { linhas } = montarRankingMM(
    itens,
    {
      ...ESTADO_MM_PADRAO,
      tipo: "marcas",
      ...deOrdemLegadaMM("mais-espalhados"),
      min: MINIMO_AUTOMATICO,
    },
    detalhes,
    "marcas",
  );
  return linhas.slice(0, n).map((l) => ({
    nome: l.nome,
    slug: l.chave,
    total: l.qtd,
    municipios: l.valor!,
  }));
}

/**
 * Top N modelos do grupo "veiculo" por idade média nacional.
 * Reusa `montarRankingMM` com o mínimo automático (≥ 10.000) e
 * `comModelo: true` — exclui `"Sem modelo informado"`.
 */
export function topModelosPorIdade(
  indice: IndiceMM,
  detalhes: DetalhesMM,
  ordem: Extract<OrdemRankingMM, "mais-novos" | "mais-antigos">,
  n = 5,
): ItemModeloIdadeDestaque[] {
  const itens: ItemRankingMM[] = indice.modelos
    .filter((m) => m.grupo === "veiculo")
    .map((m) => {
      const marca = indice.marcas[m.marca]!;
      return {
        id: m.id,
        nome: `${marca.nome} ${m.nome}`,
        chave: `${marca.slug}/${m.slug}`,
        qtd: m.total,
      };
    });
  const { linhas } = montarRankingMM(
    itens,
    {
      ...ESTADO_MM_PADRAO,
      tipo: "modelos",
      ...deOrdemLegadaMM(ordem),
      comModelo: true,
    },
    detalhes,
    "modelos",
  );
  const anoRef = Number(indice.mes.slice(0, 4));
  return linhas.slice(0, n).map((l) => {
    const idade = l.valor!;
    const modelo = indice.modelos[l.id]!;
    const marca = indice.marcas[modelo.marca]!;
    return {
      nome: modelo.nome,
      slug: modelo.slug,
      marcaNome: marca.nome,
      marcaSlug: marca.slug,
      total: l.qtd,
      idade,
      anoMedio: anoRef - idade,
    };
  });
}

/** Top N modelos com frota mais nova (menor idade média / maior ano médio). */
export function topModelosFrotaMaisNova(
  indice: IndiceMM,
  detalhes: DetalhesMM,
  n = 5,
): ItemModeloIdadeDestaque[] {
  return topModelosPorIdade(indice, detalhes, "mais-novos", n);
}

/** Top N modelos com frota mais antiga (maior idade média / menor ano médio). */
export function topModelosFrotaMaisAntiga(
  indice: IndiceMM,
  detalhes: DetalhesMM,
  n = 5,
): ItemModeloIdadeDestaque[] {
  return topModelosPorIdade(indice, detalhes, "mais-antigos", n);
}

/**
 * Top N modelos do grupo "veiculo" por % de importados.
 * Reusa `montarRankingMM` com o mínimo automático (≥ 10.000) e
 * `comModelo: true` — exclui `"Sem modelo informado"`.
 */
export function topModelosMaisImportados(
  indice: IndiceMM,
  detalhes: DetalhesMM,
  n = 5,
): ItemModeloImportadosDestaque[] {
  const itens: ItemRankingMM[] = indice.modelos
    .filter((m) => m.grupo === "veiculo")
    .map((m) => {
      const marca = indice.marcas[m.marca]!;
      return {
        id: m.id,
        nome: `${marca.nome} ${m.nome}`,
        chave: `${marca.slug}/${m.slug}`,
        qtd: m.total,
      };
    });
  const { linhas } = montarRankingMM(
    itens,
    {
      ...ESTADO_MM_PADRAO,
      tipo: "modelos",
      ...deOrdemLegadaMM("mais-importados"),
      comModelo: true,
    },
    detalhes,
    "modelos",
  );
  return linhas.slice(0, n).map((l) => {
    const modelo = indice.modelos[l.id]!;
    const marca = indice.marcas[modelo.marca]!;
    return {
      nome: modelo.nome,
      slug: modelo.slug,
      marcaNome: marca.nome,
      marcaSlug: marca.slug,
      total: l.qtd,
      pctImportados: l.valor!,
    };
  });
}

/**
 * Top N modelos do grupo "veiculo" por nº de municípios no Brasil.
 * Reusa `montarRankingMM` com piso explícito ≥ `MINIMO_AUTOMATICO` (nessa
 * ordem o ranking não aplica o mínimo sozinho) e `comModelo: true`.
 */
export function topModelosMaisEspalhados(
  indice: IndiceMM,
  detalhes: DetalhesMM,
  n = 5,
): ItemModeloEspalhadosDestaque[] {
  const itens: ItemRankingMM[] = indice.modelos
    .filter((m) => m.grupo === "veiculo")
    .map((m) => {
      const marca = indice.marcas[m.marca]!;
      return {
        id: m.id,
        nome: `${marca.nome} ${m.nome}`,
        chave: `${marca.slug}/${m.slug}`,
        qtd: m.total,
      };
    });
  const { linhas } = montarRankingMM(
    itens,
    {
      ...ESTADO_MM_PADRAO,
      tipo: "modelos",
      ...deOrdemLegadaMM("mais-espalhados"),
      min: MINIMO_AUTOMATICO,
      comModelo: true,
    },
    detalhes,
    "modelos",
  );
  return linhas.slice(0, n).map((l) => {
    const modelo = indice.modelos[l.id]!;
    const marca = indice.marcas[modelo.marca]!;
    return {
      nome: modelo.nome,
      slug: modelo.slug,
      marcaNome: marca.nome,
      marcaSlug: marca.slug,
      total: l.qtd,
      municipios: l.valor!,
    };
  });
}

/**
 * Top N marcas exclusivas de um grupo (carros ou motos) por frota nacional.
 * Reusa o índice já carregado — sem requests extras. Nunca mistura os tipos.
 */
export function topMarcasExclusivas(
  indice: IndiceMM,
  n = 5,
  grupo: TipoExclusivo = "carros",
): ItemMarcaDestaque[] {
  return filtrarExclusivosPorGrupo(exclusivosDoBrasil(indice), grupo)
    .marcas.slice(0, n)
    .map((m) => ({ nome: m.nome, slug: m.slug, total: m.total }));
}

/** Top N modelos do grupo "veiculo", por total; empate → nome (pt-BR). */
export function topModelos(indice: IndiceMM, n = 3): ItemModeloDestaque[] {
  return [...indice.modelos]
    .filter((m) => m.grupo === "veiculo")
    .sort((a, b) => b.total - a.total || a.nome.localeCompare(b.nome, "pt-BR"))
    .slice(0, n)
    .map((m) => {
      const marca = indice.marcas[m.marca]!;
      return {
        nome: m.nome,
        slug: m.slug,
        marcaNome: marca.nome,
        marcaSlug: marca.slug,
        total: m.total,
      };
    });
}

const EXCLUIR_COR = new Set(["sem-informacao", "nao-identificado"]);
const EXCLUIR_COMB = new Set(["sem-informacao"]);

/**
 * Categoria com maior quantidade (ignorando exclusões). Empate → primeira na
 * ordem das categorias do meta. Null se não houver dados.
 */
export function categoriaPredominante(
  categorias: readonly CategoriaDim[],
  valores: readonly number[] | undefined,
  excluir: ReadonlySet<string> = new Set(),
): CategoriaPredominante | null {
  if (!valores || valores.length === 0 || categorias.length === 0) return null;
  let melhorI = -1;
  let melhorQ = -1;
  let total = 0;
  const n = Math.min(categorias.length, valores.length);
  for (let i = 0; i < n; i++) {
    const q = valores[i] ?? 0;
    total += q;
    const slug = categorias[i]!.slug;
    if (excluir.has(slug)) continue;
    if (q > melhorQ) {
      melhorQ = q;
      melhorI = i;
    }
  }
  if (melhorI < 0 || melhorQ <= 0 || total <= 0) return null;
  const cat = categorias[melhorI]!;
  return {
    slug: cat.slug,
    rotulo: cat.rotulo,
    qtd: melhorQ,
    pct: (melhorQ / total) * 100,
  };
}

/** Monta todos os destaques a partir dos dados já carregados. */
export function montarDestaques(
  dados: Dados,
  extras: ExtrasDestaques = {},
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
): DestaquesCalculados {
  const rankingExtras: ExtrasRanking = {
    historico: extras.historico,
    combustivel: extras.combustivel,
  };
  const f = reconciliarRegiaoUf(filtro.regiao, filtro.uf);

  const maiorFrota =
    topDoRanking(dados, "total", 0, 1, {}, "desc", f)[0] ?? null;
  const menorFrota =
    topDoRanking(dados, "total", 0, 1, {}, "asc", f)[0] ?? null;

  const autosPorMil = topDoRanking(
    dados,
    "automoveis-por-mil",
    POP_MINIMA_DESTAQUES,
    3,
    {},
    "desc",
    f,
  );
  const autosPorMilGeral = liderGeralMenorQuePiso(
    dados,
    "automoveis-por-mil",
    POP_MINIMA_DESTAQUES,
    autosPorMil[0] ?? null,
    f,
  );

  const iAutos = dados.frota.colunas.indexOf("AUTOMOVEL");
  const autosPct = topDoRanking(
    dados,
    "tipo-pct",
    POP_MINIMA_DESTAQUES,
    3,
    {},
    "desc",
    f,
    "AUTOMOVEL",
  ).map((r) => ({
    ...r,
    absoluto:
      iAutos >= 0 ? (dados.frota.municipios[r.codigo]?.[iAutos] ?? 0) : 0,
    absolutoRotulo: "automóveis",
  }));

  const motosPorMil = topDoRanking(
    dados,
    "motocicletas-por-mil",
    POP_MINIMA_DESTAQUES,
    3,
    {},
    "desc",
    f,
  );

  const iMotos = dados.frota.colunas.indexOf("MOTOCICLETA");
  const motosPct = topDoRanking(
    dados,
    "motos-pct",
    POP_MINIMA_DESTAQUES,
    3,
    {},
    "desc",
    f,
  ).map((r) => ({
    ...r,
    absoluto:
      iMotos >= 0 ? (dados.frota.municipios[r.codigo]?.[iMotos] ?? 0) : 0,
    absolutoRotulo: "motos",
  }));

  const caminhoesPorMil = topDoRanking(
    dados,
    "por-mil",
    POP_MINIMA_DESTAQUES,
    3,
    {},
    "desc",
    f,
    "CAMINHAO",
  );

  const iCaminhoes = dados.frota.colunas.indexOf("CAMINHAO");
  const caminhoesPct = topDoRanking(
    dados,
    "tipo-pct",
    POP_MINIMA_DESTAQUES,
    3,
    {},
    "desc",
    f,
    "CAMINHAO",
  ).map((r) => ({
    ...r,
    absoluto:
      iCaminhoes >= 0
        ? (dados.frota.municipios[r.codigo]?.[iCaminhoes] ?? 0)
        : 0,
    absolutoRotulo: "caminhões",
  }));

  const onibusPorMil = topDoRanking(
    dados,
    "por-mil",
    POP_MINIMA_DESTAQUES,
    3,
    {},
    "desc",
    f,
    "ONIBUS",
  );

  const iOnibus = dados.frota.colunas.indexOf("ONIBUS");
  const onibusPct = topDoRanking(
    dados,
    "tipo-pct",
    POP_MINIMA_DESTAQUES,
    3,
    {},
    "desc",
    f,
    "ONIBUS",
  ).map((r) => ({
    ...r,
    absoluto:
      iOnibus >= 0 ? (dados.frota.municipios[r.codigo]?.[iOnibus] ?? 0) : 0,
    absolutoRotulo: "ônibus",
  }));

  const caminhonetesPorMil = topDoRanking(
    dados,
    "por-mil",
    POP_MINIMA_DESTAQUES,
    3,
    {},
    "desc",
    f,
    "CAMINHONETE",
  );

  const iCaminhonetes = dados.frota.colunas.indexOf("CAMINHONETE");
  const caminhonetesPct = topDoRanking(
    dados,
    "tipo-pct",
    POP_MINIMA_DESTAQUES,
    3,
    {},
    "desc",
    f,
    "CAMINHONETE",
  ).map((r) => ({
    ...r,
    absoluto:
      iCaminhonetes >= 0
        ? (dados.frota.municipios[r.codigo]?.[iCaminhonetes] ?? 0)
        : 0,
    absolutoRotulo: "caminhonetes",
  }));

  // Ascendente: menor motorização. Descarta frota/pop. zeradas antes do top 3
  // (por-mil com total 0 daria valor 0 e “venceria” o ranking indevidamente).
  const { regiao: regMenos, uf: ufMenos } = f;
  const menosVeiculosPorMil = montarRankingMunicipios(
    dados,
    {
      indicador: "por-mil",
      tipo: "TOTAL",
      regiao: regMenos,
      uf: ufMenos,
      pop: POP_MINIMA_DESTAQUES,
      porte: "",
      ordem: { coluna: "valor", crescente: true },
      q: "",
    },
    {},
  )
    .linhas.filter((l) => l.total > 0 && l.populacao > 0 && l.valor !== null)
    .slice(0, 3)
    .map(deLinha);

  const crescimento =
    extras.historico != null
      ? topDoRanking(
          dados,
          "crescimento",
          POP_MINIMA_DESTAQUES,
          3,
          rankingExtras,
          "desc",
          f,
        )
      : [];

  const menorCrescimento =
    extras.historico != null
      ? topDoRanking(
          dados,
          "crescimento",
          POP_MINIMA_DESTAQUES,
          3,
          rankingExtras,
          "asc",
          f,
        )
      : [];

  const eletricos =
    extras.combustivel != null
      ? topDoRanking(
          dados,
          "eletricos",
          POP_MINIMA_DESTAQUES,
          3,
          rankingExtras,
          "desc",
          f,
        )
      : [];

  const diesel =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_DIESEL,
          3,
          f,
        )
      : [];

  const gnv =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_GNV,
          3,
          f,
        )
      : [];

  const flex =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_FLEX,
          3,
          f,
        )
      : [];

  const etanol =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_ETANOL,
          3,
          f,
        )
      : [];

  const gasolina =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_GASOLINA,
          3,
          f,
        )
      : [];

  const gasolinaEletrico =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_GASOLINA_ELETRICO,
          3,
          f,
        )
      : [];

  const gasolinaAlcoolEletrico =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_GASOLINA_ALCOOL_ELETRICO,
          3,
          f,
        )
      : [];

  const hibridoPlugIn =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_HIBRIDO_PLUG_IN,
          3,
          f,
        )
      : [];

  const flexGnv =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_FLEX_GNV,
          3,
          f,
        )
      : [];

  const gasolinaGnv =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_GASOLINA_GNV,
          3,
          f,
        )
      : [];

  const hibrido =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_HIBRIDO,
          3,
          f,
        )
      : [];

  const dieselEletrico =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_DIESEL_ELETRICO,
          3,
          f,
        )
      : [];

  const alcoolGnv =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_ALCOOL_GNV,
          3,
          f,
        )
      : [];

  const eletricoFonteExterna =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_ELETRICO_FONTE_EXTERNA,
          3,
          f,
        )
      : [];

  const eletricoFonteInterna =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_ELETRICO_FONTE_INTERNA,
          3,
          f,
        )
      : [];

  const gasolinaGasNatural =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_GASOLINA_GAS_NATURAL,
          3,
          f,
        )
      : [];

  const gasMetano =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_GAS_METANO,
          3,
          f,
        )
      : [];

  const alcoolGasNatural =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_ALCOOL_GAS_NATURAL,
          3,
          f,
        )
      : [];

  const dieselGnv =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_DIESEL_GNV,
          3,
          f,
        )
      : [];

  const gasogenio =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_GASOGENIO,
          3,
          f,
        )
      : [];

  const gnl =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_GNL,
          3,
          f,
        )
      : [];

  const dieselGasNatural =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_DIESEL_GAS_NATURAL,
          3,
          f,
        )
      : [];

  const celulaCombustivel =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_CELULA_COMBUSTIVEL,
          3,
          f,
        )
      : [];

  const etanolEletrico =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_ETANOL_ELETRICO,
          3,
          f,
        )
      : [];

  const hibridoGnv =
    extras.combustivel != null
      ? topPorPctCombustivel(
          dados,
          extras.combustivel.mapa,
          extras.combustivel.categorias,
          SLUGS_HIBRIDO_GNV,
          3,
          f,
        )
      : [];

  const altaPotencia =
    extras.potencia != null
      ? topPorPctCombustivel(
          dados,
          extras.potencia.mapa,
          extras.potencia.categorias,
          SLUGS_ALTA_POTENCIA,
          3,
          f,
        )
      : [];

  const potenciaAcima500 =
    extras.potencia != null
      ? topPorPctCombustivel(
          dados,
          extras.potencia.mapa,
          extras.potencia.categorias,
          [SLUG_POTENCIA_ACIMA_500],
          3,
          f,
        )
      : [];

  const potencia301a500 =
    extras.potencia != null
      ? topPorPctCombustivel(
          dados,
          extras.potencia.mapa,
          extras.potencia.categorias,
          [SLUG_POTENCIA_301_500],
          3,
          f,
        )
      : [];

  const potencia201a300 =
    extras.potencia != null
      ? topPorPctCombustivel(
          dados,
          extras.potencia.mapa,
          extras.potencia.categorias,
          [SLUG_POTENCIA_201_300],
          3,
          f,
        )
      : [];

  const potencia151a200 =
    extras.potencia != null
      ? topPorPctCombustivel(
          dados,
          extras.potencia.mapa,
          extras.potencia.categorias,
          [SLUG_POTENCIA_151_200],
          3,
          f,
        )
      : [];

  const potencia126a150 =
    extras.potencia != null
      ? topPorPctCombustivel(
          dados,
          extras.potencia.mapa,
          extras.potencia.categorias,
          [SLUG_POTENCIA_126_150],
          3,
          f,
        )
      : [];

  const potencia101a125 =
    extras.potencia != null
      ? topPorPctCombustivel(
          dados,
          extras.potencia.mapa,
          extras.potencia.categorias,
          [SLUG_POTENCIA_101_125],
          3,
          f,
        )
      : [];

  const potencia76a100 =
    extras.potencia != null
      ? topPorPctCombustivel(
          dados,
          extras.potencia.mapa,
          extras.potencia.categorias,
          [SLUG_POTENCIA_76_100],
          3,
          f,
        )
      : [];

  const potencia51a75 =
    extras.potencia != null
      ? topPorPctCombustivel(
          dados,
          extras.potencia.mapa,
          extras.potencia.categorias,
          [SLUG_POTENCIA_51_75],
          3,
          f,
        )
      : [];

  const potencia21a50 =
    extras.potencia != null
      ? topPorPctCombustivel(
          dados,
          extras.potencia.mapa,
          extras.potencia.categorias,
          [SLUG_POTENCIA_21_50],
          3,
          f,
        )
      : [];

  const potenciaAte20 =
    extras.potencia != null
      ? topPorPctCombustivel(
          dados,
          extras.potencia.mapa,
          extras.potencia.categorias,
          [SLUG_POTENCIA_ATE_20],
          3,
          f,
        )
      : [];

  const colecao =
    extras.especie != null
      ? topColecaoPor100Mil(
          dados,
          extras.especie.mapa,
          extras.especie.categorias,
          3,
          f,
        )
      : [];

  const carga =
    extras.especie != null
      ? topPorPctCombustivel(
          dados,
          extras.especie.mapa,
          extras.especie.categorias,
          [SLUG_CARGA],
          3,
          f,
        )
      : [];

  const misto =
    extras.especie != null
      ? topPorPctCombustivel(
          dados,
          extras.especie.mapa,
          extras.especie.categorias,
          [SLUG_MISTO],
          3,
          f,
        )
      : [];

  const tracao =
    extras.especie != null
      ? topPorPctCombustivel(
          dados,
          extras.especie.mapa,
          extras.especie.categorias,
          [SLUG_TRACAO],
          3,
          f,
        )
      : [];

  const especial =
    extras.especie != null
      ? topPorPctCombustivel(
          dados,
          extras.especie.mapa,
          extras.especie.categorias,
          [SLUG_ESPECIAL],
          3,
          f,
        )
      : [];

  const corrida =
    extras.especie != null
      ? topPorPctCombustivel(
          dados,
          extras.especie.mapa,
          extras.especie.categorias,
          [SLUG_CORRIDA],
          3,
          f,
        )
      : [];

  const passageiro =
    extras.especie != null
      ? topPorPctCombustivel(
          dados,
          extras.especie.mapa,
          extras.especie.categorias,
          [SLUG_PASSAGEIRO],
          3,
          f,
        )
      : [];

  const alienacaoFiduciaria =
    extras.restricao != null
      ? topPorPctRestricaoSobreFrota(
          dados,
          extras.restricao.mapa,
          extras.restricao.categorias,
          SLUG_ALIENACAO_FIDUCIARIA,
          3,
          f,
        )
      : [];

  const restricaoJudicial =
    extras.restricao != null
      ? topPorPctRestricaoSobreFrota(
          dados,
          extras.restricao.mapa,
          extras.restricao.categorias,
          SLUG_RESTRICAO_JUDICIAL,
          3,
          f,
        )
      : [];

  const restricaoRouboFurto =
    extras.restricao != null
      ? topPorPctRestricaoSobreFrota(
          dados,
          extras.restricao.mapa,
          extras.restricao.categorias,
          SLUG_RESTRICAO_ROUBO_FURTO,
          3,
          f,
        )
      : [];

  const semRestricao =
    extras.restricao != null
      ? topPorPctRestricaoSobreFrota(
          dados,
          extras.restricao.mapa,
          extras.restricao.categorias,
          SLUG_SEM_RESTRICAO,
          3,
          f,
        )
      : [];

  const beneficioTributario =
    extras.restricao != null
      ? topPorPctRestricaoSobreFrota(
          dados,
          extras.restricao.mapa,
          extras.restricao.categorias,
          SLUG_BENEFICIO_TRIBUTARIO,
          3,
          f,
        )
      : [];

  const arrendamento =
    extras.restricao != null
      ? topPorPctRestricaoSobreFrota(
          dados,
          extras.restricao.mapa,
          extras.restricao.categorias,
          SLUG_ARRENDAMENTO,
          3,
          f,
        )
      : [];

  const restricaoAdministrativa =
    extras.restricao != null
      ? topPorPctRestricaoSobreFrota(
          dados,
          extras.restricao.mapa,
          extras.restricao.categorias,
          SLUG_RESTRICAO_ADMINISTRATIVA,
          3,
          f,
        )
      : [];

  const reservaDeDominio =
    extras.restricao != null
      ? topPorPctRestricaoSobreFrota(
          dados,
          extras.restricao.mapa,
          extras.restricao.categorias,
          SLUG_RESERVA_DE_DOMINIO,
          3,
          f,
        )
      : [];

  const penhor =
    extras.restricao != null
      ? topPorPctRestricaoSobreFrota(
          dados,
          extras.restricao.mapa,
          extras.restricao.categorias,
          SLUG_PENHOR,
          3,
          f,
        )
      : [];

  const baixaAlienacaoJudicial =
    extras.restricao != null
      ? topPorPctRestricaoSobreFrota(
          dados,
          extras.restricao.mapa,
          extras.restricao.categorias,
          SLUG_BAIXA_ALIENACAO_JUDICIAL,
          3,
          f,
        )
      : [];

  const brancos =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_BRANCA],
          3,
          f,
        )
      : [];

  const pretos =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_PRETA],
          3,
          f,
        )
      : [];

  const prata =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_PRATA],
          3,
          f,
        )
      : [];

  const vermelhos =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_VERMELHA],
          3,
          f,
        )
      : [];

  const cinza =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_CINZA],
          3,
          f,
        )
      : [];

  const azul =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_AZUL],
          3,
          f,
        )
      : [];

  const verde =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_VERDE],
          3,
          f,
        )
      : [];

  const amarelo =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_AMARELA],
          3,
          f,
        )
      : [];

  const marrom =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_MARROM],
          3,
          f,
        )
      : [];

  const laranja =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_LARANJA],
          3,
          f,
        )
      : [];

  const bege =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_BEGE],
          3,
          f,
        )
      : [];

  const dourada =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_DOURADA],
          3,
          f,
        )
      : [];

  const roxa =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_ROXA],
          3,
          f,
        )
      : [];

  const rosa =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_ROSA],
          3,
          f,
        )
      : [];

  const grena =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_GRENA],
          3,
          f,
        )
      : [];

  const fantasia =
    extras.cor != null
      ? topPorPctCombustivel(
          dados,
          extras.cor.mapa,
          extras.cor.categorias,
          [SLUG_FANTASIA],
          3,
          f,
        )
      : [];

  const pesados =
    extras.eixos != null
      ? topPorPctCombustivel(
          dados,
          extras.eixos.mapa,
          extras.eixos.categorias,
          SLUGS_EIXOS_PESADOS,
          3,
          f,
        )
      : [];

  const eixos2 =
    extras.eixos != null
      ? topPorPctCombustivel(
          dados,
          extras.eixos.mapa,
          extras.eixos.categorias,
          [SLUG_2_EIXOS],
          3,
          f,
        )
      : [];

  const eixos1 =
    extras.eixos != null
      ? topPorPctCombustivel(
          dados,
          extras.eixos.mapa,
          extras.eixos.categorias,
          [SLUG_1_EIXO],
          3,
          f,
        )
      : [];

  const eixos3 =
    extras.eixos != null
      ? topPorPctCombustivel(
          dados,
          extras.eixos.mapa,
          extras.eixos.categorias,
          [SLUG_3_EIXOS],
          3,
          f,
        )
      : [];

  const eixos4 =
    extras.eixos != null
      ? topPorPctCombustivel(
          dados,
          extras.eixos.mapa,
          extras.eixos.categorias,
          [SLUG_4_EIXOS],
          3,
          f,
        )
      : [];

  const eixos5OuMais =
    extras.eixos != null
      ? topPorPctCombustivel(
          dados,
          extras.eixos.mapa,
          extras.eixos.categorias,
          [SLUG_5_OU_MAIS_EIXOS],
          3,
          f,
        )
      : [];

  const marcas = extras.indice ? topMarcas(extras.indice, 3) : [];
  const modelos = extras.indice ? topModelos(extras.indice, 3) : [];
  const exclusivasCarros = extras.indice
    ? topMarcasExclusivas(extras.indice, 5, "carros")
    : [];
  const exclusivasMotos = extras.indice
    ? topMarcasExclusivas(extras.indice, 5, "motos")
    : [];

  // Idade / importados / municípios só existem nos detalhes nacionais
  // (arquivos de marca) — e só fazem sentido no recorte Brasil.
  const comDetalhes =
    !temRecorteDestaques(f) && extras.indice != null && extras.detalhes != null;
  const marcasMaisNovas = comDetalhes
    ? topMarcasFrotaMaisNova(extras.indice!, extras.detalhes!, 5)
    : [];
  const marcasMaisAntigas = comDetalhes
    ? topMarcasFrotaMaisAntiga(extras.indice!, extras.detalhes!, 5)
    : [];
  const modelosMaisNovos = comDetalhes
    ? topModelosFrotaMaisNova(extras.indice!, extras.detalhes!, 5)
    : [];
  const modelosMaisAntigos = comDetalhes
    ? topModelosFrotaMaisAntiga(extras.indice!, extras.detalhes!, 5)
    : [];
  const marcasMaisImportadas = comDetalhes
    ? topMarcasMaisImportadas(extras.indice!, extras.detalhes!, 5)
    : [];
  const marcasMaisEspalhadas = comDetalhes
    ? topMarcasMaisEspalhadas(extras.indice!, extras.detalhes!, 5)
    : [];
  const modelosMaisImportados = comDetalhes
    ? topModelosMaisImportados(extras.indice!, extras.detalhes!, 5)
    : [];
  const modelosMaisEspalhados = comDetalhes
    ? topModelosMaisEspalhados(extras.indice!, extras.detalhes!, 5)
    : [];

  const br = extras.nacionalDim?.brasil;
  const corPredominante = categoriaPredominante(
    extras.categoriasCor ?? [],
    br?.cor,
    EXCLUIR_COR,
  );
  const combustivelPredominante = categoriaPredominante(
    extras.categoriasCombustivel ?? [],
    br?.combustivel,
    EXCLUIR_COMB,
  );

  return {
    maiorFrota,
    menorFrota,
    autosPorMil,
    autosPorMilGeral,
    autosPct,
    motosPorMil,
    motosPct,
    caminhoesPorMil,
    caminhoesPct,
    onibusPorMil,
    onibusPct,
    caminhonetesPorMil,
    caminhonetesPct,
    menosVeiculosPorMil,
    crescimento,
    menorCrescimento,
    eletricos,
    diesel,
    gnv,
    flex,
    etanol,
    gasolina,
    gasolinaEletrico,
    gasolinaAlcoolEletrico,
    hibridoPlugIn,
    flexGnv,
    gasolinaGnv,
    hibrido,
    dieselEletrico,
    alcoolGnv,
    eletricoFonteExterna,
    eletricoFonteInterna,
    gasolinaGasNatural,
    gasMetano,
    alcoolGasNatural,
    dieselGnv,
    gasogenio,
    gnl,
    dieselGasNatural,
    celulaCombustivel,
    etanolEletrico,
    hibridoGnv,
    altaPotencia,
    potenciaAcima500,
    potencia301a500,
    potencia201a300,
    potencia151a200,
    potencia126a150,
    potencia101a125,
    potencia76a100,
    potencia51a75,
    potencia21a50,
    potenciaAte20,
    colecao,
    carga,
    misto,
    tracao,
    especial,
    corrida,
    passageiro,
    alienacaoFiduciaria,
    restricaoJudicial,
    restricaoRouboFurto,
    semRestricao,
    beneficioTributario,
    arrendamento,
    restricaoAdministrativa,
    reservaDeDominio,
    penhor,
    baixaAlienacaoJudicial,
    brancos,
    pretos,
    prata,
    vermelhos,
    cinza,
    azul,
    verde,
    amarelo,
    marrom,
    laranja,
    bege,
    dourada,
    roxa,
    rosa,
    grena,
    fantasia,
    pesados,
    eixos2,
    eixos1,
    eixos3,
    eixos4,
    eixos5OuMais,
    marcas,
    modelos,
    exclusivasCarros,
    exclusivasMotos,
    marcasMaisNovas,
    marcasMaisAntigas,
    modelosMaisNovos,
    modelosMaisAntigos,
    marcasMaisImportadas,
    marcasMaisEspalhadas,
    modelosMaisImportados,
    modelosMaisEspalhados,
    corPredominante,
    combustivelPredominante,
  };
}
