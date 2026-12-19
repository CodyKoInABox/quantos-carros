/** Página "#/comparar": comparador de até 3 cidades lado a lado (carregada sob demanda). */

import type { Dados } from "./dados";
import { valoresPorCodigo } from "./dados";
import {
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  formatarPorMil,
  formatarVariacaoPct,
} from "./format";
import { esc } from "./html";
import { buscar, criarIndice } from "./busca";
import type { ItemBusca } from "./busca";
import { hashMarca, hashModelo, hashMunicipio } from "./rotas";
import { renderizarSecoesExclusivosComparacao } from "./exclusivos";
import { linkMapa } from "./link-mapa";
import { botaoCopiarLink } from "./copiar-link";
import {
  botaoCopiarResumo,
  conectarCopiarResumo,
  resumoTextoComparacaoTerritorial,
} from "./copiar-resumo";
import { botaoBaixarCsv } from "./csv";
import { botaoBaixarCartao } from "./cartao-resumo-botao";
import { botaoImprimir } from "./imprimir";
import { cabecalhoEvolucao } from "./salvar-grafico";
import { tituloPagina } from "./titulos";
import {
  botaoFavorito,
  favoritasParaComparar,
  lerFavoritos,
} from "./favoritos";
import {
  renderizarComposicaoComparativa,
  tipoDominanteFrota,
  valoresPorTipoDeLinha,
} from "./composicao-frota";
import {
  MAX_CIDADES,
  adicionarCidade,
  crescimentoSerie,
  distribuicaoTipos,
  escopoRankingCidades,
  gruposCombustivel,
  hashComparar,
  celulaLider,
  hashCompararAtualizarCidades,
  indiceBase100,
  lideres,
  moverCidade,
  removerCidade,
  resumoCidade,
  topItens,
} from "./comparar";
import type { ResumoCidade } from "./comparar";
import { inverterOrdem } from "./comparar-mm-rotas";
import {
  botaoInverterOrdem,
  botaoSortearComparacao,
  sortearComparacaoMunicipios,
  type MunicipioParaCompararAleatorio,
} from "./comparar-territorio-aleatorio";
import {
  htmlAtalhoEscalonamento,
  linkCompararEstadosDosMunicipios,
} from "./comparar-escalonamento";
import { hrefRankingTipoVeiculo } from "./ranking-municipios";
import { regiaoPorSlug } from "./regiao-estado";
import {
  carregarMetaHistorico,
  carregarUfHistorico,
  indicesDaVisao,
  mesCurto,
  seriesDoMunicipio,
} from "./historico";
import type { ValorSerie } from "./historico";
import { marcasEixo } from "./municipio-historico";
import { pct } from "./municipio-mm";
import {
  carregarIndice,
  carregarMunicipioMM,
  resumirAnos,
  somarPorMarca,
} from "./mm";
import {
  carregarMetaDim,
  carregarUfDim,
  decodificarDimensoes,
  soma,
} from "./dim";
import type { DimensoesMunicipio, MetaDim } from "./dim";
import { abasComparar, renderizarComparadorMM } from "./pagina-comparar-mm";
import type { AbaComparar } from "./comparar-mm-rotas";

/** Cores das cidades (azul, laranja, roxo), com traços diferentes para não depender só da cor. */
const CORES = ["#1f6feb", "#d9480f", "#8250df"];
const TRACOS = ["", "7 4", "2 3"];

const EXEMPLOS: [string, string][] = [
  ["3550308", "3304557"],
  ["4106902", "4314902"],
  ["3106200", "2927408"],
];

const umaCasa = new Intl.NumberFormat("pt-BR", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});
const pctTxt = (v: number | null) => (v === null ? "–" : pct(v, 100));
const taxa = (v: number | null) => (v === null ? "–" : formatarPorMil(v));
const inteiro = (v: number | null) =>
  v === null ? "sem dados" : formatarInteiro(v);

interface Cidade {
  codigo: string;
  nome: string;
  uf: string;
  cor: string;
}

function cidades(dados: Dados, codigos: readonly string[]): Cidade[] {
  return codigos.map((codigo, i) => ({
    codigo,
    nome: dados.municipios[codigo]!.nome,
    uf: dados.municipios[codigo]!.uf,
    cor: CORES[i % CORES.length]!,
  }));
}

const nomeCurto = (c: Cidade) => `${esc(c.nome)} – ${esc(c.uf)}`;

function amostra(c: Cidade, i: number): string {
  const traco = TRACOS[i % TRACOS.length]!;
  return (
    `<svg class="cmp-amostra" viewBox="0 0 22 8" width="22" height="8" aria-hidden="true">` +
    `<line x1="1" x2="21" y1="4" y2="4" stroke="${c.cor}" stroke-width="3"${traco ? ` stroke-dasharray="${traco}"` : ""}/></svg>`
  );
}

function irPara(lista: readonly string[]): void {
  window.location.hash = hashComparar(lista);
}

// ---------- seleção de cidades ----------

