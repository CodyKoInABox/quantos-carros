/**
 * Mini-mapa interativo das 27 UFs do Brasil (cartograma em grade).
 * Sem dependências externas — HTML + CSS; clique filtra cidades por UF.
 * Estilos isolados em `./cartograma-ui.css` + polimento em
 * `./cartograma-moderno.css` e `./uf-blocos-moderno.css`
 * (não misturar com style.css).
 */

import "./cartograma-ui.css";
import "./cartograma-moderno.css";
import "./uf-blocos-moderno.css";
import { formatarCompacto, formatarInteiro, formatarPct } from "./format";
import { esc } from "./html";
import { hashCompararMM } from "./comparar-mm-rotas";

/** Quantidade de degraus de intensidade (1…N) além do neutro (0). */
export const NIVEIS_INTENSIDADE_UF = 6;

/** Nomes oficiais das 27 UFs (pt-BR). */
export const NOMES_UF: Readonly<Record<string, string>> = {
  AC: "Acre",
  AL: "Alagoas",
  AM: "Amazonas",
  AP: "Amapá",
  BA: "Bahia",
  CE: "Ceará",
  DF: "Distrito Federal",
  ES: "Espírito Santo",
  GO: "Goiás",
  MA: "Maranhão",
  MG: "Minas Gerais",
  MS: "Mato Grosso do Sul",
  MT: "Mato Grosso",
  PA: "Pará",
  PB: "Paraíba",
  PE: "Pernambuco",
  PI: "Piauí",
  PR: "Paraná",
  RJ: "Rio de Janeiro",
  RN: "Rio Grande do Norte",
  RO: "Rondônia",
  RR: "Roraima",
  RS: "Rio Grande do Sul",
  SC: "Santa Catarina",
  SE: "Sergipe",
  SP: "São Paulo",
  TO: "Tocantins",
};

/**
 * Grade geográfica aproximada (Norte→Sul, Oeste→Leste).
 * `col`/`row` começam em 1; sem sobreposição.
 */
export interface CelulaUfCartograma {
  uf: string;
  nome: string;
  col: number;
  row: number;
}

/**
 * Posições fixas das 27 UFs. Layout inspirado no mapa do Brasil
 * (RR/AP no topo; Sul na base; Sudeste a leste do Centro-Oeste).
 */
export const GRADE_UF_CARTOGRAMA: readonly CelulaUfCartograma[] = [
  { uf: "RR", nome: NOMES_UF.RR!, col: 3, row: 1 },
  { uf: "AP", nome: NOMES_UF.AP!, col: 6, row: 1 },
  { uf: "AC", nome: NOMES_UF.AC!, col: 2, row: 2 },
  { uf: "AM", nome: NOMES_UF.AM!, col: 3, row: 2 },
  { uf: "PA", nome: NOMES_UF.PA!, col: 4, row: 2 },
  { uf: "MA", nome: NOMES_UF.MA!, col: 5, row: 2 },
  { uf: "CE", nome: NOMES_UF.CE!, col: 6, row: 2 },
  { uf: "RN", nome: NOMES_UF.RN!, col: 7, row: 2 },
  { uf: "RO", nome: NOMES_UF.RO!, col: 3, row: 3 },
  { uf: "TO", nome: NOMES_UF.TO!, col: 4, row: 3 },
  { uf: "PI", nome: NOMES_UF.PI!, col: 5, row: 3 },
  { uf: "PE", nome: NOMES_UF.PE!, col: 6, row: 3 },
  { uf: "PB", nome: NOMES_UF.PB!, col: 7, row: 3 },
  { uf: "MT", nome: NOMES_UF.MT!, col: 4, row: 4 },
  { uf: "BA", nome: NOMES_UF.BA!, col: 5, row: 4 },
  { uf: "SE", nome: NOMES_UF.SE!, col: 6, row: 4 },
  { uf: "AL", nome: NOMES_UF.AL!, col: 7, row: 4 },
  { uf: "MS", nome: NOMES_UF.MS!, col: 3, row: 5 },
  { uf: "GO", nome: NOMES_UF.GO!, col: 4, row: 5 },
  { uf: "DF", nome: NOMES_UF.DF!, col: 5, row: 5 },
  { uf: "MG", nome: NOMES_UF.MG!, col: 6, row: 5 },
  { uf: "ES", nome: NOMES_UF.ES!, col: 7, row: 5 },
  { uf: "SP", nome: NOMES_UF.SP!, col: 4, row: 6 },
  { uf: "RJ", nome: NOMES_UF.RJ!, col: 6, row: 6 },
  { uf: "PR", nome: NOMES_UF.PR!, col: 3, row: 7 },
  { uf: "SC", nome: NOMES_UF.SC!, col: 4, row: 7 },
  { uf: "RS", nome: NOMES_UF.RS!, col: 3, row: 8 },
] as const;

