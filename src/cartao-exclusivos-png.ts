/**
 * Cartão PNG 1200×630 compartilhável para `#/exclusivos`.
 * Layout de barras no estilo do ranking; paleta/tema, tipografia, escala 2× e
 * rodapé SENATRAN/RENAVAM + URL como nos cartões de Marcas/Modelos.
 */

import {
  canvasParaBlobPng,
  copiarCanvasPngOuBaixar,
  type ResultadoCopiaCartao,
} from "./cartao-clipboard";
import { COR_BARRA_TOP_MM, textoFonteCartaoMM } from "./cartao-mm-png";
import {
  ALTURA_CARTAO,
  ESCALA_CARTAO,
  LARGURA_CARTAO,
  nomeArquivoCartao,
  truncarTextoCanvas,
  type ResultadoCartaoPagina,
  type TemaExportacao,
} from "./cartao-resumo-png";
import type { Dados } from "./dados";
import { eModeloSemInformacao } from "./dados-mm";
import {
  CATALOGO_EXCLUSIVOS,
  LIMIAR_RARIDADE,
  ehRotaExclusivos,
  lerEstadoExclusivos,
  nomePaisExclusivo,
  slugBuscaExclusivos,
  type CategoriaExclusivos,
  type ExclusivosMontados,
} from "./exclusivos";
import { baixarBlob } from "./exportar-mapa-png";
import { formatarInteiro } from "./format";
import {
  ajustarTextoCartao,
  desenharBarraCartao,
  desenharCabecalhoCartao,
  desenharRodapeCartao,
  desenharSubtituloCartao,
  desenharTituloCartao,
  fonteCartao,
  iniciarCartaoVisual,
} from "./cartao-visual";

export type { TemaExportacao, ResultadoCartaoPagina, ResultadoCopiaCartao };

const TOP_N = 5;

/** Um item da lista (até 5) no cartão de exclusivos. */
export interface ItemCartaoExclusivos {
  posicao: number;
  nome: string;
  /** Modelo líder da marca, se houver (ex.: `"296"`, `"Urus"`). */
  modeloLider?: string;
  valorTexto: string;
  /** Proporção da barra horizontal, entre `0` e `1`. */
  fracao: number;
}

/** Modelo do cartão de `#/exclusivos`. */
export interface DadosCartaoExclusivos {
  /** Ex.: `"Carros exclusivos"`, `"Motos exclusivas"` ou rótulo da categoria. */
  titulo: string;
  /** Totais do recorte (veículos, marcas, raridades). */
  subtitulo: string;
  itens: readonly ItemCartaoExclusivos[];
  /** Mês de referência (já formatado). */
  mes: string;
  /** Rodapé SENATRAN / RENAVAM · mês · URL. */
  fonte: string;
  /** Nome do arquivo `.png`. */
  arquivo: string;
  categoria: CategoriaExclusivos | "todas";
  /** Slug do país filtrado (`""` = todos). */
  pais: string;
  /** Busca textual ativa (`?q=`; vazia = sem filtro de busca). */
  busca: string;
  /** Recorte com `?com_modelo=1` (ignora "Sem modelo informado"). */
  comModelo: boolean;
}

/** Cache da página `#/exclusivos` para download/cópia. */
export interface CacheCartaoExclusivos {
  dados: DadosCartaoExclusivos;
}

let cachePagina: CacheCartaoExclusivos | null = null;

/** Atualiza o cache após cada render/redesenho de `#/exclusivos`. */
export function atualizarCacheCartaoExclusivos(
  cache: CacheCartaoExclusivos,
): void {
  cachePagina = cache;
}

/** Lê o cache (testes / download). */
export function lerCacheCartaoExclusivos(): CacheCartaoExclusivos | null {
  return cachePagina;
}

/** Limpa o cache (testes / página vazia). */
export function limparCacheCartaoExclusivos(): void {
  cachePagina = null;
}

/**
 * Nome do PNG: `quantos-carros-exclusivos.png`,
 * `quantos-carros-exclusivos-<cat>.png`, com sufixo de país, busca e/ou
 * `com-modelo` (`?com_modelo=1`).
 * Ex.: `…-exclusivos-ferrari.png`, `…-exclusivos-italia-com-modelo.png`.
 */
export function nomeArquivoCartaoExclusivos(
  categoria: CategoriaExclusivos | "todas" = "todas",
  pais = "",
  busca = "",
  comModelo = false,
): string {
  const extras: string[] = [];
  if (categoria && categoria !== "todas") extras.push(categoria);
  const p = pais.trim();
  if (p) extras.push(p);
  const slugBusca = slugBuscaExclusivos(busca);
  if (slugBusca) extras.push(slugBusca);
  if (comModelo) extras.push("com-modelo");
  return extras.length
    ? nomeArquivoCartao("exclusivos", ...extras)
    : nomeArquivoCartao("exclusivos");
}

