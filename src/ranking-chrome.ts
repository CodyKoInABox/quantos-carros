/**
 * Chrome compartilhado das páginas de Rankings: abas segmentadas,
 * orientação curta, painel "Filtros" recolhível (com badge) e menu
 * "Mais ações" (teclado, Escape, clique fora). HTML puro + wiring DOM
 * mínimo. Visual: `ranking-municipios-moderno.css` + `ranking-moderno.css`.
 */

import "./ranking-municipios-moderno.css";
import "./ranking-moderno.css";
import "./mais-acoes-menu-moderno.css";
import { esc } from "./html";
import { linkMapa } from "./link-mapa";
import {
  ESTADO_PADRAO,
  hashRankingMunicipios,
} from "./ranking-municipios-estado";
import { regiaoPorSlug } from "./regiao-estado-base";
import { HASH_BRASIL, HASH_EXCLUSIVOS, HASH_PESQUISA } from "./rotas";
import { slugTipo } from "./selecao";

/** Classe do chrome com polimento tipográfico / divulgação progressiva. */
export const CLASSE_CHROME_RANKING_MODERNO = "rm-chrome rmm-chrome";

/** Classe da barra (abas + busca + Filtros) no layout moderno. */
export const CLASSE_BARRA_RANKING_MODERNO = "rm-barra rmm-barra";

/** Id estável do texto de orientação sob as abas. */
export const ID_RM_ABAS_ORIENTACAO = "rm-abas-orientacao";

/** Id estável da linha de atalhos (exclusivos / regiões). */
export const ID_RM_ABAS_ATALHOS = "rm-abas-atalhos";

/** Catálogo de carros exclusivos (sem misturar motos). */
export const HASH_RANKING_EXCLUSIVOS_CARROS = HASH_EXCLUSIVOS;

/** Catálogo de motos exclusivas (estritamente separado dos carros). */
export const HASH_RANKING_EXCLUSIVOS_MOTOS = `${HASH_EXCLUSIVOS}?cat=motos-exclusivas`;

/** Hub de rankings (`#/ranking`) — âncora do breadcrumb e da descoberta. */
export const HASH_RANKING_HUB = "#/ranking";

/** Aba Estados (sem query). */
export const HASH_RANKING_ESTADOS = "#/ranking/estados";

/** Aba Municípios / Cidades (sem query). */
export const HASH_RANKING_MUNICIPIOS = "#/ranking/municipios";

/** Home / mapa (`#/`) — âncora do breadcrumb `Início`. */
export const HASH_INICIO_RANKING = "#/";

/** Comparador vazio (descoberta). */
export const HASH_RANKING_COMPARAR = "#/comparar";

/** Classe do breadcrumb nas abas territoriais (reusa tipografia `.mun-breadcrumb`). */
export const CLASSE_BREADCRUMB_RANKING = "mun-breadcrumb rm-breadcrumb";

/** `aria-label` da trilha Início › Rankings › … */
export const ARIA_BREADCRUMB_RANKING = "Você está em";

/** Id estável da faixa de descoberta no topo das abas territoriais. */
export const ID_RM_DESCOBERTA = "rm-descoberta-atalhos";

/** `aria-label` da faixa de caminhos de descoberta. */
export const ARIA_DESCOBERTA_RANKING = "Explorar a partir dos rankings";

/** Folha atual do breadcrumb (hub ou abas territoriais). */
export type FolhaRankingBreadcrumb = "hub" | "estados" | "municipios";

/** Folha atual do breadcrumb nas páginas dedicadas territoriais. */
export type FolhaRankingTerritorio = Exclude<FolhaRankingBreadcrumb, "hub">;

/** Item da faixa de descoberta no topo. */
export interface AtalhoDescobertaRankingTerritorio {
  href: string;
  rotulo: string;
}

/** Aba ativa do seletor principal (ou `resumo` = visão geral MM). */
export type AbaRankingAtiva =
  "estados" | "municipios" | "marcas" | "modelos" | "resumo";

/** Prefixo estável dos ids do menu Mais ações. */
export const ID_RM_MAIS_ACOES_BOTAO = "rm-mais-acoes-botao";
export const ID_RM_MAIS_ACOES_MENU = "rm-mais-acoes-menu";

/** Prefixo estável do painel Filtros. */
export const ID_RM_FILTROS_BOTAO = "rm-filtros-botao";
export const ID_RM_FILTROS_PAINEL = "rm-filtros-painel";

