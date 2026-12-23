/**
 * Detalhe geográfico de marca/modelo exclusivo: concentração, listas e CSV.
 * Usa só posições reais dos arquivos `mm/marcas` + `municipios.json`.
 */

import { normalizar } from "./busca";
import { gerarCsv, numeroCsv } from "./csv";
import type { Dados } from "./dados";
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
} from "./exclusivos-raridade";
import { esc } from "./html";
import type { ArquivoMarca, IndiceMM, ModeloDaMarca } from "./mm";
import { montarGeografia, somarCidades } from "./mm-geo-base";
import { formatarInteiro } from "./format";
import {
  ESTADO_PESQUISA_PADRAO,
  hashPesquisa,
  type EstadoPesquisa,
} from "./pesquisa";
import { hashEstado, hashMarca, hashModelo, hashMunicipio } from "./rotas";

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
    municipio: opts.cidadeLider ? hashMunicipio(opts.cidadeLider.codigo) : null,
    estado: opts.ufLider ? hashEstado(opts.ufLider.uf) : null,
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