/** Título conforme a categoria ativa e, se houver, a busca textual. */
export function tituloCartaoExclusivos(
  categoria: CategoriaExclusivos | "todas",
  busca = "",
): string {
  let base: string;
  if (categoria === "todas") base = "Carros exclusivos";
  else if (categoria === "motos-exclusivas") base = "Motos exclusivas";
  else
    base =
      CATALOGO_EXCLUSIVOS.find((c) => c.id === categoria)?.rotulo ?? categoria;
  const q = busca.trim();
  if (q) return `${base} — filtro: "${q}"`;
  return base;
}

/** Subtítulo com totais do recorte (país, busca e raridades quando houver). */
export function subtituloCartaoExclusivos(
  dados: ExclusivosMontados,
  pais = "",
  busca = "",
): string {
  const r = dados.resumo;
  const veiculos =
    formatarInteiro(r.totalVeiculos) +
    (r.totalVeiculos === 1 ? " veículo" : " veículos");
  const marcas =
    formatarInteiro(r.totalMarcas) +
    (r.totalMarcas === 1 ? " marca" : " marcas");
  const partes: string[] = [];
  const nomePais = pais ? nomePaisExclusivo(pais) : null;
  if (nomePais) partes.push(nomePais);
  const q = busca.trim();
  if (q) partes.push(`filtro: "${q}"`);
  partes.push(veiculos, marcas);
  if (r.raridades.length > 0) {
    const n = formatarInteiro(r.raridades.length);
    const rotulo =
      r.raridades.length === 1
        ? `raridade (< ${LIMIAR_RARIDADE})`
        : `raridades (< ${LIMIAR_RARIDADE})`;
    partes.push(`${n} ${rotulo}`);
  }
  return partes.join(" · ");
}

/**
 * Prepara o modelo puro do cartão a partir do recorte já calculado.
 * Top 5 marcas com barras proporcionais; `null` se não houver marcas.
 * `comModelo` espelha `?com_modelo=1` (totais já devem vir filtrados).
 */
export function prepararCartaoExclusivos(
  dados: ExclusivosMontados,
  mes: string,
  pais = "",
  busca = "",
  comModelo = false,
): DadosCartaoExclusivos | null {
  if (dados.marcas.length === 0) return null;
  const top = dados.marcas.slice(0, TOP_N);
  const max = Math.max(0, ...top.map((m) => m.total));
  const itens: ItemCartaoExclusivos[] = top.map((m, i) => {
    const fracao = max > 0 ? Math.min(1, Math.max(0, m.total / max)) : 0;
    // Nunca destaca "Sem modelo informado" se houver modelo real na marca.
    const lider = m.topModelos
      .find(
        (mod) =>
          !!mod.nome?.trim() &&
          !eModeloSemInformacao({ nome: mod.nome, slug: mod.slug }),
      )
      ?.nome?.trim();
    return {
      posicao: i + 1,
      nome: m.nome,
      modeloLider: lider || undefined,
      valorTexto: formatarInteiro(m.total),
      fracao,
    };
  });

  const paisSlug = pais.trim();
  const buscaTxt = busca.trim();
  const mesFmt = mes.trim() || "";
  const soModelo = comModelo === true;
  return {
    titulo: tituloCartaoExclusivos(dados.categoria, buscaTxt),
    subtitulo: subtituloCartaoExclusivos(dados, paisSlug, buscaTxt),
    itens,
    mes: mesFmt,
    fonte: textoFonteCartaoMM(mesFmt),
    arquivo: nomeArquivoCartaoExclusivos(
      dados.categoria,
      paisSlug,
      buscaTxt,
      soModelo,
    ),
    categoria: dados.categoria,
    pais: paisSlug,
    busca: buscaTxt,
    comModelo: soModelo,
  };
}

/**
 * Desenha o cartão de exclusivos (1200×630 lógicos × escala 2×).
 * Mantém carros e motos estritamente separados via título/categoria.
 * Se `canvas` for omitido, cria um fora da tela.
 */
