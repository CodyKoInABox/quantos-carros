/**
 * Palette de busca global (Ctrl+K / Cmd+K): dialog nativo acessível.
 * Carregada sob demanda — fora do chunk inicial.
 */

import "./busca-global-ui.css";
import "./busca-global-moderno.css";
import "./sobre-busca-moderno.css";

import type { ItemBusca } from "./busca";
import {
  adicionarRecenteGlobal,
  buscarGlobal,
  DICA_VAZIO_BUSCA_GLOBAL,
  ehDescricaoAtalhoBuscaGlobal,
  hrefMunicipio,
  hrefsFavoritos,
  interpretarTeclaBuscaGlobal,
  itensPainelVazioLimpo,
  limparRecentesGlobal,
  marcaOuModeloValidoParaBuscaGlobal,
  PLACEHOLDER_BUSCA_GLOBAL,
  preencherComDestaque,
  rotuloCategoriaBuscaGlobal,
  type CategoriaBuscaGlobal,
  type ContextoBuscaGlobal,
  type ItemBuscaGlobal,
} from "./busca-global-motor";
import type { MunicipioFeature, Municipios } from "./dados";
import { removerFavorito } from "./favoritos";
import { esc } from "./html";
import { alternarTema } from "./tema";

const ID_TITULO = "busca-global-titulo";
const ID_INPUT = "busca-global-input";
const ID_LISTA = "busca-global-lista";
const ATTR_MINHA_CIDADE = "data-busca-global-minha-cidade";
const ATTR_LIMPAR = "data-busca-global-limpar-campo";

export interface DialogoBuscaGlobal extends HTMLElement {
  open: boolean;
  showModal(): void;
  close(): void;
}

export interface OpcoesBuscaGlobal {
  municipios: Municipios;
  ufs: Record<string, string>;
  tipos?: readonly { coluna: string; rotulo: string }[];
  /** Carrega marcas sob demanda (mm/indice.json → criarIndiceVeiculos). */
  carregarMarcas?: () => Promise<ItemBusca[]>;
  /** Malha municipal para "Usar minha localização" (lazy). */
  carregarMalha?: () => Promise<MunicipioFeature>;
  /** Navegação (testes podem injetar). */
  irPara?: (href: string) => void;
  /** Alterna tema claro/escuro (ação rápida; padrão: módulo tema). */
  alternarTema?: () => void;
}

export interface ControleBuscaGlobal {
  aberta(): boolean;
  abrir(): void;
  fechar(): void;
}

/** Markup do dialog (sem listeners). */
export function markupBuscaGlobal(): string {
  return (
    `<dialog class="busca-global busca-global-moderna" aria-labelledby="${ID_TITULO}" closedby="any">` +
    `<div class="busca-global-caixa">` +
    `<div class="busca-global-cabecalho">` +
    `<h2 id="${ID_TITULO}" class="busca-global-visually-hidden">Busca global</h2>` +
    `<div class="busca-global-campo">` +
    `<svg class="busca-global-lupa" viewBox="0 0 24 24" width="20" height="20" fill="none" ` +
    `stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">` +
    `<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>` +
    `<input type="search" id="${ID_INPUT}" class="busca-global-input" ` +
    `placeholder="${PLACEHOLDER_BUSCA_GLOBAL}" autocomplete="off" ` +
    `autocapitalize="off" spellcheck="false" enterkeyhint="go" ` +
    `role="combobox" aria-autocomplete="list" aria-expanded="true" ` +
    `aria-controls="${ID_LISTA}" aria-haspopup="listbox" />` +
    `<button type="button" class="busca-global-limpar" ${ATTR_LIMPAR} ` +
    `hidden aria-label="Limpar busca" title="Limpar">×</button>` +
    `</div>` +
    `<kbd class="busca-global-esc" title="Fechar">Esc</kbd>` +
    `</div>` +
    `<div id="${ID_LISTA}" class="busca-global-lista" role="listbox" ` +
    `aria-label="Resultados da busca"></div>` +
    `<footer class="busca-global-rodape" aria-hidden="true">` +
    `<span><kbd>↑</kbd><kbd>↓</kbd> navegar</span>` +
    `<span class="busca-global-rodape-sep">·</span>` +
    `<span><kbd>Enter</kbd> abrir</span>` +
    `<span class="busca-global-rodape-sep">·</span>` +
    `<span><kbd>Esc</kbd> fechar</span>` +
    `</footer>` +
    `</div></dialog>`
  );
}

