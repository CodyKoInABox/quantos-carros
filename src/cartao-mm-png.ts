/**
 * Cartão PNG 1200×630 para páginas de Marca e Modelo (`#/marca/<slug>`,
 * `#/modelo/<marca>/<slug>`). Reaproveita paleta, tipografia, escala 2×,
 * helpers de canvas, slug e download de `cartao-resumo-png.ts`.
 */

import { canvasParaBlobPng, copiarCanvasPngOuBaixar } from "./cartao-clipboard";
import {
  ALTURA_CARTAO,
  ESCALA_CARTAO,
  LARGURA_CARTAO,
  nomeArquivoCartao,
  truncarTextoCanvas,
  type KpiCartao,
  type ResultadoCartaoPagina,
  type TemaExportacao,
} from "./cartao-resumo-png";
import type { Dados } from "./dados";
import { eModeloSemInformacao } from "./dados-mm";
import { baixarBlob, periodoCurto, SITE } from "./exportar-mapa-png";
import { formatarInteiro, formatarMes } from "./format";
import {
  ajustarTextoCartao,
  desenharBarraCartao,
  desenharCabecalhoCartao,
  desenharHeroMetrica,
  desenharMetricasSecundarias,
  desenharRodapeCartao,
  desenharSubtituloCartao,
  desenharTituloCartao,
  fonteCartao,
  iniciarCartaoVisual,
  truncarTextoCartao,
} from "./cartao-visual";
import {
  carregarIndice,
  carregarMarca,
  type ArquivoMarca,
  type IndiceMM,
  type Marca,
  type Modelo,
  type ModeloDaMarca,
} from "./mm";
import {
  agrupar,
  montarGeografia,
  porUf,
  somarCidades,
  type Geografia,
  type Grupo,
} from "./mm-geo";
import { pct } from "./municipio-mm";

/** Cor da barra do Top 5 (alinhada ao azul do site / série 1). */
export const COR_BARRA_TOP_MM: Record<TemaExportacao, string> = {
  claro: "#1f6feb",
  escuro: "#58a6ff",
};

export interface BarraTopCartaoMM {
  /** Nome ou sigla exibida à esquerda. */
  rotulo: string;
  /** Valor absoluto (para proporção). */
  valor: number;
  /** Texto à direita (quantidade e/ou %). */
  textoValor: string;
}

export interface DadosCartaoMM {
  tipo: "marca" | "modelo";
  /** Ex.: `Quantos Carros · Marca`. */
  selo: string;
  titulo: string;
  subtitulo: string;
  kpis: readonly [KpiCartao, KpiCartao, KpiCartao, KpiCartao];
  /** Título da seção de barras (ex.: `Top 5 modelos`). */
  top5Titulo: string;
  top5: readonly BarraTopCartaoMM[];
  fonte: string;
  /** Partes do nome: `marca`+slug ou `modelo`+marca+modelo. */
  partesArquivo: readonly string[];
}

export interface OpcoesMontagemCartaoMM {
  /** Geografia já montada (evita recalcular em testes). */
  geo?: Geografia;
}

/** Rodapé: `SENATRAN / RENAVAM · out/2026 · site`. */
export function textoFonteCartaoMM(mesReferencia: string): string {
  const mes = periodoCurto(mesReferencia);
  return `SENATRAN / RENAVAM${mes ? ` · ${mes}` : ""} · ${SITE}`;
}

/** Proporção 0–1 da barra em relação ao máximo do Top 5. */
export function proporcaoBarraTop(valor: number, max: number): number {
  if (!(max > 0) || !(valor > 0)) return 0;
  return Math.min(1, valor / max);
}

/** Top N itens com valor > 0, ordenados desc. */
export function topNBarras(
  itens: readonly { rotulo: string; valor: number; textoValor: string }[],
  n = 5,
): BarraTopCartaoMM[] {
  return itens
    .filter((i) => i.valor > 0)
    .slice()
    .sort((a, b) => b.valor - a.valor)
    .slice(0, n)
    .map((i) => ({
      rotulo: i.rotulo,
      valor: i.valor,
      textoValor: i.textoValor,
    }));
}

function ordinal(n: number, feminino = true): string {
  return formatarInteiro(n) + (feminino ? "ª" : "º");
}

function rotuloGrupo(grupo: Marca["grupo"] | Modelo["grupo"]): string {
  if (grupo === "reboque") return "Reboques";
  if (grupo === "maquina") return "Máquinas";
  if (grupo === "sem_informacao") return "Sem informação";
  return "Veículos";
}

function kpiFrotaBrasil(total: number): KpiCartao {
  return { rotulo: "Frota no Brasil", valor: formatarInteiro(total) };
}

