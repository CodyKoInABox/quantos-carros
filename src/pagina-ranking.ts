/** Rankings de marcas e modelos: Brasil (#/ranking) e cada UF (#/ranking/sp). */

import "./ranking-moderno.css";
import "./rankings-acoes-mobile-moderno.css";
import "./rankings-tabela-moderno.css";

import type { Dados } from "./dados";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { ligarErroRede, markupErroRede, mostrarErroRede } from "./erro-rede";
import { esc } from "./html";
import { montarLista } from "./lista";
import type { LinhaLista } from "./lista";
import {
  carregarIndice,
  carregarUfMM,
  razaoParticipacao,
  resumirAnos,
  somarPorMarca,
  textoRazao,
} from "./mm";
import type { FrotaLugarMM, IndiceMM } from "./mm";
import { aplicarFotos, chaveModelo } from "./fotos";
import { anos, pct } from "./municipio-mm";
import { botaoCopiarLink } from "./copiar-link";
import { botaoCopiarResumo, conectarCopiarResumo } from "./copiar-resumo";
import { resumoTextoRanking } from "./copiar-resumo-paginas";
import { botaoImprimir } from "./imprimir";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import { limparCacheCartaoRanking } from "./cartao-ranking-dados";
import { htmlTerritorioNaoEncontrado } from "./estado-vazio";
import { renderizarSkeletonPagina } from "./skeleton";
import { tituloDocumentRankingMm } from "./seo-meta";
import {
  HASH_DESTAQUES,
  hashEstado,
  hashMarca,
  hashModelo,
  hashRanking,
  hashRegiao,
} from "./rotas";
import { REGIOES } from "./regiao-estado";
import {
  htmlMaisAcoesRanking,
  htmlOrientacaoRankingHub,
  htmlTopoRanking,
  ligarMaisAcoesNaPagina,
} from "./ranking-chrome";
import {
  hashRankingMM,
  lerEstadoRankingMM,
  linkCompararTopMM,
} from "./ranking-mm";
import type { ItemRankingMM } from "./ranking-mm";
import {
  htmlItensSecundariosCatalogoMM,
  hrefPesquisaCatalogoMM,
  kpisCatalogoMM,
  textoSubtituloCatalogoMM,
} from "./ranking-mm-ux";
import { lerComModeloDoHash } from "./dados-mm";

let renderAtual = 0;
let incluirOutros = false;
/** Caminho do último desenho, para não rolar ao topo quando só os filtros do ranking mudam. */
let ultimoCaminho: string | null = null;
/** Texto do explorador MM (preenchido por `ranking-mm-vista`); null na visão geral. */
let obterResumoExploradorMM: (() => string | null) | null = null;

interface Linha {
  id: number;
  qtd: number;
}

interface Ctx {
  dados: Dados;
  indice: IndiceMM;
  uf: string | null;
  marcas: Linha[];
  modelos: Linha[];
  total: number;
  populacao: number;
  lugar: FrotaLugarMM | null;
}

function porMil(qtd: number, pop: number): string {
  return pop > 0 ? formatarPorMil((qtd / pop) * 1000) : "–";
}

function barra(v: number, max: number): string {
  return `<td class="barra-celula"><span class="barra" style="width:${max > 0 ? ((v / max) * 100).toFixed(1) : 0}%"></span></td>`;
}

function nomeLugar(c: Pick<Ctx, "dados" | "uf">): string {
  return c.uf ? `${c.dados.meta.ufs[c.uf] ?? c.uf} (${c.uf})` : "Brasil";
}

function linkMarca(ind: IndiceMM, id: number): string {
  const m = ind.marcas[id]!;
  const tag =
    m.grupo === "reboque"
      ? ' <span class="tag">reboques</span>'
      : m.grupo === "maquina"
        ? ' <span class="tag">máquinas</span>'
        : "";
  return `<a class="rm-link" href="${hashMarca(m.slug)}">${esc(m.nome)}</a>${tag}`;
}

function linkModelo(ind: IndiceMM, id: number): string {
  const m = ind.modelos[id]!;
  const marca = ind.marcas[m.marca]!;
  return `<a class="rm-link" href="${hashModelo(marca.slug, m.slug)}">${esc(`${marca.nome} ${m.nome}`)}</a>`;
}