/** Dica curta por aba (title / aria; linguagem direta). */
const DICA_ABA_RANKING: Record<Exclude<AbaRankingAtiva, "resumo">, string> = {
  estados: "Compare a frota dos estados",
  municipios: "Veja as maiores cidades",
  marcas: "Veja as marcas mais comuns",
  modelos: "Veja os modelos mais presentes",
};

/**
 * Critério ativo do ranking territorial (Cidades / Estados) para o texto
 * "Agora: …" sob as abas. Reflete indicador, tipo, ordem crescente na coluna
 * do valor e, de forma concisa, UF / região / porte.
 */
export interface CriterioOrientacaoRanking {
  /** Indicador (`total`, `eletricos`, `por-mil`, `motos-pct`, …). */
  indicador?: string;
  /** Coluna SENATRAN (`TOTAL`, `CAMINHAO`, …) ou slug (`caminhao`). */
  tipo?: string;
  /** `true` quando a coluna do indicador está em ordem crescente (`ord=valor-asc`). */
  asc?: boolean;
  /** Sigla da UF (ex.: `"SP"`). */
  uf?: string | null;
  /** Slug da Grande Região (ex.: `"sudeste"`). */
  regiao?: string | null;
  /** Porte populacional (só municípios; ex.: `"acima-500k"`). */
  porte?: string;
}

/** Plural natural do tipo SENATRAN para a frase "Agora: …". */
const ROTULO_TIPO_ORIENTACAO: Readonly<Record<string, string>> = {
  automovel: "automóveis",
  bonde: "bondes",
  caminhao: "caminhões",
  "caminhao-trator": "caminhões-trator",
  caminhonete: "caminhonetes",
  camioneta: "camionetas",
  "chassi-plataf": "chassis plataforma",
  ciclomotor: "ciclomotores",
  "micro-onibus": "micro-ônibus",
  motocicleta: "motos",
  motoneta: "motonetas",
  onibus: "ônibus",
  quadriciclo: "quadriciclos",
  reboque: "reboques",
  "semi-reboque": "semi-reboques",
  "side-car": "side-cars",
  outros: "outros veículos",
  "trator-estei": "tratores de esteira",
  "trator-rodas": "tratores de rodas",
  triciclo: "triciclos",
  utilitario: "utilitários",
};

/** Sujeito curto do porte (sem “Cidades” — o chamador prefixa). */
const SUJEITO_PORTE_ORIENTACAO: Readonly<Record<string, string>> = {
  "ate-20k": "pequenas",
  "20k-100k": "médias",
  "100k-500k": "grandes",
  "acima-500k": "metrópoles",
};

/** Slug do tipo a partir de coluna SENATRAN ou slug já canônico. */
function slugTipoOrientacao(tipo: string | null | undefined): string | null {
  const raw = (tipo ?? "").trim();
  if (!raw || raw.toUpperCase() === "TOTAL") return null;
  const slug =
    raw.includes(" ") || /[A-Z]/.test(raw) ? slugTipo(raw) : raw.toLowerCase();
  if (!slug || slug === "total") return null;
  return ROTULO_TIPO_ORIENTACAO[slug] ? slug : null;
}

/**
 * Comparativo curto do critério (sem sujeito): "mais veículos",
 * "maior % de motos", "mais veículos por 1.000 hab.", …
 */
