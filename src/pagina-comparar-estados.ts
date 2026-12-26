/** Aba Estados do comparador (#/comparar/estados). */

import type { Dados } from "./dados";
import {
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  formatarPorMil,
  formatarVariacaoPct,
} from "./format";
import { ligarErroRede, markupSecaoErroRede } from "./erro-rede";
import { esc } from "./html";
import { hashEstado, hashMarca, hashModelo } from "./rotas";
import { renderizarSecoesExclusivosComparacao } from "./exclusivos";
import { botaoCopiarLink } from "./copiar-link";
import { botaoCopiarResumo, conectarCopiarResumo } from "./copiar-resumo";
import { resumoTextoComparacaoTerritorial } from "./copiar-resumo-paginas";
import { baixarCsv } from "./csv";
import {
  botaoExportarCsvComparacao,
  htmlEmResumoComparacao,
  itensComparacaoEstados,
} from "./comparar-resumo-csv";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import { botaoCartaoImagem, ligarCartaoImagem } from "./cartao-imagem-botao";
import { botaoImprimir, comCabecalhoImpressao } from "./imprimir";
import { tituloPagina } from "./titulos";
import { cabecalhoEvolucao } from "./salvar-grafico";
import { topItens } from "./comparar";
import {
  MAX_ITENS,
  adicionarItem,
  crescimentoSerie,
  distribuicaoTiposEstados,
  hashCompararEstados,
  hashCompararEstadosAtualizarItens,
  celulaLider,
  indiceBase100,
  inverterOrdem,
  lideres,
  marcarCompararTerritorioModerno,
  moverItem,
  regiaoComumUfs,
  removerItem,
  resumoEstado,
} from "./comparar-estados";
import type { ResumoEstadoCmp } from "./comparar-estados";
import {
  botaoInverterOrdem,
  botaoSortearComparacao,
  sortearComparacaoEstados,
} from "./comparar-territorio-aleatorio";
import {
  htmlAtalhoEscalonamento,
  linkCompararCapitaisDosEstados,
  linkCompararRegioesDosEstados,
} from "./comparar-escalonamento";
import {
  renderizarComposicaoComparativa,
  tipoDominanteFrota,
  valoresPorTipoDeLinha,
} from "./composicao-frota";
import { agregarLugar, coluna, regiaoPorSlug } from "./regiao-estado";
import { hrefRankingEstadosTipoVeiculo } from "./ranking-estados";
import {
  calcularPlacarTerritorial,
  chipsEstadosPopulares,
  hashPesquisaDaComparacaoEstados,
  htmlCabecalhoDiff,
  htmlCelulaDiffComparacao,
  htmlChipsComparar,
  htmlPlacarComparacao,
  PARES_COMPARAR_ESTADOS,
} from "./comparar-ranking-ux";
import {
  carregarMetaHistorico,
  carregarNacionalHistorico,
  indicesDaVisao,
  mesCurto,
} from "./historico";
import type { ValorSerie } from "./historico";
import {
  fatiarPorJanela,
  htmlResumoVariacaoPeriodo,
  htmlTooltipEvolucao,
  ligarInteracaoGrafico,
  prepararDica,
} from "./grafico-interativo";
import { marcasEixo } from "./municipio-historico";
import { pct } from "./municipio-mm";
import { carregarIndice, carregarUfMM, somarPorMarca } from "./mm";
import {
  carregarMetaDim,
  carregarNacionalDim,
  decodificarDimensoes,
} from "./dim";
import {
  ATTR_CSV_PERFIL_COMPARACAO,
  TITULO_PERFIL,
  csvPerfilComparacao,
  htmlPerfilComparacaoLugares,
  nomeCsvPerfilComparacao,
} from "./comparar-perfil";
import type { FrotaLugarMM, IndiceMM } from "./mm";
import { htmlOrientacaoComparar } from "./comparar-navegacao";
import { htmlAcoesSecundariasTopoComparar } from "./comparar-ui";

/** Cores dos estados (azul, laranja, roxo), com traços diferentes. */
const CORES = ["#1f6feb", "#d9480f", "#8250df"];
const TRACOS = ["", "7 4", "2 3"];

const EXEMPLOS: string[][] = [
  ...PARES_COMPARAR_ESTADOS.map((p) => [...p.itens]),
  ["SP", "RJ", "MG"],
  ["SC", "PR", "RS"],
];

const umaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const pctTxt = (v: number | null) => (v === null ? "–" : pct(v, 100));
const taxa = (v: number | null) => (v === null ? "–" : formatarPorMil(v));
const inteiro = (v: number | null) =>
  v === null ? "sem dados" : formatarInteiro(v);

interface EstadoCol {
  uf: string;
  nome: string;
  cor: string;
}

function colunas(dados: Dados, ufs: readonly string[]): EstadoCol[] {
  return ufs.map((uf, i) => ({
    uf,
    nome: dados.meta.ufs[uf] ?? uf,
    cor: CORES[i % CORES.length]!,
  }));
}

const nomeCurto = (e: EstadoCol) => `${esc(e.nome)} (${esc(e.uf)})`;

function amostra(e: EstadoCol, i: number): string {
  const traco = TRACOS[i % TRACOS.length]!;
  return (
    `<svg class="cmp-amostra" viewBox="0 0 22 8" width="22" height="8" aria-hidden="true">` +
    `<line x1="1" x2="21" y1="4" y2="4" stroke="${e.cor}" stroke-width="3"${traco ? ` stroke-dasharray="${traco}"` : ""}/></svg>`
  );
}