function kpiParticipacao(total: number, frotaBr: number): KpiCartao {
  return {
    rotulo: "Participação na frota",
    valor: pct(total, frotaBr),
    detalhe: "nacional",
  };
}

function kpiPosicaoRanking(posicao: number, feminino: boolean): KpiCartao {
  return {
    rotulo: "Posição no ranking",
    valor: ordinal(posicao, feminino),
    detalhe: "nacional",
  };
}

function ufLiderDe(
  ufs: readonly Grupo[],
  nomesUf: Record<string, string>,
): {
  uf: string;
  nome: string;
  qtd: number;
} | null {
  const lider = ufs.find((u) => u.qtd > 0);
  if (!lider) return null;
  return {
    uf: lider.chave,
    nome: nomesUf[lider.chave] ?? lider.chave,
    qtd: lider.qtd,
  };
}

function textoBarra(qtd: number, total: number): string {
  const q = formatarInteiro(qtd);
  if (!(total > 0)) return q;
  return `${q} (${pct(qtd, total)})`;
}

function geoDe(dados: Dados, opcoes: OpcoesMontagemCartaoMM): Geografia {
  return opcoes.geo ?? montarGeografia(dados);
}

function frotaBrasilRef(indice: IndiceMM, geo: Geografia): number {
  const fonte = indice.fonte.total_municipios;
  if (fonte > 0) return fonte;
  return geo.frota.reduce((a, b) => a + b, 0);
}

/** Montagem pura do cartão de marca. */
export function montarDadosCartaoMarca(
  dados: Dados,
  indice: IndiceMM,
  marca: Marca,
  modelosDaMarca: readonly ModeloDaMarca[],
  opcoes: OpcoesMontagemCartaoMM = {},
): DadosCartaoMM {
  const geo = geoDe(dados, opcoes);
  const frotaBr = frotaBrasilRef(indice, geo);
  const porPosicao = somarCidades(modelosDaMarca.map((m) => m.cidades));
  const ufs = agrupar(geo, porPosicao, porUf(geo));
  const lider = ufLiderDe(ufs, dados.meta.ufs);

  // Prefere modelos nomeados: nunca destaca "Sem modelo informado" quando
  // há modelos reais; se só restar o genérico, cai no Top 5 de UFs.
  const modelosNomeados = modelosDaMarca.filter((m) => {
    const mod = indice.modelos[m.modelo];
    return !!mod && !eModeloSemInformacao(mod);
  });
  const nModelos = modelosNomeados.length;
  const kpi4: KpiCartao =
    nModelos > 0
      ? {
          rotulo: "Modelos catalogados",
          valor: formatarInteiro(nModelos),
          detalhe: lider ? `UF líder: ${lider.uf}` : undefined,
        }
      : lider
        ? {
            rotulo: "UF líder",
            valor: lider.uf,
            detalhe: formatarInteiro(lider.qtd),
          }
        : { rotulo: "UF líder", valor: "–" };

  const topModelos = topNBarras(
    modelosNomeados.map((m) => {
      const mod = indice.modelos[m.modelo]!;
      const qtd = mod?.total ?? 0;
      return {
        rotulo: mod?.nome ?? `Modelo ${m.modelo}`,
        valor: qtd,
        textoValor: textoBarra(qtd, marca.total),
      };
    }),
  );

  const topUfs = topNBarras(
    ufs.map((u) => ({
      rotulo: u.chave,
      valor: u.qtd,
      textoValor: textoBarra(u.qtd, marca.total),
    })),
  );

  const usaModelos = topModelos.length > 0;
  const top5 = usaModelos ? topModelos : topUfs;

  return {
    tipo: "marca",
    selo: "Quantos Carros · Marca",
    titulo: marca.nome,
    subtitulo: [
      rotuloGrupo(marca.grupo),
      `${ordinal(marca.id + 1)} no ranking nacional`,
    ].join(" · "),
    kpis: [
      kpiFrotaBrasil(marca.total),
      kpiParticipacao(marca.total, frotaBr),
      kpiPosicaoRanking(marca.id + 1, true),
      kpi4,
    ],
    top5Titulo: usaModelos ? "Top 5 modelos" : "Top 5 estados",
    top5,
    fonte: textoFonteCartaoMM(formatarMes(indice.mes)),
    partesArquivo: ["marca", marca.slug],
  };
}

