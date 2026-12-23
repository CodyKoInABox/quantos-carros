/**
 * UI dos presets rápidos do mapa (#presets-mapa): cabeçalho com rótulo,
 * contador dinâmico e busca compacta; temas sob demanda (divulgação
 * progressiva); faixa de chips filtrada (e estado vazio). Usa os
 * grupos/filtros puros de ./presets-mapa. O clique num chip continua sendo
 * tratado por delegação em main.ts (os chips mantêm `data-preset`).
 *
 * Estilos: `presets-mapa-moderno.css` + `mapa-atalhos-moderno.css`.
 */

import "./presets-mapa-moderno.css";
import "./mapa-atalhos-moderno.css";

import { escaparHtml } from "./html";
import {
  GRUPOS_PRESETS_MAPA,
  PRESETS_MAPA,
  contarPresetsPorGrupo,
  filtrarPresetsMapa,
  podeSortearPresetMapa,
  sortearPresetMapa,
} from "./presets-mapa";
import type { FiltroGrupoPresetMapa, PresetMapa } from "./presets-mapa";

/** Estado dos filtros da UI dos presets. */
export interface EstadoFiltroPresetsUi {
  grupo: FiltroGrupoPresetMapa;
  busca: string;
}

export const ESTADO_FILTRO_PRESETS_INICIAL: EstadoFiltroPresetsUi = {
  grupo: "todos",
  busca: "",
};

/** Rótulo fixo do cabeçalho. */
export const ROTULO_PRESETS_MAPA = "Atalhos";

/** Rótulo do disclosure de temas (pt-BR). */
export const ROTULO_TEMAS_PRESETS = "Temas";

/** True se o painel de temas deve abrir (grupo ≠ Todos). */
export function temasPresetsAbertos(estado: EstadoFiltroPresetsUi): boolean {
  return estado.grupo !== "todos";
}

/** Verdadeiro se algum filtro (grupo ou busca) está ativo. */
export function filtroPresetsAtivo(estado: EstadoFiltroPresetsUi): boolean {
  return estado.grupo !== "todos" || estado.busca.trim() !== "";
}

/** Presets visíveis para o estado atual dos filtros. */
export function presetsVisiveis(
  estado: EstadoFiltroPresetsUi,
  presets: readonly PresetMapa[] = PRESETS_MAPA,
): readonly PresetMapa[] {
  return filtrarPresetsMapa({
    grupo: estado.grupo,
    busca: estado.busca,
    presets,
  });
}

/**
 * Texto do contador: "12 de 81" quando filtrado; "" sem filtro.
 */
export function textoContadorPresets(
  estado: EstadoFiltroPresetsUi,
  presets: readonly PresetMapa[] = PRESETS_MAPA,
): string {
  if (!filtroPresetsAtivo(estado)) return "";
  return `${presetsVisiveis(estado, presets).length} de ${presets.length}`;
}

function chipPreset(p: PresetMapa, ativo: string | null): string {
  return (
    `<button type="button" class="preset-mapa" data-preset="${escaparHtml(p.id)}" ` +
    `aria-pressed="${p.id === ativo ? "true" : "false"}">${escaparHtml(p.rotulo)}</button>`
  );
}

/** Cabeçalho: rótulo + contador + busca compacta com botão de limpar + Aleatório. */
export function htmlCabecalhoPresets(
  estado: EstadoFiltroPresetsUi,
  presets: readonly PresetMapa[] = PRESETS_MAPA,
  ativo: string | null = null,
): string {
  const contador = textoContadorPresets(estado, presets);
  return (
    '<div class="presets-mapa-cabecalho">' +
    `<span class="presets-mapa-rotulo">${ROTULO_PRESETS_MAPA}</span>` +
    `<span class="presets-mapa-contador" aria-live="polite"${contador ? "" : " hidden"}>${escaparHtml(contador)}</span>` +
    '<div class="presets-mapa-busca">' +
    '<input type="search" class="presets-mapa-busca-input" placeholder="Buscar atalho…" ' +
    'aria-label="Buscar atalho de visualização do mapa" autocomplete="off" spellcheck="false" ' +
    `value="${escaparHtml(estado.busca)}" />` +
    '<button type="button" class="presets-mapa-busca-limpar" data-presets-busca-limpar ' +
    `aria-label="Limpar busca de presets" title="Limpar busca"${estado.busca ? "" : " hidden"}>&#10005;</button>` +
    "</div>" +
    htmlBotaoPresetAleatorio(
      podeSortearPresetMapa(presetsVisiveis(estado, presets), ativo),
    ) +
    "</div>"
  );
}

/**
 * Botão compacto "Aleatório": sorteia um preset entre os visíveis.
 * Também é acionado pela tecla de atalho `s` (como "Sortear duelo" nos
 * comparadores) quando está visível e habilitado.
 */
