/**
 * Markup unificado do filtro Ignorar "Sem modelo informado" (`?com_modelo=1`).
 * Copy canônica vive em `dados-mm.ts` (sem CSS) para chunks leves.
 * Estilos em `filtro-modelo-moderno.css` + polimento `mm-filtros-moderno.css`.
 */

import "./filtro-modelo-moderno.css";
import "./mm-filtros-moderno.css";

import {
  DICA_COM_MODELO,
  NOME_SEM_MODELO_INFORMADO,
  NOTA_COM_MODELO_ATIVO,
  SUMARIO_DETALHE_COM_MODELO,
} from "./dados-mm";
import { formatarInteiro } from "./format";
import { esc } from "./html";

export {
  DICA_COM_MODELO,
  NOTA_COM_MODELO_ATIVO,
  NOTA_COM_MODELO_LISTA,
  ROTULO_IGNORAR_SEM_MODELO,
  SUFIXO_COM_MODELO_ATIVO,
  SUMARIO_DETALHE_COM_MODELO,
} from "./dados-mm";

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
  const classes = ["filtro-com-modelo", "mm-filtros-check", "rm-favoritas"];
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
    `<details class="filtro-com-modelo-detalhe mm-filtros-detalhe mm-bloco-recolhivel mm-com-modelo-detalhe">` +
    `<summary>${esc(SUMARIO_DETALHE_COM_MODELO)}</summary>` +
    `<div class="filtro-com-modelo-corpo mm-bloco-recolhivel-corpo">` +
    `<p class="nota filtro-com-modelo-nota mm-filtros-nota mm-com-modelo-nota">${corpoHtml}</p>` +
    `</div></details>`
  );
}

/** Parágrafo de nota quando o filtro está ativo. */
export function htmlNotaComModeloAtivo(
  className = "nota filtro-com-modelo-nota mm-filtros-nota",
): string {
  return `<p class="${esc(className)}">${esc(NOTA_COM_MODELO_ATIVO)}</p>`;
}

/**
 * Estado vazio da tabela "Modelos da marca" quando o filtro omite tudo.
 * Com filtro ligado e entradas genéricas, oferece 1 clique para incluí-las
 * (`data-mm-mostrar-sem-modelo` → `?com_modelo=0`).
 */
export function htmlVazioModelosMarca(opcoes: {
  comModelo: boolean;
  qtdIgnorados: number;
}): string {
  if (opcoes.comModelo && opcoes.qtdIgnorados > 0) {
    return (
      `<p class="rm-vazio" data-mm-modelos-vazio>` +
      `Esta marca só tem registros &quot;${esc(NOME_SEM_MODELO_INFORMADO)}&quot; neste recorte. ` +
      `<button type="button" class="filtro-limpar" data-mm-mostrar-sem-modelo>` +
      `Incluir &quot;${esc(NOME_SEM_MODELO_INFORMADO)}&quot;` +
      `</button></p>`
    );
  }
  return `<p class="nota">Nenhum modelo com nome definido neste recorte.</p>`;
}
