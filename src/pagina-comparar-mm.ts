/** Abas Marcas e Modelos do comparador (#/comparar/marcas e #/comparar/modelos). */

import type { Dados } from "./dados";
import { formatarInteiro, formatarMes, formatarPorMil } from "./format";
import { mostrarErroRede } from "./erro-rede";
import { esc } from "./html";
import { buscar, criarIndiceVeiculos } from "./busca";
import type { ItemBusca } from "./busca";
import {
  HASH_EXCLUSIVOS,
  hashEstado,
  hashMarca,
  hashModelo,
  hashMunicipio,
} from "./rotas";
import { botaoCopiarCartao, botaoSoBaixarCartao } from "./cartao-resumo-botao";
import { botaoCartaoImagem, ligarCartaoImagem } from "./cartao-imagem-botao";
import { botaoCopiarLink } from "./copiar-link";
import { botaoCopiarResumo, conectarCopiarResumo } from "./copiar-resumo";
import { resumoTextoComparacaoFrota } from "./copiar-resumo-paginas";
import { botaoBaixarCsv } from "./csv";
import { botaoImprimir } from "./imprimir";
import {
  botaoInverterSelecao,
  envolverDetalheComparar,
  fichasComInverterEntre,
  htmlAcoesSecundariasTopoComparar,
  htmlMaisAcoes,
  ligarDetalhesImpressao,
  ligarMaisAcoes,
} from "./comparar-ui";
import "./comparar-duelo-moderno.css";
import "./duelo-modelos-moderno.css";
import { aplicarMetaSeo, aplicarWebPageJsonLd, metaPorRota } from "./seo-meta";
import { tituloPagina } from "./titulos";
import { lerComModeloDoHash, NOTA_COM_MODELO_LISTA } from "./dados-mm";
import { htmlCheckboxComModelo } from "./filtro-modelo";
import { anos, pct } from "./municipio-mm";
import { carregarIndice, carregarMarca } from "./mm";
import type { IndiceMM } from "./mm";
import type { Geografia } from "./mm-geo";
import { carregarFotos, chaveModelo, legendaFoto } from "./fotos";
import type { Foto } from "./fotos";
import {
  EXEMPLOS_COMPARAR_MM,
  MAX_ITENS,
  adicionarItem,
  contarEstadosLiderados,
  dadosDoItem,
  distribuicaoRegioes,
  hashCompararMM,
  celulaLider,
  hashCompararMMAtualizarItens,
  inverterOrdem,
  lideres,
  marcarCompararMmModerno,
  montarGeo,
  moverItem,
  removerItem,
  resolverItens,
  resumoMM,
  topEstados,
  topModelosDaMarcaComparar,
  topMunicipios,
  totaisMarcaComModelo,
} from "./comparar-mm";
import type { AbaMM, DadosItem, ItemMM, TopLugar } from "./comparar-mm";
import {
  botaoInverterOrdem,
  botaoSortearComparacao,
  listarElegiveisCompararMM,
  sortearComparacaoMM,
} from "./comparar-mm-aleatorio";
import {
  htmlAtalhoEscalonamento,
  linkCompararMarcasDosModelos,
  linkCompararModelosLideresDasMarcas,
} from "./comparar-escalonamento";
import {
  buscarCatalogoExclusivoDeChave,
  renderizarOrigemClicavel,
  type ItemCatalogoExclusivo,
} from "./exclusivos";
import {
  calcularPlacarMM,
  chipsMarcasPopulares,
  hashPesquisaDaComparacaoMM,
  htmlAcoesRapidasDuelo,
  htmlChipsComparar,
  htmlPlacarComparacao,
} from "./comparar-ranking-ux";
import { htmlExemplosDueloVazio } from "./comparar-exemplos-moderno";
import { listarElegiveisDuelo, sortearDueloAleatorio } from "./duelo-sugestoes";
import { htmlOrientacaoComparar } from "./comparar-navegacao";

/** Escopo do CSS `duelo-modelos-moderno.css` (só `#/comparar/modelos`). */
export const CLASSE_DUELO_MODELOS_MODERNO = "duelo-modelos-moderno";

/** Liga/desliga o polimento visual dedicado do Duelo de Modelos. */
export function marcarDueloModelosModerno(
  container: Element | null | undefined,
  ativo: boolean,
): void {
  if (!container?.classList) return;
  container.classList.toggle(CLASSE_DUELO_MODELOS_MODERNO, ativo);
}

const CORES = ["#1f6feb", "#d9480f", "#8250df"];

const EXEMPLOS = EXEMPLOS_COMPARAR_MM;

const fracao = (v: number | null) => (v === null ? "–" : pct(v * 100, 100));

interface Coluna {
  item: ItemMM;
  cor: string;
}

/** Selo discreto (categoria + origem), no estilo de `pagina-mm`. */
function seloExclusivoHtml(info: ItemCatalogoExclusivo | null): string {
  if (!info) return "";
  return (
    `<p class="exc-selo-mm">` +
    `<a class="exc-selo-link" href="${esc(info.hrefCategoria)}">Exclusivos · ${esc(info.rotuloCategoria)}</a>` +
    `<span class="exc-selo-origem">${renderizarOrigemClicavel(info.origem)}</span>` +
    `</p>`
  );
}

function temExclusivo(cols: Coluna[]): boolean {
  return cols.some((c) => !!buscarCatalogoExclusivoDeChave(c.item.chave));
}

