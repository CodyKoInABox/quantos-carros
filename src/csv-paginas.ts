/**
 * CSV das páginas de cidade, estado, região e Brasil e do comparador.
 * Contas puras, sem DOM. Formato comum: UTF-8 com BOM e separador ";".
 *
 * Páginas de lugar usam colunas fixas "secao;item;valor;detalhe", para o arquivo
 * abrir no Excel/Sheets como uma tabela retangular mesmo com várias seções.
 */

import type { CelulaCsv } from "./csv";
import { BOM_UTF8, escaparCelulaCsv, gerarCsv, numeroCsv } from "./csv";
import type { Dados } from "./dados";
import { valoresPorCodigo } from "./dados";
import { porMilHabitantes } from "./selecao";
import { slugNome } from "./rotas";
import {
  agregarLugar,
  distribuicaoTipos,
  porMil,
  resumoPorUf,
} from "./regiao-estado";
import type { Lugar } from "./regiao-estado";
import { linhasEstados, ordenarEstados } from "./brasil";
import { distribuicaoTipos as tiposComparar, resumoCidade } from "./comparar";
import { distribuicaoRegioes, montarGeo, resumoMM } from "./comparar-mm";
import type { DadosItem } from "./comparar-mm";
import type { AbaMM } from "./comparar-mm-rotas";
import { distribuicaoTiposEstados, resumoEstado } from "./comparar-estados";
import { distribuicaoTiposRegioes, resumoRegiao } from "./comparar-regioes";
import type { IndiceMM } from "./mm";
import type { ValorSerie } from "./historico";
import type {
  DestaquesCalculados,
  FiltroDestaques,
  RecordeMunicipio,
} from "./destaques";
import { FILTRO_DESTAQUES_PADRAO, rotuloRecorteDestaques } from "./destaques";
import { reconciliarRegiaoUf } from "./ranking-municipios";

type Linha = CelulaCsv[];

export const COLUNAS_LUGAR = ["secao", "item", "valor", "detalhe"];

/** Colunas do CSV de `#/destaques` (recordes municipais do recorte ativo). */
export const COLUNAS_DESTAQUES = [
  "categoria",
  "posicao",
  "codigo_ibge",
  "municipio",
  "uf",
  "valor",
  "unidade",
  "populacao",
  "frota_total",
  "escopo",
] as const;

const pct = (parte: number, total: number): string =>
  total > 0 ? numeroCsv((parte / total) * 100, 1) : "";

function tiposDoLugar(
  dados: Dados,
  lugar: ReturnType<typeof agregarLugar>,
): Linha[] {
  const brasil = agregarLugar(dados, null);
  return distribuicaoTipos(dados.frota, dados.meta.tipos, lugar, brasil).map(
    (t) => [
      "Tipo de veículo",
      t.rotulo,
      t.qtd,
      [
        t.pct === null ? "" : numeroCsv(t.pct, 1) + "% do total",
        numeroCsv(porMil(t.qtd, lugar.populacao), 1) + " por 1.000 hab.",
      ]
        .filter(Boolean)
        .join(" | "),
    ],
  );
}

// ---------- cidade ----------

export interface EvolucaoCsv {
  meses: readonly string[];
  serie: readonly ValorSerie[];
}

export interface ItemMMCsv {
  nome: string;
  qtd: number;
}

/** Top de marcas ou modelos e o total da frota com marca/modelo (para o %). */
export interface TopMMCsv {
  itens: readonly ItemMMCsv[];
  total: number;
}

export interface ExtrasCidade {
  evolucao?: EvolucaoCsv | null;
  marcas?: TopMMCsv | null;
  modelos?: TopMMCsv | null;
}

