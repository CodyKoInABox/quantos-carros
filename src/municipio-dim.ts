/** Seções de combustível, cor, potência, espécie, eixos, restrição e ano na página da cidade. */

import "./municipio-detalhes-ux-moderno.css";
import type { Dados } from "./dados";
import { baixarCsv } from "./csv";
import {
  formatarContagem,
  formatarData,
  formatarInteiro,
  formatarMes,
} from "./format";
import { ligarErroRede, markupSecaoErroRede } from "./erro-rede";
import { esc } from "./html";
import {
  carregarMetaDim,
  carregarNacionalDim,
  carregarUfDim,
  csvPerfilFrota,
  decodificarDimensoes,
  linhasPerfilFrotaCsv,
  nomeArquivoCsvPerfilFrota,
  participacao,
  razaoParticipacao,
  resumirAnosDim,
  soma,
  textoRazao,
} from "./dim";
import type { DimensoesMunicipio, MetaDim, NacionalDim } from "./dim";
import {
  classesLinhaDim,
  htmlBarraDim,
  htmlCabecalhoExplorar,
  htmlCategoriaDim,
  htmlCelulaExplorarDimensao,
  htmlComDimMais,
  htmlResumoIdadePilulas,
  localPesquisaTerritorio,
  partirDimVisivel,
  resumirIdadeFrota,
  type DimPesquisa,
} from "./dim-visual";
import { pct } from "./municipio-mm";
import type { LocalPesquisa } from "./pesquisa";
import { slugNome } from "./rotas";
import { renderizarSkeletonLista } from "./skeleton";

/**
 * Nota metodológica sob `<details>` (divulgação progressiva).
 * `summary` e o corpo HTML interno devem já estar escapados / controlados.
 */
/**
 * Nota sobre veículos sem ano nas porcentagens por década.
 * Concordância real: "1 veículo … fica" / "N veículos … ficam".
 */
export function notaVeiculosSemAnoDim(
  semAnoFabricacao: number,
  semAnoModelo: number,
): string {
  const fab = formatarContagem(semAnoFabricacao, "veículo", "veículos");
  const mod = formatarInteiro(semAnoModelo);
  // Sujeito composto ("X e Y"): plural; singular só quando o total é 1.
  const verbo = semAnoFabricacao + semAnoModelo === 1 ? "fica" : "ficam";
  return `${fab} sem ano de fabricação e ${mod} sem ano do modelo ${verbo} de fora das porcentagens.`;
}

/**
 * Nota sobre tipos de combustível com zero veículos no município.
 * Concordância real: "1 tipo … fica" / "N tipos … ficam".
 */
export function notaTiposCombustivelZerados(zeros: number): string {
  const contagem = formatarContagem(zeros, "tipo", "tipos");
  const verbo = zeros === 1 ? "fica" : "ficam";
  return ` ${contagem} de combustível sem nenhum veículo aqui ${verbo} de fora.`;
}

export function htmlNotaMetodologicaDim(
  summary: string,
  corpoHtml: string,
): string {
  return (
    `<details class="mun-detalhes-mais mun-dim-nota-mais">` +
    `<summary>${esc(summary)}</summary>` +
    `<div class="mun-detalhes-mais-corpo">${corpoHtml}</div>` +
    `</details>`
  );
}

/** Placeholder síncrono: preenchido quando os arquivos das dimensões chegam. */
export function secaoDimensoesPlaceholder(codigo: string): string {
  return (
    `<div class="dim-cidade mun-detalhes-ux" data-dim-codigo="${esc(codigo)}" aria-busy="true">` +
    `<section class="secao"><div class="mm-subcabecalho"><h2 class="mun-titulo-interno">Cor e combustível</h2></div>` +
    renderizarSkeletonLista(5) +
    `</section></div>`
  );
}

function botaoCsvTabela(attr: string): string {
  return `<button type="button" class="cmp-link-cidade rm-csv" ${attr}>Baixar CSV</button>`;
}

