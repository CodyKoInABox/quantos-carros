/**
 * Botão "Baixar CSV" das páginas de cidade, estado, região e Brasil e do comparador.
 * O conteúdo é montado no clique; séries históricas e marcas/modelos são carregados
 * sob demanda (normalmente já estão no cache do navegador porque a página os usa).
 */

import type { Dados } from "./dados";
import { baixarCsv } from "./csv";
import {
  csvBrasil,
  csvCompararCidades,
  csvCompararMM,
  csvLugar,
  csvMunicipio,
  nomeCsvComparacao,
  nomeCsvLugar,
  nomeCsvMunicipio,
} from "./csv-paginas";
import type { EvolucaoCsv, ExtrasCidade, ItemMMCsv } from "./csv-paginas";
import {
  carregarMetaHistorico,
  carregarNacionalHistorico,
  carregarUfHistorico,
  seriesDoMunicipio,
} from "./historico";
import { crescimentoSerie } from "./regiao-estado";
import { lugarEstado, lugarRegiao, regiaoPorSlug } from "./regiao-estado";
import type { Lugar } from "./regiao-estado";
import { abaComparar, lerItensComparar } from "./comparar-mm-rotas";
import { lerCidadesComparar } from "./comparar";

const TOP = 10;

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

/** Monta e baixa o CSV da página atual. Devolve false se a página não tiver CSV. */
export async function baixarCsvDaPagina(
  dados: Dados,
  hash: string = window.location.hash,
): Promise<boolean> {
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
      nomeCsvLugar(lugar),
      lugar.tipo === "brasil"
        ? csvBrasil(dados, { crescimentos })
        : csvLugar(dados, lugar, { crescimentos }),
    );
    return true;
  }
  if (/^#\/comparar\/?(\?|$)/.test(hash)) {
    const codigos = lerCidadesComparar(hash, (c) => !!dados.municipios[c]);
    if (codigos.length < 2) return false;
    baixarCsv(nomeCsvComparacao("cidades"), csvCompararCidades(dados, codigos));
    return true;
  }
  const aba = abaComparar(hash);
  if (aba === "marcas" || aba === "modelos") {
    const mm = await import("./comparar-mm");
    const { carregarIndice, carregarMarca } = await import("./mm");
    const indice = await carregarIndice();
    const itens = mm.resolverItens(indice, aba, lerItensComparar(hash, aba));
    if (itens.length < 2) return false;
    const arquivos = await Promise.all(
      itens.map((i) => carregarMarca(indice, i.marca)),
    );
    const anoRef = Number(indice.mes.slice(0, 4));
    const ds = itens.map((it, i) => mm.dadosDoItem(it, arquivos[i]!, anoRef));
    baixarCsv(nomeCsvComparacao(aba), csvCompararMM(dados, indice, ds));
    return true;
  }
  return false;
}
