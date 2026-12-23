/**
 * Markup e montagem do banner de boas-vindas do mapa.
 * Carregado sob demanda a partir de `main.ts` (fora do chunk inicial).
 *
 * Estilos: `presets-mapa-moderno.css` + `mapa-atalhos-moderno.css`.
 */

import "./presets-mapa-moderno.css";
import "./mapa-atalhos-moderno.css";

import { esc } from "./html";
import {
  ROTULO_DISPENSAR_DICA,
  ROTULO_ENTENDI,
  ROTULO_MINHA_CIDADE,
  armazemOnboardingPadrao,
  dispensarOnboarding,
  type DadosOnboardingMapa,
  type OpcoesOnboardingMapa,
} from "./onboarding-mapa";

/** Liga o controle moderno de Minha cidade (área dos filtros + pílula). */
export function aprimorarMinhaCidadeHome(): void {
  if (typeof document === "undefined") return;
  const area = document.getElementById("minha-cidade-area");
  if (area?.dataset.mcMontado === "1") {
    // Só atualiza a pílula se o controle já estiver no ar.
    void Promise.all([import("./minha-cidade"), import("./dados")]).then(
      async ([mod, dadosMod]) => {
        const dados = await dadosMod.carregarDados();
        const onboarding = document.getElementById("onboarding-mapa");
        if (onboarding instanceof HTMLElement) {
          mod.enriquecerOnboardingMinhaCidade(onboarding, dados.municipios);
        }
      },
    );
    return;
  }
  void Promise.all([import("./minha-cidade"), import("./dados")]).then(
    async ([mod, dadosMod]) => {
      const dados = await dadosMod.carregarDados();
      const elArea = document.getElementById("minha-cidade-area");
      if (elArea instanceof HTMLElement) {
        elArea.dataset.mcMontado = "1";
        mod.montarControleMinhaCidade({
          area: elArea,
          municipios: dados.municipios,
          obterMalha: async () => {
            const { municipiosGeoJSON } = await import("./dados-geo");
            const d = await dadosMod.carregarDados();
            return municipiosGeoJSON(d.topo);
          },
        });
      }
      const onboarding = document.getElementById("onboarding-mapa");
      if (onboarding instanceof HTMLElement) {
        mod.enriquecerOnboardingMinhaCidade(onboarding, dados.municipios);
      }
    },
  );
}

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
    `<button type="button" class="onboarding-mapa-fechar" data-onboarding-acao="fechar" ` +
    `aria-label="${esc(ROTULO_DISPENSAR_DICA)}" title="${esc(ROTULO_ENTENDI)}">×</button>` +
    `</div>`
  );
}

/**
 * Preenche o banner e liga as ações. Devolve `false` se não deve aparecer.
 * O chamador decide se monta com a query atual (`deveMostrarOnboarding`).
 * Dispensa com o botão × ou Escape (sem roubar Esc de campos editáveis).
 */
export function montarOnboardingMapa(opcoes: OpcoesOnboardingMapa): boolean {
  const { raiz, abrirBusca, aoDispensar, abrirMinhaCidade } = opcoes;
  const armazem =
    opcoes.armazem === undefined ? armazemOnboardingPadrao() : opcoes.armazem;
  const alvoTeclado =
    opcoes.alvoTeclado ?? (typeof document !== "undefined" ? document : null);

  raiz.innerHTML = htmlOnboardingMapa(opcoes.dados);
  raiz.hidden = false;
  raiz.setAttribute("role", "region");
  raiz.setAttribute("aria-label", "Frota do Brasil");

  let dispensado = false;

  const fechar = () => {
    if (dispensado) return;
    dispensado = true;
    if (alvoTeclado) {
      alvoTeclado.removeEventListener("keydown", aoTecla);
    }
    dispensarOnboarding(armazem);
    raiz.hidden = true;
    raiz.innerHTML = "";
    aoDispensar?.();
  };

  function aoTecla(ev: Event): void {
    const e = ev as KeyboardEvent;
    if (e.key !== "Escape" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (raiz.hidden || dispensado) return;
    const alvo = e.target as Element | null;
    // Não rouba Esc da busca dos presets nem de outros campos editáveis.
    if (
      alvo &&
      typeof alvo.closest === "function" &&
      alvo.closest("input, textarea, select, [contenteditable=true]")
    ) {
      return;
    }
    e.preventDefault();
    fechar();
  }

  if (alvoTeclado) {
    alvoTeclado.addEventListener("keydown", aoTecla);
  }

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
      const codigo = alvo?.dataset?.mcCodigo;
      if (codigo && /^\d{7}$/.test(codigo)) {
        // Cidade já salva: foca no mapa (troca/limpar fica no controle da barra).
        void import("./minha-cidade").then((mod) => {
          mod.focarMinhaCidadeNoMapa(codigo);
        });
        return;
      }
      // Sem cidade: abre o painel no body (não depende do dialog de Filtros).
      void import("./minha-cidade").then((mod) => {
        if (!mod.abrirPainelMinhaCidade()) {
          abrirMinhaCidade?.();
        }
      });
      return;
    }
    if (acao === "pesquisa" || acao === "exclusivos") {
      // Navega pelo href; dispensa para não voltar ao mapa com o banner.
      dispensarOnboarding(armazem);
    }
  });

  aprimorarMinhaCidadeHome();

  return true;
}