/** Placeholder da seção de anos, logo depois da idade da frota. */
export function secaoAnosPlaceholder(codigo: string): string {
  return (
    `<div class="dim-anos mun-detalhes-ux" data-dim-anos="${esc(codigo)}" aria-busy="true">` +
    `<section class="secao"><h2 class="mun-titulo-interno">Ano e potência</h2>` +
    renderizarSkeletonLista(4) +
    `</section></div>`
  );
}

interface Ctx {
  meta: MetaDim;
  codigo: string;
  uf: string;
  cidade: DimensoesMunicipio;
  nacional: NacionalDim;
  /** Frota do município nestes arquivos (soma das cores). */
  total: number;
  totalUf: number;
  totalBr: number;
}

/** Grupos de combustível para um resumo rápido. */
const GRUPOS_COMBUSTIVEL: { nome: string; slugs: string[] }[] = [
  {
    nome: "Flex (álcool/gasolina)",
    slugs: ["alcool-gasolina", "gasolina-alcool-gas-natural"],
  },
  { nome: "Gasolina", slugs: ["gasolina"] },
  { nome: "Diesel", slugs: ["diesel", "diesel-eletrico"] },
  { nome: "Álcool", slugs: ["alcool"] },
  {
    nome: "Elétricos e híbridos",
    slugs: [
      "gasolina-eletrico",
      "eletrico-fonte-externa",
      "gasolina-alcool-eletrico",
      "hibrido-plug-in",
      "hibrido",
      "eletrico",
      "eletrico-fonte-interna",
      "etanol-eletrico",
      "hibrido-gas-natural-veicular",
    ],
  },
  {
    nome: "Com gás natural",
    slugs: [
      "gasolina-gas-natural-veicular",
      "alcool-gas-natural-veicular",
      "gasol-gas-natural-combustivel",
      "gas-metano",
      "gas-natural-veicular",
      "alcool-gas-natural-combustivel",
      "diesel-gas-natural-veicular",
      "gas-natural-liquefeito",
      "diesel-gas-natural-combustivel",
    ],
  },
];

function linkMapaDim(dim: string, slug: string): string {
  const p = new URLSearchParams();
  p.set("dim", dim);
  p.set("valor", slug);
  return `${window.location.pathname}?${p.toString()}`;
}

function barra(v: number, max: number): string {
  return htmlBarraDim(max > 0 ? (v / max) * 100 : 0);
}

function localMun(c: Ctx): LocalPesquisa {
  return localPesquisaTerritorio({ tipo: "municipio", codigo: c.codigo });
}

function explorar(
  c: Ctx,
  dim: DimPesquisa,
  slug: string,
  rotulo: string,
): string {
  const nomeDim = c.meta.dimensoes[dim]?.nome ?? dim;
  return htmlCelulaExplorarDimensao(localMun(c), dim, slug, nomeDim, rotulo);
}

interface LinhaDim {
  slug: string;
  rotulo: string;
  qtd: number;
}

function linhasDe(
  c: Ctx,
  dim: string,
  lugar: DimensoesMunicipio = c.cidade,
): LinhaDim[] {
  const cats = c.meta.dimensoes[dim]?.categorias ?? [];
  const vals = lugar.categorias[dim];
  return cats.map((k) => ({
    slug: k.slug,
    rotulo: k.rotulo,
    qtd: vals?.get(k.slug) ?? 0,
  }));
}

function totaisRef(c: Ctx, dim: string) {
  const uf = c.nacional.ufs[c.uf]?.[dim] ?? [];
  const br = c.nacional.brasil[dim] ?? [];
  const cats = c.meta.dimensoes[dim]?.categorias ?? [];
  const idx = new Map(cats.map((k, i) => [k.slug, i]));
  // Restrição: um veículo pode ter mais de uma, então a base é a frota (soma das cores).
  const frota = dim === "restricao";
  return {
    uf: (slug: string) => uf[idx.get(slug) ?? -1] ?? 0,
    br: (slug: string) => br[idx.get(slug) ?? -1] ?? 0,
    totalUf: frota ? c.totalUf : soma(uf),
    totalBr: frota ? c.totalBr : soma(br),
  };
}