export function fraseCriterioOrientacaoRanking(
  c: CriterioOrientacaoRanking = {},
): string {
  const asc = Boolean(c.asc);
  const mais = asc ? "menos" : "mais";
  const maior = asc ? "menor" : "maior";
  const ind = (c.indicador ?? "total").trim().toLowerCase() || "total";
  const tipoSlug = slugTipoOrientacao(c.tipo);
  const tipoPlural = tipoSlug ? ROTULO_TIPO_ORIENTACAO[tipoSlug]! : null;

  if (ind === "eletricos" || ind === "eletricos-pct") {
    return `${maior} % de elétricos e híbridos`;
  }
  if (ind === "diesel-pct") {
    return asc
      ? "menor proporção de veículos a diesel"
      : "maior proporção de veículos a diesel";
  }
  if (ind === "flex-pct") {
    return asc
      ? "menor proporção de veículos flex"
      : "maior proporção de veículos flex";
  }
  if (ind === "gasolina-pct") {
    return asc
      ? "menor proporção de veículos a gasolina"
      : "maior proporção de veículos a gasolina";
  }
  if (ind === "idade-media") {
    // Asc = menor idade = frota mais nova (padrão do indicador).
    return asc ? "frota mais nova" : "frota mais antiga";
  }
  if (ind === "motos-pct") {
    return `${maior} % de motos`;
  }
  if (ind === "crescimento") {
    return `${maior} crescimento da frota`;
  }
  if (ind === "automoveis-por-mil") {
    return `${mais} automóveis por 1.000 hab.`;
  }
  if (ind === "motocicletas-por-mil") {
    return `${mais} motocicletas por 1.000 hab.`;
  }
  if (ind === "por-mil") {
    return tipoPlural
      ? `${mais} ${tipoPlural} por 1.000 hab.`
      : `${mais} veículos por 1.000 hab.`;
  }
  if (ind === "tipo-pct") {
    return tipoPlural
      ? `${maior} % de ${tipoPlural}`
      : `${maior} % do tipo na frota`;
  }
  // total / padrão
  return tipoPlural ? `${mais} ${tipoPlural}` : `${mais} veículos`;
}

/**
 * Sujeito capitalizado + recorte conciso (UF / região / porte).
 * Ex.: "Cidades", "Cidades em SP", "Cidades do Sudeste", "Cidades grandes".
 */
export function sujeitoOrientacaoRanking(
  escopo: "municipios" | "estados",
  c: CriterioOrientacaoRanking = {},
): string {
  const base = escopo === "municipios" ? "Cidades" : "Estados";
  const uf = (c.uf ?? "").trim().toUpperCase();
  if (uf.length === 2) return `${base} em ${uf}`;

  const reg = c.regiao ? regiaoPorSlug(c.regiao) : null;
  if (reg) return `${base} do ${reg.nome}`;

  if (escopo === "municipios") {
    const porte = (c.porte ?? "").trim();
    const adj = porte ? SUJEITO_PORTE_ORIENTACAO[porte] : undefined;
    if (adj === "metrópoles") return "Metrópoles";
    if (adj) return `${base} ${adj}`;
  }
  return base;
}

/**
 * Orientação sob as abas: em ~2s fica claro o que a página mostra
 * (Cidades, Estados, Marcas ou Modelos) e como alternar. Sem jargão.
 * Em Cidades/Estados, o critério ativo (indicador, ordem, tipo, recorte)
 * entra na frase "Agora: …". Regiões entram como filtro (não como aba).
 */
/** Junta sujeito + critério numa frase "Agora: …." sem ponto duplo (`hab.`). */
function fraseAgoraOrientacao(
  sujeito: string,
  criterio?: CriterioOrientacaoRanking,
): string {
  const frase = fraseCriterioOrientacaoRanking(criterio);
  const corpo = `Agora: ${sujeito} com ${frase}`;
  return corpo.endsWith(".") ? corpo : `${corpo}.`;
}

export function textoOrientacaoRanking(
  ativa: AbaRankingAtiva,
  criterio?: CriterioOrientacaoRanking,
): string {
  switch (ativa) {
    case "municipios": {
      const agora = fraseAgoraOrientacao(
        sujeitoOrientacaoRanking("municipios", criterio),
        criterio,
      );
      return `${agora} Troque de aba para Estados, Marcas ou Modelos.`;
    }
    case "estados": {
      const agora = fraseAgoraOrientacao(
        sujeitoOrientacaoRanking("estados", criterio),
        criterio,
      );
      return `${agora} Troque de aba para Cidades, Marcas ou Modelos.`;
    }
    case "marcas":
      return "Agora: Marcas mais comuns na frota. Troque de aba para Modelos, Cidades ou Estados.";
    case "modelos":
      return "Agora: Modelos mais presentes na frota. Troque de aba para Marcas, Cidades ou Estados.";
    case "resumo":
    default:
      return "Escolha uma aba: Cidades, Estados, Marcas ou Modelos. Regiões e exclusivos: atalhos abaixo.";
  }
}

/**
 * Linha discreta sob a orientação: catálogo de exclusivos (carros ≠ motos)
 * e atalho para Regiões em `#/brasil`. Fora da barra e do painel Filtros —
 * clicar aqui nunca abre o popover (são só links).
 */
