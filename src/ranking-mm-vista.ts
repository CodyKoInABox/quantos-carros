import { baixarCsv } from "./csv";
/**
 * Parte interativa do ranking explorável de marcas e modelos (controles, tabela,
 * "Mostrar mais", "Comparar top 2/3", "Exportar CSV", "Marca aleatória",
 * "Modelo aleatório" e "Sortear duelo"). Carregada sob demanda.
 * Estilos em `ranking-mm-moderno.css` + `mm-ranking-ux-moderno.css` +
 * `marcas-leitura-moderno.css` + `rankings-tabela-moderno.css`.
 */
import "./marcas-ordenacao.css";
import "./ranking-mm-moderno.css";
import "./mm-ranking-ux-moderno.css";
import "./marcas-leitura-moderno.css";
import "./rankings-tabela-moderno.css";
import {
  atualizarCacheCartaoRanking,
  limparCacheCartaoRanking,
  montarDadosCartaoRankingMM,
} from "./cartao-ranking-dados";
import { resumoTextoRanking } from "./copiar-resumo-paginas";
import type { ItemResumoRanking } from "./copiar-resumo-paginas";
import { SUFIXO_COM_MODELO_ATIVO } from "./dados-mm";
import { ligarErroRede, markupErroRede } from "./erro-rede";
import { htmlCheckboxComModelo } from "./filtro-modelo";
import {
  htmlLimparFiltrosRankingSeAtivo,
  limparFiltrosRankingMMPreservandoTipo,
  temFiltrosRankingMMAtivos,
} from "./filtros-ranking-moderno";
import { formatarInteiro, formatarMes } from "./format";
import { esc } from "./html";
import { botaoMarcaAleatoria, sortearMarcaAleatoria } from "./marca-aleatoria";
import { htmlChipsDescobertaMarcas } from "./marcas-filtros";
import {
  htmlSeletorOrdemMarcas,
  ordemMarcasDeEstado,
  estadoDeOrdemMarcas,
  normalizarOrdemMarcas,
} from "./marcas-ordenacao";
import type { IndiceMM } from "./mm";
import { htmlPodioMM, selecionarPodioMM } from "./mm-podio";
import {
  botaoModeloAleatorio,
  modelosValidosParaSorteio,
  partesChaveModelo,
  sortearModeloAleatorio,
} from "./modelo-aleatorio";
import { anos, pct } from "./municipio-mm";
import {
  botaoExportarCsvRanking,
  csvRankingMM,
  nomeArquivoCsvMM,
} from "./ranking-csv";
import {
  abasRanking,
  htmlBarraRanking,
  htmlPainelFiltrosRanking,
} from "./ranking-chrome";
import {
  aplicarPresetRankingMM,
  botaoSortearDueloRankingMm,
  carregarDetalhesMM,
  colunaPrecisaDetalhesMM,
  comModeloEfetivoRankingMM,
  direcaoPadraoColunaRankingMM,
  ehColunaOrdemRankingMM,
  filtrarLinhasRankingMM,
  hashRankingMM,
  lerEstadoRankingMM,
  sincronizarUrlRankingMM,
  lerFiltroExclusivasMM,
  atalhoCompararTopRankingMM,
  MINIMOS_MM,
  minimoAutomaticoAplicado,
  minimoEfetivo,
  montarRankingMM,
  ORDENS_COLUNAS_MM,
  PASSOS_MM,
  presetRankingMMAtivo,
  presetsRankingMMDisponiveis,
  proximaOrdemRankingMM,
  proximoLimite,
  resumirRankingMM,
  rotuloFiltroExclusivasMM,
  rotuloOrdemAtivaMM,
  sortearDueloRankingMm,
  textoContagemRankingMM,
} from "./ranking-mm";
import type {
  ColunaOrdemRankingMM,
  DetalhesMM,
  EstadoRankingMM,
  ItemRankingMM,
  LinhaRankingMM,
  ResumoRankingMM,
  TipoRankingMM,
} from "./ranking-mm";
import {
  HASH_DUELO_MODELOS,
  htmlAcoesLeituraRankingMM,
  htmlCabecalhoLinhaRankingMM,
  htmlCelulaQtdRankingMM,
  maxQtdRankingMM,
} from "./ranking-mm-ux";
import { HASH_EXCLUSIVOS, HASH_PESQUISA, hashMarca, hashModelo } from "./rotas";