/** Link do modelo com espaço para a miniatura da foto (só nas tabelas de modelos). */
function linkModeloComFoto(ind: IndiceMM, id: number): string {
  return `<span data-foto-mini="${chaveModelo(ind, id)}"></span>${linkModelo(ind, id)}`;
}

function visivel(ind: IndiceMM, tipo: "marca" | "modelo", id: number): boolean {
  if (incluirOutros) return true;
  const g = tipo === "marca" ? ind.marcas[id]!.grupo : ind.modelos[id]!.grupo;
  return g === "veiculo";
}

function colunas(c: Ctx, tipo: "marca" | "modelo"): string {
  return (
    `<tr><th scope="col">${tipo === "marca" ? "Marca" : "Modelo"}</th><th scope="col" class="num">Quantidade</th>` +
    `<th scope="col" class="num">% da frota</th><th scope="col" class="num">Por 1.000 hab.</th>` +
    (c.uf ? `<th scope="col" class="num">vs. Brasil</th>` : "")
  );
}

function linhaHtml(
  c: Ctx,
  tipo: "marca" | "modelo",
  l: Linha,
  pos: number | null,
  max: number | null,
): string {
  const ind = c.indice;
  const totalBr = ind.fonte.total_municipios;
  const ref =
    tipo === "marca" ? ind.marcas[l.id]!.total : ind.modelos[l.id]!.total;
  return (
    `<tr><th scope="row">${pos ? `${pos}. ` : ""}${tipo === "marca" ? linkMarca(ind, l.id) : linkModeloComFoto(ind, l.id)}</th>` +
    `<td class="num">${formatarInteiro(l.qtd)}</td>` +
    `<td class="num" data-rotulo="% da frota">${pct(l.qtd, c.total)}</td>` +
    `<td class="num" data-rotulo="Por 1.000 hab.">${porMil(l.qtd, c.populacao)}</td>` +
    (c.uf
      ? `<td class="num" data-rotulo="vs. Brasil">${textoRazao(razaoParticipacao(l.qtd, c.total, ref, totalBr))}</td>`
      : "") +
    (max !== null ? barra(l.qtd, max) : "") +
    `</tr>`
  );
}

function secaoTop(c: Ctx, tipo: "marca" | "modelo", n: number): string {
  const lista = (tipo === "marca" ? c.marcas : c.modelos).filter((l) =>
    visivel(c.indice, tipo, l.id),
  );
  const top = lista.slice(0, n);
  const max = top[0]?.qtd ?? 0;
  const titulo =
    tipo === "marca" ? "Marcas mais comuns" : "Modelos mais comuns";
  const cmp = linkCompararTopMM(c.indice, tipo, top);
  const rotuloCmp = cmp
    ? `Comparar top ${cmp.n} ${tipo === "marca" ? "marcas" : "modelos"}`
    : "";
  return (
    `<section class="secao"><div class="mm-subcabecalho"><h3>${titulo}</h3>` +
    (cmp
      ? `<a class="cmp-link-cidade" href="${esc(cmp.href)}">${esc(rotuloCmp)}</a>`
      : "") +
    `</div>` +
    `<div class="tabela-rolagem"><table class="tabela tabela-cartoes"><thead>${colunas(c, tipo)}<th scope="col"><span class="sr-only">Gráfico</span></th></tr></thead><tbody>` +
    top.map((l, i) => linhaHtml(c, tipo, l, i + 1, max)).join("") +
    `</tbody></table></div>` +
    (lista.length > n
      ? `<details class="lista-completa" data-lista="${tipo}"><summary>Ver ${tipo === "marca" ? "todas as" : "todos os"} ${formatarInteiro(lista.length)} ${tipo === "marca" ? "marcas" : "modelos"}</summary><div class="lista-corpo"></div></details>`
      : "") +
    `</section>`
  );
}

