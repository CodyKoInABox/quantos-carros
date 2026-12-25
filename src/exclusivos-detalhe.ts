/**
 * Detalhe geográfico de marca/modelo exclusivo: concentração, listas e CSV.
 * Usa só posições reais dos arquivos `mm/marcas` + `municipios.json`.
 * CSS: `exclusivos-moderno.css` + `exclusivos-detalhe-moderno.css`
 * (imports side-effect; não editar style.css).
 */

import { normalizar } from "./busca";
import { gerarCsv, numeroCsv } from "./csv";
import type { Dados } from "./dados";
import { eModeloSemInformacao } from "./dados-mm";
import {
  ESTADO_EXCLUSIVOS_PADRAO,
  hashExclusivosEstado,
  type TipoExclusivo,
} from "./exclusivos";
import {
  agregarExclusivosPorLocal,
  type AgregacaoExclusivosGeo,
  type CidadeExclusivosGeo,
  type EstadoExclusivosGeo,
  type RegiaoExclusivosGeo,
} from "./exclusivos-geo";
import {
  badgeRaridadeExclusivos,
  badgesPegadaGeografica,
  htmlLegendaRaridadeExclusivos,
} from "./exclusivos-raridade";
import { escreverFoco } from "./foco-mapa";
import { esc } from "./html";
import type { ArquivoMarca, IndiceMM, ModeloDaMarca } from "./mm";
import { montarGeografia, somarCidades } from "./mm-geo-base";
import { formatarInteiro } from "./format";
import {
  ESTADO_PESQUISA_PADRAO,
  hashPesquisa,
  type EstadoPesquisa,
} from "./pesquisa";
import { regiaoDaUf } from "./regiao-estado-base";
import {
  hashEstado,
  hashMarca,
  hashModelo,
  hashMunicipio,
  hashRegiao,
} from "./rotas";
import "./exclusivos-moderno.css";
import "./exclusivos-detalhe-moderno.css";

/** Resumo de pegada geográfica de um modelo/marca. */
export interface PegadaExclusivo {
  total: number;
  qtdCidades: number;
  qtdUfs: number;
  qtdRegioes: number;
  cidadeLider: CidadeExclusivosGeo | null;
  ufLider: EstadoExclusivosGeo | null;
  regioes: RegiaoExclusivosGeo[];
  estados: EstadoExclusivosGeo[];
  /** Todas as cidades com registro, ordenadas por total desc. */
  cidades: CidadeExclusivosGeo[];
  /** % do total na cidade líder (0–1). */
  pctCidadeLider: number;
  /** % do total na UF líder (0–1). */
  pctUfLider: number;
  /** % do total somado nas Top 3 UFs (0–1). */
  pctTop3Ufs: number;
}

/** Chave `marcaSlug/modeloSlug` do painel de detalhe. */
export function chaveDetalheExclusivo(
  marcaSlug: string,
  modeloSlug: string,
): string {
  return `${marcaSlug}/${modeloSlug}`;
}