export interface OpcoesVistaMM {
  indice: IndiceMM;
  uf: string | null;
  /** Frota total do lugar (Brasil ou UF) para o % do recorte. */
  totalFrota: number;
  /** Nome do lugar no rótulo do % da frota (ex.: "Brasil", "São Paulo (SP)"). */
  nomeLugar: string;
  marcas: ItemRankingMM[];
  modelos: ItemRankingMM[];
  /** HTML do nome (link, miniatura da foto, etiqueta). */
  nomeHtml: (tipo: TipoRankingMM, id: number) => string;
  aoMudarTabela: () => void;
  ativo: () => boolean;
}

/** Faixa discreta com totais do recorte filtrado (paridade com municípios/estados). */
function htmlResumoRecorteMM(
  r: ResumoRankingMM,
  tipo: TipoRankingMM,
  comDetalhes: boolean,
  uf: string | null,
  nomeLugar: string,
): string {
  const rotuloItens = tipo === "marcas" ? "Marcas" : "Modelos";
  const rotuloFrota = uf
    ? "% do estado"
    : nomeLugar === "Brasil"
      ? "% de Brasil"
      : `% de ${nomeLugar}`;
  const item = (dt: string, dd: string) =>
    `<div class="rm-resumo-item"><dt>${esc(dt)}</dt><dd>${dd}</dd></div>`;
  return (
    `<dl class="rm-resumo-recorte" aria-label="Resumo do recorte">` +
    item(rotuloItens, formatarInteiro(r.itens)) +
    item("Veículos no recorte", formatarInteiro(r.veiculos)) +
    item(rotuloFrota, r.pctFrota !== null ? pct(r.pctFrota, 100) : "–") +
    (comDetalhes
      ? item("Idade média", r.idadeMedia !== null ? anos(r.idadeMedia) : "–") +
        item(
          "Importados",
          r.pctImportados !== null ? pct(r.pctImportados, 100) : "–",
        )
      : "") +
    `</dl>`
  );
}

let detalhesCache: DetalhesMM | null = null;
let chavePagina = "";
let limite = PASSOS_MM[0]!;
/** Texto do Copiar resumo da vista explorável (atualizado a cada desenho). */
let montarTextoResumoMM: (() => string) | null = null;

/** Texto atual do resumo MM, ou `null` na visão geral / sem dados. */
export function textoResumoRankingMMAtual(): string | null {
  return montarTextoResumoMM?.() ?? null;
}

function tipoDe(e: EstadoRankingMM): TipoRankingMM {
  return e.tipo ?? "modelos";
}

/** Filtros ativos (lugar, mínimo, exclusivas, com_modelo, busca). */
function filtrosResumoMM(
  e: EstadoRankingMM,
  uf: string | null,
  nomeLugar: string,
): string[] {
  const out: string[] = [];
  if (uf) out.push(nomeLugar);
  const min = minimoEfetivo(e);
  if (min > 0) out.push(`≥ ${formatarInteiro(min)} veículos`);
  const exc = rotuloFiltroExclusivasMM(e.exclusivas);
  if (exc) out.push(exc);
  if (comModeloEfetivoRankingMM(e) && e.tipo === "modelos")
    out.push(SUFIXO_COM_MODELO_ATIVO);
  const busca = e.q.trim();
  if (busca) out.push(`busca “${busca}”`);
  return out;
}

function formatarValorPrincipalMM(
  e: EstadoRankingMM,
  l: LinhaRankingMM,
): string {
  switch (e.ordenarPor) {
    case "idade":
      return l.detalhe?.idade != null ? anos(l.detalhe.idade) : "–";
    case "importados":
      return l.detalhe ? pct(l.detalhe.importados, l.qtd) : "–";
    case "municipios":
      return l.detalhe
        ? formatarInteiro(l.detalhe.municipios) +
            (l.detalhe.municipios === 1 ? " município" : " municípios")
        : "–";
    case "nome":
    case "qtd":
    default:
      return formatarInteiro(l.qtd) + " veículos";
  }
}

function formatarExtraMM(e: EstadoRankingMM, l: LinhaRankingMM): string | null {
  switch (e.ordenarPor) {
    case "idade":
    case "importados":
    case "municipios":
      return formatarInteiro(l.qtd) + " veículos";
    case "nome":
    case "qtd":
    default:
      if (l.detalhe?.idade != null) return anos(l.detalhe.idade);
      return null;
  }
}

function itensResumoMM(
  linhas: readonly LinhaRankingMM[],
  e: EstadoRankingMM,
): ItemResumoRanking[] {
  return linhas.slice(0, 5).map((l) => ({
    nome: l.nome,
    valor: formatarValorPrincipalMM(e, l),
    extra: formatarExtraMM(e, l),
  }));
}