export function htmlAtalhosDescobertaRanking(): string {
  return (
    `<p class="rm-abas-atalhos" id="${ID_RM_ABAS_ATALHOS}">` +
    `<span class="rm-abas-atalhos-rotulo">Também:</span> ` +
    `<a href="${esc(HASH_RANKING_EXCLUSIVOS_CARROS)}">Carros exclusivos</a>` +
    ` <span class="rm-chrome-sep" aria-hidden="true">·</span> ` +
    `<a href="${esc(HASH_RANKING_EXCLUSIVOS_MOTOS)}">Motos exclusivas</a>` +
    ` <span class="rm-chrome-sep" aria-hidden="true">·</span> ` +
    `<a href="${esc(HASH_BRASIL)}">Regiões</a>` +
    `</p>`
  );
}

/**
 * Caminhos principais a partir das abas territoriais (hub Rankings,
 * exclusivos carros ≠ motos, Comparar, Pesquisar). Ordem fixa e escaneável.
 * Só links — nunca abre o popover Filtros.
 */
export function atalhosDescobertaRankingTerritorio(): readonly AtalhoDescobertaRankingTerritorio[] {
  return [
    { href: HASH_RANKING_HUB, rotulo: "Rankings" },
    { href: HASH_RANKING_EXCLUSIVOS_CARROS, rotulo: "Carros exclusivos" },
    { href: HASH_RANKING_EXCLUSIVOS_MOTOS, rotulo: "Motos exclusivas" },
    { href: HASH_RANKING_COMPARAR, rotulo: "Comparar" },
    { href: HASH_PESQUISA, rotulo: "Pesquisar" },
  ];
}

/** Item do breadcrumb (`<li><a>…</a></li>`). */
function itemBreadcrumbRanking(
  href: string,
  rotulo: string,
  atual = false,
): string {
  const aria = atual ? ' aria-current="page"' : "";
  return `<li><a href="${esc(href)}"${aria}>${esc(rotulo)}</a></li>`;
}

/**
 * Trilha clara nos rankings:
 * - `#/ranking` → Início › Rankings
 * - `#/ranking/estados` → Início › Rankings › Estados
 * - `#/ranking/municipios` → Início › Rankings › Municípios
 */
export function htmlBreadcrumbRanking(folha: FolhaRankingBreadcrumb): string {
  const itens: string[] = [
    itemBreadcrumbRanking(HASH_INICIO_RANKING, "Início"),
  ];
  if (folha === "hub") {
    itens.push(itemBreadcrumbRanking(HASH_RANKING_HUB, "Rankings", true));
  } else {
    itens.push(itemBreadcrumbRanking(HASH_RANKING_HUB, "Rankings"));
    const atualHref =
      folha === "estados" ? HASH_RANKING_ESTADOS : HASH_RANKING_MUNICIPIOS;
    const atualRotulo = folha === "estados" ? "Estados" : "Municípios";
    itens.push(itemBreadcrumbRanking(atualHref, atualRotulo, true));
  }
  return (
    `<nav class="${CLASSE_BREADCRUMB_RANKING}" data-rm-breadcrumb ` +
    `aria-label="${ARIA_BREADCRUMB_RANKING}">` +
    `<ol>` +
    itens.join("") +
    `</ol></nav>`
  );
}

/** Trilha nas abas territoriais (alias tipado de {@link htmlBreadcrumbRanking}). */
export function htmlBreadcrumbRankingTerritorio(
  folha: FolhaRankingTerritorio,
): string {
  return htmlBreadcrumbRanking(folha);
}

/** Trilha no hub `#/ranking`: Início › Rankings. */
export function htmlBreadcrumbRankingHub(): string {
  return htmlBreadcrumbRanking("hub");
}

/**
 * Faixa enxuta de descoberta no topo: links claros, divulgação progressiva
 * (sem empilhar blocos nem abrir popovers). Carros e motos sempre separados.
 */
export function htmlDescobertaRankingTerritorio(): string {
  const itens = atalhosDescobertaRankingTerritorio();
  const links = itens
    .map((a, i) => {
      const link =
        `<a class="rm-descoberta-atalho" href="${esc(a.href)}">` +
        `${esc(a.rotulo)}</a>`;
      if (i >= itens.length - 1) return link;
      return (
        link + ` <span class="rm-descoberta-sep" aria-hidden="true">·</span> `
      );
    })
    .join("");
  return (
    `<nav class="rm-descoberta-nav" id="${ID_RM_DESCOBERTA}" ` +
    `aria-label="${ARIA_DESCOBERTA_RANKING}">` +
    `<span class="rm-descoberta-rotulo">Explorar</span>` +
    `<span class="rm-descoberta-links">${links}</span>` +
    `</nav>`
  );
}

