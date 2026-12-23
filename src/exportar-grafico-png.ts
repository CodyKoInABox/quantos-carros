/**
 * Exporta o gráfico de evolução (SVG) como PNG pronto para publicação: título,
 * subtítulo, legenda (se houver), o gráfico e a fonte. Usa só Canvas 2D, sem
 * bibliotecas. Carregado sob demanda no clique em "Salvar gráfico".
 *
 * As cores do SVG vêm de CSS (`var(--cor-…)`); ao serializar para um blob
 * isolado elas precisam ser resolvidas com `getComputedStyle` / inlining.
 */

import {
  copiarCanvasPngOuBaixar,
  type ResultadoCopiaCartao,
} from "./cartao-clipboard";
import {
  baixarBlob,
  canvasParaBlob,
  CORES_EXPORTACAO,
  distribuirLegenda,
  slug,
  textoFonte,
  type ItemLegenda,
  type TemaExportacao,
} from "./exportar-mapa-png";
import {
  ESCALA_EXPORTACAO_GRAFICO,
  TEMPO_FEEDBACK_GRAFICO_MS,
  TEXTO_BOTAO_COPIAR_GRAFICO,
  TEXTO_BOTAO_SALVAR_GRAFICO,
  TEXTO_IMAGEM_BAIXADA,
  TEXTO_IMAGEM_COPIADA,
  coresFundoDoTema,
  nomeArquivoExportacaoGrafico,
  prepararSvgXmlParaExportacao,
  resolverVarsCss,
  type TemaExportacaoGrafico,
} from "./salvar-grafico";

export type { TemaExportacao, ItemLegenda, ResultadoCopiaCartao };

export {
  textoFonte,
  slug,
  resolverVarsCss,
  prepararSvgXmlParaExportacao,
  ESCALA_EXPORTACAO_GRAFICO,
  TEMPO_FEEDBACK_GRAFICO_MS,
  TEXTO_BOTAO_COPIAR_GRAFICO,
  TEXTO_BOTAO_SALVAR_GRAFICO,
  TEXTO_IMAGEM_BAIXADA,
  TEXTO_IMAGEM_COPIADA,
};

/** Propriedades CSS relevantes para o desenho do SVG. */
const PROPS_SVG = [
  "fill",
  "stroke",
  "stroke-width",
  "stroke-dasharray",
  "stroke-linejoin",
  "stroke-linecap",
  "fill-opacity",
  "stroke-opacity",
  "opacity",
  "font-size",
  "font-family",
  "font-weight",
  "text-anchor",
] as const;

/** Lê variáveis CSS customizadas de um elemento (em geral `:root` / `html`). */
export function lerVariaveisCss(
  el: Element,
  nomes: readonly string[],
  win: Window & typeof globalThis = window,
): Record<string, string> {
  const cs = win.getComputedStyle(el);
  const out: Record<string, string> = {};
  for (const n of nomes) {
    const v = cs.getPropertyValue(n).trim();
    if (v) out[n] = v;
  }
  return out;
}

/**
 * "São Paulo – SP" → "São Paulo (SP)"; tira o prefixo "Comparando: ".
 * Mantém "Brasil", "Região Norte", "São Paulo (SP)" etc.
 */
export function formatarLugarTitulo(h2: string): string {
  const t = h2.trim().replace(/^Comparando:\s*/i, "");
  const m = /^(.+?)\s+[–-]\s+([A-Z]{2})$/u.exec(t);
  if (m) return `${m[1]} (${m[2]})`;
  return t || "Brasil";
}

export function montarTituloGrafico(lugar: string): string {
  return `Evolução da frota — ${formatarLugarTitulo(lugar)}`;
}

/** "2013 → 2026 · Total de veículos" / "Índice (2013 = 100)". */
export function montarSubtituloGrafico(
  periodo: string,
  metrica: string,
): string {
  return [periodo.trim(), metrica.trim()]
    .filter((p) => p.length > 0)
    .join(" · ");
}

