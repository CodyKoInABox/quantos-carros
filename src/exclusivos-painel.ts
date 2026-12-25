/**
 * HTML do painel expansível de modelo exclusivo (localização + ações).
 * O perfil dim é injetado depois (slot `[data-exc-perfil-slot]`).
 * CSS: `exclusivos-moderno.css` + `exclusivos-detalhe.css` +
 * `exclusivos-controles-moderno.css`.
 */

import { botaoCartaoImagem } from "./cartao-imagem-botao";
import {
  acoesRapidasDetalheExclusivo,
  badgesModeloExclusivo,
  dicasVersaoModelo,
  filtrarCidadesDetalheExclusivo,
  hashPesquisaExclusivoLocal,
  htmlBarrasDistribuicao,
  htmlContextoRegistroExclusivo,
  htmlDescobertaExclusivo,
  htmlFichaResumoExclusivo,
  htmlNavDetalheExclusivo,
  montarContextoRegistroExclusivo,
  montarFichaResumoExclusivo,
  outrosExclusivosMesmaMarca,
  outrosExclusivosNaCidade,
  resumoConcentracaoExclusivo,
  type ItemSugestaoExclusivo,
  type PegadaExclusivo,
  type VizinhosDetalheExclusivo,
} from "./exclusivos-detalhe";
import { ROTULO_GRUPO_EXCLUSIVOS, type TipoExclusivo } from "./exclusivos";
import { badgeRaridadeExclusivos } from "./exclusivos-raridade";
import { formatarInteiro } from "./format";
import { esc } from "./html";
import {
  htmlAtalhoDuelarModelo,
  htmlCartogramaUf,
  htmlOpcoesFiltroUfCartograma,
  totaisPorUfDeCidades,
} from "./mapa-uf-cartograma";
import type { ModeloDaMarca } from "./mm";
import { hashMunicipio, hashRegiao } from "./rotas";
import "./exclusivos-moderno.css";
import "./exclusivos-detalhe.css";
import "./exclusivos-controles-moderno.css";
import "./mais-acoes-menu-moderno.css";

function htmlPerfilSlotCarregando(lugar: string): string {
  return (
    `<section class="exc-perfil-local" aria-busy="true">` +
    `<h4 class="exc-perfil-titulo">Perfil oficial da frota em ${esc(lugar)}</h4>` +
    `<p class="carregando-mm">Carregando cor, ano, potência e combustível…</p>` +
    `</section>`
  );
}

const pct1 = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

export interface DadosPainelModeloExclusivo {
  marcaSlug: string;
  marcaNome: string;
  modeloSlug: string;
  modeloNome: string;
  total: number;
  comModelo: boolean;
  /** `"carros"` ou `"motos"` — nunca misturar no painel/cartão. */
  tipo: TipoExclusivo;
  pegada: PegadaExclusivo;
  bloco: ModeloDaMarca | null;
  /** Filtro da lista de cidades no painel. */
  buscaCidades?: string;
  /** Filtro por UF (sigla) sincronizado com o cartograma. */
  filtroUf?: string;
  /** Código IBGE / `uf:XX` selecionado para o perfil dim. */
  sedePerfil?: string;
  /** Nomes de UF opcionais (`dados.meta.ufs`). */
  nomesUf?: Readonly<Record<string, string>>;
  /**
   * Anterior/Próximo na mesma categoria (carros↔carros ou motos↔motos).
   * Omitido = sem barra de navegação.
   */
  nav?: VizinhosDetalheExclusivo | null;
  /**
   * Modelos da mesma categoria (carros OU motos) para contexto e descoberta.
   * O chamador nunca mistura os dois grupos.
   */
  sugestoes?: readonly ItemSugestaoExclusivo[];
  /** Pegadas reais por `marca/modelo` (só dados já carregados). */
  pegadasSugestoes?: ReadonlyMap<string, PegadaExclusivo>;
  /** População IBGE do município líder (opcional; senão usa a da pegada). */
  populacaoLider?: number;
}

