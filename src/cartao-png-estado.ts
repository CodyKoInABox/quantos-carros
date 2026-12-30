/**
 * Estado visual/acessível compartilhado dos botões de cartão PNG.
 * Módulo leve (sem Canvas) — importado só por chunks lazy (botão imagem / PNG).
 */

export const TEXTO_GERANDO_CARTAO = "Gerando…";
export const TEXTO_ERRO_CARTAO_IMAGEM = "Erro ao gerar";

export type EstadoBotaoCartaoPng =
  "ocioso" | "gerando" | "sucesso" | "erro" | "cancelado";

/**
 * Aplica estado visual/acessível no botão PNG (aria-busy, data-estado, rótulo).
 * Usa `aria-disabled` (não `disabled`) para manter o foco no teclado.
 */
export function definirEstadoBotaoCartaoPng(
  botao: HTMLButtonElement,
  estado: EstadoBotaoCartaoPng,
  rotuloOcioso: string,
  mensagem?: string,
): void {
  const status = botao
    .closest("p, div, nav, header, section, li, span")
    ?.querySelector<HTMLElement>("[data-cartao-png-status]");

  if (estado === "ocioso" || estado === "cancelado") {
    botao.removeAttribute("aria-busy");
    botao.removeAttribute("aria-disabled");
    botao.removeAttribute("data-cartao-png-estado");
    botao.textContent = rotuloOcioso;
    if (status) status.textContent = "";
    return;
  }

  if (estado === "gerando") {
    botao.setAttribute("aria-busy", "true");
    botao.setAttribute("aria-disabled", "true");
    botao.dataset.cartaoPngEstado = "gerando";
    const texto = mensagem ?? TEXTO_GERANDO_CARTAO;
    botao.textContent = texto;
    if (status) status.textContent = texto;
    return;
  }

  if (estado === "sucesso") {
    botao.setAttribute("aria-busy", "true");
    botao.setAttribute("aria-disabled", "true");
    botao.dataset.cartaoPngEstado = "sucesso";
    const texto = mensagem ?? TEXTO_GERANDO_CARTAO;
    botao.textContent = texto;
    if (status) status.textContent = texto;
    return;
  }

  botao.setAttribute("aria-busy", "true");
  botao.setAttribute("aria-disabled", "true");
  botao.dataset.cartaoPngEstado = "erro";
  const texto = mensagem ?? TEXTO_ERRO_CARTAO_IMAGEM;
  botao.textContent = texto;
  if (status) status.textContent = texto;
}

/**
 * Feedback tipado para Baixar/Copiar cartão (mensagens padrão em pt-BR).
 */
export function aplicarFeedbackBotaoCartao(
  botao: HTMLButtonElement,
  estado: EstadoBotaoCartaoPng,
  opcoes: {
    rotuloOcioso: string;
    copiar?: boolean;
    mensagem?: string;
    textoSucessoBaixar?: string;
    textoSucessoCopiar?: string;
    textoErroBaixar?: string;
    textoErroCopiar?: string;
  },
): void {
  const copiar = opcoes.copiar === true;
  let mensagem = opcoes.mensagem;
  if (mensagem === undefined) {
    if (estado === "gerando") mensagem = TEXTO_GERANDO_CARTAO;
    else if (estado === "sucesso") {
      mensagem = copiar
        ? (opcoes.textoSucessoCopiar ?? "Imagem copiada")
        : (opcoes.textoSucessoBaixar ?? "Cartão baixado");
    } else if (estado === "erro") {
      mensagem = copiar
        ? (opcoes.textoErroCopiar ?? "Erro ao copiar")
        : (opcoes.textoErroBaixar ?? "Erro ao baixar");
    }
  }
  definirEstadoBotaoCartaoPng(
    botao,
    estado,
    opcoes.rotuloOcioso,
    mensagem ??
      (estado === "erro" ? TEXTO_ERRO_CARTAO_IMAGEM : TEXTO_GERANDO_CARTAO),
  );
}