function seletor(cs: Cidade[], codigos: string[]): string {
  const fichas = cs
    .map(
      (c, i) =>
        `<li class="cmp-ficha" style="--cmp-cor:${c.cor}">` +
        amostra(c, i) +
        `<a href="${esc(hashMunicipio(c.codigo, c.nome))}">${nomeCurto(c)}</a>` +
        // Estrela compacta (mesmo btn-favorito do município/mapa); oculta em @media print.
        botaoFavorito(c.codigo, undefined, {
          nome: c.nome,
          uf: c.uf,
          soIcone: true,
        }) +
        `<span class="cmp-ficha-acoes">` +
        (cs.length > 1
          ? `<button type="button" data-mover="-1" data-i="${i}" aria-label="Mover ${esc(c.nome)} para a esquerda"${i === 0 ? " disabled" : ""}>←</button>` +
            `<button type="button" data-mover="1" data-i="${i}" aria-label="Mover ${esc(c.nome)} para a direita"${i === cs.length - 1 ? " disabled" : ""}>→</button>`
          : "") +
        `<button type="button" data-remover="${c.codigo}" aria-label="Remover ${esc(c.nome)}">×</button>` +
        `</span></li>`,
    )
    .join("");
  const campo =
    codigos.length < MAX_CIDADES
      ? `<div class="cmp-busca busca">` +
        `<label class="sr-only" for="cmp-busca">${cs.length ? "Adicionar cidade" : "Escolher cidade"}</label>` +
        `<input id="cmp-busca" type="search" placeholder="${cs.length ? "Adicionar cidade…" : "Escolher cidade…"}" autocomplete="off" spellcheck="false"` +
        ` role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="cmp-busca-lista" />` +
        `<ul id="cmp-busca-lista" class="busca-lista" role="listbox" aria-label="Cidades encontradas" hidden></ul></div>`
      : `<p class="nota cmp-limite">Limite de ${MAX_CIDADES} cidades. Remova uma para trocar.</p>`;
  return (
    `<div class="cmp-seletor">` +
    (fichas
      ? `<ul class="cmp-fichas" aria-label="Cidades escolhidas">${fichas}</ul>`
      : "") +
    campo +
    `</div>`
  );
}

/**
 * Chips "Suas favoritas" para o comparador: adiciona favoritas ainda fora
 * da seleção e, com ≥2 favoritas e nenhuma cidade escolhida, um atalho
 * "Comparar favoritas" (até 3). Vazio se não houver favoritas válidas.
 */
export function htmlFavoritasComparar(
  dados: Dados,
  selecionadas: readonly string[],
  favoritos: readonly string[] = lerFavoritos(),
): string {
  const validas = favoritos.filter((c) => dados.municipios[c]);
  if (validas.length === 0 || selecionadas.length >= MAX_CIDADES) return "";
  const disponiveis = favoritasParaComparar(
    validas,
    selecionadas,
    (c) => !!dados.municipios[c],
  );
  const atalho =
    validas.length >= 2 && selecionadas.length === 0
      ? `<a class="cmp-exemplo cmp-fav-atalho" href="${esc(hashComparar(validas.slice(0, MAX_CIDADES)))}">Comparar favoritas</a>`
      : "";
  const chips = disponiveis
    .map((c) => {
      const m = dados.municipios[c]!;
      return (
        `<li><a class="cmp-exemplo cmp-fav-chip" href="${esc(hashComparar(adicionarCidade(selecionadas, c)))}">` +
        `+ ${esc(m.nome)} — ${esc(m.uf)}</a></li>`
      );
    })
    .join("");
  if (!atalho && !chips) return "";
  return (
    `<div class="cmp-favoritas">` +
    `<span>Suas favoritas</span>` +
    atalho +
    (chips ? `<ul>${chips}</ul>` : "") +
    `</div>`
  );
}

function exemplos(dados: Dados, cs: Cidade[]): string {
  if (cs.length >= 2) return "";
  let pares: { lista: string[]; rotulo: string }[];
  if (cs.length === 1) {
    const atual = cs[0]!.codigo;
    const outras = [...new Set(EXEMPLOS.flat())]
      .filter((c) => c !== atual && dados.municipios[c])
      .slice(0, 3);
    pares = outras.map((c) => ({
      lista: [atual, c],
      rotulo: dados.municipios[c]!.nome,
    }));
  } else {
    pares = EXEMPLOS.filter(
      ([a, b]) => dados.municipios[a] && dados.municipios[b],
    ).map(([a, b]) => ({
      lista: [a, b],
      rotulo: `${dados.municipios[a]!.nome} × ${dados.municipios[b]!.nome}`,
    }));
  }
  const itens = pares
    .map(
      (p) =>
        `<li><a class="cmp-exemplo" href="${esc(hashComparar(p.lista))}">${esc(p.rotulo)}</a></li>`,
    )
    .join("");
  const titulo =
    cs.length === 1 ? `Comparar ${esc(cs[0]!.nome)} com:` : "Experimente:";
  return `<div class="cmp-exemplos"><span>${titulo}</span><ul>${itens}</ul></div>`;
}