/**
 * `quantos-carros-evolucao-<slug>.png`.
 * Aceita partes de slug; se a última for `YYYY-MM`, preserva no nome.
 * Preferir `nomeArquivoExportacaoGrafico` quando houver mês/formato explícitos.
 */
export function nomeArquivoGrafico(...partes: string[]): string {
  const ultima = partes[partes.length - 1];
  const mes =
    ultima && /^\d{4}-\d{2}$/.test(ultima.trim()) ? ultima.trim() : null;
  const base = mes ? partes.slice(0, -1) : partes;
  return nomeArquivoExportacaoGrafico(base, {
    mesReferencia: mes,
    formato: "png",
  });
}

/** Extrai anos do título da seção, ex.: "(2013–2026)" → "2013 → 2026". */
export function periodoDoTituloSecao(tituloH3: string): string {
  const m = /(\d{4})\s*[–-]\s*(\d{4})/.exec(tituloH3);
  return m ? `${m[1]} → ${m[2]}` : "2013 → 2026";
}

/** Rótulo da métrica a partir dos controles da seção. */
export function lerMetricaDaSecao(secao: ParentNode): string {
  const modoCmp = secao.querySelector<HTMLInputElement>(
    'input[name="cmp-modo"]:checked',
  );
  if (modoCmp?.value === "indice") return "Índice (2013 = 100)";
  if (modoCmp?.value === "absoluto") return "Total de veículos";

  const modoLug = secao.querySelector<HTMLInputElement>(
    'input[name="lug-modo"]:checked',
  );
  const sel =
    secao.querySelector<HTMLSelectElement>(
      "select.ev-coluna, select.br-coluna, select.lug-coluna",
    ) ?? secao.querySelector<HTMLSelectElement>("select");
  const rotulo =
    sel?.selectedOptions[0]?.textContent?.trim() || sel?.value || "Total";
  const metricaBase =
    !rotulo || /^total$/i.test(rotulo) ? "Total de veículos" : rotulo;

  if (modoLug?.value === "indice") return "Índice (início = 100)";
  if (modoLug?.value === "absoluto") return metricaBase;

  const visao = secao.querySelector<HTMLInputElement>(
    'input[name="ev-visao"]:checked, input[name="br-visao"]:checked, input[name="lug-visao"]:checked',
  );
  if (visao?.value === "mensal") return metricaBase;
  return metricaBase;
}

/** Período curto a partir da visão selecionada e do h3. */
export function lerPeriodoDaSecao(secao: ParentNode): string {
  const visao = secao.querySelector<HTMLInputElement>(
    'input[name="ev-visao"]:checked, input[name="br-visao"]:checked, input[name="lug-visao"]:checked',
  );
  if (visao?.value === "mensal") return "Últimos 12 meses";
  const h3 = secao.querySelector("h3")?.textContent ?? "";
  return periodoDoTituloSecao(h3);
}

/** Itens da legenda `.cmp-legenda` (cor da amostra + rótulo). */
export function lerLegendaGrafico(secao: ParentNode): ItemLegenda[] {
  const itens: ItemLegenda[] = [];
  for (const li of secao.querySelectorAll(".cmp-legenda li")) {
    const linha = li.querySelector("line");
    const cor =
      linha?.getAttribute("stroke") ||
      (linha ? getComputedStyle(linha).stroke : "") ||
      "#888";
    const rotulo = (li.textContent ?? "").replace(/\s+/g, " ").trim();
    if (rotulo) itens.push({ cor: cor === "none" ? "#888" : cor, rotulo });
  }
  return itens;
}

export function lerLugarDaPagina(doc: Document = document): string {
  const h2 =
    doc.querySelector(".municipio-titulo")?.textContent?.trim() ||
    doc.querySelector("#pagina h2, .pagina h2")?.textContent?.trim() ||
    "";
  return formatarLugarTitulo(h2);
}

export interface ContextoGrafico {
  svg: SVGSVGElement;
  titulo: string;
  subtitulo: string;
  legenda: ItemLegenda[];
  slugArquivo: string;
}