export const UFS_CARTOGRAMA: readonly string[] = GRADE_UF_CARTOGRAMA.map(
  (c) => c.uf,
);

const SET_UFS = new Set(UFS_CARTOGRAMA);

export function nomeUfCartograma(
  uf: string,
  nomes?: Readonly<Record<string, string>>,
): string {
  const u = uf.trim().toUpperCase();
  return nomes?.[u] ?? NOMES_UF[u] ?? u;
}

/** Normaliza mapa UF→qtd (só UFs válidas; qtd finita ≥ 0). */
export function normalizarTotaisPorUf(
  totais: Readonly<Record<string, number>> | ReadonlyMap<string, number>,
): Map<string, number> {
  const out = new Map<string, number>();
  const entradas =
    totais instanceof Map ? totais.entries() : Object.entries(totais);
  for (const [bruto, qtd] of entradas) {
    const uf = String(bruto).trim().toUpperCase();
    if (!SET_UFS.has(uf)) continue;
    if (!Number.isFinite(qtd) || qtd < 0) continue;
    out.set(uf, (out.get(uf) ?? 0) + qtd);
  }
  return out;
}

/**
 * Nível 0 = sem unidades (neutro); 1…{@link NIVEIS_INTENSIDADE_UF}
 * escala linear pelo máximo nacional do modelo.
 */
export function nivelIntensidadeUf(qtd: number, maxQtd: number): number {
  if (!(qtd > 0) || !(maxQtd > 0)) return 0;
  if (qtd >= maxQtd) return NIVEIS_INTENSIDADE_UF;
  const raw = (qtd / maxQtd) * NIVEIS_INTENSIDADE_UF;
  return Math.max(1, Math.min(NIVEIS_INTENSIDADE_UF, Math.ceil(raw)));
}

export function maxTotaisUf(totais: ReadonlyMap<string, number>): number {
  let max = 0;
  for (const q of totais.values()) if (q > max) max = q;
  return max;
}

export function totalNacionalUf(totais: ReadonlyMap<string, number>): number {
  let s = 0;
  for (const q of totais.values()) s += q;
  return s;
}

/** Participação da UF no total nacional (0–1); 0 se total ≤ 0. */
export function pctUfNoTotal(qtd: number, totalNacional: number): number {
  if (!(totalNacional > 0) || !Number.isFinite(qtd) || qtd < 0) return 0;
  return qtd / totalNacional;
}

/**
 * Participação da UF no total nacional em pt-BR (1 casa).
 * Delega a `formatarPct` (piso `< 0,1%` para fatias positivas minúsculas).
 */
export function formatarPctUfCartograma(
  qtd: number,
  totalNacional: number,
): string {
  return formatarPct(pctUfNoTotal(qtd, totalNacional) * 100, 1);
}

/** Texto curto para status / legenda ao vivo. */
export function formatarResumoUfCartograma(opts: {
  uf: string;
  qtd: number;
  totalNacional: number;
  nome?: string;
}): string {
  const nome = opts.nome ?? nomeUfCartograma(opts.uf);
  const qtdTxt = formatarInteiro(opts.qtd);
  const pctTxt = formatarPctUfCartograma(opts.qtd, opts.totalNacional);
  const unidade = opts.qtd === 1 ? "unidade" : "unidades";
  return `${nome} (${opts.uf}): ${qtdTxt} ${unidade} · ${pctTxt} do total nacional`;
}

