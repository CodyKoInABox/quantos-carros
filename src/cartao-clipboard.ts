/**
 * Helpers compartilhados: canvas → Blob PNG e cópia para a área de
 * transferência com fallback automático para download.
 */

import "./cartao-png-ui-moderno.css";
import { baixarBlob, canvasParaBlob } from "./exportar-mapa-png";

export type ResultadoCopiaCartao = "copiado" | "baixado";

/** Alias explícito: canvas → Blob `image/png`. */
export function canvasParaBlobPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return canvasParaBlob(canvas);
}

type ClipboardEscrita = {
  write(items: ClipboardItem[]): Promise<void>;
};

type ClipboardItemCtor = new (items: Record<string, Blob>) => ClipboardItem;

/**
 * Tenta copiar o PNG do canvas para a área de transferência.
 * Se `ClipboardItem` / `navigator.clipboard.write` não existirem ou a escrita
 * falhar (permissão / contexto inseguro), baixa o arquivo automaticamente.
 */
export async function copiarCanvasPngOuBaixar(
  canvas: HTMLCanvasElement,
  nomeArquivo: string,
  doc: Document = document,
  clipboard: ClipboardEscrita | undefined = typeof navigator !== "undefined" &&
  navigator.clipboard &&
  typeof navigator.clipboard.write === "function"
    ? navigator.clipboard
    : undefined,
  ClipboardItemCtor: ClipboardItemCtor | undefined = typeof ClipboardItem !==
  "undefined"
    ? ClipboardItem
    : undefined,
): Promise<ResultadoCopiaCartao> {
  const blob = await canvasParaBlobPng(canvas);
  if (clipboard && ClipboardItemCtor) {
    try {
      await clipboard.write([new ClipboardItemCtor({ "image/png": blob })]);
      return "copiado";
    } catch {
      // Sem permissão ou fora de contexto seguro: cai no download.
    }
  }
  baixarBlob(blob, nomeArquivo, doc);
  return "baixado";
}
