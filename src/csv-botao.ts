/**
 * Botão "Baixar CSV" das páginas de cidade, estado, região, Brasil, marca, modelo,
 * destaques e do comparador. O conteúdo é montado no clique; séries históricas e
 * marcas/modelos são carregados sob demanda (em geral já estão no cache porque a
 * página os usa).
 */

import "./acoes-dados-moderno.css";
import "./acoes-compartilhar-ux-moderno.css";
import "./graficos-leitura-moderno.css";
import type { Dados } from "./dados";
import { eModeloSemInformacao, lerComModeloDoHash } from "./dados-mm";
import { TEMPO_AVISO_MS, mostrarAvisoDiscreto } from "./copiar-link";
import { baixarCsv } from "./csv";
import {
  csvBrasil,
  csvCompararMM,
  csvDestaques,
  csvLugar,
  csvMarca,
  csvModelo,
  csvMunicipio,
  nomeArquivoCsvDestaques,
  nomeCsvComparacao,
  nomeCsvLugar,
  nomeCsvMarca,
  nomeCsvModelo,
  nomeCsvMunicipio,
} from "./csv-paginas";
import {
  baixarCsvTabelaComparacao,
  itensComparacaoEstados,
  itensComparacaoMunicipios,
  itensComparacaoRegioes,
} from "./comparar-resumo-csv";
import type { EvolucaoCsv, ExtrasCidade, ItemMMCsv } from "./csv-paginas";
import {
  carregarMetaHistorico,
  carregarNacionalHistorico,
  carregarTipoHistorico,
  carregarUfHistorico,
  seriesDoMunicipio,
} from "./historico";
import { crescimentoSerie } from "./regiao-estado";
import { lugarEstado, lugarRegiao, regiaoPorSlug } from "./regiao-estado";
import type { Lugar } from "./regiao-estado";
import {
  abaComparar,
  lerEstadosComparar,
  lerItensComparar,
  lerRegioesComparar,
} from "./comparar-mm-rotas";
import { lerCidadesComparar } from "./comparar";
import {
  agrupar,
  cidadesDoRanking,
  montarGeografia,
  ORDEM_MODELOS_MM_PADRAO,
  ordemModelosMMDeAria,
  ordenarLinhasModelosMM,
  porUf,
  somarCidades,
} from "./mm-geo";
import type { EstadoOrdemModelosMM, LinhaModeloMarcaMM } from "./mm-geo";
import {
  carregarIndice,
  carregarMarca,
  resumirAnos,
  somarHistogramas,
} from "./mm";
import { lerCacheCartaoDestaques } from "./cartao-destaques-png";
import {
  ehRotaDestaques,
  lerFiltroDestaques,
  lerTemaDestaques,
  montarDestaques,
  temRecorteDestaques,
  type ExtrasDestaques,
  type FiltroDestaques,
} from "./destaques";
import {
  csvExclusivos,
  ehRotaExclusivos,
  filtrarOrdenarExclusivos,
  lerEstadoExclusivos,
  montarExclusivosEstado,
  nomeArquivoCsvExclusivos,
} from "./exclusivos";
import { carregarMetaDim, carregarNacionalDim } from "./dim";
import { carregarMapaDim } from "./dim-mapa";
import { carregarDetalhesMM } from "./ranking-mm";
import type { ExtrasRanking } from "./ranking-municipios";

const TOP = 10;
/** Top de municípios nas páginas de marca/modelo (igual à tabela da página). */
const TOP_MUNICIPIOS_MM = 15;

export const TEXTO_CSV_EXPORTADO = "CSV baixado";
export const TEXTO_CSV_INDISPONIVEL = "CSV indisponível nesta página";
export const ATTR_CSV_OK = "data-ok";
export const ATTR_CSV_ERRO = "data-erro";

const temporizadoresCsv = new WeakMap<Element, ReturnType<typeof setTimeout>>();

/**
 * Botão CSV em andamento: o handler global desabilita o alvo no clique
 * antes do import dinâmico deste módulo.
 */