export function htmlBotaoPresetAleatorio(habilitado: boolean): string {
  return (
    '<button type="button" class="presets-mapa-aleatorio" data-presets-aleatorio ' +
    'title="Sortear um preset entre os visíveis" ' +
    'aria-label="Sortear um preset rápido do mapa"' +
    (habilitado ? "" : " disabled") +
    ">Aleatório</button>"
  );
}

/**
 * Temas sob demanda: `<details>` fechado com Todos; abre quando um grupo
 * específico está ativo (divulgação progressiva — sem empilhar pílulas).
 */
export function htmlGruposPresets(
  estado: EstadoFiltroPresetsUi,
  presets: readonly PresetMapa[] = PRESETS_MAPA,
): string {
  const contagem = contarPresetsPorGrupo(presets);
  const aberto = temasPresetsAbertos(estado) ? " open" : "";
  const botoes = GRUPOS_PRESETS_MAPA.map(
    (g) =>
      `<button type="button" class="presets-mapa-grupo" data-grupo-preset="${g.id}" ` +
      `aria-pressed="${g.id === estado.grupo ? "true" : "false"}">` +
      `${escaparHtml(g.rotulo)} <span class="presets-mapa-grupo-contagem">(${contagem[g.id]})</span></button>`,
  ).join("");
  return (
    `<details class="presets-mapa-temas"${aberto}>` +
    `<summary class="presets-mapa-temas-resumo">${escaparHtml(ROTULO_TEMAS_PRESETS)}</summary>` +
    `<div class="presets-mapa-grupos" role="group" aria-label="Grupos de presets rápidos">` +
    botoes +
    "</div></details>"
  );
}

/** Chips filtrados; sem resultados, estado vazio com botão "Limpar filtro". */
export function htmlFaixaPresets(
  estado: EstadoFiltroPresetsUi,
  ativo: string | null = null,
  presets: readonly PresetMapa[] = PRESETS_MAPA,
): string {
  const visiveis = presetsVisiveis(estado, presets);
  if (visiveis.length === 0) {
    return (
      '<p class="presets-mapa-vazio">Nenhum preset encontrado' +
      (estado.busca.trim()
        ? ` para “${escaparHtml(estado.busca.trim())}”`
        : "") +
      ". " +
      '<button type="button" class="presets-mapa-limpar-filtro" data-presets-limpar-filtro>Limpar filtro</button>' +
      "</p>"
    );
  }
  return visiveis.map((p) => chipPreset(p, ativo)).join("");
}

/** Conteúdo completo de #presets-mapa. */
export function htmlPresetsMapaUi(
  estado: EstadoFiltroPresetsUi = ESTADO_FILTRO_PRESETS_INICIAL,
  ativo: string | null = null,
  presets: readonly PresetMapa[] = PRESETS_MAPA,
): string {
  return (
    htmlCabecalhoPresets(estado, presets, ativo) +
    htmlGruposPresets(estado, presets) +
    '<div class="presets-mapa-faixa" role="group" aria-label="Atalhos de visualização">' +
    htmlFaixaPresets(estado, ativo, presets) +
    "</div>"
  );
}

const IDS_GRUPO = new Set<string>(GRUPOS_PRESETS_MAPA.map((g) => g.id));

/** Controle devolvido por `montarPresetsMapaUi`. */
export interface ControlePresetsMapaUi {
  /** Reaplica `aria-pressed` nos chips e o estado do botão Aleatório. */
  sincronizarAtivo(): void;
  /** Estado atual dos filtros (cópia). */
  estado(): EstadoFiltroPresetsUi;
}

/**
 * Monta a UI em `raiz` (#presets-mapa) e liga busca, grupos, limpar e
 * Aleatório. `obterAtivo` devolve o id do preset ativo (ou null) — usado para
 * manter `aria-pressed` correto depois de cada re-renderização da faixa.
 * `aleatorio` é injetável para testes.
 *
 * O botão Aleatório sorteia entre os presets visíveis (grupo + busca atuais),
 * evitando o ativo, e clica no chip sorteado: o clique borbulha até o
 * listener delegado de main.ts em #presets-mapa, que aplica o preset.
 */
