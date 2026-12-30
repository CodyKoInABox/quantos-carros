/**
 * Boas-vindas do mapa (#/), resumo contextual do recorte atual e atalho
 * para #/pesquisa. Persistência local (localStorage) com fallback seguro.
 */

import "./home-mapa-ui.css";

import type { Foco } from "./foco-mapa";
import { esc } from "./html";
import { temParametrosMapa } from "./memoria-mapa";
import { HASH_PESQUISA } from "./rotas";
import type { Metrica, Selecao } from "./selecao";
import { slugTipo } from "./selecao";

/** Chave própria: dispensa do banner de boas-vindas do mapa. */
export const CHAVE_ONBOARDING_MAPA = "qc-onboarding-mapa";

/** Valor gravado quando o visitante dispensa o banner. */
export const VALOR_ONBOARDING_DISPENSADO = "1";

export const TEXTO_BOAS_VINDAS =
  "Clique em qualquer município no mapa ou busque acima.";

export const ROTULO_BUSCAR_CIDADE = "Buscar cidade";
export const ROTULO_PESQUISA_AVANCADA = "Pesquisa avançada";
export const ROTULO_MINHA_CIDADE = "Minha cidade";
export const ROTULO_CARROS_EXCLUSIVOS = "Carros exclusivos";
export const ROTULO_ENTENDI = "Entendi";
/** Nome acessível do botão × (dispensa a dica inicial do mapa). */
export const ROTULO_DISPENSAR_DICA = "Dispensar dica";
export const ROTULO_ABRIR_PESQUISA = "Abrir na Pesquisa";

/** KPI curto do card de boas-vindas (já formatado). */
export interface KpiOnboardingMapa {
  rotulo: string;
  valor: string;
}

/** Dados opcionais para o hero numérico do card vazio. */
export interface DadosOnboardingMapa {
  /** Frota total do Brasil (hero). */
  frotaTotal: string;
  /** Até 3 KPIs de apoio (Automóveis, Motos, Carros/hab.). */
  kpis?: readonly KpiOnboardingMapa[];
}

type Armazem = Pick<Storage, "getItem" | "setItem">;

/** Dispensa em memória quando o localStorage não está disponível. */
let dispensadoNaSessao = false;