export function botaoCsvAtivo(doc: Document = document): HTMLElement | null {
  const ativo = doc.activeElement as HTMLElement | null;
  if (
    ativo &&
    typeof ativo.matches === "function" &&
    ativo.matches("[data-baixar-csv]")
  )
    return ativo;
  return doc.querySelector<HTMLElement>("[data-baixar-csv][disabled]");
}

/**
 * Estado visual temporário no botão. Em falha, anuncia via live region
 * discreta (sucesso já tem toast de `baixarCsv`). Não move o foco.
 */
export function mostrarFeedbackCsv(
  botao: Element | null,
  ok: boolean,
  doc: Document = document,
): void {
  if (botao) {
    botao.removeAttribute(ATTR_CSV_OK);
    botao.removeAttribute(ATTR_CSV_ERRO);
    botao.setAttribute(ok ? ATTR_CSV_OK : ATTR_CSV_ERRO, "");
    const anterior = temporizadoresCsv.get(botao);
    if (anterior) clearTimeout(anterior);
    temporizadoresCsv.set(
      botao,
      setTimeout(() => {
        botao.removeAttribute(ATTR_CSV_OK);
        botao.removeAttribute(ATTR_CSV_ERRO);
        temporizadoresCsv.delete(botao);
      }, TEMPO_AVISO_MS),
    );
  }
  if (!ok) mostrarAvisoDiscreto(TEXTO_CSV_INDISPONIVEL, doc);
}

/** Lê a ordenação ativa da tabela Modelos da marca (aria-sort); senão, padrão. */
function lerOrdemModelosMarcaDoDom(): EstadoOrdemModelosMM {
  const th = document.querySelector<HTMLTableCellElement>(
    "[data-mm-modelos-tabela] thead th[aria-sort]:not([aria-sort='none'])",
  );
  const btn = th?.querySelector<HTMLButtonElement>("[data-mm-modelos-ordem]");
  const col = btn?.getAttribute("data-mm-modelos-ordem") ?? "";
  const aria = th?.getAttribute("aria-sort");
  if (!col || !aria) return ORDEM_MODELOS_MM_PADRAO;
  return ordemModelosMMDeAria(col, aria);
}

async function evolucaoCidade(
  dados: Dados,
  codigo: string,
): Promise<EvolucaoCsv | null> {
  const m = dados.municipios[codigo];
  if (!m) return null;
  try {
    const [meta, uf] = await Promise.all([
      carregarMetaHistorico(),
      carregarUfHistorico(m.uf),
    ]);
    const serie = seriesDoMunicipio(uf, codigo)?.TOTAL;
    return serie ? { meses: meta.meses, serie } : null;
  } catch {
    return null;
  }
}

async function marcasModelosCidade(
  dados: Dados,
  codigo: string,
): Promise<Pick<ExtrasCidade, "marcas" | "modelos">> {
  const m = dados.municipios[codigo];
  if (!m) return {};
  try {
    const { carregarIndice, carregarMunicipioMM, somarPorMarca } =
      await import("./mm");
    const indice = await carregarIndice();
    const cidade = await carregarMunicipioMM(indice, m.uf, codigo);
    if (!cidade || !cidade.modelos.length) return {};
    const porQtd = (a: ItemMMCsv, b: ItemMMCsv) =>
      b.qtd - a.qtd || a.nome.localeCompare(b.nome, "pt-BR");
    const modelos = cidade.modelos
      .map((x) => {
        const mo = indice.modelos[x.modelo]!;
        return {
          nome: indice.marcas[mo.marca]!.nome + " " + mo.nome,
          qtd: x.qtd,
        };
      })
      .sort(porQtd)
      .slice(0, TOP);
    const marcas = [...somarPorMarca(cidade.modelos, indice)]
      .map(([id, qtd]) => ({ nome: indice.marcas[id]!.nome, qtd }))
      .sort(porQtd)
      .slice(0, TOP);
    const total = cidade.modelos.reduce((a, b) => a + b.qtd, 0);
    return {
      marcas: { itens: marcas, total },
      modelos: { itens: modelos, total },
    };
  } catch {
    return {};
  }
}

async function crescimentosNacionais(): Promise<Map<
  string,
  number | null