function ligarSeletor(
  raiz: HTMLElement,
  codigos: string[],
  indice: ItemBusca[],
): void {
  raiz
    .querySelectorAll<HTMLButtonElement>("[data-remover]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        irPara(removerCidade(codigos, b.dataset.remover!)),
      ),
    );
  raiz
    .querySelectorAll<HTMLButtonElement>("[data-mover]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        irPara(
          moverCidade(
            codigos,
            Number(b.dataset.i),
            Number(b.dataset.mover) as 1 | -1,
          ),
        ),
      ),
    );
  const input = raiz.querySelector<HTMLInputElement>("#cmp-busca");
  const lista = raiz.querySelector<HTMLUListElement>("#cmp-busca-lista");
  if (!input || !lista) return;
  let resultados: ItemBusca[] = [];
  let ativo = -1;
  const marcar = () => {
    lista.querySelectorAll<HTMLElement>("li[data-i]").forEach((li, i) => {
      li.setAttribute("aria-selected", String(i === ativo));
    });
    if (ativo >= 0)
      input.setAttribute("aria-activedescendant", `cmp-op-${ativo}`);
    else input.removeAttribute("aria-activedescendant");
  };
  const fechar = () => {
    lista.hidden = true;
    input.setAttribute("aria-expanded", "false");
    ativo = -1;
  };
  const atualizar = () => {
    if (!input.value.trim()) {
      fechar();
      return;
    }
    resultados = buscar(indice, input.value, 30)
      .filter((r) => r.codigo && !codigos.includes(r.codigo))
      .slice(0, 8);
    ativo = -1;
    lista.innerHTML = resultados.length
      ? resultados
          .map(
            (r, i) =>
              `<li id="cmp-op-${i}" role="option" aria-selected="false" data-i="${i}"><span>${esc(r.nome)}</span> <span class="busca-uf">${esc(r.detalhe)}</span></li>`,
          )
          .join("")
      : `<li class="busca-vazio" role="option" aria-disabled="true">Nenhuma cidade encontrada</li>`;
    lista.hidden = false;
    input.setAttribute("aria-expanded", "true");
    marcar();
  };
  const escolher = (i: number) => {
    const r = resultados[i];
    if (r?.codigo) irPara(adicionarCidade(codigos, r.codigo));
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

function cabecalhoCidades(cs: Cidade[]): string {
  return cs
    .map(
      (c) =>
        `<th scope="col" class="cmp-cidade-col" style="--cmp-cor:${c.cor}"><span class="cmp-cor-ponto" aria-hidden="true"></span><a href="${esc(hashMunicipio(c.codigo, c.nome))}">${esc(c.nome)}</a> <span class="cmp-uf">${esc(c.uf)}</span></th>`,
    )
    .join("");
}

function tabela(
  primeiraColuna: string,
  cs: Cidade[],
  linhas: string,
  classe = "",
): string {
  return (
    `<div class="tabela-rolagem"><table class="tabela cmp-tabela ${classe}">` +
    `<thead><tr><th scope="col">${esc(primeiraColuna)}</th>${cabecalhoCidades(cs)}</tr></thead>` +
    `<tbody>${linhas}</tbody></table></div>`
  );
}

interface LinhaResumo {
  rotulo: string;
  valores: (number | null)[];
  texto: string[];
  menorMelhor?: boolean;
}

function secaoResumo(dados: Dados, cs: Cidade[]): string {
  const rs = cs.map((c) => resumoCidade(dados, c.codigo)!);
  const ano = dados.meta.populacao.ano;
  const pos = (p: ResumoCidade["posBrTotal"]) =>
    p ? `${formatarInteiro(p.posicao)}º de ${formatarInteiro(p.de)}` : "–";
  const linhas: LinhaResumo[] = [
    {
      rotulo: "Total de veículos",
      valores: rs.map((r) => r.total),
      texto: rs.map((r) => inteiro(r.total)),
    },
    {
      rotulo: `População (${ano})`,
      valores: rs.map((r) => r.populacao),
      texto: rs.map((r) => formatarInteiro(r.populacao)),
    },
    {
      rotulo: "Veículos por 1.000 hab.",
      valores: rs.map((r) => r.porMil),
      texto: rs.map((r) => taxa(r.porMil)),
    },
    {
      rotulo: "Automóveis por 1.000 hab.",
      valores: rs.map((r) => r.automoveisPorMil),
      texto: rs.map((r) => taxa(r.automoveisPorMil)),
    },
    {
      rotulo: "Motocicletas por 1.000 hab.",
      valores: rs.map((r) => r.motosPorMil),
      texto: rs.map((r) => taxa(r.motosPorMil)),
    },
    {
      rotulo: "Posição no estado (total)",
      valores: rs.map((r) => r.posUfTotal?.posicao ?? null),
      texto: rs.map((r) => pos(r.posUfTotal)),
      menorMelhor: true,
    },
    {
      rotulo: "Posição no Brasil (total)",
      valores: rs.map((r) => r.posBrTotal?.posicao ?? null),
      texto: rs.map((r) => pos(r.posBrTotal)),
      menorMelhor: true,
    },
    {
      rotulo: "Posição no Brasil (por 1.000 hab.)",
      valores: rs.map((r) => r.posBrPorMil?.posicao ?? null),
      texto: rs.map((r) => pos(r.posBrPorMil)),
      menorMelhor: true,
    },
  ];
  const corpo = linhas
    .map((l) => {
      const lid = new Set(lideres(l.valores, l.menorMelhor));
      return (
        `<tr><th scope="row">${esc(l.rotulo)}</th>` +
        l.texto
          .map((t, i) =>
            celulaLider(
              "num",
              cs[i]!.nome,
              t,
              lid.has(i),
              l.menorMelhor === true,
            ),
          )
          .join("") +
        "</tr>"
      );
    })
    .join("");
  return (
    `<section class="secao"><h3>Resumo geral</h3>` +
    tabela("Indicador", cs, corpo) +
    `<p class="nota">Em destaque, o maior valor de cada linha (nas posições, a melhor posição). Dados de ${esc(formatarMes(dados.frota.mes))}.</p></section>`
  );
}

function frotaCidade(dados: Dados, codigo: string): Record<string, number> {
  const linha = dados.frota.municipios[codigo] ?? [];
  const frota = valoresPorTipoDeLinha(dados.frota.colunas, linha);
  const iTotal = dados.frota.colunas.indexOf("TOTAL");
  if (iTotal >= 0) frota.TOTAL = linha[iTotal] ?? 0;
  return frota;
}

function secaoTipos(dados: Dados, cs: Cidade[]): string {
  const linhas = distribuicaoTipos(
    dados,
    cs.map((c) => c.codigo),
  );
  const escopo = escopoRankingCidades(cs.map((c) => c.uf));
  const href = (coluna: string) => hrefRankingTipoVeiculo(coluna, escopo);
  const onde = escopo.uf
    ? `em ${escopo.uf}`
    : escopo.regiao
      ? `na região ${regiaoPorSlug(escopo.regiao)?.nome ?? escopo.regiao}`
      : "no Brasil";
  const corpo = linhas
    .map((l) => {
      const lid = new Set(lideres(l.valores.map((v) => v.pct)));
      const maiorPct = Math.max(0, ...l.valores.map((v) => v.pct ?? 0));
      const titulo = `Ver ranking de municípios por ${l.rotulo} ${onde}`;
      return (
        `<tr><th scope="row"><a class="tabela-posicao-link" href="${esc(href(l.coluna))}" title="${esc(titulo)}">${esc(l.rotulo)}</a></th>` +
        l.valores
          .map((v, i) => {
            const largura = maiorPct > 0 ? ((v.pct ?? 0) / maiorPct) * 100 : 0;
            const conteudo =
              `<span class="cmp-tipo-pct">${pctTxt(v.pct)}</span> <span class="cmp-tipo-qtd">${formatarInteiro(v.qtd)}</span>` +
              `<span class="cmp-barra" aria-hidden="true"><span style="width:${largura.toFixed(1)}%;background:${cs[i]!.cor}"></span></span>`;
            return celulaLider(
              "num cmp-tipo",
              cs[i]!.nome,
              conteudo,
              lid.has(i),
            );
          })
          .join("") +
        "</tr>"
      );
    })
    .join("");
  const composicao = renderizarComposicaoComparativa(
    cs.map((c) => ({
      rotulo: `${c.nome} – ${c.uf}`,
      frota: frotaCidade(dados, c.codigo),
      cor: c.cor,
    })),
  );
  return (
    `<section class="secao"><h3>Distribuição por tipo de veículo</h3>` +
    composicao +
    tabela("Tipo", cs, corpo, "cmp-tipos") +
    `<p class="nota">% da frota total da cidade e quantidade. Em destaque, a maior participação. As barras comparam a participação na frota (a maior vale 100%).</p></section>`
  );
}

// ---------- evolução ----------

type ModoGrafico = "indice" | "absoluto";
let modoGrafico: ModoGrafico = "indice";

interface SerieCidade {
  cidade: Cidade;
  serie: ValorSerie[] | null;
}

function svgComparacao(
  meses: string[],
  indices: number[],
  series: SerieCidade[],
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
      const c = series[s]!.cidade;
      const traco = TRACOS[s % TRACOS.length]!;
      const estilo = `stroke:${c.cor}${traco ? `;stroke-dasharray:${traco}` : ""}`;
      return (
        segmentos
          .map((seg) =>
            seg.length === 1
              ? `<circle cx="${x(seg[0]!.k).toFixed(1)}" cy="${y(seg[0]!.v).toFixed(1)}" r="3.5" fill="${c.cor}"/>`
              : `<path class="cmp-linha" style="${estilo}" d="${seg.map((p, j) => `${j ? "L" : "M"}${x(p.k).toFixed(1)},${y(p.v).toFixed(1)}`).join("")}"/>`,
          )
          .join("") +
        vals
          .map((v, k) =>
            v === null
              ? ""
              : `<circle class="cmp-ponto" data-s="${s}" cx="${x(k).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.6" fill="${c.cor}"/>`,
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
  const desc = series.map((s) => `${s.cidade.nome}`).join(", ");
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
  series: SerieCidade[],
): void {
  const indices = indicesDaVisao(meses, "anual", recortes);
  const cartoes = series
    .map((s, i) => {
      const g = s.serie ? crescimentoSerie(s.serie) : null;
      const desde = g ? mesCurto(meses[g.de]!) : "";
      return (
        `<div class="cmp-cartao-cresc" style="--cmp-cor:${s.cidade.cor}">` +
        `<dt>${amostra(s.cidade, i)} ${nomeCurto(s.cidade)}</dt>` +
        (g
          ? `<dd>${esc(formatarVariacaoPct(g.pct))}<span class="sub">${formatarInteiro(g.inicio)} → ${formatarInteiro(g.fim)} veículos, desde ${esc(desde)}</span></dd>`
          : `<dd>–<span class="sub">sem dados históricos</span></dd>`) +
        `</div>`
      );
    })
    .join("");
  const tardias = series.filter(
    (s) => s.serie && s.serie.some((v) => v === null),
  );
  const notaTardia = tardias.length
    ? ` ${tardias.map((s) => esc(s.cidade.nome)).join(", ")} só tem dados a partir de ${esc(
        mesCurto(meses[s0(tardias[0]!.serie!)] ?? ""),
      )}; o índice dessa cidade usa esse mês como base 100.`
    : "";
  el.innerHTML =
    `<section class="secao evolucao">${cabecalhoEvolucao("Evolução da frota (2013–2026)")}` +
    `<div class="ev-controles cmp-modos" role="group" aria-label="Escala do gráfico">` +
    `<label><input type="radio" name="cmp-modo" value="indice"${modoGrafico === "indice" ? " checked" : ""} /> Índice (2013 = 100)</label>` +
    `<label><input type="radio" name="cmp-modo" value="absoluto"${modoGrafico === "absoluto" ? " checked" : ""} /> Total absoluto</label></div>` +
    `<ul class="cmp-legenda">${series.map((s, i) => `<li>${amostra(s.cidade, i)} ${nomeCurto(s.cidade)}</li>`).join("")}</ul>` +
    `<div class="ev-grafico cmp-grafico"></div>` +
    `<dl class="cmp-crescimento">${cartoes}</dl>` +
    `<p class="nota">Total de veículos em dezembro de cada ano e no mês mais recente. O índice facilita comparar cidades de tamanhos diferentes.${notaTardia}</p></section>`;
  const area = el.querySelector<HTMLElement>(".cmp-grafico")!;
  const dica = document.createElement("div");
  dica.className = "ev-dica";
  dica.hidden = true;
  area.appendChild(dica);
  let ativo = -1;
  const mostrar = (k: number) => {
    const svg = area.querySelector("svg")!;
    const alvo = svg.querySelector<SVGRectElement>(`rect[data-k="${k}"]`);
    if (!alvo) return;
    ativo = k;
    const idx = indices[k]!;
    const linhas = [`<strong>${esc(mesCurto(meses[idx]!))}</strong>`];
    series.forEach((s, i) => {
      const base = s.serie ?? [];
      const v = base[idx] ?? null;
      const ind = s.serie ? indiceBase100(s.serie)[idx] : null;
      linhas.push(
        `${amostra(s.cidade, i)} ${esc(s.cidade.nome)}: ` +
          (v === null
            ? "sem dados"
            : `${formatarInteiro(v)}${ind === null || ind === undefined ? "" : ` (índice ${umaCasa.format(ind)})`}`),
      );
    });
    dica.innerHTML = linhas.join("<br>");
    dica.hidden = false;
    const guia = svg.querySelector<SVGLineElement>(".ev-guia")!;
    const cx =
      Number(alvo.getAttribute("x")) + Number(alvo.getAttribute("width")) / 2;
    guia.setAttribute("x1", cx.toFixed(1));
    guia.setAttribute("x2", cx.toFixed(1));
    guia.removeAttribute("hidden");
    const escala =
      svg.getBoundingClientRect().width / svg.viewBox.baseVal.width || 1;
    const px = cx * escala;
    dica.style.left = `${Math.max(0, Math.min(area.clientWidth - dica.offsetWidth, px - dica.offsetWidth / 2))}px`;
    dica.style.top = "4px";
  };
  const esconder = () => {
    dica.hidden = true;
    ativo = -1;
    area.querySelector<SVGLineElement>(".ev-guia")?.setAttribute("hidden", "");
  };
  const desenhar = () => {
    area.querySelector("svg")?.remove();
    area.insertAdjacentHTML(
      "afterbegin",
      svgComparacao(meses, indices, series, modoGrafico, area.clientWidth),
    );
    esconder();
  };
  area.addEventListener("pointermove", (ev) => {
    const t = (ev.target as Element).closest?.("[data-k]");
    if (t) mostrar(Number((t as HTMLElement).dataset.k));
  });
  area.addEventListener("pointerleave", esconder);
  area.addEventListener("keydown", (ev) => {
    if (!(ev.target as Element).classList?.contains("cmp-svg")) return;
    if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
      ev.preventDefault();
      const passo = ev.key === "ArrowLeft" ? -1 : 1;
      const base = ativo < 0 ? indices.length - 1 : ativo;
      mostrar(Math.min(indices.length - 1, Math.max(0, base + passo)));
    } else if (ev.key === "Escape") esconder();
  });
  el.querySelectorAll<HTMLInputElement>('input[name="cmp-modo"]').forEach((r) =>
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

function s0(serie: ValorSerie[]): number {
  return Math.max(
    0,
    serie.findIndex((v) => v !== null),
  );
}

async function preencherEvolucao(
  raiz: HTMLElement,
  cs: Cidade[],
): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(".cmp-evolucao");
  if (!el) return;
  try {
    const ufs = [...new Set(cs.map((c) => c.uf))];
    const [meta, ...arqs] = await Promise.all([
      carregarMetaHistorico(),
      ...ufs.map((u) => carregarUfHistorico(u)),
    ]);
    if (!el.isConnected) return;
    const series: SerieCidade[] = cs.map((c) => {
      const arq = arqs[ufs.indexOf(c.uf)]!;
      const s = seriesDoMunicipio(arq, c.codigo);
      return { cidade: c, serie: s?.TOTAL ?? null };
    });
    montarEvolucao(el, meta.meses, meta.recortes, series);
    el.removeAttribute("aria-busy");
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = `<section class="secao"><h3>Evolução da frota (2013–2026)</h3><p>Não foi possível carregar a série histórica.</p></section>`;
      el.removeAttribute("aria-busy");
    }
  }
}

// ---------- marcas, modelos e idade ----------

async function preencherMarcas(raiz: HTMLElement, cs: Cidade[]): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(".cmp-mm");
  if (!el) return;
  try {
    const indice = await carregarIndice();
    const frotas = await Promise.all(
      cs.map((c) => carregarMunicipioMM(indice, c.uf, c.codigo)),
    );
    if (!el.isConnected) return;
    const anoRef = Number(indice.mes.slice(0, 4));
    const resumos = frotas.map((f) => (f ? resumirAnos(f.anos, anoRef) : null));
    const totais = frotas.map((f) =>
      f ? f.modelos.reduce((a, m) => a + m.qtd, 0) : 0,
    );
    const mapasPorMarca = frotas.map((f) =>
      f ? somarPorMarca(f.modelos, indice) : null,
    );
    const marcas = mapasPorMarca.map((mapa, k) =>
      mapa
        ? topItens(
            [...mapa]
              .filter(([id]) => indice.marcas[id]!.grupo !== "sem_informacao")
              .map(([id, qtd]) => ({
                chave: String(id),
                rotulo: indice.marcas[id]!.nome,
                qtd,
              })),
            totais[k]!,
          )
        : [],
    );
    const modelos = frotas.map((f, k) =>
      f
        ? topItens(
            f.modelos
              .filter(
                (m) => indice.modelos[m.modelo]!.grupo !== "sem_informacao",
              )
              .map((m) => {
                const mo = indice.modelos[m.modelo]!;
                return {
                  chave: String(m.modelo),
                  rotulo: `${indice.marcas[mo.marca]!.nome} ${mo.nome}`,
                  qtd: m.qtd,
                };
              }),
            totais[k]!,
          )
        : [],
    );
    const linhaNum = (
      rotulo: string,
      vals: (number | null)[],
      fmt: (v: number | null) => string,
      menorMelhor = false,
    ) => {
      const lid = new Set(lideres(vals, menorMelhor));
      return (
        `<tr><th scope="row">${esc(rotulo)}</th>` +
        vals
          .map((v, i) =>
            celulaLider("num", cs[i]!.nome, fmt(v), lid.has(i), menorMelhor),
          )
          .join("") +
        "</tr>"
      );
    };
    const linhaTop = (
      titulo: string,
      tops: ReturnType<typeof topItens>[],
      link: (chave: string) => string,
    ) =>
      [0, 1, 2, 3, 4]
        .map(
          (k) =>
            `<tr><th scope="row">${k === 0 ? esc(titulo) + " " : ""}${k + 1}º</th>` +
            tops
              .map((t, i) => {
                const it = t[k];
                return `<td class="cmp-top" data-rotulo="${esc(cs[i]!.nome)}">${
                  it
                    ? `${link(it.chave)}<span class="cmp-top-pct">${pctTxt(it.pct)}</span>`
                    : "–"
                }</td>`;
              })
              .join("") +
            "</tr>",
        )
        .join("");
    const linkMarca = (ch: string) => {
      const m = indice.marcas[Number(ch)]!;
      return `<a href="${esc(hashMarca(m.slug))}">${esc(m.nome)}</a>`;
    };
    const linkModelo = (ch: string) => {
      const m = indice.modelos[Number(ch)]!;
      const marca = indice.marcas[m.marca]!;
      return `<a href="${esc(hashModelo(marca.slug, m.slug))}">${esc(`${marca.nome} ${m.nome}`)}</a>`;
    };
    const corpo =
      linhaNum(
        "Idade média da frota",
        resumos.map((r) => r?.idadeMedia ?? null),
        (v) => (v === null ? "–" : `${formatarDecimal(v)} anos`),
        true,
      ) +
      linhaNum(
        "Idade mediana",
        resumos.map((r) => r?.idadeMediana ?? null),
        (v) => (v === null ? "–" : `${formatarDecimal(v)} anos`),
        true,
      ) +
      linhaNum(
        "Com até 5 anos",
        resumos.map((r) => (r && r.total ? r.ate5 * 100 : null)),
        pctTxt,
      ) +
      linhaNum(
        "Com mais de 20 anos",
        resumos.map((r) => (r && r.total ? r.mais20 * 100 : null)),
        pctTxt,
      ) +
      linhaTop("Marca", marcas, linkMarca) +
      linhaTop("Modelo", modelos, linkModelo);
    const htmlExclusivos = renderizarSecoesExclusivosComparacao(
      indice,
      mapasPorMarca,
      cs.map((c) => c.nome),
      {
        escopo: "em cada cidade",
        envolverTabela: (primeira, corpoExc) => tabela(primeira, cs, corpoExc),
      },
    );
    el.innerHTML =
      `<section class="secao"><h3>Marcas, modelos e idade da frota</h3>` +
      tabela("Indicador", cs, corpo, "cmp-mm-tabela") +
      `<p class="nota">Idade calculada pelo ano de fabricação, com referência em ${anoRef}. Nas idades, o destaque marca a frota mais nova. Marcas e modelos: % da frota da cidade (RENAVAM, ${esc(formatarMes(indice.mes))}).</p></section>` +
      htmlExclusivos;
    el.removeAttribute("aria-busy");
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = `<section class="secao"><h3>Marcas, modelos e idade da frota</h3><p>Não foi possível carregar marcas e modelos.</p></section>`;
      el.removeAttribute("aria-busy");
    }
  }
}

