/**
 * CSV da página `#/destaques`: todas as seções não vazias do escopo ativo
 * (municípios do recorte + cartões nacionais de marcas/modelos/exclusivos).
 * Contas puras, sem DOM. Formato: UTF-8 com BOM, separador ";" (via `gerarCsv`).
 */

import type { CelulaCsv } from "./csv";
import { gerarCsv, numeroCsv } from "./csv";
import type {
  CategoriaPredominante,
  DestaquesCalculados,
  FiltroDestaques,
  IdCartaoDestaque,
  ItemMarcaDestaque,
  ItemMarcaEspalhadosDestaque,
  ItemMarcaIdadeDestaque,
  ItemMarcaImportadosDestaque,
  ItemModeloDestaque,
  ItemModeloEspalhadosDestaque,
  ItemModeloIdadeDestaque,
  ItemModeloImportadosDestaque,
  RecordeMunicipio,
  TemaDestaques,
} from "./destaques";
import {
  FILTRO_DESTAQUES_PADRAO,
  TEMA_DESTAQUES_PADRAO,
  ehTemaDestaques,
  filtrarCartoesPorBusca,
  slugBuscaDestaques,
} from "./destaques";
import { reconciliarRegiaoUf } from "./ranking-municipios";

type Linha = CelulaCsv[];

/** Colunas limpas e consistentes para Excel/Sheets. */
export const COLUNAS_DESTAQUES = [
  "Categoria",
  "Posição",
  "Nome",
  "Detalhe",
  "Métrica",
  "Valor",
  "Frota",
] as const;

function linha(
  categoria: string,
  posicao: number | "",
  nome: string,
  detalhe: string,
  metrica: string,
  valor: CelulaCsv,
  frota: CelulaCsv,
): Linha {
  return [categoria, posicao, nome, detalhe, metrica, valor, frota];
}

function linhasRecorde(
  categoria: string,
  itens: readonly RecordeMunicipio[],
  metrica: string,
  formatar: (v: number) => CelulaCsv,
  comPosicao = true,
): Linha[] {
  return itens.map((r, i) =>
    linha(
      categoria,
      comPosicao ? i + 1 : "",
      r.nome,
      r.uf,
      metrica,
      formatar(r.valor),
      r.total,
    ),
  );
}

function linhasMarcas(
  categoria: string,
  itens: readonly ItemMarcaDestaque[],
): Linha[] {
  return itens.map((m, i) =>
    linha(categoria, i + 1, m.nome, "", "veículos", m.total, m.total),
  );
}

function linhasModelos(
  categoria: string,
  itens: readonly ItemModeloDestaque[],
): Linha[] {
  return itens.map((m, i) =>
    linha(categoria, i + 1, m.nome, m.marcaNome, "veículos", m.total, m.total),
  );
}

function linhasMarcasIdade(
  categoria: string,
  itens: readonly ItemMarcaIdadeDestaque[],
): Linha[] {
  return itens.map((m, i) =>
    linha(
      categoria,
      i + 1,
      m.nome,
      numeroCsv(m.idade, 1) + " anos",
      "ano médio",
      numeroCsv(m.anoMedio, 1),
      m.total,
    ),
  );
}

function linhasModelosIdade(
  categoria: string,
  itens: readonly ItemModeloIdadeDestaque[],
): Linha[] {
  return itens.map((m, i) =>
    linha(
      categoria,
      i + 1,
      m.nome,
      m.marcaNome + " · " + numeroCsv(m.idade, 1) + " anos",
      "ano médio",
      numeroCsv(m.anoMedio, 1),
      m.total,
    ),
  );
}

function linhasMarcasImportados(
  categoria: string,
  itens: readonly ItemMarcaImportadosDestaque[],
): Linha[] {
  return itens.map((m, i) =>
    linha(
      categoria,
      i + 1,
      m.nome,
      "",
      "% importados",
      numeroCsv(m.pctImportados * 100, 1),
      m.total,
    ),
  );
}

function linhasModelosImportados(
  categoria: string,
  itens: readonly ItemModeloImportadosDestaque[],
): Linha[] {
  return itens.map((m, i) =>
    linha(
      categoria,
      i + 1,
      m.nome,
      m.marcaNome,
      "% importados",
      numeroCsv(m.pctImportados * 100, 1),
      m.total,
    ),
  );
}

