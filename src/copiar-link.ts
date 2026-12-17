/**
 * Botão "Copiar link": copia o endereço atual da página (com os filtros da URL)
 * e mostra "Link copiado!" por 2 segundos.
 */

export const TEXTO_COPIADO = "Link copiado!";
export const TEXTO_FALHOU = "Não foi possível copiar";
export const TEMPO_AVISO_MS = 2000;

/** HTML do botão e do aviso (lido por leitores de tela via aria-live). */
export function botaoCopiarLink(): string {
  return (
    '<span class="copiar-link-area">' +
    '<button type="button" class="copiar-link" data-copiar-link title="Copiar o link desta página">Copiar link</button>' +
    '<span class="copiar-link-status" data-copiar-status role="status" aria-live="polite"></span>' +
    "</span>"
  );
}

type AreaTransferencia =
  { writeText(texto: string): Promise<void> } | undefined;

/** Copia com a API da área de transferência; se não der, usa um textarea escondido. */
export async function copiarTexto(
  texto: string,
  clipboard: AreaTransferencia = typeof navigator !== "undefined"
    ? navigator.clipboard
    : undefined,
  doc: Document | undefined = typeof document !== "undefined"
    ? document
    : undefined,
): Promise<boolean> {
  if (clipboard && typeof clipboard.writeText === "function") {
    try {
      await clipboard.writeText(texto);
      return true;
    } catch {
      // Sem permissão ou fora de contexto seguro: tenta o modo antigo.
    }
  }
  if (!doc || typeof doc.execCommand !== "function") return false;
  const area = doc.createElement("textarea");
  area.value = texto;
  area.setAttribute("readonly", "");
  area.style.position = "fixed";
  area.style.top = "0";
  area.style.left = "0";
  area.style.opacity = "0";
  doc.body.appendChild(area);
  const ativo = doc.activeElement as HTMLElement | null;
  try {
    area.select();
    area.setSelectionRange(0, texto.length);
    return doc.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
    ativo?.focus?.();
  }
}

const temporizadores = new WeakMap<Element, ReturnType<typeof setTimeout>>();

/** Mostra a mensagem ao lado do botão e a apaga depois de 2 segundos. */
export function mostrarAviso(botao: Element, mensagem: string): void {
  const status = botao.parentElement?.querySelector("[data-copiar-status]");
  if (!status) return;
  status.textContent = mensagem;
  const anterior = temporizadores.get(status);
  if (anterior) clearTimeout(anterior);
  temporizadores.set(
    status,
    setTimeout(() => {
      status.textContent = "";
      temporizadores.delete(status);
    }, TEMPO_AVISO_MS),
  );
}

let ligado = false;

/** Liga o clique em qualquer botão "Copiar link" da página (uma vez só). */
export function ligarCopiarLink(doc: Document = document): void {
  if (ligado) return;
  ligado = true;
  doc.addEventListener("click", (ev) => {
    const alvo = ev.target as Element | null;
    const botao = alvo?.closest?.("[data-copiar-link]");
    if (!botao) return;
    void copiarTexto(window.location.href).then((ok) =>
      mostrarAviso(botao, ok ? TEXTO_COPIADO : TEXTO_FALHOU),
    );
  });
}