/** Insight do top 10 — vai para as notas recolhidas (não compete com a tabela). */
function textoTop10Frota(c: Ctx): string {
  const modelos = c.modelos.filter((l) => visivel(c.indice, "modelo", l.id));
  const top10 = modelos.slice(0, 10).reduce((a, l) => a + l.qtd, 0);
  return `Os 10 modelos mais comuns somam ${pct(top10, c.total)} da frota.`;
}

/** Fileira única de 4 KPIs (Veículos · Marca líder · Modelo líder · Idade média). */
function secaoResumo(c: Ctx): string {
  const marcas = c.marcas.filter((l) => visivel(c.indice, "marca", l.id));
  const modelos = c.modelos.filter((l) => visivel(c.indice, "modelo", l.id));
  const m0 = marcas[0];
  const mo0 = modelos[0];
  const anoRef = Number(c.indice.mes.slice(0, 4));
  const r = resumirAnos(c.lugar ? c.lugar.anos : c.indice.anos, anoRef);
  const br = resumirAnos(c.indice.anos, anoRef);
  const itens: [string, string, string][] = [
    [
      "Veículos",
      formatarInteiro(c.total),
      `${porMil(c.total, c.populacao)} por 1.000 hab.`,
    ],
    [
      "Marca líder",
      m0 ? linkMarca(c.indice, m0.id) : "–",
      m0 ? `${pct(m0.qtd, c.total)} da frota` : "",
    ],
    [
      "Modelo líder",
      mo0 ? linkModelo(c.indice, mo0.id) : "–",
      mo0 ? `${pct(mo0.qtd, c.total)} da frota` : "",
    ],
    [
      "Idade média",
      anos(r.idadeMedia),
      c.uf
        ? `Brasil: ${anos(br.idadeMedia)}`
        : `${pct(r.mais20, 1)} com mais de 20 anos`,
    ],
  ];
  return (
    `<dl class="resumo resumo-4 rm-kpis" aria-label="Resumo do ranking">` +
    itens
      .map(
        ([dt, dd, sub]) =>
          `<div><dt>${dt}</dt><dd>${dd}<span class="sub">${sub}</span></dd></div>`,
      )
      .join("") +
    `</dl>`
  );
}

/** Links para as páginas das regiões e dos estados (só no ranking do Brasil). */
function linksRegioes(): string {
  return (
    `<details class="lug-lista-lugares"><summary>Páginas dos estados e das regiões</summary>` +
    REGIOES.map(
      (r) =>
        `<div class="lug-pilulas"><a class="lug-pilula lug-pilula-regiao" href="${esc(hashRegiao(r.slug))}">Região ${esc(r.nome)}</a>` +
        r.ufs
          .map(
            (u) =>
              `<a class="lug-pilula" href="${esc(hashEstado(u))}">${esc(u)}</a>`,
          )
          .join("") +
        `</div>`,
    ).join("") +
    `</details>`
  );
}

function seletor(c: Ctx): string {
  const ufs = Object.entries(c.dados.meta.ufs).sort((a, b) =>
    a[1].localeCompare(b[1], "pt-BR"),
  );
  return (
    `<div class="lista-controles ranking-controles">` +
    `<label>Lugar <select id="ranking-uf"><option value="">Brasil</option>` +
    ufs
      .map(
        ([s, n]) =>
          `<option value="${s}"${s === c.uf ? " selected" : ""}>${esc(n)} (${s})</option>`,
      )
      .join("") +
    `</select></label>` +
    `<label><input type="checkbox" id="ranking-outros"${incluirOutros ? " checked" : ""} /> Incluir reboques e máquinas</label>` +
    `</div>`
  );
}

/** Lugar + checkbox numa linha compacta (primário fica no chrome). */
function toolbarLugar(c: Ctx): string {
  return `<div class="rm-toolbar-lugar">${seletor(c)}</div>`;
}

/** Notas e insights fora da primeira dobra (details recolhido). */
function notasCatalogo(c: Ctx): string {
  return (
    `<details class="rm-notas-colunas">` +
    `<summary>Notas sobre as colunas</summary>` +
    `<div class="rm-notas-colunas-corpo">` +
    `<p>${esc(textoTop10Frota(c))}</p>` +
    (incluirOutros
      ? ""
      : `<p>Contagens de marcas e modelos não incluem reboques e máquinas (use a opção acima para incluí-los).</p>`) +
    `<p>"vs. Brasil" compara a participação no estado com a participação no país.</p>` +
    `</div></details>`
  );
}

