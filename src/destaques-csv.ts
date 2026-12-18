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
  ItemMarcaDestaque,
  ItemMarcaEspalhadosDestaque,
  ItemMarcaIdadeDestaque,
  ItemMarcaImportadosDestaque,
  ItemModeloDestaque,
  ItemModeloEspalhadosDestaque,
  ItemModeloIdadeDestaque,
  ItemModeloImportadosDestaque,
  RecordeMunicipio,
} from "./destaques";
import { FILTRO_DESTAQUES_PADRAO } from "./destaques";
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
 * CSV dos cartões não vazios de `#/destaques` no escopo atual.
 * Carros exclusivos e motos exclusivas ficam sempre em categorias separadas.
 * `escopo` identifica o recorte (os dados em `d` já vêm filtrados).
 */
export function csvDestaques(
  d: DestaquesCalculados,
  escopo: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
): string {
  // Garante que o caller passou um filtro reconciliado (API estável com escopo).
  void reconciliarRegiaoUf(escopo.regiao, escopo.uf);

  const linhas: Linha[] = [];
  const porMil = (v: number) => numeroCsv(v, 1);
  const pct = (v: number) => numeroCsv(v, 1);

  if (d.maiorFrota)
    linhas.push(
      ...linhasRecorde("Maior frota", [d.maiorFrota], "veículos", (v) => v),
    );
  if (d.menorFrota)
    linhas.push(
      ...linhasRecorde("Menor frota", [d.menorFrota], "veículos", (v) => v),
    );

  if (d.menosVeiculosPorMil.length)
    linhas.push(
      ...linhasRecorde(
        "Menos veículos por 1.000 hab.",
        d.menosVeiculosPorMil,
        "por 1.000 hab.",
        porMil,
      ),
    );

  if (d.autosPorMil.length)
    linhas.push(
      ...linhasRecorde(
        "Mais automóveis por 1.000 hab.",
        d.autosPorMil,
        "por 1.000 hab.",
        porMil,
      ),
    );
  if (d.autosPorMilGeral)
    linhas.push(
      ...linhasRecorde(
        "Mais automóveis por 1.000 hab. (líder geral)",
        [d.autosPorMilGeral],
        "por 1.000 hab.",
        porMil,
        false,
      ),
    );
  if (d.autosPct.length)
    linhas.push(
      ...linhasRecorde("Maior fatia de automóveis", d.autosPct, "%", pct),
    );

  if (d.motosPorMil.length)
    linhas.push(
      ...linhasRecorde(
        "Mais motocicletas por 1.000 hab.",
        d.motosPorMil,
        "por 1.000 hab.",
        porMil,
      ),
    );
  if (d.motosPct.length)
    linhas.push(
      ...linhasRecorde("Maior fatia de motocicletas", d.motosPct, "%", pct),
    );

  if (d.caminhoesPorMil.length)
    linhas.push(
      ...linhasRecorde(
        "Mais caminhões por 1.000 hab.",
        d.caminhoesPorMil,
        "por 1.000 hab.",
        porMil,
      ),
    );
  if (d.caminhoesPct.length)
    linhas.push(
      ...linhasRecorde("Maior fatia de caminhões", d.caminhoesPct, "%", pct),
    );

  if (d.onibusPorMil.length)
    linhas.push(
      ...linhasRecorde(
        "Mais ônibus por 1.000 hab.",
        d.onibusPorMil,
        "por 1.000 hab.",
        porMil,
      ),
    );
  if (d.onibusPct.length)
    linhas.push(
      ...linhasRecorde("Maior fatia de ônibus", d.onibusPct, "%", pct),
    );

  if (d.caminhonetesPorMil.length)
    linhas.push(
      ...linhasRecorde(
        "Mais caminhonetes por 1.000 hab.",
        d.caminhonetesPorMil,
        "por 1.000 hab.",
        porMil,
      ),
    );
  if (d.caminhonetesPct.length)
    linhas.push(
      ...linhasRecorde(
        "Maior fatia de caminhonetes",
        d.caminhonetesPct,
        "%",
        pct,
      ),
    );

  if (d.crescimento.length)
    linhas.push(
      ...linhasRecorde(
        "Maior crescimento 2013 → 2026",
        d.crescimento,
        "%",
        pct,
      ),
    );
  if (d.eletricos.length)
    linhas.push(
      ...linhasRecorde("Mais elétricos e híbridos (%)", d.eletricos, "%", pct),
    );
  if (d.diesel.length)
    linhas.push(
      ...linhasRecorde("Mais veículos a diesel (%)", d.diesel, "%", pct),
    );
  if (d.gnv.length)
    linhas.push(...linhasRecorde("Mais veículos a GNV (%)", d.gnv, "%", pct));
  if (d.flex.length)
    linhas.push(...linhasRecorde("Mais veículos flex (%)", d.flex, "%", pct));
  if (d.etanol.length)
    linhas.push(
      ...linhasRecorde("Mais veículos a etanol (%)", d.etanol, "%", pct),
    );
  if (d.altaPotencia.length)
    linhas.push(
      ...linhasRecorde(
        "Mais veículos de alta potência (200+ cv, %)",
        d.altaPotencia,
        "%",
        pct,
      ),
    );
  if (d.colecao.length)
    linhas.push(
      ...linhasRecorde(
        "Mais veículos de coleção (por 100 mil hab.)",
        d.colecao,
        "por 100 mil hab.",
        porMil,
      ),
    );
  if (d.alienacaoFiduciaria.length)
    linhas.push(
      ...linhasRecorde(
        "Mais veículos financiados (alienação fiduciária, %)",
        d.alienacaoFiduciaria,
        "%",
        pct,
      ),
    );
  if (d.restricaoJudicial.length)
    linhas.push(
      ...linhasRecorde(
        "Mais veículos com restrição judicial (%)",
        d.restricaoJudicial,
        "%",
        pct,
      ),
    );
  if (d.brancos.length)
    linhas.push(
      ...linhasRecorde("Mais veículos brancos (%)", d.brancos, "%", pct),
    );
  if (d.pesados.length)
    linhas.push(
      ...linhasRecorde(
        "Mais veículos pesados (3+ eixos, %)",
        d.pesados,
        "%",
        pct,
      ),
    );

  if (d.corPredominante)
    linhas.push(linhaCategoria("Cor predominante", d.corPredominante));
  if (d.combustivelPredominante)
    linhas.push(
      linhaCategoria("Combustível predominante", d.combustivelPredominante),
    );

  if (d.marcas.length) linhas.push(...linhasMarcas("Marcas líderes", d.marcas));
  if (d.modelos.length)
    linhas.push(...linhasModelos("Modelos líderes", d.modelos));

  if (d.marcasMaisNovas.length)
    linhas.push(
      ...linhasMarcasIdade("Marcas com frota mais nova", d.marcasMaisNovas),
    );
  if (d.marcasMaisAntigas.length)
    linhas.push(
      ...linhasMarcasIdade("Marcas com frota mais antiga", d.marcasMaisAntigas),
    );
  if (d.modelosMaisNovos.length)
    linhas.push(
      ...linhasModelosIdade("Modelos com frota mais nova", d.modelosMaisNovos),
    );
  if (d.modelosMaisAntigos.length)
    linhas.push(
      ...linhasModelosIdade(
        "Modelos com frota mais antiga",
        d.modelosMaisAntigos,
      ),
    );

  if (d.marcasMaisImportadas.length)
    linhas.push(
      ...linhasMarcasImportados(
        "Marcas mais importadas",
        d.marcasMaisImportadas,
      ),
    );
  if (d.marcasMaisEspalhadas.length)
    linhas.push(
      ...linhasMarcasEspalhados(
        "Marcas mais espalhadas no Brasil",
        d.marcasMaisEspalhadas,
      ),
    );
  if (d.modelosMaisImportados.length)
    linhas.push(
      ...linhasModelosImportados(
        "Modelos mais importados",
        d.modelosMaisImportados,
      ),
    );
  if (d.modelosMaisEspalhados.length)
    linhas.push(
      ...linhasModelosEspalhados(
        "Modelos mais espalhados no Brasil",
        d.modelosMaisEspalhados,
      ),
    );

  // Nunca misturar carros e motos exclusivos — categorias sempre separadas.
  if (d.exclusivasCarros.length)
    linhas.push(...linhasMarcas("Carros exclusivos", d.exclusivasCarros));
  if (d.exclusivasMotos.length)
    linhas.push(...linhasMarcas("Motos exclusivas", d.exclusivasMotos));

  return gerarCsv([...COLUNAS_DESTAQUES], linhas);
}

/**
 * Nome do arquivo CSV conforme o recorte.
 * Ex.: `quantos-carros-destaques-brasil.csv`,
 * `quantos-carros-destaques-sul.csv`, `quantos-carros-destaques-sc.csv`.
 */
export function nomeArquivoCsvDestaques(
  escopo: FiltroDestaques = FILTRO_DESTAQUES_PADRAO,
): string {
  const { regiao, uf } = reconciliarRegiaoUf(escopo.regiao, escopo.uf);
  if (uf) return "quantos-carros-destaques-" + uf.toLowerCase() + ".csv";
  if (regiao) return "quantos-carros-destaques-" + regiao + ".csv";
  return "quantos-carros-destaques-brasil.csv";
}
