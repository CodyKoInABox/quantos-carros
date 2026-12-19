/**
 * Cartão PNG 1200×630 para a página `#/destaques` (Brasil, região ou UF).
 * Grid 2×2 com os principais recordes; reaproveita paleta, tipografia, escala 2×
 * e helpers de canvas das outras exportações PNG.
 */

import {
  canvasParaBlobPng,
  copiarCanvasPngOuBaixar,
  type ResultadoCopiaCartao,
} from "./cartao-clipboard";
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
import { eModeloSemInformacao, lerComModeloDoHash } from "./dados-mm";
import {
  FILTRO_DESTAQUES_PADRAO,
  POP_MINIMA_DESTAQUES,
  ROTULOS_TEMA_DESTAQUES,
  TEMA_DESTAQUES_PADRAO,
  ehRotaDestaques,
  ehTemaDestaques,
  filtrarCartoesPorBusca,
  lerFiltroDestaques,
  lerTemaDestaques,
  montarDestaques,
  rotuloRecorteDestaques,
  slugBuscaDestaques,
  temRecorteDestaques,
  type CategoriaPredominante,
  type DestaquesCalculados,
  type FiltroDestaques,
  type IdCartaoDestaque,
  type ItemMarcaDestaque,
  type ItemModeloDestaque,
  type RecordeMunicipio,
  type TemaDestaques,
} from "./destaques";
import {
  baixarBlob,
  CORES_EXPORTACAO,
  periodoCurto,
} from "./exportar-mapa-png";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";

export type { TemaExportacao, ResultadoCartaoPagina, ResultadoCopiaCartao };

const pct1 = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const pctVar = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});

/** Um dos 4 blocos do grid 2×2. */
export interface BlocoCartaoDestaques {
  rotulo: string;
  /** Ex.: `São Paulo (SP)`. */
  cidade: string;
  /** Ex.: `9.736.932 veículos` ou `+118,4%`. */
  valor: string;
}

export interface DadosCartaoDestaques {
  titulo: string;
  subtitulo: string;
  blocos: readonly [
    BlocoCartaoDestaques,
    BlocoCartaoDestaques,
    BlocoCartaoDestaques,
    BlocoCartaoDestaques,
  ];
  fonte: string;
  filtro: FiltroDestaques;
  /** Tema ativo (`?tema=`). `"todos"` = cartão clássico 2×2. */
  tema: TemaDestaques;
  /** Busca textual ativa (vazia = sem filtro de busca). */
  consulta: string;
}

/** Estado da página `#/destaques` para o cartão refletir o que já foi carregado. */
export interface CacheCartaoDestaques {
  filtro: FiltroDestaques;
  destaques: DestaquesCalculados;
  mes: string;
  ufs: Record<string, string>;
  /** Busca textual da página (vazia = sem filtro). */
  consulta: string;
}

let cachePagina: CacheCartaoDestaques | null = null;

function filtrosIguais(a: FiltroDestaques, b: FiltroDestaques): boolean {
  return a.uf === b.uf && a.regiao === b.regiao;
}

/** Atualiza o cache após cada render/redesenho de `#/destaques`. */
export function atualizarCacheCartaoDestaques(
  cache: CacheCartaoDestaques,
): void {
  cachePagina = cache;
}

/** Lê o cache (testes / download). */
export function lerCacheCartaoDestaques(): CacheCartaoDestaques | null {
  return cachePagina;
}

/** Limpa o cache (testes). */
export function limparCacheCartaoDestaques(): void {
  cachePagina = null;
}

/** Título do cartão conforme o recorte, o tema (`?tema=`) e a busca textual. */
export function tituloCartaoDestaques(
  filtro: FiltroDestaques,
  ufs: Record<string, string>,
  tema: TemaDestaques = TEMA_DESTAQUES_PADRAO,
  consulta = "",
): string {
  let base: string;
  if (filtro.uf) base = `Destaques — ${ufs[filtro.uf] ?? filtro.uf}`;
  else if (filtro.regiao) {
    const rotulo = rotuloRecorteDestaques(filtro, ufs);
    base = rotulo ? `Destaques — ${rotulo}` : "Destaques do Brasil";
  } else {
    base = "Destaques do Brasil";
  }
  if (tema !== TEMA_DESTAQUES_PADRAO && ehTemaDestaques(tema))
    base = `${base} · ${ROTULOS_TEMA_DESTAQUES[tema]}`;
  const busca = consulta.trim();
  if (busca) base = `${base} — filtro: "${busca}"`;
  return base;
}

/**
 * Subtítulo: mês de referência + nota do recorte (ou piso de população no
 * Brasil inteiro).
 */
export function subtituloCartaoDestaques(
  mesReferencia: string,
  filtro: FiltroDestaques,
  ufs: Record<string, string>,
): string {
  const mes = mesReferencia.trim();
  if (temRecorteDestaques(filtro)) {
    const rotulo = rotuloRecorteDestaques(filtro, ufs) ?? "recorte";
    return `${mes} · Recorte: ${rotulo}`;
  }
  return `${mes} · Municípios ≥ ${formatarInteiro(POP_MINIMA_DESTAQUES)} hab.`;
}

/** Rodapé: `SENATRAN • IBGE • Quantos Carros · out/2026`. */
export function textoFonteCartaoDestaques(mesReferencia: string): string {
  const mes = periodoCurto(mesReferencia);
  return `SENATRAN • IBGE • Quantos Carros${mes ? ` · ${mes}` : ""}`;
}

