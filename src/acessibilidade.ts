/**
 * Superfície de acessibilidade do app: anúncio de rota SPA e ponte para a
 * ajuda de atalhos de teclado (`?`), carregada sob demanda.
 *
 * A ligação dos atalhos em si fica em `atalhos.ts` (já inicializado pelo app);
 * este módulo expõe o carregamento lazy da janela de ajuda sem puxá-la para o
 * chunk inicial, e reúne os helpers de anúncio de rota.
 */

/** Id da região de anúncio no documento. */
export const ID_ANUNCIO_ROTA = "qc-anuncio-rota";

/** Classe visualmente oculta (já definida em `style.css`). */
export const CLASSE_ANUNCIO_ROTA = "sr-only";

export type DocAnuncioRota = {
  getElementById(id: string): HTMLElement | null;
  createElement(tag: string): HTMLElement;
  body: { appendChild(no: Node): Node };
};

function docPadrao(): DocAnuncioRota | undefined {
  return typeof document !== "undefined" ? document : undefined;
}

/** Último título anunciado — evita repetir o mesmo anúncio em sequência. */
let ultimoTituloAnunciado = "";

/** Reinicia o cache de deduplicação (útil em testes). */
export function reiniciarAnuncioRota(): void {
  ultimoTituloAnunciado = "";
}

/** Título anunciado por último (string vazia se ainda não houve anúncio). */
export function ultimoTituloRotaAnunciado(): string {
  return ultimoTituloAnunciado;
}

/**
 * Garante a região `role=status` + `aria-live=polite` + `aria-atomic=true`.
 * Cria o elemento no `body` se ainda não existir.
 */
export function garantirRegiaoAnuncioRota(doc: DocAnuncioRota): HTMLElement {
  let regiao = doc.getElementById(ID_ANUNCIO_ROTA);
  if (regiao) return regiao;

  regiao = doc.createElement("div");
  regiao.id = ID_ANUNCIO_ROTA;
  regiao.className = CLASSE_ANUNCIO_ROTA;
  regiao.setAttribute("role", "status");
  regiao.setAttribute("aria-live", "polite");
  regiao.setAttribute("aria-atomic", "true");
  doc.body.appendChild(regiao);
  return regiao;
}

/**
 * Anuncia o título da página atual na região live.
 * Devolve `true` se anunciou; `false` se o título está vazio, é igual ao
 * anterior ou não há documento (ex.: testes em Node sem `doc`).
 */
export function anunciarTituloRota(
  titulo: string,
  doc: DocAnuncioRota | undefined = docPadrao(),
): boolean {
  const texto = titulo.trim();
  if (!texto || !doc?.body) return false;
  if (texto === ultimoTituloAnunciado) return false;

  const regiao = garantirRegiaoAnuncioRota(doc);
  // Limpa antes de gravar: alguns leitores de tela só anunciam mudanças.
  regiao.textContent = "";
  regiao.textContent = texto;
  ultimoTituloAnunciado = texto;
  return true;
}

/**
 * Carrega sob demanda o módulo da janela de ajuda dos atalhos (`?`).
 * Mantém markup/CSS fora do chunk inicial.
 */
export function carregarAjudaAtalhosTeclado(): Promise<
  typeof import("./atalhos-teclado")
> {
  return import("./atalhos-teclado");
}
