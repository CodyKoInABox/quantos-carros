/**
 * Cartão visual PNG 1200×630 (Canvas 2D puro, zero deps externas).
 * Carregado sob demanda via `import("./cartao-imagem")` no clique.
 */

import { TEXTO_IMAGEM_BAIXADA } from "./cartao-imagem-botao";
import type { Dados } from "./dados";
import { valoresPorCodigo } from "./dados";
import { mesmaUf, posicao } from "./estatisticas";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { nomeArquivoCartao, periodoCurto, slug } from "./png-texto";
import {
  agregarLugar,
  lugarEstado,
  lugarRegiao,
  porMil,
  posicaoEntre,
  regiaoDaUf,
  regiaoPorSlug,
  resumoPorUf,
  topMunicipios,
  type AgregadoLugar,
  type Lugar,
} from "./regiao-estado";
import { porMilHabitantes } from "./selecao";
import { mostrarToast } from "./toast";

export {
  TEMPO_FEEDBACK_CARTAO_IMAGEM_MS,
  TEXTO_BOTAO_BAIXAR_CARTAO_IMAGEM,
  TEXTO_BOTAO_BAIXAR_IMAGEM,
  TEXTO_BOTAO_CARTAO_IMAGEM,
  TEXTO_IMAGEM_BAIXADA,
  TEXTO_IMAGEM_COMPARTILHADA,
  TITLE_CARTAO_IMAGEM,
  botaoCartaoImagem,
  ligarCartaoImagem,
} from "./cartao-imagem-botao";

export { nomeArquivoCartao, slug };

/** Largura lógica do cartão (OG / redes). */
export const LARGURA_CARTAO_IMAGEM = 1200;
/** Altura lógica do cartão. */
export const ALTURA_CARTAO_IMAGEM = 630;
/** Escala de renderização (2× = nítido em retina / share). */
export const ESCALA_CARTAO_IMAGEM = 2;

export const SITE_CARTAO_IMAGEM = "codykoinabox.github.io/quantos-carros";

export type TemaCartaoImagem = "claro" | "escuro";

export type ResultadoCartaoImagem =
  "compartilhado" | "baixado" | "cancelado" | "falhou";

export interface MetricaCartaoImagem {
  rotulo: string;
  valor: string;
  detalhe?: string;
}

export interface PayloadCartaoImagem {
  /** Ex.: "Município", "Estado", "Brasil", "Modelo", "Pesquisa". */
  categoria: string;
  /** Ex.: "São Paulo · SP", "Ferrari 296 GTB". */
  titulo: string;
  /** Ex.: "Região Sudeste · 11.451.999 habitantes". */
  subtitulo?: string;
  /** 2 a 4 KPIs reais (pt-BR); nunca inventar dados. */
  metricas: readonly MetricaCartaoImagem[];
  /** Ex.: "SENATRAN · out/2026". */
  referencia: string;
  tema: TemaCartaoImagem;
  /** Partes do nome do arquivo (já legíveis; serão slugificadas). */
  partesArquivo?: readonly string[];
}

type CoresCartao = {
  fundo: string;
  texto: string;
  textoSuave: string;
  borda: string;
  kpiFundo: string;
  acento: string;
};

const CORES: Record<TemaCartaoImagem, CoresCartao> = {
  claro: {
    fundo: "#ffffff",
    texto: "#1f2328",
    textoSuave: "#57606a",
    borda: "#d0d7de",
    kpiFundo: "#f6f8fa",
    acento: "#1d68b2",
  },
  escuro: {
    fundo: "#0f172a",
    texto: "#e2e8f0",
    textoSuave: "#a3b1c2",
    borda: "#334155",
    kpiFundo: "#1e293b",
    acento: "#58a6ff",
  },
};

type NavShare = {
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data: ShareData) => boolean;
};

type Ctx = CanvasRenderingContext2D;

function fonteUi(peso: string, px: number): string {
  return `${peso} ${px}px "Segoe UI", system-ui, -apple-system, sans-serif`;
}

function ehAbortError(erro: unknown): boolean {
  if (!erro || typeof erro !== "object") return false;
  const e = erro as { name?: string; code?: number };
  return e.name === "AbortError" || e.code === 20;
}

/** Nome de arquivo limpo: `quantos-carros-<slug>.png`. */
export function nomeArquivoCartaoImagem(...partes: string[]): string {
  return nomeArquivoCartao(...partes);
}

/** Referência curta do mês SENATRAN (ex.: `SENATRAN · out/2026`). */
export function referenciaSenatran(mes: string): string {
  const curto = periodoCurto(formatarMes(mes));
  return curto ? `SENATRAN · ${curto}` : "SENATRAN";
}

/** Rodapé oficial dos cartões de Estado / Grande Região. */
export const RODAPE_OFICIAL_TERRITORIO =
  "Quantos Carros · Dados SENATRAN / IBGE";

/**
 * Rodapé com mês de referência (ex.: `Quantos Carros · Dados SENATRAN / IBGE · out/2026`).
 */
export function referenciaOficialTerritorio(mes: string): string {
  const curto = periodoCurto(formatarMes(mes));
  return curto
    ? `${RODAPE_OFICIAL_TERRITORIO} · ${curto}`
    : RODAPE_OFICIAL_TERRITORIO;
}

/** Top N tipos SENATRAN (exceto TOTAL) pelo volume no agregado. */
export function topCategoriasLugar(
  dados: Pick<Dados, "frota" | "meta">,
  agregado: AgregadoLugar,
  n = 3,
): { rotulo: string; qtd: number }[] {
  const idx = (coluna: string) => dados.frota.colunas.indexOf(coluna);
  return dados.meta.tipos
    .filter((t) => t.coluna !== "TOTAL")
    .map((t) => {
      const i = idx(t.coluna);
      return { rotulo: t.rotulo, qtd: i >= 0 ? (agregado.colunas[i] ?? 0) : 0 };
    })
    .filter((x) => x.qtd > 0)
    .sort((a, b) => b.qtd - a.qtd || a.rotulo.localeCompare(b.rotulo, "pt-BR"))
    .slice(0, n);
}