/**
 * Nome do PNG: `quantos-carros-destaques-brasil.png`,
 * `…-destaques-pr.png`, `…-destaques-regiao-nordeste.png`,
 * `…-destaques-brasil-combustivel.png` (com `?tema=` ativo),
 * `…-destaques-brasil-diesel.png` (busca),
 * `…-destaques-brasil-combustivel-diesel.png` (tema + busca).
 * Com `"todos"` e busca vazia, slugs extras não entram no nome.
 */
export function nomeArquivoCartaoDestaques(
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
  tema: TemaDestaques = TEMA_DESTAQUES_PADRAO,
  consulta = "",
): string {
  const partes: string[] = ["destaques"];
  if (filtro.uf) partes.push(filtro.uf.toLowerCase());
  else if (filtro.regiao) partes.push("regiao", filtro.regiao);
  else partes.push("brasil");
  if (tema !== TEMA_DESTAQUES_PADRAO && ehTemaDestaques(tema))
    partes.push(tema);
  const slugBusca = slugBuscaDestaques(consulta);
  if (slugBusca) partes.push(slugBusca);
  return nomeArquivoCartao(...partes);
}

function nomeCidadeUf(r: RecordeMunicipio): string {
  return `${r.nome} (${r.uf})`;
}

function blocoVazio(rotulo: string): BlocoCartaoDestaques {
  return { rotulo, cidade: "–", valor: "–" };
}

function blocoDe(
  rotulo: string,
  r: RecordeMunicipio | null | undefined,
  formatar: (r: RecordeMunicipio) => string,
): BlocoCartaoDestaques {
  if (!r) return blocoVazio(rotulo);
  return { rotulo, cidade: nomeCidadeUf(r), valor: formatar(r) };
}

function fmtFrota(r: RecordeMunicipio): string {
  return `${formatarInteiro(r.valor)} veículos`;
}

function fmtPorMil(r: RecordeMunicipio): string {
  return `${formatarPorMil(r.valor)} / 1.000 hab.`;
}

function fmtPct(r: RecordeMunicipio): string {
  return `${pct1.format(r.valor)}%`;
}

function fmtCrescimento(r: RecordeMunicipio): string {
  return `${pctVar.format(r.valor)}%`;
}

function fmtColecao(r: RecordeMunicipio): string {
  return `${formatarPorMil(r.valor)} / 100 mil hab.`;
}

function fmtIdade(idade: number): string {
  return `${pct1.format(idade)} anos`;
}

function fmtImportados(pct: number): string {
  return `${pct1.format(pct * 100)}% importados`;
}

function fmtEspalhados(n: number): string {
  return `${formatarInteiro(n)} municípios`;
}

function blocoMarca(
  rotulo: string,
  m: ItemMarcaDestaque | null | undefined,
  valor: string,
): BlocoCartaoDestaques {
  if (!m) return blocoVazio(rotulo);
  return { rotulo, cidade: m.nome, valor };
}

function blocoModelo(
  rotulo: string,
  m: ItemModeloDestaque | null | undefined,
  valor: string,
): BlocoCartaoDestaques {
  if (!m) return blocoVazio(rotulo);
  return {
    rotulo,
    cidade: `${m.marcaNome} ${m.nome}`,
    valor,
  };
}

function blocoCategoria(
  rotulo: string,
  cat: CategoriaPredominante | null | undefined,
): BlocoCartaoDestaques {
  if (!cat) return blocoVazio(rotulo);
  return {
    rotulo,
    cidade: cat.rotulo,
    valor: `${pct1.format(cat.pct)}%`,
  };
}

function primeiroModelo(
  itens: readonly ItemModeloDestaque[],
  comModelo: boolean,
): ItemModeloDestaque | undefined {
  if (!comModelo) return itens[0];
  return itens.find((m) => !eModeloSemInformacao(m));
}