/**
 * Orientação do hub `#/ranking`: só breadcrumb (Início › Rankings).
 * Sem faixa Explorar — evita auto-link "Rankings" e não empilha blocos.
 */
export function htmlOrientacaoRankingHub(): string {
  return `<div class="rm-orientacao">` + htmlBreadcrumbRankingHub() + `</div>`;
}

/**
 * Orientação do topo nas abas territoriais: breadcrumb + faixa de descoberta.
 * Um bloco só — cabe na coluna central de 64rem; não abre Filtros.
 */
export function htmlOrientacaoRankingTerritorio(
  folha: FolhaRankingTerritorio,
): string {
  return (
    `<div class="rm-orientacao">` +
    htmlBreadcrumbRankingTerritorio(folha) +
    htmlDescobertaRankingTerritorio() +
    `</div>`
  );
}

/** Hash canônico de Marcas / Modelos (sem puxar `ranking-mm`). */
export function hashAbaRankingMM(
  tipo: "marcas" | "modelos",
  uf: string | null = null,
): string {
  const base = uf ? `#/ranking/${uf.toLowerCase()}` : "#/ranking";
  return `${base}?tipo=${tipo}`;
}

/**
 * Seletor segmentado: Estados | Cidades | Marcas | Modelos.
 * Em `resumo` (visão geral `#/ranking`), nenhuma aba fica `aria-current`.
 * Inclui orientação, atalhos discretos (exclusivos / regiões) e indicador
 * visual na aba ativa. Não renderiza nem abre o painel Filtros.
 * Em Cidades/Estados, passe `criterio` para o texto "Agora: …" refletir
 * indicador, ordem e recorte ativos.
 */
export function abasRanking(
  ativa: AbaRankingAtiva,
  uf: string | null,
  criterio?: CriterioOrientacaoRanking,
): string {
  const aba = (
    chave: Exclude<AbaRankingAtiva, "resumo">,
    href: string,
    texto: string,
  ) => {
    const ligada = chave === ativa;
    const dica = DICA_ABA_RANKING[chave];
    const rotuloAria = ligada
      ? `${texto} (página atual). ${dica}`
      : `${texto}. ${dica}`;
    return (
      '<a class="aba-ranking' +
      (ligada ? " aba-ativa" : "") +
      '" href="' +
      esc(href) +
      '"' +
      (ligada ? ' aria-current="page"' : "") +
      ' title="' +
      esc(dica) +
      '"' +
      ' aria-label="' +
      esc(rotuloAria) +
      '">' +
      texto +
      "</a>"
    );
  };
  const orientacao = textoOrientacaoRanking(ativa, criterio);
  return (
    '<div class="rm-abas-bloco">' +
    '<nav class="abas-ranking abas-ranking-segmento" aria-label="Tipo de ranking"' +
    ` aria-describedby="${ID_RM_ABAS_ORIENTACAO} ${ID_RM_ABAS_ATALHOS}">` +
    aba("estados", "#/ranking/estados", "Estados") +
    aba(
      "municipios",
      hashRankingMunicipios({ ...ESTADO_PADRAO, uf }),
      "Cidades",
    ) +
    aba("marcas", hashAbaRankingMM("marcas", uf), "Marcas") +
    aba("modelos", hashAbaRankingMM("modelos", uf), "Modelos") +
    "</nav>" +
    `<p class="rm-abas-orientacao" id="${ID_RM_ABAS_ORIENTACAO}">` +
    esc(orientacao) +
    "</p>" +
    htmlAtalhosDescobertaRanking() +
    "</div>"
  );
}

/** Link discreto "← Voltar ao mapa" (sem empilhar ações ao lado). */
export function htmlVoltarRanking(extraHtml = ""): string {
  const extra = extraHtml.trim()
    ? ` <span class="rm-chrome-sep" aria-hidden="true">·</span> ${extraHtml}`
    : "";
  return (
    `<p class="rm-chrome-voltar">` +
    `<a href="${esc(linkMapa())}" data-voltar>← Voltar ao mapa</a>` +
    extra +
    `</p>`
  );
}