interface OpcoesTabela {
  /** Ordena pela quantidade (padrão) ou mantém a ordem das categorias. */
  ordenar?: boolean;
  /** Mostra bolinha de cor. */
  cores?: boolean;
  /** Link "Ver no mapa" por categoria. */
  mapa?: boolean;
  /** Denominador das porcentagens (padrão: total da frota de cada lugar). */
  totalCidade?: number;
  /** Destaca uma categoria. */
  destaque?: string;
  /** Esconde categorias com zero na cidade. */
  esconderZeros?: boolean;
  /** Categorias que não aparecem. */
  omitir?: string[];
}

const DIM_PESQUISA = new Set<string>([
  "cor",
  "combustivel",
  "potencia",
  "especie",
  "eixos",
  "restricao",
]);

function tabelaDim(c: Ctx, dim: string, op: OpcoesTabela = {}): string {
  const ref = totaisRef(c, dim);
  let itens = linhasDe(c, dim);
  if (op.esconderZeros !== false) itens = itens.filter((i) => i.qtd > 0);
  if (op.omitir) itens = itens.filter((i) => !op.omitir!.includes(i.slug));
  if (op.ordenar !== false) itens = [...itens].sort((a, b) => b.qtd - a.qtd);
  const totalC = op.totalCidade ?? c.total;
  const max = Math.max(1, ...itens.map((i) => i.qtd));
  const nomeDim = c.meta.dimensoes[dim]?.nome ?? dim;
  const montar = (recorte: LinhaDim[], principal: boolean): string => {
    const linhas = recorte
      .map((i, idx) => {
        const r = razaoParticipacao(i.qtd, totalC, ref.br(i.slug), ref.totalBr);
        const cls = classesLinhaDim({
          destaque: i.slug === op.destaque,
          topo: principal && idx === 0 && op.ordenar !== false,
        });
        return (
          `<tr${cls}><th scope="row">` +
          htmlCategoriaDim(i.rotulo, op.cores ? { amostraSlug: i.slug } : {}) +
          `</th>` +
          `<td class="num">${formatarInteiro(i.qtd)}</td>` +
          `<td class="num" data-rotulo="% da frota">${pct(i.qtd, totalC)}</td>` +
          `<td class="num" data-rotulo="Estado (${esc(c.uf)})">${pct(ref.uf(i.slug), ref.totalUf)}</td>` +
          `<td class="num" data-rotulo="Brasil">${pct(ref.br(i.slug), ref.totalBr)}</td>` +
          `<td class="num" data-rotulo="vs. Brasil">${textoRazao(r)}</td>` +
          barra(i.qtd, max) +
          (op.mapa
            ? `<td class="mapa-celula">${i.qtd > 0 ? `<a href="${esc(linkMapaDim(dim, i.slug))}">Ver no mapa<span class="sr-only">: ${esc(nomeDim)} ${esc(i.rotulo)}</span></a>` : ""}</td>`
            : "") +
          (DIM_PESQUISA.has(dim) && i.qtd > 0
            ? explorar(c, dim as DimPesquisa, i.slug, i.rotulo)
            : DIM_PESQUISA.has(dim)
              ? `<td class="dim-explorar-celula"></td>`
              : "") +
          `</tr>`
        );
      })
      .join("");
    return (
      `<div class="tabela-rolagem"><table class="tabela tabela-cartoes tabela-dim">` +
      `<thead><tr><th scope="col">${esc(nomeDim)}</th><th scope="col" class="num">Quantidade</th>` +
      `<th scope="col" class="num">% da frota</th><th scope="col" class="num">Estado (${esc(c.uf)})</th>` +
      `<th scope="col" class="num">Brasil</th><th scope="col" class="num">vs. Brasil</th>` +
      `<th scope="col"><span class="sr-only">Gráfico</span></th>` +
      (op.mapa
        ? `<th scope="col"><span class="sr-only">Mapa</span></th>`
        : "") +
      (DIM_PESQUISA.has(dim) ? htmlCabecalhoExplorar() : "") +
      `</tr></thead><tbody>${linhas}</tbody></table></div>`
    );
  };
  // Ordem original (potência/eixos): escala contínua — sem partir no meio.
  // Ranking por quantidade: cauda longa sob <details> "Ver todos".
  const { visiveis, resto } =
    op.ordenar === false
      ? { visiveis: itens, resto: [] as LinhaDim[] }
      : partirDimVisivel(itens);
  return htmlComDimMais(
    montar(visiveis, true),
    resto.length > 0 ? montar(resto, false) : null,
    `Ver todos (${formatarInteiro(itens.length)})`,
  );
}

