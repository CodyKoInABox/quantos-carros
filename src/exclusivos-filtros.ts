/**
 * Ordenação na toolbar e limpeza de filtros da listagem `#/exclusivos`.
 * Helpers puros + HTML (sem DOM).
 * CSS: `exclusivos-moderno.css` + `exclusivos-filtros.css` +
 * `exclusivos-controles-moderno.css`.
 */

import { esc } from "./html";
import { formatarInteiro } from "./format";
import { ROTULO_IGNORAR_SEM_MODELO } from "./dados-mm";
import { REGIOES } from "./regiao-estado-base";
import {
  ESTADO_EXCLUSIVOS_PADRAO,
  LIMIAR_RARIDADE,
  ORDENS_EXCLUSIVOS,
  ORDEM_EXCLUSIVOS_PADRAO,
  ehCodigoIbgeMunicipio,
  nomePaisExclusivo,
  rotuloFaixaRaridadeExclusivos,
  type EstadoExclusivos,
  type EstadoOrdemExclusivos,
} from "./exclusivos";

import "./exclusivos-moderno.css";
import "./exclusivos-filtros.css";
import "./exclusivos-controles-moderno.css";

/** Ordenação difere do padrão (maior frota / veículos desc). */
export function ordemExclusivosDiferenteDoPadrao(
  ordem: EstadoOrdemExclusivos,
): boolean {
  const padrao = ORDEM_EXCLUSIVOS_PADRAO;
  return ordem.coluna !== padrao.coluna || ordem.crescente !== padrao.crescente;
}

/**
 * Filtros da listagem que justificam "Limpar filtros" (busca, geo, país,
 * raridade, raras, com_modelo ou ordenação ≠ padrão). Não inclui a aba
 * carros/motos nem a subcategoria de carros.
 */
export function temFiltrosListagemExclusivosAtivos(
  estado: EstadoExclusivos,
): boolean {
  return (
    estado.raras ||
    estado.comModelo ||
    estado.busca.trim() !== "" ||
    estado.pais.trim() !== "" ||
    estado.regiao.trim() !== "" ||
    estado.uf.trim() !== "" ||
    estado.cidade.trim() !== "" ||
    estado.faixaRaridade !== "todos" ||
    ordemExclusivosDiferenteDoPadrao(estado.ordem)
  );
}

/**
 * Reseta filtros/ordenação preservando a aba ativa (`categoria`:
 * carros/"todas" vs motos-exclusivas / subcategoria).
 */
export function limparFiltrosExclusivosPreservandoAba(
  estado: EstadoExclusivos,
): EstadoExclusivos {
  return {
    ...ESTADO_EXCLUSIVOS_PADRAO,
    categoria: estado.categoria,
    ordem: { ...ORDEM_EXCLUSIVOS_PADRAO },
  };
}

/** Rótulo curto da ordenação ativa (chips / aria). */
export function rotuloOrdemExclusivosAtiva(
  ordem: EstadoOrdemExclusivos,
): string {
  if (ordem.coluna === "veiculos" && ordem.crescente) {
    return "Mais raros primeiro";
  }
  const base =
    ORDENS_EXCLUSIVOS.find((o) => o.valor === ordem.coluna)?.rotulo ??
    "Ordenação";
  if (ordem.coluna === "marca" && ordem.crescente) return "Marca A–Z";
  if (ordem.coluna === "pais" && ordem.crescente) return "País A–Z";
  if (ordemExclusivosDiferenteDoPadrao(ordem)) {
    const dirPadrao =
      ORDENS_EXCLUSIVOS.find((o) => o.valor === ordem.coluna)?.crescente ??
      false;
    if (ordem.crescente !== dirPadrao) {
      return `${base} (${ordem.crescente ? "crescente" : "decrescente"})`;
    }
  }
  return base;
}

/** Opções do `<select>` compacto (inclui "Mais raros primeiro"). */
export function opcoesSelectOrdemExclusivos(
  ordem: EstadoOrdemExclusivos,
): string {
  const maisRaros =
    ordem.coluna === "veiculos" && ordem.crescente
      ? `<option value="__raros" selected>Mais raros primeiro</option>`
      : `<option value="__raros">Mais raros primeiro</option>`;
  const demais = ORDENS_EXCLUSIVOS.map((o) => {
    const rotulo =
      o.valor === "veiculos" && !o.crescente
        ? "Padrão"
        : o.valor === "marca"
          ? "Marca A–Z"
          : o.valor === "pais"
            ? "País A–Z"
            : o.rotulo;
    const sel =
      o.valor === ordem.coluna &&
      !(ordem.coluna === "veiculos" && ordem.crescente)
        ? " selected"
        : "";
    return `<option value="${o.valor}"${sel}>${esc(rotulo)}</option>`;
  }).join("");
  return maisRaros + demais;
}

/**
 * `<select>` compacto para a toolbar (fora do painel Filtros).
 * Label visível curto + `aria-label` descritivo.
 */