export interface OpcoesPainelFiltrosRanking {
  /** Quantidade de filtros secundários ativos (badge). */
  ativos: number;
  /** Conteúdo interno (selects, chips, presets…). */
  corpo: string;
  /**
   * Painel começa aberto. Se omitido, permanece fechado (divulgação
   * progressiva): o badge e os chips/resumo fora do popover bastam.
   * Passe `true` só quando a interação explícita deve deixar o painel aberto
   * (ex.: após o usuário abrir o `<details>` e a página remountar).
   */
  aberto?: boolean;
  /** Sufixo de id quando há mais de um painel na página. */
  idSufixo?: string;
}

/**
 * Botão "Filtros" + painel recolhível. Badge só aparece com `ativos > 0`.
 * Usa `<details>` nativo (teclado + Esc via UA em alguns browsers; wiring
 * extra em {@link ligarPainelFiltrosRanking} sincroniza `aria-expanded`).
 * O atributo `open` só aparece com `aberto: true` — filtros na URL nunca
 * abrem o popover sozinhos (evita cobrir a tabela no desktop).
 */
export function htmlPainelFiltrosRanking(
  o: OpcoesPainelFiltrosRanking,
): string {
  const sufixo = o.idSufixo ? `-${esc(o.idSufixo)}` : "";
  const idPainel = `${ID_RM_FILTROS_PAINEL}${sufixo}`;
  const n = Math.max(0, Math.trunc(o.ativos));
  const aberto = o.aberto === true;
  const badge =
    n > 0
      ? `<span class="rm-filtros-badge" aria-label="${n} filtro${n === 1 ? "" : "s"} ativo${n === 1 ? "" : "s"}">${n}</span>`
      : "";
  return (
    `<details class="rm-filtros${n > 0 ? " rm-filtros-ativos" : ""}"` +
    (aberto ? " open" : "") +
    ` id="${idPainel}">` +
    `<summary class="rm-filtros-botao" id="${ID_RM_FILTROS_BOTAO}${sufixo}">` +
    `<span class="rm-filtros-rotulo">Filtros</span>${badge}` +
    `</summary>` +
    `<div class="rm-filtros-corpo">${o.corpo}</div>` +
    `</details>`
  );
}

export interface OpcoesMaisAcoesRanking {
  /** Itens já renderizados (botões/links) dentro do menu. */
  itensHtml: string;
  /** Sufixo de id. */
  idSufixo?: string;
}

/**
 * Menu "Mais ações": trigger + painel `hidden` (fecha com Esc / clique fora
 * via {@link ligarMaisAcoesRanking}).
 */
export function htmlMaisAcoesRanking(o: OpcoesMaisAcoesRanking): string {
  const sufixo = o.idSufixo ? `-${esc(o.idSufixo)}` : "";
  const idBotao = `${ID_RM_MAIS_ACOES_BOTAO}${sufixo}`;
  const idMenu = `${ID_RM_MAIS_ACOES_MENU}${sufixo}`;
  if (!o.itensHtml.trim()) return "";
  return (
    `<div class="rm-mais-acoes">` +
    `<button type="button" class="rm-mais-acoes-botao" id="${idBotao}"` +
    ` aria-haspopup="true" aria-expanded="false" aria-controls="${idMenu}">` +
    `Mais ações <span class="rm-mais-acoes-seta" aria-hidden="true">▾</span>` +
    `</button>` +
    `<div class="rm-mais-acoes-menu" id="${idMenu}" role="group"` +
    ` aria-label="Mais ações" hidden>` +
    o.itensHtml +
    `</div></div>`
  );
}

/** Barra principal: abas + busca + filtros (uma linha no desktop). */
export function htmlBarraRanking(opcoes: {
  abasHtml: string;
  buscaHtml: string;
  filtrosHtml: string;
}): string {
  return (
    `<div class="${CLASSE_BARRA_RANKING_MODERNO}">` +
    opcoes.abasHtml +
    `<div class="rm-barra-direita">` +
    opcoes.buscaHtml +
    opcoes.filtrosHtml +
    `</div></div>`
  );
}

/**
 * Cabeçalho enxuto: voltar + mais ações | título | subtítulo.
 * Prefira subtítulos curtos e concretos (o que a lista mostra),
 * sem siglas técnicas — a orientação das abas completa o “para onde ir”.
 */