function linhasMarcasEspalhados(
  categoria: string,
  itens: readonly ItemMarcaEspalhadosDestaque[],
): Linha[] {
  return itens.map((m, i) =>
    linha(categoria, i + 1, m.nome, "", "municípios", m.municipios, m.total),
  );
}

function linhasModelosEspalhados(
  categoria: string,
  itens: readonly ItemModeloEspalhadosDestaque[],
): Linha[] {
  return itens.map((m, i) =>
    linha(
      categoria,
      i + 1,
      m.nome,
      m.marcaNome,
      "municípios",
      m.municipios,
      m.total,
    ),
  );
}

function linhaCategoria(categoria: string, cat: CategoriaPredominante): Linha {
  return linha(
    categoria,
    1,
    cat.rotulo,
    "",
    "%",
    numeroCsv(cat.pct, 1),
    cat.qtd,
  );
}

/**
 * Acrescenta linhas só se o cartão estiver no conjunto filtrado
 * (`?tema=` + busca textual; consulta vazia = todos do tema).
 */
function pushSeVisivel(
  destino: Linha[],
  ids: ReadonlySet<IdCartaoDestaque>,
  id: IdCartaoDestaque,
  novas: readonly Linha[],
): void {
  if (novas.length && ids.has(id)) destino.push(...novas);
}

/**
 * CSV dos cartões não vazios de `#/destaques` no escopo atual.
 * Carros exclusivos e motos exclusivas ficam sempre em categorias separadas.
 * `escopo` identifica o recorte (os dados em `d` já vêm filtrados).
 * `tema` (`?tema=`) restringe às categorias do chip ativo; `"todos"` = todas.
 * `consulta` (busca textual) restringe aos cartões que batem; vazia = só o tema.
 */