/** Montagem pura do cartão de modelo. */
export function montarDadosCartaoModelo(
  dados: Dados,
  indice: IndiceMM,
  marca: Marca,
  modelo: Modelo,
  detalhe: ModeloDaMarca,
  opcoes: OpcoesMontagemCartaoMM = {},
): DadosCartaoMM {
  const geo = geoDe(dados, opcoes);
  const frotaBr = frotaBrasilRef(indice, geo);
  const porPosicao = somarCidades([detalhe.cidades]);
  const ufs = agrupar(geo, porPosicao, porUf(geo));
  const lider = ufLiderDe(ufs, dados.meta.ufs);
  const nMunicipios = [...porPosicao.values()].filter((q) => q > 0).length;

  const kpi4: KpiCartao = lider
    ? {
        rotulo: "UF líder",
        valor: lider.uf,
        detalhe: `${formatarInteiro(lider.qtd)} · ${formatarInteiro(nMunicipios)} mun.`,
      }
    : {
        rotulo: "Municípios",
        valor: formatarInteiro(nMunicipios),
        detalhe: "com presença",
      };

  const topUfs = topNBarras(
    ufs.map((u) => ({
      rotulo: u.chave,
      valor: u.qtd,
      textoValor: textoBarra(u.qtd, modelo.total),
    })),
  );

  let top5 = topUfs;
  let top5Titulo = "Top 5 estados";

  if (top5.length === 0) {
    // Fallback: top municípios já carregados na página
    const cidades = [...porPosicao.entries()]
      .filter(([, q]) => q > 0)
      .sort((a, b) => b[1]! - a[1]!)
      .slice(0, 5)
      .map(([p, qtd]) => {
        const nome = geo.nomes[p] ?? `Mun. ${p}`;
        const uf = geo.ufs[p] ?? "";
        return {
          rotulo: uf ? `${nome} (${uf})` : nome,
          valor: qtd,
          textoValor: textoBarra(qtd, modelo.total),
        };
      });
    top5 = topNBarras(cidades);
    top5Titulo = "Top 5 municípios";
  }

  return {
    tipo: "modelo",
    selo: "Quantos Carros · Modelo",
    titulo: `${marca.nome} ${modelo.nome}`,
    subtitulo: [
      `Modelo da ${marca.nome}`,
      rotuloGrupo(modelo.grupo),
      `${ordinal(modelo.id + 1, false)} no ranking nacional`,
    ].join(" · "),
    kpis: [
      kpiFrotaBrasil(modelo.total),
      kpiParticipacao(modelo.total, frotaBr),
      kpiPosicaoRanking(modelo.id + 1, false),
      kpi4,
    ],
    top5Titulo,
    top5,
    fonte: textoFonteCartaoMM(formatarMes(indice.mes)),
    partesArquivo: ["modelo", marca.slug, modelo.slug],
  };
}

/** A partir do arquivo da marca (mesmo payload da página). */
export function montarDadosCartaoMarcaDeArquivo(
  dados: Dados,
  indice: IndiceMM,
  marca: Marca,
  arq: ArquivoMarca,
  opcoes: OpcoesMontagemCartaoMM = {},
): DadosCartaoMM {
  return montarDadosCartaoMarca(dados, indice, marca, arq.modelos, opcoes);
}

function parseRotaMM(
  hash: string,
):
  | { tipo: "marca"; slug: string }
  | { tipo: "modelo"; marcaSlug: string; modeloSlug: string }
  | null {
  const caminho = hash.split("?")[0] ?? "";
  const marca = /^#\/marca\/([^/]+)\/?$/.exec(caminho);
  if (marca) return { tipo: "marca", slug: decodeURIComponent(marca[1]!) };
  const modelo = /^#\/modelo\/([^/]+)\/([^/]+)\/?$/.exec(caminho);
  if (modelo)
    return {
      tipo: "modelo",
      marcaSlug: decodeURIComponent(modelo[1]!),
      modeloSlug: decodeURIComponent(modelo[2]!),
    };
  return null;
}

/** Monta o cartão da rota de marca/modelo atual (carrega índice + arquivo). */
export async function montarDadosCartaoMMDaPagina(
  dados: Dados,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
): Promise<DadosCartaoMM | null> {
  const rota = parseRotaMM(hash);
  if (!rota) return null;
  const indice = await carregarIndice();
  if (rota.tipo === "marca") {
    const marca = indice.marcas.find((m) => m.slug === rota.slug);
    if (!marca) return null;
    const arq = await carregarMarca(indice, marca.id);
    return montarDadosCartaoMarcaDeArquivo(dados, indice, marca, arq);
  }
  const marca = indice.marcas.find((m) => m.slug === rota.marcaSlug);
  const modelo =
    marca &&
    indice.modelos.find(
      (m) => m.marca === marca.id && m.slug === rota.modeloSlug,
    );
  if (!marca || !modelo) return null;
  const arq = await carregarMarca(indice, marca.id);
  const detalhe = arq.modelos.find((x) => x.modelo === modelo.id);
  if (!detalhe) return null;
  return montarDadosCartaoModelo(dados, indice, marca, modelo, detalhe);
}

