/** Seções de marca/modelo da página da cidade (carregadas sob demanda). */

import type { Dados } from "./dados";
import {
  buscarCatalogoExclusivo,
  exclusivosDoLugar,
  renderizarSecoesExclusivosLugar,
  ROTULO_GRUPO_EXCLUSIVOS,
  tipoExclusivoDaCategoria,
} from "./exclusivos";
import {
  formatarData,
  formatarInteiro,
  formatarMes,
  formatarPorMil,
} from "./format";
import { aplicarFotos, chaveModelo } from "./fotos";
import { esc } from "./html";
import { montarLista } from "./lista";
import { hashMarca, hashModelo } from "./rotas";
import type { LinhaLista } from "./lista";
import {
  agruparAnos,
  carregarIndice,
  carregarMunicipioMM,
  carregarUfMM,
  destaquesLocais,
  razaoParticipacao,
  resumirAnos,
  somarPorMarca,
  textoRazao,
} from "./mm";
import type { FrotaLugarMM, IndiceMM, ResumoAnos } from "./mm";
import { linkCompararTopMM } from "./ranking-mm";

const pct1 = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const pct2 = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  maximumSignificantDigits: 2,
});
const umaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export function pct(parte: number, total: number): string {
  if (total <= 0) return "–";
  const f = parte / total;
  if (f > 0 && f < 0.0001) return "<0,01%";
  if (f > 0 && f < 0.01) return `${pct2.format(f)}`;
  return pct1.format(f);
}

export function anos(v: number | null): string {
  return v === null ? "–" : `${umaCasa.format(v)} anos`;
}

/** Placeholder síncrono: a seção é preenchida depois que os arquivos chegam. */
export function secaoMarcasModelosPlaceholder(codigo: string): string {
  return (
    `<div class="mm-cidade" data-mm-codigo="${esc(codigo)}" aria-busy="true">` +
    `<section class="secao"><h3>Marcas e modelos</h3>` +
    `<p class="carregando-mm">Carregando marcas e modelos…</p></section></div>`
  );
}

/** Só destacamos modelos com frota nacional relevante (evita nichos com 0,0% no Brasil). */
const MIN_POPULAR = 50_000;

interface Ctx {
  dados: Dados;
  codigo: string;
  indice: IndiceMM;
  cidade: FrotaLugarMM;
  uf: FrotaLugarMM;
  populacao: number;
  anoRef: number;
}

function linkModelo(ind: IndiceMM, id: number): string {
  const m = ind.modelos[id]!;
  const marca = ind.marcas[m.marca]!;
  return (
    '<a href="' +
    hashModelo(marca.slug, m.slug) +
    '">' +
    esc(marca.nome + " " + m.nome) +
    "</a>"
  );
}

function linkMarca(ind: IndiceMM, id: number): string {
  const m = ind.marcas[id]!;
  return '<a href="' + hashMarca(m.slug) + '">' + esc(m.nome) + "</a>";
}

function nomeModelo(ind: IndiceMM, id: number, comMarca = true): string {
  const m = ind.modelos[id]!;
  return comMarca ? `${ind.marcas[m.marca]!.nome} ${m.nome}` : m.nome;
}

function porMil(qtd: number, pop: number): string {
  return pop > 0 ? formatarPorMil((qtd / pop) * 1000) : "–";
}

function barra(v: number, max: number): string {
  return `<td class="barra-celula"><span class="barra" style="width:${max > 0 ? ((v / max) * 100).toFixed(1) : 0}%"></span></td>`;
}

function soma(xs: { qtd: number }[]): number {
  return xs.reduce((a, b) => a + b.qtd, 0);
}

function tagGrupo(ind: IndiceMM, marca: number): string {
  const g = ind.marcas[marca]!.grupo;
  if (g === "reboque") return ` <span class="tag">reboques</span>`;
  if (g === "maquina") return ` <span class="tag">máquinas</span>`;
  return "";
}