/**
 * Faixa de chips de preset no painel Filtros.
 * `cat-mm-filtro-chips mm-ranking-ux`: no mobile (≤640px) o wrap limpo
 * vence o trilho nowrap de mobile-polish — sem esmagar "Marcas mais comuns"
 * / "Visão geral" uns sobre os outros (auditoria Playwright v38, 390px).
 */
function faixaPresets(e: EstadoRankingMM, uf: string | null): string {
  const ativo = presetRankingMMAtivo(e, uf);
  return (
    '<div class="rm-presets cat-mm-filtro-chips mm-ranking-ux" role="group" aria-label="Atalhos de ranking">' +
    presetsRankingMMDisponiveis(uf)
      .map((p) => {
        const href = hashRankingMM(uf, aplicarPresetRankingMM(e, p));
        const ligado = p.id === ativo;
        return (
          '<a class="preset-chip' +
          (ligado ? " ativo" : "") +
          '" href="' +
          esc(href) +
          '"' +
          (ligado ? ' aria-current="true"' : ' aria-current="false"') +
          ">" +
          esc(p.rotulo) +
          "</a>"
        );
      })
      .join("") +
    "</div>"
  );
}

function botaoOrdemColunaMM(
  coluna: ColunaOrdemRankingMM,
  e: EstadoRankingMM,
  rotulo: string,
  numerico = true,
): string {
  const ativo = coluna === e.ordenarPor;
  const aria = ativo
    ? e.ordem === "asc"
      ? "ascending"
      : "descending"
    : "none";
  return (
    '<th scope="col"' +
    (numerico ? ' class="num"' : "") +
    ' aria-sort="' +
    aria +
    '">' +
    '<button type="button" class="br-ordenar rmm-ordenar' +
    (numerico ? "" : " rmm-ordenar-nome") +
    (ativo ? " ativo" : "") +
    '" data-rmm-ordem="' +
    esc(coluna) +
    '" aria-description="Ordenável">' +
    esc(rotulo) +
    (ativo
      ? ' <span aria-hidden="true">' +
        (e.ordem === "asc" ? "▲" : "▼") +
        "</span>"
      : "") +
    "</button></th>"
  );
}

/** Conta filtros secundários ativos no explorador MM. */
function contarFiltrosAtivosMM(e: EstadoRankingMM): number {
  let n = 0;
  if (e.min !== null && e.min > 0) n++;
  if (e.exclusivas) n++;
  if (comModeloEfetivoRankingMM(e)) n++;
  // Na aba marcas, os 3 atalhos do seletor compacto não abrem o painel.
  const atalhoMarcas = e.tipo === "marcas" ? ordemMarcasDeEstado(e) : null;
  if (atalhoMarcas === null && (e.ordenarPor !== "qtd" || e.ordem !== "desc")) {
    n++;
  }
  return n;
}