export function csvMunicipio(
  dados: Dados,
  codigo: string,
  extras: ExtrasCidade = {},
): string {
  const m = dados.municipios[codigo];
  if (!m) return gerarCsv(COLUNAS_LUGAR, []);
  const linha = dados.frota.municipios[codigo];
  const col = (c: string): number | null => {
    const i = dados.frota.colunas.indexOf(c);
    return linha && i >= 0 ? (linha[i] ?? 0) : null;
  };
  const total = valoresPorCodigo(dados.frota, "TOTAL").get(codigo) ?? null;
  const taxa = (v: number | null) =>
    v === null ? "" : numeroCsv(porMilHabitantes(v, m.populacao), 1);
  const linhas: Linha[] = [
    ["Resumo", "Código IBGE", codigo, ""],
    ["Resumo", "Município", m.nome, ""],
    ["Resumo", "UF", m.uf, dados.meta.ufs[m.uf] ?? ""],
    ["Resumo", "Mês de referência", dados.frota.mes, ""],
    ["Resumo", "População (" + dados.meta.populacao.ano + ")", m.populacao, ""],
    ["Resumo", "Total de veículos", total, ""],
    ["Resumo", "Veículos por 1.000 hab.", taxa(total), ""],
    ["Resumo", "Automóveis por 1.000 hab.", taxa(col("AUTOMOVEL")), ""],
    ["Resumo", "Motocicletas por 1.000 hab.", taxa(col("MOTOCICLETA")), ""],
  ];
  const agregado = {
    colunas: dados.frota.colunas.map((_, i) => linha?.[i] ?? 0),
    total: total ?? 0,
    populacao: m.populacao,
    municipios: 1,
    lista: [],
  };
  linhas.push(...tiposDoLugar(dados, agregado));
  if (extras.evolucao) {
    extras.evolucao.meses.forEach((mes, i) => {
      const v = extras.evolucao!.serie[i];
      if (v !== null && v !== undefined)
        linhas.push(["Evolução", mes, v, "Total de veículos"]);
    });
  }
  const top = (secao: string, t: TopMMCsv | null | undefined) => {
    if (!t) return;
    const itens = t.itens;
    const soma = t.total;
    for (const it of itens)
      linhas.push([
        secao,
        it.nome,
        it.qtd,
        soma > 0 ? pct(it.qtd, soma) + "% da frota com marca/modelo" : "",
      ]);
  };
  top("Marca", extras.marcas);
  top("Modelo", extras.modelos);
  return gerarCsv(COLUNAS_LUGAR, linhas);
}

export function nomeCsvMunicipio(dados: Dados, codigo: string): string {
  const m = dados.municipios[codigo];
  if (!m) return "quantos-carros-municipio-" + codigo + ".csv";
  return (
    "quantos-carros-municipio-" +
    slugNome(m.nome) +
    "-" +
    m.uf.toLowerCase() +
    ".csv"
  );
}

// ---------- estado, região e Brasil ----------

export interface ExtrasLugar {
  /** Crescimento 2013–2026 (%) por UF e pela chave do lugar, se a série já chegou. */
  crescimentos?: Map<string, number | null> | null;
}

function resumoLugar(
  dados: Dados,
  lugar: Lugar,
  a: ReturnType<typeof agregarLugar>,
  extras: ExtrasLugar,
): Linha[] {
  const linhas: Linha[] = [
    ["Resumo", lugar.tipo === "regiao" ? "Região" : "Nome", lugar.nome, ""],
  ];
  if (lugar.tipo === "estado") linhas.push(["Resumo", "UF", lugar.chave, ""]);
  if (lugar.tipo !== "estado")
    linhas.push(["Resumo", "Estados", lugar.ufs.length, ""]);
  linhas.push(
    ["Resumo", "Mês de referência", dados.frota.mes, ""],
    ["Resumo", "Municípios", a.municipios, ""],
    ["Resumo", "População (" + dados.meta.populacao.ano + ")", a.populacao, ""],
    ["Resumo", "Total de veículos", a.total, ""],
    [
      "Resumo",
      "Veículos por 1.000 hab.",
      numeroCsv(porMil(a.total, a.populacao), 1),
      "",
    ],
  );
  const c = extras.crescimentos?.get(
    lugar.tipo === "brasil" ? "BR" : lugar.chaveHistorico,
  );
  if (c !== undefined && c !== null)
    linhas.push(["Resumo", "Crescimento 2013–2026 (%)", numeroCsv(c, 1), ""]);
  return linhas;
}

