/**
 * Markup e montagem do banner de boas-vindas do mapa.
 * Carregado sob demanda a partir de `main.ts` (fora do chunk inicial).
 */

import { esc } from "./html";
import {
  ROTULO_ENTENDI,
  ROTULO_MINHA_CIDADE,
  armazemOnboardingPadrao,
  dispensarOnboarding,
  type DadosOnboardingMapa,
  type OpcoesOnboardingMapa,
} from "./onboarding-mapa";

/** Markup da pílula compacta: `Brasil · N veículos` (+ ações). */
export function htmlPilulaOnboarding(dados: DadosOnboardingMapa): string {
  return (
    `<span class="onboarding-mapa-resumo">` +
    `<span class="onboarding-mapa-lugar">Brasil</span>` +
    `<span class="onboarding-mapa-sep" aria-hidden="true">·</span>` +
    `<strong class="onboarding-mapa-valor">${esc(dados.frotaTotal)}</strong>` +
    `<span class="onboarding-mapa-unidade">veículos</span>` +
    `</span>`
  );
}

/**
 * @deprecated Preferir `htmlPilulaOnboarding` — mantido para testes legados
 * que ainda validam a presença do hero numérico.
 */
export function htmlKpisOnboarding(dados: DadosOnboardingMapa): string {
  return htmlPilulaOnboarding(dados);
}

/** Markup da pílula flutuante de boas-vindas (sem listeners). */
export function htmlOnboardingMapa(dados?: DadosOnboardingMapa | null): string {
  const resumo = dados
    ? htmlPilulaOnboarding(dados)
    : `<span class="onboarding-mapa-resumo">` +
      `<span class="onboarding-mapa-lugar">Brasil</span>` +
      `</span>`;
  const minhaCidade = dados
    ? `<button type="button" class="onboarding-mapa-acao" data-onboarding-acao="minha-cidade">${esc(ROTULO_MINHA_CIDADE)}</button>`
    : "";
  return (
    `<div class="onboarding-mapa-pilula">` +
    resumo +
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
  raiz.setAttribute("aria-label", "Frota do Brasil");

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