function linkExplorarExclusivos(cols: Coluna[]): string {
  if (!temExclusivo(cols)) return "";
  return (
    `<p class="nota cmp-exc-explorar">` +
    `<a href="${HASH_EXCLUSIVOS}">Explorar todas em Marcas exclusivas →</a>` +
    `</p>`
  );
}

let geoCache: { dados: Dados; geo: Geografia } | null = null;
function geografia(dados: Dados): Geografia {
  if (geoCache?.dados !== dados) geoCache = { dados, geo: montarGeo(dados) };
  return geoCache.geo;
}

let renderAtual = 0;

const rotulo = (aba: AbaMM) => (aba === "marcas" ? "marca" : "modelo");
const rotuloPlural = (aba: AbaMM) => (aba === "marcas" ? "marcas" : "modelos");

function hashItem(aba: AbaMM, chave: string, comModelo = false): string {
  if (aba === "marcas") return hashMarca(chave, { comModelo });
  const [m, mo] = chave.split("/");
  return hashModelo(m!, mo!);
}

/** Abas Cidades | Estados | Regiões | Marcas | Modelos. */
export function abasComparar(
  ativa: "cidades" | "estados" | "regioes" | AbaMM,
): string {
  const aba = (chave: string, href: string, texto: string) =>
    '<a class="aba-ranking' +
    (chave === ativa ? " aba-ativa" : "") +
    '" href="' +
    href +
    '"' +
    (chave === ativa ? ' aria-current="page"' : "") +
    ">" +
    texto +
    "</a>";
  return (
    '<nav class="abas-ranking abas-comparar" aria-label="O que comparar">' +
    aba("cidades", "#/comparar", "Municípios") +
    aba("estados", "#/comparar/estados", "Estados") +
    aba("regioes", "#/comparar/regioes", "Regiões") +
    aba("marcas", "#/comparar/marcas", "Marcas") +
    aba("modelos", "#/comparar/modelos", "Modelos") +
    "</nav>"
  );
}

function irPara(aba: AbaMM, lista: readonly string[], comModelo = false): void {
  window.location.hash = hashCompararMM(aba, lista, {
    comModelo: comModelo && aba === "marcas",
  });
}

/** Preserva `?com_modelo=1` ao mexer na lista (só na aba marcas). */
function comModeloAtual(aba: AbaMM): boolean {
  return aba === "marcas" && lerComModeloDoHash(window.location.hash);
}

// ---------- seleção ----------

function seletor(
  aba: AbaMM,
  cols: Coluna[],
  chaves: string[],
  comModelo = false,
): string {
  const fichasLi = cols.map((c, i) => {
    const exc = buscarCatalogoExclusivoDeChave(c.item.chave);
    const selo = exc
      ? '<a class="exc-selo-link cmp-exc-chip" href="' +
        esc(exc.hrefCategoria) +
        '" title="' +
        esc(exc.origem) +
        '">Exclusivos · ' +
        esc(exc.rotuloCategoria) +
        "</a>"
      : "";
    return (
      '<li class="cmp-ficha" style="--cmp-cor:' +
      c.cor +
      '">' +
      '<a href="' +
      esc(hashItem(aba, c.item.chave, comModelo)) +
      '">' +
      esc(c.item.nome) +
      "</a>" +
      selo +
      '<span class="cmp-ficha-acoes">' +
      (cols.length > 1
        ? '<button type="button" data-mm-mover="-1" data-i="' +
          i +
          '" aria-label="Mover ' +
          esc(c.item.nome) +
          ' para a esquerda"' +
          (i === 0 ? " disabled" : "") +
          ">←</button>" +
          '<button type="button" data-mm-mover="1" data-i="' +
          i +
          '" aria-label="Mover ' +
          esc(c.item.nome) +
          ' para a direita"' +
          (i === cols.length - 1 ? " disabled" : "") +
          ">→</button>"
        : "") +
      '<button type="button" data-mm-remover="' +
      esc(c.item.chave) +
      '" aria-label="Remover ' +
      esc(c.item.nome) +
      '">×</button>' +
      "</span></li>"
    );
  });
  const tituloInverter =
    aba === "marcas" ? "Inverter A e B (marcas)" : "Inverter A e B";
  const fichas = fichasComInverterEntre(
    fichasLi,
    botaoInverterSelecao(cols.length, "data-mm-inverter-ordem", tituloInverter),
  );
  const r = rotulo(aba);
  const campo =
    chaves.length < MAX_ITENS
      ? '<div class="cmp-busca busca">' +
        '<label class="sr-only" for="cmp-mm-busca">' +
        (cols.length ? "Adicionar " : "Escolher ") +
        r +
        "</label>" +
        '<input id="cmp-mm-busca" type="search" placeholder="' +
        (cols.length ? "Adicionar " : "Escolher ") +
        r +
        '…" autocomplete="off" spellcheck="false"' +
        ' role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="cmp-mm-lista" />' +
        '<ul id="cmp-mm-lista" class="busca-lista" role="listbox" aria-label="Resultados" hidden></ul></div>'
      : '<p class="nota cmp-limite">Limite de ' +
        MAX_ITENS +
        " " +
        rotuloPlural(aba) +
        ". Remova " +
        (aba === "marcas" ? "uma" : "um") +
        " para trocar.</p>";
  return (
    '<div class="cmp-seletor">' +
    (fichas
      ? '<ul class="cmp-fichas" aria-label="Escolhidos">' + fichas + "</ul>"
      : "") +
    campo +
    "</div>"
  );
}

