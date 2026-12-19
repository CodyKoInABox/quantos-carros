/** Escapa texto para inserir em HTML. */
export function esc(texto: string): string {
  return texto.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}

/**
 * Mesmo escape de `esc`, com o nome usado pelos presets do mapa. Fica aqui (e não em
 * `municipio.ts`) para que módulos leves não precisem carregar a página do município.
 */
export const escaparHtml = esc;