function top(itens: LinhaDim[], excluir: string[] = []): LinhaDim | undefined {
  return itens
    .filter((i) => !excluir.includes(i.slug))
    .reduce<LinhaDim | undefined>(
      (a, b) => (!a || b.qtd > a.qtd ? b : a),
      undefined,
    );
}

function secaoCombustivel(c: Ctx): string {
  const itens = linhasDe(c, "combustivel");
  const principal = top(itens, ["sem-informacao", "nao-identificado"]);
  const grupos = GRUPOS_COMBUSTIVEL.map((g) => ({
    nome: g.nome,
    qtd: soma(g.slugs.map((s) => itens.find((i) => i.slug === s)?.qtd ?? 0)),
  }));
  const resumo = grupos
    .map(
      (g) =>
        `<div><dt>${esc(g.nome)}</dt><dd>${pct(g.qtd, c.total)}<span class="sub">${formatarInteiro(g.qtd)} veículos</span></dd></div>`,
    )
    .join("");
  const zeros = itens.filter((i) => i.qtd === 0).length;
  return (
    `<section class="secao"><div class="mm-subcabecalho"><h2 class="mun-titulo-interno">Cor e combustível</h2>${botaoCsvTabela("data-mun-perfil-csv")}</div>` +
    `<p class="nota">Combustível, cor, potência, espécie, eixos e restrições da frota local.</p>` +
    `<h3 class="subsecao">Combustível</h3>` +
    (principal
      ? `<p>O combustível mais comum é <strong>${esc(principal.rotulo)}</strong>, com ${pct(principal.qtd, c.total)} da frota.</p>`
      : "") +
    `<dl class="resumo resumo-4 resumo-grupos">${resumo}</dl>` +
    `<div class="dim-tabela">${tabelaDim(c, "combustivel", { mapa: true })}</div>` +
    htmlNotaMetodologicaDim(
      "Como o combustível é contado",
      `<p class="nota">Cada veículo conta uma vez, pelo combustível registrado. "Flex + GNV" e outros combinados aparecem separados.` +
        (zeros > 0 ? notaTiposCombustivelZerados(zeros) : "") +
        ` Os grupos acima juntam os tipos parecidos; "Elétricos e híbridos" junta os tipos com parte elétrica, "Diesel" inclui diesel/elétrico e "Com gás natural" não inclui o flex + GNV. O CSV do perfil inclui combustível, cor, idade, potência, espécie, eixos e restrições.</p>`,
    ) +
    `</section>`
  );
}

function secaoCor(c: Ctx): string {
  const itens = linhasDe(c, "cor");
  const principal = top(itens, ["sem-informacao", "nao-identificado"]);
  const ref = totaisRef(c, "cor");
  const brTop = top(
    (c.meta.dimensoes.cor?.categorias ?? []).map((k) => ({
      ...k,
      qtd: ref.br(k.slug),
    })),
    ["sem-informacao", "nao-identificado"],
  );
  return (
    `<section id="mun-cores" class="secao mun-secao-alvo"><h3>Cor da frota</h3>` +
    (principal
      ? `<p>A cor mais comum aqui é <strong>${esc(principal.rotulo.toLowerCase())}</strong> (${pct(principal.qtd, c.total)}).` +
        (brTop && brTop.slug !== principal.slug
          ? ` No Brasil, a mais comum é ${esc(brTop.rotulo.toLowerCase())}.`
          : "") +
        `</p>`
      : "") +
    tabelaDim(c, "cor", { cores: true, mapa: true }) +
    `</section>`
  );
}