/** Texto padrão: clique filtra a lista de cidades. */
export const ACAO_FILTRO_CIDADES_UF = "Clique para filtrar cidades desta UF.";
/** Texto padrão: clique filtra o local da pesquisa. */
export const ACAO_FILTRO_PESQUISA_UF =
  "Clique para filtrar a pesquisa neste estado.";
/** Status inicial padrão (sem UF selecionada). */
export const STATUS_SEM_FILTRO_CIDADES_UF =
  "Toque numa UF com unidades para filtrar a lista de cidades.";
/** Status inicial na pesquisa avançada. */
export const STATUS_SEM_FILTRO_PESQUISA_UF =
  "Toque numa UF com unidades para filtrar a pesquisa por aquele estado. Toque de novo ou em “Todas as UFs” para voltar ao Brasil.";

/** `aria-label` completo do botão da UF. */
export function ariaLabelUfCartograma(opts: {
  uf: string;
  qtd: number;
  totalNacional: number;
  selecionada: boolean;
  nome?: string;
  /** Frase de ação no aria (pt-BR). */
  acaoFiltro?: string;
  /** Texto quando qtd = 0. */
  semUnidades?: string;
}): string {
  const base = formatarResumoUfCartograma(opts);
  if (opts.qtd <= 0)
    return `${base}. ${opts.semUnidades ?? "Sem unidades neste recorte."}`;
  if (opts.selecionada)
    return `${base}. Filtro ativo — clique de novo para limpar.`;
  return `${base}. ${opts.acaoFiltro ?? ACAO_FILTRO_CIDADES_UF}`;
}

export interface OpcoesHtmlCartogramaUf {
  /** Totais por UF do modelo. */
  totais: Readonly<Record<string, number>> | ReadonlyMap<string, number>;
  /** UF selecionada (filtro ativo) ou `""`. */
  ufSelecionada?: string;
  /** Nomes opcionais (ex.: `dados.meta.ufs`). */
  nomes?: Readonly<Record<string, string>>;
  /** Prefixo de id para labels (evita colisão com vários cartogramas). */
  idPrefixo?: string;
  /** Título da seção (pt-BR). */
  titulo?: string;
  /** Aria-label do grupo. */
  ariaLabel?: string;
  /** Status sem filtro (pt-BR). */
  statusSemFiltro?: string;
  /** Frase de ação no aria dos botões. */
  acaoFiltro?: string;
  /** Texto aria quando a UF não tem unidades. */
  semUnidades?: string;
}

/** Href da ficha territorial de uma UF (`#/estado/:uf`). */
export function hrefEstadoUfCartograma(uf: string): string {
  const u = uf.trim().toUpperCase();
  return SET_UFS.has(u) ? `#/estado/${u}` : "#/brasil";
}