function idOpcao(i: number): string {
  return `busca-global-opcao-${i}`;
}

function markupAcaoMinhaLocalizacao(mostrar: boolean): string {
  if (!mostrar) return "";
  return (
    `<div class="busca-global-acao-geo" role="presentation">` +
    `<button type="button" class="busca-global-minha-cidade" ${ATTR_MINHA_CIDADE} ` +
    `title="Usar a localização do aparelho para abrir o município mais próximo (só no navegador)">` +
    `Usar minha localização</button>` +
    `</div>`
  );
}

/** Markup do estado sem resultados (com dica útil de normalização). */
export function markupVazioBuscaGlobal(consulta = ""): string {
  const q = consulta.trim();
  const titulo = q ? `Nenhum resultado para “${esc(q)}”` : "Nenhum resultado";
  return (
    `<p class="busca-global-vazio" role="status">` +
    `<span class="busca-global-vazio-titulo">${titulo}</span>` +
    `<span class="busca-global-vazio-dica">${esc(DICA_VAZIO_BUSCA_GLOBAL)}</span>` +
    `</p>`
  );
}

/**
 * Agrupa itens da mesma categoria de forma estável: preserva a ordem da
 * primeira aparição de cada categoria e a ordem relativa dentro do grupo.
 * Idempotente — necessário para cabeçalhos sem repetição e índices alinhados
 * à navegação por teclado.
 */
export function agruparItensBuscaGlobal(
  itens: readonly ItemBuscaGlobal[],
): ItemBuscaGlobal[] {
  if (itens.length <= 1) return [...itens];
  const ordemCats: CategoriaBuscaGlobal[] = [];
  const porCat = new Map<CategoriaBuscaGlobal, ItemBuscaGlobal[]>();
  for (const it of itens) {
    const lista = porCat.get(it.categoria);
    if (lista) {
      lista.push(it);
    } else {
      ordemCats.push(it.categoria);
      porCat.set(it.categoria, [it]);
    }
  }
  const out: ItemBuscaGlobal[] = [];
  for (const cat of ordemCats) {
    out.push(...(porCat.get(cat) ?? []));
  }
  return out;
}

/** Markup da lista (grupos + opções) — exportado para testes do estado vazio. */
export function markupItensBuscaGlobal(
  itens: ItemBuscaGlobal[],
  ativo: number,
  extras?: {
    mostrarLimparRecentes?: boolean;
    hrefsFavoritos?: ReadonlySet<string>;
    mostrarMinhaLocalizacao?: boolean;
    consulta?: string;
  },
): string {
  const acaoGeo = markupAcaoMinhaLocalizacao(!!extras?.mostrarMinhaLocalizacao);
  const agrupados = agruparItensBuscaGlobal(itens);
  if (!agrupados.length) {
    return acaoGeo + markupVazioBuscaGlobal(extras?.consulta ?? "");
  }
  const favHrefs = extras?.hrefsFavoritos;
  let html = acaoGeo;
  let catAtual: CategoriaBuscaGlobal | null = null;
  agrupados.forEach((it, i) => {
    if (it.categoria !== catAtual) {
      catAtual = it.categoria;
      const limpar =
        catAtual === "recente" && extras?.mostrarLimparRecentes
          ? `<button type="button" class="busca-global-limpar-recentes" data-busca-global-limpar>` +
            `Limpar recentes</button>`
          : "";
      html +=
        `<div class="busca-global-grupo" role="presentation">` +
        `<div class="busca-global-grupo-cab">` +
        `<span class="busca-global-grupo-titulo">${esc(rotuloCategoriaBuscaGlobal(catAtual))}</span>` +
        limpar +
        `</div>`;
    }
    const selected = i === ativo ? "true" : "false";
    const ehFav = it.categoria === "favorito";
    const descLinha = ehDescricaoAtalhoBuscaGlobal(it);
    const marcado =
      !ehFav && favHrefs && favHrefs.has(it.href)
        ? `<span class="busca-global-item-estrela" aria-hidden="true" title="Nos favoritos">★</span>`
        : "";
    const remover = ehFav
      ? `<button type="button" class="busca-global-remover-fav" ` +
        `data-busca-global-remover-fav="${esc(it.id)}" ` +
        `aria-label="Remover ${esc(it.titulo)} dos favoritos" title="Remover dos favoritos">×</button>`
      : "";
    const titulo =
      `<span class="busca-global-item-titulo">` +
      `<span data-busca-titulo>${esc(it.titulo)}</span>` +
      marcado +
      `</span>`;
    const corpo = descLinha
      ? `<span class="busca-global-item-corpo">` +
        titulo +
        `<span class="busca-global-item-desc">${esc(it.detalhe)}</span>` +
        `</span>`
      : titulo;
    const lado =
      !descLinha && (it.detalhe || remover)
        ? `<span class="busca-global-item-lado">` +
          (it.detalhe
            ? `<span class="busca-global-item-detalhe" data-busca-badge>${esc(it.detalhe)}</span>`
            : "") +
          remover +
          `</span>`
        : remover
          ? `<span class="busca-global-item-lado">${remover}</span>`
          : "";
    html +=
      `<div role="option" id="${idOpcao(i)}" class="busca-global-item` +
      (descLinha ? " busca-global-item--desc" : "") +
      (i === ativo ? " is-ativo" : "") +
      `" data-indice="${i}" aria-selected="${selected}">` +
      corpo +
      lado +
      `</div>`;
    const prox = agrupados[i + 1];
    if (!prox || prox.categoria !== catAtual) html += `</div>`;
  });
  return html;
}

