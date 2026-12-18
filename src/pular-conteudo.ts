/**
 * Link "Pular para o conteúdo": foca o container visível da rota atual
 * sem alterar `window.location.hash` (o app usa hash routing `#/...`).
 */

/** Classe do link de skip no `index.html`. */
export const CLASSE_PULAR_CONTEUDO = "pular-conteudo";

/** Rótulo acessível do link. */
export const ROTULO_PULAR_CONTEUDO = "Pular para o conteúdo";

/** Âncora declarativa (não deve ser aplicada ao hash real). */
export const HREF_PULAR_CONTEUDO = "#conteudo-principal";

interface AlvoFocavel {
  hidden?: boolean;
  hasAttribute(nome: string): boolean;
  getAttribute(nome: string): string | null;
  setAttribute(nome: string, valor: string): void;
  focus(): void;
}

interface DocPular {
  querySelector(sel: string): AlvoFocavel | null;
}

/**
 * Escolhe o container principal visível: subpágina (`#pagina-municipio`)
 * quando ativa; senão a área do mapa / painel de controles; por fim
 * `#conteudo-principal` como fallback.
 */
export function resolverAlvoPularConteudo(
  doc: DocPular = document,
): AlvoFocavel | null {
  const pagina = doc.querySelector("#pagina-municipio");
  if (pagina && !pagina.hidden) return pagina;

  const mapa = doc.querySelector("#mapa-area");
  if (mapa && !mapa.hidden) return mapa;

  const controles = doc.querySelector(".controles");
  if (controles && !controles.hidden) return controles;

  return doc.querySelector("#conteudo-principal");
}

/** Garante `tabindex="-1"` e move o foco para o alvo (sem mudar o hash). */
export function focarAlvoPularConteudo(alvo: AlvoFocavel): void {
  if (alvo.getAttribute("tabindex") !== "-1") {
    alvo.setAttribute("tabindex", "-1");
  }
  alvo.focus();
}

/**
 * Clique / ativação do skip link: `preventDefault` para não gravar
 * `#conteudo-principal` em `location.hash`, depois foca o alvo.
 */
export function aoClicarPularConteudo(
  evento: { preventDefault(): void },
  doc: DocPular = document,
): AlvoFocavel | null {
  evento.preventDefault();
  const alvo = resolverAlvoPularConteudo(doc);
  if (alvo) focarAlvoPularConteudo(alvo);
  return alvo;
}

interface LinkPular {
  addEventListener(tipo: string, fn: EventListener): void;
  removeEventListener(tipo: string, fn: EventListener): void;
}

interface DocComLink extends DocPular {
  querySelector(sel: string): (AlvoFocavel & LinkPular) | null;
}

/**
 * Liga o clique no `.pular-conteudo` e devolve uma função que remove
 * o listener. No-op se o link não existir no documento.
 */
export function ligarPularConteudo(doc: DocComLink = document): () => void {
  const link = doc.querySelector(`a.${CLASSE_PULAR_CONTEUDO}`);
  if (!link) return () => {};

  const aoClicar: EventListener = (evento) => {
    aoClicarPularConteudo(evento, doc);
  };
  link.addEventListener("click", aoClicar);
  return () => link.removeEventListener("click", aoClicar);
}