function secaoPorEstado(c: Ctx): string {
  if (c.uf) return "";
  return (
    `<section class="secao"><h3>Mais comuns em cada estado</h3>` +
    `<details class="lista-completa" data-lista="estados"><summary>Ver marca e modelo líderes de cada estado</summary><div class="lista-corpo"><p class="carregando-mm">Carregando os 27 estados…</p></div></details>` +
    `</section>`
  );
}

async function preencherPorEstado(corpo: HTMLElement, c: Ctx): Promise<void> {
  const ufs = Object.keys(c.dados.meta.ufs).sort();
  try {
    const lugares = await Promise.all(
      ufs.map((u) => carregarUfMM(c.indice, u)),
    );
    const linhas = ufs.map((u, k) => {
      const l = lugares[k]!;
      const total = l.modelos.reduce((a, m) => a + m.qtd, 0);
      const mods = l.modelos
        .filter((m) => visivel(c.indice, "modelo", m.modelo))
        .sort((a, b) => b.qtd - a.qtd);
      const marcas = [...somarPorMarca(l.modelos, c.indice)]
        .filter(([id]) => visivel(c.indice, "marca", id))
        .sort((a, b) => b[1] - a[1]);
      const mo = mods[0];
      const ma = marcas[0];
      return (
        `<tr><th scope="row"><a href="${hashRanking(u)}">${esc(c.dados.meta.ufs[u] ?? u)}</a> <a class="lug-link-estado" href="${hashEstado(u)}" aria-label="Página de ${esc(c.dados.meta.ufs[u] ?? u)}">ver estado</a></th>` +
        `<td data-rotulo="Marca líder">${ma ? `${linkMarca(c.indice, ma[0])} (${pct(ma[1], total)})` : "–"}</td>` +
        `<td data-rotulo="Modelo líder">${mo ? `${linkModelo(c.indice, mo.modelo)} (${pct(mo.qtd, total)})` : "–"}</td></tr>`
      );
    });
    corpo.innerHTML = `<div class="tabela-rolagem"><table class="tabela tabela-cartoes"><thead><tr><th scope="col">Estado</th><th scope="col">Marca líder</th><th scope="col">Modelo líder</th></tr></thead><tbody>${linhas.join("")}</tbody></table></div>`;
  } catch (e) {
    console.error(e);
    corpo.innerHTML = markupErroRede();
    ligarErroRede(corpo, () => void preencherPorEstado(corpo, c));
  }
}

function ligar(container: HTMLElement, c: Ctx, render: () => void): void {
  container
    .querySelector<HTMLSelectElement>("#ranking-uf")
    ?.addEventListener("change", (e) => {
      const uf = (e.target as HTMLSelectElement).value || null;
      const est = lerEstadoRankingMM(window.location.hash);
      if (est.tipo === null) window.location.hash = hashRanking(uf);
      else
        window.location.hash = hashRankingMM(uf, {
          ...est,
          // No estado só existem quantidade e nome (sem detalhes).
          ...(uf &&
          (est.ordenarPor === "idade" ||
            est.ordenarPor === "importados" ||
            est.ordenarPor === "municipios")
            ? { ordenarPor: "qtd" as const, ordem: "desc" as const }
            : {}),
        });
    });
  container
    .querySelector<HTMLInputElement>("#ranking-outros")
    ?.addEventListener("change", (e) => {
      incluirOutros = (e.target as HTMLInputElement).checked;
      render();
    });
  for (const det of container.querySelectorAll<HTMLDetailsElement>(
    "details.lista-completa",
  )) {
    det.addEventListener("toggle", () => {
      if (!det.open || det.dataset.montada) return;
      det.dataset.montada = "1";
      const corpo = det.querySelector<HTMLElement>(".lista-corpo")!;
      const tipo = det.dataset.lista;
      if (tipo === "estados") {
        void preencherPorEstado(corpo, c);
        return;
      }
      const t = tipo === "marca" ? "marca" : "modelo";
      const fonte = (t === "marca" ? c.marcas : c.modelos).filter((l) =>
        visivel(c.indice, t, l.id),
      );
      const linhas: LinhaLista[] = fonte.map((l, i) => {
        const nome =
          t === "marca"
            ? c.indice.marcas[l.id]!.nome
            : `${c.indice.marcas[c.indice.modelos[l.id]!.marca]!.nome} ${c.indice.modelos[l.id]!.nome}`;
        return {
          busca: nome,
          ordem: { qtd: l.qtd, nome, pos: i },
          html: linhaHtml(c, t, l, i + 1, null),
        };
      });
      const ordens = [
        { chave: "qtd", rotulo: "Quantidade" },
        { chave: "nome", rotulo: "Nome (A–Z)", crescente: true },
      ];
      montarLista(corpo, linhas, {
        id: `ranking-${t}`,
        rotuloBusca: t === "marca" ? "Buscar marca" : "Buscar modelo ou marca",
        cabecalho: colunas(c, t) + "</tr>",
        ordens,
      });
    });
  }
}