export function controlesMM(e: EstadoRankingMM, uf: string | null): string {
  const tipo = e.tipo ?? "";
  const abaAtiva =
    tipo === "marcas" || tipo === "modelos" ? tipo : ("resumo" as const);
  const ordens = ORDENS_COLUNAS_MM.filter(
    (o) => !o.soMarcas || tipoDe(e) === "marcas",
  )
    .map((o) => {
      const bloq = uf && o.detalhes;
      const rotulo =
        o.valor === "nome"
          ? tipoDe(e) === "marcas"
            ? "Marca (A–Z)"
            : "Modelo (A–Z)"
          : o.rotulo;
      return `<option value="${o.valor}"${o.valor === e.ordenarPor ? " selected" : ""}${bloq ? " disabled" : ""}>${esc(rotulo)}${bloq ? " (só no Brasil)" : ""}</option>`;
    })
    .join("");
  const min = e.min;
  const efetivo = minimoEfetivo(e);
  const minOpcoes =
    `<option value=""${min === null ? " selected" : ""}>${minimoAutomaticoAplicado(e) ? `Automática (≥ ${formatarInteiro(efetivo)})` : "Todos"}</option>` +
    MINIMOS_MM.map(
      (m) =>
        `<option value="${m.valor}"${min === m.valor ? " selected" : ""}>${esc(m.rotulo)}</option>`,
    ).join("");
  const rotuloBusca =
    tipoDe(e) === "marcas" ? "Filtrar marca" : "Filtrar modelo ou marca";
  // Placeholder conciso: na barra desktop (#/ranking?tipo=marcas) o
  // input#rmm-q fica estreito (~11–14rem); texto longo cortava no meio
  // (auditoria Playwright v32). aria-label mantém o rótulo descritivo.
  const placeholderBusca =
    tipoDe(e) === "marcas" ? "Filtrar marca…" : "Filtrar modelo ou marca...";
  const ativos = contarFiltrosAtivosMM(e);
  const corpoFiltros =
    faixaPresets(e, uf) +
    `<p class="rmm-nota rmm-descoberta">` +
    `<a href="${HASH_EXCLUSIVOS}">Exclusivos</a>` +
    ` · <a href="${HASH_DUELO_MODELOS}">Duelo de Modelos</a>` +
    ` · <a href="${HASH_PESQUISA}">Pesquisa</a>` +
    ` · <a href="${esc(hashRankingMM(uf, { ...e, tipo: null }))}">Visão geral</a></p>` +
    `<div class="lista-controles rmm-controles cat-mm-controles rm-filtros-grade frm-grade-filtros">` +
    // Select oculto mantém wiring de `#rmm-tipo` (atalhos / testes).
    `<label class="sr-only">Mostrar <select id="rmm-tipo"><option value=""${tipo === "" ? " selected" : ""}>Visão geral</option><option value="marcas"${tipo === "marcas" ? " selected" : ""}>Marcas</option><option value="modelos"${tipo === "modelos" ? " selected" : ""}>Modelos</option></select></label>` +
    `<label>Ordenar por <select id="rmm-ordem" aria-label="Ordenar por"${e.tipo === null ? " disabled" : ""}>${ordens}</select></label>` +
    `<label>Frota mínima <select id="rmm-min"${e.tipo === null ? " disabled" : ""}>${minOpcoes}</select></label>` +
    `<label>Exclusivas <select id="rmm-exclusivas"${e.tipo === null ? " disabled" : ""}>` +
    `<option value=""${e.exclusivas === false ? " selected" : ""}>Todas</option>` +
    `<option value="carros"${e.exclusivas === "carros" ? " selected" : ""}>Só carros exclusivos</option>` +
    `<option value="motos"${e.exclusivas === "motos" ? " selected" : ""}>Só motos exclusivas</option>` +
    `</select></label>` +
    htmlCheckboxComModelo({
      id: "rmm-com-modelo",
      checked: comModeloEfetivoRankingMM(e),
      disabled: e.tipo !== "modelos",
    }) +
    `</div>`;
  const atalhoOrdem =
    tipo === "marcas" || tipo === "" ? ordemMarcasDeEstado(e) : null;
  const seletorMarcas =
    tipo === "marcas" || tipo === ""
      ? htmlSeletorOrdemMarcas(e.tipo === null ? "frota" : atalhoOrdem, {
          disabled: e.tipo === null,
        })
      : "";
  const busca =
    `<label class="sr-only" for="rmm-q">${esc(rotuloBusca)}</label>` +
    `<input type="search" id="rmm-q" class="rmm-busca rf-busca" value="${esc(e.q)}" placeholder="${esc(placeholderBusca)}" aria-label="${esc(rotuloBusca)}" autocomplete="off"${e.tipo === null ? " disabled" : ""} />` +
    seletorMarcas;
  const chipsDescoberta =
    tipo === "marcas" ? htmlChipsDescobertaMarcas(e, uf) : "";
  // Na visão geral a página já coloca notas no rodapé; aqui só no explorador
  // (abaixo da tabela) para não empurrar "Marcas mais comuns" para fora da dobra.
  const notaMetodologica =
    e.tipo === null
      ? ""
      : uf
        ? `<p>No ranking de um estado só dá para ordenar por quantidade ou nome: os arquivos por estado não trazem idade, importados nem municípios por marca/modelo. Escolha <a class="rm-link" href="${esc(hashRankingMM(null, e))}">Brasil</a> para as outras colunas.</p>`
        : `<p class="rm-nota-ordem">Idade média, % de importados e nº de municípios são do Brasil e só são baixados quando você escolhe uma dessas colunas. Nas ordens por idade ou importados, a frota mínima automática é ≥ ${formatarInteiro(10000)} veículos, para não destacar casos isolados.</p>`;
  const notasHtml = notaMetodologica
    ? `<details class="rm-notas-colunas rmm-nota">` +
      `<summary>Notas sobre as colunas</summary>` +
      `<div class="rm-notas-colunas-corpo">${notaMetodologica}</div>` +
      `</details>`
    : "";
  return (
    `<section class="secao rmm rmm-moderno mm-ranking-ux marcas-leitura rankings-tabela" id="rmm">` +
    htmlBarraRanking({
      abasHtml: abasRanking(abaAtiva, uf),
      buscaHtml: busca,
      filtrosHtml: htmlPainelFiltrosRanking({
        ativos,
        corpo: corpoFiltros,
        // Popover fechado por padrão (marcas e modelos): chips rápidos e
        // filtros na URL nunca abrem sozinhos — só o clique em "Filtros".
        // `aberto: false` também fecha o painel se já estiver aberto ao
        // navegar por um chip (remount sem atributo open).
        aberto: false,
        idSufixo: "mm",
      }),
    }) +
    chipsDescoberta +
    `<div class="rmm-corpo" aria-live="polite"></div>` +
    notasHtml +
    `</section>`
  );
}