export function montarPresetsMapaUi(
  raiz: HTMLElement,
  obterAtivo: () => string | null,
  presets: readonly PresetMapa[] = PRESETS_MAPA,
  aleatorio: () => number = Math.random,
): ControlePresetsMapaUi {
  let estado: EstadoFiltroPresetsUi = { ...ESTADO_FILTRO_PRESETS_INICIAL };

  raiz.innerHTML = htmlPresetsMapaUi(estado, obterAtivo(), presets);

  const busca = raiz.querySelector<HTMLInputElement>(
    ".presets-mapa-busca-input",
  )!;
  const limparBusca = raiz.querySelector<HTMLButtonElement>(
    "[data-presets-busca-limpar]",
  )!;
  const contador = raiz.querySelector<HTMLElement>(".presets-mapa-contador")!;
  const faixa = raiz.querySelector<HTMLElement>(".presets-mapa-faixa")!;
  const botaoAleatorio = raiz.querySelector<HTMLButtonElement>(
    "[data-presets-aleatorio]",
  )!;

  function atualizarBotaoAleatorio(): void {
    botaoAleatorio.disabled = !podeSortearPresetMapa(
      presetsVisiveis(estado, presets),
      obterAtivo(),
    );
  }

  function sincronizarAtivo(): void {
    const ativo = obterAtivo();
    for (const btn of faixa.querySelectorAll<HTMLButtonElement>(
      "[data-preset]",
    )) {
      btn.setAttribute(
        "aria-pressed",
        btn.dataset.preset === ativo ? "true" : "false",
      );
    }
    atualizarBotaoAleatorio();
  }

  function sortear(): void {
    const escolhido = sortearPresetMapa({
      presets: presetsVisiveis(estado, presets),
      atualId: obterAtivo(),
      aleatorio,
    });
    if (!escolhido) return;
    const chip = [
      ...faixa.querySelectorAll<HTMLButtonElement>("[data-preset]"),
    ].find((b) => b.dataset.preset === escolhido.id);
    if (!chip) return;
    chip.click();
    if (typeof chip.scrollIntoView === "function") {
      chip.scrollIntoView({ block: "nearest", inline: "nearest" });
    }
    atualizarBotaoAleatorio();
  }

  function renderizar(): void {
    const texto = textoContadorPresets(estado, presets);
    contador.textContent = texto;
    contador.hidden = texto === "";
    limparBusca.hidden = busca.value === "";
    for (const btn of raiz.querySelectorAll<HTMLButtonElement>(
      "[data-grupo-preset]",
    )) {
      btn.setAttribute(
        "aria-pressed",
        btn.dataset.grupoPreset === estado.grupo ? "true" : "false",
      );
    }
    const temas = raiz.querySelector<HTMLDetailsElement>(".presets-mapa-temas");
    if (temas) temas.open = temasPresetsAbertos(estado);
    faixa.innerHTML = htmlFaixaPresets(estado, obterAtivo(), presets);
    sincronizarAtivo();
  }

  function definirBusca(valor: string, focar: boolean): void {
    busca.value = valor;
    estado = { ...estado, busca: valor };
    renderizar();
    if (focar) busca.focus();
  }

  function limparTudo(): void {
    estado = { ...ESTADO_FILTRO_PRESETS_INICIAL };
    busca.value = "";
    renderizar();
  }

  busca.addEventListener("input", () => {
    estado = { ...estado, busca: busca.value };
    renderizar();
  });

  busca.addEventListener("keydown", (ev) => {
    const e = ev as KeyboardEvent;
    if (e.key !== "Escape" || e.ctrlKey || e.metaKey || e.altKey) return;
    // Esc: com texto, limpa a busca (mantém o foco); vazio, só tira o foco.
    e.preventDefault();
    e.stopPropagation();
    if (busca.value !== "") definirBusca("", false);
    else busca.blur();
  });

  raiz.addEventListener("click", (ev) => {
    const alvo = ev.target as Element | null;
    if (!alvo || typeof alvo.closest !== "function") return;
    // Clique no summary só abre/fecha o disclosure — não troca o grupo.
    if (alvo.closest("summary")) return;

    const grupoBtn = alvo.closest<HTMLButtonElement>("[data-grupo-preset]");
    if (grupoBtn && raiz.contains(grupoBtn)) {
      const id = grupoBtn.dataset.grupoPreset ?? "";
      if (!IDS_GRUPO.has(id)) return;
      estado = { ...estado, grupo: id as FiltroGrupoPresetMapa };
      renderizar();
      return;
    }

    const aleatorioBtn = alvo.closest<HTMLButtonElement>(
      "[data-presets-aleatorio]",
    );
    if (aleatorioBtn && raiz.contains(aleatorioBtn)) {
      if (!aleatorioBtn.disabled) sortear();
      return;
    }

    if (alvo.closest("[data-presets-busca-limpar]")) {
      definirBusca("", true);
      return;
    }

    if (alvo.closest("[data-presets-limpar-filtro]")) {
      limparTudo();
      // O botão some junto com o estado vazio: devolve o foco à busca.
      busca.focus();
    }
  });

  return {
    sincronizarAtivo,
    estado: () => ({ ...estado }),
  };
}
