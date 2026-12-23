/**
 * Sugestões e sorteio do Duelo de Modelos (`#/comparar/modelos`).
 * Pares curados (slugs reais) + sorteio aleatório sem
 * `"Sem modelo informado"` e com A ≠ B.
 * Estilos: `duelo-sugestoes-moderno.css` (não editar style.css / main.ts).
 */

import "./duelo-sugestoes-moderno.css";

import { hashCompararMM } from "./comparar-mm-rotas";
import {
  poolRelevanteComparar,
  type ItemCompararAleatorio,
} from "./comparar-mm-aleatorio";
import {
  eModeloSemInformacao,
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import { esc } from "./html";
import type { IndiceMM } from "./mm";

/** Hash canônico do duelo de modelos. */
export const HASH_DUELO = "#/comparar/modelos";

export type GrupoDuelo = "carros" | "motos";

export type TemaDuelo =
  "nacionais" | "sedas" | "picapes" | "motos" | "superesportivos" | "classicos";

/** Par curado: dois slugs `marca/modelo` distintos e um rótulo amigável. */
export interface ParDueloCurado {
  itens: readonly [string, string];
  rotulo: string;
  grupo: GrupoDuelo;
  tema: TemaDuelo;
}

/**
 * Duelos clássicos/interessantes (5–6 pares). Slugs verificados contra
 * `public/data/mm/indice.json`; a resolução em runtime ainda filtra o que
 * não existir no índice carregado.
 * Nunca inclui {@link NOME_SEM_MODELO_INFORMADO}.
 */
export const DUELOS_POPULARES: readonly ParDueloCurado[] = [
  {
    itens: ["volkswagen/gol", "fiat/uno"],
    rotulo: "Volkswagen Gol × Fiat Uno",
    grupo: "carros",
    tema: "nacionais",
  },
  {
    itens: ["toyota/corolla", "honda/civic"],
    rotulo: "Toyota Corolla × Honda Civic",
    grupo: "carros",
    tema: "sedas",
  },
  {
    itens: ["fiat/strada", "volkswagen/saveiro"],
    rotulo: "Fiat Strada × Volkswagen Saveiro",
    grupo: "carros",
    tema: "picapes",
  },
  {
    itens: ["honda/cg", "yamaha/factor"],
    rotulo: "Honda CG × Yamaha Factor",
    grupo: "motos",
    tema: "motos",
  },
  {
    itens: ["porsche/911", "ferrari/458"],
    rotulo: "Porsche 911 × Ferrari 458",
    grupo: "carros",
    tema: "superesportivos",
  },
  {
    itens: ["volkswagen/fusca", "chevrolet/opala"],
    rotulo: "Volkswagen Fusca × Chevrolet Opala",
    grupo: "carros",
    tema: "classicos",
  },
];

export interface ModeloDueloElegivel {
  /** `marcaSlug/modeloSlug`. */
  chave: string;
  total: number;
  nome: string;
}

export interface DueloResolvido {
  itens: readonly [string, string];
  rotulo: string;
  grupo: GrupoDuelo;
  tema: TemaDuelo;
  href: string;
}

export interface OpcoesSortearDuelo {
  /** `() => [0, 1)` para testes determinísticos. */
  rng?: () => number;
  /**
   * Conjunto já em tela. Quando há alternativas, evita repetir exatamente
   * o mesmo par (ordem irrelevante).
   */
  excluir?: readonly string[];
}

/** True se a chave ou o nome sugerem a entrada genérica do RENAVAM. */
export function chaveEhSemModeloInformado(chave: string): boolean {
  const c = chave.trim().toLowerCase();
  if (!c) return true;
  if (c === SLUG_SEM_MODELO_INFORMADO) return true;
  if (c.endsWith("/" + SLUG_SEM_MODELO_INFORMADO)) return true;
  if (c.includes("sem-modelo-informado") || c.includes("sem modelo informado"))
    return true;
  return c === NOME_SEM_MODELO_INFORMADO.toLowerCase();
}

/** Hash `#/comparar/modelos?itens=a,b` com dois modelos distintos. */
export function hashDuelo(itens: readonly [string, string]): string {
  return hashCompararMM("modelos", [...itens]);
}

function clamparRng(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

function escolherIndice(n: number, rng: () => number): number {
  return Math.min(n - 1, Math.floor(clamparRng(rng) * n));
}

function chaveConjunto(chaves: readonly string[]): string {
  return [...chaves]
    .map((c) => c.trim().toLowerCase())
    .filter(Boolean)
    .sort()
    .join("\0");
}

function mesmoPar(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  return chaveConjunto(a) === chaveConjunto(b);
}

/**
 * Monta o mapa `marcaSlug/modeloSlug` → `{ nome, total }` a partir do índice,
 * excluindo sempre {@link NOME_SEM_MODELO_INFORMADO} e grupos `sem_informacao`.
 */
export function mapaModelosDuelo(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
): Map<string, { nome: string; total: number }> {
  const out = new Map<string, { nome: string; total: number }>();
  for (const mo of indice.modelos) {
    // Só veículos (carros/motos): exclui reboques, máquinas e genéricos.
    if (mo.grupo !== "veiculo" || eModeloSemInformacao(mo)) continue;
    const marca = indice.marcas[mo.marca];
    if (!marca || marca.grupo !== "veiculo") continue;
    const chave = marca.slug + "/" + mo.slug;
    if (chaveEhSemModeloInformado(chave)) continue;
    out.set(chave, {
      nome: marca.nome + " " + mo.nome,
      total: mo.total,
    });
  }
  return out;
}

/**
 * Lista elegível ao sorteio: modelos reais, sem
 * {@link NOME_SEM_MODELO_INFORMADO}.
 */
export function listarElegiveisDuelo(
  indice: Pick<IndiceMM, "marcas" | "modelos">,
): ModeloDueloElegivel[] {
  const out: ModeloDueloElegivel[] = [];
  for (const [chave, info] of mapaModelosDuelo(indice)) {
    out.push({ chave, total: info.total, nome: info.nome });
  }
  return out;
}

/**
 * Resolve os duelos curados contra o índice (ou um predicado `existe`).
 * Descarta pares com slug ausente, iguais ou `"Sem modelo informado"`.
 */
export function resolverDuelosPopulares(
  indiceOuExiste:
    Pick<IndiceMM, "marcas" | "modelos"> | ((chave: string) => boolean),
  grupo: GrupoDuelo | "todos" = "todos",
): DueloResolvido[] {
  const existe =
    typeof indiceOuExiste === "function"
      ? indiceOuExiste
      : (() => {
          const mapa = mapaModelosDuelo(indiceOuExiste);
          return (chave: string) => mapa.has(chave);
        })();

  const out: DueloResolvido[] = [];
  for (const par of DUELOS_POPULARES) {
    if (grupo !== "todos" && par.grupo !== grupo) continue;
    const [a, b] = par.itens;
    if (a === b) continue;
    if (chaveEhSemModeloInformado(a) || chaveEhSemModeloInformado(b)) continue;
    if (!existe(a) || !existe(b)) continue;
    out.push({
      itens: par.itens,
      rotulo: par.rotulo,
      grupo: par.grupo,
      tema: par.tema,
      href: hashDuelo(par.itens),
    });
  }
  return out;
}

/**
 * Sorteia dois modelos distintos. Prefere frota relevante
 * (≥ {@link FROTA_MINIMA_RELEVANTE} / top do pool). Nunca devolve
 * `"Sem modelo informado"`. `null` se a lista tiver menos de 2 elegíveis.
 */
export function sortearDueloAleatorio(
  elegiveis: readonly ModeloDueloElegivel[],
  opcoes: OpcoesSortearDuelo = {},
): { a: ModeloDueloElegivel; b: ModeloDueloElegivel; hash: string } | null {
  const limpos = elegiveis.filter(
    (e) =>
      !!e.chave.trim() &&
      !chaveEhSemModeloInformado(e.chave) &&
      !chaveEhSemModeloInformado(e.nome) &&
      e.nome.trim().toLowerCase() !== NOME_SEM_MODELO_INFORMADO.toLowerCase(),
  );
  // Deduplica por chave e exige pelo menos 2 chaves distintas.
  const porChave = new Map<string, ModeloDueloElegivel>();
  for (const e of limpos) {
    if (!porChave.has(e.chave)) porChave.set(e.chave, e);
  }
  const unicos = [...porChave.values()];
  if (unicos.length < 2) return null;

  const rng = opcoes.rng ?? Math.random;
  const poolItens: ItemCompararAleatorio[] = unicos.map((e) => ({
    chave: e.chave,
    total: e.total,
    nome: e.nome,
  }));
  const pool = poolRelevanteComparar(poolItens, 2);
  if (pool.length < 2) return null;

  const excluir = opcoes.excluir;
  const podeEvitar =
    excluir !== undefined && excluir.length === 2 && pool.length > 2;

  const maxTentativas = podeEvitar ? 32 : 1;
  let ultimo: { a: ModeloDueloElegivel; b: ModeloDueloElegivel } | null = null;

  for (let t = 0; t < maxTentativas; t++) {
    const copia = [...pool];
    const i = escolherIndice(copia.length, rng);
    const primeiro = copia.splice(i, 1)[0]!;
    const j = escolherIndice(copia.length, rng);
    const segundo = copia[j]!;
    if (primeiro.chave === segundo.chave) continue;

    const a = porChave.get(primeiro.chave)!;
    const b = porChave.get(segundo.chave)!;
    ultimo = { a, b };

    if (!podeEvitar || !mesmoPar([a.chave, b.chave], excluir!)) {
      return {
        a,
        b,
        hash: hashDuelo([a.chave, b.chave]),
      };
    }
  }

  if (!ultimo || ultimo.a.chave === ultimo.b.chave) return null;
  return {
    a: ultimo.a,
    b: ultimo.b,
    hash: hashDuelo([ultimo.a.chave, ultimo.b.chave]),
  };
}

/** Chips HTML dos duelos populares resolvidos (carros e/ou motos). */
export function chipsDuelosPopulares(
  resolvidos: readonly DueloResolvido[],
): { href: string; rotulo: string; grupo: GrupoDuelo }[] {
  return resolvidos.map((d) => ({
    href: d.href,
    rotulo: d.rotulo,
    grupo: d.grupo,
  }));
}

/** Chips primários visíveis por faixa (divulgação progressiva). */
export const MAX_CHIPS_DUELO_PRIMARIOS = 2;

/** Máximo de chips no estado vazio do Duelo antes do `<details>`. */
export const MAX_CHIPS_DUELO_VAZIO = 3;

/** Summary do `<details>` com sugestões secundárias. */
export const SUMARIO_DUELO_MAIS = "Mais sugestões";

function htmlListaChipsDuelo(
  chips: readonly { href: string; rotulo: string }[],
): string {
  if (!chips.length) return "";
  const itens = chips
    .map(
      (c) =>
        `<li><a class="cmp-exemplo preset-chip dsg-chip" href="${esc(c.href)}">${esc(c.rotulo)}</a></li>`,
    )
    .join("");
  return `<ul class="dsg-lista">${itens}</ul>`;
}

/**
 * Faixa de chips com divulgação progressiva: os primeiros `limitePrimarios`
 * ficam visíveis; o resto sob `<details class="dsg-mais">`.
 */
function htmlFaixaChips(
  titulo: string,
  chips: readonly { href: string; rotulo: string }[],
  opcoes: {
    classeExtra?: string;
    limitePrimarios?: number;
    sumarioMais?: string;
    dataGrupo?: GrupoDuelo;
  } = {},
): string {
  if (!chips.length) return "";
  const limite =
    Number.isFinite(opcoes.limitePrimarios) && (opcoes.limitePrimarios ?? 0) > 0
      ? Math.floor(opcoes.limitePrimarios!)
      : MAX_CHIPS_DUELO_PRIMARIOS;
  const primarios = chips.slice(0, limite);
  const extras = chips.slice(limite);
  const classes = [
    "dsg-faixa",
    "cmp-exemplos",
    "cmp-populares",
    "rm-presets",
    opcoes.classeExtra,
  ]
    .filter(Boolean)
    .join(" ");
  const grupoAttr = opcoes.dataGrupo
    ? ` data-grupo="${esc(opcoes.dataGrupo)}"`
    : "";
  let html =
    `<div class="${classes}"${grupoAttr} role="group" aria-label="${esc(titulo)}">` +
    `<span class="dsg-rotulo">${esc(titulo)}</span>` +
    htmlListaChipsDuelo(primarios) +
    `</div>`;
  if (extras.length) {
    const sumario =
      (opcoes.sumarioMais ?? SUMARIO_DUELO_MAIS).trim() || SUMARIO_DUELO_MAIS;
    html +=
      `<details class="dsg-mais"${grupoAttr}>` +
      `<summary>${esc(sumario)}</summary>` +
      htmlListaChipsDuelo(extras) +
      `</details>`;
  }
  return html;
}

/**
 * Faixas de chips "Duelos populares · carros/motos" com divulgação
 * progressiva. Vazio se nenhum par sobreviver à resolução.
 */
export function htmlDuelosPopulares(
  indiceOuExiste:
    Pick<IndiceMM, "marcas" | "modelos"> | ((chave: string) => boolean),
): string {
  const carros = chipsDuelosPopulares(
    resolverDuelosPopulares(indiceOuExiste, "carros"),
  ).map(({ href, rotulo }) => ({ href, rotulo }));
  const motos = chipsDuelosPopulares(
    resolverDuelosPopulares(indiceOuExiste, "motos"),
  ).map(({ href, rotulo }) => ({ href, rotulo }));
  if (!carros.length && !motos.length) return "";
  return (
    `<section class="dsg-moderno" aria-label="Duelos populares">` +
    htmlFaixaChips("Duelos populares · carros", carros, {
      dataGrupo: "carros",
      sumarioMais: "Mais carros",
    }) +
    htmlFaixaChips("Duelos populares · motos", motos, {
      dataGrupo: "motos",
      sumarioMais: "Mais motos",
    }) +
    `</section>`
  );
}

/**
 * Sugestões limpas do estado vazio do Duelo: poucos chips visíveis;
 * o restante sob `<details>` (sem `"Sem modelo informado"`).
 * Some assim que a comparação carrega (chamador só renderiza com menos de 2 itens).
 */
export function htmlSugestoesDueloVazio(
  indiceOuExiste:
    Pick<IndiceMM, "marcas" | "modelos"> | ((chave: string) => boolean),
  limitePrimarios = MAX_CHIPS_DUELO_VAZIO,
): string {
  const max =
    Number.isFinite(limitePrimarios) && limitePrimarios > 0
      ? Math.floor(limitePrimarios)
      : MAX_CHIPS_DUELO_VAZIO;
  const chips = chipsDuelosPopulares(
    resolverDuelosPopulares(indiceOuExiste, "todos"),
  ).map(({ href, rotulo }) => ({ href, rotulo }));
  if (!chips.length) return "";
  return (
    `<section class="dsg-moderno cmp-sugestoes-vazias" aria-label="Sugestões rápidas">` +
    htmlFaixaChips("Sugestões rápidas", chips, {
      classeExtra: "cmp-sugestoes-vazias",
      limitePrimarios: max,
    }) +
    `</section>`
  );
}

/**
 * Botão "Duelo aleatório" (alvo de toque ≥ 44px via CSS `.duelo-aleatorio`).
 * `dataAttr` padrão: `data-mm-sortear-duelo` (atalho `s` / hero do duelo).
 * Classe `dsg-controle` some em `@media print`.
 */
export function botaoDueloAleatorio(
  dataAttr = "data-mm-sortear-duelo",
): string {
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  return (
    `<button type="button" class="mun-acao duelo-aleatorio dsg-controle" ${attr} ` +
    `data-sortear-duelo title="Sortear um duelo aleatório" ` +
    `aria-label="Duelo aleatório">Duelo aleatório</button>`
  );
}