function linhaHtml(
  o: OpcoesVistaMM,
  tipo: TipoRankingMM,
  l: LinhaRankingMM,
  e: EstadoRankingMM,
  comDetalhes: boolean,
  maxQtd: number,
): string {
  const d = l.detalhe;
  const cel = (rotulo: string, v: string, destaque = false) =>
    `<td class="num${destaque ? " rmm-destaque" : ""}" data-rotulo="${rotulo}">${v}</td>`;
  return (
    `<tr><th scope="row">${htmlCabecalhoLinhaRankingMM(l.pos, o.nomeHtml(tipo, l.id))}</th>` +
    htmlCelulaQtdRankingMM(l.qtd, maxQtd, e.ordenarPor === "qtd") +
    (comDetalhes
      ? cel(
          "Idade média",
          d?.idade != null ? anos(d.idade) : "–",
          e.ordenarPor === "idade",
        ) +
        cel(
          "% importados",
          d ? pct(d.importados, l.qtd) : "–",
          e.ordenarPor === "importados",
        ) +
        cel(
          "Municípios",
          d ? formatarInteiro(d.municipios) : "–",
          e.ordenarPor === "municipios",
        )
      : "") +
    `</tr>`
  );
}

function cabecalhoTabelaMM(
  tipo: TipoRankingMM,
  e: EstadoRankingMM,
  comDetalhes: boolean,
): string {
  const nome = tipo === "marcas" ? "Marca" : "Modelo";
  return (
    "<tr>" +
    botaoOrdemColunaMM("nome", e, nome, false) +
    botaoOrdemColunaMM("qtd", e, "Quantidade") +
    (comDetalhes
      ? botaoOrdemColunaMM("idade", e, "Idade média") +
        botaoOrdemColunaMM("importados", e, "% importados") +
        botaoOrdemColunaMM("municipios", e, "Municípios")
      : "") +
    "</tr>"
  );
}