function exemplos(aba: AbaMM, indice: IndiceMM, cols: Coluna[]): string {
  // Com comparação ativa as sugestões vão para o `<details>` do topo (marcas).
  if (cols.length >= 2) return "";
  const existe = (chave: string) =>
    resolverItens(indice, aba, [chave]).length > 0;
  if (cols.length === 1) {
    const atual = cols[0]!.item.chave;
    const outras = [...new Set(EXEMPLOS[aba].flat())]
      .filter((c) => c !== atual && existe(c))
      .slice(0, 3)
      .map((c) => ({
        href: hashCompararMM(aba, [atual, c]),
        rotulo: resolverItens(indice, aba, [c])[0]!.nome,
      }));
    return htmlChipsComparar(
      "Comparar " + cols[0]!.item.nome + " com:",
      outras,
    );
  }
  if (aba === "marcas") {
    return htmlChipsComparar("Sugestões rápidas", chipsMarcasPopulares(existe));
  }
  // Estado vazio do Duelo: carros e motos em faixas separadas (slugs reais).
  return htmlExemplosDueloVazio(existe);
}

/** Sugestões de pares para o `<details>` quando a comparação de marcas está ativa. */
function exemplosRecolhidosMarcas(indice: IndiceMM, cols: Coluna[]): string {
  if (cols.length < 2) return "";
  const existe = (chave: string) =>
    resolverItens(indice, "marcas", [chave]).length > 0;
  return htmlChipsComparar("Outras comparações", chipsMarcasPopulares(existe));
}

function placarMM(
  aba: AbaMM,
  cols: Coluna[],
  ds: DadosItem[],
  geo: Geografia,
  nomesUf: Record<string, string>,
  frotaBr: number,
  popBr: number,
  comModelo: boolean,
): string {
  if (cols.length < 2) return "";
  const dueloUf = contarEstadosLiderados(geo, ds[0]!, ds[1]!);
  const lados = [0, 1].map((i) => {
    const r = resumoMM(ds[i]!, frotaBr, popBr);
    const lider = topEstados(geo, ds[i]!, nomesUf, 1)[0];
    return {
      nome: cols[i]!.item.nome,
      total: r.total,
      municipios: r.municipios,
      ufLider: lider?.uf ?? null,
      ufLiderNome: lider?.nome ?? null,
      ufLiderQtd: lider?.qtd ?? null,
      ufsPresentes: i === 0 ? dueloUf.ufsPresentesA : dueloUf.ufsPresentesB,
      ufsLideradas: i === 0 ? dueloUf.a : dueloUf.b,
    };
  });
  return htmlPlacarComparacao(
    lados[0]!.nome,
    lados[1]!.nome,
    calcularPlacarMM(lados[0]!, lados[1]!),
    "data-mm-inverter-ordem",
    hashPesquisaDaComparacaoMM(
      aba,
      cols.map((c) => c.item.chave),
      comModelo,
    ),
  );
}

/** Chave do item a partir do hash da busca ("#/marca/fiat" ou "#/modelo/fiat/uno"). */
function chaveDoResultado(aba: AbaMM, hash: string): string | null {
  if (aba === "marcas") {
    const m = /^#\/marca\/([a-z0-9-]+)$/.exec(hash);
    return m ? m[1]! : null;
  }
  const m = /^#\/modelo\/([a-z0-9-]+)\/([a-z0-9-]+)$/.exec(hash);
  return m ? m[1]! + "/" + m[2]! : null;
}