export function lerChaveDetalheExclusivo(
  bruto: string | null | undefined,
): { marcaSlug: string; modeloSlug: string } | null {
  const s = (bruto ?? "").trim().toLowerCase();
  if (!s) return null;
  const m = /^([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(s);
  if (!m) return null;
  return { marcaSlug: m[1]!, modeloSlug: m[2]! };
}

/** Posições→qtd de um modelo no arquivo da marca. */
export function posicoesDoModelo(
  arquivo: ArquivoMarca,
  modeloId: number,
): Map<number, number> {
  const bloco = arquivo.modelos.find((m) => m.modelo === modeloId);
  if (!bloco) return new Map();
  return somarCidades([bloco.cidades]);
}

/** Bloco do modelo no arquivo da marca (ou null). */
export function blocoModeloDaMarca(
  arquivo: ArquivoMarca,
  modeloId: number,
): ModeloDaMarca | null {
  return arquivo.modelos.find((m) => m.modelo === modeloId) ?? null;
}

/**
 * Monta a pegada a partir de um mapa posição→quantidade já somado.
 * Sem registros, devolve totais zerados e listas vazias.
 */
export function pegadaDePosicoes(
  dados: Dados,
  porPosicao: Map<number, number>,
): PegadaExclusivo {
  const agg: AgregacaoExclusivosGeo = agregarExclusivosPorLocal(
    dados,
    porPosicao,
  );
  const cidades = agg.cidadesPorTotal;
  const estados = agg.estados;
  const cidadeLider = cidades[0] ?? null;
  const ufLider = estados[0] ?? null;
  const top3 = estados.slice(0, 3);
  const pctTop3Ufs =
    agg.total > 0 ? top3.reduce((s, e) => s + e.total, 0) / agg.total : 0;
  return {
    total: agg.total,
    qtdCidades: agg.cidadesComRegistro,
    qtdUfs: estados.length,
    qtdRegioes: agg.regioes.length,
    cidadeLider,
    ufLider,
    regioes: agg.regioes,
    estados,
    cidades,
    pctCidadeLider: cidadeLider?.pct ?? 0,
    pctUfLider: ufLider?.pct ?? 0,
    pctTop3Ufs,
  };
}

/** Resumo objetivo de concentração geográfica do modelo (só números reais). */
export interface ResumoConcentracaoExclusivo {
  total: number;
  qtdCidades: number;
  qtdUfs: number;
  /** Fração 0–1 na cidade líder. */
  pctCidadeLider: number;
  /** Fração 0–1 somada nas Top 3 UFs. */
  pctTop3Ufs: number;
  cidadeLider: CidadeExclusivosGeo | null;
  /** Até 3 UFs, já ordenadas por total desc. */
  top3Ufs: EstadoExclusivosGeo[];
}

/** Extrai o resumo de concentração a partir da pegada já calculada. */
export function resumoConcentracaoExclusivo(
  pegada: PegadaExclusivo,
): ResumoConcentracaoExclusivo {
  const top3Ufs = pegada.estados.slice(0, 3);
  const pctTop3Ufs =
    pegada.pctTop3Ufs ??
    (pegada.total > 0
      ? top3Ufs.reduce((s, e) => s + e.total, 0) / pegada.total
      : 0);
  return {
    total: pegada.total,
    qtdCidades: pegada.qtdCidades,
    qtdUfs: pegada.qtdUfs,
    pctCidadeLider: pegada.pctCidadeLider,
    pctTop3Ufs,
    cidadeLider: pegada.cidadeLider,
    top3Ufs,
  };
}

/**
 * Dados puros do cartão PNG de um modelo exclusivo (carro ou moto).
 * Nunca mistura os dois grupos — `tipo` define o selo da categoria.
 */
export interface DadosCartaoModeloExclusivo {
  /** `"Carro exclusivo"` ou `"Moto exclusiva"`. */
  categoria: string;
  titulo: string;
  subtitulo: string;
  metricas: readonly {
    rotulo: string;
    valor: string;
    detalhe?: string;
  }[];
  partesArquivo: readonly string[];
}

/** Monta métricas reais do modelo exclusivo para o cartão 1200×630. */
export function montarDadosCartaoModeloExclusivo(opts: {
  tipo: "carros" | "motos";
  marcaNome: string;
  modeloNome: string;
  marcaSlug: string;
  modeloSlug: string;
  total: number;
  pegada: PegadaExclusivo;
}): DadosCartaoModeloExclusivo {
  const conc = resumoConcentracaoExclusivo(opts.pegada);
  const raro = badgeRaridadeExclusivos(opts.total);
  const grupo = opts.tipo === "motos" ? "Moto exclusiva" : "Carro exclusivo";
  const subtitulo = raro ? `${grupo} · ${raro.rotulo}` : grupo;

  const metricas: {
    rotulo: string;
    valor: string;
    detalhe?: string;
  }[] = [
    {
      rotulo: "Unidades no Brasil",
      valor: formatarInteiro(opts.total),
    },
  ];

  if (conc.cidadeLider) {
    const pct = (conc.pctCidadeLider * 100).toLocaleString("pt-BR", {
      maximumFractionDigits: 1,
    });
    metricas.push({
      rotulo: "Cidade líder",
      valor: `${conc.cidadeLider.nome} (${conc.cidadeLider.uf})`,
      detalhe: `${pct}% do modelo`,
    });
  }

  if (conc.top3Ufs.length) {
    const pct = (conc.pctTop3Ufs * 100).toLocaleString("pt-BR", {
      maximumFractionDigits: 1,
    });
    const siglas = conc.top3Ufs.map((e) => e.uf).join(", ");
    metricas.push({
      rotulo: conc.top3Ufs.length === 1 ? "UF" : "Top 3 UFs",
      valor: siglas,
      detalhe: `${pct}% do modelo`,
    });
  }

  metricas.push({
    rotulo: "Municípios / UFs",
    valor: `${formatarInteiro(conc.qtdCidades)} / ${formatarInteiro(conc.qtdUfs)}`,
  });

  const prefixoArquivo =
    opts.tipo === "motos" ? "moto-exclusiva" : "carro-exclusivo";

  return {
    categoria: grupo,
    titulo: `${opts.marcaNome} ${opts.modeloNome}`.trim(),
    subtitulo,
    metricas: metricas.slice(0, 4),
    partesArquivo: [prefixoArquivo, opts.marcaSlug, opts.modeloSlug],
  };
}

/** Pegada de um modelo (id) no arquivo da marca. */
export function pegadaDoModelo(
  dados: Dados,
  arquivo: ArquivoMarca,
  modeloId: number,
): PegadaExclusivo {
  return pegadaDePosicoes(dados, posicoesDoModelo(arquivo, modeloId));
}

/**
 * Índice leve por marca: pegada + texto normalizado de cidades/UFs para busca.
 */
export interface IndiceGeoMarcaExclusivo {
  slug: string;
  pegada: PegadaExclusivo;
  /** `"sao paulo sp curitiba pr …"` para `includes` na busca. */
  textoLocal: string;
}

export function montarIndiceGeoMarca(
  dados: Dados,
  slug: string,
  arquivo: ArquivoMarca,
): IndiceGeoMarcaExclusivo {
  const porPosicao = somarCidades(arquivo.modelos.map((m) => m.cidades));
  const pegada = pegadaDePosicoes(dados, porPosicao);
  const partes: string[] = [];
  for (const c of pegada.cidades) {
    partes.push(c.nome, c.uf);
  }
  for (const e of pegada.estados) {
    partes.push(e.uf, e.nome);
  }
  for (const r of pegada.regioes) {
    partes.push(r.nome, r.slug);
  }
  return {
    slug,
    pegada,
    textoLocal: normalizar(partes.join(" ")),
  };
}

/** Código IBGE de município (7 dígitos). */
function ehCodigoIbge(v: string): boolean {
  return /^\d{7}$/.test(v.trim());
}

/**
 * A marca tem registro na região (slug IBGE) / UF / município (IBGE ou nome)
 * / texto livre de cidade?
 */
export function marcaCasaComGeo(
  indice: IndiceGeoMarcaExclusivo | undefined,
  opts: {
    regiao?: string;
    uf?: string;
    /** Código IBGE (7 dígitos) ou nome do município. */
    cidade?: string;
    buscaLocal?: string;
  },
): boolean {
  if (!indice) {
    // Sem geo carregada: só bloqueia se o filtro geo estiver ativo.
    const temGeo =
      Boolean(opts.regiao?.trim()) ||
      Boolean(opts.uf?.trim()) ||
      Boolean(opts.cidade?.trim()) ||
      Boolean(opts.buscaLocal?.trim());
    return !temGeo;
  }
  const regiao = (opts.regiao ?? "").trim().toLowerCase();
  if (regiao && !indice.pegada.regioes.some((r) => r.slug === regiao))
    return false;
  const uf = (opts.uf ?? "").trim().toUpperCase();
  if (uf && !indice.pegada.estados.some((e) => e.uf === uf)) return false;
  const cidade = (opts.cidade ?? "").trim();
  if (cidade) {
    if (ehCodigoIbge(cidade)) {
      if (!indice.pegada.cidades.some((c) => c.codigo === cidade)) return false;
    } else {
      const nome = normalizar(cidade);
      if (!indice.pegada.cidades.some((c) => normalizar(c.nome).includes(nome)))
        return false;
    }
  }
  const q = normalizar(opts.buscaLocal ?? "");
  if (q && !indice.textoLocal.includes(q)) return false;
  return true;
}

/**
 * Unidades da marca no município (IBGE). `0` se não houver registro;
 * `null` se a geo ainda não carregou.
 */
export function totalMarcaNaCidade(
  indice: IndiceGeoMarcaExclusivo | undefined,
  codigoIbge: string,
): number | null {
  if (!indice) return null;
  const codigo = codigoIbge.trim();
  if (!ehCodigoIbge(codigo)) return null;
  const cid = indice.pegada.cidades.find((c) => c.codigo === codigo);
  return cid?.total ?? 0;
}

/**
 * O modelo (pela pegada) tem ≥ 1 unidade exatamente neste município IBGE?
 */
export function modeloCasaComCidade(
  pegada: PegadaExclusivo | null | undefined,
  cidade: string,
): boolean {
  const c = cidade.trim();
  if (!c) return true;
  if (!pegada) return false;
  if (ehCodigoIbge(c)) return pegada.cidades.some((x) => x.codigo === c);
  const nome = normalizar(c);
  return pegada.cidades.some((x) => normalizar(x.nome).includes(nome));
}

/** Badges de raridade + pegada para UI. */
export function badgesModeloExclusivo(
  total: number,
  pegada: PegadaExclusivo | null,
): string[] {
  const out: string[] = [];
  const raro = badgeRaridadeExclusivos(total);
  if (raro) out.push(raro.rotulo);
  if (pegada) {
    out.push(
      ...badgesPegadaGeografica({
        qtdCidades: pegada.qtdCidades,
        qtdUfs: pegada.qtdUfs,
        liderNome: pegada.cidadeLider?.nome,
        liderUf: pegada.cidadeLider?.uf,
      }),
    );
  }
  return out;
}

/**
 * Rótulo de raridade da ficha-resumo do painel de detalhe.
 * 1 → `"Único no Brasil"`; 2–5 → `"Raríssimo (2–5)"`; demais (> 0) → `"Exclusivo"`.
 * Não inventa totais — só classifica o número real informado.
 */
export function rotuloRaridadeFichaExclusivo(total: number): string {
  if (!(total > 0) || !Number.isFinite(total)) return "—";
  if (total === 1) return "Único no Brasil";
  if (total <= 5) return "Raríssimo (2–5)";
  return "Exclusivo";
}

/** KPI estruturado do topo da ficha de detalhe de um exclusivo. */
export interface FichaResumoExclusivo {
  unidades: number;
  nivelRaridade: string;
  qtdCidades: number;
  qtdEstados: number;
  cidadeLider: {
    nome: string;
    uf: string;
    codigo: string;
    hrefMunicipio: string;
    hrefMapa: string;
  } | null;
}

/**
 * Monta a ficha-resumo a partir do total nacional e da pegada geográfica real.
 * `cidadeLider` só aparece com código IBGE real (sem inventar município).
 */
export function montarFichaResumoExclusivo(opts: {
  total: number;
  pegada: PegadaExclusivo;
}): FichaResumoExclusivo {
  const lider = opts.pegada.cidadeLider;
  const cidadeLider =
    lider && /^\d{7}$/.test(lider.codigo)
      ? {
          nome: lider.nome,
          uf: lider.uf,
          codigo: lider.codigo,
          hrefMunicipio: hashMunicipio(lider.codigo, lider.nome, "exclusivos"),
          hrefMapa: escreverFoco({ tipo: "municipio", codigo: lider.codigo }),
        }
      : null;
  return {
    unidades: opts.total,
    nivelRaridade: rotuloRaridadeFichaExclusivo(opts.total),
    qtdCidades: opts.pegada.qtdCidades,
    qtdEstados: opts.pegada.qtdUfs,
    cidadeLider,
  };
}

/** HTML da grade de KPIs no topo do painel (`#/exclusivos?detalhe=`). */
export function htmlFichaResumoExclusivo(ficha: FichaResumoExclusivo): string {
  const liderDd = ficha.cidadeLider
    ? `<a class="exc-det-kpi-link" href="${esc(ficha.cidadeLider.hrefMunicipio)}">` +
      `${esc(ficha.cidadeLider.nome)} (${esc(ficha.cidadeLider.uf)})</a>`
    : "—";
  const mapaDd = ficha.cidadeLider
    ? `<a class="exc-det-kpi-link" href="${esc(ficha.cidadeLider.hrefMapa)}">Ver no mapa</a>`
    : "—";
  // Primários acima da dobra; legenda de raridade + cidade líder sob demanda.
  const primario =
    `<dl class="resumo resumo-4 exc-det-kpi" aria-label="Ficha-resumo do exclusivo">` +
    `<div><dt>Unidades no Brasil</dt><dd>${esc(formatarInteiro(ficha.unidades))}</dd></div>` +
    `<div><dt>Nível de raridade</dt><dd>${esc(ficha.nivelRaridade)}</dd></div>` +
    `<div><dt>Cidades</dt><dd>${esc(formatarInteiro(ficha.qtdCidades))}</dd></div>` +
    `<div><dt>Estados</dt><dd>${esc(formatarInteiro(ficha.qtdEstados))}</dd></div>` +
    `</dl>`;
  const secundario =
    `<details class="exc-bloco-recolhivel exc-det-kpi-mais">` +
    `<summary class="exc-bloco-recolhivel-resumo">Cidade líder e mapa</summary>` +
    `<dl class="resumo resumo-4 exc-det-kpi exc-det-kpi-secundario" aria-label="Cidade líder e mapa">` +
    `<div><dt>Cidade líder</dt><dd>${liderDd}</dd></div>` +
    `<div><dt>Mapa</dt><dd>${mapaDd}</dd></div>` +
    `</dl></details>`;
  return primario + htmlLegendaRaridadeExclusivos() + secundario;
}

/** Entrada mínima para Anterior/Próximo no painel de detalhe. */
export interface ItemNavExclusivo {
  marcaSlug: string;
  modeloSlug: string;
  modeloNome: string;
  marcaNome: string;
}

/**
 * Lista navegável: exclui `"Sem modelo informado"`, slugs vazios e duplicatas.
 * O chamador deve passar só carros **ou** só motos — esta função não mistura
 * categorias; só percorre a lista recebida.
 */
export function listaNavegavelDetalheExclusivo(
  itens: readonly ItemNavExclusivo[],
): ItemNavExclusivo[] {
  const out: ItemNavExclusivo[] = [];
  const vistos = new Set<string>();
  for (const m of itens) {
    const marcaSlug = (m.marcaSlug ?? "").trim();
    const modeloSlug = (m.modeloSlug ?? "").trim();
    if (!marcaSlug || !modeloSlug) continue;
    if (eModeloSemInformacao({ nome: m.modeloNome, slug: modeloSlug }))
      continue;
    const chave = `${marcaSlug}/${modeloSlug}`;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    out.push({
      marcaSlug,
      modeloSlug,
      modeloNome: m.modeloNome,
      marcaNome: m.marcaNome,
    });
  }
  return out;
}

export interface VizinhosDetalheExclusivo {
  anterior: ItemNavExclusivo | null;
  proximo: ItemNavExclusivo | null;
  /** Índice 0-based na lista navegável; `-1` se o atual não estiver nela. */
  indice: number;
  total: number;
}

/**
 * Calcula Anterior/Próximo na mesma lista (mesma categoria carro/moto).
 * Com 1 item (ou atual ausente), `anterior` e `proximo` ficam `null`.
 */
export function vizinhosDetalheExclusivo(
  itens: readonly ItemNavExclusivo[],
  atual: { marcaSlug: string; modeloSlug: string },
): VizinhosDetalheExclusivo {
  const lista = listaNavegavelDetalheExclusivo(itens);
  const chave = `${atual.marcaSlug.trim()}/${atual.modeloSlug.trim()}`;
  const indice = lista.findIndex(
    (x) => `${x.marcaSlug}/${x.modeloSlug}` === chave,
  );
  if (indice < 0) {
    return { anterior: null, proximo: null, indice: -1, total: lista.length };
  }
  return {
    anterior: indice > 0 ? lista[indice - 1]! : null,
    proximo: indice < lista.length - 1 ? lista[indice + 1]! : null,
    indice,
    total: lista.length,
  };
}

/** HTML discreto de Anterior / Próximo exclusivo (oculto em `@media print`). */
export function htmlNavDetalheExclusivo(nav: VizinhosDetalheExclusivo): string {
  if (nav.total <= 1) return "";
  const ant = nav.anterior;
  const prox = nav.proximo;
  const btnAnt = ant
    ? `<button type="button" class="exc-det-nav-btn" data-exc-abrir-detalhe="${esc(ant.marcaSlug + "/" + ant.modeloSlug)}" ` +
      `aria-label="Anterior exclusivo: ${esc(ant.marcaNome)} ${esc(ant.modeloNome)}">` +
      `Anterior</button>`
    : `<button type="button" class="exc-det-nav-btn" disabled aria-label="Anterior exclusivo (início da lista)">Anterior</button>`;
  const btnProx = prox
    ? `<button type="button" class="exc-det-nav-btn" data-exc-abrir-detalhe="${esc(prox.marcaSlug + "/" + prox.modeloSlug)}" ` +
      `aria-label="Próximo exclusivo: ${esc(prox.marcaNome)} ${esc(prox.modeloNome)}">` +
      `Próximo</button>`
    : `<button type="button" class="exc-det-nav-btn" disabled aria-label="Próximo exclusivo (fim da lista)">Próximo</button>`;
  const pos =
    nav.indice >= 0
      ? `<span class="exc-det-nav-pos" aria-live="polite">` +
        `${esc(formatarInteiro(nav.indice + 1))} de ${esc(formatarInteiro(nav.total))}` +
        `</span>`
      : "";
  return (
    `<nav class="exc-det-nav" data-exc-det-nav aria-label="Anterior e próximo exclusivo">` +
    btnAnt +
    pos +
    btnProx +
    `</nav>`
  );
}

/** Filtra cidades por nome ou UF (NFD). */
export function filtrarCidadesDetalheExclusivo<
  T extends { nome: string; uf: string },
>(cidades: readonly T[], texto: string): T[] {
  const q = normalizar(texto);
  if (!q) return [...cidades];
  return cidades.filter(
    (c) => normalizar(c.nome).includes(q) || normalizar(c.uf).includes(q),
  );
}

const COLUNAS_CSV_DETALHE = [
  "codigo_ibge",
  "municipio",
  "uf",
  "veiculos",
  "pct_modelo",
  "mes",
] as const;

/** CSV da distribuição municipal do modelo. */
export function csvDistribuicaoModeloExclusivo(
  cidades: readonly CidadeExclusivosGeo[],
  mes: string,
): string {
  const linhas = cidades.map((c) => [
    c.codigo,
    c.nome,
    c.uf,
    c.total,
    numeroCsv(c.pct * 100, 2),
    mes,
  ]);
  return gerarCsv(COLUNAS_CSV_DETALHE, linhas);
}

export function nomeCsvDistribuicaoModeloExclusivo(
  marcaSlug: string,
  modeloSlug: string,
  mes: string,
): string {
  const m = (mes || "dados").replace(/[^\d-]/g, "") || "dados";
  return `exclusivo-${marcaSlug}-${modeloSlug}-cidades-${m}.csv`;
}

/** Texto plano para “Copiar resumo” do painel. */
export function textoResumoDetalheExclusivo(opts: {
  marcaNome: string;
  modeloNome: string;
  total: number;
  pegada: PegadaExclusivo;
  mes: string;
  url?: string;
}): string {
  const { pegada } = opts;
  const linhas = [
    `${opts.marcaNome} ${opts.modeloNome}: ${formatarInteiro(opts.total)} ` +
      (opts.total === 1 ? "veículo" : "veículos") +
      ` no Brasil (${opts.mes}).`,
  ];
  if (pegada.cidadeLider) {
    const pct = (pegada.pctCidadeLider * 100).toLocaleString("pt-BR", {
      maximumFractionDigits: 1,
    });
    linhas.push(
      `Cidade líder: ${pegada.cidadeLider.nome} (${pegada.cidadeLider.uf}) — ` +
        `${formatarInteiro(pegada.cidadeLider.total)} (${pct}% do modelo).`,
    );
  }
  if (pegada.ufLider) {
    const pct = (pegada.pctUfLider * 100).toLocaleString("pt-BR", {
      maximumFractionDigits: 1,
    });
    linhas.push(
      `UF líder: ${pegada.ufLider.nome} (${pegada.ufLider.uf}) — ` +
        `${formatarInteiro(pegada.ufLider.total)} (${pct}%).`,
    );
  }
  const top3 = pegada.estados.slice(0, 3);
  if (top3.length > 0) {
    const pctTop3 = (
      (pegada.pctTop3Ufs ??
        (pegada.total > 0
          ? top3.reduce((s, e) => s + e.total, 0) / pegada.total
          : 0)) * 100
    ).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
    const siglas = top3.map((e) => e.uf).join(", ");
    linhas.push(
      top3.length === 1
        ? `Concentração: 100% em ${siglas}.`
        : `Top 3 UFs (${siglas}): ${pctTop3}% do modelo.`,
    );
  }
  linhas.push(
    `Presente em ${formatarInteiro(pegada.qtdCidades)} ` +
      (pegada.qtdCidades === 1 ? "município" : "municípios") +
      ` e ${formatarInteiro(pegada.qtdUfs)} ` +
      (pegada.qtdUfs === 1 ? "UF" : "UFs") +
      `.`,
  );
  if (opts.url) linhas.push(opts.url);
  return linhas.join("\n");
}

/** Link `#/pesquisa` pré-filtrado para marca + local (cidade ou UF). */
export function hashPesquisaExclusivoLocal(opts: {
  marcaSlug: string;
  modeloSlug?: string | null;
  comModelo?: boolean;
  local:
    | { tipo: "municipio"; codigo: string }
    | { tipo: "uf"; uf: string }
    | { tipo: "brasil" };
}): string {
  const e: EstadoPesquisa = {
    ...ESTADO_PESQUISA_PADRAO,
    marca: opts.marcaSlug,
    modelo: opts.modeloSlug ?? null,
    comModelo: opts.comModelo === true,
    local: opts.local,
  };
  return hashPesquisa(e);
}

/** Ações rápidas do painel (hashes). */
export function acoesRapidasDetalheExclusivo(opts: {
  marcaSlug: string;
  modeloSlug: string;
  comModelo: boolean;
  cidadeLider: CidadeExclusivosGeo | null;
  ufLider: EstadoExclusivosGeo | null;
}): {
  marca: string;
  modelo: string;
  municipio: string | null;
  estado: string | null;
  pesquisaCidade: string | null;
  pesquisaUf: string | null;
} {
  return {
    marca: hashMarca(opts.marcaSlug, { comModelo: opts.comModelo }),
    modelo: hashModelo(opts.marcaSlug, opts.modeloSlug),
    municipio: opts.cidadeLider
      ? hashMunicipio(
          opts.cidadeLider.codigo,
          opts.cidadeLider.nome,
          "exclusivos",
        )
      : null,
    estado: opts.ufLider ? hashEstado(opts.ufLider.uf, "exclusivos") : null,
    pesquisaCidade: opts.cidadeLider
      ? hashPesquisaExclusivoLocal({
          marcaSlug: opts.marcaSlug,
          modeloSlug: opts.modeloSlug,
          comModelo: opts.comModelo,
          local: { tipo: "municipio", codigo: opts.cidadeLider.codigo },
        })
      : null,
    pesquisaUf: opts.ufLider
      ? hashPesquisaExclusivoLocal({
          marcaSlug: opts.marcaSlug,
          modeloSlug: opts.modeloSlug,
          comModelo: opts.comModelo,
          local: { tipo: "uf", uf: opts.ufLider.uf },
        })
      : null,
  };
}

/**
 * Resolve modeloId a partir de marca/modelo slugs no índice.
 * `null` se ausente.
 */
export function idModeloNoIndice(
  indice: IndiceMM,
  marcaSlug: string,
  modeloSlug: string,
): number | null {
  const marca = indice.marcas.find((m) => m.slug === marcaSlug);
  if (!marca) return null;
  const modelo = indice.modelos.find(
    (m) => m.marca === marca.id && m.slug === modeloSlug,
  );
  return modelo?.id ?? null;
}

/** Ano/versão no próprio nome SENATRAN ou em `versoes[]` do arquivo. */
export function dicasVersaoModelo(opts: {
  modeloNome: string;
  bloco: ModeloDaMarca | null;
}): string[] {
  const out: string[] = [];
  const nome = opts.modeloNome.trim();
  // Anos de 4 dígitos no nome (ex.: "911 (997)", "F430", "488 GTB" — só anos).
  const anos = nome.match(/\b(19\d{2}|20[0-2]\d)\b/g);
  if (anos) {
    for (const a of anos) {
      const t = `Ano no nome SENATRAN: ${a}`;
      if (!out.includes(t)) out.push(t);
    }
  }
  const versoes = opts.bloco?.versoes ?? [];
  if (versoes.length) {
    const top = [...versoes]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([v, q]) => `${v} (${formatarInteiro(q)})`);
    if (top.length) out.push(`Versões RENAVAM: ${top.join("; ")}`);
  }
  if (opts.bloco && opts.bloco.importados > 0) {
    out.push(
      `Importados no arquivo da marca: ${formatarInteiro(opts.bloco.importados)}`,
    );
  }
  return out;
}

/** HTML de barras proporcionais (região ou UF). */
export function htmlBarrasDistribuicao(
  itens: readonly {
    rotulo: string;
    href?: string;
    total: number;
    pct: number;
  }[],
  ariaLabel: string,
): string {
  if (!itens.length) return "";
  const max = Math.max(1, ...itens.map((i) => i.total));
  const lis = itens
    .map((i) => {
      const w = ((i.total / max) * 100).toFixed(1);
      const nome = i.href
        ? `<a href="${esc(i.href)}">${esc(i.rotulo)}</a>`
        : esc(i.rotulo);
      const pctTxt = (i.pct * 100).toLocaleString("pt-BR", {
        maximumFractionDigits: 1,
      });
      return (
        `<li class="exc-det-barra-item">` +
        `<span class="exc-det-barra-rotulo">${nome}</span>` +
        `<span class="exc-det-barra-nums">${esc(formatarInteiro(i.total))} · ${esc(pctTxt)}%</span>` +
        `<span class="exc-barra exc-det-barra" aria-hidden="true">` +
        `<span class="exc-barra-preenchida" style="width:${w}%"></span></span>` +
        `</li>`
      );
    })
    .join("");
  return `<ul class="exc-det-barras" aria-label="${esc(ariaLabel)}">${lis}</ul>`;
}

/** Confirma que a geografia montada tem o código (para testes/UI). */
export function codigoExisteNaGeografia(dados: Dados, codigo: string): boolean {
  const geo = montarGeografia(dados);
  return geo.codigos.includes(codigo);
}

/**
 * O modelo (pela pegada) tem ≥ 1 unidade nesta UF?
 * Texto vazio = qualquer UF (true). Sem pegada = false.
 */
export function modeloCasaComUf(
  pegada: PegadaExclusivo | null | undefined,
  uf: string,
): boolean {
  const u = uf.trim().toUpperCase();
  if (!u) return true;
  if (!pegada) return false;
  return pegada.estados.some((e) => e.uf === u);
}

/** Entrada mínima para sugestões / descoberta no painel de detalhe. */
export interface ItemSugestaoExclusivo {
  marcaSlug: string;
  modeloSlug: string;
  modeloNome: string;
  marcaNome: string;
  total: number;
}

/** Sugestão pronta para a UI (chave = `marca/modelo`). */
export interface SugestaoExclusivo extends ItemSugestaoExclusivo {
  chave: string;
}

const LIMITE_SUGESTOES_EXCLUSIVO = 12;

function chaveItemExclusivo(
  m: Pick<ItemSugestaoExclusivo, "marcaSlug" | "modeloSlug">,
): string {
  return `${m.marcaSlug.trim()}/${m.modeloSlug.trim()}`;
}

/**
 * Lista navegável de sugestões: exclui `"Sem modelo informado"`, o atual,
 * slugs vazios e duplicatas. Ordena por total desc (desempate nome pt-BR).
 * O chamador deve passar só carros **ou** só motos.
 */
export function listaSugestoesExclusivo(
  itens: readonly ItemSugestaoExclusivo[],
  atual: { marcaSlug: string; modeloSlug: string },
  limite = LIMITE_SUGESTOES_EXCLUSIVO,
): SugestaoExclusivo[] {
  const chaveAtual = chaveItemExclusivo(atual);
  const out: SugestaoExclusivo[] = [];
  const vistos = new Set<string>();
  for (const m of itens) {
    const marcaSlug = (m.marcaSlug ?? "").trim();
    const modeloSlug = (m.modeloSlug ?? "").trim();
    if (!marcaSlug || !modeloSlug) continue;
    if (eModeloSemInformacao({ nome: m.modeloNome, slug: modeloSlug }))
      continue;
    const chave = `${marcaSlug}/${modeloSlug}`;
    if (chave === chaveAtual || vistos.has(chave)) continue;
    vistos.add(chave);
    out.push({
      marcaSlug,
      modeloSlug,
      modeloNome: m.modeloNome,
      marcaNome: m.marcaNome,
      total: m.total,
      chave,
    });
  }
  out.sort(
    (a, b) =>
      b.total - a.total ||
      a.marcaNome.localeCompare(b.marcaNome, "pt-BR") ||
      a.modeloNome.localeCompare(b.modeloNome, "pt-BR"),
  );
  const lim = Math.max(0, limite);
  return out.slice(0, lim);
}

/**
 * Outros exclusivos da mesma marca (mesma categoria já filtrada pelo
 * chamador). Exclui o atual e `"Sem modelo informado"`.
 */
export function outrosExclusivosMesmaMarca(
  itens: readonly ItemSugestaoExclusivo[],
  atual: { marcaSlug: string; modeloSlug: string },
  limite = LIMITE_SUGESTOES_EXCLUSIVO,
): SugestaoExclusivo[] {
  const marca = atual.marcaSlug.trim();
  if (!marca) return [];
  return listaSugestoesExclusivo(
    itens.filter((m) => m.marcaSlug.trim() === marca),
    atual,
    limite,
  );
}

/**
 * Outros exclusivos com ≥ 1 unidade no município IBGE (mesma categoria).
 * Só considera itens cuja pegada já foi carregada — nunca inventa presença.
 */
export function outrosExclusivosNaCidade(
  itens: readonly ItemSugestaoExclusivo[],
  pegadas: ReadonlyMap<string, PegadaExclusivo>,
  atual: { marcaSlug: string; modeloSlug: string },
  codigoIbge: string,
  limite = LIMITE_SUGESTOES_EXCLUSIVO,
): SugestaoExclusivo[] {
  const codigo = codigoIbge.trim();
  if (!ehCodigoIbge(codigo)) return [];
  const candidatos = itens.filter((m) => {
    const chave = chaveItemExclusivo(m);
    return modeloCasaComCidade(pegadas.get(chave), codigo);
  });
  return listaSugestoesExclusivo(candidatos, atual, limite);
}

/**
 * Quantos outros exclusivos (mesma categoria) têm registro no município ou
 * na UF — exclui o atual e `"Sem modelo informado"`. Só conta pegadas reais.
 */
export function contarOutrosExclusivosNoLocal(
  itens: readonly ItemSugestaoExclusivo[],
  pegadas: ReadonlyMap<string, PegadaExclusivo>,
  atual: { marcaSlug: string; modeloSlug: string },
  local: { tipo: "municipio"; codigo: string } | { tipo: "uf"; uf: string },
): number {
  const chaveAtual = chaveItemExclusivo(atual);
  let n = 0;
  const vistos = new Set<string>();
  for (const m of itens) {
    const marcaSlug = (m.marcaSlug ?? "").trim();
    const modeloSlug = (m.modeloSlug ?? "").trim();
    if (!marcaSlug || !modeloSlug) continue;
    if (eModeloSemInformacao({ nome: m.modeloNome, slug: modeloSlug }))
      continue;
    const chave = `${marcaSlug}/${modeloSlug}`;
    if (chave === chaveAtual || vistos.has(chave)) continue;
    const pegada = pegadas.get(chave);
    const casa =
      local.tipo === "municipio"
        ? modeloCasaComCidade(pegada, local.codigo)
        : modeloCasaComUf(pegada, local.uf);
    if (!casa) continue;
    vistos.add(chave);
    n++;
  }
  return n;
}

/** Deep-link `#/exclusivos` preservando a aba carros/motos + município ou UF. */
export function hashExclusivosGrupoLocal(
  tipo: TipoExclusivo,
  local: { tipo: "municipio"; codigo: string } | { tipo: "uf"; uf: string },
): string {
  const categoria = tipo === "motos" ? "motos-exclusivas" : "todas";
  if (local.tipo === "municipio") {
    const cidade = local.codigo.trim();
    if (!ehCodigoIbge(cidade)) {
      return hashExclusivosEstado({
        ...ESTADO_EXCLUSIVOS_PADRAO,
        categoria,
      });
    }
    return hashExclusivosEstado({
      ...ESTADO_EXCLUSIVOS_PADRAO,
      categoria,
      cidade,
    });
  }
  const uf = local.uf.trim().toUpperCase();
  return hashExclusivosEstado({
    ...ESTADO_EXCLUSIVOS_PADRAO,
    categoria,
    uf,
  });
}

/** Contexto geográfico enxuto do município líder do exclusivo. */
export interface ContextoRegistroExclusivo {
  nome: string;
  uf: string;
  codigo: string;
  populacao: number;
  regiaoNome: string | null;
  regiaoSlug: string | null;
  hrefMunicipio: string;
  hrefEstado: string;
  hrefRegiao: string | null;
  hrefMapa: string;
  hrefExclusivosCidade: string;
  hrefExclusivosUf: string;
  /** Outros exclusivos da mesma categoria nesta cidade (exclui o atual). */
  outrosNaCidade: number;
  /** Outros exclusivos da mesma categoria nesta UF (exclui o atual). */
  outrosNaUf: number;
  tipo: TipoExclusivo;
}

/**
 * Monta o contexto a partir da cidade líder real + contagens da mesma
 * categoria. `null` se não houver município IBGE líder.
 */
export function montarContextoRegistroExclusivo(opts: {
  tipo: TipoExclusivo;
  pegada: PegadaExclusivo;
  atual: { marcaSlug: string; modeloSlug: string };
  itens: readonly ItemSugestaoExclusivo[];
  pegadas: ReadonlyMap<string, PegadaExclusivo>;
  /** População IBGE opcional (sobrepõe a da pegada se > 0). */
  populacao?: number;
}): ContextoRegistroExclusivo | null {
  const lider = opts.pegada.cidadeLider;
  if (!lider || !ehCodigoIbge(lider.codigo)) return null;
  const reg = regiaoDaUf(lider.uf);
  const populacao =
    opts.populacao != null && opts.populacao > 0
      ? opts.populacao
      : lider.populacao;
  return {
    nome: lider.nome,
    uf: lider.uf,
    codigo: lider.codigo,
    populacao,
    regiaoNome: reg?.nome ?? null,
    regiaoSlug: reg?.slug ?? null,
    hrefMunicipio: hashMunicipio(lider.codigo, lider.nome, "exclusivos"),
    hrefEstado: hashEstado(lider.uf, "exclusivos"),
    hrefRegiao: reg ? hashRegiao(reg.slug, "exclusivos") : null,
    hrefMapa: escreverFoco({ tipo: "municipio", codigo: lider.codigo }),
    hrefExclusivosCidade: hashExclusivosGrupoLocal(opts.tipo, {
      tipo: "municipio",
      codigo: lider.codigo,
    }),
    hrefExclusivosUf: hashExclusivosGrupoLocal(opts.tipo, {
      tipo: "uf",
      uf: lider.uf,
    }),
    outrosNaCidade: contarOutrosExclusivosNoLocal(
      opts.itens,
      opts.pegadas,
      opts.atual,
      { tipo: "municipio", codigo: lider.codigo },
    ),
    outrosNaUf: contarOutrosExclusivosNoLocal(
      opts.itens,
      opts.pegadas,
      opts.atual,
      { tipo: "uf", uf: lider.uf },
    ),
    tipo: opts.tipo,
  };
}

/** HTML compacto do contexto geográfico (acima da dobra, sem cards). */
export function htmlContextoRegistroExclusivo(
  ctx: ContextoRegistroExclusivo,
): string {
  const grupo = ctx.tipo === "motos" ? "motos exclusivas" : "carros exclusivos";
  const pop =
    ctx.populacao > 0 ? ` · Pop. ${formatarInteiro(ctx.populacao)}` : "";
  const regiao = ctx.regiaoNome
    ? ctx.hrefRegiao
      ? ` · <a class="exc-det-ctx-link" href="${esc(ctx.hrefRegiao)}">${esc(ctx.regiaoNome)}</a>`
      : ` · ${esc(ctx.regiaoNome)}`
    : "";

  const contagens: string[] = [];
  if (ctx.outrosNaCidade > 0) {
    const n = formatarInteiro(ctx.outrosNaCidade);
    contagens.push(
      ctx.outrosNaCidade === 1
        ? `<a class="exc-det-ctx-link" href="${esc(ctx.hrefExclusivosCidade)}">+1 outro</a> nesta cidade`
        : `<a class="exc-det-ctx-link" href="${esc(ctx.hrefExclusivosCidade)}">+${esc(n)} outros</a> nesta cidade`,
    );
  }
  if (ctx.outrosNaUf > 0) {
    const n = formatarInteiro(ctx.outrosNaUf);
    contagens.push(
      ctx.outrosNaUf === 1
        ? `<a class="exc-det-ctx-link" href="${esc(ctx.hrefExclusivosUf)}">+1 outro</a> em ${esc(ctx.uf)}`
        : `<a class="exc-det-ctx-link" href="${esc(ctx.hrefExclusivosUf)}">+${esc(n)} outros</a> em ${esc(ctx.uf)}`,
    );
  }

  return (
    `<section class="exc-det-ctx" aria-label="Onde está registrado">` +
    `<p class="exc-det-ctx-lugar">` +
    `Registrado em ` +
    `<a class="exc-det-ctx-link" href="${esc(ctx.hrefMunicipio)}">${esc(ctx.nome)}</a>` +
    ` (<a class="exc-det-ctx-link" href="${esc(ctx.hrefEstado)}">${esc(ctx.uf)}</a>)` +
    regiao +
    esc(pop) +
    `</p>` +
    `<p class="exc-det-ctx-atalhos">` +
    `<a class="exc-det-ctx-link" href="${esc(ctx.hrefMunicipio)}">Município</a>` +
    `<span aria-hidden="true">·</span>` +
    `<a class="exc-det-ctx-link" href="${esc(ctx.hrefEstado)}">Estado</a>` +
    `<span aria-hidden="true">·</span>` +
    `<a class="exc-det-ctx-link" href="${esc(ctx.hrefMapa)}">Ver no mapa</a>` +
    `</p>` +
    (contagens.length
      ? `<p class="exc-det-ctx-contagem">` +
        `Outros ${esc(grupo)}: ${contagens.join(" · ")}` +
        `</p>`
      : "") +
    `</section>`
  );
}

/** HTML de uma lista de sugestões (botão abre ficha + atalhos). */
export function htmlListaSugestoesExclusivo(
  itens: readonly SugestaoExclusivo[],
  opts?: {
    /** Código IBGE para link de pesquisa por município. */
    codigoCidade?: string;
  },
): string {
  if (!itens.length) return "";
  const lis = itens
    .map((m) => {
      const unidades =
        m.total === 1 ? "1 unidade" : `${formatarInteiro(m.total)} unidades`;
      const pesquisa = opts?.codigoCidade
        ? hashPesquisaExclusivoLocal({
            marcaSlug: m.marcaSlug,
            modeloSlug: m.modeloSlug,
            comModelo: true,
            local: { tipo: "municipio", codigo: opts.codigoCidade },
          })
        : hashModelo(m.marcaSlug, m.modeloSlug);
      const rotuloAtalho = opts?.codigoCidade ? "Pesquisar" : "Modelo";
      return (
        `<li class="exc-det-sug-item">` +
        `<button type="button" class="exc-det-sug-abrir" ` +
        `data-exc-abrir-detalhe="${esc(m.chave)}" ` +
        `aria-label="Abrir ficha de ${esc(m.marcaNome)} ${esc(m.modeloNome)}">` +
        `<span class="exc-det-sug-nome">${esc(m.marcaNome)} ${esc(m.modeloNome)}</span>` +
        `<span class="exc-det-sug-total">${esc(unidades)}</span>` +
        `</button>` +
        `<a class="exc-det-sug-atalho" href="${esc(pesquisa)}">${esc(rotuloAtalho)}</a>` +
        `</li>`
      );
    })
    .join("");
  return `<ul class="exc-det-sug-lista">${lis}</ul>`;
}

/**
 * Blocos `<details>` de descoberta (mesma marca / mesma cidade).
 * Só renderiza seções com pelo menos 1 item. Recolhidos por padrão.
 * Rótulos deixam explícito carros exclusivos ≠ motos exclusivas.
 */
export function htmlDescobertaExclusivo(opts: {
  mesmaMarca: readonly SugestaoExclusivo[];
  mesmaCidade: readonly SugestaoExclusivo[];
  nomeCidade?: string;
  codigoCidade?: string;
  /** `"carros"` ou `"motos"` — nunca misturar nas sugestões. */
  tipo?: TipoExclusivo;
}): string {
  const prefixo =
    opts.tipo === "motos"
      ? "Outras motos exclusivas"
      : "Outros carros exclusivos";
  const partes: string[] = [];
  if (opts.mesmaMarca.length) {
    partes.push(
      `<details class="exc-bloco-recolhivel exc-det-descoberta">` +
        `<summary class="exc-bloco-recolhivel-resumo">` +
        `${esc(prefixo)} da mesma marca` +
        `</summary>` +
        htmlListaSugestoesExclusivo(opts.mesmaMarca) +
        `</details>`,
    );
  }
  if (opts.mesmaCidade.length && opts.nomeCidade) {
    partes.push(
      `<details class="exc-bloco-recolhivel exc-det-descoberta">` +
        `<summary class="exc-bloco-recolhivel-resumo">` +
        `${esc(prefixo)} em ${esc(opts.nomeCidade)}` +
        `</summary>` +
        htmlListaSugestoesExclusivo(opts.mesmaCidade, {
          codigoCidade: opts.codigoCidade,
        }) +
        `</details>`,
    );
  }
  return partes.join("");
}