/** Liga os controles e desenha a tabela conforme o hash atual. */
export function ligarVistaMM(
  container: HTMLElement,
  o: OpcoesVistaMM,
  redesenharPagina: () => void,
): void {
  const corpo = container.querySelector<HTMLElement>(".rmm-corpo");
  if (!corpo) return;
  let pedido = 0;

  const estado = () => lerEstadoRankingMM(window.location.hash);

  const ir = (e: EstadoRankingMM) => {
    const novo = hashRankingMM(o.uf, e);
    if (novo === window.location.hash) {
      redesenharPagina();
      return;
    }
    window.location.hash = novo;
  };

  const atualizarBotoesCartao = (ativo: boolean) => {
    for (const botao of container.querySelectorAll<HTMLButtonElement>(
      "[data-baixar-cartao], [data-copiar-cartao]",
    )) {
      botao.disabled = !ativo;
    }
  };

  const sincronizarCacheCartao = (
    e: EstadoRankingMM,
    linhas: readonly LinhaRankingMM[],
    comDetalhes: boolean,
  ) => {
    if (e.tipo === null || linhas.length === 0) {
      limparCacheCartaoRanking();
      atualizarBotoesCartao(false);
      return;
    }
    const resumo = resumirRankingMM(linhas, o.totalFrota, comDetalhes);
    const cartao = montarDadosCartaoRankingMM(e, linhas, {
      mes: formatarMes(o.indice.mes),
      uf: o.uf,
      ufNome: o.nomeLugar,
      resumo,
    });
    if (cartao) atualizarCacheCartaoRanking({ dados: cartao });
    else limparCacheCartaoRanking();
    atualizarBotoesCartao(!!cartao);
  };

  const desenhar = async () => {
    const meu = ++pedido;
    const e = estado();
    if (e.tipo === null) {
      corpo.innerHTML = "";
      montarTextoResumoMM = null;
      limparCacheCartaoRanking();
      atualizarBotoesCartao(false);
      return;
    }
    const tipo = e.tipo;
    const precisa = colunaPrecisaDetalhesMM(e.ordenarPor);
    if (precisa && !detalhesCache) {
      limparCacheCartaoRanking();
      atualizarBotoesCartao(false);
      corpo.innerHTML = `<p class="carregando-mm" aria-busy="true">Carregando idade, importados e municípios das marcas e modelos…</p>`;
      try {
        detalhesCache = await carregarDetalhesMM(o.indice);
      } catch (err) {
        console.error(err);
        if (meu === pedido && o.ativo()) {
          limparCacheCartaoRanking();
          atualizarBotoesCartao(false);
          corpo.innerHTML = markupErroRede();
          ligarErroRede(corpo, () => {
            detalhesCache = null;
            void desenhar();
          });
        }
        return;
      }
      if (meu !== pedido || !o.ativo()) return;
    }
    const chave = JSON.stringify([
      o.uf,
      tipo,
      e.ordenarPor,
      e.ordem,
      e.min,
      e.q,
      e.exclusivas,
      comModeloEfetivoRankingMM(e, tipo),
    ]);
    if (chave !== chavePagina) {
      chavePagina = chave;
      limite = PASSOS_MM[0]!;
    }
    const itens = tipo === "marcas" ? o.marcas : o.modelos;
    const { linhas: ranking, semValor } = montarRankingMM(
      itens,
      e,
      detalhesCache,
      tipo,
    );
    const filtrando = !!e.q.trim();
    const linhas = filtrarLinhasRankingMM(ranking, e.q);
    const comDetalhes = detalhesCache !== null && !o.uf;
    const mostradas = linhas.slice(0, limite);
    const comModeloEfetivo = comModeloEfetivoRankingMM(e, tipo);
    const comparar = atalhoCompararTopRankingMM(tipo, linhas, {
      comModelo: comModeloEfetivo,
    });
    const min = minimoEfetivo(e);
    const rotExc = rotuloFiltroExclusivasMM(e.exclusivas);
    const contagemBase = textoContagemRankingMM(
      linhas.length,
      ranking.length,
      filtrando,
      tipo,
    );
    const contagem =
      filtrando && linhas.length > 0
        ? contagemBase + " (posição mantida no ranking completo)"
        : contagemBase;
    const filtrosAtivos = temFiltrosRankingMMAtivos(e);
    const botaoLimparContagem = htmlLimparFiltrosRankingSeAtivo(
      filtrosAtivos,
      "data-rmm-limpar",
    );
    const maxQtd = maxQtdRankingMM(linhas);
    const resumo =
      `<p class="rmm-resumo" data-rmm-contagem aria-live="polite">${esc(contagem)}` +
      (botaoLimparContagem ? " " + botaoLimparContagem : "") +
      (min > 0 ? ` · ≥ ${formatarInteiro(min)} veículos` : "") +
      (rotExc ? ` · ${rotExc}` : "") +
      (comModeloEfetivo && tipo === "modelos"
        ? ` · ${esc(SUFIXO_COM_MODELO_ATIVO)}`
        : "") +
      ` · ${esc(rotuloOrdemAtivaMM(e))}` +
      (semValor
        ? ` · ${formatarInteiro(semValor)} sem idade informada fora da lista`
        : "") +
      `</p>`;
    const faixaResumo =
      linhas.length > 0
        ? htmlResumoRecorteMM(
            resumirRankingMM(linhas, o.totalFrota, comDetalhes),
            tipo,
            comDetalhes,
            o.uf,
            o.nomeLugar,
          )
        : "";
    const validosModelo =
      tipo === "modelos" ? modelosValidosParaSorteio(linhas) : [];
    const botaoAleatorio =
      tipo === "modelos"
        ? botaoModeloAleatorio(
            validosModelo.length,
            "data-rmm-modelo-aleatorio",
            "Abrir um modelo aleatório deste recorte",
          )
        : tipo === "marcas"
          ? botaoMarcaAleatoria(
              linhas.length,
              "data-rmm-marca-aleatoria",
              "Abrir uma marca aleatória deste recorte",
            )
          : "";
    const botaoDuelo = botaoSortearDueloRankingMm(linhas, tipo);
    const compararHtml = comparar
      ? `<a class="cmp-link-cidade rmm-acao-sec" href="${esc(comparar.href)}" data-rmm-comparar>${esc(comparar.rotulo)}</a>`
      : "";
    const secundariasHtml =
      botaoExportarCsvRanking({
        dataAttr: "data-rmm-csv",
        desabilitado: linhas.length === 0,
        contagem: linhas.length
          ? ` (${formatarInteiro(linhas.length)})`
          : undefined,
        classeExtra: "rmm-acao-sec",
        ariaLabel: `Exportar CSV da lista de ${tipo} (filtro e ordenação ativos)`,
      }) +
      botaoAleatorio +
      botaoDuelo;
    const acoes =
      filtrando && linhas.length === 0
        ? ""
        : htmlAcoesLeituraRankingMM({
            compararHtml,
            secundariasHtml,
          });
    // Pódio Top 3 da lista filtrada. Com busca sem matches, some (estado vazio limpo).
    const podio =
      filtrando && linhas.length === 0
        ? null
        : selecionarPodioMM(tipo, linhas, o.totalFrota, {
            nacionais: ranking,
            comModelo: comModeloEfetivo,
            preferirNacionalSeVazio: filtrando,
          });
    const faixaPodio = podio ? htmlPodioMM(podio) : "";
    const tabela = linhas.length
      ? `<div class="tabela-rolagem"><table class="tabela tabela-cartoes rmm-tabela" aria-label="${esc(tipo === "marcas" ? "Ranking de marcas" : "Ranking de modelos")}"><thead>` +
        cabecalhoTabelaMM(tipo, e, comDetalhes) +
        `</thead><tbody>` +
        mostradas
          .map((l) => linhaHtml(o, tipo, l, e, comDetalhes, maxQtd))
          .join("") +
        `</tbody></table></div>` +
        (filtrando
          ? ""
          : `<p class="rmm-contagem">Mostrando ${formatarInteiro(mostradas.length)} de ${formatarInteiro(linhas.length)}</p>`) +
        (mostradas.length < linhas.length
          ? `<button type="button" class="botao-mais" data-rmm-mais>Mostrar mais</button>`
          : "") +
        `<p class="nota">Clique no título de uma coluna para ordenar (no celular, use Ordenar por). O CSV acompanha o filtro e a ordem ativa.</p>`
      : filtrando || filtrosAtivos
        ? `<p class="rm-vazio rf-vazio">${esc(contagemBase)}. ` +
          htmlLimparFiltrosRankingSeAtivo(
            true,
            "data-rmm-limpar",
            "Limpar filtros",
          ) +
          `</p>`
        : `<p>Nenhum resultado com esses filtros.</p>`;
    corpo.innerHTML = resumo + faixaResumo + faixaPodio + acoes + tabela;
    sincronizarCacheCartao(e, linhas, comDetalhes);
    montarTextoResumoMM = () =>
      resumoTextoRanking({
        escopo: tipo,
        criterio: rotuloOrdemAtivaMM(e),
        filtros: filtrosResumoMM(e, o.uf, o.nomeLugar),
        mes: o.indice.mes,
        itens: itensResumoMM(linhas, e),
        url: window.location.href,
      });
    corpo
      .querySelector<HTMLButtonElement>("[data-rmm-mais]")
      ?.addEventListener("click", () => {
        limite = proximoLimite(limite, linhas.length);
        void desenhar().then(() =>
          corpo.querySelector<HTMLButtonElement>("[data-rmm-mais]")?.focus(),
        );
      });
    const csvBtn = corpo.querySelector<HTMLButtonElement>("[data-rmm-csv]");
    if (csvBtn) csvBtn.disabled = linhas.length === 0;
    csvBtn?.addEventListener("click", () => {
      if (!linhas.length) return;
      const mes = o.indice.mes;
      baixarCsv(
        nomeArquivoCsvMM(o.uf, tipo, e, mes),
        csvRankingMM(linhas, tipo, comDetalhes, {
          mes,
          totalFrota: o.totalFrota,
        }),
      );
    });
    corpo.querySelectorAll("[data-rmm-limpar]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const eAtual = estado();
        if (eAtual.tipo === null) return;
        const limpo = limparFiltrosRankingMMPreservandoTipo(eAtual);
        const campo = container.querySelector<HTMLInputElement>("#rmm-q");
        if (campo) campo.value = "";
        // Preserva aba marcas/modelos; zera busca, mínimo, exclusivas,
        // com_modelo e ordenação. Carros/motos seguem separados no seletor.
        const soBusca =
          eAtual.q.trim() !== "" &&
          !temFiltrosRankingMMAtivos({ ...eAtual, q: "" });
        if (soBusca) {
          sincronizarUrlRankingMM(o.uf, limpo);
          void desenhar().then(() => campo?.focus({ preventScroll: true }));
          return;
        }
        window.location.hash = hashRankingMM(o.uf, limpo);
      });
    });
    corpo
      .querySelector<HTMLButtonElement>("[data-rmm-modelo-aleatorio]")
      ?.addEventListener("click", () => {
        const sorteado = sortearModeloAleatorio(validosModelo);
        if (!sorteado) return;
        const partes = partesChaveModelo(sorteado.chave);
        if (!partes) return;
        window.location.hash = hashModelo(partes.marcaSlug, partes.modeloSlug);
      });
    corpo
      .querySelector<HTMLButtonElement>("[data-rmm-marca-aleatoria]")
      ?.addEventListener("click", () => {
        const sorteada = sortearMarcaAleatoria(
          linhas.map((l) => ({ slug: l.chave })),
        );
        if (!sorteada) return;
        window.location.hash = hashMarca(sorteada.slug);
      });
    corpo
      .querySelector<HTMLButtonElement>("[data-rmm-sortear-duelo]")
      ?.addEventListener("click", () => {
        const hash = sortearDueloRankingMm(
          linhas,
          tipo,
          Math.random,
          comModeloEfetivo,
        );
        if (hash) window.location.hash = hash;
      });
    for (const btn of corpo.querySelectorAll<HTMLButtonElement>(
      "[data-rmm-ordem]",
    )) {
      btn.addEventListener("click", () => {
        const col = btn.getAttribute("data-rmm-ordem") ?? "";
        if (!ehColunaOrdemRankingMM(col)) return;
        if (o.uf && colunaPrecisaDetalhesMM(col)) return;
        // Ordenação: replaceState + redesenho (sem hashchange).
        sincronizarUrlRankingMM(o.uf, {
          ...e,
          tipo: e.tipo ?? "modelos",
          ...proximaOrdemRankingMM(e, col),
        });
        void desenhar().then(() =>
          corpo
            .querySelector<HTMLButtonElement>(`[data-rmm-ordem="${col}"]`)
            ?.focus({ preventScroll: true }),
        );
      });
    }
    o.aoMudarTabela();
  };

  container
    .querySelector<HTMLSelectElement>("#rmm-tipo")
    ?.addEventListener("change", (ev) => {
      const v = (ev.target as HTMLSelectElement).value;
      const e = estado();
      ir({ ...e, tipo: v === "marcas" || v === "modelos" ? v : null });
    });
  container
    .querySelector<HTMLSelectElement>("#rmm-ordem")
    ?.addEventListener("change", (ev) => {
      const v = (ev.target as HTMLSelectElement).value;
      const e = estado();
      if (!ehColunaOrdemRankingMM(v)) return;
      if (o.uf && colunaPrecisaDetalhesMM(v)) return;
      sincronizarUrlRankingMM(o.uf, {
        ...e,
        tipo: e.tipo ?? "modelos",
        ordenarPor: v,
        ordem: direcaoPadraoColunaRankingMM(v),
      });
      void desenhar();
    });
  container
    .querySelector<HTMLSelectElement>("#rmm-ordem-marcas")
    ?.addEventListener("change", (ev) => {
      const v = normalizarOrdemMarcas((ev.target as HTMLSelectElement).value);
      const e = estado();
      ir({ ...e, tipo: "marcas", ...estadoDeOrdemMarcas(v) });
    });
  container
    .querySelector<HTMLSelectElement>("#rmm-min")
    ?.addEventListener("change", (ev) => {
      const v = (ev.target as HTMLSelectElement).value;
      ir({ ...estado(), min: v === "" ? null : Number(v) });
    });
  container
    .querySelector<HTMLInputElement>("#rmm-q")
    ?.addEventListener("input", (ev) => {
      const q = (ev.target as HTMLInputElement).value;
      const e = estado();
      if (e.tipo === null) return;
      // Troca só a URL, sem recarregar a página, para não perder o foco do campo.
      sincronizarUrlRankingMM(o.uf, { ...e, q });
      void desenhar();
    });
  container
    .querySelector<HTMLSelectElement>("#rmm-exclusivas")
    ?.addEventListener("change", (ev) => {
      const exclusivas = lerFiltroExclusivasMM(
        (ev.target as HTMLSelectElement).value || null,
      );
      const e = estado();
      const tipo = e.tipo ?? "modelos";
      // Modelos exclusivos: liga Ignorar "Sem modelo informado" (padrão das
      // páginas estáticas; carros e motos permanecem separados no seletor).
      ir({
        ...e,
        tipo,
        exclusivas,
        ...(tipo === "modelos" && exclusivas !== false
          ? { comModelo: true }
          : {}),
      });
    });
  container
    .querySelector<HTMLInputElement>("#rmm-com-modelo")
    ?.addEventListener("change", (ev) => {
      const comModelo = (ev.target as HTMLInputElement).checked;
      const e = estado();
      ir({ ...e, tipo: "modelos", comModelo });
    });

  void desenhar();
}