/** Estado ou região: resumo, tipos e todos os municípios (estado) ou os estados (região). */
export function csvLugar(
  dados: Dados,
  lugar: Lugar,
  extras: ExtrasLugar = {},
): string {
  const a = agregarLugar(dados, lugar.tipo === "brasil" ? null : lugar.ufs);
  const linhas = resumoLugar(dados, lugar, a, extras);
  linhas.push(...tiposDoLugar(dados, a));
  if (lugar.tipo === "regiao") {
    const porUf = resumoPorUf(dados);
    const estados = lugar.ufs
      .map((u) => porUf.get(u))
      .filter((r): r is NonNullable<typeof r> => !!r)
      .sort((x, y) => y.total - x.total);
    for (const e of estados) {
      const c = extras.crescimentos?.get(e.uf);
      linhas.push([
        "Estado",
        e.nome + " (" + e.uf + ")",
        e.total,
        [
          "população " + e.populacao,
          numeroCsv(e.porMil, 1) + " por 1.000 hab.",
          e.municipios + (e.municipios === 1 ? " município" : " municípios"),
          pct(e.total, a.total) + "% da região",
          c === undefined || c === null
            ? ""
            : "crescimento " + numeroCsv(c, 1) + "%",
        ]
          .filter(Boolean)
          .join(" | "),
      ]);
    }
  }
  if (lugar.tipo !== "brasil") {
    const lista = [...a.lista].sort(
      (x, y) => y.total - x.total || x.nome.localeCompare(y.nome, "pt-BR"),
    );
    lista.forEach((mu, i) => {
      linhas.push([
        "Município",
        mu.nome + (lugar.tipo === "regiao" ? " (" + mu.uf + ")" : ""),
        mu.total,
        [
          i + 1 + "º",
          "código IBGE " + mu.codigo,
          "população " + mu.populacao,
          mu.porMil === null ? "" : numeroCsv(mu.porMil, 1) + " por 1.000 hab.",
        ]
          .filter(Boolean)
          .join(" | "),
      ]);
    });
  }
  return gerarCsv(COLUNAS_LUGAR, linhas);
}

export function nomeCsvLugar(lugar: Lugar): string {
  if (lugar.tipo === "brasil") return "quantos-carros-brasil.csv";
  if (lugar.tipo === "estado")
    return "quantos-carros-estado-" + lugar.chave.toLowerCase() + ".csv";
  return "quantos-carros-regiao-" + lugar.chave + ".csv";
}

/**
 * Brasil: resumo e tipos no formato "secao;item;valor;detalhe", depois a tabela
 * dos 27 estados com uma coluna por indicador.
 */
export function csvBrasil(dados: Dados, extras: ExtrasLugar = {}): string {
  const a = agregarLugar(dados, null);
  const lugar: Lugar = {
    tipo: "brasil",
    chave: "BR",
    chaveHistorico: "BR",
    nome: "Brasil",
    ufs: Object.keys(dados.meta.ufs),
  };
  const linhas = resumoLugar(dados, lugar, a, extras);
  linhas.push(["Resumo", "Regiões", 5, ""]);
  linhas.push(...tiposDoLugar(dados, a));
  const out = [gerarCsv(COLUNAS_LUGAR, linhas).slice(1).trimEnd()];
  const estados = ordenarEstados(
    linhasEstados(dados, extras.crescimentos ?? null),
    "total",
  );
  const tab: Linha[] = [
    [
      "Posição",
      "UF",
      "Estado",
      "Região",
      "Municípios",
      "População",
      "Total de veículos",
      "% do Brasil",
      "Por 1.000 hab.",
      "Crescimento 2013–2026 (%)",
    ],
    ...estados.map((e, i): Linha => [
      i + 1,
      e.uf,
      e.nome,
      e.regiao,
      e.municipios,
      e.populacao,
      e.total,
      numeroCsv(e.pct, 1),
      numeroCsv(e.porMil, 1),
      numeroCsv(e.crescimento, 1),
    ]),
  ];
  out.push(tab.map((l) => l.map(escaparCelulaCsv).join(";")).join("\r\n"));
  return BOM_UTF8 + out.join("\r\n\r\n") + "\r\n";
}

// ---------- comparador ----------

const pos = (p: { posicao: number; de: number } | null) =>
  p ? p.posicao + "º de " + p.de : "";