function armazemPadrao(): Armazem | null {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Link profundo: cidade/UF/região ou filtro já na query do mapa. */
export function ehDeepLinkMapa(busca: string): boolean {
  return temParametrosMapa(busca === "?" ? "" : busca);
}

/** Lê se o banner já foi dispensado (persistido ou só nesta sessão). */
export function onboardingDispensado(
  armazem: Armazem | null = armazemPadrao(),
): boolean {
  if (dispensadoNaSessao) return true;
  try {
    return (
      armazem?.getItem(CHAVE_ONBOARDING_MAPA) === VALOR_ONBOARDING_DISPENSADO
    );
  } catch {
    return false;
  }
}

/**
 * Persiste a dispensa. Com armazenamento indisponível, vale só na sessão
 * (o banner some e não volta até recarregar a página).
 */
export function dispensarOnboarding(
  armazem: Armazem | null = armazemPadrao(),
): boolean {
  dispensadoNaSessao = true;
  try {
    if (!armazem) return false;
    armazem.setItem(CHAVE_ONBOARDING_MAPA, VALOR_ONBOARDING_DISPENSADO);
    return true;
  } catch {
    return false;
  }
}

/** Só para testes: limpa a dispensa em memória. */
export function reiniciarOnboardingSessao(): void {
  dispensadoNaSessao = false;
}

/**
 * Mostra o banner na primeira visita ao mapa sem deep link.
 * Com localStorage bloqueado, ainda mostra (até dispensar na sessão).
 */
export function deveMostrarOnboarding(
  busca: string,
  armazem: Armazem | null = armazemPadrao(),
): boolean {
  if (ehDeepLinkMapa(busca)) return false;
  return !onboardingDispensado(armazem);
}

/** Rótulo curto da métrica no resumo contextual. */
export function rotuloMetricaResumo(
  metrica: Metrica,
  crescimento = false,
): string {
  if (crescimento) return "crescimento (%)";
  if (metrica === "por1000") return "por 1.000 hab.";
  if (metrica === "pct") return "% da frota";
  return "veículos";
}

/** Unidade explícita da escala da legenda (pt-BR). */
export function unidadeLegenda(metrica: Metrica, crescimento = false): string {
  if (crescimento) return "% de crescimento";
  if (metrica === "por1000") return "veículos / 1.000 hab.";
  if (metrica === "pct") return "% da frota";
  return "veículos";
}

export interface EntradaResumoMapa {
  /** Ex.: "Automóveis", "Cor: Vermelha", "Frota total". */
  assunto: string;
  metrica: Metrica;
  /** Ex.: "Brasil", "São Paulo", "Região Sul". */
  lugar: string;
  crescimento?: boolean;
}

/**
 * Texto humano do que o mapa está mostrando.
 * Ex.: "Automóveis · por 1.000 hab. · Brasil"
 */
export function textoResumoContextual(e: EntradaResumoMapa): string {
  const assunto = e.assunto.trim() || "Frota";
  const lugar = e.lugar.trim() || "Brasil";
  return `${assunto} · ${rotuloMetricaResumo(e.metrica, e.crescimento === true)} · ${lugar}`;
}

/**
 * Hash `#/pesquisa?…` pré-preenchido com o recorte atual do mapa
 * (local + tipo/marca/dimensão). Métrica e período não existem na pesquisa.
 */
export function hashPesquisaDoMapa(
  selecao: Selecao,
  foco: Foco | null,
): string {
  const p = new URLSearchParams();
  if (foco?.tipo === "uf") p.set("local", `uf:${foco.uf.toLowerCase()}`);
  else if (foco?.tipo === "regiao") p.set("local", `regiao:${foco.slug}`);
  else if (foco?.tipo === "municipio")
    p.set("local", `municipio:${foco.codigo}`);

  if (selecao.veiculo) {
    p.set("marca", selecao.veiculo.marca);
    if (selecao.veiculo.modelo) p.set("modelo", selecao.veiculo.modelo);
  } else if (selecao.dimensao) {
    p.set(selecao.dimensao.dim, selecao.dimensao.valor);
  } else if (selecao.tipo !== "TOTAL") {
    p.set("tipo", slugTipo(selecao.tipo));
  }

  const qs = p.toString().replace(/\+/g, "%20");
  return HASH_PESQUISA + (qs ? `?${qs}` : "");
}

/** Markup da pílula de resumo + atalho para a pesquisa. */
export function htmlResumoMapa(texto: string, hrefPesquisa: string): string {
  return (
    `<span class="resumo-mapa-texto">${esc(texto)}</span>` +
    `<a class="resumo-mapa-pesquisa" href="${esc(hrefPesquisa)}">${esc(ROTULO_ABRIR_PESQUISA)}</a>`
  );
}

export interface OpcoesOnboardingMapa {
  /** Elemento do banner (ex.: `#onboarding-mapa`). */
  raiz: HTMLElement;
  /** Abre a busca global (Ctrl+K) ou foca a busca do cabeçalho. */
  abrirBusca: () => void;
  /** Aciona "Minha cidade" no mapa (quando disponível). */
  abrirMinhaCidade?: () => void;
  /** Números do Brasil para o hero do card vazio. */
  dados?: DadosOnboardingMapa | null;
  /** Chamado após dispensar (ex.: esconder o elemento). */
  aoDispensar?: () => void;
  armazem?: Armazem | null;
  /**
   * Alvo do listener de Escape (padrão: `document`).
   * Injetável nos testes sem DOM real.
   */
  alvoTeclado?: Pick<
    EventTarget,
    "addEventListener" | "removeEventListener"
  > | null;
}

/** Resolve o armazém padrão (localStorage) — usado pela UI lazy. */
export function armazemOnboardingPadrao(): Armazem | null {
  return armazemPadrao();
}

/** Atualiza a pílula de resumo contextual. */
export function atualizarResumoMapa(
  raiz: HTMLElement,
  texto: string,
  hrefPesquisa: string,
): void {
  raiz.innerHTML = htmlResumoMapa(texto, hrefPesquisa);
  raiz.hidden = false;
  raiz.setAttribute("role", "status");
  raiz.setAttribute("aria-label", "Resumo do mapa");
}

/** True quando a rota atual é o mapa (`#/` ou `#/?…`). */
function rotaEhMapaHash(hash = window.location.hash): boolean {
  const h = hash || "#/";
  return h === "#/" || h === "#" || h === "" || h.startsWith("#/?");
}

/**
 * No mapa, carrega sob demanda o controle moderno de Minha cidade
 * (sem puxar geo/Haversine no boot — `import()` dinâmico).
 */
function agendarMinhaCidadeModerna(): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  const disparar = () => {
    if (!rotaEhMapaHash()) return;
    if (document.body.classList.contains("em-pagina")) return;
    void import("./onboarding-mapa-ui").then((ui) => {
      ui.aprimorarMinhaCidadeHome();
    });
  };
  const idle =
    typeof window.requestIdleCallback === "function"
      ? (cb: () => void) =>
          window.requestIdleCallback(() => cb(), { timeout: 1200 })
      : (cb: () => void) => window.setTimeout(cb, 0);
  idle(disparar);
  window.addEventListener("hashchange", () => idle(disparar));
}

agendarMinhaCidadeModerna();