function secaoPotencia(c: Ctx): string {
  const itens = linhasDe(c, "potencia");
  const naoInf = itens.find((i) => i.slug === "nao-informada")?.qtd ?? 0;
  const informados = c.total - naoInf;
  const comum = top(itens, ["nao-informada"]);
  // Barra de distribuição empilhada das faixas informadas.
  const coresFaixa = [
    "#deebf7",
    "#c6dbef",
    "#9ecae1",
    "#6baed6",
    "#4292c6",
    "#2171b5",
    "#08519c",
    "#08306b",
    "#041e42",
    "#020f21",
  ];
  const faixas = itens.filter((i) => i.slug !== "nao-informada");
  const partes = faixas
    .map((f, i) => {
      const p = participacao(f.qtd, informados) ?? 0;
      return `<span class="dist-parte" style="width:${(p * 100).toFixed(2)}%;background:${coresFaixa[i]}" title="${esc(f.rotulo)}: ${pct(f.qtd, informados)}"></span>`;
    })
    .join("");
  const legenda = faixas
    .map(
      (f, i) =>
        `<li><span class="amostra-cor" style="background:${coresFaixa[i]}" aria-hidden="true"></span>${esc(f.rotulo)}: ${pct(f.qtd, informados)}</li>`,
    )
    .join("");
  // Barra empilhada = sinal principal; legenda longa sob demanda.
  const htmlLegenda =
    faixas.length > 0
      ? htmlComDimMais(
          "",
          `<ul class="dist-legenda">${legenda}</ul>`,
          `Ver faixas de potência (${formatarInteiro(faixas.length)})`,
          "dim-legenda-mais",
        )
      : "";
  return (
    `<section class="secao"><h3>Potência</h3>` +
    (comum
      ? `<p>Entre os veículos com potência informada, a faixa mais comum é <strong>${esc(comum.rotulo)}</strong>. ` +
        `A potência não foi informada para <strong>${pct(naoInf, c.total)}</strong> da frota (${formatarInteiro(naoInf)} veículos).</p>`
      : "") +
    `<div class="dist" role="img" aria-label="Distribuição da potência entre os veículos com potência informada">${partes}</div>` +
    htmlLegenda +
    tabelaDim(c, "potencia", {
      ordenar: false,
      mapa: true,
      destaque: "nao-informada",
      esconderZeros: false,
    }) +
    htmlNotaMetodologicaDim(
      "Como a potência é medida",
      `<p class="nota">Potência em cv (cavalos-vapor). A barra e a legenda acima consideram só os veículos com potência informada; a tabela usa a frota toda.</p>`,
    ) +
    `</section>`
  );
}

function secaoEspecieEixosRestricao(c: Ctx): string {
  const nota = c.meta.notas.restricao ?? "";
  const restr = linhasDe(c, "restricao").filter(
    (i) => i.slug !== "sem-restricao",
  );
  const registros = soma(restr.map((i) => i.qtd));
  const principal = top(restr);
  const alien = restr.find((i) => i.slug === "alienacao-fiduciaria")?.qtd ?? 0;
  return (
    `<details class="dim-frota-secundarias">` +
    `<summary>Espécie, eixos e restrições</summary>` +
    `<div class="dim-frota-secundarias-corpo">` +
    `<h4 class="subsecao">Espécie</h4>` +
    tabelaDim(c, "especie", { mapa: true }) +
    `<h4 class="subsecao">Eixos</h4>` +
    tabelaDim(c, "eixos", { ordenar: false, mapa: true }) +
    `<h4 class="subsecao">Restrições</h4>` +
    `<p>Há <strong>${formatarInteiro(registros)}</strong> restrições registradas para uma frota de ${formatarInteiro(c.total)} veículos` +
    (principal && principal.qtd > 0
      ? `. A mais comum é <strong>${esc(principal.rotulo.toLowerCase())}</strong>` +
        (principal.slug !== "alienacao-fiduciaria" && alien > 0
          ? `; a alienação fiduciária (em geral, veículo financiado) aparece em ${pct(alien, c.total)} da frota.`
          : `, em ${pct(principal.qtd, c.total)} da frota.`)
      : ".") +
    `</p>` +
    tabelaDim(c, "restricao", { mapa: true, omitir: ["sem-restricao"] }) +
    htmlNotaMetodologicaDim(
      "Como as restrições são contadas",
      `<p class="nota">Neste arquivo, a linha "Sem restrição" aparece para quase todos os veículos, mesmo os que têm alguma restrição, por isso ela não é mostrada. ${esc(nota)} Por isso as porcentagens usam a frota como base e podem somar mais de 100%.</p>`,
    ) +
    `</div></details>`
  );
}

