/**
 * Rodapé global (`footer.rodape`): markup moderno + polimento visual.
 * CSS isolado em `rodape-moderno.css` + `rodape-interno-moderno.css`
 * + `layout-chrome-moderno.css` + `impressao-moderno.css`
 * — não edita style.css / main.ts.
 */

import "./rodape-moderno.css";
import "./rodape-interno-moderno.css";
import "./layout-chrome-moderno.css";
import "./impressao-moderno.css";

import { formatarInteiro } from "./format";
import { esc } from "./html";
import {
  HASH_BRASIL,
  HASH_DESTAQUES,
  HASH_EXCLUSIVOS,
  HASH_PESQUISA,
  HASH_SOBRE,
  hashRanking,
} from "./rotas";

/** Hash do mapa (Home). */
const HASH_MAPA = "#/";

/** Hash do comparador (aba cidades, sem seleção). */
const HASH_COMPARAR = "#/comparar";

/**
 * Links curtos do mapa do site no rodapé interno (`body.em-pagina`).
 * Ocultos na Home do mapa via CSS (`.rodape-mapa-site { display: none }`).
 */
export const LINKS_RODAPE_MAPA_SITE: ReadonlyArray<{
  rotulo: string;
  href: string;
}> = [
  { rotulo: "Mapa", href: HASH_MAPA },
  { rotulo: "Pesquisa", href: HASH_PESQUISA },
  { rotulo: "Rankings", href: hashRanking(null) },
  { rotulo: "Brasil", href: HASH_BRASIL },
  { rotulo: "Exclusivos", href: HASH_EXCLUSIVOS },
  { rotulo: "Comparar", href: HASH_COMPARAR },
  { rotulo: "Destaques", href: HASH_DESTAQUES },
  { rotulo: "Sobre", href: HASH_SOBRE },
];

/** Classe marcada após o markup legado ser modernizado. */
export const CLASSE_RODAPE_MODERNO = "rodape-moderno";

/** Classe tipográfica das datas SENATRAN/IBGE no rodapé (`tabular-nums`). */
export const CLASSE_RODAPE_DATA = "rodape-data";

const LICENCA_PADRAO =
  "https://github.com/CodyKoInABox/quantos-carros/blob/main/LICENSE";

const IBGE_MALHA_PADRAO =
  "https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais.html";

const IBGE_POP_PADRAO = "https://sidra.ibge.gov.br/tabela/6579";

/** Dados tipados para montar o rodapé institucional. */
export type OpcoesRodape = {
  senatranUrl: string;
  /** Rótulo legível do mês (ex.: "outubro de 2026"). */
  mesReferenciaRotulo: string;
  /** Data formatada "DD/MM/AAAA", se houver. */
  modificadoEm?: string | null;
  ibgeMalhaUrl?: string;
  ibgePopUrl?: string;
  populacaoAno: number;
  veiculosSemMunicipio?: number;
  hashDestaques?: string;
  hashSobre?: string;
  licenseUrl?: string;
};

/** Separador tipográfico empacotado (não fica órfão na quebra). */
export function sepRodape(): string {
  return `<span class="rodape-sep" aria-hidden="true">·</span>`;
}

/**
 * Markup moderno do rodapé: competência SENATRAN+IBGE, mês e link `#/sobre`
 * em evidência; fontes longas na 1ª linha; nav sem `·` soltos no wrap.
 * No mapa desktop (`body:not(.em-pagina)`), o CSS compacta resumo + nav +
 * Atalhos numa única linha (~32–40px).
 * O resumo é `<div>` (não `<p>`): `<nav>` não é phrasing content e o
 * parser fecharia o `<p>` cedo, colando “recordes” em “Atalhos”.
 */
export function htmlRodape(op: OpcoesRodape): string {
  const mes = esc(op.mesReferenciaRotulo);
  const senatranUrl = esc(op.senatranUrl);
  const ibgeMalha = esc(op.ibgeMalhaUrl ?? IBGE_MALHA_PADRAO);
  const ibgePop = esc(op.ibgePopUrl ?? IBGE_POP_PADRAO);
  const sobre = esc(op.hashSobre ?? HASH_SOBRE);
  const destaques = esc(op.hashDestaques ?? HASH_DESTAQUES);
  const licenca = esc(op.licenseUrl ?? LICENCA_PADRAO);
  const publicado = op.modificadoEm
    ? `, modificado em <span class="${CLASSE_RODAPE_DATA}">${esc(op.modificadoEm)}</span>`
    : "";
  const naoInf = op.veiculosSemMunicipio ?? 0;
  const notaNaoInf =
    naoInf > 0
      ? ` ${formatarInteiro(naoInf)} veículo(s) sem município informado não aparecem no mapa.`
      : "";

  return (
    `<p class="rodape-linha rodape-fontes">` +
    `Fontes: <a href="${senatranUrl}" rel="noopener">SENATRAN – frota por município e tipo, ` +
    `${mes}</a>${publicado}. ` +
    `<a href="${ibgeMalha}" rel="noopener">IBGE – malha municipal</a> e ` +
    `<a href="${ibgePop}" rel="noopener">estimativa de população ${op.populacaoAno}</a>.` +
    `${notaNaoInf}</p>` +
    // div (não p): <nav> não é phrasing — o parser fecharia o <p> cedo.
    `<div class="rodape-linha rodape-resumo">` +
    `<span class="rodape-competencia">` +
    `<span class="rodape-competencia-fontes">Dados: SENATRAN + IBGE</span>` +
    `${sepRodape()}` +
    `<span class="rodape-competencia-mes">${mes}</span>` +
    `</span>` +
    `<nav class="rodape-nav" aria-label="Sobre e destaques">` +
    `<a class="rodape-nav-sobre" href="${sobre}">Sobre os dados e metodologia</a>` +
    `<a class="rodape-nav-destaques" href="${destaques}">Destaques e recordes</a>` +
    `</nav>` +
    `<span class="rodape-legal">Código sob licença ` +
    `<a href="${licenca}" rel="noopener">GPL-3.0</a>.</span>` +
    `<span class="atalhos-rodape-area">` +
    `<button type="button" class="atalhos-rodape" data-atalhos-ajuda` +
    ` aria-label="Atalhos de teclado" title="Atalhos de teclado (?)">Atalhos</button>` +
    `</span>` +
    `</div>` +
    // Nav de seções: só visível em body.em-pagina (CSS oculta na Home).
    `<nav class="rodape-mapa-site" aria-label="Explorar o site">` +
    LINKS_RODAPE_MAPA_SITE.map(
      (l) => `<a href="${esc(l.href)}">${esc(l.rotulo)}</a>`,
    ).join("") +
    `</nav>`
  );
}