function ligarSeletor(
  raiz: HTMLElement,
  aba: AbaMM,
  chaves: string[],
  indiceBusca: ItemBusca[],
  comModelo = false,
): void {
  raiz
    .querySelectorAll<HTMLButtonElement>("[data-mm-remover]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        irPara(aba, removerItem(chaves, b.dataset.mmRemover!), comModelo),
      ),
    );
  raiz
    .querySelectorAll<HTMLButtonElement>("[data-mm-mover]")
    .forEach((b) =>
      b.addEventListener("click", () =>
        irPara(
          aba,
          moverItem(
            chaves,
            Number(b.dataset.i),
            Number(b.dataset.mmMover) as 1 | -1,
          ),
          comModelo,
        ),
      ),
    );
  const input = raiz.querySelector<HTMLInputElement>("#cmp-mm-busca");
  const lista = raiz.querySelector<HTMLUListElement>("#cmp-mm-lista");
  if (!input || !lista) return;
  let resultados: { chave: string; nome: string; detalhe: string }[] = [];
  let ativo = -1;
  const marcar = () => {
    lista.querySelectorAll<HTMLElement>("li[data-i]").forEach((li, i) => {
      li.setAttribute("aria-selected", String(i === ativo));
    });
    if (ativo >= 0)
      input.setAttribute("aria-activedescendant", "cmp-mm-op-" + ativo);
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
    const tipo = aba === "marcas" ? "marca" : "modelo";
    const vistos = new Set<string>();
    resultados = [];
    for (const r of buscar(indiceBusca, input.value, 60)) {
      if (r.tipo !== tipo) continue;
      const chave = chaveDoResultado(aba, r.hash);
      if (!chave || chaves.includes(chave) || vistos.has(chave)) continue;
      vistos.add(chave);
      resultados.push({ chave, nome: r.nome, detalhe: r.detalhe });
      if (resultados.length >= 8) break;
    }
    ativo = -1;
    lista.innerHTML = resultados.length
      ? resultados
          .map(
            (r, i) =>
              '<li id="cmp-mm-op-' +
              i +
              '" role="option" aria-selected="false" data-i="' +
              i +
              '"><span>' +
              esc(r.nome) +
              '</span> <span class="busca-uf">' +
              esc(r.detalhe) +
              "</span></li>",
          )
          .join("")
      : '<li class="busca-vazio" role="option" aria-disabled="true">Nada encontrado</li>';
    lista.hidden = false;
    input.setAttribute("aria-expanded", "true");
    marcar();
  };
  const escolher = (i: number) => {
    const r = resultados[i];
    if (r) irPara(aba, adicionarItem(chaves, r.chave), comModelo);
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

// ---------- conteúdo ----------

function cabecalho(aba: AbaMM, cols: Coluna[], comModelo = false): string {
  return cols
    .map((c) => {
      const selo = seloExclusivoHtml(
        buscarCatalogoExclusivoDeChave(c.item.chave),
      );
      return (
        '<th scope="col" class="cmp-cidade-col" style="--cmp-cor:' +
        c.cor +
        '"><span class="cmp-cor-ponto" aria-hidden="true"></span><a href="' +
        esc(hashItem(aba, c.item.chave, comModelo)) +
        '">' +
        esc(c.item.nome) +
        "</a>" +
        selo +
        "</th>"
      );
    })
    .join("");
}

function tabela(
  primeira: string,
  aba: AbaMM,
  cols: Coluna[],
  linhas: string,
  classe = "",
  comModelo = false,
): string {
  return (
    '<div class="tabela-rolagem"><table class="tabela cmp-tabela cmp-mm-tabela ' +
    classe +
    '"><thead><tr><th scope="col">' +
    esc(primeira) +
    "</th>" +
    cabecalho(aba, cols, comModelo) +
    "</tr></thead><tbody>" +
    linhas +
    "</tbody></table></div>"
  );
}

function celulas(
  cols: Coluna[],
  textos: string[],
  valores: (number | null)[],
  menorMelhor = false,
  classe = "",
): string {
  const lid = new Set(lideres(valores, menorMelhor));
  const base = classe ? `num ${classe}` : "num";
  return textos
    .map((t, i) =>
      celulaLider(base, cols[i]!.item.nome, t, lid.has(i), menorMelhor),
    )
    .join("");
}

function secaoFotos(cols: Coluna[], fotos: (Foto | null)[]): string {
  if (!fotos.some((f) => f)) return "";
  return (
    '<div class="cmp-fotos" style="--cmp-n:' +
    cols.length +
    '">' +
    cols
      .map((c, i) => {
        const f = fotos[i];
        return (
          '<figure class="cmp-foto" style="--cmp-cor:' +
          c.cor +
          '">' +
          (f
            ? '<img src="' +
              esc(f.url) +
              '" width="' +
              f.largura +
              '" height="' +
              f.altura +
              '" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="' +
              esc(c.item.nome) +
              '" data-foto-img />'
            : '<div class="cmp-foto-vazia" aria-hidden="true">sem foto</div>') +
          '<figcaption><a href="' +
          esc(hashItem("modelos", c.item.chave)) +
          '">' +
          esc(c.item.nome) +
          "</a>" +
          (f ? "<br />" + legendaFoto(f) : "") +
          "</figcaption></figure>"
        );
      })
      .join("") +
    "</div>"
  );
}

function notaComModelo(
  cols: Coluna[],
  dados: DadosItem[],
  comModelo: boolean,
): string {
  if (!comModelo) return "";
  const partes = dados
    .map((d, i) => {
      const ign = d.semModeloIgnorados;
      if (!ign || !(ign.total > 0)) return null;
      const nome = cols[i]!.item.nome;
      const senatran = d.item.total + ign.total;
      return (
        esc(nome) +
        ": " +
        formatarInteiro(senatran) +
        " → " +
        formatarInteiro(d.item.total) +
        " (" +
        formatarInteiro(ign.total) +
        " sem modelo ignorados)"
      );
    })
    .filter((x): x is string => x !== null);
  if (!partes.length) return "";
  return '<p class="nota mm-com-modelo-nota">' + partes.join(" · ") + "</p>";
}

function filtroComModeloHtml(
  aba: AbaMM,
  comModelo: boolean,
  qtdIgnoradosTotal: number,
): string {
  if (aba !== "marcas" || qtdIgnoradosTotal <= 0) return "";
  return (
    '<div class="lista-controles">' +
    htmlCheckboxComModelo({
      id: "cmp-mm-com-modelo",
      checked: comModelo,
      qtdIgnorados: qtdIgnoradosTotal,
    }) +
    "</div>"
  );
}

function secaoModelosPrincipais(
  aba: AbaMM,
  cols: Coluna[],
  indice: IndiceMM,
  comModelo: boolean,
): string {
  if (aba !== "marcas" || cols.length < 2) return "";
  const cartoes = cols
    .map((c) => {
      const top = topModelosDaMarcaComparar(indice, c.item.marca, 5, comModelo);
      const lista = top.length
        ? '<ol class="cmp-mm-top">' +
          top
            .map(
              (m) =>
                '<li><a href="' +
                esc(hashModelo(c.item.marcaSlug, m.slug)) +
                '">' +
                esc(m.nome) +
                '</a><span class="cmp-mm-top-val">' +
                formatarInteiro(m.total) +
                "</span></li>",
            )
            .join("") +
          "</ol>"
        : '<p class="nota">Sem modelos definidos.</p>';
      const selo = seloExclusivoHtml(
        buscarCatalogoExclusivoDeChave(c.item.chave),
      );
      return (
        '<div class="cmp-mm-cartao" style="--cmp-cor:' +
        c.cor +
        '"><h4><a href="' +
        esc(hashMarca(c.item.chave, { comModelo })) +
        '">' +
        esc(c.item.nome) +
        "</a></h4>" +
        selo +
        lista +
        "</div>"
      );
    })
    .join("");
  return (
    '<section class="secao"><h3>Modelos principais</h3>' +
    '<div class="cmp-mm-cartoes" style="--cmp-n:' +
    cols.length +
    '">' +
    cartoes +
    "</div>" +
    (comModelo
      ? `<p class="nota filtro-com-modelo-nota">${esc(NOTA_COM_MODELO_LISTA)}</p>`
      : "") +
    "</section>"
  );
}

function secaoResumo(
  aba: AbaMM,
  cols: Coluna[],
  dados: DadosItem[],
  frotaBr: number,
  popBr: number,
  comModelo = false,
): string {
  const rs = dados.map((d) => resumoMM(d, frotaBr, popBr));
  const linhas: {
    rotulo: string;
    valores: (number | null)[];
    texto: string[];
    menorMelhor?: boolean;
  }[] = [
    {
      rotulo: "Total de veículos no Brasil",
      valores: rs.map((r) => r.total),
      texto: rs.map((r) => formatarInteiro(r.total)),
    },
    {
      rotulo: "% da frota brasileira",
      valores: rs.map((r) => r.pctFrota),
      texto: rs.map((r) => fracao(r.pctFrota)),
    },
    {
      rotulo: "Veículos por 1.000 hab.",
      valores: rs.map((r) => r.porMil),
      texto: rs.map((r) =>
        r.porMil === null ? "–" : formatarPorMil(r.porMil),
      ),
    },
    {
      rotulo: "Posição no ranking nacional",
      valores: rs.map((r) => r.posicao),
      texto: rs.map(
        (r) => formatarInteiro(r.posicao) + "º de " + formatarInteiro(r.de),
      ),
      menorMelhor: true,
    },
    {
      rotulo: "Idade média da frota",
      valores: rs.map(() => null),
      texto: rs.map((r) => anos(r.idadeMedia)),
    },
    {
      rotulo: "% importados",
      valores: rs.map((r) => r.pctImportados),
      texto: rs.map((r) => fracao(r.pctImportados)),
    },
    {
      rotulo: "Municípios onde aparece",
      valores: rs.map((r) => r.municipios),
      texto: rs.map((r) => formatarInteiro(r.municipios)),
    },
  ];
  const corpo = linhas
    .map(
      (l) =>
        '<tr><th scope="row">' +
        esc(l.rotulo) +
        "</th>" +
        celulas(cols, l.texto, l.valores, l.menorMelhor) +
        "</tr>",
    )
    .join("");
  const corpoSecao =
    '<section class="secao"><h3>Resumo geral</h3>' +
    tabela("Indicador", aba, cols, corpo, "", comModelo) +
    notaComModelo(cols, dados, comModelo) +
    '<p class="nota">Em destaque, o maior valor de cada linha (na posição, a melhor). A idade média não recebe destaque, pois mais nova ou mais velha não é melhor.</p>' +
    linkExplorarExclusivos(cols) +
    "</section>";
  return aba === "modelos"
    ? envolverDetalheComparar("Resumo geral", corpoSecao)
    : corpoSecao;
}

function secaoRegioes(
  aba: AbaMM,
  cols: Coluna[],
  geo: Geografia,
  dados: DadosItem[],
  comModelo = false,
): string {
  const corpo = distribuicaoRegioes(geo, dados)
    .map((l) => {
      const maior = Math.max(0, ...l.valores.map((v) => v.pct ?? 0));
      const lid = new Set(lideres(l.valores.map((v) => v.pct)));
      return (
        '<tr><th scope="row">' +
        esc(l.regiao) +
        "</th>" +
        l.valores
          .map((v, i) => {
            const largura = maior > 0 ? ((v.pct ?? 0) / maior) * 100 : 0;
            const conteudo =
              '<span class="cmp-tipo-pct">' +
              fracao(v.pct) +
              '</span> <span class="cmp-tipo-qtd">' +
              formatarInteiro(v.qtd) +
              '</span><span class="cmp-barra" aria-hidden="true"><span style="width:' +
              largura.toFixed(1) +
              "%;background:" +
              cols[i]!.cor +
              '"></span></span>';
            return celulaLider(
              "num cmp-tipo",
              cols[i]!.item.nome,
              conteudo,
              lid.has(i),
            );
          })
          .join("") +
        "</tr>"
      );
    })
    .join("");
  const corpoSecao =
    '<section class="secao"><h3>Distribuição por região</h3>' +
    tabela("Região", aba, cols, corpo, "cmp-tipos", comModelo) +
    '<p class="nota">% da frota ' +
    (aba === "marcas" ? "da própria " : "do próprio ") +
    rotulo(aba) +
    " que está em cada região, e a quantidade. Em destaque, a maior participação.</p></section>";
  return aba === "modelos"
    ? envolverDetalheComparar("Distribuição por região", corpoSecao)
    : corpoSecao;
}

function listaTop(lugares: TopLugar[], link: (l: TopLugar) => string): string {
  if (!lugares.length) return '<p class="nota">Sem dados.</p>';
  return (
    '<ol class="cmp-mm-top">' +
    lugares
      .map(
        (l) =>
          '<li><a href="' +
          esc(link(l)) +
          '">' +
          esc(l.nome) +
          "</a>" +
          (l.uf && l.chave !== l.uf
            ? ' <span class="busca-uf">' + esc(l.uf) + "</span>"
            : "") +
          '<span class="cmp-mm-top-val">' +
          formatarInteiro(l.qtd) +
          " · " +
          fracao(l.pct) +
          "</span></li>",
      )
      .join("") +
    "</ol>"
  );
}

function secaoTops(
  aba: AbaMM,
  cols: Coluna[],
  geo: Geografia,
  dados: DadosItem[],
  nomesUf: Record<string, string>,
  comModelo = false,
): string {
  const cartoes = (
    titulo: string,
    listas: TopLugar[][],
    link: (l: TopLugar) => string,
  ) =>
    '<section class="secao"><h3>' +
    titulo +
    '</h3><div class="cmp-mm-cartoes" style="--cmp-n:' +
    cols.length +
    '">' +
    cols
      .map((c, i) => {
        const selo = seloExclusivoHtml(
          buscarCatalogoExclusivoDeChave(c.item.chave),
        );
        return (
          '<div class="cmp-mm-cartao" style="--cmp-cor:' +
          c.cor +
          '"><h4><a href="' +
          esc(hashItem(aba, c.item.chave, comModelo)) +
          '">' +
          esc(c.item.nome) +
          "</a></h4>" +
          selo +
          listaTop(listas[i]!, link) +
          "</div>"
        );
      })
      .join("") +
    "</div></section>";
  const tops =
    cartoes(
      "Top 5 estados",
      dados.map((d) => topEstados(geo, d, nomesUf)),
      (l) => hashEstado(l.chave),
    ) +
    cartoes(
      "Top 5 municípios",
      dados.map((d) => topMunicipios(geo, d)),
      (l) => hashMunicipio(l.chave, l.nome),
    ) +
    '<p class="nota">Quantidade e % da frota ' +
    (aba === "marcas" ? "da própria " : "do próprio ") +
    rotulo(aba) +
    ".</p>";
  return aba === "modelos"
    ? envolverDetalheComparar("Top 5 estados e municípios", tops)
    : tops;
}

// ---------- página ----------

export async function renderizarComparadorMM(
  container: HTMLElement,
  dados: Dados,
  aba: AbaMM,
  pedidos: readonly string[],
): Promise<void> {
  const id = ++renderAtual;
  const comModelo = comModeloAtual(aba);
  // Marcas e Modelos compartilham o mesmo modo na faixa de navegação.
  const orientacao = htmlOrientacaoComparar("mm");
  // Loading: ações mínimas já no `<details>` (mesmo padrão da página pronta).
  container.innerHTML =
    orientacao +
    htmlAcoesSecundariasTopoComparar([botaoCopiarLink(), botaoImprimir()]) +
    '<p class="carregando-mm" aria-busy="true">Carregando ' +
    rotuloPlural(aba) +
    "…</p>";
  try {
    const indice = await carregarIndice();
    if (id !== renderAtual) return;
    const itens = resolverItens(indice, aba, pedidos);
    const chaves = itens.map((i) => i.chave);
    const cols: Coluna[] = itens.map((item, i) => ({
      item,
      cor: CORES[i % CORES.length]!,
    }));
    const elegiveis = listarElegiveisCompararMM(indice, aba);
    const botaoSortear = botaoSortearComparacao(
      aba,
      elegiveis.length,
      "data-mm-sortear-duelo",
    );
    const botaoInverter = botaoInverterOrdem(
      cols.length,
      "data-mm-inverter-ordem",
      aba,
    );
    const atalhoMarcas =
      aba === "modelos"
        ? htmlAtalhoEscalonamento(
            linkCompararMarcasDosModelos(
              cols.map((c) => c.item),
              { comModelo: lerComModeloDoHash(window.location.hash) },
            ),
          )
        : "";
    const atalhoModelosLideres =
      aba === "marcas"
        ? htmlAtalhoEscalonamento(
            linkCompararModelosLideresDasMarcas(
              cols.map((c) => c.item),
              indice,
              { comModelo: lerComModeloDoHash(window.location.hash) },
            ),
          )
        : "";
    const qtdIgnoradosTotal =
      aba === "marcas"
        ? cols.reduce(
            (s, c) =>
              s + totaisMarcaComModelo(indice, c.item.marca).qtdIgnorados,
            0,
          )
        : 0;
    const plural = rotuloPlural(aba);
    const titulo =
      cols.length >= 2
        ? cols.map((c) => c.item.nome).join(" × ")
        : aba === "modelos"
          ? "Duelo de Modelos"
          : "Comparar " + plural;
    const hrefPesquisaHero = hashPesquisaDaComparacaoMM(
      aba,
      cols.map((c) => c.item.chave),
      comModelo,
    );
    const acoesDuelo =
      aba === "modelos"
        ? htmlAcoesRapidasDuelo({
            podeTrocar: cols.length >= 2,
            podeSortear: elegiveis.length >= 2,
            hrefPesquisa: hrefPesquisaHero,
            botaoCompartilhar: botaoCopiarLink(),
          })
        : "";
    const subHero =
      aba === "modelos"
        ? cols.length >= 2
          ? "Placar lado a lado com frota, municípios, UFs e estados em que cada um lidera. Dados de " +
            formatarMes(indice.mes) +
            "."
          : "Escolha dois modelos para o duelo — clássicos, curiosos ou um sorteio aleatório. Dados de " +
            formatarMes(indice.mes) +
            "."
        : "Compare até " +
          MAX_ITENS +
          " " +
          plural +
          " lado a lado. Dados de " +
          formatarMes(indice.mes) +
          ".";
    const cartaoDuelo = aba === "modelos" && cols.length === 2;
    const paginaDuelo = aba === "modelos";
    const itensMaisAcoesDuelo: string[] = [botaoCopiarLink(), botaoImprimir()];
    if (cols.length >= 2) {
      itensMaisAcoesDuelo.unshift(
        botaoCopiarResumo(),
        botaoBaixarCsv(),
        botaoSoBaixarCartao(),
        botaoCopiarCartao(),
      );
    }
    if (cartaoDuelo) {
      itensMaisAcoesDuelo.push(botaoCartaoImagem("copiar-link cartao-imagem"));
    }
    // No Duelo, Trocar fica no menu; o sorteio permanece no hero.
    if (botaoInverter) itensMaisAcoesDuelo.push(botaoInverter);
    if (atalhoMarcas) itensMaisAcoesDuelo.push(atalhoMarcas);
    // Duelo: menu "Mais ações" no topo. Marcas: `<details>` após o seletor.
    const topoDuelo = paginaDuelo
      ? `<div class="cmp-topo cmp-fluxo-ux"><div class="cmp-topo-acoes">${htmlMaisAcoes(itensMaisAcoesDuelo, "cmp-duelo-mais-acoes")}</div></div>`
      : "";
    const comparacaoAtiva = cols.length >= 2;
    const acoesSecundariasMarcas = paginaDuelo
      ? ""
      : htmlAcoesSecundariasTopoComparar(
          [
            botaoCopiarLink(),
            comparacaoAtiva ? botaoCopiarResumo() : "",
            comparacaoAtiva ? botaoBaixarCsv() : "",
            comparacaoAtiva ? botaoSoBaixarCartao() : "",
            comparacaoAtiva ? botaoCopiarCartao() : "",
            botaoImprimir(),
            botaoSortear,
            botaoInverter,
            atalhoModelosLideres,
          ],
          {
            sugestoesHtml: comparacaoAtiva
              ? exemplosRecolhidosMarcas(indice, cols)
              : "",
          },
        );
    const html =
      orientacao +
      topoDuelo +
      '<header class="municipio-cabecalho mun-hero' +
      (paginaDuelo ? " cmp-duelo-hero" : "") +
      '">' +
      '<h2 class="municipio-titulo">' +
      (cols.length >= 2 && aba !== "modelos" ? "Comparando: " : "") +
      (cols.length >= 2 && aba === "modelos" ? "Duelo: " : "") +
      esc(titulo) +
      "</h2>" +
      '<p class="municipio-sub mun-hero-meta">' +
      esc(subHero) +
      "</p>" +
      acoesDuelo +
      "</header>" +
      seletor(aba, cols, chaves, comModelo) +
      (cols.length >= 2
        ? filtroComModeloHtml(aba, comModelo, qtdIgnoradosTotal)
        : "") +
      acoesSecundariasMarcas +
      exemplos(aba, indice, cols) +
      (cols.length < 2 ? linkExplorarExclusivos(cols) : "");

    let fotos: (Foto | null)[] = [];
    let conteudo = "";
    let dsResumo: DadosItem[] | null = null;
    let geoResumo: Geografia | null = null;
    let popBrResumo = 0;
    if (cols.length >= 2) {
      const arquivos = await Promise.all(
        itens.map((i) => carregarMarca(indice, i.marca)),
      );
      if (id !== renderAtual) return;
      const anoRef = Number(indice.mes.slice(0, 4));
      const opcoesDados =
        aba === "marcas" && comModelo
          ? { comModelo: true as const, indice }
          : {};
      const ds = itens.map((it, i) =>
        dadosDoItem(it, arquivos[i]!, anoRef, opcoesDados),
      );
      const geo = geografia(dados);
      const popBr = geo.populacao.reduce((a, b) => a + b, 0);
      dsResumo = ds;
      geoResumo = geo;
      popBrResumo = popBr;
      if (aba === "modelos") {
        const f = await carregarFotos();
        if (id !== renderAtual) return;
        fotos = itens.map(
          (it) => f?.modelos[chaveModelo(indice, it.modelo!)] ?? null,
        );
      }
      conteudo =
        placarMM(
          aba,
          cols,
          ds,
          geo,
          dados.meta.ufs,
          indice.fonte.total_municipios,
          popBr,
          comModelo,
        ) +
        secaoFotos(cols, fotos) +
        secaoResumo(
          aba,
          cols,
          ds,
          indice.fonte.total_municipios,
          popBr,
          comModelo,
        ) +
        secaoModelosPrincipais(aba, cols, indice, comModelo) +
        secaoRegioes(aba, cols, geo, ds, comModelo) +
        secaoTops(aba, cols, geo, ds, dados.meta.ufs, comModelo);
    } else if (cols.length === 1) {
      conteudo =
        '<p class="cmp-vazio">Escolha mais ' +
        (aba === "marcas" ? "uma marca" : "um modelo") +
        " para começar a comparação.</p>";
    }
    // Marcas e Modelos: escopo `.cmp-mm-moderno` (CSS isolado).
    // Duelo mantém também `.cmp-moderno` (comparar-duelo-moderno.css)
    // e `.duelo-modelos-moderno` (duelo-modelos-moderno.css).
    marcarCompararMmModerno(container, true);
    marcarDueloModelosModerno(container, paginaDuelo);
    if (paginaDuelo) {
      container.classList?.add("cmp-moderno");
    } else {
      container.classList?.remove("cmp-moderno");
    }
    container.innerHTML = html + conteudo;
    if (paginaDuelo) {
      ligarMaisAcoes(container);
      ligarDetalhesImpressao(container);
    }
    container
      .querySelectorAll<HTMLImageElement>("img[data-foto-img]")
      .forEach((img) =>
        img.addEventListener("error", () => {
          img.hidden = true;
        }),
      );
    if (aba === "modelos") {
      // SEO dinâmico do duelo (`?itens=`): não sobrescreve com título genérico.
      const metaCmp = metaPorRota({
        pagina: "comparar",
        aba: "modelos",
        cidades: [],
        itens: chaves,
      });
      aplicarMetaSeo(metaCmp);
      aplicarWebPageJsonLd(metaCmp);
    } else {
      document.title =
        cols.length >= 2
          ? tituloPagina(titulo, "Comparar " + plural)
          : tituloPagina("Comparar " + plural);
    }
    ligarSeletor(
      container,
      aba,
      chaves,
      criarIndiceVeiculos(indice),
      comModelo,
    );
    container
      .querySelectorAll<HTMLButtonElement>("[data-mm-sortear-duelo]")
      .forEach((botao) =>
        botao.addEventListener("click", () => {
          if (aba === "modelos") {
            const sorteio = sortearDueloAleatorio(
              listarElegiveisDuelo(indice),
              {
                excluir: chaves.length === 2 ? chaves : undefined,
              },
            );
            if (!sorteio) return;
            window.location.hash = hashCompararMMAtualizarItens(
              window.location.hash,
              aba,
              [sorteio.a.chave, sorteio.b.chave],
            );
            return;
          }
          const sorteio = sortearComparacaoMM(indice, aba, {
            excluirConjunto: chaves,
            comModelo,
          });
          if (!sorteio) return;
          window.location.hash = hashCompararMMAtualizarItens(
            window.location.hash,
            aba,
            sorteio.itens.map((i) => i.chave),
          );
        }),
      );
    container.querySelectorAll("[data-mm-inverter-ordem]").forEach((botao) =>
      botao.addEventListener("click", () => {
        window.location.hash = hashCompararMMAtualizarItens(
          window.location.hash,
          aba,
          inverterOrdem(chaves),
        );
      }),
    );
    const chk = container.querySelector<HTMLInputElement>("#cmp-mm-com-modelo");
    if (chk) {
      chk.addEventListener("change", (ev) => {
        irPara(aba, chaves, (ev.target as HTMLInputElement).checked);
      });
    }
    if (dsResumo && geoResumo) {
      const ds = dsResumo;
      const geo = geoResumo;
      const popBr = popBrResumo;
      const frotaBr = indice.fonte.total_municipios;
      conectarCopiarResumo(container, () => {
        const rs = ds.map((d) => resumoMM(d, frotaBr, popBr));
        return resumoTextoComparacaoFrota({
          escopo: aba,
          mes: indice.mes,
          comModelo: aba === "marcas" && comModelo,
          itens: cols.map((c, i) => {
            const r = rs[i]!;
            const lider = topEstados(geo, ds[i]!, dados.meta.ufs, 1)[0];
            return {
              nome: c.item.nome,
              total: r.total,
              pctFrota: r.pctFrota != null ? r.pctFrota * 100 : null,
              estadoLider: lider?.uf ?? null,
            };
          }),
          url: window.location.href,
        });
      });
      if (cartaoDuelo && cols.length === 2) {
        const dueloUf = contarEstadosLiderados(geo, ds[0]!, ds[1]!);
        const rA = resumoMM(ds[0]!, frotaBr, popBr);
        const rB = resumoMM(ds[1]!, frotaBr, popBr);
        const itemA = cols[0]!.item;
        const itemB = cols[1]!.item;
        ligarCartaoImagem(container, async (api) => {
          const payload = api.montarPayloadDueloModelos({
            nomeA: itemA.nome,
            nomeB: itemB.nome,
            totalA: rA.total,
            totalB: rB.total,
            municipiosA: rA.municipios,
            municipiosB: rB.municipios,
            ufsPresentesA: dueloUf.ufsPresentesA,
            ufsPresentesB: dueloUf.ufsPresentesB,
            mes: indice.mes,
            parteArquivoA: itemA.chave.replace(/\//g, "-"),
            parteArquivoB: itemB.chave.replace(/\//g, "-"),
          });
          if (!payload) return "falhou";
          return api.gerarECompartilharCartaoComparativo(payload);
        });
      }
    }
  } catch (e) {
    if (id !== renderAtual) return;
    console.error(e);
    mostrarErroRede(
      container,
      () => void renderizarComparadorMM(container, dados, aba, pedidos),
      {
        prefixoHtml:
          orientacao +
          htmlAcoesSecundariasTopoComparar([
            botaoCopiarLink(),
            botaoImprimir(),
          ]),
      },
    );
  }
}