/** Rótulo curto do cartão no PNG (grid temático e blocos vazios). */
const ROTULOS_CARTAO_PNG: Record<IdCartaoDestaque, string> = {
  "maior-frota": "Maior frota",
  "menor-frota": "Menor frota",
  "menos-veiculos-por-mil": "Menos veículos / 1.000 hab.",
  "autos-por-mil": "Mais carros / 1.000 hab.",
  "autos-pct": "Maior % de automóveis",
  "motos-por-mil": "Mais motos / 1.000 hab.",
  "motos-pct": "Maior % de motocicletas",
  "caminhoes-por-mil": "Mais caminhões / 1.000 hab.",
  "caminhoes-pct": "Maior % de caminhões",
  "onibus-por-mil": "Mais ônibus / 1.000 hab.",
  "onibus-pct": "Maior % de ônibus",
  "caminhonetes-por-mil": "Mais caminhonetes / 1.000 hab.",
  "caminhonetes-pct": "Maior % de caminhonetes",
  crescimento: "Maior crescimento (2013→2026)",
  "menor-crescimento": "Menor crescimento (2013→2026)",
  eletricos: "Mais elétricos",
  diesel: "Mais diesel",
  gnv: "Mais GNV",
  flex: "Mais flex",
  etanol: "Mais etanol",
  gasolina: "Mais gasolina",
  "gasolina-eletrico": "Mais híbridos gasolina/elétrico (%)",
  "gasolina-alcool-eletrico": "Mais híbridos flex (%)",
  "hibrido-plug-in": "Mais híbridos plug-in (%)",
  "gasolina-alcool-gas-natural": "Mais flex + GNV (%)",
  "gasolina-gas-natural-veicular": "Mais gasolina + GNV (%)",
  hibrido: "Mais híbridos (%)",
  "diesel-eletrico": "Mais híbridos diesel/elétrico (%)",
  "alcool-gas-natural-veicular": "Mais álcool + GNV (%)",
  "eletrico-fonte-externa": "Mais elétricos fonte externa (%)",
  "eletrico-fonte-interna": "Mais elétricos fonte interna (%)",
  "gasol-gas-natural-combustivel": "Mais gasolina / gás natural (%)",
  "gas-metano": "Mais gás metano (%)",
  "alcool-gas-natural-combustivel": "Mais álcool / gás natural (%)",
  "diesel-gas-natural-veicular": "Mais diesel + GNV (%)",
  gasogenio: "Mais gasogênio (%)",
  "gas-natural-liquefeito": "Mais GNL (%)",
  "diesel-gas-natural-combustivel": "Mais diesel / gás natural (%)",
  "celula-combustivel": "Mais célula de combustível (%)",
  "etanol-eletrico": "Mais etanol / elétrico (%)",
  "hibrido-gas-natural-veicular": "Mais híbrido + GNV (%)",
  "alta-potencia": "Mais alta potência (200+ cv)",
  "potencia-acima-500": "Mais veículos acima de 500 cv (%)",
  "potencia-301-500": "Mais veículos de 301 a 500 cv (%)",
  "potencia-201-300": "Mais veículos de 201 a 300 cv (%)",
  "potencia-151-200": "Mais veículos de 151 a 200 cv (%)",
  "potencia-126-150": "Mais veículos de 126 a 150 cv (%)",
  "potencia-101-125": "Mais veículos de 101 a 125 cv (%)",
  "potencia-76-100": "Mais veículos de 76 a 100 cv (%)",
  "potencia-51-75": "Mais veículos de 51 a 75 cv (%)",
  "potencia-21-50": "Mais veículos de 21 a 50 cv (%)",
  "potencia-ate-20": "Mais veículos de até 20 cv (%)",
  colecao: "Mais de coleção / 100 mil hab.",
  carga: "Mais carga (%)",
  misto: "Mais mistos (%)",
  tracao: "Mais tração (%)",
  especial: "Mais especiais (%)",
  corrida: "Mais corrida (%)",
  passageiro: "Mais passageiros (%)",
  "alienacao-fiduciaria": "Mais financiados (%)",
  "restricao-judicial": "Mais restrição judicial (%)",
  "restricao-roubo-furto": "Mais restrição roubo/furto (%)",
  "sem-restricao": "Mais sem restrição (%)",
  "beneficio-tributario": "Mais benefício tributário (%)",
  arrendamento: "Mais leasing (%)",
  "restricao-administrativa": "Mais restrição administrativa (%)",
  "reserva-de-dominio": "Mais reserva de domínio (%)",
  penhor: "Mais penhor (%)",
  "baixa-alienacao-judicial": "Mais baixa de alienação judicial (%)",
  brancos: "Mais brancos (%)",
  pretos: "Mais pretos (%)",
  prata: "Mais prata (%)",
  vermelhos: "Mais vermelhos (%)",
  cinza: "Mais cinza (%)",
  azul: "Mais azuis (%)",
  verde: "Mais verdes (%)",
  amarelo: "Mais amarelos (%)",
  marrom: "Mais marrons (%)",
  laranja: "Mais laranjas (%)",
  bege: "Mais beges (%)",
  dourada: "Mais dourados (%)",
  roxa: "Mais roxos (%)",
  rosa: "Mais rosas (%)",
  grena: "Mais grenás (%)",
  fantasia: "Mais fantasias (%)",
  pesados: "Mais pesados 3+ eixos (%)",
  "eixos-2": "Mais veículos de 2 eixos (%)",
  "eixos-1": "Mais veículos de 1 eixo (%)",
  "eixos-3": "Mais veículos de 3 eixos (%)",
  "eixos-4": "Mais veículos de 4 eixos (%)",
  "eixos-5-ou-mais": "Mais veículos de 5 ou mais eixos (%)",
  "cor-predominante": "Cor predominante",
  "combustivel-predominante": "Combustível predominante",
  "marcas-lideres": "Marca líder",
  "modelos-lideres": "Modelo líder",
  "marcas-mais-novas": "Marcas com frota mais nova",
  "marcas-mais-antigas": "Marcas com frota mais antiga",
  "marcas-mais-importadas": "Marcas mais importadas",
  "marcas-mais-espalhadas": "Marcas mais espalhadas",
  "modelos-mais-novos": "Modelos com frota mais nova",
  "modelos-mais-antigos": "Modelos com frota mais antiga",
  "modelos-mais-importados": "Modelos mais importados",
  "modelos-mais-espalhados": "Modelos mais espalhados",
  "carros-exclusivos": "Carros exclusivos",
  "motos-exclusivas": "Motos exclusivas",
};

/**
 * Converte um cartão do catálogo em bloco do PNG (ou `null` se sem dados).
 * `comModelo` aplica `?com_modelo=1` em líderes de modelo.
 */