/**
 * Monta (ou reaproveita) o dialog de busca global e liga teclado, clique e
 * restauração de foco.
 */
export function criarBuscaGlobal(
  doc: Document,
  raiz: HTMLElement,
  opcoes: OpcoesBuscaGlobal,
): ControleBuscaGlobal | null {
  let dialog = raiz.querySelector<DialogoBuscaGlobal>("dialog.busca-global");
  if (!dialog) {
    const wrap = doc.createElement("div");
    wrap.innerHTML = markupBuscaGlobal();
    dialog = wrap.querySelector("dialog") as DialogoBuscaGlobal | null;
    if (dialog) raiz.appendChild(dialog);
  }
  if (!dialog) return null;
  const d = dialog;

  const input = d.querySelector<HTMLInputElement>("#" + ID_INPUT);
  const lista = d.querySelector<HTMLElement>("#" + ID_LISTA);
  const botaoLimpar = d.querySelector<HTMLButtonElement>(`[${ATTR_LIMPAR}]`);
  if (!input || !lista) return null;

  const irPara =
    opcoes.irPara ??
    ((href: string) => {
      window.location.hash = href;
    });
  const aoAlternarTema = opcoes.alternarTema ?? alternarTema;

  let marcas: ItemBusca[] | undefined;
  let carregandoMarcas: Promise<void> | null = null;
  let itens: ItemBuscaGlobal[] = [];
  let ativo = -1;
  let focoAnterior: HTMLElement | null = null;
  let localizando = false;
  const temGeo = typeof navigator !== "undefined" && "geolocation" in navigator;
  const podeMinhaLocalizacao = temGeo && !!opcoes.carregarMalha;

  const ctx = (): ContextoBuscaGlobal => ({
    municipios: opcoes.municipios,
    ufs: opcoes.ufs,
    tipos: opcoes.tipos,
    marcas,
  });

  const garantirMarcas = () => {
    if (marcas || !opcoes.carregarMarcas) return;
    if (carregandoMarcas) return;
    carregandoMarcas = opcoes
      .carregarMarcas()
      .then((m) => {
        // Aceita marcas e modelos válidos (nunca "Sem modelo informado").
        marcas = m.filter(marcaOuModeloValidoParaBuscaGlobal);
      })
      .catch(() => {
        marcas = [];
      })
      .finally(() => {
        carregandoMarcas = null;
        if (d.open) atualizar();
      });
  };

  const syncLimpar = () => {
    if (!botaoLimpar) return;
    botaoLimpar.hidden = !input.value;
  };

  const syncAtivo = (opcoesSync?: { suave?: boolean }) => {
    if (ativo >= 0) input.setAttribute("aria-activedescendant", idOpcao(ativo));
    else input.removeAttribute("aria-activedescendant");
    for (const el of lista.querySelectorAll<HTMLElement>("[data-indice]")) {
      const i = Number(el.dataset.indice);
      const on = i === ativo;
      el.classList.toggle("is-ativo", on);
      el.setAttribute("aria-selected", on ? "true" : "false");
      if (on) {
        el.scrollIntoView({
          block: "nearest",
          behavior: opcoesSync?.suave ? "smooth" : "auto",
        });
      }
    }
  };

  const aplicarDestaquesTitulos = (consulta: string) => {
    if (!consulta.trim()) return;
    const nos = lista.querySelectorAll<HTMLElement>("[data-busca-titulo]");
    nos.forEach((el) => {
      const opt = el.closest<HTMLElement>("[data-indice]");
      const i = opt ? Number(opt.dataset.indice) : -1;
      const item = i >= 0 ? itens[i] : undefined;
      if (!item) return;
      preencherComDestaque(el, item.titulo, consulta, doc);
    });
  };

  const atualizar = () => {
    const q = input.value;
    garantirMarcas();
    syncLimpar();
    const favHrefs = hrefsFavoritos();
    const vazia = !q.trim();
    if (vazia) {
      itens = agruparItensBuscaGlobal(
        itensPainelVazioLimpo(undefined, opcoes.municipios),
      );
      const temRecentes = itens.some((i) => i.categoria === "recente");
      // Campo vazio: destaca o 1º atalho para Enter abrir algo útil.
      if (ativo < 0 && itens.length) ativo = 0;
      else if (ativo >= itens.length) ativo = itens.length ? 0 : -1;
      lista.innerHTML = markupItensBuscaGlobal(
        itens,
        ativo < itens.length ? ativo : -1,
        {
          mostrarLimparRecentes: temRecentes,
          hrefsFavoritos: favHrefs,
          mostrarMinhaLocalizacao: podeMinhaLocalizacao,
        },
      );
    } else {
      // Agrupa antes de renderizar para data-indice / teclado = ordem visual.
      itens = agruparItensBuscaGlobal(buscarGlobal(q, ctx()));
      // Com consulta: destaca o 1º resultado (relevância natural no topo).
      if (ativo < 0 && itens.length) ativo = 0;
      else if (ativo >= itens.length) ativo = itens.length ? 0 : -1;
      lista.innerHTML = markupItensBuscaGlobal(itens, ativo, {
        hrefsFavoritos: favHrefs,
        consulta: q,
      });
      aplicarDestaquesTitulos(q);
    }
    syncAtivo();
  };

  const acionarMinhaLocalizacao = (botao: HTMLButtonElement) => {
    if (localizando || !opcoes.carregarMalha) return;
    localizando = true;
    void import("./minha-cidade").then(async (mod) => {
      mod.definirEstadoBotaoLocalizando(
        botao,
        true,
        mod.ROTULO_USAR_LOCALIZACAO,
      );
      try {
        const malha = await opcoes.carregarMalha!();
        const r = await mod.localizarMinhaCidade(malha);
        if (!r.ok) {
          mod.avisarMinhaCidade(mod.mensagemFalha(r.motivo));
          return;
        }
        if (!opcoes.municipios[r.codigo]) {
          mod.avisarMinhaCidade(mod.MSG_FALHA_MALHA);
          return;
        }
        const href = hrefMunicipio(r.codigo, opcoes.municipios);
        const mun = opcoes.municipios[r.codigo]!;
        adicionarRecenteGlobal({
          id: `municipio:${r.codigo}`,
          categoria: "municipio",
          titulo: `${mun.nome} (${mun.uf})`,
          detalhe: "Minha localização",
          href,
        });
        mod.avisarMinhaCidade(
          mod.mensagemLocalizado(r.codigo, opcoes.municipios),
        );
        fechar();
        irPara(href);
      } catch {
        mod.avisarMinhaCidade(mod.MSG_FALHA_MALHA);
      } finally {
        localizando = false;
        if (botao.isConnected) {
          mod.definirEstadoBotaoLocalizando(
            botao,
            false,
            mod.ROTULO_USAR_LOCALIZACAO,
          );
        }
      }
    });
  };

  const escolher = (indice: number) => {
    const item = itens[indice];
    if (!item) return;
    if (item.acao === "alternar-tema") {
      fechar();
      aoAlternarTema();
      return;
    }
    adicionarRecenteGlobal(item);
    fechar();
    irPara(item.href);
  };

  // Light-dismiss onde closedby ainda não existe (ex.: Safari).
  const temClosedBy =
    typeof HTMLDialogElement !== "undefined" &&
    "closedBy" in HTMLDialogElement.prototype;
  if (!temClosedBy) {
    const fora = (e: MouseEvent, r: DOMRect) =>
      e.clientX < r.left ||
      e.clientX > r.right ||
      e.clientY < r.top ||
      e.clientY > r.bottom;
    let pressionouFora = false;
    d.addEventListener("pointerdown", (e) => {
      pressionouFora = fora(e as PointerEvent, d.getBoundingClientRect());
    });
    d.addEventListener("pointerup", (e) => {
      if (pressionouFora && fora(e as PointerEvent, d.getBoundingClientRect()))
        d.close();
    });
  }

  const abrir = () => {
    if (d.open) {
      input.focus();
      input.select();
      return;
    }
    const ativoEl = doc.activeElement as HTMLElement | null;
    focoAnterior =
      ativoEl && ativoEl !== doc.body && typeof ativoEl.focus === "function"
        ? ativoEl
        : null;
    input.value = "";
    ativo = -1;
    d.showModal();
    atualizar();
    input.focus();
  };

  const fechar = () => {
    if (!d.open) return;
    d.close();
  };

  d.addEventListener("close", () => {
    const restaurar = focoAnterior;
    focoAnterior = null;
    input.value = "";
    itens = [];
    ativo = -1;
    syncLimpar();
    if (restaurar && typeof restaurar.focus === "function") {
      try {
        restaurar.focus();
      } catch {
        /* elemento pode ter sumido */
      }
    }
  });

  input.addEventListener("input", () => {
    ativo = -1;
    atualizar();
  });

  botaoLimpar?.addEventListener("click", (ev) => {
    ev.preventDefault();
    input.value = "";
    ativo = -1;
    atualizar();
    input.focus();
  });

  input.addEventListener("keydown", (ev) => {
    const acao = interpretarTeclaBuscaGlobal(ev.key, ativo, itens.length);
    if (!acao) return;
    // preventDefault: setas não movem o caret; Escape não propaga efeitos colaterais.
    ev.preventDefault();
    if (acao.tipo === "navegar") {
      ativo = acao.ativo;
      syncAtivo({ suave: true });
      return;
    }
    if (acao.tipo === "abrir") {
      escolher(acao.indice);
      return;
    }
    if (acao.tipo === "fechar") fechar();
  });

  lista.addEventListener("click", (ev) => {
    const alvo = ev.target as Element | null;
    const geoBtn = alvo?.closest?.<HTMLButtonElement>(`[${ATTR_MINHA_CIDADE}]`);
    if (geoBtn) {
      ev.preventDefault();
      ev.stopPropagation();
      acionarMinhaLocalizacao(geoBtn);
      return;
    }
    if (alvo?.closest?.("[data-busca-global-limpar]")) {
      ev.preventDefault();
      limparRecentesGlobal();
      ativo = -1;
      atualizar();
      input.focus();
      return;
    }
    const rem = alvo?.closest?.<HTMLElement>("[data-busca-global-remover-fav]");
    if (rem) {
      ev.preventDefault();
      ev.stopPropagation();
      const id = rem.getAttribute("data-busca-global-remover-fav") ?? "";
      if (id) removerFavorito(id);
      ativo = -1;
      atualizar();
      input.focus();
      return;
    }
    const opt = alvo?.closest?.<HTMLElement>("[data-indice]");
    if (!opt) return;
    escolher(Number(opt.dataset.indice));
  });

  lista.addEventListener("mousemove", (ev) => {
    const opt = (ev.target as Element | null)?.closest?.<HTMLElement>(
      "[data-indice]",
    );
    if (!opt) return;
    const i = Number(opt.dataset.indice);
    if (i !== ativo) {
      ativo = i;
      syncAtivo();
    }
  });

  return { aberta: () => !!d.open, abrir, fechar };
}
