/**
 * Auto-scroll e foco acessível de sub-rota temática
 * (`#/brasil/:tema`, `#/estado|regiao|municipio/.../:tema`).
 *
 * A abertura programática usa posicionamento imediato
 * (`behavior: "instant"`): com `smooth`, blocos assíncronos acima da
 * âncora ainda crescem a página e interrompem a animação longe do alvo.
 * `"auto"` herdaria o `scroll-behavior: smooth` de `html` — por isso
 * preferimos `"instant"` (e o CSS em `data-subrota-tema-scroll` força
 * `scroll-behavior: auto` enquanto o atributo estiver ligado). Antes do
 * scroll, força layout real nos blocos com `content-visibility: auto`
 * (via `data-subrota-tema-scroll`) — senão o navegador usa
 * `contain-intrinsic-size` e o alvo “salta” para fora da tela quando as
 * seções acima expandem. Depois do scroll, move o teclado/leitor de
 * tela para o título da seção sem deslocar de novo (`preventScroll`) e
 * sem roubar foco de campos editáveis ou do modal de busca Ctrl+K.
 */

/**
 * Flag para `rolarParaSecaoMunicipio` / `rolarParaSecaoTerritorio` na
 * entrada temática e no re-scroll pós-preenchimento assíncrono.
 * `true` → rolagem instantânea (não `smooth`).
 */
export const ENTRADA_TEMA_SCROLL_INSTANTANEO = true;

/**
 * Atributo em `document.documentElement` enquanto a sub-rota temática
 * está ativa: o CSS em `foco-acessivel-moderno.css` força
 * `content-visibility: visible` nos blocos acima do alvo e
 * `scroll-behavior: auto` para o salto programático não animar.
 */
export const ATTR_SUBROTA_TEMA_SCROLL = "data-subrota-tema-scroll";

/**
 * `scrollIntoView({ behavior: "instant" })` ignora o `scroll-behavior`
 * do CSS. `"auto"` herdaria o `smooth` de `html`. Usa `"instant"` com
 * cast seguro; se o ambiente rejeitar em runtime, o chamador ainda
 * conta com `scroll-behavior: auto !important` em
 * `html[data-subrota-tema-scroll]`.
 */
export function behaviorScrollEntradaTema(): ScrollBehavior {
  // Cast: tipagens DOM antigas / stubs de teste podem omitir "instant".
  return "instant" as ScrollBehavior;
}

/** Raiz mínima para ligar/desligar o estado de layout completo. */
export type RaizScrollSubrotaTema = {
  setAttribute(nome: string, valor: string): void;
  removeAttribute(nome: string): void;
  hasAttribute?(nome: string): boolean;
};

/** Documento mínimo para forçar reflow antes do `scrollIntoView`. */
export type DocRecalculoLayoutTema = {
  body?: { offsetHeight: number } | null;
  documentElement?: { offsetHeight: number } | null;
};

/**
 * Opções de `scrollIntoView` para abertura / reposição de sub-rota
 * temática: sempre instantâneo, topo da seção no início da viewport.
 */
export function opcoesScrollEntradaTema(): ScrollIntoViewOptions {
  return { behavior: behaviorScrollEntradaTema(), block: "start" };
}

/**
 * Liga o estado CSS que desativa `content-visibility: auto` nos blocos
 * da página — necessário antes de medir/rolar a seção temática.
 */
export function ativarEstadoScrollSubrotaTema(
  raiz: RaizScrollSubrotaTema | null | undefined = typeof document !==
  "undefined"
    ? document.documentElement
    : null,
): void {
  if (!raiz || typeof raiz.setAttribute !== "function") return;
  try {
    raiz.setAttribute(ATTR_SUBROTA_TEMA_SCROLL, "1");
  } catch {
    /* jsdom / documento parcial */
  }
}

/**
 * Remove o estado de layout completo (voltar a `content-visibility: auto`
 * nas páginas sem sub-rota temática).
 */
export function desativarEstadoScrollSubrotaTema(
  raiz: RaizScrollSubrotaTema | null | undefined = typeof document !==
  "undefined"
    ? document.documentElement
    : null,
): void {
  if (!raiz || typeof raiz.removeAttribute !== "function") return;
  try {
    raiz.removeAttribute(ATTR_SUBROTA_TEMA_SCROLL);
  } catch {
    /* jsdom / documento parcial */
  }
}

/**
 * Força o navegador a recalcular layout (altura real dos blocos) após
 * ligar `data-subrota-tema-scroll`, antes de `scrollIntoView`.
 */
export function forcarRecalculoLayoutTema(
  doc: DocRecalculoLayoutTema | null | undefined = typeof document !==
  "undefined"
    ? document
    : null,
): void {
  if (!doc) return;
  try {
    void (doc.body?.offsetHeight ?? doc.documentElement?.offsetHeight);
  } catch {
    /* ambiente sem layout */
  }
}