function secaoResumo(
  c: Ctx,
  totalCidade: number,
  porMarcaCidade: Map<number, number>,
  resumo: ResumoAnos,
  resumoBr: ResumoAnos,
): string {
  const { indice } = c;
  const [marcaTop, qMarca] = [...porMarcaCidade].sort(
    (a, b) => b[1] - a[1],
  )[0] ?? [-1, 0];
  const modTop = c.cidade.modelos.reduce(
    (a, b) => (b.qtd > a.qtd ? b : a),
    c.cidade.modelos[0]!,
  );
  const totalBr = indice.fonte.total_municipios;
  const ufTotal = soma(c.uf.modelos);
  const ufMap = new Map(c.uf.modelos.map((m) => [m.modelo, m.qtd]));
  const minimo = Math.max(10, Math.round(totalCidade * 0.002));
  const populares = c.cidade.modelos.filter((m) => {
    const mod = indice.modelos[m.modelo]!;
    return mod.grupo === "veiculo" && mod.total >= MIN_POPULAR;
  });
  const dest = destaquesLocais(
    populares,
    totalCidade,
    (id) => indice.modelos[id]!.total,
    totalBr,
    minimo,
    4,
  );
  const frases: string[] = [];
  for (const d of dest) {
    frases.push(
      `<strong>${linkModelo(indice, d.modelo)}</strong> é ${textoRazao(d.razao)} aqui do que no Brasil ` +
        `(${pct(d.qtd, totalCidade)} da frota, contra ${pct(indice.modelos[d.modelo]!.total, totalBr)}).`,
    );
  }
  if (modTop) {
    const rUf = razaoParticipacao(
      modTop.qtd,
      totalCidade,
      ufMap.get(modTop.modelo) ?? 0,
      ufTotal,
    );
    frases.push(
      `O modelo mais comum, <strong>${linkModelo(indice, modTop.modelo)}</strong>, é ${textoRazao(rUf)} aqui do que no estado.`,
    );
  }
  if (resumo.idadeMedia !== null && resumoBr.idadeMedia !== null) {
    const dif = resumo.idadeMedia - resumoBr.idadeMedia;
    const comp =
      Math.abs(dif) < 0.5
        ? "parecida com a do Brasil"
        : dif > 0
          ? `${umaCasa.format(dif)} anos mais velha que a média do Brasil`
          : `${umaCasa.format(-dif)} anos mais nova que a média do Brasil`;
    frases.push(
      `A frota tem em média <strong>${anos(resumo.idadeMedia)}</strong>, ${comp} (${anos(resumoBr.idadeMedia)}).`,
    );
  }
  return (
    `<section class="secao"><h3>Marcas e modelos em resumo</h3>` +
    `<dl class="resumo resumo-4">` +
    `<div><dt>Marca mais comum</dt><dd>${marcaTop >= 0 ? linkMarca(indice, marcaTop) : "–"}<span class="sub">${pct(qMarca, totalCidade)} dos veículos</span></dd></div>` +
    `<div><dt>Modelo mais comum</dt><dd>${modTop ? linkModelo(indice, modTop.modelo) : "–"}<span class="sub">${modTop ? pct(modTop.qtd, totalCidade) : ""} dos veículos</span></dd></div>` +
    `<div><dt>Idade média da frota</dt><dd>${anos(resumo.idadeMedia)}<span class="sub">Brasil: ${anos(resumoBr.idadeMedia)}</span></dd></div>` +
    `<div><dt>Diversidade</dt><dd>${formatarInteiro(c.cidade.modelos.length)} modelos<span class="sub">de ${formatarInteiro(porMarcaCidade.size)} marcas</span></dd></div>` +
    `</dl>` +
    (frases.length
      ? `<ul class="destaques">${frases.map((f) => `<li>${f}</li>`).join("")}</ul>`
      : "") +
    `</section>`
  );
}

