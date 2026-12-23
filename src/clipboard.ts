/**
 * Cópia para a área de transferência (Clipboard API + fallback textarea).
 * Módulo pequeno para evitar ciclo entre copiar-link e compartilhar.
 */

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
