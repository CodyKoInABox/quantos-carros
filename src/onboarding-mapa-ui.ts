/**
 * Markup e montagem do banner de boas-vindas do mapa.
 * Carregado sob demanda a partir de `main.ts` (fora do chunk inicial).
 */

import { esc } from "./html";
import { HASH_EXCLUSIVOS, HASH_PESQUISA } from "./rotas";
import {
  ROTULO_BUSCAR_CIDADE,
  ROTULO_CARROS_EXCLUSIVOS,
  ROTULO_ENTENDI,
  ROTULO_PESQUISA_AVANCADA,
  TEXTO_BOAS_VINDAS,
  armazemOnboardingPadrao,
  dispensarOnboarding,
  type OpcoesOnboardingMapa,
} from "./onboarding-mapa";

/** Markup do banner de boas-vindas (sem listeners). */
export function htmlOnboardingMapa(): string {
  return (
    `<p class="onboarding-mapa-texto">${esc(TEXTO_BOAS_VINDAS)}</p>` +
    `<div class="onboarding-mapa-acoes">` +
    `<button type="button" class="onboarding-mapa-acao" data-onboarding-acao="busca">${esc(ROTULO_BUSCAR_CIDADE)}</button>` +
    `<a class="onboarding-mapa-acao" href="${HASH_PESQUISA}" data-onboarding-acao="pesquisa">${esc(ROTULO_PESQUISA_AVANCADA)}</a>` +
    `<a class="onboarding-mapa-acao" href="${HASH_EXCLUSIVOS}" data-onboarding-acao="exclusivos">${esc(ROTULO_CARROS_EXCLUSIVOS)}</a>` +
    `<button type="button" class="onboarding-mapa-fechar" data-onboarding-acao="fechar" aria-label="${esc(ROTULO_ENTENDI)} / Fechar" title="${esc(ROTULO_ENTENDI)}">×</button>` +
    `</div>`
  );
}

/**
 * Preenche o banner e liga as ações. Devolve `false` se não deve aparecer.
 * O chamador decide se monta com a query atual (`deveMostrarOnboarding`).
 */
export function montarOnboardingMapa(opcoes: OpcoesOnboardingMapa): boolean {
  const { raiz, abrirBusca, aoDispensar } = opcoes;
  const armazem =
    opcoes.armazem === undefined ? armazemOnboardingPadrao() : opcoes.armazem;

  raiz.innerHTML = htmlOnboardingMapa();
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
    if (acao === "pesquisa" || acao === "exclusivos") {
      // Navega pelo href; dispensa para não voltar ao mapa com o banner.
      dispensarOnboarding(armazem);
    }
  });

  return true;
}