/** Opções do seletor de sede do perfil (cidade líder, UF líder, outras). */
export function opcoesSedePerfil(pegada: PegadaExclusivo): {
  valor: string;
  rotulo: string;
}[] {
  const out: { valor: string; rotulo: string }[] = [];
  if (pegada.cidadeLider) {
    out.push({
      valor: pegada.cidadeLider.codigo,
      rotulo: `${pegada.cidadeLider.nome} (${pegada.cidadeLider.uf}) — cidade líder`,
    });
  }
  if (pegada.ufLider) {
    out.push({
      valor: `uf:${pegada.ufLider.uf}`,
      rotulo: `${pegada.ufLider.nome} (${pegada.ufLider.uf}) — UF líder`,
    });
  }
  for (const c of pegada.cidades.slice(0, 40)) {
    if (pegada.cidadeLider && c.codigo === pegada.cidadeLider.codigo) continue;
    out.push({
      valor: c.codigo,
      rotulo: `${c.nome} (${c.uf}) — ${formatarInteiro(c.total)}`,
    });
  }
  return out;
}

function sedePadrao(pegada: PegadaExclusivo): string {
  return (
    pegada.cidadeLider?.codigo ??
    (pegada.ufLider ? `uf:${pegada.ufLider.uf}` : "")
  );
}

function rotuloSede(valor: string, pegada: PegadaExclusivo): string {
  if (valor.startsWith("uf:")) {
    const uf = valor.slice(3);
    const e = pegada.estados.find((x) => x.uf === uf);
    return e ? `${e.nome} (${e.uf})` : uf;
  }
  const c = pegada.cidades.find((x) => x.codigo === valor);
  return c ? `${c.nome}, ${c.uf}` : valor;
}

