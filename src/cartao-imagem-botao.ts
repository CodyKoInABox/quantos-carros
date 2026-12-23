/**
 * Botão discreto "Cartão PNG" / "Baixar cartão PNG" das barras de ações rápidas.
 * O gerador Canvas fica em `cartao-imagem.ts` e só carrega no clique.
 */

export const TEXTO_BOTAO_CARTAO_IMAGEM = "Cartão PNG";
export const TEXTO_BOTAO_BAIXAR_CARTAO_IMAGEM = "Baixar cartão PNG";
export const TEXTO_BOTAO_BAIXAR_IMAGEM = "Baixar imagem";
export const TEXTO_IMAGEM_BAIXADA = "Imagem baixada";
export const TEXTO_IMAGEM_COMPARTILHADA = "Imagem compartilhada";
export const TEMPO_FEEDBACK_CARTAO_IMAGEM_MS = 1800;
export const TITLE_CARTAO_IMAGEM =
  "Baixar cartão PNG 1200×630 para compartilhar";

/** HTML do botão (mesmo alvo de toque das demais ações rápidas). */
export function botaoCartaoImagem(
  classe = "copiar-link mun-acao cartao-imagem",
  rotulo: string = TEXTO_BOTAO_CARTAO_IMAGEM,
  ariaLabel: string = TITLE_CARTAO_IMAGEM,
): string {
  return (
    `<button type="button" class="${classe}" data-cartao-imagem ` +
    `title="${TITLE_CARTAO_IMAGEM}" aria-label="${ariaLabel}">${rotulo}</button>`
  );
}

/**
 * Liga o clique do botão visível: importa `cartao-imagem` sob demanda e
 * delega a geração/compartilhamento ao callback.
 */
export function ligarCartaoImagem(
  container: ParentNode,
  aoClique: (
    api: typeof import("./cartao-imagem"),
  ) => Promise<"compartilhado" | "baixado" | "cancelado" | "falhou">,
): void {
  const botao = container.querySelector<HTMLButtonElement>(
    "[data-cartao-imagem]",
  );
  if (!botao || botao.dataset.cartaoImagemLigado === "1") return;
  botao.dataset.cartaoImagemLigado = "1";
  botao.addEventListener("click", () => {
    if (botao.disabled) return;
    botao.disabled = true;
    botao.setAttribute("aria-busy", "true");
    const rotulo = botao.textContent;
    botao.textContent = "Gerando…";
    void import("./cartao-imagem")
      .then(async (api) => {
        const resultado = await aoClique(api);
        if (resultado === "compartilhado") {
          botao.textContent = TEXTO_IMAGEM_COMPARTILHADA;
        } else if (resultado === "baixado") {
          botao.textContent = TEXTO_IMAGEM_BAIXADA;
        } else if (resultado === "cancelado") {
          botao.textContent = rotulo || TEXTO_BOTAO_CARTAO_IMAGEM;
          return;
        } else {
          botao.textContent = "Erro ao gerar";
          await new Promise((r) => setTimeout(r, 2500));
          return;
        }
        await new Promise((r) =>
          setTimeout(r, TEMPO_FEEDBACK_CARTAO_IMAGEM_MS),
        );
      })
      .catch((erro: unknown) => {
        console.error(erro);
        botao.textContent = "Erro ao gerar";
        return new Promise((r) => setTimeout(r, 2500));
      })
      .finally(() => {
        botao.disabled = false;
        botao.removeAttribute("aria-busy");
        botao.textContent = rotulo || TEXTO_BOTAO_CARTAO_IMAGEM;
      });
  });
}