function secaoMarcas(
  c: Ctx,
  totalCidade: number,
  porMarcaCidade: Map<number, number>,
): string {
  const { indice } = c;
  const ufTotal = soma(c.uf.modelos);
  const porMarcaUf = somarPorMarca(c.uf.modelos, indice);
  const totalBr = indice.fonte.total_municipios;
  const ordenadas = [...porMarcaCidade].sort((a, b) => b[1] - a[1]);
  const max = ordenadas[0]?.[1] ?? 0;
  const cmp = linkCompararTopMM(
    indice,
    "marca",
    ordenadas.map(([id]) => ({ id })),
  );
  const linha = ([marca, q]: [number, number], pos: number) =>
    `<tr><th scope="row">${pos}. ${linkMarca(indice, marca)}${tagGrupo(indice, marca)}</th>` +
    `<td class="num">${formatarInteiro(q)}</td>` +
    `<td class="num" data-rotulo="% da frota">${pct(q, totalCidade)}</td>` +
    `<td class="num" data-rotulo="Por 1.000 hab.">${porMil(q, c.populacao)}</td>` +
    `<td class="num" data-rotulo="vs. estado">${textoRazao(razaoParticipacao(q, totalCidade, porMarcaUf.get(marca) ?? 0, ufTotal))}</td>` +
    `<td class="num" data-rotulo="vs. Brasil">${textoRazao(razaoParticipacao(q, totalCidade, indice.marcas[marca]!.total, totalBr))}</td>` +
    barra(q, max) +
    `</tr>`;
  const cab =
    `<tr><th scope="col">Marca</th><th scope="col" class="num">Quantidade</th><th scope="col" class="num">% da frota</th>` +
    `<th scope="col" class="num">Por 1.000 hab.</th><th scope="col" class="num">vs. estado</th><th scope="col" class="num">vs. Brasil</th><th scope="col"><span class="sr-only">Gráfico</span></th></tr>`;
  return (
    `<section class="secao"><div class="mm-subcabecalho"><h3>Marcas mais comuns</h3>` +
    (cmp
      ? `<a class="cmp-link-cidade" href="${esc(cmp.href)}">Comparar top ${cmp.n}</a>`
      : "") +
    `</div>` +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes"><thead>${cab}</thead><tbody>` +
    ordenadas
      .slice(0, 10)
      .map((x, i) => linha(x, i + 1))
      .join("") +
    `</tbody></table></div>` +
    `<p class="nota">"vs. estado" e "vs. Brasil" comparam a participação da marca na frota daqui com a do estado e a do país.</p>` +
    (ordenadas.length > 10
      ? `<details class="lista-completa" data-lista="marcas"><summary>Ver todas as ${formatarInteiro(ordenadas.length)} marcas</summary><div class="lista-corpo"></div></details>`
      : "") +
    `</section>`
  );
}

/** Marcas do catálogo de exclusivos presentes na cidade (sem request extra). */
function secaoExclusivosLugar(
  indice: IndiceMM,
  porMarca: ReadonlyMap<number, number>,
): string {
  return renderizarSecoesExclusivosLugar(exclusivosDoLugar(indice, porMarca), {
    lugar: "na cidade",
    complemento: "neste município",
  });
}

function secaoModelos(c: Ctx, totalCidade: number): string {
  const { indice } = c;
  const totalBr = indice.fonte.total_municipios;
  const ufTotal = soma(c.uf.modelos);
  const ufMap = new Map(c.uf.modelos.map((m) => [m.modelo, m.qtd]));
  const ord = c.cidade.modelos.slice().sort((a, b) => b.qtd - a.qtd);
  const max = ord[0]?.qtd ?? 0;
  const cmp = linkCompararTopMM(
    indice,
    "modelo",
    ord.map((m) => ({ id: m.modelo })),
  );
  const cab =
    `<tr><th scope="col">Modelo</th><th scope="col" class="num">Quantidade</th><th scope="col" class="num">% da frota</th>` +
    `<th scope="col" class="num">Por 1.000 hab.</th><th scope="col" class="num">Idade média</th><th scope="col" class="num">vs. estado</th><th scope="col" class="num">vs. Brasil</th><th scope="col"><span class="sr-only">Gráfico</span></th></tr>`;
  const linhas = ord
    .slice(0, 15)
    .map(
      (m, i) =>
        `<tr><th scope="row">${i + 1}. <span data-foto-mini="${chaveModelo(indice, m.modelo)}"></span>${linkModelo(indice, m.modelo)}</th>` +
        `<td class="num">${formatarInteiro(m.qtd)}</td>` +
        `<td class="num" data-rotulo="% da frota">${pct(m.qtd, totalCidade)}</td>` +
        `<td class="num" data-rotulo="Por 1.000 hab.">${porMil(m.qtd, c.populacao)}</td>` +
        `<td class="num" data-rotulo="Idade média">${anos(m.idade)}</td>` +
        `<td class="num" data-rotulo="vs. estado">${textoRazao(razaoParticipacao(m.qtd, totalCidade, ufMap.get(m.modelo) ?? 0, ufTotal))}</td>` +
        `<td class="num" data-rotulo="vs. Brasil">${textoRazao(razaoParticipacao(m.qtd, totalCidade, indice.modelos[m.modelo]!.total, totalBr))}</td>` +
        barra(m.qtd, max) +
        `</tr>`,
    );
  return (
    `<section class="secao"><div class="mm-subcabecalho"><h3>Modelos mais comuns</h3>` +
    (cmp
      ? `<a class="cmp-link-cidade" href="${esc(cmp.href)}">Comparar top ${cmp.n}</a>`
      : "") +
    `</div>` +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes"><thead>${cab}</thead><tbody>${linhas.join("")}</tbody></table></div>` +
    `<p class="nota">Modelo agrupa as versões (ex.: "Gol 1.0" e "Gol CL" contam como Gol). Idade média aparece quando há pelo menos ${indice.idadeMinima} veículos do modelo na cidade.</p>` +
    (ord.length > 15
      ? `<details class="lista-completa" data-lista="modelos"><summary>Ver todos os ${formatarInteiro(ord.length)} modelos</summary><div class="lista-corpo"></div></details>`
      : "") +
    `</section>`
  );
}