/** Lê o SVG vivo e monta título/subtítulo/legenda a partir da seção. */
export function lerContextoGrafico(
  secao: HTMLElement,
  doc: Document = document,
): ContextoGrafico {
  const svg = secao.querySelector<SVGSVGElement>("svg.ev-svg, .ev-grafico svg");
  if (!svg) throw new Error("Gráfico SVG não encontrado");
  const lugar = lerLugarDaPagina(doc);
  const periodo = lerPeriodoDaSecao(secao);
  const metrica = lerMetricaDaSecao(secao);
  const legenda = lerLegendaGrafico(secao);
  return {
    svg,
    titulo: montarTituloGrafico(lugar),
    subtitulo: montarSubtituloGrafico(periodo, metrica),
    legenda,
    slugArquivo: lugar,
  };
}

function listaElementos(raiz: Element): Element[] {
  return [raiz, ...Array.from(raiz.querySelectorAll("*"))];
}

function valorProp(cs: CSSStyleDeclaration, prop: string): string {
  const camel = prop.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
  const v =
    (cs as unknown as Record<string, string>)[camel] ||
    cs.getPropertyValue(prop);
  return (v ?? "").trim();
}

/** Copia fill/stroke/fonte computados do elemento vivo para o clone. */
export function inlineEstilosComputados(
  origem: Element,
  clone: Element,
  win: Window & typeof globalThis = window,
): void {
  const cs = win.getComputedStyle(origem);
  const partes: string[] = [];
  for (const prop of PROPS_SVG) {
    const v = valorProp(cs, prop);
    if (!v || v === "normal" || v === "auto") continue;
    // Evita herdar "stroke: none" inútil em textos; fill none em path é importante.
    if (
      (prop === "stroke-dasharray" && (v === "none" || v === "")) ||
      (prop === "font-weight" && v === "400")
    )
      continue;
    partes.push(`${prop}:${v}`);
    if (
      prop === "fill" ||
      prop === "stroke" ||
      prop === "stroke-width" ||
      prop === "stroke-dasharray" ||
      prop === "text-anchor" ||
      prop === "opacity" ||
      prop === "fill-opacity" ||
      prop === "stroke-opacity"
    ) {
      clone.setAttribute(prop, v);
    }
  }
  if (partes.length) clone.setAttribute("style", partes.join(";"));
}

/**
 * Insere (ou atualiza) o retângulo de fundo sólido no clone do SVG,
 * coerente com o tema claro/escuro ativo.
 */
export function aplicarFundoSolidoNoSvg(
  svg: SVGSVGElement,
  tema: TemaExportacao | TemaExportacaoGrafico,
  doc: Document = document,
): void {
  const fundo = coresFundoDoTema(tema).fundo;
  svg.querySelector("[data-export-fundo]")?.remove();
  const rect = doc.createElementNS("http://www.w3.org/2000/svg", "rect");
  rect.setAttribute("data-export-fundo", "");
  rect.setAttribute("x", "0");
  rect.setAttribute("y", "0");
  rect.setAttribute("width", "100%");
  rect.setAttribute("height", "100%");
  rect.setAttribute("fill", fundo);
  svg.insertBefore(rect, svg.firstChild);
}

/**
 * Clona o SVG com cores resolvidas (sem classes dependentes de CSS da página),
 * fundo sólido do tema e sem alvos/guias de interação.
 */
export function clonarSvgParaExportacao(
  svg: SVGSVGElement,
  win: Window & typeof globalThis = window,
  tema: TemaExportacao | TemaExportacaoGrafico = "claro",
): SVGSVGElement {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  clone.removeAttribute("tabindex");

  const origens = listaElementos(svg);
  const clones = listaElementos(clone);
  const n = Math.min(origens.length, clones.length);
  for (let i = 0; i < n; i++) {
    inlineEstilosComputados(origens[i]!, clones[i]!, win);
  }

  clone
    .querySelectorAll("[hidden], .ev-alvo, .ev-guia")
    .forEach((el) => el.remove());

  aplicarFundoSolidoNoSvg(clone, tema, svg.ownerDocument ?? document);
  return clone;
}

