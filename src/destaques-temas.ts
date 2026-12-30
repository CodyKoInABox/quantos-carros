import "./destaques-ux-moderno.css";
import "./destaques-temas-moderno.css";

import { formatarInteiro } from "./format";
import { esc } from "./html";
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
 * Temas enxutos dos cartões em `#/destaques` (filtro navegável via `?tema=`).
 * `"todos"` é o padrão e omite o parâmetro na URL.
 *
 * Carros exclusivos e motos exclusivas são temas distintos — nunca misturados.
 */
export const TEMAS_DESTAQUES = [
  "todos",
  "recordes",
  "curiosidades",
  "carros-exclusivos",
  "motos-exclusivas",
] as const;

export type TemaDestaques = (typeof TEMAS_DESTAQUES)[number];

export const TEMA_DESTAQUES_PADRAO: TemaDestaques = "todos";

/** Rótulos curtos das pílulas de tema (pt-BR). */
export const ROTULOS_TEMA_DESTAQUES: Record<TemaDestaques, string> = {
  todos: "Todos",
  recordes: "Recordes",
  curiosidades: "Curiosidades",
  "carros-exclusivos": "Carros exclusivos",
  "motos-exclusivas": "Motos exclusivas",
};

/**
 * Aliases de `?tema=` legados → tema canônico atual (links antigos continuam
 * abrindo o recorte mais próximo). Temas finos antigos (cores, combustíveis…)
 * caem em `"curiosidades"`; frota/tipos municipais em `"recordes"`.
 * `"exclusivos"` legado abre carros (motos tem pílula própria).
 */