// ---------- perfil da frota ----------

const TITULO_PERFIL = "Perfil da frota";

/** Valor de uma categoria de uma dimensão de um município (0 sem dados ou ausente). */
function qtdDim(
  d: DimensoesMunicipio | null,
  dim: string,
  slug: string,
): number {
  return d?.categorias[dim]?.get(slug) ?? 0;
}

/**
 * Categorias de uma dimensão lado a lado entre os municípios comparados.
 * `ordemOriginal`: mantém a ordem do meta (senão ordena pela soma das quantidades,
 * maior primeiro). Linhas zeradas em todos os municípios são ocultadas.
 * `base`: "dimensao" usa a soma da própria dimensão de cada município;
 * "frota" usa a frota total de cada município.
 */
function categoriasComparadas(
  meta: MetaDim,
  dim: string,
  dims: (DimensoesMunicipio | null)[],
  opcoes: {
    excluir?: string[];
    n?: number;
    ordemOriginal?: boolean;
    base?: "dimensao" | "frota";
  } = {},
): { slug: string; rotulo: string }[] {
  const excluir = opcoes.excluir ?? [];
  let cats = (meta.dimensoes[dim]?.categorias ?? []).filter(
    (c) => !excluir.includes(c.slug),
  );
  cats = cats.filter((c) => dims.some((d) => qtdDim(d, dim, c.slug) > 0));
  if (!opcoes.ordemOriginal) {
    const total = (slug: string) =>
      dims.reduce((a, d) => a + qtdDim(d, dim, slug), 0);
    cats = [...cats].sort(
      (a, b) =>
        total(b.slug) - total(a.slug) ||
        a.rotulo.localeCompare(b.rotulo, "pt-BR"),
    );
  }
  return cats.slice(0, opcoes.n ?? cats.length);
}