function blocoDeIdCartao(
  id: IdCartaoDestaque,
  d: DestaquesCalculados,
  comModelo: boolean,
): BlocoCartaoDestaques | null {
  const rotulo = ROTULOS_CARTAO_PNG[id];
  switch (id) {
    case "maior-frota":
      return d.maiorFrota ? blocoDe(rotulo, d.maiorFrota, fmtFrota) : null;
    case "menor-frota":
      return d.menorFrota ? blocoDe(rotulo, d.menorFrota, fmtFrota) : null;
    case "menos-veiculos-por-mil":
      return d.menosVeiculosPorMil[0]
        ? blocoDe(rotulo, d.menosVeiculosPorMil[0], fmtPorMil)
        : null;
    case "autos-por-mil": {
      const autos = d.autosPorMil[0] ?? d.autosPorMilGeral;
      return autos ? blocoDe(rotulo, autos, fmtPorMil) : null;
    }
    case "autos-pct":
      return d.autosPct[0] ? blocoDe(rotulo, d.autosPct[0], fmtPct) : null;
    case "motos-por-mil":
      return d.motosPorMil[0]
        ? blocoDe(rotulo, d.motosPorMil[0], fmtPorMil)
        : null;
    case "motos-pct":
      return d.motosPct[0] ? blocoDe(rotulo, d.motosPct[0], fmtPct) : null;
    case "caminhoes-por-mil":
      return d.caminhoesPorMil[0]
        ? blocoDe(rotulo, d.caminhoesPorMil[0], fmtPorMil)
        : null;
    case "caminhoes-pct":
      return d.caminhoesPct[0]
        ? blocoDe(rotulo, d.caminhoesPct[0], fmtPct)
        : null;
    case "onibus-por-mil":
      return d.onibusPorMil[0]
        ? blocoDe(rotulo, d.onibusPorMil[0], fmtPorMil)
        : null;
    case "onibus-pct":
      return d.onibusPct[0] ? blocoDe(rotulo, d.onibusPct[0], fmtPct) : null;
    case "caminhonetes-por-mil":
      return d.caminhonetesPorMil[0]
        ? blocoDe(rotulo, d.caminhonetesPorMil[0], fmtPorMil)
        : null;
    case "caminhonetes-pct":
      return d.caminhonetesPct[0]
        ? blocoDe(rotulo, d.caminhonetesPct[0], fmtPct)
        : null;
    case "crescimento":
      return d.crescimento[0]
        ? blocoDe(rotulo, d.crescimento[0], fmtCrescimento)
        : null;
    case "menor-crescimento":
      return d.menorCrescimento[0]
        ? blocoDe(rotulo, d.menorCrescimento[0], fmtCrescimento)
        : null;
    case "eletricos":
      return d.eletricos[0] ? blocoDe(rotulo, d.eletricos[0], fmtPct) : null;
    case "diesel":
      return d.diesel[0] ? blocoDe(rotulo, d.diesel[0], fmtPct) : null;
    case "gnv":
      return d.gnv[0] ? blocoDe(rotulo, d.gnv[0], fmtPct) : null;
    case "flex":
      return d.flex[0] ? blocoDe(rotulo, d.flex[0], fmtPct) : null;
    case "etanol":
      return d.etanol[0] ? blocoDe(rotulo, d.etanol[0], fmtPct) : null;
    case "gasolina":
      return d.gasolina[0] ? blocoDe(rotulo, d.gasolina[0], fmtPct) : null;
    case "gasolina-eletrico":
      return d.gasolinaEletrico[0]
        ? blocoDe(rotulo, d.gasolinaEletrico[0], fmtPct)
        : null;
    case "gasolina-alcool-eletrico":
      return d.gasolinaAlcoolEletrico[0]
        ? blocoDe(rotulo, d.gasolinaAlcoolEletrico[0], fmtPct)
        : null;
    case "hibrido-plug-in":
      return d.hibridoPlugIn[0]
        ? blocoDe(rotulo, d.hibridoPlugIn[0], fmtPct)
        : null;
    case "gasolina-alcool-gas-natural":
      return d.flexGnv[0] ? blocoDe(rotulo, d.flexGnv[0], fmtPct) : null;
    case "gasolina-gas-natural-veicular":
      return d.gasolinaGnv[0]
        ? blocoDe(rotulo, d.gasolinaGnv[0], fmtPct)
        : null;
    case "hibrido":
      return d.hibrido[0] ? blocoDe(rotulo, d.hibrido[0], fmtPct) : null;
    case "diesel-eletrico":
      return d.dieselEletrico[0]
        ? blocoDe(rotulo, d.dieselEletrico[0], fmtPct)
        : null;
    case "alcool-gas-natural-veicular":
      return d.alcoolGnv[0] ? blocoDe(rotulo, d.alcoolGnv[0], fmtPct) : null;
    case "eletrico-fonte-externa":
      return d.eletricoFonteExterna[0]
        ? blocoDe(rotulo, d.eletricoFonteExterna[0], fmtPct)
        : null;
    case "eletrico-fonte-interna":
      return d.eletricoFonteInterna[0]
        ? blocoDe(rotulo, d.eletricoFonteInterna[0], fmtPct)
        : null;
    case "gasol-gas-natural-combustivel":
      return d.gasolinaGasNatural[0]
        ? blocoDe(rotulo, d.gasolinaGasNatural[0], fmtPct)
        : null;
    case "gas-metano":
      return d.gasMetano[0] ? blocoDe(rotulo, d.gasMetano[0], fmtPct) : null;
    case "alcool-gas-natural-combustivel":
      return d.alcoolGasNatural[0]
        ? blocoDe(rotulo, d.alcoolGasNatural[0], fmtPct)
        : null;
    case "diesel-gas-natural-veicular":
      return d.dieselGnv[0] ? blocoDe(rotulo, d.dieselGnv[0], fmtPct) : null;
    case "gasogenio":
      return d.gasogenio[0] ? blocoDe(rotulo, d.gasogenio[0], fmtPct) : null;
    case "gas-natural-liquefeito":
      return d.gnl[0] ? blocoDe(rotulo, d.gnl[0], fmtPct) : null;
    case "diesel-gas-natural-combustivel":
      return d.dieselGasNatural[0]
        ? blocoDe(rotulo, d.dieselGasNatural[0], fmtPct)
        : null;
    case "celula-combustivel":
      return d.celulaCombustivel[0]
        ? blocoDe(rotulo, d.celulaCombustivel[0], fmtPct)
        : null;
    case "etanol-eletrico":
      return d.etanolEletrico[0]
        ? blocoDe(rotulo, d.etanolEletrico[0], fmtPct)
        : null;
    case "hibrido-gas-natural-veicular":
      return d.hibridoGnv[0] ? blocoDe(rotulo, d.hibridoGnv[0], fmtPct) : null;
    case "alta-potencia":
      return d.altaPotencia[0]
        ? blocoDe(rotulo, d.altaPotencia[0], fmtPct)
        : null;
    case "potencia-acima-500":
      return d.potenciaAcima500[0]
        ? blocoDe(rotulo, d.potenciaAcima500[0], fmtPct)
        : null;
    case "potencia-301-500":
      return d.potencia301a500[0]
        ? blocoDe(rotulo, d.potencia301a500[0], fmtPct)
        : null;
    case "potencia-201-300":
      return d.potencia201a300[0]
        ? blocoDe(rotulo, d.potencia201a300[0], fmtPct)
        : null;
    case "potencia-151-200":
      return d.potencia151a200[0]
        ? blocoDe(rotulo, d.potencia151a200[0], fmtPct)
        : null;
    case "potencia-126-150":
      return d.potencia126a150[0]
        ? blocoDe(rotulo, d.potencia126a150[0], fmtPct)
        : null;
    case "potencia-101-125":
      return d.potencia101a125[0]
        ? blocoDe(rotulo, d.potencia101a125[0], fmtPct)
        : null;
    case "potencia-76-100":
      return d.potencia76a100[0]
        ? blocoDe(rotulo, d.potencia76a100[0], fmtPct)
        : null;
    case "potencia-51-75":
      return d.potencia51a75[0]
        ? blocoDe(rotulo, d.potencia51a75[0], fmtPct)
        : null;
    case "potencia-21-50":
      return d.potencia21a50[0]
        ? blocoDe(rotulo, d.potencia21a50[0], fmtPct)
        : null;
    case "potencia-ate-20":
      return d.potenciaAte20[0]
        ? blocoDe(rotulo, d.potenciaAte20[0], fmtPct)
        : null;
    case "colecao":
      return d.colecao[0] ? blocoDe(rotulo, d.colecao[0], fmtColecao) : null;
    case "carga":
      return d.carga[0] ? blocoDe(rotulo, d.carga[0], fmtPct) : null;
    case "misto":
      return d.misto[0] ? blocoDe(rotulo, d.misto[0], fmtPct) : null;
    case "tracao":
      return d.tracao[0] ? blocoDe(rotulo, d.tracao[0], fmtPct) : null;
    case "especial":
      return d.especial[0] ? blocoDe(rotulo, d.especial[0], fmtPct) : null;
    case "corrida":
      return d.corrida[0] ? blocoDe(rotulo, d.corrida[0], fmtPct) : null;
    case "passageiro":
      return d.passageiro[0] ? blocoDe(rotulo, d.passageiro[0], fmtPct) : null;
    case "alienacao-fiduciaria":
      return d.alienacaoFiduciaria[0]
        ? blocoDe(rotulo, d.alienacaoFiduciaria[0], fmtPct)
        : null;
    case "restricao-judicial":
      return d.restricaoJudicial[0]
        ? blocoDe(rotulo, d.restricaoJudicial[0], fmtPct)
        : null;
    case "restricao-roubo-furto":
      return d.restricaoRouboFurto[0]
        ? blocoDe(rotulo, d.restricaoRouboFurto[0], fmtPct)
        : null;
    case "sem-restricao":
      return d.semRestricao[0]
        ? blocoDe(rotulo, d.semRestricao[0], fmtPct)
        : null;
    case "beneficio-tributario":
      return d.beneficioTributario[0]
        ? blocoDe(rotulo, d.beneficioTributario[0], fmtPct)
        : null;
    case "arrendamento":
      return d.arrendamento[0]
        ? blocoDe(rotulo, d.arrendamento[0], fmtPct)
        : null;
    case "restricao-administrativa":
      return d.restricaoAdministrativa[0]
        ? blocoDe(rotulo, d.restricaoAdministrativa[0], fmtPct)
        : null;
    case "reserva-de-dominio":
      return d.reservaDeDominio[0]
        ? blocoDe(rotulo, d.reservaDeDominio[0], fmtPct)
        : null;
    case "penhor":
      return d.penhor[0] ? blocoDe(rotulo, d.penhor[0], fmtPct) : null;
    case "baixa-alienacao-judicial":
      return d.baixaAlienacaoJudicial[0]
        ? blocoDe(rotulo, d.baixaAlienacaoJudicial[0], fmtPct)
        : null;
    case "brancos":
      return d.brancos[0] ? blocoDe(rotulo, d.brancos[0], fmtPct) : null;
    case "pretos":
      return d.pretos[0] ? blocoDe(rotulo, d.pretos[0], fmtPct) : null;
    case "prata":
      return d.prata[0] ? blocoDe(rotulo, d.prata[0], fmtPct) : null;
    case "vermelhos":
      return d.vermelhos[0] ? blocoDe(rotulo, d.vermelhos[0], fmtPct) : null;
    case "cinza":
      return d.cinza[0] ? blocoDe(rotulo, d.cinza[0], fmtPct) : null;
    case "azul":
      return d.azul[0] ? blocoDe(rotulo, d.azul[0], fmtPct) : null;
    case "verde":
      return d.verde[0] ? blocoDe(rotulo, d.verde[0], fmtPct) : null;
    case "amarelo":
      return d.amarelo[0] ? blocoDe(rotulo, d.amarelo[0], fmtPct) : null;
    case "marrom":
      return d.marrom[0] ? blocoDe(rotulo, d.marrom[0], fmtPct) : null;
    case "laranja":
      return d.laranja[0] ? blocoDe(rotulo, d.laranja[0], fmtPct) : null;
    case "bege":
      return d.bege[0] ? blocoDe(rotulo, d.bege[0], fmtPct) : null;
    case "dourada":
      return d.dourada[0] ? blocoDe(rotulo, d.dourada[0], fmtPct) : null;
    case "roxa":
      return d.roxa[0] ? blocoDe(rotulo, d.roxa[0], fmtPct) : null;
    case "rosa":
      return d.rosa[0] ? blocoDe(rotulo, d.rosa[0], fmtPct) : null;
    case "grena":
      return d.grena[0] ? blocoDe(rotulo, d.grena[0], fmtPct) : null;
    case "fantasia":
      return d.fantasia[0] ? blocoDe(rotulo, d.fantasia[0], fmtPct) : null;
    case "pesados":
      return d.pesados[0] ? blocoDe(rotulo, d.pesados[0], fmtPct) : null;
    case "eixos-2":
      return d.eixos2[0] ? blocoDe(rotulo, d.eixos2[0], fmtPct) : null;
    case "eixos-1":
      return d.eixos1[0] ? blocoDe(rotulo, d.eixos1[0], fmtPct) : null;
    case "eixos-3":
      return d.eixos3[0] ? blocoDe(rotulo, d.eixos3[0], fmtPct) : null;
    case "eixos-4":
      return d.eixos4[0] ? blocoDe(rotulo, d.eixos4[0], fmtPct) : null;
    case "eixos-5-ou-mais":
      return d.eixos5OuMais[0]
        ? blocoDe(rotulo, d.eixos5OuMais[0], fmtPct)
        : null;
    case "cor-predominante":
      return d.corPredominante
        ? blocoCategoria(rotulo, d.corPredominante)
        : null;
    case "combustivel-predominante":
      return d.combustivelPredominante
        ? blocoCategoria(rotulo, d.combustivelPredominante)
        : null;
    case "marcas-lideres":
      return d.marcas[0]
        ? blocoMarca(
            rotulo,
            d.marcas[0],
            `${formatarInteiro(d.marcas[0].total)} veículos`,
          )
        : null;
    case "modelos-lideres": {
      const m = primeiroModelo(d.modelos, comModelo);
      return m
        ? blocoModelo(rotulo, m, `${formatarInteiro(m.total)} veículos`)
        : null;
    }
    case "marcas-mais-novas": {
      const m = d.marcasMaisNovas[0];
      return m ? blocoMarca(rotulo, m, fmtIdade(m.idade)) : null;
    }
    case "marcas-mais-antigas": {
      const m = d.marcasMaisAntigas[0];
      return m ? blocoMarca(rotulo, m, fmtIdade(m.idade)) : null;
    }
    case "marcas-mais-importadas": {
      const m = d.marcasMaisImportadas[0];
      return m ? blocoMarca(rotulo, m, fmtImportados(m.pctImportados)) : null;
    }
    case "marcas-mais-espalhadas": {
      const m = d.marcasMaisEspalhadas[0];
      return m ? blocoMarca(rotulo, m, fmtEspalhados(m.municipios)) : null;
    }
    case "modelos-mais-novos": {
      const m = d.modelosMaisNovos[0];
      return m ? blocoModelo(rotulo, m, fmtIdade(m.idade)) : null;
    }
    case "modelos-mais-antigos": {
      const m = d.modelosMaisAntigos[0];
      return m ? blocoModelo(rotulo, m, fmtIdade(m.idade)) : null;
    }
    case "modelos-mais-importados": {
      const m = d.modelosMaisImportados[0];
      return m ? blocoModelo(rotulo, m, fmtImportados(m.pctImportados)) : null;
    }
    case "modelos-mais-espalhados": {
      const m = d.modelosMaisEspalhados[0];
      return m ? blocoModelo(rotulo, m, fmtEspalhados(m.municipios)) : null;
    }
    case "carros-exclusivos":
      return d.exclusivasCarros[0]
        ? blocoMarca(
            rotulo,
            d.exclusivasCarros[0],
            `${formatarInteiro(d.exclusivasCarros[0].total)} veículos`,
          )
        : null;
    case "motos-exclusivas":
      return d.exclusivasMotos[0]
        ? blocoMarca(
            rotulo,
            d.exclusivasMotos[0],
            `${formatarInteiro(d.exclusivasMotos[0].total)} veículos`,
          )
        : null;
  }
}