/** Comparador de cidades: indicador + uma coluna por cidade. */
export function csvCompararCidades(
  dados: Dados,
  codigos: readonly string[],
): string {
  const rs = codigos
    .map((c) => resumoCidade(dados, c))
    .filter((r): r is NonNullable<typeof r> => r !== null);
  const ano = dados.meta.populacao.ano;
  const n1 = (v: number | null) => numeroCsv(v, 1);
  const linhas: Linha[] = [
    ["Código IBGE", ...rs.map((r) => r.codigo)],
    ["UF", ...rs.map((r) => r.uf)],
    ["Total de veículos", ...rs.map((r) => r.total)],
    ["População (" + ano + ")", ...rs.map((r) => r.populacao)],
    ["Veículos por 1.000 hab.", ...rs.map((r) => n1(r.porMil))],
    ["Automóveis por 1.000 hab.", ...rs.map((r) => n1(r.automoveisPorMil))],
    ["Motocicletas por 1.000 hab.", ...rs.map((r) => n1(r.motosPorMil))],
    ["Posição no estado (total)", ...rs.map((r) => pos(r.posUfTotal))],
    ["Posição no Brasil (total)", ...rs.map((r) => pos(r.posBrTotal))],
    [
      "Posição no Brasil (por 1.000 hab.)",
      ...rs.map((r) => pos(r.posBrPorMil)),
    ],
  ];
  for (const t of tiposComparar(
    dados,
    rs.map((r) => r.codigo),
  )) {
    linhas.push([t.rotulo + " (quantidade)", ...t.valores.map((v) => v.qtd)]);
    linhas.push([
      t.rotulo + " (% da frota)",
      ...t.valores.map((v) => n1(v.pct)),
    ]);
  }
  return gerarCsv(
    ["Indicador", ...rs.map((r) => r.nome + " – " + r.uf)],
    linhas,
  );
}

/** Comparador de marcas ou modelos: indicador + uma coluna por item. */
export function csvCompararMM(
  dados: Dados,
  indice: Pick<IndiceMM, "fonte">,
  itens: readonly DadosItem[],
): string {
  const geo = montarGeo(dados);
  const popBr = geo.populacao.reduce((x, y) => x + y, 0);
  const rs = itens.map((d) =>
    resumoMM(d, indice.fonte.total_municipios, popBr),
  );
  const fr = (v: number | null) => numeroCsv(v === null ? null : v * 100, 1);
  const linhas: Linha[] = [
    ["Total de veículos no Brasil", ...rs.map((r) => r.total)],
    ["% da frota brasileira", ...rs.map((r) => fr(r.pctFrota))],
    ["Veículos por 1.000 hab.", ...rs.map((r) => numeroCsv(r.porMil, 1))],
    [
      "Posição no ranking nacional",
      ...rs.map((r) => r.posicao + "º de " + r.de),
    ],
    [
      "Idade média da frota (anos)",
      ...rs.map((r) => numeroCsv(r.idadeMedia, 1)),
    ],
    ["% importados", ...rs.map((r) => fr(r.pctImportados))],
    ["Municípios onde aparece", ...rs.map((r) => r.municipios)],
  ];
  for (const l of distribuicaoRegioes(geo, itens)) {
    linhas.push([
      "Região " + l.regiao + " (quantidade)",
      ...l.valores.map((v) => v.qtd),
    ]);
    linhas.push([
      "Região " + l.regiao + " (% da frota)",
      ...l.valores.map((v) => fr(v.pct)),
    ]);
  }
  return gerarCsv(["Indicador", ...itens.map((d) => d.item.nome)], linhas);
}

/**
 * Comparador de estados: indicador + uma coluna por UF.
 * `crescimentos` é UF → % 2013→recente (opcional; sem série, a linha fica vazia).
 */