/** HTML completo do painel (sem o conteúdo dim — só o slot). */
export function htmlPainelModeloExclusivo(
  d: DadosPainelModeloExclusivo,
): string {
  const { pegada } = d;
  const conc = resumoConcentracaoExclusivo(pegada);
  const seloGrupo = d.tipo === "motos" ? "Moto exclusiva" : "Carro exclusivo";
  const badgesEssenciais = [
    seloGrupo,
    ...badgesModeloExclusivo(d.total, pegada),
  ].slice(0, 2);
  const badgesHtml = badgesEssenciais
    .map((b, i) => {
      const raro = badgeRaridadeExclusivos(d.total);
      let cls = "exc-badge-geo";
      if (i === 0) cls = "exc-badge-grupo";
      else if (raro && b === raro.rotulo)
        cls = `exc-badge-raridade exc-badge-raridade--${raro.nivel}`;
      return `<span class="${cls}">${esc(b)}</span>`;
    })
    .join(" ");

  const acoes = acoesRapidasDetalheExclusivo({
    marcaSlug: d.marcaSlug,
    modeloSlug: d.modeloSlug,
    comModelo: d.comModelo,
    cidadeLider: pegada.cidadeLider,
    ufLider: pegada.ufLider,
  });

  const dicas = dicasVersaoModelo({
    modeloNome: d.modeloNome,
    bloco: d.bloco,
  });

  const busca = d.buscaCidades ?? "";
  const filtroUf = (d.filtroUf ?? "").trim().toUpperCase();
  const cidadesBase = filtrarCidadesDetalheExclusivo(pegada.cidades, busca);
  const cidades = filtroUf
    ? cidadesBase.filter((c) => c.uf.toUpperCase() === filtroUf)
    : cidadesBase;
  const totaisUf = totaisPorUfDeCidades(
    pegada.estados.map((e) => ({ uf: e.uf, total: e.total })),
  );
  const cartograma = htmlCartogramaUf({
    totais: totaisUf,
    ufSelecionada: filtroUf,
    nomes: d.nomesUf,
    idPrefixo: `exc-${d.marcaSlug}-${d.modeloSlug}`,
    titulo: "Mapa de concentração por UF",
    ariaLabel: `Distribuição de ${d.marcaNome} ${d.modeloNome} pelas 27 UFs`,
  });
  const duelo = htmlAtalhoDuelarModelo({
    marcaSlug: d.marcaSlug,
    modeloSlug: d.modeloSlug,
    modeloNome: d.modeloNome,
  });
  const optsUf = htmlOpcoesFiltroUfCartograma({
    totais: totaisUf,
    selecionada: filtroUf,
    nomes: d.nomesUf,
  });

  const regioesBarras = htmlBarrasDistribuicao(
    pegada.regioes.map((r) => ({
      rotulo: r.nome,
      href: hashRegiao(r.slug),
      total: r.total,
      pct: r.pct,
    })),
    "Distribuição por região",
  );
  const ufsBarras = htmlBarrasDistribuicao(
    pegada.estados.map((e) => ({
      rotulo: `${e.nome} (${e.uf})`,
      href:
        acoes.estado && e.uf === pegada.ufLider?.uf ? acoes.estado : undefined,
      total: e.total,
      pct: e.pct,
    })),
    "Distribuição por estado",
  );

  const sede = d.sedePerfil || sedePadrao(pegada);
  const optsSede = opcoesSedePerfil(pegada)
    .map(
      (o) =>
        `<option value="${esc(o.valor)}"${o.valor === sede ? " selected" : ""}>${esc(o.rotulo)}</option>`,
    )
    .join("");

  const linhasCid = cidades
    .map((c) => {
      const pct = pct1.format(c.pct);
      const hrefMun = hashMunicipio(c.codigo);
      const hrefPesq = hashPesquisaExclusivoLocal({
        marcaSlug: d.marcaSlug,
        modeloSlug: d.modeloSlug,
        comModelo: d.comModelo,
        local: { tipo: "municipio", codigo: c.codigo },
      });
      return (
        `<tr>` +
        `<th scope="row">` +
        `<a href="${esc(hrefMun)}">${esc(c.nome)}</a>` +
        `<span class="exc-det-cid-atalhos">` +
        `<a class="exc-det-cid-link" href="${esc(hrefMun)}">Ficha</a>` +
        `<a class="exc-det-cid-link" href="${esc(hrefPesq)}">Pesquisar</a>` +
        `</span>` +
        `</th>` +
        `<td data-rotulo="UF">${esc(c.uf)}</td>` +
        `<td class="num" data-rotulo="Qtd">${esc(formatarInteiro(c.total))}</td>` +
        `<td class="num" data-rotulo="%">${esc(pct)}</td>` +
        `</tr>`
      );
    })
    .join("");

  const variasCidades = pegada.qtdCidades > 1;
  const filtroCidadesHtml = variasCidades
    ? `<div class="lista-controles exc-det-cidades-filtros">` +
      `<label class="sr-only" for="exc-det-cidades-busca">Filtrar cidade ou UF</label>` +
      `<input id="exc-det-cidades-busca" type="search" data-exc-det-cidades-busca ` +
      `class="exc-det-cidades-busca" ` +
      `placeholder="Filtrar cidade ou UF…" autocomplete="off" ` +
      `aria-label="Filtrar cidade ou UF" value="${esc(busca)}" />` +
      `<label class="controle" for="exc-det-uf">Estado ` +
      `<select id="exc-det-uf" data-exc-det-uf aria-label="Filtrar cidades por UF">${optsUf}</select>` +
      `</label>` +
      `</div>`
    : "";

  const top3Rotulo =
    conc.top3Ufs.length <= 1
      ? "% na UF líder"
      : `% nas Top ${Math.min(3, conc.top3Ufs.length)} UFs`;

  const acoesPrimarias =
    `<div class="exc-det-acoes-primarias" role="group" aria-label="Ações principais">` +
    `<a class="preset-chip" href="${esc(acoes.marca)}">Página da marca</a>` +
    `<a class="preset-chip" href="${esc(acoes.modelo)}">Página do modelo</a>` +
    `</div>`;

  const acoesSecundarias =
    `<details class="exc-det-mais-acoes">` +
    `<summary class="exc-det-mais-acoes-resumo">Mais ações</summary>` +
    `<div class="exc-det-mais-acoes-corpo" role="group" aria-label="Mais ações">` +
    (duelo || "") +
    (acoes.municipio
      ? `<a class="preset-chip" href="${esc(acoes.municipio)}">Cidade líder</a>`
      : "") +
    (acoes.pesquisaCidade
      ? `<a class="preset-chip" href="${esc(acoes.pesquisaCidade)}">Pesquisar na cidade</a>`
      : "") +
    (acoes.pesquisaUf
      ? `<a class="preset-chip" href="${esc(acoes.pesquisaUf)}">Pesquisar na UF</a>`
      : "") +
    botaoCartaoImagem("preset-chip cartao-imagem") +
    `<button type="button" class="copiar-link" data-exc-det-copiar>Copiar resumo</button>` +
    `<button type="button" class="copiar-link baixar-csv" data-exc-det-csv>Exportar CSV</button>` +
    `</div></details>`;

  const liderTxt = conc.cidadeLider
    ? `${conc.cidadeLider.nome} (${conc.cidadeLider.uf})`
    : "—";

  const ficha = montarFichaResumoExclusivo({ total: d.total, pegada });
  const fichaHtml = htmlFichaResumoExclusivo(ficha);
  const navHtml = d.nav ? htmlNavDetalheExclusivo(d.nav) : "";

  const sugestoes = d.sugestoes ?? [];
  const pegadasSug = d.pegadasSugestoes ?? new Map<string, PegadaExclusivo>();
  const atualChave = {
    marcaSlug: d.marcaSlug,
    modeloSlug: d.modeloSlug,
  };
  const ctxRegistro = montarContextoRegistroExclusivo({
    tipo: d.tipo,
    pegada,
    atual: atualChave,
    itens: sugestoes,
    pegadas: pegadasSug,
    populacao: d.populacaoLider,
  });
  const ctxHtml = ctxRegistro ? htmlContextoRegistroExclusivo(ctxRegistro) : "";
  const mesmaMarca = outrosExclusivosMesmaMarca(sugestoes, atualChave);
  const mesmaCidade =
    ctxRegistro != null
      ? outrosExclusivosNaCidade(
          sugestoes,
          pegadasSug,
          atualChave,
          ctxRegistro.codigo,
        )
      : [];
  const descobertaHtml = htmlDescobertaExclusivo({
    mesmaMarca,
    mesmaCidade,
    nomeCidade: ctxRegistro?.nome,
    codigoCidade: ctxRegistro?.codigo,
    tipo: d.tipo,
  });

  const blocoCidades =
    filtroCidadesHtml +
    (cidades.length
      ? `<div class="tabela-rolagem"><table class="tabela tabela-cartoes exc-det-cidades">` +
        `<thead><tr><th scope="col">Município</th><th scope="col">UF</th>` +
        `<th scope="col" class="num">Qtd</th><th scope="col" class="num">%</th></tr></thead>` +
        `<tbody>${linhasCid}</tbody></table></div>`
      : `<p class="rm-vazio">Nenhuma cidade corresponde a este filtro. ` +
        `<button type="button" class="filtro-limpar" data-exc-det-cidades-limpar>Limpar filtro</button></p>`);

  return (
    `<article class="exc-detalhe" tabindex="-1" data-exc-detalhe="${esc(d.marcaSlug + "/" + d.modeloSlug)}" ` +
    `data-exc-tipo="${esc(d.tipo)}" ` +
    `aria-label="Detalhe de ${esc(d.marcaNome)} ${esc(d.modeloNome)} (${esc(ROTULO_GRUPO_EXCLUSIVOS[d.tipo])})">` +
    `<header class="exc-det-cabeca">` +
    `<div class="exc-det-cabeca-topo">` +
    `<h4 class="exc-det-titulo">${esc(d.marcaNome)} ${esc(d.modeloNome)}</h4>` +
    `<button type="button" class="filtro-limpar" data-exc-det-fechar>Fechar</button>` +
    `</div>` +
    `<p class="exc-det-total exc-ctrl-total">${esc(formatarInteiro(d.total))} ` +
    `${d.total === 1 ? "veículo" : "veículos"} no Brasil</p>` +
    (badgesHtml ? `<p class="exc-det-badges">${badgesHtml}</p>` : "") +
    `</header>` +
    navHtml +
    fichaHtml +
    ctxHtml +
    `<div class="exc-det-acoes">${acoesPrimarias}${acoesSecundarias}</div>` +
    descobertaHtml +
    (dicas.length
      ? `<details class="exc-bloco-recolhivel"><summary class="exc-bloco-recolhivel-resumo">Notas do modelo</summary>` +
        `<ul class="exc-det-dicas">${dicas.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></details>`
      : "") +
    `<section class="exc-det-geo">` +
    `<h5>Concentração geográfica</h5>` +
    `<dl class="exc-det-resumo exc-ctrl-resumo">` +
    `<div><dt>Municípios</dt><dd>${esc(formatarInteiro(conc.qtdCidades))}</dd></div>` +
    `<div><dt>UFs</dt><dd>${esc(formatarInteiro(conc.qtdUfs))}</dd></div>` +
    `<div><dt>Cidade líder</dt><dd>${esc(liderTxt)}</dd></div>` +
    `</dl>` +
    `<details class="exc-bloco-recolhivel">` +
    `<summary class="exc-bloco-recolhivel-resumo">Concentração percentual</summary>` +
    `<dl class="exc-det-resumo exc-ctrl-resumo">` +
    `<div><dt>% na cidade líder</dt><dd>${esc(pct1.format(conc.pctCidadeLider))}</dd></div>` +
    `<div><dt>${esc(top3Rotulo)}</dt><dd>${esc(pct1.format(conc.pctTop3Ufs))}</dd></div>` +
    `</dl></details>` +
    (regioesBarras
      ? `<details class="exc-bloco-recolhivel"><summary class="exc-bloco-recolhivel-resumo">Por região</summary>${regioesBarras}</details>`
      : "") +
    (ufsBarras
      ? `<details class="exc-bloco-recolhivel"><summary class="exc-bloco-recolhivel-resumo">Por estado</summary>${ufsBarras}</details>`
      : "") +
    `<details class="exc-bloco-recolhivel"><summary class="exc-bloco-recolhivel-resumo">Mapa por UF</summary>${cartograma}</details>` +
    `<details class="exc-bloco-recolhivel">` +
    `<summary class="exc-bloco-recolhivel-resumo">Todas as cidades</summary>` +
    blocoCidades +
    `</details>` +
    `</section>` +
    `<details class="exc-bloco-recolhivel exc-det-perfil-wrap">` +
    `<summary class="exc-bloco-recolhivel-resumo">Perfil oficial da frota</summary>` +
    `<div class="exc-det-sede">` +
    `<label for="exc-det-sede">Sede do perfil da frota ` +
    `<select id="exc-det-sede" data-exc-det-sede aria-label="Localidade do perfil oficial">${optsSede}</select>` +
    `</label></div>` +
    `<div data-exc-perfil-slot>${
      sede
        ? htmlPerfilSlotCarregando(rotuloSede(sede, pegada))
        : `<p class="nota">Sem localidade para carregar o perfil oficial.</p>`
    }</div>` +
    `</details></article>`
  );
}

