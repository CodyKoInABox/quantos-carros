import { reconciliarRegiaoUf } from "./ranking-municipios";
import { HASH_DESTAQUES } from "./rotas";

/**
 * Temas, catálogo de cartões e hash de `#/destaques` (constantes e consultas leves).
 *
 * Fica separado de `destaques.ts`, que importa Exclusivos e rankings, para que
 * páginas fora dos Destaques (como `#/estado` e `#/regiao`) montem links para
 * `#/destaques` sem baixar todo o cálculo dos Destaques.
 */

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
export const MAPA_CARTAO_DESTAQUE = new Map(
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

/** Recorte geográfico da página `#/destaques` (Brasil, região ou UF). */
export interface FiltroDestaques {
  regiao: string | null;
  uf: string | null;
}

export const FILTRO_DESTAQUES_PADRAO: FiltroDestaques = {
  regiao: null,
  uf: null,
};

/** Limite da busca textual na URL (mesmo teto de exclusivos / ranking MM). */
export const MAX_BUSCA_DESTAQUES = 80;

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