export const ALIASES_TEMA_DESTAQUES: Readonly<Record<string, TemaDestaques>> = {
  "frota-tipos": "recordes",
  "frota-motorizacao": "recordes",
  "tipos-veiculo": "recordes",
  "marcas-modelos": "curiosidades",
  cores: "curiosidades",
  combustiveis: "curiosidades",
  combustivel: "curiosidades",
  "anos-potencia": "curiosidades",
  "especie-restricoes": "curiosidades",
  "perfil-restricoes": "curiosidades",
  exclusivos: "carros-exclusivos",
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
 * Tema enxuto a partir da seção/cartão: recordes municipais, curiosidades
 * (evolução + marcas/modelos) e exclusivos estritamente separados.
 */
export function temaEnxutoDoCartao(
  id: IdCartaoDestaque,
  secao: SecaoDestaques,
): Exclude<TemaDestaques, "todos"> {
  if (id === "carros-exclusivos") return "carros-exclusivos";
  if (id === "motos-exclusivas") return "motos-exclusivas";
  if (secao === "municipios") return "recordes";
  return "curiosidades";
}

/** Entrada bruta do catálogo (seção define o tema enxuto). */
type CartaoBruto = { id: IdCartaoDestaque; secao: SecaoDestaques };

const CARTOES_BRUTOS: readonly CartaoBruto[] = [
  { id: "maior-frota", secao: "municipios" },
  { id: "menor-frota", secao: "municipios" },
  { id: "menos-veiculos-por-mil", secao: "municipios" },
  { id: "autos-por-mil", secao: "municipios" },
  { id: "autos-pct", secao: "municipios" },
  { id: "motos-por-mil", secao: "municipios" },
  { id: "motos-pct", secao: "municipios" },
  { id: "caminhoes-por-mil", secao: "municipios" },
  { id: "caminhoes-pct", secao: "municipios" },
  { id: "onibus-por-mil", secao: "municipios" },
  { id: "onibus-pct", secao: "municipios" },
  { id: "caminhonetes-por-mil", secao: "municipios" },
  { id: "caminhonetes-pct", secao: "municipios" },
  { id: "crescimento", secao: "evolucao" },
  { id: "menor-crescimento", secao: "evolucao" },
  { id: "eletricos", secao: "evolucao" },
  { id: "diesel", secao: "evolucao" },
  { id: "gnv", secao: "evolucao" },
  { id: "flex", secao: "evolucao" },
  { id: "etanol", secao: "evolucao" },
  { id: "gasolina", secao: "evolucao" },
  // Híbridos logo depois dos combustíveis convencionais (eletrificados começam aqui).
  { id: "gasolina-eletrico", secao: "evolucao" },
  { id: "gasolina-alcool-eletrico", secao: "evolucao" },
  { id: "hibrido-plug-in", secao: "evolucao" },
  { id: "gasolina-alcool-gas-natural", secao: "evolucao" },
  { id: "gasolina-gas-natural-veicular", secao: "evolucao" },
  { id: "hibrido", secao: "evolucao" },
  { id: "diesel-eletrico", secao: "evolucao" },
  { id: "alcool-gas-natural-veicular", secao: "evolucao" },
  { id: "eletrico-fonte-externa", secao: "evolucao" },
  { id: "eletrico-fonte-interna", secao: "evolucao" },
  { id: "gasol-gas-natural-combustivel", secao: "evolucao" },
  { id: "gas-metano", secao: "evolucao" },
  { id: "alcool-gas-natural-combustivel", secao: "evolucao" },
  { id: "diesel-gas-natural-veicular", secao: "evolucao" },
  { id: "gasogenio", secao: "evolucao" },
  { id: "gas-natural-liquefeito", secao: "evolucao" },
  { id: "diesel-gas-natural-combustivel", secao: "evolucao" },
  { id: "celula-combustivel", secao: "evolucao" },
  { id: "etanol-eletrico", secao: "evolucao" },
  { id: "hibrido-gas-natural-veicular", secao: "evolucao" },
  { id: "alta-potencia", secao: "evolucao" },
  { id: "potencia-acima-500", secao: "evolucao" },
  { id: "potencia-301-500", secao: "evolucao" },
  { id: "potencia-201-300", secao: "evolucao" },
  { id: "potencia-151-200", secao: "evolucao" },
  { id: "potencia-126-150", secao: "evolucao" },
  { id: "potencia-101-125", secao: "evolucao" },
  { id: "potencia-76-100", secao: "evolucao" },
  { id: "potencia-51-75", secao: "evolucao" },
  { id: "potencia-21-50", secao: "evolucao" },
  { id: "potencia-ate-20", secao: "evolucao" },
  { id: "colecao", secao: "evolucao" },
  { id: "carga", secao: "evolucao" },
  { id: "misto", secao: "evolucao" },
  { id: "tracao", secao: "evolucao" },
  { id: "especial", secao: "evolucao" },
  { id: "corrida", secao: "evolucao" },
  { id: "passageiro", secao: "evolucao" },
  { id: "alienacao-fiduciaria", secao: "evolucao" },
  { id: "restricao-judicial", secao: "evolucao" },
  { id: "restricao-roubo-furto", secao: "evolucao" },
  { id: "sem-restricao", secao: "evolucao" },
  { id: "beneficio-tributario", secao: "evolucao" },
  { id: "arrendamento", secao: "evolucao" },
  { id: "restricao-administrativa", secao: "evolucao" },
  { id: "reserva-de-dominio", secao: "evolucao" },
  { id: "penhor", secao: "evolucao" },
  { id: "baixa-alienacao-judicial", secao: "evolucao" },
  { id: "brancos", secao: "evolucao" },
  { id: "pretos", secao: "evolucao" },
  { id: "prata", secao: "evolucao" },
  { id: "vermelhos", secao: "evolucao" },
  { id: "cinza", secao: "evolucao" },
  { id: "azul", secao: "evolucao" },
  { id: "verde", secao: "evolucao" },
  { id: "amarelo", secao: "evolucao" },
  { id: "marrom", secao: "evolucao" },
  { id: "laranja", secao: "evolucao" },
  { id: "bege", secao: "evolucao" },
  { id: "dourada", secao: "evolucao" },
  { id: "roxa", secao: "evolucao" },
  { id: "rosa", secao: "evolucao" },
  { id: "grena", secao: "evolucao" },
  { id: "fantasia", secao: "evolucao" },
  { id: "pesados", secao: "evolucao" },
  { id: "eixos-2", secao: "evolucao" },
  { id: "eixos-1", secao: "evolucao" },
  { id: "eixos-3", secao: "evolucao" },
  { id: "eixos-4", secao: "evolucao" },
  { id: "eixos-5-ou-mais", secao: "evolucao" },
  { id: "cor-predominante", secao: "evolucao" },
  { id: "combustivel-predominante", secao: "evolucao" },
  { id: "marcas-lideres", secao: "marcas" },
  { id: "modelos-lideres", secao: "marcas" },
  { id: "marcas-mais-novas", secao: "marcas" },
  { id: "marcas-mais-antigas", secao: "marcas" },
  { id: "marcas-mais-importadas", secao: "marcas" },
  { id: "marcas-mais-espalhadas", secao: "marcas" },
  { id: "modelos-mais-novos", secao: "marcas" },
  { id: "modelos-mais-antigos", secao: "marcas" },
  { id: "modelos-mais-importados", secao: "marcas" },
  { id: "modelos-mais-espalhados", secao: "marcas" },
  { id: "carros-exclusivos", secao: "marcas" },
  { id: "motos-exclusivas", secao: "marcas" },
];

/**
 * Catálogo completo dos cartões de `#/destaques`. Todo cartão pertence a
 * exatamente um tema (além de `"todos"`).
 */
export const CARTOES_DESTAQUES: readonly CartaoDestaqueMeta[] =
  CARTOES_BRUTOS.map((c) => ({
    id: c.id,
    secao: c.secao,
    tema: temaEnxutoDoCartao(c.id, c.secao),
  }));

const SET_TEMAS_DESTAQUES = new Set<string>(TEMAS_DESTAQUES);
export const MAPA_CARTAO_DESTAQUE = new Map(
  CARTOES_DESTAQUES.map((c) => [c.id, c] as const),
);

/** `true` se o slug é um tema válido de `#/destaques`. */
export function ehTemaDestaques(valor: string): valor is TemaDestaques {
  return SET_TEMAS_DESTAQUES.has(valor);
}

/**
 * Resolve slug de tema (canônico ou alias legado). Valores desconhecidos
 * devolvem `null` (o leitor cai em `"todos"`).
 */
export function resolverTemaDestaques(valor: string): TemaDestaques | null {
  const raw = valor.trim().toLowerCase();
  if (!raw || raw === "todos") return TEMA_DESTAQUES_PADRAO;
  if (ehTemaDestaques(raw)) return raw;
  return ALIASES_TEMA_DESTAQUES[raw] ?? null;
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

/** Chip de pílula para a faixa de temas (entrada do HTML puro). */
export interface ChipTemaDestaquesHtml {
  id: TemaDestaques;
  rotulo: string;
  ativo: boolean;
  contagem: number;
}

/** Contagem tabular entre parênteses (ex.: `(13)`). */
export function htmlContagemTemaDestaques(contagem: number): string {
  const n = Number.isFinite(contagem) ? Math.max(0, Math.floor(contagem)) : 0;
  return (
    `<span class="dst-tema-contagem">(` + `${esc(formatarInteiro(n))})</span>`
  );
}

/**
 * Faixa de pílulas de tema (navegação temática enxuta).
 * Carros exclusivos e motos exclusivas permanecem pílulas distintas.
 */
export function htmlFaixaTemasDestaques(
  chips: readonly ChipTemaDestaquesHtml[],
  opcoes: { ariaLabel?: string } = {},
): string {
  if (!chips.length) return "";
  const aria = opcoes.ariaLabel ?? "Filtrar por tema";
  const botoes = chips
    .map((p) => {
      const ativo = Boolean(p.ativo);
      return (
        `<button type="button" class="mun-nav-pill` +
        (ativo ? " ativo" : "") +
        `" data-dst-tema="${esc(p.id)}"` +
        (ativo ? ' aria-pressed="true"' : ' aria-pressed="false"') +
        `>` +
        `${esc(p.rotulo)} ${htmlContagemTemaDestaques(p.contagem)}` +
        `</button>`
      );
    })
    .join("");
  return (
    `<nav class="mun-nav-secoes dst-temas dst-filtros-temas" aria-label="${esc(aria)}">` +
    `<div class="mun-nav-secoes-rolagem" role="group">` +
    botoes +
    `</div></nav>`
  );
}
