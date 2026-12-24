/**
 * Exporta o mapa atual como PNG pronto para publicação: título da visão, subtítulo com o
 * recorte e o período, o mapa, a legenda de cores e a fonte. Usa só Canvas 2D, sem bibliotecas.
 * Carregado sob demanda no clique em "Salvar imagem".
 */

import "./compartilhar-moderno.css";
import "./graficos-export-ux-moderno.css";
import { periodoCurto, slug } from "./png-texto";

export { periodoCurto, slug };

export type TemaExportacao = "claro" | "escuro";

export interface ItemLegenda {
  cor: string;
  rotulo: string;
}

export interface LegendaLida {
  titulo: string;
  itens: ItemLegenda[];
  nota: string;
}

export interface CoresExportacao {
  fundo: string;
  texto: string;
  textoSuave: string;
  borda: string;
  bordaAmostra: string;
}

export const CORES_EXPORTACAO: Record<TemaExportacao, CoresExportacao> = {
  claro: {
    fundo: "#ffffff",
    texto: "#1f2328",
    textoSuave: "#57606a",
    borda: "#d0d7de",
    bordaAmostra: "rgba(0, 0, 0, 0.25)",
  },
  escuro: {
    fundo: "#0f172a",
    texto: "#e2e8f0",
    textoSuave: "#a3b1c2",
    borda: "#334155",
    bordaAmostra: "rgba(255, 255, 255, 0.35)",
  },
};

export const SITE = "codykoinabox.github.io/quantos-carros";

const MESES_LONGOS = [
  "janeiro",
  "fevereiro",
  "marco",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
] as const;

const MESES_CURTOS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

