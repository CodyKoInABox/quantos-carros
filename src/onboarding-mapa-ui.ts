/**
 * Markup e montagem do banner de boas-vindas do mapa.
 * Carregado sob demanda a partir de `main.ts` (fora do chunk inicial).
 */

import { esc } from "./html";
import { HASH_PESQUISA } from "./rotas";
import {
  ROTULO_ENTENDI,
  ROTULO_MINHA_CIDADE,
  ROTULO_PESQUISA_AVANCADA,
  TEXTO_BOAS_VINDAS,
  armazemOnboardingPadrao,
  dispensarOnboarding,
  type DadosOnboardingMapa,
  type OpcoesOnboardingMapa,
} from "./onboarding-mapa";

/** Markup do hero numérico (frota + KPIs). */
export function htmlKpisOnboarding(dados: DadosOnboardingMapa): string {
  const kpis = (dados.kpis ?? [])
    .slice(0, 3)
    .map(
      (k) =>
        `<li class="onboarding-mapa-kpi">` +
        `<span class="onboarding-mapa-kpi-valor">${esc(k.valor)}</span>` +
        `<span class="onboarding-mapa-kpi-rotulo">${esc(k.rotulo)}</span>` +
        `</li>`,
    )
    .join("");
  return (
    `<div class="onboarding-mapa-hero">` +
    `<span class="onboarding-mapa-hero-rotulo">Frota do Brasil</span>` +
    `<strong class="onboarding-mapa-hero-valor">${esc(dados.frotaTotal)}</strong>` +
    `</div>` +
    (kpis ? `<ul class="onboarding-mapa-kpis">${kpis}</ul>` : "")
  );
}

/** Markup do banner de boas-vindas (sem listeners). */
export function htmlOnboardingMapa(dados?: DadosOnboardingMapa | null): string {
  const hero = dados ? htmlKpisOnboarding(dados) : "";
  const minhaCidade = dados
    ? `<button type="button" class="onboarding-mapa-acao" data-onboarding-acao="minha-cidade">${esc(ROTULO_MINHA_CIDADE)}</button>`
    : "";
  return (
    hero +
    `<p class="onboarding-mapa-texto">${esc(TEXTO_BOAS_VINDAS)}</p>` +
    `<div class="onboarding-mapa-acoes">` +
    `<a class="onboarding-mapa-acao onboarding-mapa-acao--primaria" href="${HASH_PESQUISA}" data-onboarding-acao="pesquisa">${esc(ROTULO_PESQUISA_AVANCADA)}</a>` +
    minhaCidade +
    `<button type="button" class="onboarding-mapa-fechar" data-onboarding-acao="fechar" aria-label="${esc(ROTULO_ENTENDI)} / Fechar" title="${esc(ROTULO_ENTENDI)}">×</button>` +
    `</div>`
  );
}

/**
 * Preenche o banner e liga as ações. Devolve `false` se não deve aparecer.
 * O chamador decide se monta com a query atual (`deveMostrarOnboarding`).
 */
export function montarOnboardingMapa(opcoes: OpcoesOnboardingMapa): boolean {
  const { raiz, abrirBusca, aoDispensar, abrirMinhaCidade } = opcoes;
  const armazem =
    opcoes.armazem === undefined ? armazemOnboardingPadrao() : opcoes.armazem;

  raiz.innerHTML = htmlOnboardingMapa(opcoes.dados);
  raiz.hidden = false;
  raiz.setAttribute("role", "region");
  raiz.setAttribute("aria-label", "Boas-vindas ao mapa");

  const fechar = () => {
    dispensarOnboarding(armazem);
    raiz.hidden = true;
    raiz.innerHTML = "";
    aoDispensar?.();
  };

  raiz.addEventListener("click", (ev) => {
    const alvo = (ev.target as Element | null)?.closest?.(
      "[data-onboarding-acao]",
    ) as HTMLElement | null;
    const acao = alvo?.dataset?.onboardingAcao;
    if (!acao) return;
    if (acao === "fechar") {
      ev.preventDefault();
      fechar();
      return;
    }
    if (acao === "busca") {
      ev.preventDefault();
      fechar();
      abrirBusca();
      return;
    }
    if (acao === "minha-cidade") {
      ev.preventDefault();
      fechar();
      abrirMinhaCidade?.();
      return;
    }
    if (acao === "pesquisa" || acao === "exclusivos") {
      // Navega pelo href; dispensa para não voltar ao mapa com o banner.
      dispensarOnboarding(armazem);
    }
  });

  return true;
}