/**
 * Prepara o auto-scroll de sub-rota temática: liga o atributo no `<html>`
 * e força o reflow. Chamar imediatamente antes de `scrollIntoView` /
 * `rolarParaSecao*`. Mantém o atributo enquanto a sub-rota estiver ativa
 * (limpar com `desativarEstadoScrollSubrotaTema` ao sair).
 */
export function prepararScrollSubrotaTema(
  opcoes: {
    raiz?: RaizScrollSubrotaTema | null;
    doc?: DocRecalculoLayoutTema | null;
  } = {},
): void {
  const raiz =
    opcoes.raiz !== undefined
      ? opcoes.raiz
      : typeof document !== "undefined"
        ? document.documentElement
        : null;
  const doc =
    opcoes.doc !== undefined
      ? opcoes.doc
      : typeof document !== "undefined"
        ? document
        : null;
  ativarEstadoScrollSubrotaTema(raiz);
  forcarRecalculoLayoutTema(doc);
}

/** Elemento com foco que pode ser um campo de digitação/seleção. */
export type AlvoFocoEditavelSecao = {
  tagName?: string;
  isContentEditable?: boolean;
};

/** Alvo mínimo para foco programático. */
export type AlvoFocoSecao = {
  tagName?: string;
  hasAttribute(nome: string): boolean;
  getAttribute(nome: string): string | null;
  setAttribute(nome: string, valor: string): void;
  querySelector(sel: string): AlvoFocoSecao | null;
  focus(opcoes?: { preventScroll?: boolean }): void;
};

/** Aceita mocks incompletos (testes de scroll) além do contrato completo. */
type AlvoFocoSecaoFrouxo = {
  tagName?: string;
  hasAttribute?(nome: string): boolean;
  getAttribute?(nome: string): string | null;
  setAttribute?(nome: string, valor: string): void;
  querySelector?(sel: string): AlvoFocoSecaoFrouxo | null;
  focus?(opcoes?: { preventScroll?: boolean }): void;
};

type DocBuscaAberta = {
  activeElement?: AlvoFocoEditavelSecao | null;
  querySelector(sel: string): { open?: boolean } | null;
};

const TAGS_FOCAVEIS = new Set([
  "A",
  "BUTTON",
  "INPUT",
  "SELECT",
  "TEXTAREA",
  "SUMMARY",
]);

/**
 * Verdadeiro se o foco está em `<input>`, `<textarea>`, `<select>` ou
 * conteúdo editável — não devemos roubar o foco ao filtrar/digitar.
 */
export function focoEmCampoEditavelSecao(
  ativo: AlvoFocoEditavelSecao | null | undefined,
): boolean {
  if (!ativo) return false;
  if (ativo.isContentEditable) return true;
  const tag = (ativo.tagName ?? "").toUpperCase();
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
}

/**
 * Modal de busca global (Ctrl+K) aberto — preservar o foco dentro dele.
 */
export function buscaGlobalAberta(doc: DocBuscaAberta = document): boolean {
  try {
    const dialog = doc.querySelector("dialog.busca-global");
    return !!dialog?.open;
  } catch {
    return false;
  }
}

/** Já recebe foco nativo ou via `tabindex` (inclui `-1` programático). */
export function elementoJaFocavel(el: AlvoFocoSecaoFrouxo): boolean {
  if (typeof el.hasAttribute === "function" && el.hasAttribute("tabindex")) {
    return true;
  }
  const tag = (el.tagName ?? "").toUpperCase();
  return TAGS_FOCAVEIS.has(tag);
}

/**
 * Prefere o título (`h2`/`h3`) da seção; senão o próprio elemento alvo.
 */
export function resolverAlvoFocoSecao(
  secao: AlvoFocoSecaoFrouxo,
): AlvoFocoSecaoFrouxo {
  if (typeof secao.querySelector !== "function") return secao;
  try {
    return secao.querySelector("h2, h3") ?? secao;
  } catch {
    return secao;
  }
}

/**
 * Após o auto-scroll temático posicionar a seção na viewport: foca o
 * título/alvo com `tabindex="-1"` se preciso e `focus({ preventScroll })`.
 * Devolve `true` se o foco foi movido.
 */
export function focarSecaoAposRolagemTema(
  secao: AlvoFocoSecaoFrouxo | null | undefined,
  opcoes: {
    ativo?: AlvoFocoEditavelSecao | null;
    doc?: DocBuscaAberta;
  } = {},
): boolean {
  if (!secao) return false;

  const doc = opcoes.doc ?? (typeof document !== "undefined" ? document : null);
  const ativo =
    opcoes.ativo !== undefined
      ? opcoes.ativo
      : (doc?.activeElement ?? undefined);

  if (focoEmCampoEditavelSecao(ativo)) return false;
  if (doc && buscaGlobalAberta(doc)) return false;

  const alvo = resolverAlvoFocoSecao(secao);
  try {
    if (!elementoJaFocavel(alvo) && typeof alvo.setAttribute === "function") {
      alvo.setAttribute("tabindex", "-1");
    }
    if (typeof alvo.focus !== "function") return false;
    alvo.focus({ preventScroll: true });
    return true;
  } catch {
    return false;
  }
}