function decada(ano: number): string {
  if (ano < 1980) return "antes de 1980";
  return `${Math.floor(ano / 10) * 10}–${Math.floor(ano / 10) * 10 + 9}`;
}

function secaoAnos(c: Ctx): string {
  const fab = c.cidade.anos.ano_fabricacao;
  const mod = c.cidade.anos.ano_modelo;
  if (!fab || !mod) return "";
  const rf = resumirAnosDim(fab);
  const rm = resumirAnosDim(mod);
  const grupos = new Map<string, [number, number]>();
  const ordem: string[] = [];
  const juntar = (anos: Map<number, number>, k: 0 | 1) => {
    for (const [ano, q] of anos) {
      if (ano <= 0) continue;
      const d = decada(ano);
      if (!grupos.has(d)) {
        grupos.set(d, [0, 0]);
        ordem.push(d);
      }
      grupos.get(d)![k] += q;
    }
  };
  juntar(fab, 0);
  juntar(mod, 1);
  ordem.sort((a, b) => {
    const v = (s: string) =>
      s.startsWith("antes") ? 0 : Number(s.slice(0, 4));
    return v(a) - v(b);
  });
  const max = Math.max(
    1,
    ...[...grupos.values()].map(([a, b]) => Math.max(a, b)),
  );
  const linhas = ordem
    .map((d) => {
      const [a, b] = grupos.get(d)!;
      return (
        `<tr><th scope="row">${esc(d)}</th>` +
        `<td class="num">${formatarInteiro(a)}</td><td class="num" data-rotulo="% fabricação">${pct(a, rf.total)}</td>` +
        `<td class="num" data-rotulo="Ano do modelo">${formatarInteiro(b)}</td><td class="num" data-rotulo="% modelo">${pct(b, rm.total)}</td>` +
        barra(a, max) +
        `</tr>`
      );
    })
    .join("");
  const anoRef = Number(c.meta.mes.slice(0, 4));
  const idade = resumirIdadeFrota(fab, anoRef);
  return (
    `<section class="secao"><h2 class="mun-titulo-interno">Ano e potência</h2>` +
    `<p class="nota">Distribuição por ano de fabricação e ano do modelo.</p>` +
    `<p>O ano do modelo é o ano que o fabricante atribui ao veículo e costuma ser igual ou um ano depois do ano de fabricação. ` +
    `Aqui, o ano de fabricação mais comum é <strong>${rf.anoMaisComum ?? "–"}</strong> e o ano do modelo mais comum é <strong>${rm.anoMaisComum ?? "–"}</strong>. ` +
    `Metade da frota foi fabricada até <strong>${rf.mediana ?? "–"}</strong> e tem ano do modelo até <strong>${rm.mediana ?? "–"}</strong>.</p>` +
    htmlResumoIdadePilulas(idade) +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes">` +
    `<thead><tr><th scope="col">Período</th><th scope="col" class="num">Ano de fabricação</th><th scope="col" class="num">%</th>` +
    `<th scope="col" class="num">Ano do modelo</th><th scope="col" class="num">%</th><th scope="col"><span class="sr-only">Gráfico</span></th></tr></thead>` +
    `<tbody>${linhas}</tbody></table></div>` +
    htmlNotaMetodologicaDim(
      "Fonte dos anos e o que fica de fora",
      `<p class="nota">Por década, pela SENATRAN. A seção "Idade da frota", acima, usa o ano de fabricação do arquivo de marca/modelo (RENAVAM). ` +
        `${notaVeiculosSemAnoDim(rf.semAno, rm.semAno)}</p>`,
    ) +
    `</section>`
  );
}

