/**
 * Superfície de acessibilidade do app: anúncio de rota SPA e ponte para a
 * ajuda de atalhos de teclado (`?`), carregada sob demanda.
 *
 * A ligação dos atalhos em si fica em `atalhos.ts` (já inicializado pelo app);
 * este módulo expõe o carregamento lazy da janela de ajuda sem puxá-la para o
 * chunk inicial, e reúne os helpers de anúncio de rota.
 */

import { NOME_SITE } from "./titulos";

/** Id da região de anúncio no documento. */
export const ID_ANUNCIO_ROTA = "qc-anuncio-rota";

/** Classe visualmente oculta (já definida em `style.css`). */
export const CLASSE_ANUNCIO_ROTA = "sr-only";

/** Prefixo pt-BR do anúncio de troca de página. */
export const PREFIXO_ANUNCIO_ROTA = "Página:";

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
 * Converte o título da aba (`… – Quantos Carros`) em anúncio curto pt-BR
 * para leitores de tela. Devolve string vazia se não houver texto útil.
 *
 * Exemplos:
 * - "Ranking de municípios – Quantos Carros" → "Página: Ranking de municípios"
 * - "Quantos Carros – Veículos registrados…" → "Página: Veículos registrados…"
 */
export function textoAnuncioTrocaRota(titulo: string): string {
  let limpo = titulo.trim().replace(/\s+/g, " ");
  if (!limpo) return "";

  // Remove o sufixo " – Quantos Carros" / " — Quantos Carros" / " - Quantos Carros".
  const sufixo = new RegExp(
    `\\s*[–—-]\\s*${NOME_SITE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`,
    "i",
  );
  limpo = limpo.replace(sufixo, "").trim();

  // Título do mapa começa com o nome do site: fica a parte descritiva.
  const prefixoSite = new RegExp(
    `^${NOME_SITE.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*[–—-]\\s*`,
    "i",
  );
  limpo = limpo.replace(prefixoSite, "").trim();

  if (!limpo || /^quantos\s+carros$/i.test(limpo)) return "";
  if (limpo.toLocaleLowerCase("pt-BR").startsWith("página:")) return limpo;
  return `${PREFIXO_ANUNCIO_ROTA} ${limpo}`;
}

/**
 * Garante a região `role=status` + `aria-live=polite` + `aria-atomic=true`.
 * Idempotente: reutiliza `#qc-anuncio-rota` se já existir (sem duplicar no DOM).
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
 * Anuncia a troca de página na região live, em português claro e conciso.
 * Devolve `true` se anunciou; `false` se o título está vazio/branco, é igual
 * ao anterior ou não há documento (ex.: testes em Node sem `doc`).
 */
export function anunciarTituloRota(
  titulo: string,
  doc: DocAnuncioRota | undefined = docPadrao(),
): boolean {
  const texto = textoAnuncioTrocaRota(titulo);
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