function irPara(lista: readonly string[]): void {
  window.location.hash = hashCompararEstados(lista);
}

// ---------- seleção ----------

function seletor(cols: EstadoCol[], ufs: string[]): string {
  const fichas = cols
    .map(
      (e, i) =>
        `<li class="cmp-ficha" style="--cmp-cor:${e.cor}">` +
        amostra(e, i) +
        `<a href="${esc(hashEstado(e.uf))}">${nomeCurto(e)}</a>` +
        `<span class="cmp-ficha-acoes">` +
        (cols.length > 1
          ? `<button type="button" data-est-mover="-1" data-i="${i}" aria-label="Mover ${esc(e.nome)} para a esquerda"${i === 0 ? " disabled" : ""}>←</button>` +
            `<button type="button" data-est-mover="1" data-i="${i}" aria-label="Mover ${esc(e.nome)} para a direita"${i === cols.length - 1 ? " disabled" : ""}>→</button>`
          : "") +
        `<button type="button" data-est-remover="${esc(e.uf)}" aria-label="Remover ${esc(e.nome)}">×</button>` +
        `</span></li>`,
    )
    .join("");
  const campo =
    ufs.length < MAX_ITENS
      ? `<div class="cmp-busca busca">` +
        `<label class="sr-only" for="cmp-est-busca">${cols.length ? "Adicionar estado" : "Escolher estado"}</label>` +
        `<input id="cmp-est-busca" type="search" placeholder="${cols.length ? "Adicionar estado…" : "Escolher estado…"}" autocomplete="off" spellcheck="false"` +
        ` role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="cmp-est-lista" />` +
        `<ul id="cmp-est-lista" class="busca-lista" role="listbox" aria-label="Estados encontrados" hidden></ul></div>`
      : `<p class="nota cmp-limite">Limite de ${MAX_ITENS} estados. Remova um para trocar.</p>`;
  return (
    `<div class="cmp-seletor">` +
    (fichas
      ? `<ul class="cmp-fichas" aria-label="Estados escolhidos">${fichas}</ul>`
      : "") +
    campo +
    `</div>`
  );
}

function exemplos(dados: Dados, cols: EstadoCol[]): string {
  // Com comparação ativa as sugestões vão para o `<details>` do topo.
  if (cols.length >= 2) return "";
  if (cols.length === 1) {
    const atual = cols[0]!.uf;
    const outras = [...new Set(EXEMPLOS.flat())]
      .filter((u) => u !== atual && dados.meta.ufs[u])
      .slice(0, 3)
      .map((u) => ({
        href: hashCompararEstados([atual, u]),
        rotulo: dados.meta.ufs[u]!,
      }));
    return htmlChipsComparar(`Comparar ${cols[0]!.nome} com:`, outras);
  }
  return htmlChipsComparar(
    "Comparações populares",
    chipsEstadosPopulares((u) => !!dados.meta.ufs[u]),
  );
}

/** Sugestões de pares para o `<details>` quando a comparação já está ativa. */
function exemplosRecolhidos(dados: Dados, cols: EstadoCol[]): string {
  if (cols.length < 2) return "";
  return htmlChipsComparar(
    "Outras comparações",
    chipsEstadosPopulares((u) => !!dados.meta.ufs[u]),
  );
}

function placarEstados(dados: Dados, cols: EstadoCol[]): string {
  if (cols.length < 2) return "";
  const a = cols[0]!;
  const b = cols[1]!;
  const ra = resumoEstado(dados, a.uf)!;
  const rb = resumoEstado(dados, b.uf)!;
  const aa = agregarLugar(dados, [a.uf]);
  const ab = agregarLugar(dados, [b.uf]);
  const linhas = calcularPlacarTerritorial(
    {
      nome: a.nome,
      total: ra.total,
      porMil: ra.porMil,
      automoveis: coluna(dados.frota, aa, "AUTOMOVEL"),
      motocicletas: coluna(dados.frota, aa, "MOTOCICLETA"),
    },
    {
      nome: b.nome,
      total: rb.total,
      porMil: rb.porMil,
      automoveis: coluna(dados.frota, ab, "AUTOMOVEL"),
      motocicletas: coluna(dados.frota, ab, "MOTOCICLETA"),
    },
  );
  return htmlPlacarComparacao(
    `${a.nome} (${a.uf})`,
    `${b.nome} (${b.uf})`,
    linhas,
    "data-cmp-inverter-ordem-est",
    hashPesquisaDaComparacaoEstados([a.uf, b.uf]),
  );
}

