/**
 * Cartão visual PNG 1200×630 (Canvas 2D puro, zero deps externas).
 * Carregado sob demanda via `import("./cartao-imagem")` no clique.
 */

import "./cartao-png-ui-moderno.css";
import { TEXTO_IMAGEM_BAIXADA } from "./cartao-imagem-botao";
import {
  arredondarRetangulo,
  desenharCabecalhoCartao,
  desenharHeroMetrica,
  desenharMetricasSecundarias,
  desenharRodapeCartao,
  desenharSubtituloCartao,
  desenharTituloCartao,
  fonteCartao,
  iniciarCartaoVisual,
  quebrarLinhasCartao,
  truncarTextoCartao,
  type TemaCartaoVisual,
} from "./cartao-visual";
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
  TEMPO_ERRO_CARTAO_IMAGEM_MS,
  TEMPO_FEEDBACK_CARTAO_IMAGEM_MS,
  TEXTO_BOTAO_BAIXAR_CARTAO_IMAGEM,
  TEXTO_BOTAO_BAIXAR_IMAGEM,
  TEXTO_BOTAO_CARTAO_IMAGEM,
  TEXTO_ERRO_CARTAO_IMAGEM,
  TEXTO_GERANDO_CARTAO,
  TEXTO_IMAGEM_BAIXADA,
  TEXTO_IMAGEM_COMPARTILHADA,
  TITLE_CARTAO_IMAGEM,
  botaoCartaoImagem,
  definirEstadoBotaoCartaoPng,
  ligarCartaoImagem,
  type EstadoBotaoCartaoPng,
} from "./cartao-imagem-botao";

export { nomeArquivoCartao, slug };

/** Largura lógica do cartão (OG / redes). */
export const LARGURA_CARTAO_IMAGEM = 1200;
/** Altura lógica do cartão. */
export const ALTURA_CARTAO_IMAGEM = 630;
/** Escala de renderização (2× = nítido em retina / share). */
export const ESCALA_CARTAO_IMAGEM = 2;

export const SITE_CARTAO_IMAGEM = "codykoinabox.github.io/quantos-carros";

export type TemaCartaoImagem = TemaCartaoVisual;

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

type NavShare = {
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data: ShareData) => boolean;
};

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
  return quebrarLinhasCartao(ctx, texto, larguraMax, maxLinhas);
}

function metricasValidas(
  metricas: readonly MetricaCartaoImagem[],
): MetricaCartaoImagem[] {
  return metricas.filter((m) => m.rotulo.trim() && m.valor.trim()).slice(0, 4);
}

