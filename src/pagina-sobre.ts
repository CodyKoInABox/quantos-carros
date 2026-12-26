/** Página "Sobre os dados e metodologia" (#/sobre), carregada só quando aberta. */

import "./sobre-ui.css";
import "./sobre-busca-moderno.css";
import "./sobre-pagina-moderno.css";
import "./sobre-a11y-ux-moderno.css";
import "./sobre-leitura-moderno.css";
import { buscarJson } from "./dados";
import type { Dados } from "./dados";
import { formatarData, formatarInteiro, formatarMes } from "./format";
import { esc } from "./html";
import { linkMapa } from "./link-mapa";
import { botaoCopiarLink } from "./copiar-link";
import { botaoImprimir } from "./imprimir";
import { comportamentoScrollSuave } from "./movimento";
import { tituloPagina } from "./titulos";
import { SLUGS_ELETRICOS } from "./ranking-municipios";
import {
  HASH_BRASIL,
  HASH_DESTAQUES,
  HASH_EXCLUSIVOS,
  HASH_FAVORITOS,
  HASH_PESQUISA,
  HASH_SOBRE,
  hashRanking,
} from "./rotas";

export const REPO = "https://github.com/CodyKoInABox/quantos-carros";

/** Hash canônico do Duelo de Modelos (não existe `#/duelo` no roteador). */
export const HASH_DUELO_SOBRE = "#/comparar/modelos";

/** Home do site (mapa). */
export const HASH_INICIO_SOBRE = "#/";

/** Classe do breadcrumb (reusa tipografia `.mun-breadcrumb`). */
export const CLASSE_BREADCRUMB_SOBRE = "mun-breadcrumb sobre-breadcrumb";

/** `aria-label` do breadcrumb de `#/sobre`. */
export const ARIA_BREADCRUMB_SOBRE = "Você está em";

function itemBreadcrumbSobre(
  href: string,
  rotulo: string,
  atual = false,
): string {
  const aria = atual ? ' aria-current="page"' : "";
  return `<li><a href="${esc(href)}"${aria}>${esc(rotulo)}</a></li>`;
}

/** Trilha clara: Início › Sobre. */
export function htmlBreadcrumbSobre(): string {
  return (
    `<nav class="${CLASSE_BREADCRUMB_SOBRE}" data-sobre-breadcrumb ` +
    `aria-label="${ARIA_BREADCRUMB_SOBRE}">` +
    `<ol>` +
    itemBreadcrumbSobre(HASH_INICIO_SOBRE, "Início") +
    itemBreadcrumbSobre(HASH_SOBRE, "Sobre", true) +
    `</ol></nav>`
  );
}

/** Seções da navegação rápida (rolagem sem alterar o hash SPA). */
const SECOES_SOBRE: readonly { id: string; rotulo: string }[] = [
  { id: "sobre-explorar", rotulo: "Começar" },
  { id: "sobre-fontes", rotulo: "Fontes" },
  { id: "sobre-cuidados", rotulo: "Cuidados" },
  { id: "sobre-privacidade", rotulo: "Privacidade" },
  { id: "sobre-codigo", rotulo: "Código" },
];

/** Cartão do guia visual “Por onde começar”. */
export interface CartaoGuiaSobre {
  href: string;
  titulo: string;
  desc: string;
  attrs?: string;
  /** Rotas extras cobertas pelo cartão (ex.: Duelo), validadas nos testes. */
  rotasExtras?: readonly string[];
}

/**
 * Guia visual escaneável no topo de `#/sobre`.
 * Cada `href` (e `rotasExtras`) deve ser rota válida de `lerRota`.
 */
/** Descrição do cartão do mapa com a contagem real do dataset (pt-BR). */
export function descGuiaMapaSobre(totalMunicipios: number): string {
  return (
    "Explore " +
    formatarInteiro(totalMunicipios) +
    " municípios com zoom por região e filtros de veículo."
  );
}

export const GUIA_POR_ONDE_COMECAR: readonly CartaoGuiaSobre[] = [
  {
    href: "#/",
    titulo: "Mapa interativo",
    /** Sobrescrito em `htmlGuiaPorOndeComecar` via `descGuiaMapaSobre`. */
    desc: "Explore municípios com zoom por região e filtros de veículo.",
    attrs: " data-voltar",
  },
  {
    href: HASH_PESQUISA,
    titulo: "Pesquisa avançada",
    desc: "Consulte cor, combustível, ano, tipo ou marca/modelo e exporte CSV.",
  },
  {
    href: "#/ranking/estados",
    titulo: "Rankings",
    desc: "Rankings filtráveis de estados, municípios, marcas e modelos com exportação CSV.",
  },
  {
    href: HASH_EXCLUSIVOS,
    titulo: "Carros e motos exclusivos",
    desc: "Descubra veículos raros no Brasil (carros e motos sempre separados).",
  },
  {
    href: "#/comparar",
    titulo: "Comparar e Duelo",
    desc: "Compare cidades, estados, regiões ou coloque modelos frente a frente.",
    rotasExtras: [HASH_DUELO_SOBRE],
  },
  {
    href: HASH_FAVORITOS,
    titulo: "Favoritos",
    desc: "Salve lugares, marcas e modelos no seu navegador para comparar em 1 clique.",
  },
];
interface FonteArquivo {
  arquivo?: string;
  url?: string;
}

export interface MetaHistoricoSobre {
  meses: string[];
}

export interface IndiceMMSobre {
  mes: string;
  fonte?: FonteArquivo & { fonte?: string; pagina?: string };
}

export interface MetaDimSobre {
  mes: string;
  fonte?: string;
  fontes?: Record<string, FonteArquivo>;
  dimensoes?: Record<
    string,
    { nome: string; categorias?: { slug: string; rotulo: string }[] }
  >;
}

export interface MetasSobre {
  historico: MetaHistoricoSobre | null;
  mm: IndiceMMSobre | null;
  dim: MetaDimSobre | null;
}

/** Busca um arquivo de metadados; se falhar, a página continua sem ele. */
async function opcional<T>(caminho: string): Promise<T | null> {
  try {
    return await buscarJson<T>(caminho);
  } catch {
    return null;
  }
}

export async function carregarMetasSobre(): Promise<MetasSobre> {
  const [historico, mm, dim] = await Promise.all([
    opcional<MetaHistoricoSobre>("historico/meta.json"),
    opcional<IndiceMMSobre>("mm/indice.json"),
    opcional<MetaDimSobre>("dim/meta.json"),
  ]);
  return { historico, mm, dim };
}

function link(url: string | undefined | null, texto: string): string {
  return url
    ? '<a href="' + esc(url) + '" rel="noopener">' + esc(texto) + "</a>"
    : esc(texto);
}

function mes(m: string | undefined): string {
  if (!m) return "";
  try {
    return formatarMes(m);
  } catch {
    return m;
  }
}

/** Nomes dos combustíveis somados em "elétricos e híbridos". */
export function rotulosEletricos(dim: MetaDimSobre | null): string[] {
  const categorias = dim?.dimensoes?.combustivel?.categorias ?? [];
  return SLUGS_ELETRICOS.map(
    (s) => categorias.find((v) => v.slug === s)?.rotulo,
  ).filter((r): r is string => !!r);
}

function htmlNavSecoesSobre(): string {
  const pills = SECOES_SOBRE.map(
    (s) =>
      `<button type="button" class="mun-nav-pill" data-sobre-secao="${esc(s.id)}">${esc(s.rotulo)}</button>`,
  ).join("");
  return (
    `<nav class="mun-nav-secoes" aria-label="Seções desta página">` +
    `<div class="mun-nav-secoes-rolagem">${pills}</div>` +
    `</nav>`
  );
}