function normalizarBusca(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function ligarSeletor(raiz: HTMLElement, ufs: string[], dados: Dados): void {
  raiz
    .querySelectorAll<HTMLButtonElement>("[data-est-remover]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        irPara(removerItem(ufs, b.dataset.estRemover!)),
      ),
    );
  raiz
    .querySelectorAll<HTMLButtonElement>("[data-est-mover]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        irPara(
          moverItem(
            ufs,
            Number(b.dataset.i),
            Number(b.dataset.estMover) as 1 | -1,
          ),
        ),
      ),
    );
  const input = raiz.querySelector<HTMLInputElement>("#cmp-est-busca");
  const lista = raiz.querySelector<HTMLUListElement>("#cmp-est-lista");
  if (!input || !lista) return;
  const todos = Object.entries(dados.meta.ufs)
    .map(([uf, nome]) => ({ uf, nome }))
    .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  let resultados: { uf: string; nome: string }[] = [];
  let ativo = -1;
  const marcar = () => {
    lista.querySelectorAll<HTMLElement>("li[data-i]").forEach((li, i) => {
      li.setAttribute("aria-selected", String(i === ativo));
    });
    if (ativo >= 0)
      input.setAttribute("aria-activedescendant", `cmp-est-op-${ativo}`);
    else input.removeAttribute("aria-activedescendant");
  };
  const fechar = () => {
    lista.hidden = true;
    input.setAttribute("aria-expanded", "false");
    ativo = -1;
  };
  const atualizar = () => {
    const q = normalizarBusca(input.value.trim());
    if (!q) {
      fechar();
      return;
    }
    resultados = todos
      .filter(
        (e) =>
          !ufs.includes(e.uf) &&
          (normalizarBusca(e.nome).includes(q) ||
            e.uf.toLowerCase().includes(q)),
      )
      .slice(0, 8);
    ativo = -1;
    lista.innerHTML = resultados.length
      ? resultados
          .map(
            (r, i) =>
              `<li id="cmp-est-op-${i}" role="option" aria-selected="false" data-i="${i}"><span>${esc(r.nome)}</span> <span class="busca-uf">${esc(r.uf)}</span></li>`,
          )
          .join("")
      : `<li class="busca-vazio" role="option" aria-disabled="true">Nenhum estado encontrado</li>`;
    lista.hidden = false;
    input.setAttribute("aria-expanded", "true");
    marcar();
  };
  const escolher = (i: number) => {
    const r = resultados[i];
    if (r) irPara(adicionarItem(ufs, r.uf));
  };
  input.addEventListener("input", atualizar);
  input.addEventListener("focus", atualizar);
  input.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      if (lista.hidden) atualizar();
      const n = resultados.length;
      if (!n) return;
      const d = ev.key === "ArrowDown" ? 1 : -1;
      ativo = ativo < 0 ? (d === 1 ? 0 : n - 1) : (ativo + d + n) % n;
      marcar();
    } else if (ev.key === "Enter") {
      if (!lista.hidden && resultados.length) {
        ev.preventDefault();
        escolher(ativo >= 0 ? ativo : 0);
      }
    } else if (ev.key === "Escape") fechar();
  });
  lista.addEventListener("mousedown", (ev) => ev.preventDefault());
  lista.addEventListener("click", (ev) => {
    const li = (ev.target as Element).closest<HTMLElement>("li[data-i]");
    if (li) escolher(Number(li.dataset.i));
  });
  input.addEventListener("blur", () => window.setTimeout(fechar, 120));
}

// ---------- tabelas ----------

function cabecalhoEstados(cols: EstadoCol[]): string {
  return cols
    .map(
      (e) =>
        `<th scope="col" class="cmp-cidade-col" style="--cmp-cor:${e.cor}"><span class="cmp-cor-ponto" aria-hidden="true"></span><a href="${esc(hashEstado(e.uf))}">${esc(e.nome)}</a> <span class="cmp-uf">${esc(e.uf)}</span></th>`,
    )
    .join("");
}

function tabela(
  primeiraColuna: string,
  cols: EstadoCol[],
  linhas: string,
  classe = "",
  comDiff = false,
): string {
  const diffCab = comDiff ? htmlCabecalhoDiff(cols.length) : "";
  return (
    `<div class="tabela-rolagem"><table class="tabela cmp-tabela ${classe}">` +
    `<thead><tr><th scope="col">${esc(primeiraColuna)}</th>${cabecalhoEstados(cols)}` +
    `${diffCab}</tr></thead>` +
    `<tbody>${linhas}</tbody></table></div>`
  );
}

function secaoResumo(
  cols: EstadoCol[],
  resumos: ResumoEstadoCmp[],
  anoPop: number,
  mesFrota: string,
): string {
  const linhas: {
    rotulo: string;
    valores: (number | null)[];
    texto: string[];
    menorMelhor?: boolean;
  }[] = [
    {
      rotulo: "Região",
      valores: resumos.map(() => null),
      texto: resumos.map((r) => r.regiao),
    },
    {
      rotulo: "Municípios",
      valores: resumos.map((r) => r.municipios),
      texto: resumos.map((r) => formatarInteiro(r.municipios)),
    },
    {
      rotulo: `População (${anoPop})`,
      valores: resumos.map((r) => r.populacao),
      texto: resumos.map((r) => formatarInteiro(r.populacao)),
    },
    {
      rotulo: "Total de veículos",
      valores: resumos.map((r) => r.total),
      texto: resumos.map((r) => inteiro(r.total)),
    },
    {
      rotulo: "Veículos por 1.000 hab.",
      valores: resumos.map((r) => r.porMil),
      texto: resumos.map((r) => taxa(r.porMil)),
    },
    {
      rotulo: "Automóveis por 1.000 hab.",
      valores: resumos.map((r) => r.automoveisPorMil),
      texto: resumos.map((r) => taxa(r.automoveisPorMil)),
    },
    {
      rotulo: "Motocicletas por 1.000 hab.",
      valores: resumos.map((r) => r.motosPorMil),
      texto: resumos.map((r) => taxa(r.motosPorMil)),
    },
    {
      rotulo: "Crescimento 2013 → 2026",
      valores: resumos.map((r) => r.crescimento),
      texto: resumos.map((r) =>
        r.crescimento === null ? "–" : formatarVariacaoPct(r.crescimento),
      ),
    },
  ];
  const corpo = linhas
    .map((l) => {
      const lid = new Set(lideres(l.valores, l.menorMelhor));
      const porMil = l.rotulo.includes("1.000");
      const ehPct = l.rotulo.includes("%") || l.rotulo.includes("Crescimento");
      const diff =
        cols.length === 2
          ? htmlCelulaDiffComparacao(l.valores[0], l.valores[1], {
              menorMelhor: l.menorMelhor === true,
              id: porMil ? "por-mil" : "diff",
              formatar: porMil
                ? formatarPorMil
                : ehPct
                  ? (v) => `${formatarDecimal(v)} p.p.`
                  : undefined,
            })
          : "";
      return (
        `<tr><th scope="row">${esc(l.rotulo)}</th>` +
        l.texto
          .map((t, i) =>
            celulaLider(
              "num",
              cols[i]!.nome,
              t,
              lid.has(i),
              l.menorMelhor === true,
            ),
          )
          .join("") +
        diff +
        "</tr>"
      );
    })
    .join("");
  return (
    `<section class="secao"><h3>Resumo geral</h3>` +
    tabela("Indicador", cols, corpo, "", true) +
    `<p class="nota">Em destaque, o maior valor de cada linha (região não recebe destaque).` +
    (cols.length === 2
      ? " Com 2 estados, a coluna Diferença mostra o afastamento absoluto e percentual (pt-BR)."
      : "") +
    ` Dados de ${esc(formatarMes(mesFrota))}. Crescimento da frota total desde dezembro de 2013.</p></section>`
  );
}