/**
 * HTML da seção "Perfil da frota" do comparador de municípios: Combustível e Cor
 * (como antes) e, em seguida, Potência, Espécie, Eixos e Restrições.
 */
export function htmlPerfilComparacao(
  meta: MetaDim,
  cs: readonly { nome: string }[],
  dims: (DimensoesMunicipio | null)[],
): string {
  const linhaPct = (
    rotulo: string,
    vals: ({ qtd: number; pct: number | null } | undefined)[],
  ) => {
    const lid = new Set(lideres(vals.map((v) => v?.pct ?? null)));
    return (
      `<tr><th scope="row">${esc(rotulo)}</th>` +
      vals
        .map((v, i) =>
          celulaLider(
            "num",
            cs[i]!.nome,
            v
              ? `${pctTxt(v.pct)} <span class="cmp-tipo-qtd">${formatarInteiro(v.qtd)}</span>`
              : "–",
            lid.has(i),
          ),
        )
        .join("") +
      "</tr>"
    );
  };
  const comb = dims.map((d) => gruposCombustivel(d?.categorias.combustivel));
  const linhasComb = GRUPOS_ROTULOS.map((rotulo, g) =>
    linhaPct(
      rotulo,
      comb.map((c, k) => (dims[k] ? c[g] : undefined)),
    ),
  ).join("");
  const cores = dims.map((d) => {
    const m = d?.categorias.cor;
    if (!m) return [];
    const cats = meta.dimensoes.cor?.categorias ?? [];
    const total = [...m.values()].reduce((a, b) => a + b, 0);
    return topItens(
      cats
        .filter((c) => !["sem-informacao", "nao-identificado"].includes(c.slug))
        .map((c) => ({
          chave: c.slug,
          rotulo: c.rotulo,
          qtd: m.get(c.slug) ?? 0,
        })),
      total,
      3,
    );
  });
  const linhasCor = [0, 1, 2]
    .map(
      (k) =>
        `<tr><th scope="row">${k + 1}ª cor</th>` +
        cores
          .map((t, i) => {
            const it = t[k];
            return `<td class="cmp-top" data-rotulo="${esc(cs[i]!.nome)}">${
              it
                ? `${esc(it.rotulo)}<span class="cmp-top-pct">${pctTxt(it.pct)}</span>`
                : "–"
            }</td>`;
          })
          .join("") +
        "</tr>",
    )
    .join("");

  // Frota total de cada município: soma de uma dimensão que conta cada veículo
  // uma vez (combustível; se faltar, espécie ou potência).
  const frotaTotal = (d: DimensoesMunicipio | null): number => {
    if (!d) return 0;
    for (const dim of ["combustivel", "especie", "potencia"]) {
      const m = d.categorias[dim];
      if (m) return soma(m.values());
    }
    return 0;
  };
  const tabelaDim = (
    titulo: string,
    dim: string,
    opcoes: Parameters<typeof categoriasComparadas>[3] = {},
    nota = "",
  ) => {
    const cats = categoriasComparadas(meta, dim, dims, opcoes);
    const linhas = cats
      .map((c) =>
        linhaPct(
          c.rotulo,
          dims.map((d) => {
            const m = d?.categorias[dim];
            if (!d || !m) return undefined;
            const qtd = m.get(c.slug) ?? 0;
            const total =
              opcoes.base === "frota" ? frotaTotal(d) : soma(m.values());
            return { qtd, pct: total > 0 ? (qtd / total) * 100 : null };
          }),
        ),
      )
      .join("");
    return (
      tabela(titulo, cs as Cidade[], linhas) +
      (nota ? `<p class="nota">${nota}</p>` : "")
    );
  };
  const espaco = `<div class="cmp-espaco"></div>`;
  return (
    `<section class="secao"><h3>${TITULO_PERFIL}</h3>` +
    tabela("Combustível", cs as Cidade[], linhasComb) +
    espaco +
    tabela("Cor", cs as Cidade[], linhasCor) +
    espaco +
    tabelaDim("Potência", "potencia", { ordemOriginal: true }, NOTA_POTENCIA) +
    espaco +
    tabelaDim("Espécie", "especie", { n: 10 }) +
    espaco +
    tabelaDim("Eixos", "eixos", { ordemOriginal: true }) +
    espaco +
    tabelaDim(
      "Restrições",
      "restricao",
      { excluir: ["sem-restricao"], n: 8, base: "frota" },
      NOTA_RESTRICOES,
    ) +
    `<p class="nota">% da frota da cidade e quantidade (${esc(formatarMes(meta.mes))}). Elétrico / híbrido soma todas as combinações com eletricidade. Em destaque, a maior participação.</p></section>`
  );
}