/** HTML estático do cartograma (sem listeners). */
export function htmlCartogramaUf(opts: OpcoesHtmlCartogramaUf): string {
  const totais = normalizarTotaisPorUf(opts.totais);
  const max = maxTotaisUf(totais);
  const minPositivo = minTotaisUfPositivo(totais);
  const totalNac = totalNacionalUf(totais);
  const sel = (opts.ufSelecionada ?? "").trim().toUpperCase();
  const id = opts.idPrefixo?.trim() || "cartouf";
  const titulo = opts.titulo ?? "Concentração por UF";
  const aria =
    opts.ariaLabel ?? "Cartograma das 27 UFs do Brasil por quantidade";
  const statusSemFiltro = opts.statusSemFiltro ?? STATUS_SEM_FILTRO_CIDADES_UF;
  const acaoFiltro = opts.acaoFiltro ?? ACAO_FILTRO_CIDADES_UF;
  const semUnidades = opts.semUnidades ?? "Sem unidades neste recorte.";

  const cells = GRADE_UF_CARTOGRAMA.map((c) => {
    const qtd = totais.get(c.uf) ?? 0;
    const nivel = nivelIntensidadeUf(qtd, max);
    const nome = nomeUfCartograma(c.uf, opts.nomes);
    const selecionada = sel === c.uf;
    const disabled = qtd <= 0;
    const ariaBtn = ariaLabelUfCartograma({
      uf: c.uf,
      qtd,
      totalNacional: totalNac,
      selecionada,
      nome,
      acaoFiltro,
      semUnidades,
    });
    const title = formatarResumoUfCartograma({
      uf: c.uf,
      qtd,
      totalNacional: totalNac,
      nome,
    });
    const valorTxt = qtd > 0 ? formatarCompacto(qtd) : "—";
    const cls = [
      "cartouf-uf",
      `cartouf-uf--n${nivel}`,
      selecionada ? "cartouf-uf--sel" : "",
      disabled ? "cartouf-uf--vazio" : "",
    ]
      .filter(Boolean)
      .join(" ");
    return (
      `<button type="button" class="${cls}" ` +
      `style="grid-column:${c.col};grid-row:${c.row}" ` +
      `data-cartouf-uf="${esc(c.uf)}" ` +
      `data-cartouf-qtd="${qtd}" ` +
      `data-cartouf-nivel="${nivel}" ` +
      `data-cartouf-href="${esc(hrefEstadoUfCartograma(c.uf))}" ` +
      (disabled ? "disabled " : "") +
      `aria-pressed="${selecionada ? "true" : "false"}" ` +
      (selecionada ? 'aria-current="true" ' : "") +
      `aria-label="${esc(ariaBtn)}" ` +
      `title="${esc(title)}">` +
      `<span class="cartouf-sigla" aria-hidden="true">${esc(c.uf)}</span>` +
      `<span class="cartouf-valor" aria-hidden="true">${esc(valorTxt)}</span>` +
      `</button>`
    );
  }).join("");

  const minTxt = formatarCompacto(minPositivo > 0 ? minPositivo : 0);
  const maxTxt = formatarCompacto(max);
  const legendaAria =
    max > 0
      ? `Escala de intensidade: de ${minTxt} a ${maxTxt} unidades`
      : "Escala de intensidade: sem unidades";

  const status =
    sel && (totais.get(sel) ?? 0) > 0
      ? formatarResumoUfCartograma({
          uf: sel,
          qtd: totais.get(sel)!,
          totalNacional: totalNac,
          nome: nomeUfCartograma(sel, opts.nomes),
        })
      : totalNac > 0
        ? `${statusSemFiltro.replace(/\s*$/, "")} Total: ${formatarInteiro(totalNac)}.`
        : "Sem unidades registradas nas UFs.";

  const verEstadoHref = sel ? hrefEstadoUfCartograma(sel) : "#/brasil";
  const verEstadoRotulo = sel ? `Ver ${sel}` : "Ver estado";

  return (
    `<section class="cartouf" data-cartouf data-cartouf-sel="${esc(sel)}" ` +
    `data-cartouf-status-vazio="${esc(statusSemFiltro)}" ` +
    `data-cartouf-acao="${esc(acaoFiltro)}" ` +
    `data-cartouf-sem-unidades="${esc(semUnidades)}" ` +
    `aria-label="${esc(aria)}">` +
    `<div class="cartouf-cabeca">` +
    `<h6 class="cartouf-titulo" id="${esc(id)}-titulo">${esc(titulo)}</h6>` +
    `<div class="cartouf-acoes">` +
    `<a class="cartouf-ver-estado" data-cartouf-ver-estado ` +
    `href="${esc(verEstadoHref)}"` +
    `${sel ? "" : " hidden"}>${esc(verEstadoRotulo)}</a>` +
    `<button type="button" class="filtro-limpar cartouf-todas" data-cartouf-todas` +
    `${sel ? "" : " hidden"}>Todas as UFs</button>` +
    `</div>` +
    `</div>` +
    `<div class="cartouf-grade" role="group" aria-labelledby="${esc(id)}-titulo">` +
    cells +
    `</div>` +
    `<div class="cartouf-meta">` +
    `<div class="cartouf-legenda" aria-label="${esc(legendaAria)}">` +
    `<span class="cartouf-legenda-rotulo">${esc(minTxt)}</span>` +
    `<span class="cartouf-legenda-barra" aria-hidden="true"></span>` +
    `<span class="cartouf-legenda-rotulo">${esc(maxTxt)}</span>` +
    `</div>` +
    `<p class="cartouf-status nota" data-cartouf-status aria-live="polite">${esc(status)}</p>` +
    `</div>` +
    `</section>`
  );
}