/**
 * Desenha o cartão Marca/Modelo no canvas (1200×630 lógicos × escala).
 * Hierarquia: hero KPI + 3 secundários + Top 5. Se `canvas` for omitido,
 * cria um fora da tela.
 */
export function renderizarCartaoMMCanvas(
  canvas: HTMLCanvasElement | null,
  dados: DadosCartaoMM,
  tema: TemaExportacao,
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

  const badge = /Modelo/i.test(dados.selo) ? "Modelo" : "Marca";
  y = desenharCabecalhoCartao(ctx, area, y, badge);
  // Mantém o selo legado visível para compatibilidade de leitura/testes.
  ctx.font = fonteCartao("600", Math.round(12 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "top";
  ctx.fillText(truncarTextoCartao(ctx, dados.selo, util), margem, y);
  y += Math.round(20 * s);

  y = desenharTituloCartao(ctx, area, y, dados.titulo, 30, 2);
  y = desenharSubtituloCartao(ctx, area, y, dados.subtitulo, 1);

  const [hero, ...secundarias] = dados.kpis;
  y = desenharHeroMetrica(
    ctx,
    area,
    y,
    {
      rotulo: hero!.rotulo,
      valor: hero!.valor,
      detalhe: hero!.detalhe,
    },
    44,
  );
  y = desenharMetricasSecundarias(
    ctx,
    area,
    y,
    secundarias.map((k) => ({
      rotulo: k.rotulo,
      valor: k.valor,
      detalhe: k.detalhe,
    })),
  );
  y += Math.round(4 * s);

  ctx.font = fonteCartao("600", Math.round(13 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "top";
  ctx.fillText(dados.top5Titulo, margem, y);
  y += Math.round(20 * s);

  const rotuloW = Math.round(210 * s);
  const valorW = Math.round(190 * s);
  const barraGap = Math.round(12 * s);
  const barraX = margem + rotuloW + barraGap;
  const barraW = util - rotuloW - valorW - barraGap * 2;
  const barraH = Math.round(12 * s);
  const linhaH = Math.round(26 * s);
  const maxTop = Math.max(0, ...dados.top5.map((b) => b.valor));

  if (dados.top5.length === 0) {
    ctx.font = fonteCartao("400", Math.round(13 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.fillText("Sem dados para o Top 5", margem, y);
  } else {
    for (const item of dados.top5.slice(0, 5)) {
      const cy = y + barraH / 2;

      const rotuloPxMax = Math.round(13 * s);
      const rotuloAjuste = ajustarTextoCartao(ctx, item.rotulo, rotuloW, {
        peso: "600",
        pxMax: rotuloPxMax,
        pxMin: Math.round(10 * s),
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
        proporcaoBarraTop(item.valor, maxTop),
        cores,
        s,
        corBarra,
      );

      ctx.font = fonteCartao("500", Math.round(12 * s));
      ctx.fillStyle = cores.textoSuave;
      ctx.textAlign = "right";
      ctx.fillText(
        truncarTextoCanvas(ctx, item.textoValor, valorW),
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
export async function baixarCartaoMMPng(
  dados: DadosCartaoMM,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<string> {
  const canvas = renderizarCartaoMMCanvas(null, dados, tema);
  const blob = await canvasParaBlobPng(canvas);
  const nome = nomeArquivoCartao(...dados.partesArquivo);
  baixarBlob(blob, nome, doc);
  return nome;
}

/** Renderiza e copia o PNG (fallback: download). */
export async function copiarCartaoMMPng(
  dados: DadosCartaoMM,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<ResultadoCartaoPagina> {
  const canvas = renderizarCartaoMMCanvas(null, dados, tema);
  const nome = nomeArquivoCartao(...dados.partesArquivo);
  const resultado = await copiarCanvasPngOuBaixar(canvas, nome, doc);
  return { nome, resultado };
}

/**
 * Se a rota for marca/modelo, baixa o PNG e devolve o nome; senão `null`.
 */
export async function tentarBaixarCartaoMM(
  dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<string | null> {
  const modelo = await montarDadosCartaoMMDaPagina(dados, hash);
  if (!modelo) return null;
  return baixarCartaoMMPng(modelo, tema, doc);
}

/**
 * Se a rota for marca/modelo, copia o PNG (ou baixa) e devolve o resultado;
 * senão `null`.
 */
export async function tentarCopiarCartaoMM(
  dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<ResultadoCartaoPagina | null> {
  const modelo = await montarDadosCartaoMMDaPagina(dados, hash);
  if (!modelo) return null;
  return copiarCartaoMMPng(modelo, tema, doc);
}
