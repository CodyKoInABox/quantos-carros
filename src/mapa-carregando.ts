/**
 * Overlay de carregamento do mapa: mensagens, aria e ciclo aparece → some / erro.
 * Separado de `main.ts` para testar sem MapLibre.
 */

import "./mapa-leitura-ux-moderno.css";

export const TEXTO_CARREGANDO_DADOS = "Carregando dados…";
export const TEXTO_CARREGANDO_MAPA = "Carregando mapa…";
export const TEXTO_ERRO_MAPA =
  "Não foi possível carregar o mapa. Tente recarregar a página.";
export const TEXTO_ERRO_DADOS =
  "Não foi possível carregar os dados do mapa. Tente recarregar a página.";

export type EstadoMapaCarregando = "oculto" | "carregando" | "erro";

export interface ControleMapaCarregando {
  /** Elemento raiz (`#carregando`). */
  el: HTMLElement;
  /** Estado atual (só para testes / debug). */
  estado: () => EstadoMapaCarregando;
  /** Mostra o overlay com mensagem de progresso. */
  mostrar: (mensagem?: string) => void;
  /** Esconde o overlay (fade via CSS `.mapa-carregando--sumindo`). */
  ocultar: () => void;
  /** Mostra mensagem de erro de rede e mantém o overlay visível. */
  erro: (mensagem?: string) => void;
}

const CLASSE_SUMINDO = "mapa-carregando--sumindo";
const CLASSE_ERRO = "mapa-carregando--erro";

function textoDoStatus(raiz: HTMLElement): HTMLElement | null {
  return (
    raiz.querySelector<HTMLElement>(".mapa-carregando-texto") ??
    (raiz.tagName === "P" ? raiz : null)
  );
}

/**
 * Liga o controle ao elemento do overlay (já no HTML ou criado nos testes).
 */
export function ligarMapaCarregando(
  el: HTMLElement,
  opcoes: { reduzirMovimento?: boolean } = {},
): ControleMapaCarregando {
  let estado: EstadoMapaCarregando = el.hidden ? "oculto" : "carregando";
  let timerSumir: ReturnType<typeof setTimeout> | null = null;
  const reduzir =
    opcoes.reduzirMovimento ??
    (typeof matchMedia === "function" &&
      matchMedia("(prefers-reduced-motion: reduce)").matches);

  const limparTimer = () => {
    if (timerSumir !== null) {
      clearTimeout(timerSumir);
      timerSumir = null;
    }
  };

  const aplicarMensagem = (mensagem: string) => {
    const texto = textoDoStatus(el);
    if (texto) texto.textContent = mensagem;
    else el.textContent = mensagem;
    el.setAttribute("aria-label", mensagem);
  };

  const mostrar = (mensagem = TEXTO_CARREGANDO_MAPA) => {
    limparTimer();
    el.classList.remove(CLASSE_SUMINDO, CLASSE_ERRO);
    el.setAttribute("aria-live", "polite");
    aplicarMensagem(mensagem);
    el.hidden = false;
    el.setAttribute("aria-busy", "true");
    estado = "carregando";
  };

  const ocultar = () => {
    limparTimer();
    if (el.hidden && estado === "oculto") return;
    el.setAttribute("aria-busy", "false");
    el.classList.remove(CLASSE_ERRO);
    const concluir = () => {
      el.hidden = true;
      el.classList.remove(CLASSE_SUMINDO);
      estado = "oculto";
      timerSumir = null;
    };
    if (reduzir) {
      concluir();
      return;
    }
    el.classList.add(CLASSE_SUMINDO);
    timerSumir = setTimeout(concluir, 220);
  };

  const erro = (mensagem = TEXTO_ERRO_MAPA) => {
    limparTimer();
    el.classList.remove(CLASSE_SUMINDO);
    el.classList.add(CLASSE_ERRO);
    // Erro precisa de anúncio imediato (assertive) sem manter aria-busy.
    el.setAttribute("aria-live", "assertive");
    aplicarMensagem(mensagem);
    el.hidden = false;
    el.setAttribute("aria-busy", "false");
    estado = "erro";
  };

  // Garante atributos de acessibilidade mesmo se o HTML estiver mínimo.
  if (!el.getAttribute("role")) el.setAttribute("role", "status");
  if (!el.getAttribute("aria-live")) el.setAttribute("aria-live", "polite");
  if (estado === "carregando") el.setAttribute("aria-busy", "true");

  return {
    el,
    estado: () => estado,
    mostrar,
    ocultar,
    erro,
  };
}