/** Menor total estritamente positivo entre as UFs (0 se nenhuma). */
export function minTotaisUfPositivo(
  totais: ReadonlyMap<string, number>,
): number {
  let min = Infinity;
  for (const q of totais.values()) {
    if (q > 0 && q < min) min = q;
  }
  return Number.isFinite(min) ? min : 0;
}

/**
 * Monta totais por UF a partir de cidades `{ uf, qtd|total }`.
 */
export function totaisPorUfDeCidades(
  cidades: readonly { uf: string; qtd?: number; total?: number }[],
): Map<string, number> {
  const out = new Map<string, number>();
  for (const c of cidades) {
    const uf = c.uf.trim().toUpperCase();
    if (!SET_UFS.has(uf)) continue;
    const q = c.qtd ?? c.total ?? 0;
    if (!Number.isFinite(q) || q < 0) continue;
    out.set(uf, (out.get(uf) ?? 0) + q);
  }
  return out;
}

/**
 * Opções do `<select>` de UF sincronizado com o cartograma.
 * Inclui "Todas as UFs" e só UFs com unidades (ou a selecionada).
 */
export function htmlOpcoesFiltroUfCartograma(opts: {
  totais: ReadonlyMap<string, number>;
  selecionada?: string;
  nomes?: Readonly<Record<string, string>>;
}): string {
  const sel = (opts.selecionada ?? "").trim().toUpperCase();
  const ufs = UFS_CARTOGRAMA.filter(
    (u) => (opts.totais.get(u) ?? 0) > 0 || u === sel,
  );
  return (
    `<option value="">Todas as UFs</option>` +
    ufs
      .map((u) => {
        const nome = nomeUfCartograma(u, opts.nomes);
        const qtd = opts.totais.get(u) ?? 0;
        const rotulo =
          qtd > 0
            ? `${nome} (${u}) — ${formatarInteiro(qtd)}`
            : `${nome} (${u})`;
        return `<option value="${esc(u)}"${u === sel ? " selected" : ""}>${esc(rotulo)}</option>`;
      })
      .join("")
  );
}

/**
 * Link "Duelar com outro modelo" → `#/comparar/modelos?itens=marca/modelo`.
 * Retorna `""` se a chave for inválida ou for "Sem modelo informado".
 */
export function htmlAtalhoDuelarModelo(opts: {
  marcaSlug: string;
  modeloSlug: string;
  /** Nome exibido (só para aria); não entra na URL. */
  modeloNome?: string;
}): string {
  const marca = opts.marcaSlug.trim().toLowerCase();
  const modelo = opts.modeloSlug.trim().toLowerCase();
  if (!marca || !modelo) return "";
  if (modelo === "sem-modelo-informado" || modelo === "sem-modelo") return "";
  const nome = (opts.modeloNome ?? "").trim().toLowerCase();
  if (nome === "sem modelo informado") return "";
  const href = hashCompararMM("modelos", [`${marca}/${modelo}`]);
  if (!href.includes("itens=")) return "";
  if (href.toLowerCase().includes("sem-modelo")) return "";
  return (
    `<a class="preset-chip cartouf-duelo" href="${esc(href)}" ` +
    `data-cartouf-duelo ` +
    `aria-label="Duelar com outro modelo no comparador">` +
    `Duelar com outro modelo</a>`
  );
}

export interface ControleCartogramaUf {
  /** UF filtrada atual (`""` = todas). */
  ufSelecionada: () => string;
  /** Define filtro e atualiza UI (sem disparar callback se `silencioso`). */
  setUf: (uf: string, silencioso?: boolean) => void;
  destruir: () => void;
}

/**
 * Liga cliques do cartograma. `onFiltro(uf)` recebe `""` ao limpar
 * ou a sigla ao (des)ativar — toggle na mesma UF limpa o filtro.
 */