function frotaEstado(dados: Dados, uf: string): Record<string, number> {
  const a = agregarLugar(dados, [uf]);
  const frota = valoresPorTipoDeLinha(dados.frota.colunas, a.colunas);
  frota.TOTAL = a.total;
  return frota;
}

function secaoTipos(dados: Dados, cols: EstadoCol[]): string {
  const ufs = cols.map((c) => c.uf);
  const linhas = distribuicaoTiposEstados(dados, ufs);
  const regiaoComum = regiaoComumUfs(ufs);
  const onde = regiaoComum
    ? ` na região ${regiaoPorSlug(regiaoComum)?.nome ?? regiaoComum}`
    : "";
  const corpo = linhas
    .map((l) => {
      const lid = new Set(lideres(l.valores.map((v) => v.pct)));
      const maiorPct = Math.max(0, ...l.valores.map((v) => v.pct ?? 0));
      const href = hrefRankingEstadosTipoVeiculo(l.coluna, regiaoComum);
      const titulo = `Ver ranking de estados por ${l.rotulo}${onde}`;
      const diff =
        cols.length === 2
          ? htmlCelulaDiffComparacao(l.valores[0]?.pct, l.valores[1]?.pct, {
              formatar: (v) => `${formatarDecimal(v)} p.p.`,
            })
          : "";
      return (
        `<tr><th scope="row"><a class="tabela-posicao-link" href="${esc(href)}" title="${esc(titulo)}">${esc(l.rotulo)}</a></th>` +
        l.valores
          .map((v, i) => {
            const largura = maiorPct > 0 ? ((v.pct ?? 0) / maiorPct) * 100 : 0;
            const conteudo =
              `<span class="cmp-tipo-pct">${pctTxt(v.pct)}</span> <span class="cmp-tipo-qtd">${formatarInteiro(v.qtd)}</span>` +
              `<span class="cmp-barra" aria-hidden="true"><span style="width:${largura.toFixed(1)}%;background:${cols[i]!.cor}"></span></span>`;
            return celulaLider(
              "num cmp-tipo",
              cols[i]!.nome,
              conteudo,
              lid.has(i),
            );
          })
          .join("") +
        diff +
        "</tr>"
      );
    })
    .join("");
  const composicao = renderizarComposicaoComparativa(
    cols.map((c) => ({
      rotulo: `${c.nome} (${c.uf})`,
      frota: frotaEstado(dados, c.uf),
      cor: c.cor,
    })),
  );
  return (
    `<section class="secao"><h3>Frota por tipo de veículo</h3>` +
    composicao +
    tabela("Tipo", cols, corpo, "cmp-tipos", true) +
    `<p class="nota">% da frota total do estado e quantidade. Em destaque, a maior participação. As barras comparam a participação na frota (a maior vale 100%).</p></section>`
  );
}

// ---------- evolução ----------

type ModoGrafico = "indice" | "absoluto";
let modoGrafico: ModoGrafico = "indice";

interface SerieEstado {
  estado: EstadoCol;
  serie: ValorSerie[] | null;
}