function notaFonte(c: Ctx): string {
  const links = Object.entries(c.meta.fontes)
    .map(([k, f]) => {
      const nome =
        {
          cor: "cor",
          combustivel: "combustível",
          potencia: "potência",
          ano: "ano",
          especie: "espécie/eixos",
          restricao: "restrição",
        }[k] ?? k;
      return `<a href="${esc(f.url)}" rel="noopener">${esc(nome)}</a>`;
    })
    .join(", ");
  const mod = Object.values(c.meta.fontes)[0]?.modificado;
  return htmlNotaMetodologicaDim(
    "Fontes SENATRAN deste perfil",
    `<p class="nota mm-fonte">Combustível, cor, potência, espécie, eixos, restrição e anos: SENATRAN – frota por UF e município (${links}), ` +
      `${esc(formatarMes(c.meta.mes))}${mod ? `, modificado em ${formatarData(mod)}` : ""}. ` +
      `Estes arquivos somam ${formatarInteiro(c.total)} veículos aqui${esc(c.meta.notas.sem_municipio ? "; " + c.meta.notas.sem_municipio.charAt(0).toLowerCase() + c.meta.notas.sem_municipio.slice(1) : "")}</p>`,
  );
}

/** Carrega os arquivos e preenche os placeholders, se ainda estiverem na página. */
export async function preencherDimensoes(
  raiz: HTMLElement,
  dados: Dados,
  codigo: string,
): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(
    `.dim-cidade[data-dim-codigo="${codigo}"]`,
  );
  const elAnos = raiz.querySelector<HTMLElement>(
    `.dim-anos[data-dim-anos="${codigo}"]`,
  );
  if (!el && !elAnos) return;
  const m = dados.municipios[codigo];
  if (!m) return;
  const falha = (e: HTMLElement | null, titulo: string) => {
    if (e?.isConnected) {
      e.innerHTML = markupSecaoErroRede(titulo);
      e.removeAttribute("aria-busy");
      ligarErroRede(e, () => void preencherDimensoes(raiz, dados, codigo));
    }
  };
  try {
    const [meta, nacional, ufArq] = await Promise.all([
      carregarMetaDim(),
      carregarNacionalDim(),
      carregarUfDim(m.uf),
    ]);
    const cidade = decodificarDimensoes(meta, ufArq.municipios[codigo]);
    if (el && !el.isConnected) return;
    if (!cidade) {
      for (const [e, t] of [
        [el, "Cor e combustível"],
        [elAnos, "Ano e potência"],
      ] as const) {
        if (e?.isConnected) {
          e.innerHTML = `<section class="secao"><h2>${t}</h2><p>Sem dados para este município.</p></section>`;
          e.removeAttribute("aria-busy");
        }
      }
      return;
    }
    const c: Ctx = {
      meta,
      codigo,
      uf: m.uf,
      cidade,
      nacional,
      total: soma(cidade.categorias.cor?.values() ?? []),
      totalUf: soma(nacional.ufs[m.uf]?.cor ?? []),
      totalBr: soma(nacional.brasil.cor ?? []),
    };
    if (el?.isConnected) {
      el.innerHTML =
        secaoCombustivel(c) +
        secaoCor(c) +
        secaoPotencia(c) +
        secaoEspecieEixosRestricao(c) +
        notaFonte(c);
      el.removeAttribute("aria-busy");
      el.querySelector("[data-mun-perfil-csv]")?.addEventListener(
        "click",
        () => {
          baixarCsv(
            nomeArquivoCsvPerfilFrota({
              tipo: "municipio",
              slug: slugNome(m.nome),
              uf: m.uf,
            }),
            csvPerfilFrota(
              linhasPerfilFrotaCsv(meta, cidade, { frotaTotal: c.total }),
            ),
          );
        },
      );
    }
    if (elAnos?.isConnected) {
      elAnos.innerHTML = secaoAnos(c);
      elAnos.removeAttribute("aria-busy");
    }
  } catch (erro) {
    console.error(erro);
    falha(el, "Cor e combustível");
    falha(elAnos, "Ano e potência");
  }
}