function secaoIdade(
  c: Ctx,
  resumo: ResumoAnos,
  resumoUf: ResumoAnos,
  resumoBr: ResumoAnos,
): string {
  if (!c.cidade.anos) return "";
  const faixas = agruparAnos(c.cidade.anos, 5);
  const total = resumo.total;
  const max = Math.max(...faixas.map((f) => f.qtd));
  const nomeFaixa = (de: number, ate: number) =>
    de <= 1950
      ? `até ${ate}`
      : ate >= c.anoRef
        ? `${de} a ${c.anoRef}`
        : `${de} a ${ate}`;
  const linhas = faixas
    .map(
      (f) =>
        `<tr><th scope="row">${nomeFaixa(f.de, f.ate)}</th><td class="num">${formatarInteiro(f.qtd)}</td>` +
        `<td class="num" data-rotulo="% da frota">${pct(f.qtd, total)}</td>${barra(f.qtd, max)}</tr>`,
    )
    .join("");
  const comp = (rot: string, r: ResumoAnos) =>
    `<tr><th scope="row">${rot}</th><td class="num">${anos(r.idadeMedia)}</td>` +
    `<td class="num" data-rotulo="Até 5 anos">${pct1.format(r.ate5)}</td>` +
    `<td class="num" data-rotulo="Mais de 20 anos">${pct1.format(r.mais20)}</td></tr>`;
  return (
    `<section class="secao"><h3>Idade da frota</h3>` +
    `<p>Ano de fabricação mais comum: <strong>${resumo.anoMaisComum ?? "–"}</strong>. Metade dos veículos tem até <strong>${resumo.idadeMediana ?? "–"} anos</strong>.` +
    ` ${pct1.format(resumo.ate5)} têm até 5 anos e ${pct1.format(resumo.mais20)} têm mais de 20.</p>` +
    `<div class="pagina-colunas"><div><div class="tabela-rolagem"><table class="tabela tabela-cartoes">` +
    `<thead><tr><th scope="col">Ano de fabricação</th><th scope="col" class="num">Quantidade</th><th scope="col" class="num">% da frota</th><th scope="col"><span class="sr-only">Gráfico</span></th></tr></thead>` +
    `<tbody>${linhas}</tbody></table></div></div>` +
    `<div><div class="tabela-rolagem"><table class="tabela tabela-cartoes">` +
    `<thead><tr><th scope="col">Comparação</th><th scope="col" class="num">Idade média</th><th scope="col" class="num">Até 5 anos</th><th scope="col" class="num">Mais de 20 anos</th></tr></thead>` +
    `<tbody>${comp("Município", resumo)}${comp(`Estado (${esc(c.dados.municipios[c.codigo]!.uf)})`, resumoUf)}${comp("Brasil", resumoBr)}</tbody></table></div>` +
    `<p class="nota">Idade = ${c.anoRef} − ano de fabricação. ${formatarInteiro(c.cidade.semAno)} veículo(s) sem ano informado ficam de fora. O RENAVAM inclui veículos antigos que seguem registrados mesmo fora de circulação, o que puxa a idade para cima.</p></div></div>` +
    `</section>`
  );
}