const NOTA_POTENCIA =
  "Potência em cv. A cilindrada não está nos dados abertos usados aqui.";
const NOTA_RESTRICOES =
  'Um veículo pode ter mais de uma restrição. As porcentagens usam a frota de cada cidade como base; "Sem restrição" não é mostrada.';

async function preencherPerfil(raiz: HTMLElement, cs: Cidade[]): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(".cmp-perfil");
  if (!el) return;
  try {
    const ufs = [...new Set(cs.map((c) => c.uf))];
    const [meta, ...arqs] = await Promise.all([
      carregarMetaDim(),
      ...ufs.map((u) => carregarUfDim(u)),
    ]);
    if (!el.isConnected) return;
    const dims: (DimensoesMunicipio | null)[] = cs.map((c) =>
      decodificarDimensoes(meta, arqs[ufs.indexOf(c.uf)]!.municipios[c.codigo]),
    );
    el.innerHTML = htmlPerfilComparacao(meta, cs, dims);
    el.removeAttribute("aria-busy");
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = `<section class="secao"><h3>${TITULO_PERFIL}</h3><p>Não foi possível carregar o perfil da frota.</p></section>`;
      el.removeAttribute("aria-busy");
    }
  }
}

const GRUPOS_ROTULOS = [
  "Flex (álcool/gasolina)",
  "Gasolina",
  "Diesel",
  "Elétrico / híbrido",
  "Álcool",
];