export async function renderizarRanking(
  container: HTMLElement,
  dados: Dados,
  uf: string | null,
): Promise<void> {
  const id = ++renderAtual;
  // Troca de lugar/opção nesta mesma página redesenha tudo: guarda o controle
  // focado (`#ranking-uf`, `#ranking-outros`) para devolver o foco depois.
  const ativoAntes = container.ownerDocument.activeElement;
  let focoId =
    ativoAntes && container.contains(ativoAntes) ? ativoAntes.id : "";
  /** Overflow único: Abrir na Pesquisa + secundárias (sem botão primário). */
  const maisAcoes = (
    ufAtual: string | null = null,
    hrefPesquisa: string | null = null,
  ) =>
    htmlMaisAcoesRanking({
      idSufixo: "mm",
      itensHtml:
        htmlItensSecundariosCatalogoMM(ufAtual, {
          hrefPesquisa: hrefPesquisa ?? hrefPesquisaCatalogoMM(ufAtual),
        }) +
        `<a class="rm-mais-acoes-item" href="${esc(HASH_DESTAQUES)}">Destaques e recordes</a>` +
        botaoCopiarLink() +
        botaoCopiarResumo() +
        botaoBaixarCartao() +
        botaoImprimir(),
    });
  /** Só "Mais ações" no chrome (Pesquisa recolhida no overflow). */
  const acoesChrome = (
    ufAtual: string | null = null,
    hrefPesquisa: string | null = null,
  ) =>
    `<div class="rm-chrome-acoes rm-acoes-overflow">` +
    maisAcoes(ufAtual, hrefPesquisa) +
    `</div>`;
  const chromeTopo = (
    titulo: string,
    sub?: string,
    ufAtual: string | null = null,
    hrefPesquisa: string | null = null,
  ) =>
    htmlOrientacaoRankingHub() +
    htmlTopoRanking({
      titulo,
      subtitulo: sub,
      maisAcoesHtml: acoesChrome(ufAtual, hrefPesquisa),
    });
  container.innerHTML = `${chromeTopo("Rankings")}${renderizarSkeletonPagina({ kpis: 0, linhas: 10 })}`;
  // Visão geral / carregamento: sem cartão até a tabela explorável montar.
  limparCacheCartaoRanking();
  try {
    const indice = await carregarIndice();
    const sigla = uf?.toUpperCase() ?? null;
    if (sigla && !dados.meta.ufs[sigla]) {
      limparCacheCartaoRanking();
      container.innerHTML = `${chromeTopo("Estado não encontrado")}${htmlTerritorioNaoEncontrado("Estado", sigla)}`;
      return;
    }
    const lugar = sigla ? await carregarUfMM(indice, sigla) : null;
    if (id !== renderAtual) return;
    const municipios = Object.values(dados.municipios).filter(
      (m) => !sigla || m.uf === sigla,
    );
    const populacao = municipios.reduce((a, m) => a + m.populacao, 0);
    let c: Ctx;
    if (lugar) {
      const modelos = lugar.modelos
        .map((m) => ({ id: m.modelo, qtd: m.qtd }))
        .sort((a, b) => b.qtd - a.qtd);
      const marcas = [...somarPorMarca(lugar.modelos, indice)]
        .map(([id, qtd]) => ({ id, qtd }))
        .sort((a, b) => b.qtd - a.qtd);
      c = {
        dados,
        indice,
        uf: sigla,
        marcas,
        modelos,
        total: modelos.reduce((a, m) => a + m.qtd, 0),
        populacao,
        lugar,
      };
    } else {
      c = {
        dados,
        indice,
        uf: null,
        marcas: indice.marcas.map((m) => ({
          id: m.id,
          qtd: m.total,
        })),
        modelos: indice.modelos.map((m) => ({
          id: m.id,
          qtd: m.total,
        })),
        total: indice.fonte.total_municipios,
        populacao,
        lugar: null,
      };
    }
    const estadoMM = lerEstadoRankingMM(window.location.hash);
    const explorando = estadoMM.tipo !== null;
    const comModeloHero =
      estadoMM.comModelo || lerComModeloDoHash(window.location.hash);
    const resumoVisaoGeral = (): string => {
      const marcas = c.marcas
        .filter((l) => visivel(c.indice, "marca", l.id))
        .slice(0, 5);
      const filtros: string[] = [];
      if (c.uf) filtros.push(nomeLugar(c));
      if (incluirOutros) filtros.push("com reboques e máquinas");
      if (comModeloHero) filtros.push('sem "Sem modelo informado"');
      return resumoTextoRanking({
        escopo: "marcas",
        criterio: "Mais comuns (total de veículos)",
        filtros,
        mes: c.indice.mes,
        itens: marcas.map((l) => ({
          nome: c.indice.marcas[l.id]!.nome,
          valor: `${formatarInteiro(l.qtd)} veículos`,
          extra: pct(l.qtd, c.total) + " da frota",
        })),
        url: window.location.href,
      });
    };
    const render = () => {
      // "Incluir reboques e máquinas" redesenha a página: mantém o foco nele.
      const ativo = container.ownerDocument.activeElement;
      if (ativo && container.contains(ativo)) focoId = ativo.id;
      const kpis = kpisCatalogoMM(c.indice, { comModelo: comModeloHero });
      const tituloExplorar =
        estadoMM.tipo === "marcas"
          ? `Ranking de marcas – ${esc(nomeLugar(c))}`
          : estadoMM.tipo === "modelos"
            ? `Ranking de modelos – ${esc(nomeLugar(c))}`
            : `Catálogo de Marcas e Modelos – ${esc(nomeLugar(c))}`;
      const subCatalogo = explorando
        ? ""
        : `<span class="rm-sub-catalogo">${esc(textoSubtituloCatalogoMM(kpis))}</span> · `;
      const subMeta =
        subCatalogo +
        `RENAVAM, ${esc(formatarMes(indice.mes))} · veículos com município informado` +
        (c.uf
          ? ` · <a class="rm-link" href="${esc(hashEstado(c.uf))}">Página de ${esc(c.dados.meta.ufs[c.uf] ?? c.uf)}</a>`
          : "");
      // Pesquisa sempre no overflow "Mais ações" (não compete com filtros).
      const hrefPesquisa = hrefPesquisaCatalogoMM(c.uf);
      // Visão geral: 4 KPIs + chrome enxuto; abas/tabela na 1ª dobra.
      // Ao explorar Marcas/Modelos: chrome enxuto + tabela (sem parede de KPIs).
      container.innerHTML =
        chromeTopo(tituloExplorar, subMeta, c.uf, hrefPesquisa) +
        (explorando
          ? ""
          : `<div class="rm-moderno rm-catalogo-resumo">` +
            toolbarLugar(c) +
            secaoResumo(c) +
            `</div>`) +
        `<div id="rmm-encaixe"></div>` +
        (explorando
          ? ""
          : secaoTop(c, "marca", 20) +
            secaoTop(c, "modelo", 30) +
            secaoPorEstado(c) +
            (c.uf ? "" : linksRegioes()) +
            notasCatalogo(c)) +
        `<p class="nota">Fonte: <a class="rm-link" href="${esc(indice.fonte.pagina)}" rel="noopener">RENAVAM – SENATRAN</a>.</p>`;
      // Desliga até a vista explorável sincronizar o cache (ou ficar na visão geral).
      for (const botao of container.querySelectorAll<HTMLButtonElement>(
        "[data-baixar-cartao], [data-copiar-cartao]",
      )) {
        botao.disabled = true;
      }
      ligarMaisAcoesNaPagina(container);
      ligar(container, c, render);
      if (focoId)
        container
          .querySelector<HTMLElement>("#" + focoId)
          ?.focus({ preventScroll: true });
      focoId = "";
      conectarCopiarResumo(container, () => {
        const explorador = obterResumoExploradorMM?.();
        return explorador ?? resumoVisaoGeral();
      });
      void montarExplorador(container, c, id, render);
      void aplicarFotos(container, () => id === renderAtual);
    };
    render();
    document.title = tituloDocumentRankingMm(c.uf, window.location.hash);
    const caminho = window.location.hash.split("?")[0]!;
    if (ultimoCaminho !== caminho) window.scrollTo(0, 0);
    ultimoCaminho = caminho;
  } catch (e) {
    console.error(e);
    limparCacheCartaoRanking();
    if (id === renderAtual)
      mostrarErroRede(
        container,
        () => void renderizarRanking(container, dados, uf),
        { prefixoHtml: chromeTopo("Rankings") },
      );
  }
}

