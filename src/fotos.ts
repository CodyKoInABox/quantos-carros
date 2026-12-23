/**
 * Fotos dos modelos (`public/data/mm/fotos.json`, gerado por `python -m pipeline fotos`).
 * As fotos ficam no Wikimedia Commons, com autor e licença livre. O arquivo só é baixado
 * nas páginas de modelo, marca, ranking e cidade, depois que o conteúdo já apareceu.
 */

import { buscarJson } from "./dados";
import { esc } from "./html";
import type { IndiceMM } from "./mm";
import "./fotos-ux-moderno.css";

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

/** Proporção CSS (`largura/altura`) para reservar espaço e reduzir CLS. */
export function proporcaoFoto(foto: Pick<Foto, "largura" | "altura">): string {
  const w = Math.max(1, Math.round(foto.largura));
  const h = Math.max(1, Math.round(foto.altura));
  return `${w}/${h}`;
}

function atributosImg(foto: Foto): string {
  return (
    `src="${esc(foto.url)}" width="${foto.largura}" height="${foto.altura}"` +
    ` loading="lazy" decoding="async" referrerpolicy="no-referrer"` +
    ` style="aspect-ratio:${proporcaoFoto(foto)}"`
  );
}

/** "Foto: Fulano · CC BY-SA 4.0 · Wikimedia Commons" em texto puro, para o title da miniatura. */
export function tituloFoto(foto: Foto): string {
  return `Foto: ${foto.autor} · ${foto.licenca} · Wikimedia Commons`;
}

/** Cartão com a foto e a legenda de atribuição, para a página do modelo. */
export function cartaoFoto(foto: Foto, nome: string): string {
  const ar = proporcaoFoto(foto);
  return (
    `<figure class="foto-modelo foto-ux">` +
    `<div class="foto-quadro" style="--foto-ar:${ar}">` +
    `<img class="foto-ux" ${atributosImg(foto)} alt="${esc(nome)}" data-foto-img />` +
    `</div>` +
    `<figcaption>${legendaFoto(foto)}</figcaption>` +
    `</figure>`
  );
}

/** Miniatura decorativa (o nome do modelo já aparece ao lado). */
export function miniaturaFoto(foto: Foto): string {
  return (
    `<img class="foto-mini foto-ux" ${atributosImg(foto)} ` +
    `alt="" title="${esc(tituloFoto(foto))}" data-foto-img />`
  );
}

function marcarFotoCarregada(img: HTMLImageElement): void {
  img.classList.add("foto-carregada");
  img.closest("figure.foto-modelo")?.classList.add("foto-carregada");
}

function marcarFotoFalhou(img: HTMLImageElement): void {
  const figura = img.closest<HTMLElement>("figure.foto-modelo");
  if (figura) {
    figura.classList.add("foto-falhou");
    figura.classList.remove("foto-carregada");
    img.classList.remove("foto-carregada");
    img.setAttribute("aria-hidden", "true");
    if (!figura.querySelector(".foto-fallback")) {
      const fb = document.createElement("div");
      fb.className = "foto-fallback foto-ux";
      fb.setAttribute("role", "img");
      const rotulo = (img.getAttribute("alt") || "").trim();
      fb.setAttribute(
        "aria-label",
        rotulo ? `Foto indisponível: ${rotulo}` : "Foto indisponível",
      );
      fb.textContent = "Foto indisponível";
      const quadro = figura.querySelector(".foto-quadro");
      (quadro ?? figura).appendChild(fb);
    }
    return;
  }
  // Miniatura: mantém o slot (aspect-ratio) sem ícone quebrado.
  img.classList.add("foto-falhou");
  img.classList.remove("foto-carregada");
  img.removeAttribute("src");
  img.alt = "";
}

/**
 * Liga load/error nas fotos: fade-in ao carregar e fallback estável se falhar
 * (rede, bloqueio, URL inválida), sem colapsar o layout.
 */
export function ligarErrosDeFoto(raiz: ParentNode): void {
  for (const img of raiz.querySelectorAll<HTMLImageElement>(
    "img[data-foto-img]",
  )) {
    if (img.dataset.fotoLigada === "1") continue;
    img.dataset.fotoLigada = "1";

    const emFalha =
      img.complete && img.naturalWidth === 0 && !!img.getAttribute("src");
    if (emFalha) {
      marcarFotoFalhou(img);
      continue;
    }
    if (img.complete && img.naturalWidth > 0) {
      marcarFotoCarregada(img);
    } else {
      img.addEventListener("load", () => marcarFotoCarregada(img), {
        once: true,
      });
    }
    img.addEventListener("error", () => marcarFotoFalhou(img), { once: true });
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
      // Sem foto no catálogo: cartão reserva o espaço com fallback; mini some
      // sem CLS (slot vazio). Tira a marca para não olhar de novo.
      el.classList.add("foto-ausente", "foto-ux");
      if (cartao !== undefined) {
        el.classList.add("foto-modelo-espaco");
        el.hidden = false;
        if (!el.querySelector(".foto-fallback")) {
          el.innerHTML =
            `<div class="foto-fallback foto-ux" role="img" ` +
            `aria-label="Foto indisponível">Foto indisponível</div>`;
        }
      } else {
        el.hidden = true;
      }
      delete el.dataset.fotoCartao;
      delete el.dataset.fotoMini;
      continue;
    }
    if (cartao !== undefined) {
      el.classList.remove("foto-ausente");
      el.classList.add("foto-ux");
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
let controleRuntime: AbortController | null = null;

/**
 * Só na página do modelo: se o catálogo estático não tem foto, procura no Wikidata/Commons
 * na hora. O código dessa busca só é baixado quando precisa.
 */
export async function aplicarFotoRuntime(
  raiz: HTMLElement,
  aindaAtual: () => boolean = () => true,
): Promise<void> {
  if (!aindaAtual()) return;
  // Uma busca da página anterior não deve mais mexer na tela.
  controleRuntime?.abort();
  controleRuntime = null;
  const espaco = raiz.querySelector<HTMLElement>("[data-foto-runtime]");
  if (!espaco) return;
  const chave = espaco.dataset.fotoRuntime ?? "";
  const nome = espaco.dataset.fotoNome ?? "";
  const [marca, modelo, grupo] = (espaco.dataset.fotoAlvo ?? "")
    .split("|")
    .map((p) => {
      try {
        return decodeURIComponent(p);
      } catch {
        return "";
      }
    });
  delete espaco.dataset.fotoRuntime;
  delete espaco.dataset.fotoAlvo;
  // Foto do catálogo estático já está no cartão: não consulta o Wikidata.
  if (!chave || espaco.querySelector("figure.foto-modelo")) return;
  if (!marca || !modelo) return;
  const controle = new AbortController();
  controleRuntime = controle;
  try {
    const rt = await import("./fotos-runtime");
    const r = await rt.fotoRuntime(
      chave,
      { marca, modelo, grupo },
      { signal: controle.signal },
    );
    if (
      r.tipo !== "foto" ||
      controle.signal.aborted ||
      !aindaAtual() ||
      !espaco.isConnected
    )
      return;
    espaco.innerHTML = cartaoFoto(r.foto, nome);
    espaco.classList.add("foto-modelo-nova", "foto-ux");
    espaco.classList.remove("foto-ausente");
    espaco.hidden = false;
    ligarErrosDeFoto(espaco);
  } catch {
    // sem foto: a página segue igual
  }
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
