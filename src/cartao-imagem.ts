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
  type Lugar,
} from "./regiao-estado";
import { porMilHabitantes } from "./selecao";
import { mostrarToast } from "./toast";

export {
  TEMPO_FEEDBACK_CARTAO_IMAGEM_MS,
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

  let categoria: string;
  let titulo: string;
  let subtitulo: string;
  let partesArquivo: string[];
  const metricas: MetricaCartaoImagem[] = [
    { rotulo: "Frota total", valor: formatarInteiro(a.total) },
    {
      rotulo: "Veículos / 1.000 hab.",
      valor: taxa === null ? "–" : formatarPorMil(taxa),
    },
  ];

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
    subtitulo = [
      reg ? `Região ${reg.nome}` : "",
      `${formatarInteiro(a.municipios)} municípios`,
      a.populacao > 0 ? `${formatarInteiro(a.populacao)} habitantes` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    partesArquivo = [lugar.nome, lugar.chave];
    metricas.push({
      rotulo: "Municípios",
      valor: formatarInteiro(a.municipios),
    });
    const porUf = resumoPorUf(dados);
    const pTotal = posicaoEntre(
      new Map([...porUf].map(([u, r]) => [u, r.total as number | null])),
      lugar.chave,
    );
    if (pTotal) {
      metricas.push({
        rotulo: "Posição no Brasil",
        valor: `${formatarInteiro(pTotal.posicao)}º`,
        detalhe: `de ${pTotal.de} estados`,
      });
    }
  } else {
    categoria = "Região";
    titulo = `Região ${lugar.nome}`;
    subtitulo = [
      `${lugar.ufs.length} estados`,
      `${formatarInteiro(a.municipios)} municípios`,
      a.populacao > 0 ? `${formatarInteiro(a.populacao)} habitantes` : "",
    ]
      .filter(Boolean)
      .join(" · ");
    partesArquivo = [lugar.nome];
    metricas.push({
      rotulo: "Estados",
      valor: formatarInteiro(lugar.ufs.length),
    });
    metricas.push({
      rotulo: "Participação no Brasil",
      valor: pctSimples(a.total, brasil.total),
    });
  }

  return {
    categoria,
    titulo,
    subtitulo,
    metricas: metricas.slice(0, 4),
    referencia: referenciaSenatran(dados.frota.mes),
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