function htmlGuiaPorOndeComecar(totalMunicipios: number): string {
  const itens = GUIA_POR_ONDE_COMECAR.map((a) => {
    const desc = a.href === "#/" ? descGuiaMapaSobre(totalMunicipios) : a.desc;
    return (
      `<li class="sobre-atalho">` +
      `<a class="sobre-atalho-link" href="${esc(a.href)}"${a.attrs ?? ""}>` +
      `<span class="sobre-atalho-titulo">${esc(a.titulo)}</span>` +
      `<span class="sobre-atalho-desc">${esc(desc)}</span>` +
      `</a></li>`
    );
  }).join("");
  return (
    `<ul class="sobre-atalhos" aria-label="Por onde começar">` +
    itens +
    `<li class="sobre-atalho sobre-atalho-teclado">` +
    `<span class="sobre-atalho-titulo">Busca global</span>` +
    `<span class="sobre-atalho-desc"><kbd>Ctrl</kbd>+<kbd>K</kbd> (ou <kbd>⌘</kbd>+<kbd>K</kbd>) e a Home entendem perguntas em português sobre frota, marcas, modelos, exclusivos, cores, combustíveis e evolução histórica, além de comparações (<code>comparar sp e rj</code>, <code>comparar campinas e curitiba</code>, <code>norte vs nordeste</code>), duelos (<code>ferrari vs porsche</code>, <code>toyota x honda</code>) e rankings filtrados (<code>cidades com mais carros por habitante</code>, <code>estados com mais carros</code>, <code>marcas mais populares</code>) — e abrem páginas, locais e consultas na ` +
    `<a href="${esc(HASH_PESQUISA)}">página de pesquisa</a>.</span>` +
    `</li>` +
    `</ul>`
  );
}

/** Painel `<details>` com resumo curto e corpo (divulgação progressiva). */
export function htmlDetalheSobre(
  titulo: string,
  hint: string,
  corpo: string,
): string {
  return (
    `<details class="sobre-ui-detalhe">` +
    `<summary class="sobre-ui-detalhe-sumario">` +
    `<span class="sobre-ui-detalhe-titulo">${esc(titulo)}</span>` +
    (hint ? `<span class="sobre-ui-detalhe-hint">${esc(hint)}</span>` : "") +
    `</summary>` +
    `<div class="sobre-ui-detalhe-corpo">${corpo}</div>` +
    `</details>`
  );
}

/**
 * Resumo rápido no topo do bloco de fontes: mês de referência em destaque
 * e fontes principais em uma linha (dados reais de meta / índices).
 */
export function htmlResumoRapidoLeitura(
  dados: Dados,
  metas: MetasSobre,
): string {
  const { meta } = dados;
  const mesRef = mes(meta.mes_referencia) || meta.mes_referencia;
  const publicado = meta.senatran.modificado_em
    ? formatarData(meta.senatran.modificado_em)
    : "";
  const meses = metas.historico?.meses ?? [];
  const inicio = meses[0];
  const fim = meses[meses.length - 1];
  const serie =
    inicio && fim ? `${mes(inicio) || inicio} → ${mes(fim) || fim}` : "";
  const mmMes = metas.mm?.mes;
  const mmRotulo = mmMes ? mes(mmMes) || mmMes : "";

  return (
    `<aside class="sobre-leitura-resumo" aria-label="Resumo rápido das fontes">` +
    `<p class="sobre-leitura-mes">` +
    `<span class="sobre-leitura-mes-rotulo">Mês de referência</span>` +
    `<strong class="sobre-leitura-mes-valor">${esc(mesRef)}</strong>` +
    (publicado
      ? `<span class="sobre-leitura-mes-extra">publicado em ${esc(publicado)}</span>`
      : "") +
    `</p>` +
    `<p class="sobre-leitura-fontes-linha">` +
    `<strong>Fontes:</strong> SENATRAN (frota)` +
    ` · IBGE (malha e população ${esc(String(meta.populacao.ano))})` +
    ` · RENAVAM (marcas e modelos` +
    (mmRotulo ? `, ${esc(mmRotulo)}` : "") +
    `)` +
    (serie ? ` · série ${esc(serie)}` : "") +
    `.</p>` +
    `</aside>`
  );
}

/**
 * Cartões leves das duas fontes principais (SENATRAN e IBGE), escaneáveis
 * sem abrir o dicionário completo.
 */
export function htmlCartoesFontesPrincipais(
  dados: Dados,
  metas: MetasSobre,
): string {
  const { meta } = dados;
  const meses = metas.historico?.meses ?? [];
  const inicio = meses[0];
  const fim = meses[meses.length - 1];
  const publicado = meta.senatran.modificado_em
    ? formatarData(meta.senatran.modificado_em)
    : "";
  const mesRef = mes(meta.mes_referencia) || meta.mes_referencia;
  const serie =
    inicio && fim ? `${mes(inicio) || inicio} → ${mes(fim) || fim}` : "";

  const senatranUrl = meta.senatran.url;
  const senatranTitulo = senatranUrl
    ? `<a href="${esc(senatranUrl)}" rel="noopener">SENATRAN – frota por município e tipo</a>`
    : "SENATRAN – frota por município e tipo";

  const ibgeMalha =
    "https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais.html";
  const ibgePop = "https://sidra.ibge.gov.br/tabela/6579";

  return (
    `<ul class="sobre-fontes-grade" aria-label="Fontes principais">` +
    `<li class="sobre-fonte-card">` +
    `<span class="sobre-fonte-selo">Frota</span>` +
    `<h4 class="sobre-fonte-titulo">${senatranTitulo}</h4>` +
    `<p class="sobre-fonte-desc">Base do mapa e das páginas de cidade, estado, região e Brasil — veículos registrados por município e tipo.</p>` +
    `<span class="sobre-fonte-meta">Referência ${esc(mesRef)}` +
    (publicado ? ` · publicado em ${esc(publicado)}` : "") +
    (serie ? ` · série ${esc(serie)}` : "") +
    `</span>` +
    `</li>` +
    `<li class="sobre-fonte-card">` +
    `<span class="sobre-fonte-selo">Território</span>` +
    `<h4 class="sobre-fonte-titulo">` +
    `<a href="${esc(ibgeMalha)}" rel="noopener">IBGE – malha municipal</a>` +
    `</h4>` +
    `<p class="sobre-fonte-desc">Malha simplificada para o mapa e ` +
    `<a href="${esc(ibgePop)}" rel="noopener">estimativa da população ${esc(String(meta.populacao.ano))}</a>` +
    ` (SIDRA 6579), usada nos números por 1.000 habitantes.</p>` +
    `<span class="sobre-fonte-meta">População ${esc(String(meta.populacao.ano))} · API de malhas v4</span>` +
    `</li>` +
    `</ul>`
  );
}

/** Métricas reais de cobertura no hero (municípios, mês, série). */
export function htmlMetricasSobre(
  totalMunicipios: number,
  mesRef: string,
  inicioSerie: string | undefined,
  fimSerie: string | undefined,
): string {
  const itens: string[] = [
    `<li class="sobre-ui-metrica">` +
      `<span class="sobre-ui-metrica-valor">${formatarInteiro(totalMunicipios)}</span>` +
      `<span class="sobre-ui-metrica-rotulo">municípios cobertos</span>` +
      `</li>`,
    `<li class="sobre-ui-metrica">` +
      `<span class="sobre-ui-metrica-valor">${esc(mes(mesRef) || mesRef)}</span>` +
      `<span class="sobre-ui-metrica-rotulo">mês de referência</span>` +
      `</li>`,
  ];
  if (inicioSerie && fimSerie) {
    const anoIni = inicioSerie.slice(0, 4);
    const anoFim = fimSerie.slice(0, 4);
    const serieValor =
      /^\d{4}$/.test(anoIni) && /^\d{4}$/.test(anoFim)
        ? `${anoIni} → ${anoFim}`
        : `${mes(inicioSerie)} → ${mes(fimSerie)}`;
    itens.push(
      `<li class="sobre-ui-metrica">` +
        `<span class="sobre-ui-metrica-valor">${esc(serieValor)}</span>` +
        `<span class="sobre-ui-metrica-rotulo">série histórica</span>` +
        `</li>`,
    );
  }
  return (
    `<ul class="sobre-ui-metricas" aria-label="Cobertura dos dados">` +
    itens.join("") +
    `</ul>`
  );
}

/** Liga as pills de seção sem alterar `location.hash`. */
export function ligarNavSecoesSobre(container: HTMLElement): void {
  const nav = container.querySelector(".mun-nav-secoes");
  if (!nav) return;
  nav.addEventListener("click", (ev) => {
    const btn = (ev.target as Element | null)?.closest?.("[data-sobre-secao]");
    if (!btn) return;
    const id = btn.getAttribute("data-sobre-secao") ?? "";
    if (!/^sobre-[a-z0-9-]+$/i.test(id)) return;
    const alvo = container.querySelector<HTMLElement>("#" + id);
    if (!alvo) return;
    for (const d of alvo.querySelectorAll<HTMLDetailsElement>(
      "details.sobre-ui-detalhe",
    )) {
      d.open = true;
    }
    alvo.scrollIntoView({
      behavior: comportamentoScrollSuave(),
      block: "start",
    });
  });
}