function svgComparacao(
  meses: string[],
  indices: number[],
  series: SerieEstado[],
  modo: ModoGrafico,
  largura: number,
): string {
  const L = Math.max(240, Math.round(largura));
  const A = L < 420 ? 230 : 300;
  const esq = L < 420 ? 42 : 56;
  const dir = 16;
  const topo = 12;
  const baixo = 36;
  const dados = series.map((s) => {
    const base = s.serie ?? [];
    const valores = modo === "indice" ? indiceBase100(base) : base;
    return indices.map((i) => valores[i] ?? null);
  });
  const todos = dados.flat().filter((v): v is number => v !== null);
  const marcas = marcasEixo(Math.max(...todos, modo === "indice" ? 100 : 0));
  let base = 0;
  if (modo === "indice" && todos.length) {
    const passo = marcas.length > 1 ? marcas[1]! - marcas[0]! : 1;
    base = Math.max(0, Math.floor(Math.min(...todos) / passo) * passo - passo);
  }
  const ymax = marcas[marcas.length - 1]!;
  const marcasVis = marcas.filter((m) => m >= base);
  const n = indices.length;
  const x = (k: number) =>
    n <= 1 ? esq + (L - esq - dir) / 2 : esq + (k * (L - esq - dir)) / (n - 1);
  const y = (v: number) =>
    topo + (1 - (v - base) / (ymax - base)) * (A - topo - baixo);
  const grade = marcasVis
    .map(
      (m) =>
        `<line class="ev-grade" x1="${esq}" x2="${L - dir}" y1="${y(m).toFixed(1)}" y2="${y(m).toFixed(1)}"/>` +
        `<text class="ev-rotulo-y" x="${esq - 6}" y="${(y(m) + 4).toFixed(1)}" text-anchor="end">${esc(compacto.format(m))}</text>`,
    )
    .join("");
  const espaco = L < 420 ? 46 : 52;
  const cabem = Math.max(2, Math.floor((L - esq - dir) / espaco));
  const salto = Math.max(1, Math.ceil(n / cabem));
  const eixoX = indices
    .map((idx, k) => {
      const ultimo = k === n - 1;
      if (!ultimo && ((n - 1 - k) % salto !== 0 || n - 1 - k < salto))
        return "";
      const mes = meses[idx]!;
      const rot = mes.endsWith("-12") ? mes.slice(0, 4) : mesCurto(mes);
      const ancora = k === 0 ? "start" : ultimo ? "end" : "middle";
      const dx = k === 0 ? -4 : ultimo ? 4 : 0;
      return `<text class="ev-rotulo-x" x="${(x(k) + dx).toFixed(1)}" y="${A - baixo + 18}" text-anchor="${ancora}">${esc(rot)}</text>`;
    })
    .join("");
  const linhas = dados
    .map((vals, s) => {
      const segmentos: { k: number; v: number }[][] = [];
      vals.forEach((v, k) => {
        if (v === null) return;
        const ult = segmentos[segmentos.length - 1];
        if (ult && ult[ult.length - 1]!.k === k - 1) ult.push({ k, v });
        else segmentos.push([{ k, v }]);
      });
      const e = series[s]!.estado;
      const traco = TRACOS[s % TRACOS.length]!;
      const estilo = `stroke:${e.cor}${traco ? `;stroke-dasharray:${traco}` : ""}`;
      return (
        segmentos
          .map((seg) =>
            seg.length === 1
              ? `<circle cx="${x(seg[0]!.k).toFixed(1)}" cy="${y(seg[0]!.v).toFixed(1)}" r="3.5" fill="${e.cor}"/>`
              : `<path class="cmp-linha" style="${estilo}" d="${seg.map((p, j) => `${j ? "L" : "M"}${x(p.k).toFixed(1)},${y(p.v).toFixed(1)}`).join("")}"/>`,
          )
          .join("") +
        vals
          .map((v, k) =>
            v === null
              ? ""
              : `<circle class="cmp-ponto" data-s="${s}" data-k="${k}" cx="${x(k).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.6" fill="${e.cor}"/>`,
          )
          .join("")
      );
    })
    .join("");
  const passo = n > 1 ? (L - esq - dir) / (n - 1) : L;
  const alvos = indices
    .map(
      (_i, k) =>
        `<rect class="ev-alvo" data-k="${k}" x="${(x(k) - passo / 2).toFixed(1)}" y="${topo}" width="${passo.toFixed(1)}" height="${A - topo - baixo}"/>`,
    )
    .join("");
  const desc = series.map((s) => s.estado.nome).join(", ");
  return (
    `<svg class="ev-svg cmp-svg" viewBox="0 0 ${L} ${A}" width="${L}" height="${A}" role="img" tabindex="0" ` +
    `aria-label="Evolução da frota de ${esc(desc)}, ${modo === "indice" ? "em índice com base 100 no primeiro ano com dados" : "em total de veículos"}. Use as setas para percorrer os anos.">` +
    grade +
    eixoX +
    linhas +
    `<line class="ev-guia" x1="0" x2="0" y1="${topo}" y2="${y(base).toFixed(1)}" hidden/>` +
    alvos +
    `</svg>`
  );
}