/**
 * Quebra título longo em até `maxLinhas`, com reticências na última se
 * ainda não couber. Usa `measureText` do Canvas.
 */
export function quebrarLinhasTitulo(
  ctx: Pick<CanvasRenderingContext2D, "measureText">,
  texto: string,
  larguraMax: number,
  maxLinhas = 2,
): string[] {
  const limpo = texto.replace(/\s+/g, " ").trim();
  if (!limpo || larguraMax <= 0 || maxLinhas < 1) return [];
  if (ctx.measureText(limpo).width <= larguraMax) return [limpo];

  const palavras = limpo.split(" ");
  const linhas: string[] = [];
  let atual = "";
  const cabe = (t: string) => ctx.measureText(t).width <= larguraMax;

  const flushUltimaComResto = (resto: string) => {
    const base = linhas.length > 0 ? linhas[linhas.length - 1]! : "";
    const junto = [base, resto].filter(Boolean).join(" ").trim();
    const truncado = truncarComEllipsis(ctx, junto, larguraMax);
    if (linhas.length > 0) linhas[linhas.length - 1] = truncado;
    else linhas.push(truncado);
  };

  for (let i = 0; i < palavras.length; i++) {
    const palavra = palavras[i]!;
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (cabe(tentativa)) {
      atual = tentativa;
      continue;
    }

    if (atual) {
      linhas.push(atual);
      atual = palavra;
    } else {
      linhas.push(truncarComEllipsis(ctx, palavra, larguraMax));
      atual = "";
    }

    if (linhas.length === maxLinhas) {
      const resto = [atual, ...palavras.slice(i + 1)].filter(Boolean).join(" ");
      if (resto) flushUltimaComResto(resto);
      return linhas.slice(0, maxLinhas);
    }
  }

  if (atual) linhas.push(atual);
  if (linhas.length <= maxLinhas) return linhas;

  const cabeca = linhas.slice(0, maxLinhas - 1);
  const cauda = linhas.slice(maxLinhas - 1).join(" ");
  return [...cabeca, truncarComEllipsis(ctx, cauda, larguraMax)];
}

function truncarComEllipsis(
  ctx: Pick<CanvasRenderingContext2D, "measureText">,
  texto: string,
  larguraMax: number,
): string {
  if (larguraMax <= 0) return "";
  if (ctx.measureText(texto).width <= larguraMax) return texto;
  const ellipsis = "…";
  let lo = 0;
  let hi = texto.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const tentativa = texto.slice(0, mid).trimEnd() + ellipsis;
    if (ctx.measureText(tentativa).width <= larguraMax) lo = mid;
    else hi = mid - 1;
  }
  if (lo <= 0) return ellipsis;
  return texto.slice(0, lo).trimEnd() + ellipsis;
}

function arredondarRet(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function metricasValidas(
  metricas: readonly MetricaCartaoImagem[],
): MetricaCartaoImagem[] {
  return metricas.filter((m) => m.rotulo.trim() && m.valor.trim()).slice(0, 4);
}

/**
 * Desenha o cartão 1200×630 (× escala) no canvas.
 * Se `canvas` for omitido, cria um fora da tela.
 */
export function renderizarCartaoImagem(
  payload: PayloadCartaoImagem,
  canvas: HTMLCanvasElement | null = null,
): HTMLCanvasElement {
  const metricas = metricasValidas(payload.metricas);
  if (metricas.length < 2) {
    throw new Error("Cartão exige 2 a 4 métricas");
  }

  const s = ESCALA_CARTAO_IMAGEM;
  const W = LARGURA_CARTAO_IMAGEM * s;
  const H = ALTURA_CARTAO_IMAGEM * s;
  const out = canvas ?? document.createElement("canvas");
  out.width = W;
  out.height = H;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível");

  const cores = CORES[payload.tema];
  const margem = Math.round(48 * s);
  const util = W - margem * 2;

  ctx.fillStyle = cores.fundo;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = cores.borda;
  ctx.lineWidth = Math.max(1, Math.round(s));
  ctx.strokeRect(
    Math.round(16 * s) + 0.5,
    Math.round(16 * s) + 0.5,
    W - Math.round(32 * s),
    H - Math.round(32 * s),
  );

  let y = margem;

  // Marca + categoria
  ctx.font = fonteUi("700", Math.round(15 * s));
  ctx.fillStyle = cores.acento;
  ctx.textBaseline = "top";
  ctx.fillText("Quantos Carros", margem, y);

  const cat = payload.categoria.trim();
  if (cat) {
    ctx.font = fonteUi("600", Math.round(13 * s));
    ctx.fillStyle = cores.textoSuave;
    const marcaW = ctx.measureText("Quantos Carros").width;
    ctx.fillText(` · ${cat}`, margem + marcaW, y + Math.round(1 * s));
  }
  y += Math.round(32 * s);

  // Título (até 2 linhas)
  const tituloPx = Math.round(40 * s);
  ctx.font = fonteUi("700", tituloPx);
  ctx.fillStyle = cores.texto;
  const linhasTitulo = quebrarLinhasTitulo(ctx, payload.titulo, util, 2);
  const leading = Math.round(48 * s);
  for (const linha of linhasTitulo) {
    ctx.fillText(linha, margem, y);
    y += leading;
  }
  y += Math.round(4 * s);

  // Subtítulo
  const sub = (payload.subtitulo ?? "").trim();
  if (sub) {
    ctx.font = fonteUi("400", Math.round(18 * s));
    ctx.fillStyle = cores.textoSuave;
    const subLinhas = quebrarLinhasTitulo(ctx, sub, util, 2);
    for (const linha of subLinhas) {
      ctx.fillText(linha, margem, y);
      y += Math.round(26 * s);
    }
    y += Math.round(18 * s);
  } else {
    y += Math.round(12 * s);
  }

  // KPIs
  const n = metricas.length;
  const gap = Math.round(16 * s);
  const kpiW = Math.floor((util - gap * (n - 1)) / n);
  const kpiH = Math.round(148 * s);
  const kpiY = Math.min(y, H - margem - kpiH - Math.round(56 * s));

  for (let i = 0; i < n; i++) {
    const m = metricas[i]!;
    const x = margem + i * (kpiW + gap);
    arredondarRet(ctx, x, kpiY, kpiW, kpiH, Math.round(12 * s));
    ctx.fillStyle = cores.kpiFundo;
    ctx.fill();
    ctx.strokeStyle = cores.borda;
    ctx.lineWidth = Math.max(1, Math.round(s * 0.75));
    ctx.stroke();

    const pad = Math.round(16 * s);
    ctx.font = fonteUi("600", Math.round(13 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.textBaseline = "top";
    ctx.fillText(
      truncarComEllipsis(ctx, m.rotulo, kpiW - pad * 2),
      x + pad,
      kpiY + pad,
    );

    ctx.font = fonteUi("700", Math.round(28 * s));
    ctx.fillStyle = cores.texto;
    const valorY = kpiY + Math.round(48 * s);
    const valorLinhas = quebrarLinhasTitulo(ctx, m.valor, kpiW - pad * 2, 2);
    let vy = valorY;
    for (const vl of valorLinhas) {
      ctx.fillText(vl, x + pad, vy);
      vy += Math.round(34 * s);
    }

    if (m.detalhe) {
      ctx.font = fonteUi("400", Math.round(13 * s));
      ctx.fillStyle = cores.textoSuave;
      ctx.fillText(
        truncarComEllipsis(ctx, m.detalhe, kpiW - pad * 2),
        x + pad,
        kpiY + kpiH - pad - Math.round(16 * s),
      );
    }
  }

  // Rodapé
  const rodapeY = H - margem - Math.round(8 * s);
  ctx.font = fonteUi("400", Math.round(14 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "bottom";
  const ref = payload.referencia.trim() || "SENATRAN";
  ctx.fillText(ref, margem, rodapeY);

  const site = SITE_CARTAO_IMAGEM;
  const siteW = ctx.measureText(site).width;
  ctx.fillText(site, W - margem - siteW, rodapeY);

  return out;
}

function canvasParaBlobPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob && blob.size > 0) resolve(blob);
      else reject(new Error("Não foi possível gerar o PNG"));
    }, "image/png");
  });
}