export function csvDestaques(
  d: DestaquesCalculados,
  escopo: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
  tema: TemaDestaques = TEMA_DESTAQUES_PADRAO,
  consulta = "",
): string {
  // Garante que o caller passou um filtro reconciliado (API estável com escopo).
  void reconciliarRegiaoUf(escopo.regiao, escopo.uf);

  const ids = new Set(filtrarCartoesPorBusca(tema, consulta, d));
  const linhas: Linha[] = [];
  const porMil = (v: number) => numeroCsv(v, 1);
  const pct = (v: number) => numeroCsv(v, 1);

  if (d.maiorFrota)
    pushSeVisivel(
      linhas,
      ids,
      "maior-frota",
      linhasRecorde("Maior frota", [d.maiorFrota], "veículos", (v) => v),
    );
  if (d.menorFrota)
    pushSeVisivel(
      linhas,
      ids,
      "menor-frota",
      linhasRecorde("Menor frota", [d.menorFrota], "veículos", (v) => v),
    );

  if (d.menosVeiculosPorMil.length)
    pushSeVisivel(
      linhas,
      ids,
      "menos-veiculos-por-mil",
      linhasRecorde(
        "Menos veículos por 1.000 hab.",
        d.menosVeiculosPorMil,
        "por 1.000 hab.",
        porMil,
      ),
    );

  if (d.autosPorMil.length)
    pushSeVisivel(
      linhas,
      ids,
      "autos-por-mil",
      linhasRecorde(
        "Mais automóveis por 1.000 hab.",
        d.autosPorMil,
        "por 1.000 hab.",
        porMil,
      ),
    );
  if (d.autosPorMilGeral)
    pushSeVisivel(
      linhas,
      ids,
      "autos-por-mil",
      linhasRecorde(
        "Mais automóveis por 1.000 hab. (líder geral)",
        [d.autosPorMilGeral],
        "por 1.000 hab.",
        porMil,
        false,
      ),
    );
  if (d.autosPct.length)
    pushSeVisivel(
      linhas,
      ids,
      "autos-pct",
      linhasRecorde("Maior fatia de automóveis", d.autosPct, "%", pct),
    );

  if (d.motosPorMil.length)
    pushSeVisivel(
      linhas,
      ids,
      "motos-por-mil",
      linhasRecorde(
        "Mais motocicletas por 1.000 hab.",
        d.motosPorMil,
        "por 1.000 hab.",
        porMil,
      ),
    );
  if (d.motosPct.length)
    pushSeVisivel(
      linhas,
      ids,
      "motos-pct",
      linhasRecorde("Maior fatia de motocicletas", d.motosPct, "%", pct),
    );

  if (d.caminhoesPorMil.length)
    pushSeVisivel(
      linhas,
      ids,
      "caminhoes-por-mil",
      linhasRecorde(
        "Mais caminhões por 1.000 hab.",
        d.caminhoesPorMil,
        "por 1.000 hab.",
        porMil,
      ),
    );
  if (d.caminhoesPct.length)
    pushSeVisivel(
      linhas,
      ids,
      "caminhoes-pct",
      linhasRecorde("Maior fatia de caminhões", d.caminhoesPct, "%", pct),
    );

  if (d.onibusPorMil.length)
    pushSeVisivel(
      linhas,
      ids,
      "onibus-por-mil",
      linhasRecorde(
        "Mais ônibus por 1.000 hab.",
        d.onibusPorMil,
        "por 1.000 hab.",
        porMil,
      ),
    );
  if (d.onibusPct.length)
    pushSeVisivel(
      linhas,
      ids,
      "onibus-pct",
      linhasRecorde("Maior fatia de ônibus", d.onibusPct, "%", pct),
    );

  if (d.caminhonetesPorMil.length)
    pushSeVisivel(
      linhas,
      ids,
      "caminhonetes-por-mil",
      linhasRecorde(
        "Mais caminhonetes por 1.000 hab.",
        d.caminhonetesPorMil,
        "por 1.000 hab.",
        porMil,
      ),
    );
  if (d.caminhonetesPct.length)
    pushSeVisivel(
      linhas,
      ids,
      "caminhonetes-pct",
      linhasRecorde("Maior fatia de caminhonetes", d.caminhonetesPct, "%", pct),
    );

  if (d.crescimento.length)
    pushSeVisivel(
      linhas,
      ids,
      "crescimento",
      linhasRecorde("Maior crescimento 2013 → 2026", d.crescimento, "%", pct),
    );
  if (d.menorCrescimento.length)
    pushSeVisivel(
      linhas,
      ids,
      "menor-crescimento",
      linhasRecorde(
        "Menor crescimento 2013 → 2026",
        d.menorCrescimento,
        "%",
        pct,
      ),
    );
  if (d.eletricos.length)
    pushSeVisivel(
      linhas,
      ids,
      "eletricos",
      linhasRecorde("Mais elétricos e híbridos (%)", d.eletricos, "%", pct),
    );
  if (d.diesel.length)
    pushSeVisivel(
      linhas,
      ids,
      "diesel",
      linhasRecorde("Mais veículos a diesel (%)", d.diesel, "%", pct),
    );
  if (d.gnv.length)
    pushSeVisivel(
      linhas,
      ids,
      "gnv",
      linhasRecorde("Mais veículos a GNV (%)", d.gnv, "%", pct),
    );
  if (d.flex.length)
    pushSeVisivel(
      linhas,
      ids,
      "flex",
      linhasRecorde("Mais veículos flex (%)", d.flex, "%", pct),
    );
  if (d.etanol.length)
    pushSeVisivel(
      linhas,
      ids,
      "etanol",
      linhasRecorde("Mais veículos a etanol (%)", d.etanol, "%", pct),
    );
  if (d.gasolina.length)
    pushSeVisivel(
      linhas,
      ids,
      "gasolina",
      linhasRecorde("Mais veículos a gasolina (%)", d.gasolina, "%", pct),
    );
  if (d.gasolinaEletrico.length)
    pushSeVisivel(
      linhas,
      ids,
      "gasolina-eletrico",
      linhasRecorde(
        "Mais veículos híbridos gasolina/elétrico (%)",
        d.gasolinaEletrico,
        "%",
        pct,
      ),
    );
  if (d.gasolinaAlcoolEletrico.length)
    pushSeVisivel(
      linhas,
      ids,
      "gasolina-alcool-eletrico",
      linhasRecorde(
        "Mais veículos híbridos flex (%)",
        d.gasolinaAlcoolEletrico,
        "%",
        pct,
      ),
    );
  if (d.hibridoPlugIn.length)
    pushSeVisivel(
      linhas,
      ids,
      "hibrido-plug-in",
      linhasRecorde(
        "Mais veículos híbridos plug-in (%)",
        d.hibridoPlugIn,
        "%",
        pct,
      ),
    );
  if (d.flexGnv.length)
    pushSeVisivel(
      linhas,
      ids,
      "gasolina-alcool-gas-natural",
      linhasRecorde("Mais veículos flex + GNV (%)", d.flexGnv, "%", pct),
    );
  if (d.gasolinaGnv.length)
    pushSeVisivel(
      linhas,
      ids,
      "gasolina-gas-natural-veicular",
      linhasRecorde(
        "Mais veículos gasolina + GNV (%)",
        d.gasolinaGnv,
        "%",
        pct,
      ),
    );
  if (d.hibrido.length)
    pushSeVisivel(
      linhas,
      ids,
      "hibrido",
      linhasRecorde("Mais veículos híbridos (%)", d.hibrido, "%", pct),
    );
  if (d.dieselEletrico.length)
    pushSeVisivel(
      linhas,
      ids,
      "diesel-eletrico",
      linhasRecorde(
        "Mais veículos híbridos diesel/elétrico (%)",
        d.dieselEletrico,
        "%",
        pct,
      ),
    );
  if (d.alcoolGnv.length)
    pushSeVisivel(
      linhas,
      ids,
      "alcool-gas-natural-veicular",
      linhasRecorde("Mais veículos álcool + GNV (%)", d.alcoolGnv, "%", pct),
    );
  if (d.eletricoFonteExterna.length)
    pushSeVisivel(
      linhas,
      ids,
      "eletrico-fonte-externa",
      linhasRecorde(
        "Mais veículos elétricos (fonte externa) (%)",
        d.eletricoFonteExterna,
        "%",
        pct,
      ),
    );
  if (d.eletricoFonteInterna.length)
    pushSeVisivel(
      linhas,
      ids,
      "eletrico-fonte-interna",
      linhasRecorde(
        "Mais veículos elétricos (fonte interna) (%)",
        d.eletricoFonteInterna,
        "%",
        pct,
      ),
    );
  if (d.gasolinaGasNatural.length)
    pushSeVisivel(
      linhas,
      ids,
      "gasol-gas-natural-combustivel",
      linhasRecorde(
        "Mais veículos gasolina / gás natural (%)",
        d.gasolinaGasNatural,
        "%",
        pct,
      ),
    );
  if (d.gasMetano.length)
    pushSeVisivel(
      linhas,
      ids,
      "gas-metano",
      linhasRecorde("Mais veículos a gás metano (%)", d.gasMetano, "%", pct),
    );
  if (d.alcoolGasNatural.length)
    pushSeVisivel(
      linhas,
      ids,
      "alcool-gas-natural-combustivel",
      linhasRecorde(
        "Mais veículos álcool / gás natural (%)",
        d.alcoolGasNatural,
        "%",
        pct,
      ),
    );
  if (d.dieselGnv.length)
    pushSeVisivel(
      linhas,
      ids,
      "diesel-gas-natural-veicular",
      linhasRecorde("Mais veículos diesel + GNV (%)", d.dieselGnv, "%", pct),
    );
  if (d.gasogenio.length)
    pushSeVisivel(
      linhas,
      ids,
      "gasogenio",
      linhasRecorde("Mais veículos a gasogênio (%)", d.gasogenio, "%", pct),
    );
  if (d.gnl.length)
    pushSeVisivel(
      linhas,
      ids,
      "gas-natural-liquefeito",
      linhasRecorde("Mais veículos a GNL (%)", d.gnl, "%", pct),
    );
  if (d.dieselGasNatural.length)
    pushSeVisivel(
      linhas,
      ids,
      "diesel-gas-natural-combustivel",
      linhasRecorde(
        "Mais veículos diesel / gás natural (%)",
        d.dieselGasNatural,
        "%",
        pct,
      ),
    );
  if (d.celulaCombustivel.length)
    pushSeVisivel(
      linhas,
      ids,
      "celula-combustivel",
      linhasRecorde(
        "Mais veículos a célula de combustível (%)",
        d.celulaCombustivel,
        "%",
        pct,
      ),
    );
  if (d.etanolEletrico.length)
    pushSeVisivel(
      linhas,
      ids,
      "etanol-eletrico",
      linhasRecorde(
        "Mais veículos etanol / elétrico (%)",
        d.etanolEletrico,
        "%",
        pct,
      ),
    );
  if (d.hibridoGnv.length)
    pushSeVisivel(
      linhas,
      ids,
      "hibrido-gas-natural-veicular",
      linhasRecorde("Mais veículos híbrido + GNV (%)", d.hibridoGnv, "%", pct),
    );
  if (d.altaPotencia.length)
    pushSeVisivel(
      linhas,
      ids,
      "alta-potencia",
      linhasRecorde(
        "Mais veículos de alta potência (200+ cv, %)",
        d.altaPotencia,
        "%",
        pct,
      ),
    );
  if (d.potenciaAcima500.length)
    pushSeVisivel(
      linhas,
      ids,
      "potencia-acima-500",
      linhasRecorde(
        "Mais veículos acima de 500 cv (%)",
        d.potenciaAcima500,
        "%",
        pct,
      ),
    );
  if (d.potencia301a500.length)
    pushSeVisivel(
      linhas,
      ids,
      "potencia-301-500",
      linhasRecorde(
        "Mais veículos de 301 a 500 cv (%)",
        d.potencia301a500,
        "%",
        pct,
      ),
    );
  if (d.potencia201a300.length)
    pushSeVisivel(
      linhas,
      ids,
      "potencia-201-300",
      linhasRecorde(
        "Mais veículos de 201 a 300 cv (%)",
        d.potencia201a300,
        "%",
        pct,
      ),
    );
  if (d.potencia151a200.length)
    pushSeVisivel(
      linhas,
      ids,
      "potencia-151-200",
      linhasRecorde(
        "Mais veículos de 151 a 200 cv (%)",
        d.potencia151a200,
        "%",
        pct,
      ),
    );
  if (d.potencia126a150.length)
    pushSeVisivel(
      linhas,
      ids,
      "potencia-126-150",
      linhasRecorde(
        "Mais veículos de 126 a 150 cv (%)",
        d.potencia126a150,
        "%",
        pct,
      ),
    );
  if (d.potencia101a125.length)
    pushSeVisivel(
      linhas,
      ids,
      "potencia-101-125",
      linhasRecorde(
        "Mais veículos de 101 a 125 cv (%)",
        d.potencia101a125,
        "%",
        pct,
      ),
    );
  if (d.potencia76a100.length)
    pushSeVisivel(
      linhas,
      ids,
      "potencia-76-100",
      linhasRecorde(
        "Mais veículos de 76 a 100 cv (%)",
        d.potencia76a100,
        "%",
        pct,
      ),
    );
  if (d.potencia51a75.length)
    pushSeVisivel(
      linhas,
      ids,
      "potencia-51-75",
      linhasRecorde(
        "Mais veículos de 51 a 75 cv (%)",
        d.potencia51a75,
        "%",
        pct,
      ),
    );
  if (d.potencia21a50.length)
    pushSeVisivel(
      linhas,
      ids,
      "potencia-21-50",
      linhasRecorde(
        "Mais veículos de 21 a 50 cv (%)",
        d.potencia21a50,
        "%",
        pct,
      ),
    );
  if (d.potenciaAte20.length)
    pushSeVisivel(
      linhas,
      ids,
      "potencia-ate-20",
      linhasRecorde(
        "Mais veículos de até 20 cv (%)",
        d.potenciaAte20,
        "%",
        pct,
      ),
    );
  if (d.colecao.length)
    pushSeVisivel(
      linhas,
      ids,
      "colecao",
      linhasRecorde(
        "Mais veículos de coleção (por 100 mil hab.)",
        d.colecao,
        "por 100 mil hab.",
        porMil,
      ),
    );
  if (d.carga.length)
    pushSeVisivel(
      linhas,
      ids,
      "carga",
      linhasRecorde("Mais veículos de carga (%)", d.carga, "%", pct),
    );
  if (d.misto.length)
    pushSeVisivel(
      linhas,
      ids,
      "misto",
      linhasRecorde("Mais veículos mistos (%)", d.misto, "%", pct),
    );
  if (d.tracao.length)
    pushSeVisivel(
      linhas,
      ids,
      "tracao",
      linhasRecorde("Mais veículos de tração (%)", d.tracao, "%", pct),
    );
  if (d.especial.length)
    pushSeVisivel(
      linhas,
      ids,
      "especial",
      linhasRecorde("Mais veículos especiais (%)", d.especial, "%", pct),
    );
  if (d.corrida.length)
    pushSeVisivel(
      linhas,
      ids,
      "corrida",
      linhasRecorde("Mais veículos de corrida (%)", d.corrida, "%", pct),
    );
  if (d.passageiro.length)
    pushSeVisivel(
      linhas,
      ids,
      "passageiro",
      linhasRecorde("Mais veículos de passageiros (%)", d.passageiro, "%", pct),
    );
  if (d.alienacaoFiduciaria.length)
    pushSeVisivel(
      linhas,
      ids,
      "alienacao-fiduciaria",
      linhasRecorde(
        "Mais veículos financiados (alienação fiduciária, %)",
        d.alienacaoFiduciaria,
        "%",
        pct,
      ),
    );
  if (d.restricaoJudicial.length)
    pushSeVisivel(
      linhas,
      ids,
      "restricao-judicial",
      linhasRecorde(
        "Mais veículos com restrição judicial (%)",
        d.restricaoJudicial,
        "%",
        pct,
      ),
    );
  if (d.restricaoRouboFurto.length)
    pushSeVisivel(
      linhas,
      ids,
      "restricao-roubo-furto",
      linhasRecorde(
        "Mais veículos com restrição de roubo/furto (%)",
        d.restricaoRouboFurto,
        "%",
        pct,
      ),
    );
  if (d.semRestricao.length)
    pushSeVisivel(
      linhas,
      ids,
      "sem-restricao",
      linhasRecorde(
        "Mais veículos sem restrição (%)",
        d.semRestricao,
        "%",
        pct,
      ),
    );
  if (d.beneficioTributario.length)
    pushSeVisivel(
      linhas,
      ids,
      "beneficio-tributario",
      linhasRecorde(
        "Mais benefício tributário (%)",
        d.beneficioTributario,
        "%",
        pct,
      ),
    );
  if (d.arrendamento.length)
    pushSeVisivel(
      linhas,
      ids,
      "arrendamento",
      linhasRecorde("Mais veículos em leasing (%)", d.arrendamento, "%", pct),
    );
  if (d.restricaoAdministrativa.length)
    pushSeVisivel(
      linhas,
      ids,
      "restricao-administrativa",
      linhasRecorde(
        "Mais veículos com restrição administrativa (%)",
        d.restricaoAdministrativa,
        "%",
        pct,
      ),
    );
  if (d.reservaDeDominio.length)
    pushSeVisivel(
      linhas,
      ids,
      "reserva-de-dominio",
      linhasRecorde(
        "Mais veículos com reserva de domínio (%)",
        d.reservaDeDominio,
        "%",
        pct,
      ),
    );
  if (d.penhor.length)
    pushSeVisivel(
      linhas,
      ids,
      "penhor",
      linhasRecorde("Mais veículos com penhor (%)", d.penhor, "%", pct),
    );
  if (d.baixaAlienacaoJudicial.length)
    pushSeVisivel(
      linhas,
      ids,
      "baixa-alienacao-judicial",
      linhasRecorde(
        "Mais veículos com baixa de alienação judicial (%)",
        d.baixaAlienacaoJudicial,
        "%",
        pct,
      ),
    );
  if (d.brancos.length)
    pushSeVisivel(
      linhas,
      ids,
      "brancos",
      linhasRecorde("Mais veículos brancos (%)", d.brancos, "%", pct),
    );
  if (d.pretos.length)
    pushSeVisivel(
      linhas,
      ids,
      "pretos",
      linhasRecorde("Mais veículos pretos (%)", d.pretos, "%", pct),
    );
  if (d.prata.length)
    pushSeVisivel(
      linhas,
      ids,
      "prata",
      linhasRecorde("Mais veículos prata (%)", d.prata, "%", pct),
    );
  if (d.vermelhos.length)
    pushSeVisivel(
      linhas,
      ids,
      "vermelhos",
      linhasRecorde("Mais veículos vermelhos (%)", d.vermelhos, "%", pct),
    );
  if (d.cinza.length)
    pushSeVisivel(
      linhas,
      ids,
      "cinza",
      linhasRecorde("Mais veículos cinza (%)", d.cinza, "%", pct),
    );
  if (d.azul.length)
    pushSeVisivel(
      linhas,
      ids,
      "azul",
      linhasRecorde("Mais veículos azuis (%)", d.azul, "%", pct),
    );
  if (d.verde.length)
    pushSeVisivel(
      linhas,
      ids,
      "verde",
      linhasRecorde("Mais veículos verdes (%)", d.verde, "%", pct),
    );
  if (d.amarelo.length)
    pushSeVisivel(
      linhas,
      ids,
      "amarelo",
      linhasRecorde("Mais veículos amarelos (%)", d.amarelo, "%", pct),
    );
  if (d.marrom.length)
    pushSeVisivel(
      linhas,
      ids,
      "marrom",
      linhasRecorde("Mais veículos marrons (%)", d.marrom, "%", pct),
    );
  if (d.laranja.length)
    pushSeVisivel(
      linhas,
      ids,
      "laranja",
      linhasRecorde("Mais veículos laranjas (%)", d.laranja, "%", pct),
    );
  if (d.bege.length)
    pushSeVisivel(
      linhas,
      ids,
      "bege",
      linhasRecorde("Mais veículos beges (%)", d.bege, "%", pct),
    );
  if (d.dourada.length)
    pushSeVisivel(
      linhas,
      ids,
      "dourada",
      linhasRecorde("Mais veículos dourados (%)", d.dourada, "%", pct),
    );
  if (d.roxa.length)
    pushSeVisivel(
      linhas,
      ids,
      "roxa",
      linhasRecorde("Mais veículos roxos (%)", d.roxa, "%", pct),
    );
  if (d.rosa.length)
    pushSeVisivel(
      linhas,
      ids,
      "rosa",
      linhasRecorde("Mais veículos rosas (%)", d.rosa, "%", pct),
    );
  if (d.grena.length)
    pushSeVisivel(
      linhas,
      ids,
      "grena",
      linhasRecorde("Mais veículos grená (%)", d.grena, "%", pct),
    );
  if (d.fantasia.length)
    pushSeVisivel(
      linhas,
      ids,
      "fantasia",
      linhasRecorde("Mais veículos fantasia (%)", d.fantasia, "%", pct),
    );
  if (d.pesados.length)
    pushSeVisivel(
      linhas,
      ids,
      "pesados",
      linhasRecorde("Mais veículos pesados (3+ eixos, %)", d.pesados, "%", pct),
    );
  if (d.eixos2.length)
    pushSeVisivel(
      linhas,
      ids,
      "eixos-2",
      linhasRecorde("Mais veículos de 2 eixos (%)", d.eixos2, "%", pct),
    );
  if (d.eixos1.length)
    pushSeVisivel(
      linhas,
      ids,
      "eixos-1",
      linhasRecorde("Mais veículos de 1 eixo (%)", d.eixos1, "%", pct),
    );
  if (d.eixos3.length)
    pushSeVisivel(
      linhas,
      ids,
      "eixos-3",
      linhasRecorde("Mais veículos de 3 eixos (%)", d.eixos3, "%", pct),
    );
  if (d.eixos4.length)
    pushSeVisivel(
      linhas,
      ids,
      "eixos-4",
      linhasRecorde("Mais veículos de 4 eixos (%)", d.eixos4, "%", pct),
    );
  if (d.eixos5OuMais.length)
    pushSeVisivel(
      linhas,
      ids,
      "eixos-5-ou-mais",
      linhasRecorde(
        "Mais veículos de 5 ou mais eixos (%)",
        d.eixos5OuMais,
        "%",
        pct,
      ),
    );

  if (d.corPredominante)
    pushSeVisivel(linhas, ids, "cor-predominante", [
      linhaCategoria("Cor predominante", d.corPredominante),
    ]);
  if (d.combustivelPredominante)
    pushSeVisivel(linhas, ids, "combustivel-predominante", [
      linhaCategoria("Combustível predominante", d.combustivelPredominante),
    ]);

  if (d.marcas.length)
    pushSeVisivel(
      linhas,
      ids,
      "marcas-lideres",
      linhasMarcas("Marcas líderes", d.marcas),
    );
  if (d.modelos.length)
    pushSeVisivel(
      linhas,
      ids,
      "modelos-lideres",
      linhasModelos("Modelos líderes", d.modelos),
    );

  if (d.marcasMaisNovas.length)
    pushSeVisivel(
      linhas,
      ids,
      "marcas-mais-novas",
      linhasMarcasIdade("Marcas com frota mais nova", d.marcasMaisNovas),
    );
  if (d.marcasMaisAntigas.length)
    pushSeVisivel(
      linhas,
      ids,
      "marcas-mais-antigas",
      linhasMarcasIdade("Marcas com frota mais antiga", d.marcasMaisAntigas),
    );
  if (d.modelosMaisNovos.length)
    pushSeVisivel(
      linhas,
      ids,
      "modelos-mais-novos",
      linhasModelosIdade("Modelos com frota mais nova", d.modelosMaisNovos),
    );
  if (d.modelosMaisAntigos.length)
    pushSeVisivel(
      linhas,
      ids,
      "modelos-mais-antigos",
      linhasModelosIdade("Modelos com frota mais antiga", d.modelosMaisAntigos),
    );

  if (d.marcasMaisImportadas.length)
    pushSeVisivel(
      linhas,
      ids,
      "marcas-mais-importadas",
      linhasMarcasImportados("Marcas mais importadas", d.marcasMaisImportadas),
    );
  if (d.marcasMaisEspalhadas.length)
    pushSeVisivel(
      linhas,
      ids,
      "marcas-mais-espalhadas",
      linhasMarcasEspalhados(
        "Marcas mais espalhadas no Brasil",
        d.marcasMaisEspalhadas,
      ),
    );
  if (d.modelosMaisImportados.length)
    pushSeVisivel(
      linhas,
      ids,
      "modelos-mais-importados",
      linhasModelosImportados(
        "Modelos mais importados",
        d.modelosMaisImportados,
      ),
    );
  if (d.modelosMaisEspalhados.length)
    pushSeVisivel(
      linhas,
      ids,
      "modelos-mais-espalhados",
      linhasModelosEspalhados(
        "Modelos mais espalhados no Brasil",
        d.modelosMaisEspalhados,
      ),
    );

  // Nunca misturar carros e motos exclusivos — categorias sempre separadas.
  if (d.exclusivasCarros.length)
    pushSeVisivel(
      linhas,
      ids,
      "carros-exclusivos",
      linhasMarcas("Carros exclusivos", d.exclusivasCarros),
    );
  if (d.exclusivasMotos.length)
    pushSeVisivel(
      linhas,
      ids,
      "motos-exclusivas",
      linhasMarcas("Motos exclusivas", d.exclusivasMotos),
    );

  return gerarCsv([...COLUNAS_DESTAQUES], linhas);
}