const compacto = new Intl.NumberFormat("pt-BR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

function montarEvolucao(
  el: HTMLElement,
  meses: string[],
  recortes: { mes: string; tipos: string[] }[],
  series: SerieEstado[],
): void {
  const indicesBase = indicesDaVisao(meses, "anual", recortes);
  let indices = indicesBase.slice();
  const cartoes = series
    .map((s, i) => {
      const g = s.serie ? crescimentoSerie(s.serie) : null;
      const desde = g ? mesCurto(meses[g.de]!) : "";
      return (
        `<div class="cmp-cartao-cresc" style="--cmp-cor:${s.estado.cor}">` +
        `<dt>${amostra(s.estado, i)} ${nomeCurto(s.estado)}</dt>` +
        (g
          ? `<dd>${esc(formatarVariacaoPct(g.pct))}<span class="sub">${formatarInteiro(g.inicio)} → ${formatarInteiro(g.fim)} veículos, desde ${esc(desde)}</span></dd>`
          : `<dd>–<span class="sub">sem dados históricos</span></dd>`) +
        `</div>`
      );
    })
    .join("");
  el.innerHTML =
    `<section class="secao evolucao">${cabecalhoEvolucao("Evolução da frota (2013–2026)")}` +
    `<div class="ev-controles cmp-modos" role="group" aria-label="Escala do gráfico">` +
    `<label><input type="radio" name="cmp-est-modo" value="indice"${modoGrafico === "indice" ? " checked" : ""} /> Índice (2013 = 100)</label>` +
    `<label><input type="radio" name="cmp-est-modo" value="absoluto"${modoGrafico === "absoluto" ? " checked" : ""} /> Total absoluto</label></div>` +
    `<ul class="cmp-legenda">${series.map((s, i) => `<li>${amostra(s.estado, i)} ${nomeCurto(s.estado)}</li>`).join("")}</ul>` +
    `<div class="ev-grafico cmp-grafico"></div>` +
    `<dl class="cmp-crescimento">${cartoes}</dl>` +
    `<p class="nota">Total de veículos em dezembro de cada ano e no mês mais recente. O índice facilita comparar estados de tamanhos diferentes.</p></section>`;
  const area = el.querySelector<HTMLElement>(".cmp-grafico")!;
  const dica = document.createElement("div");
  prepararDica(dica);
  dica.hidden = true;
  area.appendChild(dica);
  const interacao = ligarInteracaoGrafico(area, {
    dica,
    totalPontos: () => indices.length,
    classesSvg: ["ev-svg", "cmp-svg"],
    conteudo: (k) => {
      const idx = indices[k]!;
      return htmlTooltipEvolucao({
        mes: meses[idx]!,
        meses: indices.map((i) => meses[i]!),
        indice: k,
        mostrarDiferenca: series.length === 2,
        series: series.map((s, i) => {
          const base = s.serie ?? [];
          const ind = s.serie ? indiceBase100(s.serie)[idx] : null;
          return {
            nome: s.estado.nome,
            valor: base[idx] ?? null,
            prefixoHtml: `${amostra(s.estado, i)} `,
            sufixo:
              ind === null || ind === undefined
                ? undefined
                : ` (índice ${umaCasa.format(ind)})`,
            serie: indices.map((iMes) => base[iMes] ?? null),
          };
        }),
      });
    },
    janelaTemporal: {
      totalCompleto: () => indicesBase.length,
      resumoHtml: (j) => {
        const fatia = fatiarPorJanela(indicesBase, j);
        return htmlResumoVariacaoPeriodo(
          fatia.map((i) => meses[i]!),
          series.map((s) => ({
            nome: s.estado.nome,
            valores: fatia.map((i) => (s.serie ?? [])[i] ?? null),
          })),
        );
      },
      aoMudar: () => desenhar(),
    },
  });
  const desenhar = () => {
    indices = fatiarPorJanela(indicesBase, interacao.janela());
    area.querySelector("svg")?.remove();
    area.insertAdjacentHTML(
      "afterbegin",
      svgComparacao(meses, indices, series, modoGrafico, area.clientWidth),
    );
    interacao.esconder();
    interacao.atualizarJanela();
  };
  el.querySelectorAll<HTMLInputElement>('input[name="cmp-est-modo"]').forEach(
    (r) =>
      r.addEventListener("change", () => {
        if (!r.checked) return;
        modoGrafico = r.value as ModoGrafico;
        desenhar();
      }),
  );
  desenhar();
  if (typeof ResizeObserver !== "undefined") {
    let ultima = area.clientWidth;
    new ResizeObserver(() => {
      if (!area.isConnected) return;
      if (Math.abs(area.clientWidth - ultima) > 2) {
        ultima = area.clientWidth;
        desenhar();
      }
    }).observe(area);
  }
}

async function preencherEvolucao(
  raiz: HTMLElement,
  cols: EstadoCol[],
): Promise<Map<string, number[] | undefined> | null> {
  const el = raiz.querySelector<HTMLElement>(".cmp-est-evolucao");
  if (!el) return null;
  try {
    const [meta, nac] = await Promise.all([
      carregarMetaHistorico(),
      carregarNacionalHistorico(),
    ]);
    if (!el.isConnected) return null;
    const series: SerieEstado[] = cols.map((e) => ({
      estado: e,
      serie: nac.series[e.uf]?.TOTAL ?? null,
    }));
    montarEvolucao(el, meta.meses, meta.recortes, series);
    el.removeAttribute("aria-busy");
    const mapa = new Map<string, number[] | undefined>();
    for (const e of cols) mapa.set(e.uf, nac.series[e.uf]?.TOTAL);
    return mapa;
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = markupSecaoErroRede("Evolução da frota (2013–2026)", {
        heading: "h3",
      });
      el.removeAttribute("aria-busy");
      ligarErroRede(el, () => void preencherEvolucao(raiz, cols));
    }
    return null;
  }
}

// ---------- marcas e modelos ----------

function topMarcasEstado(frota: FrotaLugarMM, indice: IndiceMM) {
  const total = frota.modelos.reduce((a, m) => a + m.qtd, 0);
  return topItens(
    [...somarPorMarca(frota.modelos, indice)]
      .filter(([id]) => indice.marcas[id]!.grupo !== "sem_informacao")
      .map(([id, qtd]) => ({
        chave: String(id),
        rotulo: indice.marcas[id]!.nome,
        qtd,
      })),
    total,
  );
}

function topModelosEstado(frota: FrotaLugarMM, indice: IndiceMM) {
  const total = frota.modelos.reduce((a, m) => a + m.qtd, 0);
  return topItens(
    frota.modelos
      .filter((m) => indice.modelos[m.modelo]!.grupo !== "sem_informacao")
      .map((m) => {
        const mo = indice.modelos[m.modelo]!;
        return {
          chave: String(m.modelo),
          rotulo: `${indice.marcas[mo.marca]!.nome} ${mo.nome}`,
          qtd: m.qtd,
        };
      }),
    total,
  );
}

