/**
 * Fotos dos modelos (`public/data/mm/fotos.json`, gerado por `python -m pipeline fotos`).
 * As fotos ficam no Wikimedia Commons, com autor e licença livre. O arquivo só é baixado
 * nas páginas de modelo, marca, ranking e cidade, depois que o conteúdo já apareceu.
 */

import { buscarJson } from "./dados";
import { esc } from "./html";
import type { IndiceMM } from "./mm";

export interface Foto {
  url: string;
  largura: number;
  altura: number;
  autor: string;
  licenca: string;
  licencaUrl?: string;
  /** Página do arquivo no Wikimedia Commons. */
  fonte: string;
  arquivo: string;
  wikidata?: string;
}

export interface Fotos {
  mes: string;
  modelos: Record<string, Foto>;
}

let fotosPromise: Promise<Fotos | null> | null = null;

/** Carrega `mm/fotos.json` uma vez. Se falhar, devolve null (as páginas seguem sem fotos). */
export function carregarFotos(): Promise<Fotos | null> {
  if (!fotosPromise) {
    fotosPromise = buscarJson<Fotos>("mm/fotos.json").catch(() => null);
  }
  return fotosPromise;
}

/** Chave usada em `fotos.json`: `<slug da marca>/<slug do modelo>`. */
export function chaveModelo(indice: IndiceMM, modelo: number): string {
  const m = indice.modelos[modelo]!;
  return `${indice.marcas[m.marca]!.slug}/${m.slug}`;
}

export function fotoDoModelo(
  fotos: Fotos | null,
  indice: IndiceMM,
  modelo: number,
): Foto | null {
  return fotos?.modelos[chaveModelo(indice, modelo)] ?? null;
}

/** "Foto: Fulano · CC BY-SA 4.0", com links para o arquivo no Commons e para a licença. */
export function legendaFoto(foto: Foto): string {
  const licenca = foto.licencaUrl
    ? `<a href="${esc(foto.licencaUrl)}" rel="noopener license">${esc(foto.licenca)}</a>`
    : esc(foto.licenca);
  return (
    `Foto: <a href="${esc(foto.fonte)}" rel="noopener">${esc(foto.autor)}</a>` +
    ` · ${licenca} · <a href="${esc(foto.fonte)}" rel="noopener">Wikimedia Commons</a>`
  );
}

function atributosImg(foto: Foto): string {
  return (
    `src="${esc(foto.url)}" width="${foto.largura}" height="${foto.altura}"` +
    ` loading="lazy" decoding="async" referrerpolicy="no-referrer"`
  );
}

/** "Foto: Fulano · CC BY-SA 4.0 · Wikimedia Commons" em texto puro, para o title da miniatura. */
export function tituloFoto(foto: Foto): string {
  return `Foto: ${foto.autor} · ${foto.licenca} · Wikimedia Commons`;
}

/** Cartão com a foto e a legenda de atribuição, para a página do modelo. */
export function cartaoFoto(foto: Foto, nome: string): string {
  return (
    `<figure class="foto-modelo">` +
    `<img ${atributosImg(foto)} alt="${esc(nome)}" data-foto-img />` +
    `<figcaption>${legendaFoto(foto)}</figcaption>` +
    `</figure>`
  );
}

/** Miniatura decorativa (o nome do modelo já aparece ao lado). */
export function miniaturaFoto(foto: Foto): string {
  return `<img class="foto-mini" ${atributosImg(foto)} alt="" title="${esc(tituloFoto(foto))}" data-foto-img />`;
}

/** Esconde a foto (e o cartão) se ela não carregar, por exemplo sem rede ou bloqueada. */
export function ligarErrosDeFoto(raiz: ParentNode): void {
  for (const img of raiz.querySelectorAll<HTMLImageElement>(
    "img[data-foto-img]",
  )) {
    const esconder = () => {
      const alvo = img.closest<HTMLElement>("figure.foto-modelo") ?? img;
      alvo.hidden = true;
    };
    if (img.complete && img.naturalWidth === 0 && img.getAttribute("src")) {
      esconder();
    } else {
      img.addEventListener("error", esconder, { once: true });
    }
  }
}

const observados = new WeakSet<HTMLElement>();

function preencher(raiz: HTMLElement, fotos: Fotos): void {
  for (const el of raiz.querySelectorAll<HTMLElement>(
    "[data-foto-cartao], [data-foto-mini]",
  )) {
    const cartao = el.dataset.fotoCartao;
    const foto = fotos.modelos[(cartao ?? el.dataset.fotoMini)!];
    if (!foto) {
      // Sem foto para este modelo: tira a marca para não olhar de novo.
      delete el.dataset.fotoCartao;
      delete el.dataset.fotoMini;
      continue;
    }
    if (cartao !== undefined) {
      el.innerHTML = cartaoFoto(foto, el.dataset.fotoNome ?? "");
      el.hidden = false;
      // Tira a marca: senão cada mudança na página redesenharia o cartão
      // (e a própria troca dispararia o observador de novo, em loop).
      delete el.dataset.fotoCartao;
    } else {
      el.outerHTML = miniaturaFoto(foto);
    }
  }
  ligarErrosDeFoto(raiz);
}

/**
 * Depois que a página foi desenhada, busca as fotos e preenche os espaços marcados:
 * `[data-foto-cartao="marca/modelo"]` (cartão) e `[data-foto-mini="marca/modelo"]` (miniatura).
 * Também preenche espaços que aparecem depois, como as listas "ver todos" e suas buscas.
 */
export async function aplicarFotos(
  raiz: HTMLElement,
  aindaAtual: () => boolean = () => true,
): Promise<void> {
  const fotos = await carregarFotos();
  if (!fotos || !aindaAtual() || !raiz.isConnected) return;
  preencher(raiz, fotos);
  if (observados.has(raiz) || typeof MutationObserver === "undefined") return;
  observados.add(raiz);
  let pendente = false;
  const obs = new MutationObserver(() => {
    if (pendente) return;
    pendente = true;
    queueMicrotask(() => {
      pendente = false;
      if (raiz.querySelector("[data-foto-cartao], [data-foto-mini]"))
        preencher(raiz, fotos);
    });
  });
  obs.observe(raiz, { childList: true, subtree: true });
}