/** Badges compactos para a linha da tabela de modelos. */
export function htmlBadgesLinhaModelo(
  total: number,
  pegada: PegadaExclusivo | null,
): string {
  const badges = badgesModeloExclusivo(total, pegada).slice(0, 2);
  if (!badges.length) return "";
  return (
    `<p class="exc-modelo-badges">` +
    badges
      .map((b) => {
        const raro = badgeRaridadeExclusivos(total);
        const cls =
          raro && b === raro.rotulo
            ? `exc-badge-raridade exc-badge-raridade--${raro.nivel}`
            : "exc-badge-geo";
        return `<span class="${cls}">${esc(b)}</span>`;
      })
      .join(" ") +
    `</p>`
  );
}

/**
 * Em `@media print` / beforeprint, abre os `<details>` do painel e restaura
 * depois (afterprint). Idempotente por container.
 */
export function ligarImpressaoBlocosExclusivos(container: HTMLElement): void {
  if (container.dataset.excPrintLigado === "1") return;
  container.dataset.excPrintLigado = "1";
  const seletor =
    "details.exc-bloco-recolhivel, details.exc-det-mais-acoes, details.exc-det-descoberta";
  const abrir = () => {
    for (const d of container.querySelectorAll<HTMLDetailsElement>(seletor)) {
      d.dataset.excPrintWasOpen = d.open ? "1" : "0";
      d.open = true;
    }
  };
  const restaurar = () => {
    for (const d of container.querySelectorAll<HTMLDetailsElement>(seletor)) {
      if (d.dataset.excPrintWasOpen === "0") d.open = false;
      delete d.dataset.excPrintWasOpen;
    }
  };
  window.addEventListener("beforeprint", abrir);
  window.addEventListener("afterprint", restaurar);
}
