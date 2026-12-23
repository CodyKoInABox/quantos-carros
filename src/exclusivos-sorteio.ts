/**
 * Sorteio contextual na listagem principal de `#/exclusivos`.
 *
 * Carros e motos ficam estritamente separados (o chamador passa só o recorte
 * da aba ativa). Sempre exclui `"Sem modelo informado"`. Preferência: itens
 * visíveis do filtro ativo; fallback para a aba inteira quando o filtro zera.
 * CSS: `exclusivos-controles-moderno.css`.
 */

import {
  modelosElegiveisSorteioExclusivos,
  type ModeloParaSorteioExclusivos,
  type TipoExclusivo,
} from "./exclusivos";
import { esc } from "./html";
import { hashModelo } from "./rotas";

import "./exclusivos-controles-moderno.css";

/** Entrada mínima reexportada para testes / chamadores. */
export type ItemSorteioExclusivoListagem = ModeloParaSorteioExclusivos;

/** Chave estável `marcaSlug/modeloSlug` para anti-repetição. */
export function chaveSorteioExclusivoListagem(
  m: Pick<ModeloParaSorteioExclusivos, "marcaSlug" | "modeloSlug">,
): string {
  return `${(m.marcaSlug ?? "").trim()}/${(m.modeloSlug ?? "").trim()}`;
}

/** Rótulo do botão conforme a aba ativa. */
export function rotuloBotaoSortearExclusivoListagem(
  tipo: TipoExclusivo,
): string {
  return tipo === "motos"
    ? "Sortear moto exclusiva"
    : "Sortear carro exclusivo";
}

/** `title` / dica do botão (sem misturar tipos). */
export function tituloBotaoSortearExclusivoListagem(
  tipo: TipoExclusivo,
): string {
  return tipo === "motos"
    ? "Abrir uma moto exclusiva aleatória deste recorte (sem misturar carros)"
    : "Abrir um carro exclusivo aleatório deste recorte (sem misturar motos)";
}

/**
 * Pool elegível: modelos válidos dos itens visíveis filtrados; se 0,
 * usa a aba inteira. Sempre sem `"Sem modelo informado"`.
 */
export function poolSorteioExclusivoListagem(
  visiveis: readonly ModeloParaSorteioExclusivos[],
  aba: readonly ModeloParaSorteioExclusivos[],
): ModeloParaSorteioExclusivos[] {
  const doFiltro = modelosElegiveisSorteioExclusivos(visiveis);
  if (doFiltro.length > 0) return doFiltro;
  return modelosElegiveisSorteioExclusivos(aba);
}

/** Opções do sorteio (RNG injetável + anti-repetição do último). */
export interface OpcoesSortearExclusivoListagem {
  /** Chave `marca/modelo` do último sorteio — ignorada se só houver 1 elegível. */
  excluirChave?: string;
  /** `() => [0, 1)` para testes determinísticos (padrão `Math.random`). */
  rng?: () => number;
}

function clamparRng(rng: () => number): number {
  let r = rng();
  if (!Number.isFinite(r) || r < 0) r = 0;
  else if (r >= 1) r = 1 - Number.EPSILON;
  return r;
}

/**
 * Sorteia um modelo do pool (filtro → aba) e devolve `#/modelo/<marca>/<modelo>`.
 * Com ≥ 2 elegíveis, evita repetir `excluirChave`. `null` se não houver elegível.
 */
export function sortearExclusivoListagem(
  visiveis: readonly ModeloParaSorteioExclusivos[],
  aba: readonly ModeloParaSorteioExclusivos[] = visiveis,
  opcoes: OpcoesSortearExclusivoListagem = {},
): string | null {
  let candidatos = poolSorteioExclusivoListagem(visiveis, aba);
  if (!candidatos.length) return null;

  const excluir = (opcoes.excluirChave ?? "").trim();
  if (excluir && candidatos.length >= 2) {
    const semUltimo = candidatos.filter(
      (m) => chaveSorteioExclusivoListagem(m) !== excluir,
    );
    if (semUltimo.length) candidatos = semUltimo;
  }

  const rng = opcoes.rng ?? Math.random;
  const i = Math.min(
    candidatos.length - 1,
    Math.floor(clamparRng(rng) * candidatos.length),
  );
  const escolhido = candidatos[i];
  if (!escolhido) return null;
  return hashModelo(escolhido.marcaSlug, escolhido.modeloSlug);
}

/**
 * Botão contextual da listagem principal.
 * Sempre renderiza; fica `disabled` quando não há elegíveis (após fallback).
 */
export function botaoSortearExclusivoListagem(
  tipo: TipoExclusivo,
  qtdElegiveis: number,
  dataAttr = "data-exc-sortear",
): string {
  const attr = dataAttr.trim();
  if (!/^data-[a-z0-9-]+$/i.test(attr)) return "";
  const rotulo = rotuloBotaoSortearExclusivoListagem(tipo);
  const tip = tituloBotaoSortearExclusivoListagem(tipo);
  const habilitado = Number.isFinite(qtdElegiveis) && qtdElegiveis >= 1;
  return (
    `<button type="button" class="copiar-link exc-sortear-exclusivo exc-ctrl-sortear" ${attr} ` +
    `title="${esc(tip)}" aria-label="${esc(tip)}"` +
    (habilitado ? "" : " disabled") +
    `>${esc(rotulo)}</button>`
  );
}