export function serializarSvg(
  svg: SVGSVGElement,
  tema: TemaExportacao | TemaExportacaoGrafico = "claro",
  vars: Readonly<Record<string, string>> = {},
): string {
  const bruto = new XMLSerializer().serializeToString(svg);
  return prepararSvgXmlParaExportacao(bruto, tema, vars);
}

function svgParaDataUrl(svgXml: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgXml)}`;
}

export function carregarImagem(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Não foi possível rasterizar o SVG"));
    img.src = url;
  });
}

export interface OpcoesComposicaoGrafico {
  grafico: CanvasImageSource & { width: number; height: number };
  larguraCss: number;
  alturaCss: number;
  titulo: string;
  subtitulo: string;
  legenda: ItemLegenda[];
  fonte: string;
  tema: TemaExportacao;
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

/** Monta o PNG completo num canvas fora da tela (escala HiDPI 2×). */
export function comporImagemGrafico(
  o: OpcoesComposicaoGrafico,
): HTMLCanvasElement {
  const cores = CORES_EXPORTACAO[o.tema];
  const s = ESCALA_EXPORTACAO_GRAFICO;
  const grafW = Math.round(o.larguraCss * s);
  const grafH = Math.round(o.alturaCss * s);
  const margem = Math.round(28 * s);

  const medidor = document.createElement("canvas").getContext("2d");
  if (!medidor) throw new Error("Canvas 2D indisponível");
  const fonte = (peso: string, px: number) =>
    `${peso} ${Math.round(px * s)}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

  const tituloPx = Math.max(18, Math.min(30, o.larguraCss / 36));
  const subPx = tituloPx * 0.58;
  const legPx = Math.max(12, Math.min(15, o.larguraCss / 72));
  const fontePx = legPx * 0.9;

  medidor.font = fonte("400", fontePx);
  const larguraFonte = Math.ceil(medidor.measureText(o.fonte).width);
  const largura = Math.max(grafW, larguraFonte) + margem * 2;
  const util = largura - margem * 2;
  const xGraf = margem + Math.round((util - grafW) / 2);

  medidor.font = fonte("700", tituloPx);
  const linhasTitulo = quebrarTexto(
    medidor,
    o.titulo || "Evolução da frota",
    util,
  );
  medidor.font = fonte("400", subPx);
  const linhasSub = o.subtitulo ? quebrarTexto(medidor, o.subtitulo, util) : [];

  const amostraL = Math.round(legPx * 1.5 * s);
  const gapAmostra = Math.round(legPx * 0.45 * s);
  const espacoItens = Math.round(legPx * 1.3 * s);
  medidor.font = fonte("400", legPx);
  const medidos: ItemMedido[] = o.legenda.map((i) => ({
    ...i,
    largura: amostraL + gapAmostra + medidor.measureText(i.rotulo).width,
  }));
  const linhasLegenda = distribuirLegenda(medidos, util, espacoItens);
  const alturaLinhaLeg = Math.round(legPx * 1.7 * s);

  const altTitulo = Math.round(tituloPx * 1.25 * s);
  const altSub = Math.round(subPx * 1.4 * s);
  const cabecalho =
    margem +
    linhasTitulo.length * altTitulo +
    linhasSub.length * altSub +
    (linhasLegenda.length
      ? Math.round(12 * s) + linhasLegenda.length * alturaLinhaLeg
      : 0) +
    Math.round(14 * s);
  const rodape = Math.round(16 * s) + Math.round(fontePx * 1.6 * s) + margem;
  const altura = cabecalho + grafH + rodape;

  const canvas = document.createElement("canvas");
  canvas.width = largura;
  canvas.height = altura;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível");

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

  if (linhasLegenda.length) {
    y += Math.round(8 * s);
    ctx.font = fonte("400", legPx);
    ctx.textBaseline = "middle";
    for (const linha of linhasLegenda) {
      const total =
        linha.reduce((a, i) => a + i.largura, 0) +
        espacoItens * (linha.length - 1);
      let x = margem + Math.max(0, (util - total) / 2);
      const yc = y + alturaLinhaLeg / 2;
      for (const item of linha) {
        ctx.strokeStyle = item.cor;
        ctx.lineWidth = Math.max(2, Math.round(s * 1.5));
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(x, yc);
        ctx.lineTo(x + amostraL, yc);
        ctx.stroke();
        ctx.fillStyle = cores.texto;
        ctx.fillText(item.rotulo, x + amostraL + gapAmostra, yc);
        x += item.largura + espacoItens;
      }
      y += alturaLinhaLeg;
    }
    ctx.textBaseline = "top";
  }

  const yGraf = cabecalho;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(o.grafico, xGraf, yGraf, grafW, grafH);
  ctx.strokeStyle = cores.borda;
  ctx.lineWidth = Math.max(1, Math.round(s));
  ctx.strokeRect(xGraf - 0.5, yGraf - 0.5, grafW + 1, grafH + 1);

  y = yGraf + grafH + Math.round(16 * s);
  ctx.font = fonte("400", fontePx);
  ctx.fillStyle = cores.textoSuave;
  ctx.fillText(o.fonte, margem, y);
  return canvas;
}

