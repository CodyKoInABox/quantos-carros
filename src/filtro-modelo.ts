/**
 * Copy e markup unificados do filtro Ignorar "Sem modelo informado"
 * (`?com_modelo=1`). Estilos em `filtro-modelo-moderno.css`.
 */

import "./filtro-modelo-moderno.css";

import { NOME_SEM_MODELO_INFORMADO } from "./dados-mm";
import { formatarInteiro } from "./format";
import { esc } from "./html";

/** Rótulo canônico do checkbox / chip / atalho (pt-BR). */
export const ROTULO_IGNORAR_SEM_MODELO = `Ignorar "${NOME_SEM_MODELO_INFORMADO}"`;

/** Resumo curto quando o filtro está ativo (Copiar resumo, KPIs). */
export const SUFIXO_COM_MODELO_ATIVO = `sem "${NOME_SEM_MODELO_INFORMADO}"`;

/** Nota compacta sob resultados (pesquisa, listas). */
export const NOTA_COM_MODELO_ATIVO = `Ignorando entradas "${NOME_SEM_MODELO_INFORMADO}".`;

/** Nota sob listas já filtradas (comparar marcas). */
export const NOTA_COM_MODELO_LISTA = `Sem as entradas "${NOME_SEM_MODELO_INFORMADO}".`;

/** Summary do `<details>` de divulgação progressiva. */
export const SUMARIO_DETALHE_COM_MODELO = `Detalhe do filtro "${NOME_SEM_MODELO_INFORMADO}"`;

/**
 * Explicação breve (title / aria) — o que o filtro faz, sem poluir a tela.
 */
export const DICA_COM_MODELO =
  "Omite registros RENAVAM sem modelo nomeado nos totais e listagens";

/** HTML do rótulo (aspas escapadas para atributos/markup). */
export function htmlRotuloIgnorarSemModelo(): string {
  return `Ignorar &quot;${esc(NOME_SEM_MODELO_INFORMADO)}&quot;`;
}

export interface OpcoesCheckboxComModelo {
  /** id do input (ex.: `mm-com-modelo`, `rmm-com-modelo`). */
  id: string;
  checked: boolean;
  disabled?: boolean;
  /** Contagem opcional ao lado do rótulo: `Ignorar … (12)`. */
  qtdIgnorados?: number;
  /**
   * Classes extras no `<label>` (além de `filtro-com-modelo`).
   * Padrão inclui `rm-favoritas` para compatibilidade com layouts existentes.
   */
  className?: string;
  /** Acrescenta `data-com-modelo` (atalho `m` / pesquisa). */
  dataAttr?: boolean;
}

/**
 * Checkbox + rótulo canônicos do filtro `?com_modelo=1`.
 */
export function htmlCheckboxComModelo(opcoes: OpcoesCheckboxComModelo): string {
  const classes = ["filtro-com-modelo", "rm-favoritas"];
  if (opcoes.className?.trim()) classes.push(opcoes.className.trim());
  const qtd =
    opcoes.qtdIgnorados != null && opcoes.qtdIgnorados > 0
      ? ` <span class="filtro-com-modelo-qtd">(${esc(formatarInteiro(opcoes.qtdIgnorados))})</span>`
      : "";
  return (
    `<label class="${esc(classes.join(" "))}" title="${esc(DICA_COM_MODELO)}">` +
    `<input type="checkbox" id="${esc(opcoes.id)}"` +
    (opcoes.dataAttr ? " data-com-modelo" : "") +
    (opcoes.checked ? " checked" : "") +
    (opcoes.disabled ? " disabled" : "") +
    ` /> <span class="filtro-com-modelo-texto">${htmlRotuloIgnorarSemModelo()}${qtd}</span>` +
    `</label>`
  );
}

/**
 * `<details>` com a nota do filtro (divulgação progressiva).
 * `corpoHtml` já deve vir escapado / seguro.
 */
export function htmlDetalheComModelo(corpoHtml: string): string {
  return (
    `<details class="filtro-com-modelo-detalhe mm-bloco-recolhivel mm-com-modelo-detalhe">` +
    `<summary>${esc(SUMARIO_DETALHE_COM_MODELO)}</summary>` +
    `<div class="filtro-com-modelo-corpo mm-bloco-recolhivel-corpo">` +
    `<p class="nota filtro-com-modelo-nota mm-com-modelo-nota">${corpoHtml}</p>` +
    `</div></details>`
  );
}

/** Parágrafo de nota quando o filtro está ativo. */
export function htmlNotaComModeloAtivo(
  className = "nota filtro-com-modelo-nota",
): string {
  return `<p class="${esc(className)}">${esc(NOTA_COM_MODELO_ATIVO)}</p>`;
}