/**
 * Grid 2×2 clássico (tema `"todos"`): maior frota, autos/mil, motos %,
 * crescimento — com os mesmos fallbacks de antes.
 */
function blocosTemaTodos(
  d: DestaquesCalculados,
): [
  BlocoCartaoDestaques,
  BlocoCartaoDestaques,
  BlocoCartaoDestaques,
  BlocoCartaoDestaques,
] {
  const autos = d.autosPorMil[0] ?? d.autosPorMilGeral;

  let bloco3: BlocoCartaoDestaques;
  if (d.motosPct[0]) {
    bloco3 = blocoDe("Maior % de motocicletas", d.motosPct[0], fmtPct);
  } else if (d.motosPorMil[0]) {
    bloco3 = blocoDe("Mais motos / 1.000 hab.", d.motosPorMil[0], fmtPorMil);
  } else {
    bloco3 = blocoDe("Menor frota", d.menorFrota, fmtFrota);
  }

  let bloco4: BlocoCartaoDestaques;
  if (d.crescimento[0]) {
    bloco4 = blocoDe(
      "Maior crescimento (2013→2026)",
      d.crescimento[0],
      fmtCrescimento,
    );
  } else if (d.eletricos[0]) {
    bloco4 = blocoDe("Mais elétricos", d.eletricos[0], fmtPct);
  } else {
    bloco4 = blocoDe("Menor frota", d.menorFrota, fmtFrota);
  }

  return [
    blocoDe("Maior frota", d.maiorFrota, fmtFrota),
    blocoDe("Mais carros / 1.000 hab.", autos, fmtPorMil),
    bloco3,
    bloco4,
  ];
}