> | null> {
  try {
    const nac = await carregarNacionalHistorico();
    const out = new Map<string, number | null>();
    for (const [chave, s] of Object.entries(nac.series))
      out.set(chave, crescimentoSerie(s.TOTAL));
    return out;
  } catch {
    return null;
  }
}

function lugarDaRota(dados: Dados, hash: string): Lugar | null {
  const caminho = hash.split("?")[0] ?? "";
  if (/^#\/brasil\/?$/.test(caminho))
    return {
      tipo: "brasil",
      chave: "BR",
      chaveHistorico: "BR",
      nome: "Brasil",
      ufs: Object.keys(dados.meta.ufs),
    };
  const e = /^#\/estado\/([A-Za-z]{2})\/?$/.exec(caminho);
  if (e) {
    const uf = e[1]!.toUpperCase();
    return dados.meta.ufs[uf] ? lugarEstado(uf, dados.meta.ufs) : null;
  }
  const r = /^#\/regiao\/([a-z-]+)\/?$/.exec(caminho);
  if (r) {
    const reg = regiaoPorSlug(r[1]!);
    return reg ? lugarRegiao(reg) : null;
  }
  return null;
}

/** Extras alinhados à página: histórico, combustível, MM e (no Brasil) detalhes. */
async function extrasDestaquesCsv(
  filtro: FiltroDestaques,
): Promise<ExtrasDestaques> {
  const [historico, metaDim, mapaComb, nacional, indice] = await Promise.all([
    carregarTipoHistorico("total").catch(() => null),
    carregarMetaDim().catch(() => null),
    carregarMapaDim("combustivel").catch(() => null),
    carregarNacionalDim().catch(() => null),
    carregarIndice().catch(() => null),
  ]);
  const combustivel: ExtrasRanking["combustivel"] =
    metaDim && mapaComb
      ? {
          mapa: mapaComb,
          categorias: (metaDim.dimensoes.combustivel?.categorias ?? []).map(
            (c) => c.slug,
          ),
        }
      : null;
  const detalhes =
    indice && !temRecorteDestaques(filtro)
      ? await carregarDetalhesMM(indice).catch(() => null)
      : null;
  return {
    historico,
    combustivel,
    indice,
    detalhes,
    nacionalDim: nacional,
    categoriasCor: metaDim?.dimensoes.cor?.categorias ?? [],
    categoriasCombustivel: metaDim?.dimensoes.combustivel?.categorias ?? [],
  };
}

/** Monta e baixa o CSV da página atual. Devolve false se a página não tiver CSV. */
export async function baixarCsvDaPagina(
  dados: Dados,
  hash: string = window.location.hash,
): Promise<boolean> {
  const botao = botaoCsvAtivo();
  botao?.setAttribute("aria-busy", "true");
  try {
    const ok = await montarEBaixarCsvDaPagina(dados, hash);
    mostrarFeedbackCsv(botao, ok);
    return ok;
  } catch (erro) {
    mostrarFeedbackCsv(botao, false);
    throw erro;
  } finally {
    botao?.removeAttribute("aria-busy");
  }
}

/** Núcleo: monta o CSV e dispara o download (sem feedback de UI). */
async function montarEBaixarCsvDaPagina(
  dados: Dados,
  hash: string,
): Promise<boolean> {
  if (ehRotaDestaques(hash)) {
    const filtro = lerFiltroDestaques(hash);
    const tema = lerTemaDestaques(hash);
    const consulta = lerCacheCartaoDestaques()?.consulta ?? "";
    const extras = await extrasDestaquesCsv(filtro);
    const d = montarDestaques(dados, extras, filtro);
    baixarCsv(
      nomeArquivoCsvDestaques(filtro, tema, consulta),
      csvDestaques(d, filtro, tema, consulta),
    );
    return true;
  }
  if (ehRotaExclusivos(hash)) {
    const estado = lerEstadoExclusivos(hash);
    const indice = await carregarIndice();
    const m = filtrarOrdenarExclusivos(
      montarExclusivosEstado(indice, estado),
      estado,
    );
    baixarCsv(
      nomeArquivoCsvExclusivos(
        estado.categoria,
        estado.pais,
        estado.comModelo,
        estado.busca,
      ),
      csvExclusivos(m, indice.mes || dados.frota.mes),
    );
    return true;
  }
  const cidade = /^#\/municipio\/(\d{7})/.exec(hash);
  if (cidade) {
    const codigo = cidade[1]!;
    if (!dados.municipios[codigo]) return false;
    const [evolucao, mm] = await Promise.all([
      evolucaoCidade(dados, codigo),
      marcasModelosCidade(dados, codigo),
    ]);
    baixarCsv(
      nomeCsvMunicipio(dados, codigo),
      csvMunicipio(dados, codigo, { evolucao, ...mm }),
    );
    return true;
  }
  const lugar = lugarDaRota(dados, hash);
  if (lugar) {
    const crescimentos = await crescimentosNacionais();
    baixarCsv(
      nomeCsvLugar(lugar, dados.frota.mes),
      lugar.tipo === "brasil"
        ? csvBrasil(dados, { crescimentos })
        : csvLugar(dados, lugar, { crescimentos }),
    );
    return true;
  }
  if (/^#\/comparar\/?(\?|$)/.test(hash)) {
    const codigos = lerCidadesComparar(hash, (c) => !!dados.municipios[c]);
    const itens = itensComparacaoMunicipios(dados, codigos);
    if (itens.length < 2) return false;
    baixarCsvTabelaComparacao(itens, dados.frota.mes);
    return true;
  }
  const aba = abaComparar(hash);
  if (aba === "estados") {
    const ufs = lerEstadosComparar(hash, (u) => !!dados.meta.ufs[u]);
    const itens = itensComparacaoEstados(dados, ufs);
    if (itens.length < 2) return false;
    baixarCsvTabelaComparacao(itens, dados.frota.mes);
    return true;
  }
  if (aba === "regioes") {
    const slugs = lerRegioesComparar(hash);
    const itens = itensComparacaoRegioes(dados, slugs);
    if (itens.length < 2) return false;
    baixarCsvTabelaComparacao(itens, dados.frota.mes);
    return true;
  }
  if (aba === "marcas" || aba === "modelos") {
    const mm = await import("./comparar-mm");
    const indice = await carregarIndice();
    const itens = mm.resolverItens(indice, aba, lerItensComparar(hash, aba));
    if (itens.length < 2) return false;
    const arquivos = await Promise.all(
      itens.map((i) => carregarMarca(indice, i.marca)),
    );
    const anoRef = Number(indice.mes.slice(0, 4));
    const comModelo = aba === "marcas" && lerComModeloDoHash(hash);
    const opcoes = comModelo ? { comModelo: true as const, indice } : {};
    const ds = itens.map((it, i) =>
      mm.dadosDoItem(it, arquivos[i]!, anoRef, opcoes),
    );
    baixarCsv(
      nomeCsvComparacao(aba, {
        comModelo,
        mes: indice.mes || dados.frota.mes,
      }),
      csvCompararMM(dados, indice, ds),
    );
    return true;
  }
  const marcaRota = /^#\/marca\/([a-z0-9-]+)\/?$/.exec(hash.split("?")[0]!);
  if (marcaRota) {
    const slug = marcaRota[1]!;
    const indice = await carregarIndice();
    const marca = indice.marcas.find((m) => m.slug === slug);
    if (!marca) return false;
    const arq = await carregarMarca(indice, marca.id);
    const geo = montarGeografia(dados);
    const porPosicao = somarCidades(arq.modelos.map((m) => m.cidades));
    const cidades = cidadesDoRanking(geo, porPosicao);
    const ufs = agrupar(geo, porPosicao, porUf(geo))
      .filter((u) => u.qtd > 0)
      .map((u) => ({
        uf: u.chave,
        nome: dados.meta.ufs[u.chave] ?? u.chave,
        qtd: u.qtd,
      }));
    const comModelo = lerComModeloDoHash(hash);
    const anoRef = Number(indice.mes.slice(0, 4));
    let modelosBrutos = arq.modelos.map((m) => {
      const mod = indice.modelos[m.modelo]!;
      return {
        bloco: m,
        nome: mod.nome,
        slug: mod.slug,
        qtd: mod.total,
      };
    });
    if (comModelo)
      modelosBrutos = modelosBrutos.filter((m) => !eModeloSemInformacao(m));
    const totalCsv = comModelo
      ? modelosBrutos.reduce((s, m) => s + m.qtd, 0)
      : marca.total;
    const ordemModelos = lerOrdemModelosMarcaDoDom();
    const linhasModelos: LinhaModeloMarcaMM[] = modelosBrutos.map((m) => {
      const r = resumirAnos(m.bloco.anos, anoRef);
      return {
        id: m.slug,
        nome: m.nome,
        qtd: m.qtd,
        pct: totalCsv > 0 ? m.qtd / totalCsv : 0,
        idade: r.idadeMedia,
        ano: r.anoMaisComum,
      };
    });
    const modelos = ordenarLinhasModelosMM(linhasModelos, ordemModelos);
    const municipios = cidades
      .slice()
      .sort((a, b) => b.qtd - a.qtd || a.nome.localeCompare(b.nome, "pt-BR"))
      .slice(0, TOP_MUNICIPIOS_MM)
      .map((c) => ({ nome: c.nome, uf: c.uf, qtd: c.qtd }));
    const anos = somarHistogramas(arq.modelos.map((m) => m.anos));
    const idadeMedia = resumirAnos(anos, anoRef).idadeMedia;
    const importados = arq.modelos.reduce((a, m) => a + m.importados, 0);
    baixarCsv(
      nomeCsvMarca(marca.slug, indice.mes || dados.frota.mes),
      csvMarca({
        marca: marca.nome,
        slug: marca.slug,
        total: totalCsv,
        frotaBrasil: indice.fonte.total_municipios,
        municipiosComRegistro: cidades.length,
        idadeMedia,
        importados,
        modelos: modelos.map(({ nome, qtd }) => ({ nome, qtd })),
        ufs,
        municipios,
      }),
    );
    return true;
  }
  const modeloRota = /^#\/modelo\/([a-z0-9-]+)\/([a-z0-9-]+)\/?$/.exec(hash);
  if (modeloRota) {
    const marcaSlug = modeloRota[1]!;
    const modeloSlug = modeloRota[2]!;
    const indice = await carregarIndice();
    const marca = indice.marcas.find((m) => m.slug === marcaSlug);
    const modelo =
      marca &&
      indice.modelos.find((m) => m.marca === marca.id && m.slug === modeloSlug);
    if (!marca || !modelo) return false;
    const arq = await carregarMarca(indice, marca.id);
    const bloco = arq.modelos.find((x) => x.modelo === modelo.id);
    if (!bloco) return false;
    const geo = montarGeografia(dados);
    const porPosicao = somarCidades([bloco.cidades]);
    const cidades = cidadesDoRanking(geo, porPosicao);
    const ufs = agrupar(geo, porPosicao, porUf(geo))
      .filter((u) => u.qtd > 0)
      .map((u) => ({
        uf: u.chave,
        nome: dados.meta.ufs[u.chave] ?? u.chave,
        qtd: u.qtd,
      }));
    const municipios = cidades
      .slice()
      .sort((a, b) => b.qtd - a.qtd || a.nome.localeCompare(b.nome, "pt-BR"))
      .slice(0, TOP_MUNICIPIOS_MM)
      .map((c) => ({ nome: c.nome, uf: c.uf, qtd: c.qtd }));
    const idadeMedia = resumirAnos(
      bloco.anos,
      Number(indice.mes.slice(0, 4)),
    ).idadeMedia;
    baixarCsv(
      nomeCsvModelo(marca.slug, modelo.slug, indice.mes || dados.frota.mes),
      csvModelo({
        marca: marca.nome,
        modelo: modelo.nome,
        marcaSlug: marca.slug,
        modeloSlug: modelo.slug,
        total: modelo.total,
        totalMarca: marca.total,
        municipiosComRegistro: cidades.length,
        idadeMedia,
        importados: bloco.importados,
        ufs,
        municipios,
      }),
    );
    return true;
  }
  return false;
}