export function desenharCartaoExclusivos(
  dados: DadosCartaoExclusivos,
  tema: TemaExportacao,
  canvas: HTMLCanvasElement | null = null,
): HTMLCanvasElement {
  const s = ESCALA_CARTAO;
  const W = LARGURA_CARTAO * s;
  const H = ALTURA_CARTAO * s;
  const out = canvas ?? document.createElement("canvas");
  out.width = W;
  out.height = H;
  const ctx = out.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D indisponível");

  const area = iniciarCartaoVisual(ctx, tema, W, H, s);
  const { x: margem, util, cores } = area;
  const corBarra = COR_BARRA_TOP_MM[tema];
  let y = area.y0;

  // Badge reforça a separação estrita Carros × Motos (título já traz o recorte).
  const badge =
    dados.categoria === "motos-exclusivas" ||
    /^Motos exclusivas/i.test(dados.titulo)
      ? "Moto exclusiva"
      : "Carro exclusivo";

  y = desenharCabecalhoCartao(ctx, area, y, badge);
  y = desenharTituloCartao(ctx, area, y, dados.titulo, 28, 2);
  y = desenharSubtituloCartao(ctx, area, y, dados.subtitulo, 1);
  y += Math.round(14 * s);

  const rotuloW = Math.round(340 * s);
  const valorW = Math.round(140 * s);
  const barraGap = Math.round(18 * s);
  const barraX = margem + rotuloW + barraGap;
  const barraW = util - rotuloW - valorW - barraGap * 2;
  const barraH = Math.round(12 * s);
  const linhaH = Math.round(52 * s);

  if (dados.itens.length === 0) {
    ctx.font = fonteCartao("400", Math.round(14 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.textBaseline = "top";
    ctx.fillText("Sem marcas neste recorte", margem, y);
  } else {
    for (const item of dados.itens) {
      const cy = y + linhaH / 2;
      const rotuloBase = `${formatarInteiro(item.posicao)}. ${item.nome}`;
      const rotulo = item.modeloLider
        ? `${rotuloBase} (${item.modeloLider})`
        : rotuloBase;

      const rotuloPxMax = Math.round(14 * s);
      const rotuloAjuste = ajustarTextoCartao(ctx, rotulo, rotuloW, {
        peso: "600",
        pxMax: rotuloPxMax,
        pxMin: Math.round(11 * s),
        maxLinhas: 1,
        passo: 1,
      });
      ctx.font = fonteCartao("600", rotuloAjuste.px);
      ctx.fillStyle = cores.texto;
      ctx.textBaseline = "middle";
      ctx.fillText(rotuloAjuste.linhas[0] ?? "", margem, cy);

      desenharBarraCartao(
        ctx,
        barraX,
        cy - barraH / 2,
        barraW,
        barraH,
        item.fracao,
        cores,
        s,
        corBarra,
      );

      ctx.font = fonteCartao("700", Math.round(14 * s));
      ctx.fillStyle = cores.texto;
      ctx.textAlign = "right";
      ctx.fillText(
        truncarTextoCanvas(ctx, item.valorTexto, valorW),
        margem + util,
        cy,
      );
      ctx.textAlign = "left";
      ctx.textBaseline = "top";

      y += linhaH;
    }
  }

  desenharRodapeCartao(ctx, area, dados.fonte);

  return out;
}

/** Renderiza e dispara o download do PNG. Devolve o nome do arquivo. */
export async function baixarCartaoExclusivos(
  dados: DadosCartaoExclusivos,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<string> {
  const canvas = desenharCartaoExclusivos(dados, tema);
  const blob = await canvasParaBlobPng(canvas);
  baixarBlob(blob, dados.arquivo, doc);
  return dados.arquivo;
}

/** Renderiza e copia o PNG (com fallback para download). */
export async function copiarCartaoExclusivos(
  dados: DadosCartaoExclusivos,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<ResultadoCartaoPagina> {
  const canvas = desenharCartaoExclusivos(dados, tema);
  const resultado = await copiarCanvasPngOuBaixar(canvas, dados.arquivo, doc);
  return { nome: dados.arquivo, resultado };
}

/** Monta a partir do cache da página `#/exclusivos`. */
export function montarDadosCartaoExclusivosDaPagina(
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
): DadosCartaoExclusivos | null {
  if (!ehRotaExclusivos(hash)) return null;
  const cache = cachePagina?.dados ?? null;
  if (!cache) return null;
  const estado = lerEstadoExclusivos(hash);
  if (cache.categoria !== estado.categoria) return null;
  if ((cache.pais || "") !== (estado.pais || "")) return null;
  if ((cache.busca || "") !== (estado.busca || "").trim()) return null;
  if (!!cache.comModelo !== !!estado.comModelo) return null;
  return cache;
}

/**
 * Se a rota for `#/exclusivos` com cache, baixa o PNG; senão `null`.
 */
export async function tentarBaixarCartaoExclusivos(
  _dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<string | null> {
  const modelo = montarDadosCartaoExclusivosDaPagina(hash);
  if (!modelo) return null;
  return baixarCartaoExclusivos(modelo, tema, doc);
}

/**
 * Se a rota for `#/exclusivos` com cache, copia o PNG; senão `null`.
 */
export async function tentarCopiarCartaoExclusivos(
  _dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<ResultadoCartaoPagina | null> {
  const modelo = montarDadosCartaoExclusivosDaPagina(hash);
  if (!modelo) return null;
  return copiarCartaoExclusivos(modelo, tema, doc);
}