function notaFonte(c: Ctx, totalCidade: number): string {
  const f = c.indice.fonte;
  const tipo = c.dados.frota.municipios[c.codigo];
  const iTotal = c.dados.frota.colunas.indexOf("TOTAL");
  const totalTipo = tipo ? (tipo[iTotal] ?? 0) : 0;
  const mod = f.modificado_utc
    ? `, publicado em ${formatarData(f.modificado_utc + "Z")}`
    : "";
  return (
    `<p class="nota mm-fonte">Marcas e modelos: <a href="${esc(f.pagina)}" rel="noopener">RENAVAM – frota por município, marca/modelo e ano de fabricação</a>, ` +
    `${esc(formatarMes(c.indice.mes))}${mod}. Esse arquivo soma ${formatarInteiro(totalCidade)} veículos aqui ` +
    `(a frota por tipo, acima, soma ${formatarInteiro(totalTipo)}); as porcentagens desta parte usam o total do arquivo de marca/modelo. ` +
    `O arquivo não informa o tipo de veículo, por isso marcas e modelos não podem ser filtrados por tipo.</p>`
  );
}

/** Grupo do filtro de lista: Carros exclusivos / Motos exclusivas (ou vazio). */
function grupoExclusivoDaMarca(slug: string): string | undefined {
  const cat = buscarCatalogoExclusivo(slug);
  if (!cat) return undefined;
  return ROTULO_GRUPO_EXCLUSIVOS[tipoExclusivoDaCategoria(cat.categoria)];
}

/** Linhas da lista completa de marcas; `grupo` separa carros/motos exclusivos. */
export function linhasMarcas(
  indice: IndiceMM,
  totalCidade: number,
  porMarcaCidade: Map<number, number>,
): LinhaLista[] {
  const totalBr = indice.fonte.total_municipios;
  return [...porMarcaCidade].map(([marca, q]) => {
    const m = indice.marcas[marca]!;
    const r = razaoParticipacao(q, totalCidade, m.total, totalBr) ?? 0;
    const grupo = grupoExclusivoDaMarca(m.slug);
    return {
      busca: m.nome,
      ordem: { qtd: q, nome: m.nome, razao: r },
      destaque: grupo != null,
      grupo,
      html:
        `<tr><th scope="row">${linkMarca(indice, marca)}${tagGrupo(indice, marca)}</th><td class="num">${formatarInteiro(q)}</td>` +
        `<td class="num" data-rotulo="% da frota">${pct(q, totalCidade)}</td>` +
        `<td class="num" data-rotulo="vs. Brasil">${textoRazao(r)}</td></tr>`,
    };
  });
}

/** Linhas da lista completa de modelos; `grupo` pela marca no catálogo. */
export function linhasModelos(
  indice: IndiceMM,
  cidade: FrotaLugarMM,
  totalCidade: number,
): LinhaLista[] {
  const totalBr = indice.fonte.total_municipios;
  return cidade.modelos.map((m) => {
    const r =
      razaoParticipacao(
        m.qtd,
        totalCidade,
        indice.modelos[m.modelo]!.total,
        totalBr,
      ) ?? 0;
    const nome = nomeModelo(indice, m.modelo);
    const marca = indice.marcas[indice.modelos[m.modelo]!.marca]!;
    const grupo = grupoExclusivoDaMarca(marca.slug);
    return {
      busca: nome,
      ordem: { qtd: m.qtd, nome, razao: r, idade: m.idade ?? -1 },
      destaque: grupo != null,
      grupo,
      html:
        `<tr><th scope="row"><span data-foto-mini="${chaveModelo(indice, m.modelo)}"></span>${linkModelo(indice, m.modelo)}</th><td class="num">${formatarInteiro(m.qtd)}</td>` +
        `<td class="num" data-rotulo="% da frota">${pct(m.qtd, totalCidade)}</td>` +
        `<td class="num" data-rotulo="Idade média">${anos(m.idade)}</td>` +
        `<td class="num" data-rotulo="vs. Brasil">${textoRazao(r)}</td></tr>`,
    };
  });
}