export function csvCompararEstados(
  dados: Dados,
  ufs: readonly string[],
  crescimentos?: Map<string, number | null> | null,
): string {
  const rs = ufs
    .map((u) => {
      const base = resumoEstado(dados, u);
      if (!base) return null;
      const c = crescimentos?.get(u.toUpperCase());
      return c === undefined ? base : { ...base, crescimento: c };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);
  const ano = dados.meta.populacao.ano;
  const n1 = (v: number | null) => numeroCsv(v, 1);
  const linhas: Linha[] = [
    ["UF", ...rs.map((r) => r.uf)],
    ["Região", ...rs.map((r) => r.regiao)],
    ["Municípios", ...rs.map((r) => r.municipios)],
    ["População (" + ano + ")", ...rs.map((r) => r.populacao)],
    ["Total de veículos", ...rs.map((r) => r.total)],
    ["Veículos por 1.000 hab.", ...rs.map((r) => n1(r.porMil))],
    ["Automóveis por 1.000 hab.", ...rs.map((r) => n1(r.automoveisPorMil))],
    ["Motocicletas por 1.000 hab.", ...rs.map((r) => n1(r.motosPorMil))],
    ["Crescimento 2013 → 2026 (%)", ...rs.map((r) => n1(r.crescimento))],
  ];
  for (const t of distribuicaoTiposEstados(
    dados,
    rs.map((r) => r.uf),
  )) {
    linhas.push([t.rotulo + " (quantidade)", ...t.valores.map((v) => v.qtd)]);
    linhas.push([
      t.rotulo + " (% da frota)",
      ...t.valores.map((v) => n1(v.pct)),
    ]);
  }
  return gerarCsv(
    ["Indicador", ...rs.map((r) => r.nome + " (" + r.uf + ")")],
    linhas,
  );
}

/**
 * Comparador de regiões: indicador + uma coluna por região.
 * `crescimentos` é slug → % 2013→recente (opcional; sem série, a linha fica vazia).
 */
export function csvCompararRegioes(
  dados: Dados,
  slugs: readonly string[],
  crescimentos?: Map<string, number | null> | null,
): string {
  const br = agregarLugar(dados, null).total;
  const rs = slugs
    .map((s) => {
      const base = resumoRegiao(dados, s, null, br);
      if (!base) return null;
      const c = crescimentos?.get(s.toLowerCase());
      return c === undefined ? base : { ...base, crescimento: c };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);
  const ano = dados.meta.populacao.ano;
  const n1 = (v: number | null) => numeroCsv(v, 1);
  const linhas: Linha[] = [
    ["Slug", ...rs.map((r) => r.slug)],
    ["Estados (UFs)", ...rs.map((r) => r.estados)],
    ["Municípios", ...rs.map((r) => r.municipios)],
    ["População (" + ano + ")", ...rs.map((r) => r.populacao)],
    ["Total de veículos", ...rs.map((r) => r.total)],
    ["Veículos por 1.000 hab.", ...rs.map((r) => n1(r.porMil))],
    ["% da frota do Brasil", ...rs.map((r) => n1(r.participacaoBr))],
    ["Automóveis por 1.000 hab.", ...rs.map((r) => n1(r.automoveisPorMil))],
    ["Motocicletas por 1.000 hab.", ...rs.map((r) => n1(r.motosPorMil))],
    ["Crescimento 2013 → 2026 (%)", ...rs.map((r) => n1(r.crescimento))],
  ];
  for (const t of distribuicaoTiposRegioes(
    dados,
    rs.map((r) => r.slug),
  )) {
    linhas.push([t.rotulo + " (quantidade)", ...t.valores.map((v) => v.qtd)]);
    linhas.push([
      t.rotulo + " (% da frota)",
      ...t.valores.map((v) => n1(v.pct)),
    ]);
  }
  return gerarCsv(["Indicador", ...rs.map((r) => r.nome)], linhas);
}

export function nomeCsvComparacao(
  tipo: "cidades" | "estados" | "regioes" | AbaMM,
  opcoes: { comModelo?: boolean } = {},
): string {
  return (
    "quantos-carros-comparacao-" +
    tipo +
    (opcoes.comModelo ? "-com-modelo" : "") +
    ".csv"
  );
}

// ---------- marca e modelo ----------

export interface ItemQtdCsv {
  nome: string;
  qtd: number;
  /** Texto opcional na coluna detalhe (ex.: "% da marca", "UF"). */
  detalhe?: string;
}

export interface UfQtdCsv {
  uf: string;
  nome: string;
  qtd: number;
}

export interface MunicipioQtdCsv {
  nome: string;
  uf: string;
  qtd: number;
}

export interface DadosCsvMarca {
  marca: string;
  slug: string;
  total: number;
  /** Total da frota com marca/modelo no Brasil (para a participação). */
  frotaBrasil: number;
  municipiosComRegistro: number;
  idadeMedia: number | null;
  importados: number;
  modelos: readonly ItemQtdCsv[];
  ufs: readonly UfQtdCsv[];
  municipios: readonly MunicipioQtdCsv[];
}

export interface DadosCsvModelo {
  marca: string;
  modelo: string;
  marcaSlug: string;
  modeloSlug: string;
  total: number;
  totalMarca: number;
  municipiosComRegistro: number;
  idadeMedia: number | null;
  importados: number;
  ufs: readonly UfQtdCsv[];
  municipios: readonly MunicipioQtdCsv[];
}

function linhasUf(ufs: readonly UfQtdCsv[], total: number): Linha[] {
  return ufs.map((u) => [
    "Distribuição por UF",
    u.nome + " (" + u.uf + ")",
    u.qtd,
    total > 0 ? pct(u.qtd, total) + "% do total" : "",
  ]);
}

function linhasMunicipios(
  municipios: readonly MunicipioQtdCsv[],
  total: number,
): Linha[] {
  return municipios.map((m, i) => [
    "Principais municípios",
    m.nome + " (" + m.uf + ")",
    m.qtd,
    [i + 1 + "º", total > 0 ? pct(m.qtd, total) + "% do total" : ""]
      .filter(Boolean)
      .join(" | "),
  ]);
}

/** Página da marca: resumo, UFs, modelos e principais municípios. */
export function csvMarca(d: DadosCsvMarca): string {
  const linhas: Linha[] = [
    ["Resumo", "Marca", d.marca, ""],
    ["Resumo", "Total de veículos", d.total, ""],
    [
      "Resumo",
      "Participação no Brasil",
      d.frotaBrasil > 0 ? pct(d.total, d.frotaBrasil) + "%" : "",
      "",
    ],
    ["Resumo", "Municípios com registro", d.municipiosComRegistro, ""],
    ["Resumo", "Idade média (anos)", numeroCsv(d.idadeMedia, 1), ""],
    [
      "Resumo",
      "% importados",
      d.total > 0 ? pct(d.importados, d.total) + "%" : "",
      "",
    ],
    ["Resumo", "Nº de modelos", d.modelos.length, ""],
  ];
  linhas.push(...linhasUf(d.ufs, d.total));
  for (const m of d.modelos)
    linhas.push([
      "Principais modelos",
      m.nome,
      m.qtd,
      d.total > 0 ? pct(m.qtd, d.total) + "% da marca" : (m.detalhe ?? ""),
    ]);
  linhas.push(...linhasMunicipios(d.municipios, d.total));
  return gerarCsv(COLUNAS_LUGAR, linhas);
}

export function nomeCsvMarca(slug: string): string {
  return "quantos-carros-marca-" + slugNome(slug) + ".csv";
}

/** Página do modelo: resumo, UFs e principais municípios. */
export function csvModelo(d: DadosCsvModelo): string {
  const linhas: Linha[] = [
    ["Resumo", "Marca", d.marca, ""],
    ["Resumo", "Modelo", d.modelo, ""],
    ["Resumo", "Total de veículos", d.total, ""],
    [
      "Resumo",
      "Participação na marca",
      d.totalMarca > 0 ? pct(d.total, d.totalMarca) + "%" : "",
      "",
    ],
    ["Resumo", "Municípios com registro", d.municipiosComRegistro, ""],
    ["Resumo", "Idade média (anos)", numeroCsv(d.idadeMedia, 1), ""],
    [
      "Resumo",
      "% importados",
      d.total > 0 ? pct(d.importados, d.total) + "%" : "",
      "",
    ],
  ];
  linhas.push(...linhasUf(d.ufs, d.total));
  linhas.push(...linhasMunicipios(d.municipios, d.total));
  return gerarCsv(COLUNAS_LUGAR, linhas);
}

export function nomeCsvModelo(marcaSlug: string, modeloSlug: string): string {
  return (
    "quantos-carros-modelo-" +
    slugNome(marcaSlug) +
    "-" +
    slugNome(modeloSlug) +
    ".csv"
  );
}

// ---------- destaques ----------

export interface MetaCsvDestaques {
  ufs: Record<string, string>;
}

function escopoDestaques(
  filtro: FiltroDestaques,
  meta: MetaCsvDestaques,
): string {
  return rotuloRecorteDestaques(filtro, meta.ufs) ?? "Brasil";
}

function formatarValorDestaque(
  valor: number,
  unidade: "veiculos" | "por-mil" | "pct",
): string {
  if (unidade === "veiculos") return String(valor);
  return numeroCsv(valor, 1);
}

function linhaRecorde(
  categoria: string,
  posicao: number | "",
  r: RecordeMunicipio,
  unidade: "veiculos" | "por-mil" | "pct",
  unidadeRotulo: string,
  escopo: string,
): Linha {
  return [
    categoria,
    posicao,
    r.codigo,
    r.nome,
    r.uf,
    formatarValorDestaque(r.valor, unidade),
    unidadeRotulo,
    r.populacao,
    r.total,
    escopo,
  ];
}

function linhasPodio(
  categoria: string,
  itens: readonly RecordeMunicipio[],
  unidade: "por-mil" | "pct",
  unidadeRotulo: string,
  escopo: string,
): Linha[] {
  return itens.map((r, i) =>
    linhaRecorde(categoria, i + 1, r, unidade, unidadeRotulo, escopo),
  );
}

/**
 * CSV dos recordes municipais do recorte ativo em `#/destaques`.
 * Crescimento e elétricos só entram quando já carregados (listas não vazias).
 */
export function csvDestaques(
  d: DestaquesCalculados,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
  meta: MetaCsvDestaques,
): string {
  const f = reconciliarRegiaoUf(filtro.regiao, filtro.uf);
  const escopo = escopoDestaques(f, meta);
  const linhas: Linha[] = [];

  if (d.maiorFrota)
    linhas.push(
      linhaRecorde(
        "Maior frota",
        1,
        d.maiorFrota,
        "veiculos",
        "veículos",
        escopo,
      ),
    );
  if (d.menorFrota)
    linhas.push(
      linhaRecorde(
        "Menor frota",
        1,
        d.menorFrota,
        "veiculos",
        "veículos",
        escopo,
      ),
    );

  linhas.push(
    ...linhasPodio(
      "Automóveis por 1.000 hab.",
      d.autosPorMil,
      "por-mil",
      "por 1.000 hab.",
      escopo,
    ),
  );
  if (d.autosPorMilGeral)
    linhas.push(
      linhaRecorde(
        "Automóveis por 1.000 hab. (líder geral)",
        "",
        d.autosPorMilGeral,
        "por-mil",
        "por 1.000 hab.",
        escopo,
      ),
    );

  linhas.push(
    ...linhasPodio(
      "Motocicletas por 1.000 hab.",
      d.motosPorMil,
      "por-mil",
      "por 1.000 hab.",
      escopo,
    ),
  );
  linhas.push(
    ...linhasPodio(
      "% de motocicletas na frota",
      d.motosPct,
      "pct",
      "%",
      escopo,
    ),
  );

  if (d.crescimento.length)
    linhas.push(
      ...linhasPodio(
        "Maior crescimento 2013→2026",
        d.crescimento,
        "pct",
        "%",
        escopo,
      ),
    );
  if (d.eletricos.length)
    linhas.push(
      ...linhasPodio("Mais elétricos", d.eletricos, "pct", "%", escopo),
    );

  return gerarCsv([...COLUNAS_DESTAQUES], linhas);
}

/** Nome do arquivo CSV de `#/destaques` conforme o recorte. */
export function nomeArquivoCsvDestaques(
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
): string {
  const { regiao, uf } = reconciliarRegiaoUf(filtro.regiao, filtro.uf);
  if (uf) return "quantos-carros-destaques-" + uf.toLowerCase() + ".csv";
  if (regiao) return "quantos-carros-destaques-regiao-" + regiao + ".csv";
  return "quantos-carros-destaques-brasil.csv";
}
