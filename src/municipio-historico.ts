/** Seção "Evolução da frota" da página da cidade (carregada sob demanda). */

import type { Dados } from "./dados";
import { baixarCsv, gerarCsv, numeroCsv } from "./csv";
import { formatarDecimal, formatarInteiro } from "./format";
import { esc } from "./html";
import {
  carregarMetaHistorico,
  carregarNacionalHistorico,
  carregarUfHistorico,
  indicesDaVisao,
  mesCurto,
  primeiroComDados,
  seriesDoMunicipio,
  variacao,
} from "./historico";
import type {
  MetaHistorico,
  NacionalHistorico,
  UfHistorico,
  ValorSerie,
  Variacao,
  VisaoEvolucao,
} from "./historico";
import { slugNome } from "./rotas";
import { botaoSalvarGrafico } from "./salvar-grafico";

const TITULO = "Evolução da frota (2013–2026)";

/** Tipos disponíveis na seção, na ordem do seletor. */
export const TIPOS_EVOLUCAO: { coluna: string; rotulo: string }[] = [
  { coluna: "TOTAL", rotulo: "Total" },
  { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
  { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
  { coluna: "CAMINHAO", rotulo: "Caminhão" },
  { coluna: "ONIBUS", rotulo: "Ônibus" },
];

export function secaoEvolucaoPlaceholder(codigo: string): string {
  return (
    `<div class="evolucao-cidade" data-evolucao-codigo="${esc(codigo)}" aria-busy="true">` +
    `<section class="secao"><h3>${TITULO}</h3>` +
    `<p class="carregando-mm">Carregando a série histórica…</p></section></div>`
  );
}

function botaoCsvTabela(attr: string): string {
  return `<button type="button" class="cmp-link-cidade rm-csv" ${attr}>Baixar CSV</button>`;
}

/** Cabeçalho da evolução com salvar/copiar gráfico e Baixar CSV da tabela. */
function cabecalhoEvolucaoMunicipio(titulo: string): string {
  return (
    `<div class="ev-cabecalho"><h3>${titulo}</h3>` +
    `<div class="ev-cabecalho-acoes">${botaoSalvarGrafico()} · ${botaoCsvTabela("data-mun-historico-csv")}</div></div>`
  );
}

/** Linha do CSV da tabela "Ver os números em tabela" (visão atual). */
export interface LinhaHistoricoMunCsv {
  periodo: string;
  veiculos: number | null;
  variacaoAbsoluta: number | null;
  /** Percentual da variação período a período; null se não calculável. */
  variacaoPercentual: number | null;
}

/** CSV da evolução exibida (ordem e períodos da tabela atual). */
export function csvHistoricoMunicipio(
  linhas: readonly LinhaHistoricoMunCsv[],
): string {
  return gerarCsv(
    ["Período", "Veículos", "Variação absoluta", "Variação (%)"],
    linhas.map((l) => [
      l.periodo,
      l.veiculos === null ? "" : l.veiculos,
      l.variacaoAbsoluta === null ? "" : l.variacaoAbsoluta,
      numeroCsv(l.variacaoPercentual, 1),
    ]),
  );
}

export function nomeArquivoCsvHistoricoMunicipio(
  slug: string,
  uf: string,
): string {
  return "quantos-carros-" + slug + "-" + uf.toLowerCase() + "-historico.csv";
}

/** Monta as linhas do CSV a partir dos pontos da tabela (com variação vs. anterior). */
export function linhasHistoricoMunicipioCsv(
  pts: readonly { mes: string; valor: ValorSerie }[],
  rotuloPeriodo: (mes: string) => string = mesCurto,
): LinhaHistoricoMunCsv[] {
  return pts.map((p, k) => {
    const ant = k > 0 ? pts[k - 1] : undefined;
    const v =
      ant && ant.valor !== null && p.valor !== null
        ? variacao(ant.valor, p.valor)
        : null;
    return {
      periodo: rotuloPeriodo(p.mes),
      veiculos: p.valor,
      variacaoAbsoluta: v ? v.absoluta : null,
      variacaoPercentual: v ? v.percentual : null,
    };
  });
}

/** "+12,3%" / "−4,0%"; "–" quando não dá para calcular. */
export function formatarVariacaoPct(p: number | null | undefined): string {
  if (p === null || p === undefined || !Number.isFinite(p)) return "–";
  const sinal = p > 0 ? "+" : p < 0 ? "−" : "";
  return `${sinal}${formatarDecimal(Math.abs(p))}%`;
}

function formatarVariacaoAbs(v: number): string {
  const sinal = v > 0 ? "+" : v < 0 ? "−" : "";
  return `${sinal}${formatarInteiro(Math.abs(v))}`;
}

const classeVariacao = (v: Variacao | null) =>
  !v || v.absoluta === 0 ? "" : v.absoluta > 0 ? " sobe" : " desce";

interface Ctx {
  dados: Dados;
  codigo: string;
  uf: string;
  meta: MetaHistorico;
  nacional: NacionalHistorico;
  series: Record<string, ValorSerie[]>;
}

interface Estado {
  visao: VisaoEvolucao;
  coluna: string;
}

/** Marcas "redondas" do eixo vertical (0, passo, 2·passo…). */
export function marcasEixo(maximo: number, alvo = 4): number[] {
  if (!(maximo > 0)) return [0, 1];
  const bruto = maximo / alvo;
  const pot = 10 ** Math.floor(Math.log10(bruto));
  const f = bruto / pot;
  const passo =
    (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * pot;
  const topo = Math.ceil(maximo / passo - 1e-9) * passo;
  const out: number[] = [];
  for (let v = 0; v <= topo + passo / 2; v += passo) out.push(Math.round(v));
  return out;
}

const compacto = new Intl.NumberFormat("pt-BR", {
  notation: "compact",
  maximumFractionDigits: 1,
});

interface Ponto {
  i: number;
  mes: string;
  valor: ValorSerie;
}

function pontos(c: Ctx, e: Estado): Ponto[] {
  const serie = c.series[e.coluna] ?? [];
  return indicesDaVisao(c.meta.meses, e.visao, c.meta.recortes).map((i) => ({
    i,
    mes: c.meta.meses[i]!,
    valor: serie[i] ?? null,
  }));
}

function rotuloEixoX(mes: string, visao: VisaoEvolucao): string {
  if (visao === "anual")
    return mes.endsWith("-12") ? mes.slice(0, 4) : mesCurto(mes);
  return mesCurto(mes).replace("/20", "/");
}

function svgGrafico(
  pts: Ponto[],
  e: Estado,
  largura: number,
  rotulo: string,
): string {
  const L = Math.max(240, Math.round(largura));
  const A = L < 420 ? 220 : 280;
  const esq = L < 420 ? 44 : 56;
  const dir = e.visao === "anual" ? 30 : 24;
  const topo = 12;
  const baixo = 40;
  const vals = pts.map((p) => p.valor).filter((v): v is number => v !== null);
  const marcas = marcasEixo(Math.max(...vals, 0));
  const ymax = marcas[marcas.length - 1]!;
  const n = pts.length;
  const x = (k: number) =>
    n <= 1 ? esq + (L - esq - dir) / 2 : esq + (k * (L - esq - dir)) / (n - 1);
  const y = (v: number) => topo + (1 - v / ymax) * (A - topo - baixo);

  const grade = marcas
    .map(
      (m) =>
        `<line class="ev-grade" x1="${esq}" x2="${L - dir}" y1="${y(m).toFixed(1)}" y2="${y(m).toFixed(1)}"/>` +
        `<text class="ev-rotulo-y" x="${esq - 6}" y="${(y(m) + 4).toFixed(1)}" text-anchor="end">${esc(compacto.format(m))}</text>`,
    )
    .join("");

  // Rótulos do eixo horizontal: todos se couberem, senão um a cada k, sempre com o último.
  const espaco = L < 420 ? 46 : 52;
  const cabem = Math.max(2, Math.floor((L - esq - dir) / espaco));
  const salto = Math.max(1, Math.ceil(n / cabem));
  const eixoX = pts
    .map((mes, k) => {
      const ultimo = k === n - 1;
      if (!ultimo && (n - 1 - k) % salto !== 0) return "";
      if (!ultimo && n - 1 - k < salto) return "";
      const ancora = k === 0 ? "start" : ultimo ? "end" : "middle";
      const dx = k === 0 ? -4 : ultimo ? 4 : 0;
      return `<text class="ev-rotulo-x" x="${(x(k) + dx).toFixed(1)}" y="${A - baixo + 18}" text-anchor="${ancora}">${esc(rotuloEixoX(mes.mes, e.visao))}</text>`;
    })
    .join("");

  // Segmentos contínuos (null interrompe a linha).
  const segmentos: { k: number; v: number }[][] = [];
  pts.forEach((p, k) => {
    if (p.valor === null) return;
    const ult = segmentos[segmentos.length - 1];
    if (ult && ult[ult.length - 1]!.k === k - 1) ult.push({ k, v: p.valor });
    else segmentos.push([{ k, v: p.valor }]);
  });
  const base = y(0).toFixed(1);
  const linhas = segmentos
    .map((s) => {
      const d = s
        .map(
          (p, j) => `${j ? "L" : "M"}${x(p.k).toFixed(1)},${y(p.v).toFixed(1)}`,
        )
        .join("");
      const area =
        s.length > 1
          ? `<path class="ev-area" d="${d}L${x(s[s.length - 1]!.k).toFixed(1)},${base}L${x(s[0]!.k).toFixed(1)},${base}Z"/>`
          : "";
      return `${area}<path class="ev-linha" d="${d}"/>`;
    })
    .join("");
  const bolinhas = pts
    .map((p, k) =>
      p.valor === null
        ? ""
        : `<circle class="ev-ponto" data-k="${k}" cx="${x(k).toFixed(1)}" cy="${y(p.valor).toFixed(1)}" r="${L < 420 ? 3 : 3.5}"/>`,
    )
    .join("");
  const alvos = pts
    .map((_p, k) => {
      const passo = n > 1 ? (L - esq - dir) / (n - 1) : L;
      return `<rect class="ev-alvo" data-k="${k}" x="${(x(k) - passo / 2).toFixed(1)}" y="${topo}" width="${passo.toFixed(1)}" height="${A - topo - baixo}"/>`;
    })
    .join("");

  return (
    `<svg class="ev-svg" viewBox="0 0 ${L} ${A}" width="${L}" height="${A}" role="img" tabindex="0" ` +
    `aria-label="${esc(rotulo)}. Use as setas para percorrer os pontos.">` +
    grade +
    eixoX +
    linhas +
    `<line class="ev-guia" x1="0" x2="0" y1="${topo}" y2="${base}" hidden/>` +
    bolinhas +
    alvos +
    `</svg>`
  );
}

function textoDica(pts: Ponto[], k: number): string {
  const p = pts[k]!;
  const linhas = [`<strong>${esc(mesCurto(p.mes))}</strong>`];
  if (p.valor === null) {
    linhas.push("Sem dados neste período");
    return linhas.join("<br>");
  }
  linhas.push(`${formatarInteiro(p.valor)} veículos`);
  const ant = k > 0 ? pts[k - 1]! : null;
  if (ant && ant.valor !== null) {
    const v = variacao(ant.valor, p.valor)!;
    linhas.push(
      `<span class="ev-var${classeVariacao(v)}">${formatarVariacaoAbs(v.absoluta)} (${formatarVariacaoPct(v.percentual)})</span> desde ${esc(mesCurto(ant.mes))}`,
    );
  }
  return linhas.join("<br>");
}

function cartao(titulo: string, v: Variacao | null, detalhe: string): string {
  if (!v) {
    return `<div><dt>${esc(titulo)}</dt><dd>–</dd><span class="sub">${esc(detalhe)}</span></div>`;
  }
  return (
    `<div><dt>${esc(titulo)}</dt><dd class="ev-var${classeVariacao(v)}">${formatarVariacaoPct(v.percentual)}</dd>` +
    `<span class="sub">${formatarVariacaoAbs(v.absoluta)} veículos · ${esc(detalhe)}</span></div>`
  );
}

function estatisticas(c: Ctx, e: Estado): string {
  const meses = c.meta.meses;
  const ult = meses.length - 1;
  const serie = c.series[e.coluna] ?? [];
  const mensal = indicesDaVisao(meses, "mensal", c.meta.recortes);
  const iniMensal = mensal[0] ?? 0;
  const primeiro = primeiroComDados(serie);
  const inicio = primeiro > 0 ? primeiro : 0;
  const nacional = (chave: string) =>
    c.nacional.series[chave]?.[e.coluna] ?? [];

  const total = variacao(serie[inicio], serie[ult]);
  const uf = variacao(nacional(c.uf)[inicio], nacional(c.uf)[ult]);
  const br = variacao(nacional("BR")[inicio], nacional("BR")[ult]);
  const recente = variacao(serie[iniMensal], serie[ult]);
  const recenteUf = variacao(nacional(c.uf)[iniMensal], nacional(c.uf)[ult]);
  const recenteBr = variacao(nacional("BR")[iniMensal], nacional("BR")[ult]);
  const periodo = `${mesCurto(meses[inicio]!)} → ${mesCurto(meses[ult]!)}`;
  const periodoRecente = `${mesCurto(meses[iniMensal]!)} → ${mesCurto(meses[ult]!)}`;
  const nomeUf = c.dados.meta.ufs[c.uf] ?? c.uf;

  const notaInicio =
    primeiro > 0
      ? `<p class="nota">Este município só aparece nos dados da SENATRAN a partir de ${esc(mesCurto(meses[primeiro]!))}; o crescimento é medido desde então.</p>`
      : "";
  return (
    `<dl class="resumo resumo-evolucao">` +
    cartao(`Crescimento ${periodo}`, total, "no município") +
    cartao(`${nomeUf}, ${periodo}`, uf, "no estado") +
    cartao(`Brasil, ${periodo}`, br, "no país") +
    cartao(`Últimos 12 meses (${periodoRecente})`, recente, "no município") +
    `</dl>` +
    `<p class="nota ev-comparacao">Nos últimos 12 meses: ${esc(nomeUf)} ${formatarVariacaoPct(recenteUf?.percentual)}, Brasil ${formatarVariacaoPct(recenteBr?.percentual)}.</p>` +
    notaInicio
  );
}

function tabela(pts: Ponto[]): string {
  const linhas = pts
    .map((p, k) => {
      const ant = k > 0 ? pts[k - 1] : undefined;
      const v =
        ant && ant.valor !== null && p.valor !== null
          ? variacao(ant.valor, p.valor)
          : null;
      return (
        `<tr><th scope="row">${esc(mesCurto(p.mes))}</th>` +
        `<td class="num">${p.valor === null ? "sem dados" : formatarInteiro(p.valor)}</td>` +
        `<td class="num">${v ? `<span class="ev-var${classeVariacao(v)}">${formatarVariacaoAbs(v.absoluta)} (${formatarVariacaoPct(v.percentual)})</span>` : "–"}</td></tr>`
      );
    })
    .join("");
  return (
    `<details class="ev-tabela"><summary>Ver os números em tabela</summary>` +
    `<div class="tabela-rolagem"><table class="tabela"><thead><tr><th scope="col">Período</th><th scope="col" class="num">Veículos</th><th scope="col" class="num">Variação</th></tr></thead>` +
    `<tbody>${linhas}</tbody></table></div></details>`
  );
}

function controles(e: Estado): string {
  const visao = (v: VisaoEvolucao, rotulo: string) =>
    `<label><input type="radio" name="ev-visao" value="${v}"${e.visao === v ? " checked" : ""} /> ${rotulo}</label>`;
  return (
    `<div class="ev-controles">` +
    `<fieldset class="controle metrica ev-visao"><legend class="sr-only">Período do gráfico</legend>` +
    visao("anual", "Anual") +
    visao("mensal", "Últimos 12 meses") +
    `</fieldset>` +
    `<label class="controle ev-tipo"><span>Veículos</span><select class="ev-coluna">` +
    TIPOS_EVOLUCAO.map(
      (t) =>
        `<option value="${t.coluna}"${t.coluna === e.coluna ? " selected" : ""}>${esc(t.rotulo)}</option>`,
    ).join("") +
    `</select></label></div>`
  );
}

function montar(el: HTMLElement, c: Ctx): void {
  const estado: Estado = { visao: "anual", coluna: "TOTAL" };
  el.innerHTML =
    `<section class="secao evolucao">${cabecalhoEvolucaoMunicipio(TITULO)}` +
    controles(estado) +
    `<div class="ev-grafico"><div class="ev-dica" role="status" hidden></div></div>` +
    `<div class="ev-stats"></div>` +
    `<div class="ev-tabela-area"></div>` +
    `<p class="nota">Frota registrada em dezembro de cada ano, de 2013 a 2025, e no mês mais recente. ` +
    `“Últimos 12 meses” mostra os recortes mensais disponíveis, de ${esc(mesCurto(c.meta.meses[indicesDaVisao(c.meta.meses, "mensal", c.meta.recortes)[0] ?? 0]!))} a ${esc(mesCurto(c.meta.meses[c.meta.meses.length - 1]!))}. Fonte: SENATRAN.</p></section>`;
  el.removeAttribute("aria-busy");

  const area = el.querySelector<HTMLElement>(".ev-grafico")!;
  const dica = el.querySelector<HTMLElement>(".ev-dica")!;
  let pts: Ponto[] = [];
  let ativo = -1;
  const m = c.dados.municipios[c.codigo];
  el.querySelector("[data-mun-historico-csv]")?.addEventListener(
    "click",
    () => {
      if (!m || !pts.length) return;
      baixarCsv(
        nomeArquivoCsvHistoricoMunicipio(slugNome(m.nome), m.uf),
        csvHistoricoMunicipio(linhasHistoricoMunicipioCsv(pts)),
      );
    },
  );

  const esconder = () => {
    dica.hidden = true;
    ativo = -1;
    area.querySelector(".ev-guia")?.setAttribute("hidden", "");
    area
      .querySelectorAll(".ev-ponto.ativo")
      .forEach((p) => p.classList.remove("ativo"));
  };

  const mostrar = (k: number) => {
    const ponto = area.querySelector<SVGCircleElement>(
      `.ev-ponto[data-k="${k}"]`,
    );
    const alvo = area.querySelector<SVGRectElement>(`.ev-alvo[data-k="${k}"]`);
    const ref = ponto ?? alvo;
    if (!ref || !pts[k]) return;
    ativo = k;
    dica.innerHTML = textoDica(pts, k);
    dica.hidden = false;
    const ar = area.getBoundingClientRect();
    const pr = ref.getBoundingClientRect();
    const cx = pr.left + pr.width / 2 - ar.left;
    const cy = pr.top - ar.top;
    const w = dica.offsetWidth;
    dica.style.left = `${Math.min(Math.max(0, cx - w / 2), Math.max(0, ar.width - w))}px`;
    dica.style.top = `${ponto ? Math.max(0, cy - dica.offsetHeight - 10) : 0}px`;
    const guia = area.querySelector<SVGLineElement>(".ev-guia");
    if (guia && alvo) {
      const gx =
        Number(alvo.getAttribute("x")) + Number(alvo.getAttribute("width")) / 2;
      guia.setAttribute("x1", gx.toFixed(1));
      guia.setAttribute("x2", gx.toFixed(1));
      guia.removeAttribute("hidden");
    }
    area
      .querySelectorAll(".ev-ponto")
      .forEach((p) => p.classList.toggle("ativo", p === ponto));
  };

  const desenhar = () => {
    pts = pontos(c, estado);
    const rotulo =
      TIPOS_EVOLUCAO.find((t) => t.coluna === estado.coluna)?.rotulo ?? "";
    const largura = area.clientWidth || 600;
    dica.hidden = true;
    area.querySelector(".ev-svg")?.remove();
    area.insertAdjacentHTML(
      "beforeend",
      svgGrafico(
        pts,
        estado,
        largura,
        `Gráfico da evolução de ${rotulo === "Total" ? "todos os veículos" : rotulo.toLowerCase()} em ${c.dados.municipios[c.codigo]?.nome ?? ""}`,
      ),
    );
    el.querySelector(".ev-tabela-area")!.innerHTML = tabela(pts);
    ativo = -1;
  };

  const atualizar = () => {
    desenhar();
    el.querySelector(".ev-stats")!.innerHTML = estatisticas(c, estado);
  };

  el.querySelectorAll<HTMLInputElement>('input[name="ev-visao"]').forEach((r) =>
    r.addEventListener("change", () => {
      if (!r.checked) return;
      estado.visao = r.value as VisaoEvolucao;
      desenhar();
    }),
  );
  el.querySelector<HTMLSelectElement>(".ev-coluna")!.addEventListener(
    "change",
    (ev) => {
      estado.coluna = (ev.target as HTMLSelectElement).value;
      atualizar();
    },
  );

  const kDoEvento = (ev: Event): number => {
    const alvo = (ev.target as Element | null)?.closest?.("[data-k]");
    return alvo ? Number(alvo.getAttribute("data-k")) : -1;
  };
  area.addEventListener("pointermove", (ev) => {
    const k = kDoEvento(ev);
    if (k >= 0) mostrar(k);
  });
  area.addEventListener("pointerdown", (ev) => {
    const k = kDoEvento(ev);
    if (k >= 0) mostrar(k);
  });
  area.addEventListener("pointerleave", esconder);
  area.addEventListener("focusin", (ev) => {
    if ((ev.target as Element).classList?.contains("ev-svg"))
      mostrar(ativo >= 0 ? ativo : pts.length - 1);
  });
  area.addEventListener("focusout", esconder);
  area.addEventListener("keydown", (ev) => {
    if (!(ev.target as Element).classList?.contains("ev-svg")) return;
    if (ev.key === "ArrowLeft" || ev.key === "ArrowRight") {
      ev.preventDefault();
      const passo = ev.key === "ArrowLeft" ? -1 : 1;
      const base = ativo < 0 ? pts.length - 1 : ativo;
      mostrar(Math.min(pts.length - 1, Math.max(0, base + passo)));
    } else if (ev.key === "Escape") esconder();
  });

  atualizar();
  if (typeof ResizeObserver !== "undefined") {
    let ultima = area.clientWidth;
    new ResizeObserver(() => {
      if (!area.isConnected) return;
      if (Math.abs(area.clientWidth - ultima) > 2) {
        ultima = area.clientWidth;
        desenhar();
      }
    }).observe(area);
  }
}

/** Carrega a série histórica e preenche a seção, se ainda estiver na página. */
export async function preencherEvolucao(
  raiz: HTMLElement,
  dados: Dados,
  codigo: string,
): Promise<void> {
  const el = raiz.querySelector<HTMLElement>(
    `.evolucao-cidade[data-evolucao-codigo="${codigo}"]`,
  );
  const m = dados.municipios[codigo];
  if (!el || !m) return;
  try {
    const [meta, nacional, ufArq]: [
      MetaHistorico,
      NacionalHistorico,
      UfHistorico,
    ] = await Promise.all([
      carregarMetaHistorico(),
      carregarNacionalHistorico(),
      carregarUfHistorico(m.uf),
    ]);
    if (!el.isConnected) return;
    const series = seriesDoMunicipio(ufArq, codigo);
    if (!series) {
      el.innerHTML = `<section class="secao"><h3>${TITULO}</h3><p>Sem dados históricos para este município.</p></section>`;
      el.removeAttribute("aria-busy");
      return;
    }
    montar(el, { dados, codigo, uf: m.uf, meta, nacional, series });
  } catch (erro) {
    console.error(erro);
    if (el.isConnected) {
      el.innerHTML = `<section class="secao"><h3>${TITULO}</h3><p>Não foi possível carregar a série histórica. Tente recarregar a página.</p></section>`;
      el.removeAttribute("aria-busy");
    }
  }
}