export interface OpcoesSalvarGrafico {
  secao: HTMLElement;
  mesReferencia: string;
  tema: TemaExportacao;
  doc?: Document;
}

export interface ResultadoGraficoPagina {
  nome: string;
  resultado: ResultadoCopiaCartao;
}

/** Serializa o SVG da seção e monta o canvas PNG (sem baixar nem copiar). */
export async function gerarCanvasGraficoDaSecao(
  o: OpcoesSalvarGrafico,
): Promise<{ canvas: HTMLCanvasElement; nome: string }> {
  const doc = o.doc ?? document;
  const ctx = lerContextoGrafico(o.secao, doc);
  const clone = clonarSvgParaExportacao(ctx.svg, window, o.tema);
  const vb = clone.viewBox.baseVal;
  const larguraCss =
    Number(clone.getAttribute("width")) ||
    vb.width ||
    ctx.svg.clientWidth ||
    600;
  const alturaCss =
    Number(clone.getAttribute("height")) ||
    vb.height ||
    ctx.svg.clientHeight ||
    280;
  clone.setAttribute("width", String(larguraCss));
  clone.setAttribute("height", String(alturaCss));

  const xml = serializarSvg(clone, o.tema);
  const img = await carregarImagem(svgParaDataUrl(xml));
  const canvas = comporImagemGrafico({
    grafico: img,
    larguraCss,
    alturaCss,
    titulo: ctx.titulo,
    subtitulo: ctx.subtitulo,
    legenda: ctx.legenda,
    fonte: textoFonte(o.mesReferencia),
    tema: o.tema,
  });
  return {
    canvas,
    nome: nomeArquivoExportacaoGrafico([ctx.slugArquivo], {
      mesReferencia: o.mesReferencia,
      formato: "png",
    }),
  };
}

/**
 * Serializa o SVG da seção, compõe o PNG e dispara o download.
 * Lança se o SVG estiver ausente ou a rasterização falhar.
 */
export async function salvarGraficoDaSecao(
  o: OpcoesSalvarGrafico,
): Promise<string> {
  const doc = o.doc ?? document;
  const { canvas, nome } = await gerarCanvasGraficoDaSecao(o);
  const blob = await canvasParaBlob(canvas);
  baixarBlob(blob, nome, doc);
  return nome;
}

/**
 * Serializa o SVG da seção, compõe o PNG e copia para a área de transferência
 * (fallback: download via `copiarCanvasPngOuBaixar`).
 */
export async function copiarGraficoDaSecao(
  o: OpcoesSalvarGrafico,
): Promise<ResultadoGraficoPagina> {
  const doc = o.doc ?? document;
  const { canvas, nome } = await gerarCanvasGraficoDaSecao(o);
  const resultado = await copiarCanvasPngOuBaixar(canvas, nome, doc);
  return { nome, resultado };
}