/** Âncora mínima lida do markup legado (DOM real ou fake de teste). */
type LinkRodape = {
  textContent: string | null;
  href?: string;
  getAttribute(nome: string): string | null;
};

type RaizRodape = {
  querySelectorAll(sel: string): ArrayLike<LinkRodape>;
  textContent: string | null;
};

/**
 * Lê o markup legado produzido por `montarRodape` em main.ts e devolve
 * opções tipadas — ou `null` se a estrutura mínima não estiver presente.
 */
export function extrairOpcoesRodape(el: RaizRodape): OpcoesRodape | null {
  const links = Array.from(el.querySelectorAll("a"));
  const senatran = links.find((a) => /SENATRAN/i.test(a.textContent ?? ""));
  const ibgeMalha = links.find((a) =>
    /malha municipal/i.test(a.textContent ?? ""),
  );
  const ibgePop = links.find((a) => /popula/i.test(a.textContent ?? ""));
  const senatranHref = senatran?.getAttribute("href") ?? senatran?.href;
  if (!senatranHref || !ibgePop) return null;

  const textoSenatran = senatran!.textContent ?? "";
  const mesMatch = /,\s*([^,]+)$/.exec(textoSenatran.trim());
  const mesReferenciaRotulo = mesMatch?.[1]?.trim() ?? "";
  if (!mesReferenciaRotulo) return null;

  const texto = el.textContent ?? "";
  const modMatch = /modificado em\s+(\d{2}\/\d{2}\/\d{4})/.exec(texto);
  const popMatch = /popula(?:ção|cao)\s+(\d{4})/i.exec(
    ibgePop.textContent ?? "",
  );
  const populacaoAno = popMatch ? Number(popMatch[1]) : NaN;
  if (!Number.isFinite(populacaoAno)) return null;

  const naoInfMatch =
    /([\d.]+)\s*veículo(?:\(s\))? sem município informado/i.exec(texto);
  const veiculosSemMunicipio = naoInfMatch
    ? Number(naoInfMatch[1].replace(/\./g, ""))
    : 0;

  const destaques = links.find((a) =>
    (a.getAttribute("href") ?? "").includes("destaques"),
  );
  const sobre = links.find((a) =>
    (a.getAttribute("href") ?? "").includes("sobre"),
  );
  const licenca = links.find((a) => /GPL/i.test(a.textContent ?? ""));

  return {
    senatranUrl: senatranHref,
    mesReferenciaRotulo,
    modificadoEm: modMatch?.[1] ?? null,
    ibgeMalhaUrl:
      ibgeMalha?.getAttribute("href") ?? ibgeMalha?.href ?? IBGE_MALHA_PADRAO,
    ibgePopUrl: ibgePop.getAttribute("href") ?? ibgePop.href ?? IBGE_POP_PADRAO,
    populacaoAno,
    veiculosSemMunicipio: Number.isFinite(veiculosSemMunicipio)
      ? veiculosSemMunicipio
      : 0,
    hashDestaques: destaques?.getAttribute("href") ?? HASH_DESTAQUES,
    hashSobre: sobre?.getAttribute("href") ?? HASH_SOBRE,
    licenseUrl: licenca?.getAttribute("href") ?? LICENCA_PADRAO,
  };
}

type ElRodape = RaizRodape & {
  classList: {
    contains(token: string): boolean;
    add(...tokens: string[]): void;
  };
  innerHTML: string;
};

/**
 * Substitui o markup legado pelo moderno. Idempotente via `rodape-moderno`.
 * Devolve `true` se reescreveu.
 */
export function aplicarRodapeModerno(el: ElRodape): boolean {
  if (el.classList.contains(CLASSE_RODAPE_MODERNO)) return false;
  const opcoes = extrairOpcoesRodape(el);
  if (!opcoes) return false;
  el.classList.add(CLASSE_RODAPE_MODERNO);
  el.innerHTML = htmlRodape(opcoes);
  return true;
}

type DocRodape = {
  getElementById(id: string): ElRodape | null;
};

/**
 * Observa `#rodape` e moderniza assim que `montarRodape` (main) preencher.
 * Seguro com documentos de teste sem o elemento.
 */
export function ligarRodapeModerno(doc: DocRodape = document): () => void {
  const el = doc.getElementById("rodape");
  if (!el) return () => {};

  const tentar = () => {
    aplicarRodapeModerno(el);
  };
  tentar();

  if (typeof MutationObserver === "undefined") return () => {};

  const obs = new MutationObserver(() => tentar());
  obs.observe(el as unknown as Node, { childList: true });
  return () => obs.disconnect();
}