function normalizarMesPt(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/**
 * Mês de referência válido para nome de arquivo (`YYYY-MM`), ou null.
 * Aceita ISO (`2026-10`), mês longo (`outubro de 2026`) e curto (`out/2026`).
 * Faixas de crescimento (`dez/2013 → out/2026`) devolvem null.
 */
export function mesReferenciaParaArquivo(
  mes: string | null | undefined,
): string | null {
  const bruto = (mes ?? "").replace(/\s+/g, " ").trim();
  if (!bruto) return null;

  const iso = /^(\d{4})-(\d{2})$/.exec(bruto);
  if (iso) {
    const mm = Number(iso[2]);
    if (mm >= 1 && mm <= 12) return `${iso[1]}-${iso[2]}`;
    return null;
  }

  const longo = /^([\p{L}]+)\s+de\s+(\d{4})$/u.exec(bruto);
  if (longo) {
    const nome = normalizarMesPt(longo[1]!);
    const idx = MESES_LONGOS.findIndex(
      (m) => m === nome || (nome.length >= 3 && m.startsWith(nome)),
    );
    if (idx >= 0) return `${longo[2]}-${String(idx + 1).padStart(2, "0")}`;
    return null;
  }

  const curto = /^([\p{L}]{3})\/(\d{4})$/u.exec(bruto);
  if (curto) {
    const abrev = normalizarMesPt(curto[1]!);
    const idx = MESES_CURTOS.findIndex((m) => m === abrev);
    if (idx >= 0) return `${curto[2]}-${String(idx + 1).padStart(2, "0")}`;
  }

  return null;
}

/** Lê `data-tema` do documento (`escuro` ou claro por omissão). */
export function temaExportacaoDoDocumento(
  doc: Pick<Document, "documentElement"> = document,
): TemaExportacao {
  return doc.documentElement.getAttribute("data-tema") === "escuro"
    ? "escuro"
    : "claro";
}

/** Paleta sólida do PNG conforme o tema ativo. */
export function coresExportacaoDoTema(tema: TemaExportacao): CoresExportacao {
  return CORES_EXPORTACAO[tema];
}

/** Lê título, amostras e rótulos da legenda que está na tela. */
export function lerLegenda(legenda: ParentNode): LegendaLida {
  const titulo = legenda.querySelector("h2")?.textContent?.trim() ?? "";
  const itens: ItemLegenda[] = [];
  for (const li of legenda.querySelectorAll("li")) {
    const amostra = li.querySelector<HTMLElement>(".cor");
    const cor =
      amostra?.style.background || amostra?.style.backgroundColor || "";
    const rotulo = (li.textContent ?? "").replace(/\s+/g, " ").trim();
    if (rotulo) itens.push({ cor: cor || "#e0e0e0", rotulo });
  }
  const nota =
    legenda.querySelector(".legenda-nota")?.textContent?.trim() ?? "";
  return { titulo, itens, nota };
}

/** Recorte do mapa: o rótulo do foco (estado, região ou cidade) ou "Brasil". */
export function lerEscopo(avisoFoco: HTMLElement | null): string {
  if (!avisoFoco || avisoFoco.hidden) return "Brasil";
  const rotulo = avisoFoco.querySelector("strong")?.textContent?.trim();
  return rotulo || "Brasil";
}

/** Subtítulo: "Brasil · out/2026", "São Paulo · dez/2020" etc. */
export function montarSubtitulo(escopo: string, notaPeriodo: string): string {
  return [escopo.trim() || "Brasil", periodoCurto(notaPeriodo)]
    .filter((p) => p.length > 0)
    .join(" · ");
}

/** Rodapé legível: SENATRAN (+ mês), IBGE e site. */
export function textoFonte(mesReferencia: string): string {
  const mes = periodoCurto(mesReferencia);
  return `Fonte: SENATRAN${mes ? ` (${mes})` : ""} · IBGE · ${SITE}`;
}

/**
 * `quantos-carros-mapa-<título>-<recorte>-<YYYY-MM|período>.png`.
 * Prefere `YYYY-MM` quando o mês de referência (ou a nota) for parseável;
 * faixas de crescimento continuam no slug descritivo.
 */
export function nomeArquivoPng(
  titulo: string,
  escopo: string,
  notaPeriodo: string,
  mesReferencia?: string | null,
): string {
  const mesIso =
    mesReferenciaParaArquivo(mesReferencia) ??
    mesReferenciaParaArquivo(notaPeriodo);
  const periodo = mesIso ?? periodoCurto(notaPeriodo);
  const partes = [titulo, escopo || "Brasil", periodo]
    .map(slug)
    .filter((p) => p.length > 0);
  const corpo = partes.join("-").slice(0, 120).replace(/-+$/g, "");
  return `quantos-carros-mapa-${corpo || "brasil"}.png`;
}

export interface OpcoesComposicao {
  mapa: CanvasImageSource & { width: number; height: number };
  /** Tamanho do mapa em pixels CSS (para manter a proporção e a nitidez). */
  larguraCss: number;
  alturaCss: number;
  titulo: string;
  subtitulo: string;
  legenda: ItemLegenda[];
  fonte: string;
  tema: TemaExportacao;
}

/** Escala do PNG: pelo menos 2× os pixels CSS, sem reduzir o que o mapa já desenhou. */
export function escalaExportacao(
  larguraMapaPx: number,
  larguraCss: number,
): number {
  if (!(larguraCss > 0)) return 2;
  return Math.max(2, larguraMapaPx / larguraCss);
}

type Ctx = CanvasRenderingContext2D;

function quebrarTexto(ctx: Ctx, texto: string, largura: number): string[] {
  const palavras = texto.split(/\s+/).filter(Boolean);
  const linhas: string[] = [];
  let atual = "";
  for (const p of palavras) {
    const tentativa = atual ? `${atual} ${p}` : p;
    if (atual && ctx.measureText(tentativa).width > largura) {
      linhas.push(atual);
      atual = p;
    } else atual = tentativa;
  }
  if (atual) linhas.push(atual);
  return linhas.length ? linhas : [""];
}

interface ItemMedido extends ItemLegenda {
  largura: number;
}

/** Distribui os itens da legenda em linhas que cabem na largura. */
export function distribuirLegenda(
  itens: ItemMedido[],
  largura: number,
  espaco: number,
): ItemMedido[][] {
  const linhas: ItemMedido[][] = [];
  let linha: ItemMedido[] = [];
  let usado = 0;
  for (const item of itens) {
    const precisa = linha.length ? espaco + item.largura : item.largura;
    if (linha.length && usado + precisa > largura) {
      linhas.push(linha);
      linha = [item];
      usado = item.largura;
    } else {
      linha.push(item);
      usado += precisa;
    }
  }
  if (linha.length) linhas.push(linha);
  return linhas;
}

/** Monta o PNG completo num canvas fora da tela. */
export function comporImagemMapa(o: OpcoesComposicao): HTMLCanvasElement {
  const cores = coresExportacaoDoTema(o.tema);
  const s = escalaExportacao(o.mapa.width, o.larguraCss);
  const mapaW = Math.round(o.larguraCss * s);
  const mapaH = Math.round(o.alturaCss * s);
  const margem = Math.round(28 * s);
  // Em telas estreitas, a imagem fica larga o bastante para a linha da fonte não ser cortada.
  const medidorFonte = document.createElement("canvas").getContext("2d");
  if (medidorFonte) {
    const fpx = Math.max(12, Math.min(16, o.larguraCss / 70)) * 0.9;
    medidorFonte.font =
      "400 " + Math.round(fpx * s) + "px system-ui, sans-serif";
  }
  const larguraFonte = medidorFonte
    ? Math.ceil(medidorFonte.measureText(o.fonte).width)
    : 0;
  const largura = Math.max(mapaW, larguraFonte) + margem * 2;
  const util = largura - margem * 2;
  const xMapa = margem + Math.round((util - mapaW) / 2);

  const medida = medidorFonte;
  if (!medida) throw new Error("Canvas 2D indisponível");
  // Fonte legível em exportação (sistema; sem depender de webfonts).
  const fonte = (peso: string, px: number) =>
    `${peso} ${Math.round(px * s)}px system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`;

  const tituloPx = Math.max(20, Math.min(34, o.larguraCss / 34));
  const subPx = tituloPx * 0.58;
  const legPx = Math.max(12, Math.min(16, o.larguraCss / 70));
  const fonteePx = Math.max(11, legPx * 0.95);

  medida.font = fonte("700", tituloPx);
  const linhasTitulo = quebrarTexto(medida, o.titulo || "Mapa", util);
  medida.font = fonte("400", subPx);
  const linhasSub = o.subtitulo ? quebrarTexto(medida, o.subtitulo, util) : [];

  const amostraL = Math.round(legPx * 1.5 * s);
  const amostraA = Math.round(legPx * 1.05 * s);
  const gapAmostra = Math.round(legPx * 0.45 * s);
  const espacoItens = Math.round(legPx * 1.3 * s);
  medida.font = fonte("400", legPx);
  const medidos: ItemMedido[] = o.legenda.map((i) => ({
    ...i,
    largura: amostraL + gapAmostra + medida.measureText(i.rotulo).width,
  }));
  const linhasLegenda = distribuirLegenda(medidos, util, espacoItens);
  const alturaLinhaLeg = Math.round(legPx * 1.7 * s);

  const altTitulo = Math.round(tituloPx * 1.25 * s);
  const altSub = Math.round(subPx * 1.4 * s);
  const cabecalho =
    margem +
    linhasTitulo.length * altTitulo +
    linhasSub.length * altSub +
    Math.round(14 * s);
  const rodapeLegenda =
    Math.round(18 * s) +
    linhasLegenda.length * alturaLinhaLeg +
    Math.round(10 * s) +
    Math.round(fonteePx * 1.6 * s) +
    margem;
  const altura = cabecalho + mapaH + rodapeLegenda;

  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível");

  // Fundo sólido explícito do tema (evita transparência ao abrir/compartilhar).
  ctx.globalAlpha = 1;
  ctx.fillStyle = cores.fundo;
  ctx.fillRect(0, 0, largura, altura);

  ctx.textBaseline = "top";
  ctx.fillStyle = cores.texto;
  ctx.font = fonte("700", tituloPx);
  let y = margem;
  for (const linha of linhasTitulo) {
    ctx.fillText(linha, margem, y);
    y += altTitulo;
  }
  ctx.fillStyle = cores.textoSuave;
  ctx.font = fonte("400", subPx);
  for (const linha of linhasSub) {
    ctx.fillText(linha, margem, y + Math.round(2 * s));
    y += altSub;
  }

  // Mapa, sem distorção: o canvas de origem é desenhado no tamanho CSS × escala.
  const yMapa = cabecalho;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(o.mapa, xMapa, yMapa, mapaW, mapaH);
  ctx.strokeStyle = cores.borda;
  ctx.lineWidth = Math.max(1, Math.round(s));
  ctx.strokeRect(xMapa - 0.5, yMapa - 0.5, mapaW + 1, mapaH + 1);

  // Legenda horizontal, centralizada em cada linha.
  y = yMapa + mapaH + Math.round(18 * s);
  ctx.font = fonte("400", legPx);
  ctx.textBaseline = "middle";
  for (const linha of linhasLegenda) {
    const total =
      linha.reduce((a, i) => a + i.largura, 0) +
      espacoItens * (linha.length - 1);
    let x = margem + Math.max(0, (util - total) / 2);
    const yc = y + alturaLinhaLeg / 2;
    for (const item of linha) {
      ctx.fillStyle = item.cor;
      ctx.fillRect(x, yc - amostraA / 2, amostraL, amostraA);
      ctx.strokeStyle = cores.bordaAmostra;
      ctx.lineWidth = Math.max(1, Math.round(s * 0.75));
      ctx.strokeRect(x, yc - amostraA / 2, amostraL, amostraA);
      ctx.fillStyle = cores.texto;
      ctx.fillText(item.rotulo, x + amostraL + gapAmostra, yc);
      x += item.largura + espacoItens;
    }
    y += alturaLinhaLeg;
  }

  y += Math.round(10 * s);
  ctx.font = fonte("400", fonteePx);
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "top";
  ctx.fillText(o.fonte, margem, y);
  return canvas;
}

export function canvasParaBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob && blob.size > 0) resolve(blob);
      else reject(new Error("Não foi possível gerar o PNG"));
    }, "image/png");
  });
}

export function baixarBlob(blob: Blob, nome: string, doc: Document = document) {
  const url = URL.createObjectURL(blob);
  const a = doc.createElement("a");
  a.href = url;
  a.download = nome;
  a.rel = "noopener";
  doc.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** true se a imagem capturada parece vazia (tudo transparente ou uma cor só). */
export function imagemVazia(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext("2d");
  if (!ctx || canvas.width === 0 || canvas.height === 0) return true;
  const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const passo = Math.max(4, Math.floor(d.length / 4 / 5000)) * 4;
  let primeira = -1;
  for (let i = 0; i < d.length; i += passo) {
    if (d[i + 3] === 0) continue;
    const v = (d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!;
    if (primeira === -1) primeira = v;
    else if (v !== primeira) return false;
  }
  return true;
}