async function preencherMarcas(
  raiz: HTMLElement,
  cols: EstadoCol[],
): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(".cmp-est-mm");
  if (!el) return;
  try {
    const indice = await carregarIndice();
    const frotas = await Promise.all(
      cols.map((c) => carregarUfMM(indice, c.uf)),
    );
    if (!el.isConnected) return;
    const mapasPorMarca = frotas.map((f) => somarPorMarca(f.modelos, indice));
    const marcas = frotas.map((f) => topMarcasEstado(f, indice));
    const modelos = frotas.map((f) => topModelosEstado(f, indice));
    const linkMarca = (ch: string) => {
      const m = indice.marcas[Number(ch)]!;
      return `<a href="${esc(hashMarca(m.slug))}">${esc(m.nome)}</a>`;
    };
    const linkModelo = (ch: string) => {
      const m = indice.modelos[Number(ch)]!;
      const marca = indice.marcas[m.marca]!;
      return `<a href="${esc(hashModelo(marca.slug, m.slug))}">${esc(`${marca.nome} ${m.nome}`)}</a>`;
    };
    const linhaTop = (
      titulo: string,
      tops: ReturnType<typeof topMarcasEstado>[],
      link: (chave: string) => string,
    ) =>
      [0, 1, 2, 3, 4]
        .map(
          (k) =>
            `<tr><th scope="row">${k === 0 ? esc(titulo) + " " : ""}${k + 1}º</th>` +
            tops
              .map((t, i) => {
                const it = t[k];
                return `<td class="cmp-top" data-rotulo="${esc(cols[i]!.nome)}">${
                  it
                    ? `${link(it.chave)}<span class="cmp-top-pct">${pctTxt(it.pct)}</span>`
                    : "–"
                }</td>`;
              })
              .join("") +
            "</tr>",
        )
        .join("");
    const htmlExclusivos = renderizarSecoesExclusivosComparacao(
      indice,
      mapasPorMarca,
      cols.map((c) => c.nome),
      {
        escopo: "em cada estado",
        envolverTabela: (primeira, corpo) => tabela(primeira, cols, corpo),
      },
    );
    el.innerHTML =
      `<section class="secao"><h3>Top 5 marcas e modelos</h3>` +
      tabela(
        "Indicador",
        cols,
        linhaTop("Marca", marcas, linkMarca) +
          linhaTop("Modelo", modelos, linkModelo),
        "cmp-mm-tabela",
      ) +
      `<p class="nota">% da frota do estado (RENAVAM, ${esc(formatarMes(indice.mes))}). Sem contar reboques e máquinas.</p></section>` +
      htmlExclusivos;
    el.removeAttribute("aria-busy");
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = markupSecaoErroRede("Top 5 marcas e modelos", {
        heading: "h3",
      });
      el.removeAttribute("aria-busy");
      ligarErroRede(el, () => void preencherMarcas(raiz, cols));
    }
  }
}

// ---------- perfil da frota ----------

async function preencherPerfil(
  raiz: HTMLElement,
  cols: EstadoCol[],
): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(".cmp-est-perfil");
  if (!el) return;
  try {
    const [meta, nac] = await Promise.all([
      carregarMetaDim(),
      carregarNacionalDim(),
    ]);
    // Troca de estados/rota substitui o conteúdo: não sobrescreve a página nova.
    if (!el.isConnected) return;
    const dims = cols.map((c) => decodificarDimensoes(meta, nac.ufs[c.uf]));
    el.innerHTML = htmlPerfilComparacaoLugares(
      meta,
      cols.map((c) => c.nome),
      dims,
      (primeira, linhas) => tabela(primeira, cols, linhas),
      { lugar: "estado", idade: true },
    );
    el.querySelector(`[${ATTR_CSV_PERFIL_COMPARACAO}]`)?.addEventListener(
      "click",
      () =>
        baixarCsv(
          nomeCsvPerfilComparacao("estados"),
          csvPerfilComparacao(
            meta,
            cols.map((c) => c.nome),
            dims,
            { lugar: "estado", idade: true },
          ),
        ),
    );
    el.removeAttribute("aria-busy");
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = markupSecaoErroRede(TITULO_PERFIL, { heading: "h3" });
      el.removeAttribute("aria-busy");
      ligarErroRede(el, () => void preencherPerfil(raiz, cols));
    }
  }
}

// ---------- página ----------