function baixarBlob(blob: Blob, nome: string, doc: Document = document): void {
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

/**
 * Exporta o blob: tenta `navigator.share` com arquivo quando
 * `canShare({ files })` permitir; senão baixa o PNG e mostra toast.
 * `AbortError` (usuário cancelou o share) é silencioso.
 */
export async function compartilharOuBaixarPng(
  blob: Blob,
  nomeArquivo: string,
  opcoes: { title: string; text?: string },
  nav: NavShare | undefined = typeof navigator !== "undefined"
    ? navigator
    : undefined,
  doc: Document | undefined = typeof document !== "undefined"
    ? document
    : undefined,
): Promise<ResultadoCartaoImagem> {
  const arquivo = new File([blob], nomeArquivo, { type: "image/png" });
  const title = opcoes.title.trim() || "Quantos Carros";
  const text = (opcoes.text ?? title).trim();

  if (typeof nav?.share === "function" && typeof nav.canShare === "function") {
    try {
      const dados: ShareData = { files: [arquivo], title, text };
      if (nav.canShare(dados)) {
        await nav.share(dados);
        return "compartilhado";
      }
    } catch (erro) {
      if (ehAbortError(erro)) return "cancelado";
      // Outro erro: cai no download.
    }
  }

  if (!doc) return "falhou";
  baixarBlob(blob, nomeArquivo, doc);
  mostrarToast(TEXTO_IMAGEM_BAIXADA, doc);
  return "baixado";
}

/** Renderiza o payload e compartilha ou baixa o PNG. */
export async function gerarECompartilharCartao(
  payload: PayloadCartaoImagem,
  nav?: NavShare,
  doc?: Document,
): Promise<ResultadoCartaoImagem> {
  const canvas = renderizarCartaoImagem(payload);
  const blob = await canvasParaBlobPng(canvas);
  const partes = payload.partesArquivo?.length
    ? payload.partesArquivo
    : [payload.categoria, payload.titulo];
  const nome = nomeArquivoCartaoImagem(...partes);
  return compartilharOuBaixarPng(
    blob,
    nome,
    {
      title: `Quantos Carros · ${payload.titulo}`,
      text: [payload.categoria, payload.titulo, payload.subtitulo]
        .filter(Boolean)
        .join(" · "),
    },
    nav,
    doc,
  );
}

function temaAtual(): TemaCartaoImagem {
  return typeof document !== "undefined" &&
    document.documentElement.getAttribute("data-tema") === "escuro"
    ? "escuro"
    : "claro";
}

function pctSimples(parte: number, total: number): string {
  if (total <= 0) return "–";
  const f = (parte / total) * 100;
  return (
    new Intl.NumberFormat("pt-BR", {
      maximumFractionDigits: f < 1 ? 2 : 1,
    }).format(f) + "%"
  );
}

/** Payload real da ficha de município. */
export function montarPayloadMunicipio(
  dados: Dados,
  codigo: string,
  tema: TemaCartaoImagem = temaAtual(),
): PayloadCartaoImagem | null {
  const m = dados.municipios[codigo];
  if (!m) return null;
  const totalMap = valoresPorCodigo(dados.frota, "TOTAL");
  const total = totalMap.get(codigo) ?? 0;
  const taxa = porMilHabitantes(total, m.populacao);
  const posBr = posicao(totalMap, codigo);
  const posUf = posicao(totalMap, codigo, mesmaUf(codigo));
  const regiao = regiaoDaUf(m.uf);
  const nomeEstado = dados.meta.ufs[m.uf] ?? m.uf;

  const metricas: MetricaCartaoImagem[] = [
    { rotulo: "Frota total", valor: formatarInteiro(total) },
    {
      rotulo: "Veículos / 1.000 hab.",
      valor: taxa === null ? "–" : formatarPorMil(taxa),
    },
  ];
  if (posBr) {
    metricas.push({
      rotulo: "Posição no Brasil",
      valor: `${formatarInteiro(posBr.posicao)}º`,
      detalhe: `de ${formatarInteiro(posBr.de)}`,
    });
  }
  if (posUf) {
    metricas.push({
      rotulo: `Posição em ${m.uf}`,
      valor: `${formatarInteiro(posUf.posicao)}º`,
      detalhe: `de ${formatarInteiro(posUf.de)}`,
    });
  }
  while (metricas.length < 2) {
    metricas.push({
      rotulo: "Habitantes",
      valor: formatarInteiro(m.populacao),
    });
  }

  return {
    categoria: "Município",
    titulo: `${m.nome} · ${m.uf}`,
    subtitulo: [
      regiao ? `Região ${regiao.nome}` : "",
      m.populacao > 0 ? `${formatarInteiro(m.populacao)} habitantes` : "",
      nomeEstado !== m.uf ? nomeEstado : "",
    ]
      .filter(Boolean)
      .join(" · "),
    metricas: metricas.slice(0, 4),
    referencia: referenciaSenatran(dados.frota.mes),
    tema,
    partesArquivo: [m.nome, m.uf],
  };
}

/** Payload de Brasil / região / estado. */
export function montarPayloadTerritorio(
  dados: Dados,
  lugar: Lugar,
  tema: TemaCartaoImagem = temaAtual(),
): PayloadCartaoImagem {
  const a = agregarLugar(dados, lugar.tipo === "brasil" ? null : lugar.ufs);
  const taxa = porMil(a.total, a.populacao);
  const brasil = agregarLugar(dados, null);
  const mes = dados.frota.mes;
  const topsMun = topMunicipios(a.lista, "total", 3);
  const topsCat = topCategoriasLugar(dados, a, 3);

  let categoria: string;
  let titulo: string;
  let subtitulo: string;
  let partesArquivo: string[];
  let referencia = referenciaSenatran(mes);
  const metricas: MetricaCartaoImagem[] = [
    { rotulo: "Frota total", valor: formatarInteiro(a.total) },
    {
      rotulo: "Veículos / 1.000 hab.",
      valor: taxa === null ? "–" : formatarPorMil(taxa),
    },
  ];

  const textoTopMun =
    topsMun.length > 0
      ? `Top municípios: ${topsMun.map((m) => m.nome).join(" · ")}`
      : "";
  const textoTopCat =
    topsCat.length > 0
      ? `Tipos: ${topsCat.map((c) => c.rotulo).join(" · ")}`
      : "";

  if (lugar.tipo === "brasil") {
    categoria = "Brasil";
    titulo = "Brasil";
    const estados = new Set(Object.values(dados.municipios).map((x) => x.uf))
      .size;
    subtitulo = [
      `${formatarInteiro(a.municipios)} municípios`,
      `${estados} estados`,
      a.populacao > 0 ? `${formatarInteiro(a.populacao)} habitantes` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    partesArquivo = ["brasil"];
    metricas.push({
      rotulo: "Municípios",
      valor: formatarInteiro(a.municipios),
      detalhe: `${estados} UFs`,
    });
  } else if (lugar.tipo === "estado") {
    categoria = "Estado";
    titulo = `${lugar.nome} · ${lugar.chave}`;
    const reg = regiaoDaUf(lugar.chave);
    const porUf = resumoPorUf(dados);
    const pTotal = posicaoEntre(
      new Map([...porUf].map(([u, r]) => [u, r.total as number | null])),
      lugar.chave,
    );
    if (pTotal) {
      metricas[1] = {
        ...metricas[1]!,
        detalhe: `${formatarInteiro(pTotal.posicao)}º de ${pTotal.de} estados`,
      };
    }
    if (topsMun[0]) {
      metricas.push({
        rotulo: "Município líder",
        valor: topsMun[0].nome,
        detalhe: formatarInteiro(topsMun[0].total),
      });
    }
    if (topsCat[0]) {
      metricas.push({
        rotulo: "Tipo líder",
        valor: topsCat[0].rotulo,
        detalhe: formatarInteiro(topsCat[0].qtd),
      });
    } else if (topsMun[1]) {
      metricas.push({
        rotulo: "2º município",
        valor: topsMun[1].nome,
        detalhe: formatarInteiro(topsMun[1].total),
      });
    }
    subtitulo = [
      reg ? `Região ${reg.nome}` : "",
      `${formatarInteiro(a.municipios)} municípios`,
      a.populacao > 0 ? `${formatarInteiro(a.populacao)} habitantes` : "",
      textoTopMun || textoTopCat,
    ]
      .filter(Boolean)
      .join(" · ");
    // quantos-carros-sp-2026-10.png
    partesArquivo = [lugar.chave, mes];
    referencia = referenciaOficialTerritorio(mes);
  } else {
    categoria = "Grande Região";
    titulo = `Região ${lugar.nome}`;
    metricas.push({
      rotulo: "Participação no Brasil",
      valor: pctSimples(a.total, brasil.total),
      detalhe: `${lugar.ufs.length} estados`,
    });
    if (topsMun[0]) {
      metricas.push({
        rotulo: "Município líder",
        valor: topsMun[0].nome,
        detalhe: `${topsMun[0].uf} · ${formatarInteiro(topsMun[0].total)}`,
      });
    } else if (topsCat[0]) {
      metricas.push({
        rotulo: "Tipo líder",
        valor: topsCat[0].rotulo,
        detalhe: formatarInteiro(topsCat[0].qtd),
      });
    }
    subtitulo = [
      `${lugar.ufs.length} estados`,
      `${formatarInteiro(a.municipios)} municípios`,
      a.populacao > 0 ? `${formatarInteiro(a.populacao)} habitantes` : "",
      textoTopMun || textoTopCat,
    ]
      .filter(Boolean)
      .join(" · ");
    // quantos-carros-regiao-sul-2026-10.png
    partesArquivo = ["regiao", lugar.chave, mes];
    referencia = referenciaOficialTerritorio(mes);
  }

  return {
    categoria,
    titulo,
    subtitulo,
    metricas: metricas.slice(0, 4),
    referencia,
    tema,
    partesArquivo,
  };
}

/** Payload de marca ou modelo (dados já resolvidos na página). */
export function montarPayloadMm(opcoes: {
  tipo: "marca" | "modelo";
  titulo: string;
  subtitulo?: string;
  total: number;
  frotaBrasil: number;
  municipios: number;
  posicao?: number;
  detalheExtra?: { rotulo: string; valor: string; detalhe?: string };
  mes: string;
  partesArquivo: readonly string[];
  tema?: TemaCartaoImagem;
}): PayloadCartaoImagem {
  const metricas: MetricaCartaoImagem[] = [
    { rotulo: "Frota no Brasil", valor: formatarInteiro(opcoes.total) },
    {
      rotulo: "Participação na frota",
      valor: pctSimples(opcoes.total, opcoes.frotaBrasil),
      detalhe: "nacional",
    },
    {
      rotulo: "Municípios",
      valor: formatarInteiro(opcoes.municipios),
    },
  ];
  if (opcoes.posicao !== undefined) {
    const ord = opcoes.tipo === "marca" ? "ª" : "º";
    metricas.push({
      rotulo: "Posição no ranking",
      valor: `${formatarInteiro(opcoes.posicao)}${ord}`,
      detalhe: "nacional",
    });
  } else if (opcoes.detalheExtra) {
    metricas.push(opcoes.detalheExtra);
  }

  return {
    categoria: opcoes.tipo === "marca" ? "Marca" : "Modelo",
    titulo: opcoes.titulo,
    subtitulo: opcoes.subtitulo,
    metricas: metricas.slice(0, 4),
    referencia: referenciaSenatran(opcoes.mes),
    tema: opcoes.tema ?? temaAtual(),
    partesArquivo: opcoes.partesArquivo,
  };
}

/** Payload da pesquisa avançada (resultado válido). */
export function montarPayloadPesquisa(opcoes: {
  titulo: string;
  subtitulo?: string;
  metricas: readonly MetricaCartaoImagem[];
  mes: string;
  partesArquivo?: readonly string[];
  tema?: TemaCartaoImagem;
}): PayloadCartaoImagem | null {
  const metricas = metricasValidas(opcoes.metricas);
  if (metricas.length < 2) return null;
  return {
    categoria: "Pesquisa",
    titulo: opcoes.titulo,
    subtitulo: opcoes.subtitulo,
    metricas: metricas.slice(0, 4),
    referencia: referenciaSenatran(opcoes.mes),
    tema: opcoes.tema ?? temaAtual(),
    partesArquivo: opcoes.partesArquivo ?? ["pesquisa", opcoes.titulo],
  };
}

/**
 * Payload do cartão PNG de um modelo exclusivo (carro ou moto).
 * `categoria` e `partesArquivo` já vêm separados por tipo — não misturar.
 */
export function montarPayloadExclusivoModelo(opcoes: {
  categoria: string;
  titulo: string;
  subtitulo?: string;
  metricas: readonly MetricaCartaoImagem[];
  mes: string;
  partesArquivo: readonly string[];
  tema?: TemaCartaoImagem;
}): PayloadCartaoImagem | null {
  const metricas = metricasValidas(opcoes.metricas);
  if (metricas.length < 2) return null;
  return {
    categoria: opcoes.categoria,
    titulo: opcoes.titulo,
    subtitulo: opcoes.subtitulo,
    metricas: metricas.slice(0, 4),
    referencia: referenciaSenatran(opcoes.mes),
    tema: opcoes.tema ?? temaAtual(),
    partesArquivo: opcoes.partesArquivo,
  };
}

/**
 * Monta o payload a partir da rota atual (município / brasil / região / estado).
 * Devolve null em rotas sem cartão territorial.
 */
export function montarPayloadDaRota(
  dados: Dados,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  tema: TemaCartaoImagem = temaAtual(),
): PayloadCartaoImagem | null {
  const caminho = (hash.split("?")[0] ?? "").replace(/\/$/, "") || "#";
  const cidade = /^#\/municipio\/(\d{7})/.exec(caminho);
  if (cidade) return montarPayloadMunicipio(dados, cidade[1]!, tema);

  if (/^#\/brasil\/?$/.test(caminho) || caminho === "#/brasil") {
    return montarPayloadTerritorio(
      dados,
      {
        tipo: "brasil",
        chave: "BR",
        chaveHistorico: "BR",
        nome: "Brasil",
        ufs: Object.keys(dados.meta.ufs),
      },
      tema,
    );
  }

  const e = /^#\/estado\/([A-Za-z]{2})\/?$/.exec(caminho);
  if (e) {
    const uf = e[1]!.toUpperCase();
    if (!dados.meta.ufs[uf]) return null;
    return montarPayloadTerritorio(
      dados,
      lugarEstado(uf, dados.meta.ufs),
      tema,
    );
  }

  const r = /^#\/regiao\/([a-z-]+)\/?$/.exec(caminho);
  if (r) {
    const reg = regiaoPorSlug(r[1]!);
    if (!reg) return null;
    return montarPayloadTerritorio(dados, lugarRegiao(reg), tema);
  }

  return null;
}

/* ---------- Cartão comparativo A × B (1200×630) ---------- */

export interface LadoCartaoComparativo {
  /** Nome do lado A ou B (ex.: "São Paulo", "Volkswagen Gol"). */
  nome: string;
  /** Linha sob o nome (UF, região, marca pai…). */
  subtitulo?: string;
  /** Valor numérico da barra proporcional (ex.: frota total). */
  valorBarra: number;
  /** 2 a 3 KPIs reais em pt-BR. */
  metricas: readonly MetricaCartaoImagem[];
}

export interface PayloadCartaoComparativo {
  /** Ex.: "Comparação", "Duelo". */
  categoria: string;
  /** Ex.: "São Paulo × Rio de Janeiro" ou "Duelo: Gol × Uno". */
  titulo: string;
  /** Ex.: "Municípios · frota total". */
  subtitulo?: string;
  /** Diferença / liderança / empate. */
  lideranca: string;
  lados: readonly [LadoCartaoComparativo, LadoCartaoComparativo];
  referencia: string;
  tema: TemaCartaoImagem;
  partesArquivo?: readonly string[];
}

/** Partes de arquivo: `comparacao-a-vs-b` ou `duelo-a-vs-b`. */
export function partesArquivoComparativo(
  prefixo: "comparacao" | "duelo",
  parteA: string,
  parteB: string,
): string[] {
  return [prefixo, parteA, "vs", parteB];
}

/**
 * Frações da barra A/B (soma 1). Empate em zero → 50/50.
 * Valores negativos são tratados como 0.
 */
export function fracoesBarraComparativa(
  valorA: number,
  valorB: number,
): { a: number; b: number } {
  const a = Number.isFinite(valorA) ? Math.max(0, valorA) : 0;
  const b = Number.isFinite(valorB) ? Math.max(0, valorB) : 0;
  const soma = a + b;
  if (soma <= 0) return { a: 0.5, b: 0.5 };
  return { a: a / soma, b: b / soma };
}

/**
 * Texto de liderança/diferença na frota (ou métrica principal).
 * Empates e zeros ficam explícitos.
 */
export function textoLiderancaComparativo(
  nomeA: string,
  nomeB: string,
  valorA: number,
  valorB: number,
  unidade = "veículos",
): string {
  const a = Number.isFinite(valorA) ? valorA : 0;
  const b = Number.isFinite(valorB) ? valorB : 0;
  if (a === b) {
    if (a === 0) return "Empate · ambos com zero";
    return `Empate · ${formatarInteiro(a)} ${unidade} cada`;
  }
  const lider = a > b ? nomeA : nomeB;
  const diff = Math.abs(a - b);
  return `${lider} lidera · +${formatarInteiro(diff)} ${unidade}`;
}

function ladoTerritorial(
  nome: string,
  subtitulo: string,
  total: number,
  porMilValor: number | null,
  detalheExtra?: MetricaCartaoImagem,
): LadoCartaoComparativo {
  const metricas: MetricaCartaoImagem[] = [
    { rotulo: "Frota total", valor: formatarInteiro(total) },
    {
      rotulo: "Veículos / 1.000 hab.",
      valor: porMilValor === null ? "–" : formatarPorMil(porMilValor),
    },
  ];
  if (detalheExtra) metricas.push(detalheExtra);
  return {
    nome,
    subtitulo: subtitulo || undefined,
    valorBarra: total,
    metricas: metricas.slice(0, 3),
  };
}

/** Payload A × B de dois municípios. */
export function montarPayloadComparacaoMunicipios(
  dados: Dados,
  codigoA: string,
  codigoB: string,
  tema: TemaCartaoImagem = temaAtual(),
): PayloadCartaoComparativo | null {
  const a = dados.municipios[codigoA];
  const b = dados.municipios[codigoB];
  if (!a || !b || codigoA === codigoB) return null;
  const totais = valoresPorCodigo(dados.frota, "TOTAL");
  const totalA = totais.get(codigoA) ?? 0;
  const totalB = totais.get(codigoB) ?? 0;
  const taxaA = porMilHabitantes(totalA, a.populacao);
  const taxaB = porMilHabitantes(totalB, b.populacao);
  const ladoA = ladoTerritorial(
    a.nome,
    [a.uf, a.populacao > 0 ? `${formatarInteiro(a.populacao)} hab.` : ""]
      .filter(Boolean)
      .join(" · "),
    totalA,
    taxaA,
  );
  const ladoB = ladoTerritorial(
    b.nome,
    [b.uf, b.populacao > 0 ? `${formatarInteiro(b.populacao)} hab.` : ""]
      .filter(Boolean)
      .join(" · "),
    totalB,
    taxaB,
  );
  return {
    categoria: "Comparação",
    titulo: `${a.nome} × ${b.nome}`,
    subtitulo: "Municípios · frota total",
    lideranca: textoLiderancaComparativo(a.nome, b.nome, totalA, totalB),
    lados: [ladoA, ladoB],
    referencia: referenciaSenatran(dados.frota.mes),
    tema,
    partesArquivo: partesArquivoComparativo("comparacao", a.nome, b.nome),
  };
}

/** Payload A × B de dois estados (UF). */
export function montarPayloadComparacaoEstados(
  dados: Dados,
  ufA: string,
  ufB: string,
  tema: TemaCartaoImagem = temaAtual(),
): PayloadCartaoComparativo | null {
  const a = ufA.toUpperCase();
  const b = ufB.toUpperCase();
  const nomeA = dados.meta.ufs[a];
  const nomeB = dados.meta.ufs[b];
  if (!nomeA || !nomeB || a === b) return null;
  const aggA = agregarLugar(dados, [a]);
  const aggB = agregarLugar(dados, [b]);
  const regA = regiaoDaUf(a);
  const regB = regiaoDaUf(b);
  const ladoA = ladoTerritorial(
    `${nomeA} (${a})`,
    [
      regA ? `Região ${regA.nome}` : "",
      `${formatarInteiro(aggA.municipios)} municípios`,
    ]
      .filter(Boolean)
      .join(" · "),
    aggA.total,
    porMil(aggA.total, aggA.populacao),
  );
  const ladoB = ladoTerritorial(
    `${nomeB} (${b})`,
    [
      regB ? `Região ${regB.nome}` : "",
      `${formatarInteiro(aggB.municipios)} municípios`,
    ]
      .filter(Boolean)
      .join(" · "),
    aggB.total,
    porMil(aggB.total, aggB.populacao),
  );
  return {
    categoria: "Comparação",
    titulo: `${a} × ${b}`,
    subtitulo: "Estados · frota total",
    lideranca: textoLiderancaComparativo(a, b, aggA.total, aggB.total),
    lados: [ladoA, ladoB],
    referencia: referenciaSenatran(dados.frota.mes),
    tema,
    partesArquivo: partesArquivoComparativo("comparacao", a, b),
  };
}

/** Payload A × B de duas regiões. */
export function montarPayloadComparacaoRegioes(
  dados: Dados,
  slugA: string,
  slugB: string,
  tema: TemaCartaoImagem = temaAtual(),
): PayloadCartaoComparativo | null {
  const ra = regiaoPorSlug(slugA.toLowerCase());
  const rb = regiaoPorSlug(slugB.toLowerCase());
  if (!ra || !rb || ra.slug === rb.slug) return null;
  const aggA = agregarLugar(dados, ra.ufs);
  const aggB = agregarLugar(dados, rb.ufs);
  const ladoA = ladoTerritorial(
    ra.nome,
    [
      `${ra.ufs.length} estados`,
      aggA.populacao > 0 ? `${formatarInteiro(aggA.populacao)} hab.` : "",
    ]
      .filter(Boolean)
      .join(" · "),
    aggA.total,
    porMil(aggA.total, aggA.populacao),
  );
  const ladoB = ladoTerritorial(
    rb.nome,
    [
      `${rb.ufs.length} estados`,
      aggB.populacao > 0 ? `${formatarInteiro(aggB.populacao)} hab.` : "",
    ]
      .filter(Boolean)
      .join(" · "),
    aggB.total,
    porMil(aggB.total, aggB.populacao),
  );
  return {
    categoria: "Comparação",
    titulo: `${ra.nome} × ${rb.nome}`,
    subtitulo: "Regiões · frota total",
    lideranca: textoLiderancaComparativo(
      ra.nome,
      rb.nome,
      aggA.total,
      aggB.total,
    ),
    lados: [ladoA, ladoB],
    referencia: referenciaSenatran(dados.frota.mes),
    tema,
    partesArquivo: partesArquivoComparativo("comparacao", ra.slug, rb.slug),
  };
}

/**
 * Payload do Duelo de Modelos (dados já resolvidos na página).
 * Mostra frota, municípios e UFs com presença.
 */
export function montarPayloadDueloModelos(opcoes: {
  nomeA: string;
  nomeB: string;
  totalA: number;
  totalB: number;
  municipiosA: number;
  municipiosB: number;
  ufsPresentesA: number;
  ufsPresentesB: number;
  mes: string;
  parteArquivoA?: string;
  parteArquivoB?: string;
  tema?: TemaCartaoImagem;
}): PayloadCartaoComparativo | null {
  const nomeA = opcoes.nomeA.trim();
  const nomeB = opcoes.nomeB.trim();
  if (!nomeA || !nomeB) return null;
  const lado = (
    nome: string,
    total: number,
    municipios: number,
    ufs: number,
  ): LadoCartaoComparativo => ({
    nome,
    valorBarra: total,
    metricas: [
      { rotulo: "Frota no Brasil", valor: formatarInteiro(total) },
      { rotulo: "Municípios", valor: formatarInteiro(municipios) },
      { rotulo: "UFs com presença", valor: formatarInteiro(ufs) },
    ],
  });
  return {
    categoria: "Duelo",
    titulo: `Duelo: ${nomeA} × ${nomeB}`,
    subtitulo: "Modelos · frota e presença",
    lideranca: textoLiderancaComparativo(
      nomeA,
      nomeB,
      opcoes.totalA,
      opcoes.totalB,
    ),
    lados: [
      lado(nomeA, opcoes.totalA, opcoes.municipiosA, opcoes.ufsPresentesA),
      lado(nomeB, opcoes.totalB, opcoes.municipiosB, opcoes.ufsPresentesB),
    ],
    referencia: referenciaSenatran(opcoes.mes),
    tema: opcoes.tema ?? temaAtual(),
    partesArquivo: partesArquivoComparativo(
      "duelo",
      opcoes.parteArquivoA ?? nomeA,
      opcoes.parteArquivoB ?? nomeB,
    ),
  };
}

/**
 * Desenha o cartão comparativo A × B (1200×630 × escala).
 * Se `canvas` for omitido, cria um fora da tela.
 */
export function renderizarCartaoComparativo(
  payload: PayloadCartaoComparativo,
  canvas: HTMLCanvasElement | null = null,
): HTMLCanvasElement {
  const [ladoA, ladoB] = payload.lados;
  const s = ESCALA_CARTAO_IMAGEM;
  const W = LARGURA_CARTAO_IMAGEM * s;
  const H = ALTURA_CARTAO_IMAGEM * s;
  const out = canvas ?? document.createElement("canvas");
  out.width = W;
  out.height = H;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível");

  const cores = CORES[payload.tema];
  const margem = Math.round(44 * s);
  const util = W - margem * 2;
  const fundoCard = payload.tema === "escuro" ? "#1e293b" : "#f6f8fa";
  const fundoBarra = payload.tema === "escuro" ? "#334155" : "#eaeef2";
  const corA = "#1f6feb";
  const corB = "#d9480f";

  ctx.fillStyle = cores.fundo;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = cores.borda;
  ctx.lineWidth = Math.max(1, Math.round(s));
  ctx.strokeRect(
    Math.round(16 * s) + 0.5,
    Math.round(16 * s) + 0.5,
    W - Math.round(32 * s),
    H - Math.round(32 * s),
  );

  let y = margem;

  // Marca + categoria
  ctx.font = fonteUi("700", Math.round(15 * s));
  ctx.fillStyle = cores.acento;
  ctx.textBaseline = "top";
  ctx.fillText("Quantos Carros", margem, y);
  const cat = payload.categoria.trim();
  if (cat) {
    ctx.font = fonteUi("600", Math.round(13 * s));
    ctx.fillStyle = cores.textoSuave;
    const marcaW = ctx.measureText("Quantos Carros").width;
    ctx.fillText(` · ${cat}`, margem + marcaW, y + Math.round(1 * s));
  }
  y += Math.round(30 * s);

  // Título
  ctx.font = fonteUi("700", Math.round(34 * s));
  ctx.fillStyle = cores.texto;
  const linhasTitulo = quebrarLinhasTitulo(ctx, payload.titulo, util, 2);
  for (const linha of linhasTitulo) {
    ctx.fillText(linha, margem, y);
    y += Math.round(40 * s);
  }

  // Subtítulo
  const sub = (payload.subtitulo ?? "").trim();
  if (sub) {
    ctx.font = fonteUi("400", Math.round(16 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.fillText(truncarComEllipsis(ctx, sub, util), margem, y);
    y += Math.round(24 * s);
  }

  // Liderança
  ctx.font = fonteUi("600", Math.round(17 * s));
  ctx.fillStyle = cores.acento;
  ctx.fillText(
    truncarComEllipsis(ctx, payload.lideranca.trim(), util),
    margem,
    y,
  );
  y += Math.round(28 * s);

  // Colunas A / B
  const gap = Math.round(16 * s);
  const cardW = Math.floor((util - gap) / 2);
  const cardH = Math.round(210 * s);
  const cardY = y;
  const faixa = Math.round(6 * s);
  const pad = Math.round(14 * s);
  const lados: { lado: LadoCartaoComparativo; cor: string }[] = [
    { lado: ladoA, cor: corA },
    { lado: ladoB, cor: corB },
  ];

  for (let i = 0; i < 2; i++) {
    const { lado, cor } = lados[i]!;
    const x = margem + i * (cardW + gap);

    arredondarRet(ctx, x, cardY, cardW, cardH, Math.round(12 * s));
    ctx.fillStyle = fundoCard;
    ctx.fill();
    ctx.strokeStyle = cores.borda;
    ctx.lineWidth = Math.max(1, Math.round(s * 0.75));
    ctx.stroke();

    ctx.save();
    arredondarRet(
      ctx,
      x,
      cardY,
      cardW,
      faixa + Math.round(4 * s),
      Math.round(12 * s),
    );
    ctx.clip();
    ctx.fillStyle = cor;
    ctx.fillRect(x, cardY, cardW, faixa);
    ctx.restore();
    ctx.fillStyle = cor;
    ctx.fillRect(x, cardY + faixa - 1, cardW, Math.round(2 * s));

    let cy = cardY + faixa + Math.round(12 * s);
    const largTxt = cardW - pad * 2;

    ctx.font = fonteUi("700", Math.round(18 * s));
    ctx.fillStyle = cores.texto;
    ctx.textBaseline = "top";
    ctx.fillText(truncarComEllipsis(ctx, lado.nome, largTxt), x + pad, cy);
    cy += Math.round(26 * s);

    if (lado.subtitulo) {
      ctx.font = fonteUi("400", Math.round(13 * s));
      ctx.fillStyle = cores.textoSuave;
      ctx.fillText(
        truncarComEllipsis(ctx, lado.subtitulo, largTxt),
        x + pad,
        cy,
      );
      cy += Math.round(22 * s);
    } else {
      cy += Math.round(6 * s);
    }

    for (const m of lado.metricas.slice(0, 3)) {
      ctx.font = fonteUi("500", Math.round(12 * s));
      ctx.fillStyle = cores.textoSuave;
      ctx.fillText(truncarComEllipsis(ctx, m.rotulo, largTxt), x + pad, cy);
      cy += Math.round(16 * s);
      ctx.font = fonteUi("700", Math.round(20 * s));
      ctx.fillStyle = cores.texto;
      ctx.fillText(truncarComEllipsis(ctx, m.valor, largTxt), x + pad, cy);
      cy += Math.round(28 * s);
    }
  }
  y = cardY + cardH + Math.round(22 * s);

  // Barra comparativa proporcional
  ctx.font = fonteUi("600", Math.round(14 * s));
  ctx.fillStyle = cores.texto;
  ctx.textBaseline = "top";
  ctx.fillText("Frota (proporção)", margem, y);
  y += Math.round(22 * s);

  const barraH = Math.round(22 * s);
  const barraR = Math.round(8 * s);
  arredondarRet(ctx, margem, y, util, barraH, barraR);
  ctx.fillStyle = fundoBarra;
  ctx.fill();

  const frac = fracoesBarraComparativa(ladoA.valorBarra, ladoB.valorBarra);
  const wA = Math.round(frac.a * util);
  const wB = util - wA;
  if (wA > 0) {
    ctx.save();
    arredondarRet(ctx, margem, y, util, barraH, barraR);
    ctx.clip();
    ctx.fillStyle = corA;
    ctx.fillRect(margem, y, wA, barraH);
    ctx.restore();
  }
  if (wB > 0) {
    ctx.save();
    arredondarRet(ctx, margem, y, util, barraH, barraR);
    ctx.clip();
    ctx.fillStyle = corB;
    ctx.fillRect(margem + wA, y, wB, barraH);
    ctx.restore();
  }

  // Rótulos sob a barra
  y += barraH + Math.round(10 * s);
  ctx.font = fonteUi("500", Math.round(13 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "top";
  const pctA =
    new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(
      frac.a * 100,
    ) + "%";
  const pctB =
    new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(
      frac.b * 100,
    ) + "%";
  ctx.fillText(
    truncarComEllipsis(ctx, `${ladoA.nome} · ${pctA}`, util / 2 - 8 * s),
    margem,
    y,
  );
  const rotuloB = truncarComEllipsis(
    ctx,
    `${ladoB.nome} · ${pctB}`,
    util / 2 - 8 * s,
  );
  const rotuloBW = ctx.measureText(rotuloB).width;
  ctx.fillText(rotuloB, W - margem - rotuloBW, y);

  // Rodapé
  const rodapeY = H - margem - Math.round(4 * s);
  ctx.font = fonteUi("400", Math.round(14 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "bottom";
  const ref = payload.referencia.trim() || "SENATRAN";
  ctx.fillText(ref, margem, rodapeY);
  const site = SITE_CARTAO_IMAGEM;
  const siteW = ctx.measureText(site).width;
  ctx.fillText(site, W - margem - siteW, rodapeY);

  return out;
}

/** Renderiza o payload comparativo e compartilha ou baixa o PNG. */
export async function gerarECompartilharCartaoComparativo(
  payload: PayloadCartaoComparativo,
  nav?: NavShare,
  doc?: Document,
): Promise<ResultadoCartaoImagem> {
  const canvas = renderizarCartaoComparativo(payload);
  const blob = await canvasParaBlobPng(canvas);
  const partes = payload.partesArquivo?.length
    ? payload.partesArquivo
    : [payload.categoria, payload.titulo];
  const nome = nomeArquivoCartaoImagem(...partes);
  return compartilharOuBaixarPng(
    blob,
    nome,
    {
      title: `Quantos Carros · ${payload.titulo}`,
      text: [payload.categoria, payload.titulo, payload.lideranca]
        .filter(Boolean)
        .join(" · "),
    },
    nav,
    doc,
  );
}