export function ligarCartogramaUf(
  raiz: HTMLElement,
  opts: {
    onFiltro: (uf: string) => void;
    ufInicial?: string;
    statusSemFiltro?: string;
    acaoFiltro?: string;
    semUnidades?: string;
  },
): ControleCartogramaUf {
  const root = raiz.matches?.("[data-cartouf]")
    ? raiz
    : (raiz.querySelector<HTMLElement>("[data-cartouf]") ?? raiz);

  let sel = (opts.ufInicial ?? root.getAttribute("data-cartouf-sel") ?? "")
    .trim()
    .toUpperCase();

  const statusSemFiltro =
    opts.statusSemFiltro ??
    root.getAttribute("data-cartouf-status-vazio") ??
    STATUS_SEM_FILTRO_CIDADES_UF;
  const acaoFiltro =
    opts.acaoFiltro ??
    root.getAttribute("data-cartouf-acao") ??
    ACAO_FILTRO_CIDADES_UF;
  const semUnidades =
    opts.semUnidades ??
    root.getAttribute("data-cartouf-sem-unidades") ??
    "Sem unidades neste recorte.";

  const statusEl = root.querySelector<HTMLElement>("[data-cartouf-status]");
  const btnTodas = root.querySelector<HTMLButtonElement>(
    "[data-cartouf-todas]",
  );
  const linkEstado = root.querySelector<HTMLAnchorElement>(
    "[data-cartouf-ver-estado]",
  );

  const pintar = () => {
    root.setAttribute("data-cartouf-sel", sel);
    if (btnTodas) btnTodas.hidden = !sel;
    if (linkEstado) {
      linkEstado.hidden = !sel;
      if (sel) {
        linkEstado.href = hrefEstadoUfCartograma(sel);
        linkEstado.textContent = `Ver ${sel}`;
        linkEstado.setAttribute(
          "aria-label",
          `Abrir ficha de ${nomeUfCartograma(sel)} (${sel})`,
        );
      }
    }
    const totalNac = [...root.querySelectorAll("[data-cartouf-uf]")].reduce(
      (a, el) => a + Number(el.getAttribute("data-cartouf-qtd") ?? 0),
      0,
    );
    for (const btn of root.querySelectorAll<HTMLButtonElement>(
      "[data-cartouf-uf]",
    )) {
      const uf = btn.getAttribute("data-cartouf-uf") ?? "";
      const on = Boolean(sel && uf === sel);
      btn.classList.toggle("cartouf-uf--sel", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
      if (on) btn.setAttribute("aria-current", "true");
      else btn.removeAttribute("aria-current");
      const qtd = Number(btn.getAttribute("data-cartouf-qtd") ?? "0");
      const nome = nomeUfCartograma(uf);
      btn.setAttribute(
        "aria-label",
        ariaLabelUfCartograma({
          uf,
          qtd,
          totalNacional: totalNac,
          selecionada: on,
          nome,
          acaoFiltro,
          semUnidades,
        }),
      );
    }
    if (statusEl) {
      if (sel) {
        const btn = root.querySelector<HTMLElement>(
          `[data-cartouf-uf="${sel}"]`,
        );
        const qtd = Number(btn?.getAttribute("data-cartouf-qtd") ?? "0");
        statusEl.textContent = formatarResumoUfCartograma({
          uf: sel,
          qtd,
          totalNacional: totalNac,
          nome: nomeUfCartograma(sel),
        });
      } else {
        statusEl.textContent = statusSemFiltro;
      }
    }
  };

  const setUf = (bruto: string, silencioso = false) => {
    const u = bruto.trim().toUpperCase();
    const prox = u && SET_UFS.has(u) ? u : "";
    if (prox === sel) {
      pintar();
      return;
    }
    sel = prox;
    pintar();
    if (!silencioso) opts.onFiltro(sel);
  };

  const onClick = (ev: Event) => {
    const t = ev.target as Element | null;
    if (t?.closest?.("[data-cartouf-todas]")) {
      setUf("");
      return;
    }
    const btn = t?.closest?.("[data-cartouf-uf]") as HTMLButtonElement | null;
    if (!btn || !root.contains(btn) || btn.disabled) return;
    const uf = (btn.getAttribute("data-cartouf-uf") ?? "").toUpperCase();
    if (!uf) return;
    // Toggle: mesma UF de novo limpa o filtro.
    setUf(sel === uf ? "" : uf);
  };

  root.addEventListener("click", onClick);
  pintar();

  return {
    ufSelecionada: () => sel,
    setUf,
    destruir: () => root.removeEventListener("click", onClick),
  };
}