/**
 * Nome do arquivo CSV conforme o recorte, o tema (`?tema=`) e a busca textual.
 * Ex.: `quantos-carros-destaques-brasil.csv`,
 * `quantos-carros-destaques-sul.csv`, `quantos-carros-destaques-sc.csv`,
 * `quantos-carros-destaques-brasil-combustivel.csv`,
 * `quantos-carros-destaques-brasil-diesel.csv` (busca),
 * `quantos-carros-destaques-brasil-combustivel-diesel.csv` (tema + busca).
 * Com `"todos"` e busca vazia, o slug do tema/busca não entra no nome.
 */
export function nomeArquivoCsvDestaques(
  escopo: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
  tema: TemaDestaques = TEMA_DESTAQUES_PADRAO,
  consulta = "",
): string {
  const { regiao, uf } = reconciliarRegiaoUf(escopo.regiao, escopo.uf);
  let base = uf
    ? "quantos-carros-destaques-" + uf.toLowerCase()
    : regiao
      ? "quantos-carros-destaques-" + regiao
      : "quantos-carros-destaques-brasil";
  if (tema !== TEMA_DESTAQUES_PADRAO && ehTemaDestaques(tema))
    base += "-" + tema;
  const slugBusca = slugBuscaDestaques(consulta);
  if (slugBusca) base += "-" + slugBusca;
  return base + ".csv";
}
