/**
 * Tema claro/escuro.
 *
 * O tema efetivo fica em `data-tema` no `<html>` ("claro" ou "escuro"). Um script inline no
 * `<head>` do index.html aplica o tema e a `<meta name="theme-color">` antes da primeira
 * pintura, com a mesma lógica de `resolverTema` / `corDaBarra`; este módulo cuida do botão,
 * da troca ao vivo, da preferência salva e de manter a cor da barra do navegador sincronizada.
 */

import "./dark-mode-polish.css";
import "./foco-acessivel-moderno.css";
import "./botoes-chips-moderno.css";

export type Tema = "claro" | "escuro";

/** Chave do localStorage com a escolha explícita do usuário. */
export const CHAVE_TEMA = "qc-tema";

/** Evento disparado em `document` sempre que o tema aplicado muda. */
export const EVENTO_TEMA = "qc-tema-mudou";

export const COR_BARRA_CLARO = "#1d68b2";
export const COR_BARRA_ESCURO = "#0f172a";

export function temaValido(v: unknown): v is Tema {
  return v === "claro" || v === "escuro";
}

/** Escolha salva vence; sem escolha, segue a preferência do sistema. */
export function resolverTema(
  salvo: string | null | undefined,
  sistemaEscuro: boolean,
): Tema {
  if (temaValido(salvo)) return salvo;
  return sistemaEscuro ? "escuro" : "claro";
}

export function outroTema(tema: Tema): Tema {
  return tema === "escuro" ? "claro" : "escuro";
}

/** Rótulo da ação do botão (o tema a ativar a partir do atual). */
export function rotuloBotao(tema: Tema): string {
  return tema === "escuro" ? "Ativar modo claro" : "Ativar modo escuro";
}

/** `aria-pressed`: true enquanto o modo escuro estiver ativo. */
export function pressedBotao(tema: Tema): boolean {
  return tema === "escuro";
}

export function corDaBarra(tema: Tema): string {
  return tema === "escuro" ? COR_BARRA_ESCURO : COR_BARRA_CLARO;
}

interface BotaoTema {
  setAttribute(nome: string, valor: string): void;
}

/** Atualiza aria-label, title e aria-pressed do botão de tema. */
export function sincronizarBotaoTema(
  tema: Tema,
  botao: BotaoTema | null,
): void {
  if (!botao) return;
  const rotulo = rotuloBotao(tema);
  botao.setAttribute("aria-label", rotulo);
  botao.setAttribute("title", rotulo);
  botao.setAttribute("aria-pressed", pressedBotao(tema) ? "true" : "false");
}

type Armazem = Pick<Storage, "getItem" | "setItem">;

function armazemPadrao(): Armazem | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    // Acesso bloqueado (cookies desativados, contexto restrito).
    return null;
  }
}

/** Lê a preferência salva; null se não houver, for inválida ou o armazenamento falhar. */
export function lerTemaSalvo(
  armazem: Armazem | null = armazemPadrao(),
): Tema | null {
  try {
    const v = armazem?.getItem(CHAVE_TEMA);
    return temaValido(v) ? v : null;
  } catch {
    return null;
  }
}

/** Salva a preferência; devolve false se o armazenamento falhar (a troca vale só na sessão). */
export function salvarTema(
  tema: Tema,
  armazem: Armazem | null = armazemPadrao(),
): boolean {
  try {
    if (!armazem) return false;
    armazem.setItem(CHAVE_TEMA, tema);
    return true;
  } catch {
    return false;
  }
}

interface RaizTema {
  setAttribute(nome: string, valor: string): void;
  getAttribute(nome: string): string | null;
}

interface DocTema {
  documentElement: RaizTema;
  querySelector(sel: string): {
    setAttribute(nome: string, valor: string): void;
  } | null;
}

/** Aplica o tema no `<html>` e na cor da barra do navegador. */
export function aplicarTema(tema: Tema, doc: DocTema = document): void {
  doc.documentElement.setAttribute("data-tema", tema);
  doc
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", corDaBarra(tema));
}

export function temaAtual(doc: DocTema = document): Tema {
  return doc.documentElement.getAttribute("data-tema") === "escuro"
    ? "escuro"
    : "claro";
}

function sistemaEscuro(): boolean {
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches;
  } catch {
    return false;
  }
}

// Escolha feita nesta sessão (vale mesmo se o armazenamento não funcionar).
let escolhaNaSessao: Tema | null = null;

function atualizarBotao(tema: Tema): void {
  sincronizarBotaoTema(tema, document.getElementById("tema-botao"));
}

function definirTema(tema: Tema): void {
  const mudou = temaAtual() !== tema;
  aplicarTema(tema);
  atualizarBotao(tema);
  if (mudou)
    document.dispatchEvent(new CustomEvent(EVENTO_TEMA, { detail: tema }));
}

/** Alterna entre claro e escuro (botão do cabeçalho e atalho "t"). */
export function alternarTema(): Tema {
  const novo = outroTema(temaAtual());
  escolhaNaSessao = novo;
  salvarTema(novo);
  definirTema(novo);
  return novo;
}

/** Liga o botão do cabeçalho e acompanha a preferência do sistema. */
export function iniciarTema(): void {
  const salvo = lerTemaSalvo();
  definirTema(
    salvo ?? temaAtualDoDocumento() ?? resolverTema(null, sistemaEscuro()),
  );

  document.getElementById("tema-botao")?.addEventListener("click", () => {
    alternarTema();
  });

  try {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", (e) => {
      // Só segue o sistema enquanto o usuário não escolheu um tema.
      if (escolhaNaSessao ?? lerTemaSalvo()) return;
      definirTema(e.matches ? "escuro" : "claro");
    });
  } catch {
    // Sem matchMedia: fica o tema inicial.
  }
}

function temaAtualDoDocumento(): Tema | null {
  const v = document.documentElement.getAttribute("data-tema");
  return temaValido(v) ? v : null;
}