export function htmlTopoRanking(opcoes: {
  titulo: string;
  subtitulo?: string;
  voltarExtraHtml?: string;
  maisAcoesHtml: string;
  classCabecalho?: string;
}): string {
  const sub = opcoes.subtitulo
    ? `<p class="municipio-sub rm-chrome-sub">${opcoes.subtitulo}</p>`
    : "";
  const cls = opcoes.classCabecalho
    ? `municipio-cabecalho ${opcoes.classCabecalho}`
    : "municipio-cabecalho";
  return (
    `<div class="${CLASSE_CHROME_RANKING_MODERNO}">` +
    `<div class="rm-chrome-topo">` +
    htmlVoltarRanking(opcoes.voltarExtraHtml ?? "") +
    opcoes.maisAcoesHtml +
    `</div>` +
    `<header class="${esc(cls)}">` +
    `<h2 class="municipio-titulo">${opcoes.titulo}</h2>` +
    sub +
    `</header></div>`
  );
}

export interface ControleMaisAcoesRanking {
  aberto(): boolean;
  abrir(): void;
  fechar(): void;
  alternar(): void;
}

/**
 * Liga o menu Mais ações: clique alterna, Esc fecha, Tab/clique fora fecha.
 * Espelha o contrato de `ligarNavExplorar`.
 */
export function ligarMaisAcoesRanking(opcoes: {
  botao: HTMLElement;
  menu: HTMLElement;
  doc?: Document;
}): ControleMaisAcoesRanking {
  const { botao, menu } = opcoes;
  const doc =
    opcoes.doc ??
    (typeof document !== "undefined"
      ? document
      : (null as unknown as Document));

  const itens = (): HTMLElement[] =>
    Array.from(
      menu.querySelectorAll<HTMLElement>("a[href], button:not([disabled])"),
    );

  const sincronizar = (aberto: boolean) => {
    botao.setAttribute("aria-expanded", aberto ? "true" : "false");
    menu.hidden = !aberto;
  };

  const aberto = () => botao.getAttribute("aria-expanded") === "true";

  const abrir = () => sincronizar(true);
  const fechar = () => {
    if (!aberto()) return;
    sincronizar(false);
  };
  const alternar = () => (aberto() ? fechar() : abrir());

  sincronizar(false);

  botao.addEventListener("click", (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    alternar();
  });

  botao.addEventListener("keydown", (ev) => {
    if (ev.key === "ArrowDown" || ev.key === "Enter" || ev.key === " ") {
      ev.preventDefault();
      if (!aberto()) abrir();
      itens()[0]?.focus();
      return;
    }
    if (ev.key === "Escape") {
      ev.preventDefault();
      fechar();
    }
  });

  menu.addEventListener("keydown", (ev) => {
    const lista = itens();
    if (!lista.length) return;
    const atual = doc.activeElement as HTMLElement | null;
    const idx = atual ? lista.indexOf(atual) : -1;
    if (ev.key === "Escape") {
      ev.preventDefault();
      fechar();
      botao.focus();
      return;
    }
    if (ev.key === "ArrowDown") {
      ev.preventDefault();
      lista[(idx + 1) % lista.length]?.focus();
      return;
    }
    if (ev.key === "ArrowUp") {
      ev.preventDefault();
      lista[(idx <= 0 ? lista.length : idx) - 1]?.focus();
      return;
    }
    if (ev.key === "Home") {
      ev.preventDefault();
      lista[0]?.focus();
      return;
    }
    if (ev.key === "End") {
      ev.preventDefault();
      lista[lista.length - 1]?.focus();
    }
  });

  if (doc) {
    doc.addEventListener("keydown", (ev) => {
      if (ev.key === "Escape" && aberto()) {
        ev.preventDefault();
        fechar();
        botao.focus();
      }
    });
    doc.addEventListener("click", (ev) => {
      if (!aberto()) return;
      const alvo = ev.target as Node | null;
      if (!alvo) return;
      if (botao.contains(alvo) || menu.contains(alvo)) return;
      fechar();
    });
  }

  return { aberto, abrir, fechar, alternar };
}

/** Liga todos os menus `.rm-mais-acoes` dentro de `raiz`. */
export function ligarMaisAcoesNaPagina(raiz: ParentNode): void {
  for (const wrap of raiz.querySelectorAll<HTMLElement>(".rm-mais-acoes")) {
    const botao = wrap.querySelector<HTMLElement>(".rm-mais-acoes-botao");
    const menu = wrap.querySelector<HTMLElement>(".rm-mais-acoes-menu");
    if (!botao || !menu) continue;
    ligarMaisAcoesRanking({ botao, menu });
  }
}
