/**
 * Faixa compacta de navegação rápida por pills entre as 5 Grandes Regiões
 * (`#/regiao/:slug`) e entre os estados da mesma região (`#/estado/:uf`).
 * Com `tema`, preserva a sub-rota temática (`#/estado/:uf/:tema`,
 * `#/regiao/:slug/:tema`).
 */

import "./territorio-nav-pills-moderno.css";
import "./territorio-ux-moderno.css";
import { esc } from "./html";
import { REGIOES, regiaoDaUf } from "./regiao-estado-base";
import { hashEstado, hashRegiao, type TemaEstadoRegiao } from "./rotas";

/** Pills das 5 Grandes Regiões (página `#/regiao/:slug`). */
export function htmlNavPillsRegiao(
  slugAtual: string,
  tema?: TemaEstadoRegiao | null,
): string {
  const slug = slugAtual.trim().toLowerCase();
  const pills = REGIOES.map((r) => {
    const atual = r.slug === slug;
    return (
      `<a class="lug-pilula${atual ? " atual" : ""}" href="${esc(hashRegiao(r.slug, tema))}"` +
      (atual ? ' aria-current="page"' : "") +
      `>${esc(r.nome)}</a>`
    );
  }).join("");
  return (
    `<nav class="lug-pilulas lug-nav-pills lug-ux-moderno" aria-label="Outras regiões do Brasil">` +
    `<div class="lug-nav-pills-rolagem">${pills}</div>` +
    `</nav>`
  );
}

/**
 * Link discreto para a região + pills dos estados dela
 * (página `#/estado/:uf`).
 */
export function htmlNavPillsEstado(
  uf: string,
  nomesUfs: Record<string, string> = {},
  tema?: TemaEstadoRegiao | null,
): string {
  const u = uf.trim().toUpperCase();
  const regiao = regiaoDaUf(u);
  if (!regiao) return "";

  const linkRegiao =
    `<a class="lug-nav-pills-regiao" href="${esc(hashRegiao(regiao.slug, tema))}">` +
    `${esc(regiao.nome)}</a>`;

  const pills = [...regiao.ufs]
    .sort((a, b) => a.localeCompare(b, "pt-BR"))
    .map((ufEstado) => {
      const atual = ufEstado === u;
      const nome = nomesUfs[ufEstado] ?? ufEstado;
      return (
        `<a class="lug-pilula${atual ? " atual" : ""}" href="${esc(hashEstado(ufEstado, tema))}"` +
        ` title="${esc(nome)}"` +
        (atual ? ' aria-current="page"' : "") +
        `>${esc(ufEstado)}</a>`
      );
    })
    .join("");

  return (
    `<nav class="lug-pilulas lug-nav-pills lug-ux-moderno" aria-label="Estados da região ${esc(regiao.nome)}">` +
    linkRegiao +
    `<div class="lug-nav-pills-rolagem">${pills}</div>` +
    `</nav>`
  );
}

/** Escolhe a faixa certa conforme o tipo de lugar (evita duplicar barras). */
export function htmlNavPillsTerritorio(
  lugar: { tipo: "regiao" | "estado"; chave: string },
  nomesUfs: Record<string, string> = {},
  tema?: TemaEstadoRegiao | null,
): string {
  return lugar.tipo === "regiao"
    ? htmlNavPillsRegiao(lugar.chave, tema)
    : htmlNavPillsEstado(lugar.chave, nomesUfs, tema);
}