export function htmlSelectOrdemToolbarExclusivos(
  ordem: EstadoOrdemExclusivos,
): string {
  return (
    `<label class="exc-toolbar-ordem exc-ctrl-ordem" for="exc-ordem">` +
    `<span class="exc-toolbar-ordem-rotulo">Ordenar</span>` +
    `<select id="exc-ordem" class="exc-toolbar-ordem-sel" aria-label="Ordenar marcas">` +
    opcoesSelectOrdemExclusivos(ordem) +
    `</select></label>`
  );
}

/** Botão discreto "Limpar filtros" (`data-exc-limpar`). */
export function botaoLimparFiltrosExclusivos(
  rotulo: "Limpar filtro" | "Limpar filtros" = "Limpar filtros",
): string {
  return (
    `<button type="button" class="filtro-limpar exc-limpar-filtros exc-ctrl-limpar" ` +
    `data-exc-limpar>${esc(rotulo)}</button>`
  );
}

export type ChipFiltroExclusivos = { id: string; rotulo: string };

/**
 * Chips removíveis dos filtros ativos (busca, geo, país, raridade, raras,
 * com_modelo, ordenação ≠ padrão) + "Limpar filtros" quando há ao menos um.
 */
export function chipsFiltrosAtivosExclusivosHtml(
  estado: EstadoExclusivos,
  ctx: {
    nomeCidade: string | null;
    ufCidade: string | null;
    nomeRegiao: string | null;
  },
): string {
  const chips: ChipFiltroExclusivos[] = [];
  const busca = estado.busca.trim();
  if (busca) {
    chips.push({ id: "busca", rotulo: `Busca: “${busca}”` });
  }
  if (estado.cidade.trim()) {
    const nome = ctx.nomeCidade?.trim();
    const uf = ctx.ufCidade?.trim().toUpperCase();
    const rotulo =
      nome && uf
        ? `Cidade: ${nome} (${uf})`
        : nome
          ? `Cidade: ${nome}`
          : `Cidade: ${estado.cidade.trim()}`;
    chips.push({ id: "cidade", rotulo });
  }
  if (estado.uf.trim()) {
    chips.push({
      id: "uf",
      rotulo: `Estado: ${estado.uf.trim().toUpperCase()}`,
    });
  }
  if (estado.regiao.trim()) {
    const nome =
      ctx.nomeRegiao ??
      REGIOES.find((r) => r.slug === estado.regiao.trim().toLowerCase())
        ?.nome ??
      estado.regiao;
    chips.push({ id: "regiao", rotulo: `Região: ${nome}` });
  }
  if (estado.faixaRaridade !== "todos") {
    chips.push({
      id: "raridade",
      rotulo: rotuloFaixaRaridadeExclusivos(estado.faixaRaridade),
    });
  }
  if (estado.pais.trim()) {
    chips.push({
      id: "pais",
      rotulo: `País: ${nomePaisExclusivo(estado.pais) ?? estado.pais}`,
    });
  }
  if (estado.raras) {
    chips.push({
      id: "raras",
      rotulo: `Só raridades (< ${formatarInteiro(LIMIAR_RARIDADE)})`,
    });
  }
  if (estado.comModelo) {
    chips.push({
      id: "com_modelo",
      rotulo: ROTULO_IGNORAR_SEM_MODELO,
    });
  }
  if (ordemExclusivosDiferenteDoPadrao(estado.ordem)) {
    chips.push({
      id: "ordem",
      rotulo: `Ordem: ${rotuloOrdemExclusivosAtiva(estado.ordem)}`,
    });
  }
  if (!chips.length) return "";
  const limpar = botaoLimparFiltrosExclusivos(
    chips.length === 1 && chips[0]!.id === "busca"
      ? "Limpar filtro"
      : "Limpar filtros",
  );
  return (
    '<div class="exc-chips-ativos exc-ctrl-chips" role="list" aria-label="Filtros ativos">' +
    chips
      .map(
        (c) =>
          '<button type="button" class="exc-chip-filtro" role="listitem" data-exc-remover="' +
          esc(c.id) +
          '" aria-label="Remover filtro ' +
          esc(c.rotulo) +
          '">' +
          esc(c.rotulo) +
          ' <span aria-hidden="true">×</span></button>',
      )
      .join("") +
    limpar +
    "</div>"
  );
}

/** Contexto de rótulos a partir de `municipios` + REGIOES (para chips/SEO). */
export function ctxLugarExclusivosDeMunicipios(
  estado: EstadoExclusivos,
  municipios: Readonly<
    Record<string, { nome: string; uf: string } | undefined>
  >,
): {
  nomeCidade: string | null;
  ufCidade: string | null;
  nomeRegiao: string | null;
} {
  const cidade = estado.cidade.trim();
  let nomeCidade: string | null = null;
  let ufCidade: string | null = null;
  if (cidade && ehCodigoIbgeMunicipio(cidade)) {
    const m = municipios[cidade];
    if (m) {
      nomeCidade = m.nome;
      ufCidade = m.uf;
    }
  } else if (cidade) {
    nomeCidade = cidade;
  }
  const nomeRegiao =
    REGIOES.find((r) => r.slug === estado.regiao.trim().toLowerCase())?.nome ??
    null;
  return { nomeCidade, ufCidade, nomeRegiao };
}