function nomeItem(
  ind: IndiceMM,
  tipo: "marcas" | "modelos",
  id: number,
): string {
  if (tipo === "marcas") return ind.marcas[id]!.nome;
  const m = ind.modelos[id]!;
  return `${ind.marcas[m.marca]!.nome} ${m.nome}`;
}

function chaveItem(
  ind: IndiceMM,
  tipo: "marcas" | "modelos",
  id: number,
): string {
  if (tipo === "marcas") return ind.marcas[id]!.slug;
  const m = ind.modelos[id]!;
  return `${ind.marcas[m.marca]!.slug}/${m.slug}`;
}

/** Monta os controles do ranking explorável (módulo carregado sob demanda). */
async function montarExplorador(
  container: HTMLElement,
  c: Ctx,
  id: number,
  render: () => void,
): Promise<void> {
  const encaixe = container.querySelector<HTMLElement>("#rmm-encaixe");
  if (!encaixe) return;
  try {
    const v = await import("./ranking-mm-vista");
    if (id !== renderAtual || !encaixe.isConnected) return;
    const estado = lerEstadoRankingMM(window.location.hash);
    encaixe.outerHTML = v.controlesMM(estado, c.uf);
    const { contarModelosPorMarca } = await import("./marcas-ordenacao");
    const nModelosPorMarca = contarModelosPorMarca(c.indice);
    const itens = (tipo: "marcas" | "modelos"): ItemRankingMM[] =>
      (tipo === "marcas" ? c.marcas : c.modelos)
        .filter((l) =>
          visivel(c.indice, tipo === "marcas" ? "marca" : "modelo", l.id),
        )
        .map((l) => ({
          id: l.id,
          qtd: l.qtd,
          nome: nomeItem(c.indice, tipo, l.id),
          chave: chaveItem(c.indice, tipo, l.id),
          ...(tipo === "marcas"
            ? { nModelos: nModelosPorMarca[l.id] ?? 0 }
            : {}),
        }));
    obterResumoExploradorMM = () => v.textoResumoRankingMMAtual();
    v.ligarVistaMM(
      container,
      {
        indice: c.indice,
        uf: c.uf,
        totalFrota: c.total,
        nomeLugar: nomeLugar(c),
        marcas: itens("marcas"),
        modelos: itens("modelos"),
        nomeHtml: (tipo, idItem) =>
          tipo === "marcas"
            ? linkMarca(c.indice, idItem)
            : linkModeloComFoto(c.indice, idItem),
        aoMudarTabela: () =>
          void aplicarFotos(container, () => id === renderAtual),
        ativo: () => id === renderAtual,
      },
      render,
    );
  } catch (e) {
    console.error(e);
  }
}