// ---------- página ----------

let indiceCidades: ItemBusca[] | null = null;

function municipiosParaSorteio(dados: Dados): MunicipioParaCompararAleatorio[] {
  const totais = valoresPorCodigo(dados.frota, "TOTAL");
  return Object.entries(dados.municipios).map(([codigo, m]) => ({
    codigo,
    populacao: m.populacao,
    frota: totais.get(codigo) ?? 0,
  }));
}

export function renderizarComparador(
  container: HTMLElement,
  dados: Dados,
  codigosPedidos: readonly string[],
): void {
  const codigos = codigosPedidos.filter((c) => dados.municipios[c]);
  const cs = cidades(dados, codigos);
  const botaoSortear = botaoSortearComparacao(
    Object.keys(dados.municipios).length,
    "data-cmp-sortear-mun",
    "Sortear municípios",
    "Sortear duas cidades distintas para comparar",
  );
  const botaoInverter = botaoInverterOrdem(
    cs.length,
    "data-cmp-inverter-ordem-mun",
    "cidades",
  );
  const atalhoEstados = htmlAtalhoEscalonamento(
    linkCompararEstadosDosMunicipios(cs),
  );
  const voltar =
    `<p class="cmp-voltar"><a href="${esc(linkMapa())}" data-voltar>← Voltar ao mapa</a> · ${botaoCopiarLink()}${cs.length >= 2 ? " · " + botaoCopiarResumo() + " · " + botaoBaixarCsv() + " · " + botaoBaixarCartao() : ""} · ${botaoImprimir()}` +
    (botaoSortear ? ` · ${botaoSortear}` : "") +
    (botaoInverter ? ` · ${botaoInverter}` : "") +
    (atalhoEstados ? ` · ${atalhoEstados}` : "") +
    `</p>`;
  const titulo =
    cs.length >= 2 ? cs.map((c) => c.nome).join(" × ") : "Comparar cidades";
  let html =
    voltar +
    abasComparar("cidades") +
    `<header class="municipio-cabecalho"><h2 class="municipio-titulo">${
      cs.length >= 2 ? "Comparando: " : ""
    }${esc(titulo)}</h2>` +
    `<p class="municipio-sub">Compare até ${MAX_CIDADES} cidades lado a lado. Dados de ${esc(formatarMes(dados.frota.mes))}.</p></header>` +
    seletor(cs, codigos) +
    htmlFavoritasComparar(dados, codigos) +
    exemplos(dados, cs);
  if (cs.length >= 2) {
    html +=
      secaoResumo(dados, cs) +
      secaoTipos(dados, cs) +
      `<div class="cmp-evolucao" aria-busy="true"><section class="secao"><h3>Evolução da frota (2013–2026)</h3><p class="carregando-mm">Carregando a série histórica…</p></section></div>` +
      `<div class="cmp-mm" aria-busy="true"><section class="secao"><h3>Marcas, modelos e idade da frota</h3><p class="carregando-mm">Carregando marcas e modelos…</p></section></div>` +
      `<div class="cmp-perfil" aria-busy="true"><section class="secao"><h3>${TITULO_PERFIL}</h3><p class="carregando-mm">Carregando o perfil da frota…</p></section></div>`;
  } else if (cs.length === 1) {
    html += `<p class="cmp-vazio">Escolha mais uma cidade para começar a comparação.</p>`;
  }
  container.innerHTML = html;
  document.title =
    cs.length >= 2
      ? tituloPagina(titulo, "Comparar cidades")
      : tituloPagina("Comparar cidades");
  indiceCidades ??= criarIndice(dados.municipios);
  ligarSeletor(container, codigos, indiceCidades);
  container
    .querySelector("[data-cmp-sortear-mun]")
    ?.addEventListener("click", () => {
      const hash = sortearComparacaoMunicipios(
        municipiosParaSorteio(dados),
        codigos,
      );
      if (!hash) return;
      window.location.hash = hash;
    });
  container
    .querySelector("[data-cmp-inverter-ordem-mun]")
    ?.addEventListener("click", () => {
      window.location.hash = hashCompararAtualizarCidades(
        window.location.hash,
        inverterOrdem(codigos),
      );
    });
  if (cs.length >= 2) {
    conectarCopiarResumo(container, () => {
      const rs = cs.map((c) => resumoCidade(dados, c.codigo)!);
      return resumoTextoComparacaoTerritorial({
        escopo: "municipios",
        mes: dados.frota.mes,
        itens: cs.map((c, i) => {
          const r = rs[i]!;
          const frota = frotaCidade(dados, c.codigo);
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
    void preencherEvolucao(container, cs);
    void preencherMarcas(container, cs);
    void preencherPerfil(container, cs);
  }
}

/** Entrada do comparador: escolhe a aba (cidades, estados, regiões, marcas ou modelos). */
export function renderizarComparadorAba(
  container: HTMLElement,
  dados: Dados,
  aba: AbaComparar,
  cidadesPedidas: readonly string[],
  itens: readonly string[],
): void {
  if (aba === "cidades") renderizarComparador(container, dados, cidadesPedidas);
  else if (aba === "estados")
    void import("./pagina-comparar-estados").then((m) =>
      m.renderizarComparadorEstados(container, dados, itens),
    );
  else if (aba === "regioes")
    void import("./pagina-comparar-regioes").then((m) =>
      m.renderizarComparadorRegioes(container, dados, itens),
    );
  else void renderizarComparadorMM(container, dados, aba, itens);
}