/**
 * Até 4 blocos do tema/busca (ordem do catálogo). Sem dados → rótulo + "–".
 * Com `"todos"` e busca vazia: grid clássico. Com tema ou busca: primeiros
 * 4 cartões de `filtrarCartoesPorBusca`.
 */
function blocosDoTema(
  d: DestaquesCalculados,
  tema: TemaDestaques,
  comModelo: boolean,
  consulta = "",
): [
  BlocoCartaoDestaques,
  BlocoCartaoDestaques,
  BlocoCartaoDestaques,
  BlocoCartaoDestaques,
] {
  if (tema === TEMA_DESTAQUES_PADRAO && !consulta.trim())
    return blocosTemaTodos(d);

  const escolhidos: BlocoCartaoDestaques[] = [];
  for (const id of filtrarCartoesPorBusca(tema, consulta, d)) {
    if (escolhidos.length >= 4) break;
    escolhidos.push(
      blocoDeIdCartao(id, d, comModelo) ?? blocoVazio(ROTULOS_CARTAO_PNG[id]),
    );
  }
  while (escolhidos.length < 4) escolhidos.push(blocoVazio("–"));
  return escolhidos as [
    BlocoCartaoDestaques,
    BlocoCartaoDestaques,
    BlocoCartaoDestaques,
    BlocoCartaoDestaques,
  ];
}