function ligarListas(
  el: HTMLElement,
  c: Ctx,
  totalCidade: number,
  porMarcaCidade: Map<number, number>,
): void {
  for (const det of el.querySelectorAll<HTMLDetailsElement>(
    "details.lista-completa",
  )) {
    det.addEventListener("toggle", () => {
      if (!det.open || det.dataset.montada) return;
      det.dataset.montada = "1";
      const corpo = det.querySelector<HTMLElement>(".lista-corpo")!;
      if (det.dataset.lista === "marcas") {
        const linhas = linhasMarcas(c.indice, totalCidade, porMarcaCidade);
        montarLista(corpo, linhas, {
          id: "lista-marcas",
          rotuloBusca: "Buscar marca",
          cabecalho: `<tr><th scope="col">Marca</th><th scope="col" class="num">Quantidade</th><th scope="col" class="num">% da frota</th><th scope="col" class="num">vs. Brasil</th></tr>`,
          ordens: [
            { chave: "qtd", rotulo: "Quantidade" },
            { chave: "nome", rotulo: "Nome (A–Z)", crescente: true },
            { chave: "razao", rotulo: "Mais comum que no Brasil" },
          ],
          ...(linhas.some((l) => l.grupo)
            ? {
                filtroGrupo: {
                  rotulo: "Exclusivas",
                  todos: "Todas as marcas",
                },
              }
            : {}),
        });
      } else {
        const linhas = linhasModelos(c.indice, c.cidade, totalCidade);
        montarLista(corpo, linhas, {
          id: "lista-modelos",
          rotuloBusca: "Buscar modelo ou marca",
          cabecalho: `<tr><th scope="col">Modelo</th><th scope="col" class="num">Quantidade</th><th scope="col" class="num">% da frota</th><th scope="col" class="num">Idade média</th><th scope="col" class="num">vs. Brasil</th></tr>`,
          ordens: [
            { chave: "qtd", rotulo: "Quantidade" },
            { chave: "nome", rotulo: "Nome (A–Z)", crescente: true },
            { chave: "idade", rotulo: "Mais velhos" },
            { chave: "razao", rotulo: "Mais comum que no Brasil" },
          ],
          ...(linhas.some((l) => l.grupo)
            ? {
                filtroGrupo: {
                  rotulo: "Exclusivas",
                  todos: "Todos os modelos",
                },
              }
            : {}),
        });
      }
    });
  }
}

/** Carrega os arquivos e preenche o placeholder, se ele ainda estiver na página. */
export async function preencherMarcasModelos(
  raiz: HTMLElement,
  dados: Dados,
  codigo: string,
): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(
    `.mm-cidade[data-mm-codigo="${codigo}"]`,
  );
  if (!el) return;
  const m = dados.municipios[codigo]!;
  try {
    const indice = await carregarIndice();
    const [cidade, uf] = await Promise.all([
      carregarMunicipioMM(indice, m.uf, codigo),
      carregarUfMM(indice, m.uf),
    ]);
    if (!el.isConnected) return;
    if (!cidade || !cidade.modelos.length) {
      el.innerHTML = `<section class="secao"><h3>Marcas e modelos</h3><p>Sem dados de marca/modelo para este município.</p></section>`;
      el.removeAttribute("aria-busy");
      return;
    }
    const anoRef = Number(indice.mes.slice(0, 4));
    const c: Ctx = {
      dados,
      codigo,
      indice,
      cidade,
      uf,
      populacao: m.populacao,
      anoRef,
    };
    const totalCidade = soma(cidade.modelos);
    const porMarcaCidade = somarPorMarca(cidade.modelos, indice);
    const resumo = resumirAnos(cidade.anos, anoRef);
    const resumoUf = resumirAnos(uf.anos, anoRef);
    const resumoBr = resumirAnos(indice.anos, anoRef);
    el.innerHTML =
      secaoResumo(c, totalCidade, porMarcaCidade, resumo, resumoBr) +
      secaoMarcas(c, totalCidade, porMarcaCidade) +
      secaoExclusivosLugar(indice, porMarcaCidade) +
      secaoModelos(c, totalCidade) +
      secaoIdade(c, resumo, resumoUf, resumoBr) +
      notaFonte(c, totalCidade);
    el.removeAttribute("aria-busy");
    ligarListas(el, c, totalCidade, porMarcaCidade);
    void aplicarFotos(el);
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = `<section class="secao"><h3>Marcas e modelos</h3><p>Não foi possível carregar marcas e modelos. Tente recarregar a página.</p></section>`;
      el.removeAttribute("aria-busy");
    }
  }
}