export function renderizarComparadorEstados(
  container: HTMLElement,
  dados: Dados,
  ufsPedidas: readonly string[],
): void {
  const ufs = ufsPedidas.filter((u) => dados.meta.ufs[u]);
  const cols = colunas(dados, ufs);
  const ufsDisponiveis = Object.keys(dados.meta.ufs);
  const botaoSortear = botaoSortearComparacao(
    ufsDisponiveis.length,
    "data-cmp-sortear-est",
    "Sortear estados",
    "Sortear dois estados distintos para comparar",
  );
  const botaoInverter = botaoInverterOrdem(
    cols.length,
    "data-cmp-inverter-ordem-est",
    "estados",
  );
  const atalhoRegioes = htmlAtalhoEscalonamento(
    linkCompararRegioesDosEstados(cols),
  );
  const atalhoCapitais = htmlAtalhoEscalonamento(
    linkCompararCapitaisDosEstados(cols, dados.municipios),
  );
  const botaoCsv =
    cols.length >= 2
      ? botaoExportarCsvComparacao({
          ariaLabel:
            "Exportar CSV da tabela comparativa de estados (indicadores lado a lado)",
        })
      : "";
  const itensAcoes = [
    botaoCopiarLink(),
    cols.length >= 2 ? botaoCopiarResumo() : "",
    botaoCsv,
    cols.length >= 2 ? botaoBaixarCartao() : "",
    cols.length === 2 ? botaoCartaoImagem("copiar-link cartao-imagem") : "",
    botaoImprimir(),
    botaoSortear,
    botaoInverter,
    atalhoRegioes,
    atalhoCapitais,
  ];
  const comparacaoAtiva = cols.length >= 2;
  const acoesSecundarias = htmlAcoesSecundariasTopoComparar(itensAcoes, {
    sugestoesHtml: comparacaoAtiva ? exemplosRecolhidos(dados, cols) : "",
  });
  const titulo =
    cols.length >= 2 ? cols.map((c) => c.nome).join(" × ") : "Comparar estados";
  // Resumo sem crescimento; preenche depois com a série histórica.
  const resumos = ufs.map((u) => resumoEstado(dados, u)!);
  let html =
    htmlOrientacaoComparar("estados") +
    `<header class="municipio-cabecalho"><h2 class="municipio-titulo">${
      cols.length >= 2 ? "Comparando: " : ""
    }${esc(titulo)}</h2>` +
    `<p class="municipio-sub">Compare até ${MAX_ITENS} estados lado a lado. Dados de ${esc(formatarMes(dados.frota.mes))}.</p></header>` +
    seletor(cols, ufs) +
    acoesSecundarias +
    exemplos(dados, cols);
  if (cols.length >= 2) {
    const itensResumo = itensComparacaoEstados(dados, ufs);
    html +=
      htmlEmResumoComparacao(itensResumo) +
      placarEstados(dados, cols) +
      `<div class="cmp-est-resumo">${secaoResumo(cols, resumos, dados.meta.populacao.ano, dados.frota.mes)}</div>` +
      secaoTipos(dados, cols) +
      `<div class="cmp-est-evolucao" aria-busy="true"><section class="secao"><h3>Evolução da frota (2013–2026)</h3><p class="carregando-mm">Carregando a série histórica…</p></section></div>` +
      `<div class="cmp-est-mm" aria-busy="true"><section class="secao"><h3>Top 5 marcas e modelos</h3><p class="carregando-mm">Carregando marcas e modelos…</p></section></div>` +
      `<div class="cmp-est-perfil" aria-busy="true"><section class="secao"><h3>${TITULO_PERFIL}</h3><p class="carregando-mm">Carregando o perfil da frota…</p></section></div>`;
  } else if (cols.length === 1) {
    html += `<p class="cmp-vazio">Escolha mais um estado para começar a comparação.</p>`;
  }
  marcarCompararTerritorioModerno(container);
  container.innerHTML = comCabecalhoImpressao(
    html,
    formatarMes(dados.frota.mes),
  );
  document.title =
    cols.length >= 2
      ? tituloPagina(titulo, "Comparar estados")
      : tituloPagina("Comparar estados");
  ligarSeletor(container, ufs, dados);
  container
    .querySelector("[data-cmp-sortear-est]")
    ?.addEventListener("click", () => {
      const hash = sortearComparacaoEstados(ufsDisponiveis, ufs);
      if (!hash) return;
      window.location.hash = hash;
    });
  container.querySelectorAll("[data-cmp-inverter-ordem-est]").forEach((botao) =>
    botao.addEventListener("click", () => {
      window.location.hash = hashCompararEstadosAtualizarItens(
        window.location.hash,
        inverterOrdem(ufs),
      );
    }),
  );
  if (cols.length >= 2) {
    conectarCopiarResumo(container, () => {
      const rs = ufs.map((u) => resumoEstado(dados, u)!);
      return resumoTextoComparacaoTerritorial({
        escopo: "estados",
        mes: dados.frota.mes,
        itens: cols.map((c, i) => {
          const r = rs[i]!;
          const frota = frotaEstado(dados, c.uf);
          const total = r.total ?? frota.TOTAL ?? 0;
          return {
            nome: `${c.nome} (${c.uf})`,
            total,
            porMil: r.porMil,
            autosPorMil: r.automoveisPorMil,
            motosPorMil: r.motosPorMil,
            tipoDominante: tipoDominanteFrota(frota, total),
          };
        }),
        url: window.location.href,
      });
    });
    void preencherEvolucao(container, cols).then((series) => {
      if (!series || !container.isConnected) return;
      const atualizados = ufs.map((u) =>
        resumoEstado(dados, u, series.get(u) ?? null)!,
      );
      const el = container.querySelector(".cmp-est-resumo");
      if (el)
        el.innerHTML = secaoResumo(
          cols,
          atualizados,
          dados.meta.populacao.ano,
          dados.frota.mes,
        );
    });
    void preencherMarcas(container, cols);
    void preencherPerfil(container, cols);
  }
  if (cols.length === 2) {
    const ufA = cols[0]!.uf;
    const ufB = cols[1]!.uf;
    ligarCartaoImagem(container, async (api) => {
      const payload = api.montarPayloadComparacaoEstados(dados, ufA, ufB);
      if (!payload) return "falhou";
      return api.gerarECompartilharCartaoComparativo(payload);
    });
  }
}