/**
 * Monta até 4 blocos do grid 2×2 a partir dos destaques já calculados.
 * Com `"todos"` e busca vazia: fallbacks clássicos (motos % → motos/mil →
 * menor frota; crescimento → elétricos → menor frota). Com tema e/ou busca:
 * primeiros 4 cartões filtrados do catálogo.
 */
export function montarDadosCartaoDestaques(
  titulo: string,
  subtitulo: string,
  d: DestaquesCalculados,
  filtro: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
  mesReferencia = "",
  tema: TemaDestaques = TEMA_DESTAQUES_PADRAO,
  comModelo = false,
  consulta = "",
): DadosCartaoDestaques {
  const fonteMes =
    mesReferencia ||
    (subtitulo.includes(" · ") ? (subtitulo.split(" · ")[0] ?? "") : subtitulo);

  return {
    titulo,
    subtitulo,
    blocos: blocosDoTema(d, tema, comModelo, consulta),
    fonte: textoFonteCartaoDestaques(fonteMes),
    filtro: { regiao: filtro.regiao, uf: filtro.uf },
    tema,
    consulta,
  };
}

type Ctx = CanvasRenderingContext2D;

function fonteUi(peso: string, px: number): string {
  return `${peso} ${px}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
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

/**
 * Desenha o cartão de destaques (1200×630 lógicos × escala 2×).
 * Se `canvas` for omitido, cria um fora da tela.
 */
export function desenharCartaoDestaques(
  dados: DadosCartaoDestaques,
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

  const cores = CORES_EXPORTACAO[tema];
  const margem = Math.round(40 * s);
  const util = W - margem * 2;
  const fundoCard = tema === "escuro" ? "#1e293b" : "#f6f8fa";

  ctx.fillStyle = cores.fundo;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = cores.borda;
  ctx.lineWidth = Math.max(1, Math.round(s));
  ctx.strokeRect(
    Math.round(12 * s) + 0.5,
    Math.round(12 * s) + 0.5,
    W - Math.round(24 * s),
    H - Math.round(24 * s),
  );

  let y = margem;

  // Selo
  ctx.font = fonteUi("600", Math.round(13 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "top";
  ctx.fillText("Quantos Carros · Destaques", margem, y);
  y += Math.round(22 * s);

  // Título
  const tituloPx = Math.round(34 * s);
  ctx.font = fonteUi("700", tituloPx);
  ctx.fillStyle = cores.texto;
  ctx.fillText(truncarTextoCanvas(ctx, dados.titulo, util), margem, y);
  y += Math.round(42 * s);

  // Subtítulo
  ctx.font = fonteUi("400", Math.round(15 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.fillText(truncarTextoCanvas(ctx, dados.subtitulo, util), margem, y);
  y += Math.round(32 * s);

  // Grid 2×2
  const gap = Math.round(14 * s);
  const cardW = Math.floor((util - gap) / 2);
  const cardH = Math.round(168 * s);
  const pad = Math.round(16 * s);

  for (let i = 0; i < 4; i++) {
    const bloco = dados.blocos[i]!;
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = margem + col * (cardW + gap);
    const cy = y + row * (cardH + gap);

    arredondarRet(ctx, x, cy, cardW, cardH, Math.round(10 * s));
    ctx.fillStyle = fundoCard;
    ctx.fill();
    ctx.strokeStyle = cores.borda;
    ctx.lineWidth = Math.max(1, Math.round(s * 0.75));
    ctx.stroke();

    const textoW = cardW - pad * 2;

    ctx.font = fonteUi("500", Math.round(13 * s));
    ctx.fillStyle = cores.textoSuave;
    ctx.textBaseline = "top";
    ctx.fillText(
      truncarTextoCanvas(ctx, bloco.rotulo, textoW),
      x + pad,
      cy + pad,
    );

    ctx.font = fonteUi("700", Math.round(22 * s));
    ctx.fillStyle = cores.texto;
    ctx.fillText(
      truncarTextoCanvas(ctx, bloco.cidade, textoW),
      x + pad,
      cy + pad + Math.round(34 * s),
    );

    ctx.font = fonteUi("600", Math.round(20 * s));
    ctx.fillStyle = cores.texto;
    ctx.fillText(
      truncarTextoCanvas(ctx, bloco.valor, textoW),
      x + pad,
      cy + pad + Math.round(78 * s),
    );
  }

  // Rodapé
  const rodapeY = H - margem - Math.round(2 * s);
  ctx.font = fonteUi("400", Math.round(12 * s));
  ctx.fillStyle = cores.textoSuave;
  ctx.textBaseline = "bottom";
  ctx.fillText(truncarTextoCanvas(ctx, dados.fonte, util), margem, rodapeY);

  return out;
}

/** Renderiza e dispara o download do PNG. Devolve o nome do arquivo. */
export async function baixarCartaoDestaques(
  dados: DadosCartaoDestaques,
  arquivo: string,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<string> {
  const canvas = desenharCartaoDestaques(dados, tema);
  const blob = await canvasParaBlobPng(canvas);
  baixarBlob(blob, arquivo, doc);
  return arquivo;
}

/** Renderiza e copia o PNG (com fallback para download). */
export async function copiarCartaoDestaques(
  dados: DadosCartaoDestaques,
  arquivo: string,
  tema: TemaExportacao,
  doc: Document = document,
): Promise<ResultadoCartaoPagina> {
  const canvas = desenharCartaoDestaques(dados, tema);
  const resultado = await copiarCanvasPngOuBaixar(canvas, arquivo, doc);
  return { nome: arquivo, resultado };
}

/** Monta o modelo a partir do cache da página ou recalcula o básico. */
export function montarDadosCartaoDestaquesDaPagina(
  dados: Dados,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
): DadosCartaoDestaques | null {
  if (!ehRotaDestaques(hash)) return null;
  const filtro = lerFiltroDestaques(hash);
  const temaDestaques = lerTemaDestaques(hash);
  const comModelo = lerComModeloDoHash(hash);
  const cache = cachePagina;
  const d =
    cache && filtrosIguais(cache.filtro, filtro)
      ? cache.destaques
      : montarDestaques(dados, {}, filtro);
  const ufs = cache?.ufs ?? dados.meta.ufs;
  const mes = cache?.mes ?? dados.frota.mes;
  const consulta = cache?.consulta ?? "";
  const mesFmt = formatarMes(mes);
  return montarDadosCartaoDestaques(
    tituloCartaoDestaques(filtro, ufs, temaDestaques, consulta),
    subtituloCartaoDestaques(mesFmt, filtro, ufs),
    d,
    filtro,
    mesFmt,
    temaDestaques,
    comModelo,
    consulta,
  );
}

/**
 * Se a rota for `#/destaques`, baixa o PNG e devolve o nome; senão `null`.
 */
export async function tentarBaixarCartaoDestaques(
  dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<string | null> {
  const modelo = montarDadosCartaoDestaquesDaPagina(dados, hash);
  if (!modelo) return null;
  return baixarCartaoDestaques(
    modelo,
    nomeArquivoCartaoDestaques(modelo.filtro, modelo.tema, modelo.consulta),
    tema,
    doc,
  );
}

/**
 * Se a rota for `#/destaques`, copia o PNG (ou baixa) e devolve o resultado;
 * senão `null`.
 */
export async function tentarCopiarCartaoDestaques(
  dados: Dados,
  tema: TemaExportacao,
  hash: string = typeof window !== "undefined" ? window.location.hash : "",
  doc: Document = document,
): Promise<ResultadoCartaoPagina | null> {
  const modelo = montarDadosCartaoDestaquesDaPagina(dados, hash);
  if (!modelo) return null;
  return copiarCartaoDestaques(
    modelo,
    nomeArquivoCartaoDestaques(modelo.filtro, modelo.tema, modelo.consulta),
    tema,
    doc,
  );
}