/**
 * Na impressão, abre os painéis `<details>` para o conteúdo útil sair no
 * papel (e restaura depois).
 */
export function ligarImpressaoSobre(container: HTMLElement): void {
  if (container.dataset.sobrePrintLigado === "1") return;
  container.dataset.sobrePrintLigado = "1";
  const abrir = () => {
    for (const d of container.querySelectorAll<HTMLDetailsElement>(
      "details.sobre-ui-detalhe",
    )) {
      d.dataset.sobrePrintWasOpen = d.open ? "1" : "0";
      d.open = true;
    }
  };
  const restaurar = () => {
    for (const d of container.querySelectorAll<HTMLDetailsElement>(
      "details.sobre-ui-detalhe",
    )) {
      if (d.dataset.sobrePrintWasOpen === "0") d.open = false;
      delete d.dataset.sobrePrintWasOpen;
    }
  };
  const mql = window.matchMedia("print");
  const onChange = () => {
    if (mql.matches) abrir();
    else restaurar();
  };
  if (typeof mql.addEventListener === "function") {
    mql.addEventListener("change", onChange);
  } else {
    mql.addListener(onChange);
  }
  window.addEventListener("beforeprint", abrir);
  window.addEventListener("afterprint", restaurar);
}

export function htmlSobre(
  dados: Dados,
  metas: MetasSobre,
  totalMunicipios: number,
): string {
  const { meta } = dados;
  const meses = metas.historico?.meses ?? [];
  const inicio = meses[0];
  const fim = meses[meses.length - 1];
  const publicado = meta.senatran.modificado_em
    ? ", publicado em " + formatarData(meta.senatran.modificado_em)
    : "";
  const naoInf = meta.senatran.municipio_nao_informado.total;
  const mmMes = metas.mm?.mes;
  const dimMes = metas.dim?.mes;
  const dims = Object.values(metas.dim?.fontes ?? {});
  const nomesDim = Object.values(metas.dim?.dimensoes ?? {}).map((d) => d.nome);
  const eletricos = rotulosEletricos(metas.dim);

  const listaFontes =
    '<ul class="sobre-lista">' +
    "<li><strong>Frota por município e tipo:</strong> " +
    link(
      meta.senatran.url,
      "SENATRAN – frota de veículos por município e tipo",
    ) +
    ", mês de referência <strong>" +
    esc(mes(meta.mes_referencia)) +
    "</strong>" +
    esc(publicado) +
    ". É a base do mapa e das páginas de cidade, estado, região e Brasil.</li>" +
    (inicio && fim
      ? "<li><strong>Série histórica:</strong> arquivos mensais da mesma frota da SENATRAN, de <strong>" +
        esc(mes(inicio)) +
        "</strong> a <strong>" +
        esc(mes(fim)) +
        "</strong> (dezembro de cada ano até 2024 e todos os meses a partir de novembro de 2025). É o que aparece nos gráficos de evolução e na linha do tempo do mapa.</li>"
      : "") +
    "<li><strong>Marcas, modelos e ano de fabricação:</strong> " +
    link(
      metas.mm?.fonte?.pagina ??
        "https://dados.transportes.gov.br/dataset/registro-nacional-de-veiculos-automotores-renavam",
      "RENAVAM, arquivo “I – Frota por UF, município, marca e modelo”",
    ) +
    ", no portal de dados abertos do Ministério dos Transportes" +
    (mmMes ? ", de " + esc(mes(mmMes)) : "") +
    ".</li>" +
    "<li><strong>Combustível, cor, potência, restrição, espécie e eixos:</strong> arquivos complementares da SENATRAN publicados no gov.br" +
    (dimMes ? ", de " + esc(mes(dimMes)) : "") +
    (dims.length ? " (" + dims.length + " arquivos)" : "") +
    (nomesDim.length ? ": " + esc(nomesDim.join(", ").toLowerCase()) : "") +
    ".</li>" +
    "<li><strong>Mapa e população:</strong> " +
    link(
      "https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais.html",
      "IBGE – malha municipal (API de malhas v4)",
    ) +
    ", simplificada para o site ficar leve, e " +
    link(
      "https://sidra.ibge.gov.br/tabela/6579",
      "estimativa da população " + meta.populacao.ano + " (SIDRA, tabela 6579)",
    ) +
    ", usada nos números por 1.000 habitantes.</li>" +
    "<li><strong>Fotos de modelos:</strong> " +
    link("https://www.wikidata.org/", "Wikidata") +
    " e " +
    link("https://commons.wikimedia.org/", "Wikimedia Commons") +
    ", só imagens com licença livre. A maioria vem de um catálogo preparado junto com os dados; quando um modelo não está no catálogo, a página procura a foto na hora, direto no seu navegador.</li>" +
    "</ul>";

  const planilhasSeparadas =
    "<p><strong>Planilhas separadas (sem cruzamento individual):</strong> o SENATRAN publica cada dimensão (cor, combustível, ano, potência, espécie, restrição, marca/modelo) em planilhas separadas, sem microdado por veículo cruzado entre elas. Por isso a " +
    '<a href="' +
    HASH_PESQUISA +
    '">Pesquisa avançada</a> e os painéis de ' +
    '<a href="' +
    HASH_EXCLUSIVOS +
    '">Exclusivos</a> mostram o total oficial de cada critério lado a lado, sem inventar a interseção entre dimensões.</p>';

  const seoEstatico =
    "<p>No build do site, <code>scripts/gerar-seo-estatico.mjs</code> gera HTML indexável e um <code>sitemap.xml</code> a partir da base principal de frota municipal, da base de características da frota e do índice de marcas e modelos (competência " +
    esc(mes(meta.mes_referencia) || meta.mes_referencia) +
    "). As famílias principais são <code>/brasil/*</code> (hub + <strong>5</strong> temáticas nacionais, inclusive <code>/brasil/historico/</code>), <code>/regiao/*</code> (5 hubs + <strong>35</strong> temáticas regionais: marcas, modelos, combustível, cores, ano de fabricação, tipos de veículos e histórico), <code>/estado/&lt;uf&gt;/*</code> (27 hubs + <strong>189</strong> temáticas estaduais nas mesmas 7 dimensões, inclusive <code>/estado/&lt;uf&gt;/historico/</code>), <code>/cidade/*</code>, <code>/marca/*</code>, <code>/modelo/*</code>, <code>/exclusivos/{carros,motos}/*</code> (sempre separados), <code>/rankings/*</code>, <code>/marcas/</code>, <code>/modelos/</code>, <code>/pesquisa/</code>, <code>/comparar/</code> e <code>/mapa-do-site/</code> (índice navegável das seções, regiões, estados e temas). A evolução histórica também tem páginas SEO em <code>/regiao/&lt;slug&gt;/historico/</code> (5). Cada URL estática aponta para a rota hash da SPA correspondente (<code>#/brasil/&lt;tema&gt;</code>, <code>#/regiao/&lt;slug&gt;/&lt;tema&gt;</code>, <code>#/estado/&lt;uf&gt;/&lt;tema&gt;</code>, <code>#/municipio/&lt;cod&gt;/&lt;tema&gt;</code>). Na SPA, região/estado ainda aceitam <code>exclusivos</code> só como scroll; no município, <code>exclusivos</code>, <code>marcas</code>, <code>modelos</code>, <code>combustivel</code>, <code>cores</code>, <code>ano-fabricacao</code>, <code>tipos-de-veiculos</code> e <code>historico</code> rolam até a seção.</p>";

  const fontes =
    '<section id="sobre-fontes" class="secao sobre-secao sobre-ui-secao sobre-leitura-secao">' +
    "<h3>De onde vêm os números</h3>" +
    '<p class="sobre-lead sobre-ui-secao-lead">Datas e arquivos vêm dos metadados oficiais embutidos no site (base principal de frota municipal, base de características da frota e índice de marcas e modelos), não de textos fixos.</p>' +
    htmlResumoRapidoLeitura(dados, metas) +
    htmlCartoesFontesPrincipais(dados, metas) +
    '<p class="sobre-leitura-dica">Detalhes técnicos longos ficam recolhidos — abra só o que precisar.</p>' +
    htmlDetalheSobre(
      "Dicionário de fontes oficiais",
      "SENATRAN, RENAVAM, IBGE e datas reais",
      listaFontes,
    ) +
    htmlDetalheSobre(
      "Planilhas separadas (sem cruzamento individual)",
      "Por que a pesquisa não inventa interseções",
      planilhasSeparadas,
    ) +
    htmlDetalheSobre(
      "Páginas estáticas de SEO",
      "HTML indexável e famílias de URL no build",
      seoEstatico,
    ) +
    "</section>";

  const listaCuidados =
    '<ul class="sobre-lista">' +
    "<li><strong>Locadoras e frotistas:</strong> os veículos são contados no município onde estão registrados, que nem sempre é onde circulam. Cidades pequenas com muitas locadoras ou empresas de frota podem ter mais de 1.000 veículos por 1.000 habitantes. Por isso, rankings por 1.000 habitantes de marcas e modelos consideram só cidades com pelo menos 5.000 habitantes.</li>" +
    "<li><strong>Boa Esperança do Norte (MT):</strong> município novo, que aparece na SENATRAN a partir de novembro de 2025. Na série histórica ele fica sem dados de 2013 a 2024 (aparece em cinza no mapa de períodos antigos) e fica fora do ranking de crescimento 2013 → 2026.</li>" +
    "<li><strong>Distrito de Ibitiúva (SP):</strong> em alguns meses a SENATRAN listou Ibitiúva, distrito de Pitangueiras (SP), como se fosse um município. Esses veículos foram somados a Pitangueiras.</li>" +
    "<li><strong>Veículos sem município informado:</strong> não entram no mapa nem nos totais por município" +
    (naoInf > 0
      ? " (em " +
        esc(mes(meta.mes_referencia)) +
        ", " +
        formatarInteiro(naoInf) +
        (naoInf === 1 ? " veículo" : " veículos") +
        " na frota por tipo)"
      : "") +
    ". A quantidade aparece na nota do rodapé. Nos arquivos de marcas e de características há bem mais veículos sem município, então os totais dessas páginas podem ser um pouco diferentes do mapa.</li>" +
    "<li><strong>Marcas e modelos:</strong> o RENAVAM grava marca e modelo juntos, com grafias diferentes para o mesmo veículo. O site separa a marca do modelo e junta as grafias equivalentes num nome só. Reboques, semirreboques e máquinas aparecem marcados como tal.</li>" +
    "<li><strong>Elétricos e híbridos:</strong> o indicador soma os combustíveis com parte elétrica" +
    (eletricos.length ? ": " + esc(eletricos.join("; ")) : "") +
    ".</li>" +
    "<li><strong>Municípios:</strong> o site usa os " +
    formatarInteiro(totalMunicipios) +
    " municípios (incluindo o Distrito Federal e Fernando de Noronha) da malha atual do IBGE.</li>" +
    "</ul>";

  const cuidados =
    '<section id="sobre-cuidados" class="secao sobre-secao sobre-ui-secao sobre-leitura-secao">' +
    "<h3>Cuidados na leitura</h3>" +
    '<p class="sobre-lead sobre-ui-secao-lead">Pontos de atenção ao interpretar rankings, mapas e cruzamentos aparentes entre dimensões.</p>' +
    '<p class="sobre-leitura-dica">A lista completa de limitações abre sob demanda, para não pesar a leitura no celular.</p>' +
    htmlDetalheSobre(
      "Limitações e particularidades",
      "Locadoras, municípios novos, grafias e elétricos",
      listaCuidados,
    ) +
    "</section>";

  const explorar =
    '<section id="sobre-explorar" class="secao sobre-secao sobre-ui-secao"><h3>Por onde começar</h3>' +
    '<p class="sobre-lead sobre-ui-secao-lead">Escolha uma área do site — ou use a busca global com <kbd>Ctrl</kbd>+<kbd>K</kbd> (também na Home).</p>' +
    htmlGuiaPorOndeComecar(totalMunicipios) +
    htmlDetalheSobre(
      "Detalhes das funcionalidades",
      "Mapa, pesquisa, rankings, exclusivos e atalhos",
      "<p>Rotas principais: " +
        '<a href="' +
        esc(linkMapa()) +
        '" data-voltar>Mapa</a> (<code>#/</code>), ' +
        '<a href="' +
        HASH_BRASIL +
        '">Brasil</a> (<code>#/brasil</code> e <code>#/brasil/&lt;tema&gt;</code>: combustivel, cores, ano-fabricacao, tipos-de-veiculos, historico), regiões (<code>#/regiao/&lt;slug&gt;</code> e <code>#/regiao/&lt;slug&gt;/&lt;tema&gt;</code>: marcas, modelos, combustivel, cores, ano-fabricacao, tipos-de-veiculos, exclusivos, historico), estados (<code>#/estado/&lt;UF&gt;</code> e <code>#/estado/&lt;UF&gt;/&lt;tema&gt;</code>, mesmos temas), municípios (<code>#/municipio/&lt;codigo&gt;</code> e <code>#/municipio/&lt;codigo&gt;/&lt;tema&gt;</code>: exclusivos, marcas, modelos, combustivel, cores, ano-fabricacao, tipos-de-veiculos, historico), ' +
        '<a href="' +
        hashRanking(null) +
        '">rankings</a> (<code>#/ranking*</code>: marcas/modelos, ' +
        '<a href="#/ranking/municipios">municípios</a>, ' +
        '<a href="#/ranking/estados">estados</a>), ' +
        '<a href="#/comparar">comparativos</a> (<code>#/comparar*</code>: cidades, ' +
        '<a href="#/comparar/estados">estados</a>, ' +
        '<a href="#/comparar/regioes">regiões</a>, marcas e ' +
        '<a href="' +
        HASH_DUELO_SOBRE +
        '">Duelo de Modelos</a>), ' +
        '<a href="' +
        HASH_PESQUISA +
        '">Pesquisa</a> (<code>#/pesquisa</code> + busca global <kbd>Ctrl</kbd>+<kbd>K</kbd> / Home), marcas (<code>#/marca/&lt;slug&gt;</code>), modelos (<code>#/modelo/&lt;marca&gt;/&lt;modelo&gt;</code>), ' +
        'as <a href="' +
        HASH_EXCLUSIVOS +
        '">marcas exclusivas e superesportivos</a> (<strong>Carros exclusivos</strong> e <strong>Motos exclusivas</strong> sempre separados em todo o site e nas páginas SEO estáticas; carros e motos em abas separadas, filtros sincronizados na URL, cartograma de 27 UFs e perfil local SENATRAN), ' +
        '<a href="' +
        HASH_DESTAQUES +
        '">Destaques</a>, ' +
        '<a href="' +
        HASH_FAVORITOS +
        '">Favoritos</a> e esta página. ' +
        "A Pesquisa avançada (#/pesquisa) aceita linguagem natural em PT-BR com autocomplete e chips removíveis, compara 2 locais, mostra cartograma das 27 UFs e o atalho Ver no mapa — sempre com totais oficiais por planilha, sem cruzamentos inventados. A busca global (Ctrl+K e Home) entende perguntas sobre frota, marcas, modelos, exclusivos (carros e motos separados), cores, combustíveis e evolução histórica por cidade, estado, região e Brasil; também comparações entre cidades/estados/regiões (comparar sp e rj, comparar campinas e curitiba, norte vs nordeste), duelos de marcas/modelos (ferrari vs porsche, toyota x honda) e rankings filtrados (cidades com mais carros por habitante, estados com mais carros, marcas mais populares). " +
        'No mapa, presets rápidos (Frota total, Carros / 1.000 hab., Motos (% da frota), Caminhonetes (% da frota), Caminhões (% da frota), Ônibus (% da frota), Crescimento 2013→2026, Elétricos e híbridos, Diesel (% da frota), Alta potência (200+ cv), > 500 cv (%), 301–500 cv (%), 151–200 cv (%), 126–150 cv (%), 101–125 cv (%), 76–100 cv (%), 51–75 cv (%), 21–50 cv (%), Até 20 cv (%), Flex (%), Gasolina (%), Etanol (%), GNV (%), Financiados (%), Coleção (%), Roubo/furto (%), Sem restrição (%), Judicial (%), Benefício tributário (%), Leasing (%), Administrativa (%), Reserva de domínio (%), Penhor (%), Baixa alienação judicial (%), Brancos (%), Pretos (%), Prata (%), Vermelhos (%), Cinza (%), Azuis (%), Verdes (%), Amarelos (%), Marrons (%), Laranjas (%), Beges (%), Dourados (%), Roxos (%), Rosas (%), Grená (%), Fantasia (%), Carga (%), Mistos (%), Tração (%), Especiais (%), Corrida (%), Passageiros (%), 5+ eixos (%), 4 eixos (%), 3 eixos (%), 2 eixos (%), 1 eixo (%), Híbrido gasolina/elétrico (%), Híbrido flex (%), Híbrido plug-in (%), Flex + GNV (%), Gasolina + GNV (%), Híbrido (%), Híbrido diesel/elétrico (%), Álcool + GNV (%), Elétrico fonte externa (%), Elétrico fonte interna (%), Gasolina / gás natural (%), Gás metano (%), Álcool / gás natural (%), Diesel + GNV (%), Gasogênio (%), GNL (%), Diesel / gás natural (%), Célula de combustível (%), Etanol / elétrico (%), Híbrido + GNV (%) — 81 no total, validados contra a base de características da frota; pílulas de grupo com contagem — Todos (81), Geral (7), Combustível (26), Cor (16), Espécie (7), Restrição (10), Potência (10) e Eixos (5) —, busca em tempo real sem diferenciar acentos nem maiúsculas (atalho <kbd>f</kbd> no mapa; <kbd>Esc</kbd> limpa ou tira o foco), contador "N de 81" e estado vazio com Limpar filtro, e botão Aleatório, que sorteia entre os presets visíveis sem repetir o atual (também pelo atalho <kbd>s</kbd>) e a métrica % da frota por tipo; ao focar um lugar, o banner mostra um resumo da frota; o atalho Ver ranking abre o Ranking de municípios preservando tipo, métrica, crescimento/elétricos e foco geográfico; o botão Cidade aleatória sorteia um município (atalho <kbd>a</kbd>); no cartão do município selecionado há também Copiar resumo. ' +
        "Rankings de municípios e estados têm presets rápidos (Maior frota, Carros / 1.000 hab., Motos (% da frota), Caminhões (% da frota), Crescimento 2013–2026, Elétricos e híbridos), preservando região/UF/porte nos municípios e a região nos estados, além de % de motocicletas na frota e filtro por Tipo de veículo (SENATRAN: total, por 1.000 hab. ou % da frota), com ordenação clicável nos cabeçalhos (aria-sort; Baixar CSV na ordem ativa — slug da busca ?q= no nome do arquivo; botão desabilitado com 0 linhas; ?ord= na URL, preservando ?q=), busca que preserva a posição oficial no ranking, mini-barras proporcionais ao líder, Comparar top 2/3 (acompanhando filtro e ordenação aria-sort), Cidade aleatória e Sortear duelo no ranking de municípios, Copiar resumo, Ver no mapa e uma faixa de resumo agregado do recorte (população, frota, taxa por 1.000 hab. e % da frota do Brasil); no ranking de estados, Estado aleatório (respeitando o filtro ativo), Sortear duelo e filtro instantâneo por estado/UF (type=&quot;search&quot;, insensível a acentos, contagem ao vivo, Limpar filtro, CSV sincronizado; ?q= via replaceState; slug da busca no arquivo; botão desabilitado com 0 linhas; preserva a posição real no ranking); o ranking explorável de marcas e modelos também tem presets (Marcas mais comuns, Modelos mais comuns, mais novos, mais antigos, mais importados e mais espalhados; em UF só os 2 por quantidade), ordenação clicável nos cabeçalhos (aria-sort; Baixar CSV na ordem ativa — slug da busca ?q= no nome do arquivo; botão desabilitado com 0 linhas; ?ord= na URL, preservando ?q= e ?com_modelo=1), Comparar top 2/3 (acompanhando filtro e ordenação; em modelos nunca inclui &quot;Sem modelo informado&quot;), Copiar resumo, filtro Só carros exclusivos / Só motos exclusivas (?exclusivas=1 para carros, legado; ?exclusivas=motos; refletido em resumo, CSV, cartão PNG e Comparar top 2/3, sem misturar os dois), na aba Modelos Ignorar &quot;Sem modelo informado&quot; (?com_modelo=1, desligado por padrão; refletido em lista, resumo, CSV, cartão PNG e Comparar top 2/3), filtro instantâneo por nome (type=&quot;search&quot;, contagem ao vivo, Limpar filtro, CSV sincronizado; ?q= via replaceState; slug da busca no arquivo; botão desabilitado com 0 linhas; posição mantida no ranking completo), Marca aleatória (aba marcas) / Modelo aleatório (aba modelos; sempre exclui &quot;Sem modelo informado&quot;), Sortear duelo (2 itens distintos do recorte; em modelos nunca inclui &quot;Sem modelo informado&quot;) e resumo agregado (itens, veículos, % da frota e, no Brasil com detalhes, idade média e % de importados); em municípios dá para filtrar por região, porte, filtro instantâneo por município/UF (?q= via replaceState; preserva a posição real) e Só favoritas, com estrela compacta (soIcone) ao lado de cada cidade. " +
        "Nas tabelas de Distribuição por tipo de veículo (Brasil, região, estado e município), cada tipo abre o Ranking de municípios já filtrado; nos comparadores de cidades, estados e regiões, cada tipo abre o ranking filtrado (municípios ou estados). " +
        "Em Destaques e recordes há chips rápidos de região (Brasil, Norte, Nordeste, Centro-Oeste, Sudeste, Sul), chips de filtro por tema (?tema=: Todos, Frota e tipos, Cores, Combustíveis, Anos e potência, Espécie e restrições, Exclusivos; com contagem e aria-pressed; sincronizados com Baixar CSV, Copiar resumo e Cartão PNG; filtro instantâneo sem perder o foco do teclado), busca instantânea nos cartões (type=&quot;search&quot;, NFD / case-insensitive, por título, sinônimos, tema, município/UF ou marca/modelo; ?q= via replaceState; combinada com ?tema=; contagem ao vivo e Limpar filtro; também sincronizada com Baixar CSV, Copiar resumo e Cartão PNG — slug no arquivo, filtro no título; botões desabilitados com 0 resultados; atalhos <kbd>f</kbd> e <kbd>Esc</kbd>) e faixa de resumo do recorte (com link para a página do estado ou da região quando filtrado); dá para filtrar por região ou UF, com barra Surpreenda-me (Cidade aleatória, Carro exclusivo aleatório e Moto exclusiva aleatória — carros e motos sempre separados, sem &quot;Sem modelo informado&quot;), Copiar resumo, Baixar CSV completo do recorte (todas as seções não vazias, mantendo Carros exclusivos e Motos exclusivas separados; respeita ?tema= e a busca) e atalhos a partir das páginas de estado e região; cartões de caminhões, ônibus e caminhonetes (por 1.000 hab. e fatia), Maior fatia de automóveis e Menos veículos por 1.000 hab. (todos com Baixar CSV e Comparar top 3); cartões Maior crescimento 2013 → 2026 e Menor crescimento 2013 → 2026 (municípios ≥ 50 mil hab.); cartões Mais veículos a diesel (%), Mais veículos a GNV (%), Mais veículos flex (%), Mais veículos a etanol (%), Mais veículos a gasolina (%), Mais veículos híbridos gasolina/elétrico (%), Mais veículos híbridos flex (%), Mais veículos híbridos plug-in (%), Mais veículos flex + GNV (%), Mais veículos gasolina + GNV (%), Mais veículos híbridos (%), Mais veículos híbridos diesel/elétrico (%), Mais veículos álcool + GNV (%), Mais veículos elétricos (fonte externa) (%), Mais veículos elétricos (fonte interna) (%), Mais veículos gasolina / gás natural (%), Mais veículos a gás metano (%), Mais veículos álcool / gás natural (%), Mais veículos diesel + GNV (%), Mais veículos a gasogênio (%), Mais veículos a GNL (%), Mais veículos diesel / gás natural (%), Mais veículos a célula de combustível (%), Mais veículos etanol / elétrico (%), Mais veículos híbrido + GNV (%), Mais veículos de alta potência (200+ cv, %), Mais veículos de coleção (por 100 mil hab. / placa preta), Mais veículos de carga (%), Mais veículos mistos (%), Mais veículos de tração (%), Mais veículos financiados (alienação fiduciária, %), Mais veículos com restrição judicial (%), Mais veículos com restrição de roubo/furto (%), Mais veículos sem restrição (%), Mais benefício tributário (%), Mais veículos em leasing (%), Mais veículos com restrição administrativa (%), Mais veículos brancos (%), Mais veículos pretos (%), Mais veículos prata (%), Mais veículos vermelhos (%), Mais veículos cinza (%), Mais veículos azuis (%), Mais veículos especiais (%), Mais veículos verdes (%), Mais veículos com reserva de domínio (%), Mais veículos amarelos (%), Mais veículos com penhor (%), Mais veículos de corrida (%), Mais veículos marrons (%), Mais veículos laranjas (%), Mais veículos beges (%), Mais veículos dourados (%), Mais veículos roxos (%), Mais veículos rosas (%), Mais veículos grená (%) e Mais veículos fantasia (%), Mais veículos de passageiros (%), Mais veículos com baixa de alienação judicial (%), Mais veículos de 151 a 200 cv (%), Mais veículos de 126 a 150 cv (%), Mais veículos de 101 a 125 cv (%), Mais veículos de 76 a 100 cv (%), Mais veículos de 51 a 75 cv (%), Mais veículos de 21 a 50 cv (%), Mais veículos de até 20 cv (%), Mais veículos acima de 500 cv (%), Mais veículos de 301 a 500 cv (%), Mais veículos de 201 a 300 cv (%), Mais veículos de 2 eixos (%), Mais veículos de 1 eixo (%), Mais veículos de 3 eixos (%), Mais veículos de 4 eixos (%), Mais veículos de 5 ou mais eixos (%) (temas anos-potencia, cores e especie-restricoes; busca, Ver no mapa, Explorar na Pesquisa, Comparar top 3, CSV e Cartão PNG) e Mais veículos pesados (3+ eixos, %); nas linhas de municípios dos cartões, estrela compacta de favoritar (soIcone, aria-label contextual, oculta em @media print); nos cartões Marcas líderes e Modelos líderes, Comparar top 3, e Ver ranking de modelos abre direto na aba de modelos; na visão nacional, cartões de Marcas e Modelos com frota mais nova, mais antiga, mais importados e mais espalhados no Brasil; há também os cartões Carros exclusivos e Motos exclusivas (top 5 de cada grupo, com Comparar top 3 separado). " +
        "Páginas de município, estado, região e Brasil (e o comparador geográfico) mostram a Composição da frota em cinco grupos; na cidade, as tabelas Veículos por tipo, Marcas e modelos mais comuns e Evolução da frota (números em tabela) são ordenáveis pelos cabeçalhos (com Baixar CSV na ordem ativa; ?ord_marcas= / ?ord_modelos= nas tabelas de marcas/modelos; o gráfico da evolução permanece cronológico), as tabelas Marcas e modelos mais comuns têm filtro instantâneo (type=&quot;search&quot;, insensível a acentos, contagem ao vivo, Limpar filtro, CSV do recorte — slug da busca no arquivo; botão desabilitado com 0 linhas — e atalho <kbd>f</kbd>; ?q_marcas= / ?q_modelos= via replaceState), e o Perfil da frota (combustível, cor, idade, potência, espécie, eixos e restrições) tem Baixar CSV, com amostras reais de cor e resumo de idade da frota; em #/regiao e #/estado, a Distribuição por tipo de veículo e as tabelas Marcas e modelos mais comuns também são ordenáveis pelos cabeçalhos (com Baixar CSV na ordem ativa; ?ord= na URL, preservando ?q=), e o Perfil da frota (combustível, cor, idade, potência, espécie, eixos e restrições — todas as 6 dimensões da SENATRAN mais a idade —, comparados com o Brasil) tem Baixar CSV das 6 dimensões e da idade (amostras reais de cor e resumo de idade da frota); em #/brasil, as tabelas Regiões, Tipos, Top marcas e Top modelos são ordenáveis pelos cabeçalhos (com Baixar CSV na ordem ativa; Estados já era; ?ord= na URL, preservando ?q=), a tabela de estados tem filtro instantâneo (type=&quot;search&quot; por nome/UF/região, contagem ao vivo, Limpar filtro e CSV sincronizado; ?q= via replaceState; slug da busca no arquivo; botão desabilitado com 0 linhas), e o Perfil da frota brasileira (combustível, cor, idade, potência, espécie, eixos e restrições — todas as 6 dimensões da SENATRAN mais a idade) tem Baixar CSV das 6 dimensões e da idade (amostras reais de cor e resumo de idade da frota); a tabela Posição no ranking (incluindo Automóveis por 1.000 hab.) liga cada posição ao Ranking de municípios, e há Outro município, Comparar com &lt;Capital&gt; (omitido na própria capital; também no painel do mapa), Frota parecida no estado (chips e Comparar com semelhantes) e Cidades de porte parecido com estrela compacta (soIcone); no resumo do estado, as posições nacionais e na própria região abrem o Ranking de estados, e na região as posições entre regiões abrem #/brasil; em #/brasil, #/regiao e #/estado, Município aleatório (omitido em UFs com 1 município, como o DF) e Copiar resumo; no estado, Outro estado; na região, Outra região; na página do município, Copiar resumo. " +
        "Nas páginas de marca e de modelo, Copiar resumo (respeitando ?com_modelo=1 na marca); as tabelas Por estado e Por região são ordenáveis pelos cabeçalhos (com Baixar CSV na ordem ativa; ?ord= na URL, preservando ?q= e ?com_modelo=1; o seletor Ordenar por continua para métricas avançadas) e Estado aleatório, Sortear duelo, Comparar top 3 estados / Comparar top 3 regiões acompanham a ordenação; Por região lista as 5 macrorregiões (total, %, por 100 mil hab., respeitando ?com_modelo=1); em Cidades com mais, Comparar top 3; na lista completa de cidades (Ver todas as N cidades), filtro instantâneo por cidade/UF (type=&quot;search&quot;, insensível a acentos, contagem ao vivo e Limpar filtro; ?q= via replaceState, preservando ?com_modelo=1), ordenação clicável nos cabeçalhos (com Cidade aleatória, Sortear duelo, Comparar top 3 cidades / Comparar top 2 cidades e Baixar CSV na ordem ativa — slug da busca no arquivo; botão desabilitado com 0 linhas —, respeitando ?com_modelo=1; ?ord= na URL), estrela compacta (soIcone) ao lado de cada município, filtros Estado (UF) e Só favoritas; na marca, a tabela de modelos é ordenável pelos cabeçalhos (com Baixar CSV na ordem ativa; ?ord=), Comparar top 3 (ou 2) modelos, Modelo aleatório e Sortear duelo na seção Modelos da marca (sempre sem &quot;Sem modelo informado&quot;; duelo oculto com menos de 2 modelos válidos; acompanham o recorte filtrado da lista) e Ignorar &quot;Sem modelo informado&quot; (?com_modelo=1 ligado por padrão na tabela de modelos; ?com_modelo=0 mostra todos; total SENATRAN da marca intacto nos KPIs; só quando a marca tem entradas genéricas; refletido na tabela, CSV, cartão PNG e Comparar top 3; propaga nos links para #/comparar/marcas e #/exclusivos); marcas do catálogo de exclusivos ganham selo clicável de categoria (com origem clicável para #/exclusivos?pais=&lt;slug&gt; e, se raras, badge Raridade no Brasil), e na página da marca há Outras marcas da categoria com Comparar com concorrentes e o botão Outra marca exclusiva; nas marcas fora do catálogo, Outra marca e Marcas de porte parecido (chips, Comparar com marcas vizinhas e link para #/ranking); na página do modelo, Outro modelo (sempre sem &quot;Sem modelo informado&quot;), Outros modelos da marca (até 6, Comparar modelos da marca e link para #/marca/&lt;slug&gt;) e Modelos de porte parecido (outras marcas, ignorando &quot;Sem modelo informado&quot;, com Comparar com semelhantes). " +
        "A busca do topo acha também Marcas exclusivas, suas categorias (exclusivos, superesportivos, alto luxo, luxo, raridades) e países de origem (?pais=&lt;slug&gt;, com aliases como italianos, britânicos, alemães, americanos, chineses, franceses, holanda, brasileiros, japoneses e coreanos) e guarda Recentes e até 20 Favoritos só no navegador (estrela compacta soIcone, com aria-label contextual e oculta em @media print, nas fichas de #/comparar, na tabela de #/ranking/municipios, nas tabelas de municípios em #/estado, #/regiao, #/marca, #/modelo, #/exclusivos, Cidades de porte parecido, cartões de #/destaques e nas sugestões de município da busca; no painel Favoritas, Sortear duelo (com ≥ 3 favoritas distintas; sorteia duas delas e abre #/comparar?cidades=...), Copiar link (#/municipio/... ou #/comparar?cidades=...), Copiar resumo, Cartão PNG 1200×630, Baixar CSV e Limpar (confirmação inline Limpar → Confirmar?, sem window.confirm; só com 2+ favoritas)); nas páginas de região e de estado, a tabela de municípios tem filtro instantâneo (type=&quot;search&quot;, insensível a acentos, contagem ao vivo e Limpar filtro; ?q= via replaceState) e é ordenável (com filtro por UF na região, Porte populacional e Só favoritas; ?ord= na URL, preservando ?q=; estrela compacta soIcone em cada município), com Cidade aleatória, Sortear duelo, Comparar top 3 cidades / Comparar top 2 cidades e Baixar CSV ao vivo conforme busca, UF, porte, favoritas e ordenação (respeitando ?com_modelo=1 na URL; slug da busca no arquivo; botão desabilitado com 0 linhas); com filtro ativo (busca, UF, porte ou favoritas), uma faixa de resumo agregado do recorte soma população, frota, taxa por 1.000 hab. e % da frota do estado/região; em Municípios com mais veículos, Comparar top 3 separado em Em quantidade e Por 1.000 habitantes; na região, Estados da região é ordenável com Estado aleatório, Sortear duelo e Comparar top 3 estados; na página do estado, Outros estados da região (por porte populacional, com comparação 1×1 e atalho para #/comparar/estados), Estados de frota parecida (chips e Comparar com semelhantes) e Outro estado; na página da região, Outras regiões do Brasil (chips por frota total e atalho Comparar regiões para #/comparar/regioes) e Outra região; há também atalho Comparar. " +
        "Na página do Brasil, Região aleatória, Sortear duelo e Comparar top 3 regiões (pelas 3 maiores em frota), Estado aleatório, Sortear duelo e Comparar top 3 estados / Comparar top 2 estados (acompanhando filtro e ordenação da tabela, respeitando ?com_modelo=1 na URL) e Baixar CSV nas tabelas principais (regiões, estados, tipos, marcas e modelos; na tabela de estados, slug da busca ?q= no arquivo e botão desabilitado com 0 linhas); nas tabelas de Marcas e Modelos mais comuns em #/ranking, #/brasil, estado, região e município, Comparar top 3; nas listas completas Ver todas as marcas e Ver todos os modelos da página do município, filtro Exclusivas (Carros exclusivos / Motos exclusivas); as seções Carros exclusivos e Motos exclusivas aparecem em #/brasil, região, estado e município. " +
        "Em Exclusivos (#/exclusivos) há 50 marcas exclusivas do RENAVAM em 11 países de origem, com abas Carros exclusivos e Motos exclusivas (totais, resumos, gráficos, rankings, CSV, cartão PNG, Copiar resumo e Sortear carro/moto exclusivo nunca misturam os dois; o Copiar resumo respeita ?com_modelo=1); na aba Carros, chips de subcategoria (Todos os carros, Superesportivos, Alto luxo, Esportivos icônicos, Elétricos exclusivos) e barra empilhada que alterna Por categoria e Por país de origem; na aba Motos, composição direto por país de origem; clique no segmento ou na legenda filtra via ?cat= ou ?pais=&lt;slug&gt;, filtro por País de origem (?pais=&lt;slug&gt;, refletido em resumo, CSV, cartão PNG, Comparar top 3 e Onde estão no Brasil?), busca por marca/modelo/origem (?q= via replaceState na aba ativa; contagem ao vivo Mostrando X de Y marcas, Limpar filtro; Baixar CSV, Copiar resumo e Cartão PNG sincronizados com a busca — slug no arquivo, filtro no título; botões desabilitados com 0 marcas; mantendo Carros e Motos separados), tabela de marcas ordenável pelos cabeçalhos (Marca, País, Veículos, % do segmento, Modelos, Raridade; Baixar CSV na ordem ativa), Só raridades (&lt; 10), Ignorar &quot;Sem modelo informado&quot; (?com_modelo=1, desligado por padrão para preservar o total oficial da SENATRAN; refletido em totais, rankings, CSV, cartão PNG e Comparar top 3; propaga nos links para #/marca e #/comparar/marcas), Sortear carro exclusivo / Sortear moto exclusiva (respeitando a aba e o filtro ativo; sempre exclui &quot;Sem modelo informado&quot;; desabilitado sem elegíveis; oculta em @media print), Sortear duelo (2 marcas distintas da aba ativa — carros ou motos — para #/comparar/marcas, preservando ?com_modelo=1; oculto com menos de 2 elegíveis), top 3 modelos clicáveis por marca, comparativos prontos por tipo em 1 clique, Comparar top 3, Baixar CSV, cartão PNG 1200×630, a seção Modelos mais comuns neste recorte (filtro instantâneo por modelo/marca, mantendo Carros e Motos separados; tabela ordenável pelos cabeçalhos Modelo, Marca e Veículos; ?ord_modelos= na aba ativa, Carros e Motos separados; top 10 das marcas filtradas, miniaturas alinhadas, Modelo aleatório e Sortear duelo (Carros vs. Motos separados; sempre exclui &quot;Sem modelo informado&quot;; duelo oculto com menos de 2 elegíveis), Comparar top 3 modelos, expansão para top 25 e Baixar CSV (modelos) na ordem ativa — slug da busca no arquivo; botão desabilitado com 0 linhas) e a seção sob demanda Onde estão no Brasil? (filtro instantâneo por cidade/UF na tabela de cidades; tabela de cidades ordenável pelos cabeçalhos Município, UF, Veículos, Por 100 mil hab. e % do recorte (chips Total / Por 100 mil hab. sincronizados; seletor Ordenar por no celular; ?ord_cidades= na aba ativa, Carros e Motos separados), com Cidade aleatória, Sortear duelo, Comparar top 3 cidades / Comparar top 2 cidades e Baixar CSV (cidades) na ordem ativa — slug da busca no arquivo; botão desabilitado com 0 linhas; estrela compacta (soIcone) em cada município da tabela de cidades, Carros e Motos separados; tabela de estados ordenável pelos cabeçalhos Estado, Veículos, Por 100 mil hab., % do recorte e População, com Estado aleatório, Sortear duelo, Comparar top 3 e Baixar CSV (estados) na ordem ativa, expansão para top 25 cidades / todos os estados; Por região com taxa por 100 mil hab., % do recorte e Comparar top 3; Anos de fabricação neste recorte com idade média vs frota do Brasil, ano mais comum, % até 5 / mais de 20 anos e faixas de 5 anos, reaproveitando os dados já carregados). " +
        "Nos comparadores de cidades, estados e regiões, as tabelas lado a lado Carros exclusivos e Motos exclusivas mostram totais, marcas distintas e até 12 marcas de cada grupo (some o grupo vazio); em #/comparar, as fichas têm estrela compacta de favoritar/desfavoritar (soIcone, aria-label contextual, oculta em @media print); em #/comparar, #/comparar/estados e #/comparar/regioes, botões Sortear comparação e Inverter ordem (preservando parâmetros de URL) e Copiar resumo, com destaque visual do líder por linha; em #/comparar, o Perfil da frota compara todas as 6 dimensões da SENATRAN (combustível, cor, potência, espécie, eixos e restrições), além de marcas, modelos e idade da frota, e tem Baixar CSV lado a lado; em #/comparar/estados e #/comparar/regioes, a seção Perfil da frota traz todas as 6 dimensões da SENATRAN (combustível, cor, potência, espécie, eixos e restrições) e a idade da frota, com Baixar CSV lado a lado; em #/comparar, atalho contextual Comparar os estados (com ≥ 2 UFs distintas); em #/comparar/estados, atalho Comparar as regiões (com ≥ 2 regiões distintas) e atalho Comparar as capitais (com ≥ 2 capitais resolvidas); em #/comparar/regioes, até 5 regiões simultâneas, atalho Todas as 5 regiões e atalho Comparar estados líderes (com ≥ 2 UFs líderes distintas); em #/comparar/marcas e #/comparar/modelos, selo clicável de categoria e país de origem (clicável para #/exclusivos?pais=&lt;slug&gt;, também nos cartões de #/exclusivos), exemplos prontos (Ferrari × Lamborghini × Porsche; Porsche 911 × Ferrari 458), botões Sortear duelo e Inverter ordem (2 marcas ou 2 modelos distintos do dataset, preferindo frota relevante; em marcas preserva ?com_modelo=1 e os demais parâmetros da URL; em modelos nunca sorteia &quot;Sem modelo informado&quot;), destaque do líder por linha, Copiar resumo e link para #/exclusivos; em #/comparar/modelos, atalho Comparar as marcas (preservando ?com_modelo=1); em #/comparar/marcas, atalho Comparar modelos líderes (sempre sem &quot;Sem modelo informado&quot;, preservando ?com_modelo=1) e Ignorar &quot;Sem modelo informado&quot; (?com_modelo=1, refletido em totais, CSV e cartão PNG). " +
        "Copiar resumo (texto curto + link direto) nas páginas de Brasil, região, estado, município, marca, modelo, exclusivos, nas 5 abas do Comparador, nas 3 páginas de ranking e em #/destaques, e também no cartão do município selecionado no mapa e no painel Favoritas do mapa; Compartilhar usa a Web Share API quando disponível (rótulo Compartilhar; fallback para copiar o link); CSV (nas páginas filtráveis, slug da busca no nome do arquivo e botão desabilitado com 0 linhas), PNG do mapa e dos gráficos de evolução (2013–2026), cartão PNG 1200×630 em 2× (tema claro/escuro) nas páginas de município, estado, região, Brasil, marca, modelo, destaques e exclusivos, nos rankings (municípios, estados e marcas/modelos, com top 5 do recorte), nas 5 abas do Comparador e no painel Favoritas do mapa, Copiar imagem (mapa, gráficos e cartões, com fallback para download), o skip link Ir para o conteúdo principal (foca #conteudo-principal sem alterar o hash SPA), o botão flutuante Voltar ao topo (páginas roladas fora do mapa, scrollY &gt; 400px; respeita prefers-reduced-motion; oculto na impressão) e o botão Imprimir / PDF (layout A4) cobrem as páginas de dados. " +
        "No celular, a barra de navegação inferior fixa (Mapa, Pesquisa, Rankings, Exclusivos, Favoritos, Buscar), o cartão rápido ao tocar no mapa e o botão Minha cidade (100% no cliente, Haversine) complementam a experiência; gráficos mensais interativos, favoritos locais tipados (até 20 em qc-favoritos) e a modal de atalhos (<kbd>?</kbd>) cobrem o restante. Em falha de rede, as páginas oferecem Tentar novamente. O site tem manifesto PWA (manifest.webmanifest), sem service worker. " +
        "Atalhos: <kbd>/</kbd> ou <kbd>Ctrl</kbd>+<kbd>K</kbd> (ou <kbd>⌘</kbd>+<kbd>K</kbd>) busca global, <kbd>f</kbd> filtro da página (no mapa, busca dos presets rápidos), <kbd>Esc</kbd> limpa o filtro de tabela (ou tira o foco se já estiver vazio) e fecha ajuda/busca/painéis, <kbd>?</kbd> ajuda, <kbd>a</kbd> cidade aleatória no mapa, <kbd>t</kbd> tema, <kbd>l</kbd> copiar link, <kbd>r</kbd> copiar resumo, <kbd>c</kbd> baixar CSV, <kbd>p</kbd> baixar cartão PNG (cede a <kbd>g</kbd> <kbd>p</kbd> Pesquisa), <kbd>i</kbd> Inverter ordem, <kbd>s</kbd> Sortear duelo (nos 5 comparadores e em #/exclusivos) ou, no mapa, Aleatório dos presets rápidos, <kbd>m</kbd> Alternar Ignorar &quot;Sem modelo informado&quot; (cede a <kbd>g</kbd> <kbd>m</kbd> Mapa), <kbd>v</kbd> favoritar ou desfavoritar a cidade atual (#/municipio/&lt;ibge&gt; ou seleção do mapa) e <kbd>g</kbd> + tecla (mapa, Brasil, ranking de marcas e modelos, ranking de municípios, ranking de estados, comparador, destaques, exclusivos com <kbd>g</kbd> <kbd>x</kbd>, pesquisa com <kbd>g</kbd> <kbd>p</kbd>, sobre).</p>",
    ) +
    "</section>";

  const listaPrivacidade =
    '<ul class="sobre-lista">' +
    "<li><strong>Minha cidade:</strong> a geolocalização roda 100% no navegador e só sob o seu clique (Mapa, Busca Global e Pesquisa). O site usa as coordenadas para achar o município mais próximo pelos centróides da malha já carregada (Haversine, sem API externa) e não as envia a nenhum servidor.</li>" +
    "<li><strong>Recentes e Favoritos:</strong> as buscas recentes (<code>qc-busca-recentes</code>) e até 20 favoritos tipados — municípios, estados, regiões, marcas, modelos e consultas de <code>#/pesquisa</code> — (<code>qc-favoritos</code>), gerenciáveis em " +
    '<a href="' +
    HASH_FAVORITOS +
    '">#/favoritos</a>, ficam 100% no <code>localStorage</code> do navegador, junto com o tema (<code>qc-tema</code>). Como a geolocalização de Minha cidade, nada disso sai do aparelho.</li>' +
    "<li><strong>Fotos de modelos:</strong> quando um modelo não está no catálogo local, a página consulta o Wikidata e o Wikimedia Commons direto do seu navegador. Não há backend nem rastreamento nessa busca; o resultado (ou a ausência de foto) fica só no seu aparelho por alguns dias.</li>" +
    "</ul>";

  const privacidade =
    '<section id="sobre-privacidade" class="secao sobre-secao sobre-ui-secao"><h3>Privacidade</h3>' +
    '<p class="sobre-lead sobre-ui-secao-lead">Tudo roda 100% no navegador, sem rastreadores, sem cookies de terceiros e sem enviar seus dados a um servidor nosso.</p>' +
    htmlDetalheSobre(
      "O que fica só no seu aparelho",
      "Geolocalização, favoritos e fotos sob demanda",
      listaPrivacidade,
    ) +
    "</section>";
  const codigo =
    '<section id="sobre-codigo" class="secao sobre-secao sobre-ui-secao sobre-ui-codigo"><h3>Código aberto</h3><p>O código do site e todo o processamento dos dados são abertos, sob licença ' +
    link(REPO + "/blob/main/LICENSE", "GPL-3.0") +
    ". Os scripts que baixam e preparam os arquivos da SENATRAN, do RENAVAM e do IBGE ficam na pasta <code>pipeline</code> do " +
    link(REPO, "repositório no GitHub") +
    ", então dá para reproduzir os números a partir das fontes originais. Sugestões e problemas podem ser registrados nas " +
    link(REPO + "/issues", "issues do projeto") +
    ".</p></section>";

  return (
    '<div class="sobre-ui sobre-moderno sobre-pagina sobre-a11y-ux sobre-leitura">' +
    htmlBreadcrumbSobre() +
    '<p class="sobre-topo sobre-ui-topo"><a href="' +
    esc(linkMapa()) +
    '" data-voltar>← Voltar ao mapa</a> · ' +
    botaoCopiarLink() +
    " · " +
    botaoImprimir() +
    ' · <span class="sub-data">Dados de ' +
    esc(mes(meta.mes_referencia)) +
    "</span></p>" +
    '<header class="municipio-cabecalho mun-hero sobre-ui-hero">' +
    '<h2 class="municipio-titulo sobre-ui-titulo">Sobre os dados e metodologia</h2>' +
    '<p class="municipio-sub mun-hero-meta sobre-ui-lead">De onde vêm os números do Quantos Carros, como explorar o site e o que observar ao lê-los.</p>' +
    htmlMetricasSobre(totalMunicipios, meta.mes_referencia, inicio, fim) +
    htmlNavSecoesSobre() +
    "</header>" +
    explorar +
    fontes +
    cuidados +
    privacidade +
    codigo +
    "</div>"
  );
}

let renderAtual = 0;

export async function renderizarSobre(
  container: HTMLElement,
  dados: Dados,
): Promise<void> {
  const id = ++renderAtual;
  document.title = tituloPagina("Sobre os dados");
  const total = Object.keys(dados.municipios).length;
  const pintar = (metas: MetasSobre) => {
    container.innerHTML = htmlSobre(dados, metas, total);
    ligarNavSecoesSobre(container);
    ligarImpressaoSobre(container);
  };
  pintar({ historico: null, mm: null, dim: null });
  const metas = await carregarMetasSobre();
  if (id !== renderAtual) return;
  pintar(metas);
}