/**
 * Desenha o cartão 1200×630 (× escala) no canvas.
 * Hierarquia editorial: badge, título, 1 número protagonista e até 3
 * métricas secundárias. Se `canvas` for omitido, cria um fora da tela.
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

  const area = iniciarCartaoVisual(ctx, payload.tema, W, H, s);
  let y = area.y0;

  y = desenharCabecalhoCartao(ctx, area, y, payload.categoria);
  y = desenharTituloCartao(ctx, area, y, payload.titulo, 38, 2);
  y = desenharSubtituloCartao(ctx, area, y, payload.subtitulo ?? "", 2);
  y += Math.round(8 * s);

  const [hero, ...secundarias] = metricas;
  y = desenharHeroMetrica(ctx, area, y, hero!);
  desenharMetricasSecundarias(ctx, area, y, secundarias);

  const ref = payload.referencia.trim() || "SENATRAN";
  desenharRodapeCartao(ctx, area, ref, SITE_CARTAO_IMAGEM);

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

  const area = iniciarCartaoVisual(ctx, payload.tema, W, H, s);
  const { x: margem, util, cores } = area;
  const corA = "#0369a1";
  const corB = "#c2410c";

  let y = area.y0;
  y = desenharCabecalhoCartao(ctx, area, y, payload.categoria);
  y = desenharTituloCartao(ctx, area, y, payload.titulo, 32, 2);
  y = desenharSubtituloCartao(ctx, area, y, payload.subtitulo ?? "", 1);

  ctx.font = fonteCartao("600", Math.round(16 * s));
  ctx.fillStyle = cores.acento;
  ctx.textBaseline = "top";
  ctx.fillText(
    truncarTextoCartao(ctx, payload.lideranca.trim(), util),
    margem,
    y,
  );
  y += Math.round(28 * s);

  const gap = Math.round(20 * s);
  const colW = Math.floor((util - gap) / 2);
  const pad = Math.round(4 * s);
  const lados: { lado: LadoCartaoComparativo; cor: string }[] = [
    { lado: ladoA, cor: corA },
    { lado: ladoB, cor: corB },
  ];
  const colY = y;
  let maxColBottom = y;

  for (let i = 0; i < 2; i++) {
    const { lado, cor } = lados[i]!;
    const cx = margem + i * (colW + gap);
    let cy = colY;
    const largTxt = colW - pad * 2;

    ctx.fillStyle = cor;
    arredondarRetangulo(ctx, cx, cy, Math.round(28 * s), Math.round(4 * s), 2);
    ctx.fill();
    cy += Math.round(14 * s);

    ctx.font = fonteCartao("700", Math.round(20 * s));
    ctx.fillStyle = cores.texto;
    ctx.textBaseline = "top";
    const nomeLinhas = quebrarLinhasCartao(ctx, lado.nome, largTxt, 2);
    for (const linha of nomeLinhas) {
      ctx.fillText(linha, cx, cy);
      cy += Math.round(24 * s);
    }

    if (lado.subtitulo) {
      ctx.font = fonteCartao("400", Math.round(13 * s));
      ctx.fillStyle = cores.textoSuave;
      ctx.fillText(truncarTextoCartao(ctx, lado.subtitulo, largTxt), cx, cy);
      cy += Math.round(22 * s);
    } else {
      cy += Math.round(8 * s);
    }

    const mets = lado.metricas
      .filter((m) => m.rotulo.trim() && m.valor.trim())
      .slice(0, 3);
    for (let mi = 0; mi < mets.length; mi++) {
      const m = mets[mi]!;
      if (mi === 0) {
        ctx.font = fonteCartao("600", Math.round(12 * s));
        ctx.fillStyle = cores.textoSuave;
        ctx.fillText(truncarTextoCartao(ctx, m.rotulo, largTxt), cx, cy);
        cy += Math.round(18 * s);
        ctx.font = fonteCartao("700", Math.round(28 * s));
        ctx.fillStyle = cores.texto;
        ctx.fillText(truncarTextoCartao(ctx, m.valor, largTxt), cx, cy);
        cy += Math.round(36 * s);
      } else {
        ctx.font = fonteCartao("500", Math.round(12 * s));
        ctx.fillStyle = cores.textoSuave;
        ctx.fillText(truncarTextoCartao(ctx, m.rotulo, largTxt), cx, cy);
        cy += Math.round(16 * s);
        ctx.font = fonteCartao("700", Math.round(18 * s));
        ctx.fillStyle = cores.texto;
        ctx.fillText(truncarTextoCartao(ctx, m.valor, largTxt), cx, cy);
        cy += Math.round(26 * s);
      }
    }
    maxColBottom = Math.max(maxColBottom, cy);
  }
  y = maxColBottom + Math.round(18 * s);

  ctx.font = fonteCartao("600", Math.round(13 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "top";
  ctx.fillText("Frota (proporção)", margem, y);
  y += Math.round(20 * s);

  const barraH = Math.round(18 * s);
  const frac = fracoesBarraComparativa(ladoA.valorBarra, ladoB.valorBarra);
  arredondarRetangulo(ctx, margem, y, util, barraH, Math.round(barraH / 2));
  ctx.fillStyle = cores.barraTrilha;
  ctx.fill();
  const wA = Math.round(frac.a * util);
  if (wA > 0) {
    ctx.save();
    arredondarRetangulo(ctx, margem, y, util, barraH, Math.round(barraH / 2));
    ctx.clip();
    ctx.fillStyle = corA;
    ctx.fillRect(margem, y, wA, barraH);
    ctx.restore();
  }
  if (util - wA > 0) {
    ctx.save();
    arredondarRetangulo(ctx, margem, y, util, barraH, Math.round(barraH / 2));
    ctx.clip();
    ctx.fillStyle = corB;
    ctx.fillRect(margem + wA, y, util - wA, barraH);
    ctx.restore();
  }

  y += barraH + Math.round(10 * s);
  ctx.font = fonteCartao("500", Math.round(12 * s));
  ctx.fillStyle = cores.textoSuave;
  const pctA =
    new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(
      frac.a * 100,
    ) + "%";
  const pctB =
    new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 }).format(
      frac.b * 100,
    ) + "%";
  ctx.fillText(
    truncarTextoCartao(ctx, `${ladoA.nome} · ${pctA}`, util / 2 - 8 * s),
    margem,
    y,
  );
  const rotuloB = truncarTextoCartao(
    ctx,
    `${ladoB.nome} · ${pctB}`,
    util / 2 - 8 * s,
  );
  const rotuloBW = ctx.measureText(rotuloB).width;
  ctx.fillText(rotuloB, margem + util - rotuloBW, y);

  const ref = payload.referencia.trim() || "SENATRAN";
  desenharRodapeCartao(ctx, area, ref, SITE_CARTAO_IMAGEM);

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
