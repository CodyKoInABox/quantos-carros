/**
 * UX compartilhada de Comparar e Rankings: chips populares, placar A×B e
 * atalhos para #/pesquisa. Contas e HTML puros — sem puxar rankings pesados.
 */

import { hashComparar } from "./comparar";
import {
  hashCompararEstados,
  hashCompararMM,
  hashCompararRegioes,
} from "./comparar-mm-rotas";
import { formatarInteiro, formatarPorMil, formatarVariacaoPct } from "./format";
import { esc } from "./html";
import { linkMapa } from "./link-mapa";
import { linkMapaFoco } from "./foco-mapa";
import {
  ESTADO_PESQUISA_PADRAO,
  hashPesquisa,
  type EstadoPesquisa,
  type LocalPesquisa,
} from "./pesquisa";
import {
  ESTADO_PADRAO,
  hashRankingMunicipios,
  type EstadoRankingMunicipios,
} from "./ranking-municipios-estado";

// ---------- pares populares (códigos / slugs reais) ----------

/** Pares de municípios (IBGE) para chips de 1 clique. */
export const PARES_COMPARAR_MUNICIPIOS: readonly {
  codigos: readonly [string, string];
  rotulo: string;
}[] = [
  { codigos: ["3550308", "3304557"], rotulo: "São Paulo × Rio de Janeiro" },
  { codigos: ["4106902", "4314902"], rotulo: "Curitiba × Porto Alegre" },
  { codigos: ["3106200", "2927408"], rotulo: "Belo Horizonte × Salvador" },
  { codigos: ["5300108", "5208707"], rotulo: "Brasília × Goiânia" },
  { codigos: ["4205407", "3205309"], rotulo: "Florianópolis × Vitória" },
];

/** Pares de UFs para chips de 1 clique. */
export const PARES_COMPARAR_ESTADOS: readonly {
  itens: readonly [string, string];
  rotulo: string;
}[] = [
  { itens: ["SP", "MG"], rotulo: "SP × MG" },
  { itens: ["RJ", "BA"], rotulo: "RJ × BA" },
  { itens: ["PR", "RS"], rotulo: "PR × RS" },
  { itens: ["SC", "CE"], rotulo: "SC × CE" },
];

/** Pares de regiões (slugs) para chips de 1 clique. */
export const PARES_COMPARAR_REGIOES: readonly {
  itens: readonly [string, string];
  rotulo: string;
}[] = [
  { itens: ["sudeste", "sul"], rotulo: "Sudeste × Sul" },
  { itens: ["nordeste", "centro-oeste"], rotulo: "Nordeste × Centro-Oeste" },
  { itens: ["norte", "centro-oeste"], rotulo: "Norte × Centro-Oeste" },
];

/**
 * Pares de marcas. `comModelo` marca duelos de carros exclusivos
 * (`?com_modelo=1`). Motos (Honda × Yamaha) ficam sem o flag.
 * Nunca inclui "Sem modelo informado".
 */
export const PARES_COMPARAR_MARCAS: readonly {
  itens: readonly [string, string];
  rotulo: string;
  comModelo: boolean;
}[] = [
  {
    itens: ["volkswagen", "fiat"],
    rotulo: "Volkswagen × Fiat",
    comModelo: false,
  },
  {
    itens: ["ferrari", "porsche"],
    rotulo: "Ferrari × Porsche",
    comModelo: true,
  },
  { itens: ["honda", "yamaha"], rotulo: "Honda × Yamaha", comModelo: false },
];

/** Modelos populares (slugs marca/modelo verificados no índice). */
export const PARES_COMPARAR_MODELOS: readonly {
  itens: readonly [string, string];
  rotulo: string;
}[] = [
  {
    itens: ["volkswagen/gol", "fiat/uno"],
    rotulo: "Volkswagen Gol × Fiat Uno",
  },
  {
    itens: ["toyota/corolla", "honda/civic"],
    rotulo: "Toyota Corolla × Honda Civic",
  },
  {
    itens: ["honda/cg", "yamaha/factor"],
    rotulo: "Honda CG × Yamaha Factor",
  },
];

// ---------- placar A × B ----------

export type LiderPlacar = "a" | "b" | "empate" | "indisponivel";

export interface LinhaPlacar {
  id: string;
  rotulo: string;
  valorA: number | null;
  valorB: number | null;
  textoA: string;
  textoB: string;
  diffAbs: number | null;
  diffPct: number | null;
  lider: LiderPlacar;
}

export interface LadoPlacarTerritorial {
  nome: string;
  total: number | null;
  porMil: number | null;
  automoveis: number | null;
  motocicletas: number | null;
}

export interface LadoPlacarMM {
  nome: string;
  total: number | null;
  municipios: number | null;
  /** Sigla da UF líder. */
  ufLider: string | null;
  ufLiderNome?: string | null;
  /** Quantidade na UF líder (para decidir o placar). */
  ufLiderQtd: number | null;
}

/**
 * Diferença absoluta e percentual (em relação ao menor valor positivo).
 * Empate quando valores finitos iguais; divisão por zero → `diffPct` null.
 */
export function calcularLinhaPlacar(
  id: string,
  rotulo: string,
  valorA: number | null | undefined,
  valorB: number | null | undefined,
  formatar: (v: number) => string = formatarInteiro,
): LinhaPlacar {
  const a =
    valorA === null || valorA === undefined || !Number.isFinite(valorA)
      ? null
      : valorA;
  const b =
    valorB === null || valorB === undefined || !Number.isFinite(valorB)
      ? null
      : valorB;
  const textoA = a === null ? "–" : formatar(a);
  const textoB = b === null ? "–" : formatar(b);
  if (a === null || b === null) {
    return {
      id,
      rotulo,
      valorA: a,
      valorB: b,
      textoA,
      textoB,
      diffAbs: null,
      diffPct: null,
      lider: "indisponivel",
    };
  }
  const diffAbs = Math.abs(a - b);
  const base = Math.min(a, b);
  const diffPct = base > 0 ? (diffAbs / base) * 100 : null;
  let lider: LiderPlacar;
  if (a === b) lider = "empate";
  else if (a > b) lider = "a";
  else lider = "b";
  return {
    id,
    rotulo,
    valorA: a,
    valorB: b,
    textoA,
    textoB,
    diffAbs,
    diffPct,
    lider,
  };
}

/** Indicadores territoriais do placar (municípios / estados / regiões). */
export function calcularPlacarTerritorial(
  a: LadoPlacarTerritorial,
  b: LadoPlacarTerritorial,
): LinhaPlacar[] {
  return [
    calcularLinhaPlacar("frota", "Frota total", a.total, b.total),
    calcularLinhaPlacar(
      "por-mil",
      "Veículos por 1.000 hab.",
      a.porMil,
      b.porMil,
      formatarPorMil,
    ),
    calcularLinhaPlacar("automoveis", "Automóveis", a.automoveis, b.automoveis),
    calcularLinhaPlacar(
      "motocicletas",
      "Motocicletas",
      a.motocicletas,
      b.motocicletas,
    ),
  ];
}

/** Indicadores do duelo de marcas/modelos. */
export function calcularPlacarMM(
  a: LadoPlacarMM,
  b: LadoPlacarMM,
): LinhaPlacar[] {
  const frota = calcularLinhaPlacar("frota", "Frota total", a.total, b.total);
  const cidades = calcularLinhaPlacar(
    "cidades",
    "Cidades atendidas",
    a.municipios,
    b.municipios,
  );
  const uf = calcularLinhaPlacar(
    "uf-lider",
    "UF líder",
    a.ufLiderQtd,
    b.ufLiderQtd,
  );
  const rotuloUf = (lado: LadoPlacarMM) => {
    if (!lado.ufLider) return "–";
    const nome = lado.ufLiderNome?.trim();
    return nome ? `${nome} (${lado.ufLider})` : lado.ufLider;
  };
  return [
    frota,
    cidades,
    {
      ...uf,
      textoA: rotuloUf(a),
      textoB: rotuloUf(b),
    },
  ];
}

/** Texto da diferença (absoluta + %); vazio em indisponível. */
export function textoDiffPlacar(linha: LinhaPlacar): string {
  if (linha.lider === "empate") return "Empate";
  if (linha.lider === "indisponivel" || linha.diffAbs === null) return "";
  if (linha.id === "por-mil") {
    const absMil = formatarPorMil(linha.diffAbs);
    const pct =
      linha.diffPct === null ? "" : ` (${formatarVariacaoPct(linha.diffPct)})`;
    return `+${absMil}${pct}`;
  }
  const abs = formatarInteiro(linha.diffAbs);
  const pct =
    linha.diffPct === null ? "" : ` (${formatarVariacaoPct(linha.diffPct)})`;
  return `+${abs}${pct}`;
}

/**
 * Card "Placar da comparação" com A × B, líderes e botão Inverter A ↔ B.
 * `dataInverter` é o atributo data-* do botão (ex.: `data-cmp-inverter-ordem-mun`).
 */
export function htmlPlacarComparacao(
  nomeA: string,
  nomeB: string,
  linhas: readonly LinhaPlacar[],
  dataInverter: string,
  hrefPesquisa: string,
): string {
  const attr = dataInverter.trim();
  const botaoInverter = /^data-[a-z0-9-]+$/i.test(attr)
    ? `<button type="button" class="mun-acao cmp-placar-inverter" ${attr} data-inverter-ordem ` +
      `title="Inverter A e B" aria-label="Inverter A e B">Inverter A ↔ B</button>`
    : "";
  const cards = linhas
    .map((l) => {
      const diff = textoDiffPlacar(l);
      const classeA =
        l.lider === "a"
          ? " cmp-placar-lider"
          : l.lider === "empate"
            ? " cmp-placar-empate"
            : "";
      const classeB =
        l.lider === "b"
          ? " cmp-placar-lider"
          : l.lider === "empate"
            ? " cmp-placar-empate"
            : "";
      const aria =
        l.lider === "a"
          ? `${l.rotulo}: ${nomeA} lidera`
          : l.lider === "b"
            ? `${l.rotulo}: ${nomeB} lidera`
            : l.lider === "empate"
              ? `${l.rotulo}: empate`
              : l.rotulo;
      return (
        `<li class="cmp-placar-linha" data-placar-id="${esc(l.id)}">` +
        `<span class="cmp-placar-rotulo">${esc(l.rotulo)}</span>` +
        `<span class="cmp-placar-valores" aria-label="${esc(aria)}">` +
        `<span class="cmp-placar-a${classeA}">${esc(l.textoA)}</span>` +
        `<span class="cmp-placar-vs" aria-hidden="true">×</span>` +
        `<span class="cmp-placar-b${classeB}">${esc(l.textoB)}</span>` +
        `</span>` +
        (diff
          ? `<span class="cmp-placar-diff">${esc(diff)}</span>`
          : `<span class="cmp-placar-diff cmp-placar-diff-vazia">–</span>`) +
        `</li>`
      );
    })
    .join("");
  return (
    `<section class="cmp-placar" aria-label="Placar da comparação">` +
    `<div class="cmp-placar-cabecalho">` +
    `<h3 class="cmp-placar-titulo">Placar da comparação</h3>` +
    `<p class="cmp-placar-duelo"><span class="cmp-placar-lado-a">${esc(nomeA)}</span>` +
    `<span class="cmp-placar-vs" aria-hidden="true">×</span>` +
    `<span class="cmp-placar-lado-b">${esc(nomeB)}</span></p>` +
    `</div>` +
    `<ul class="cmp-placar-lista">${cards}</ul>` +
    `<div class="mun-acoes-rapidas cmp-placar-acoes" role="group" aria-label="Ações do placar">` +
    botaoInverter +
    `<a class="mun-acao mun-acao-destaque" href="${esc(hrefPesquisa)}">Abrir na Pesquisa</a>` +
    `</div></section>`
  );
}

/** Faixa de chips de comparações populares. */
export function htmlChipsComparar(
  titulo: string,
  chips: readonly { href: string; rotulo: string }[],
): string {
  if (!chips.length) return "";
  const itens = chips
    .map(
      (c) =>
        `<li><a class="cmp-exemplo preset-chip" href="${esc(c.href)}">${esc(c.rotulo)}</a></li>`,
    )
    .join("");
  return (
    `<div class="cmp-exemplos cmp-populares rm-presets" role="group" aria-label="${esc(titulo)}">` +
    `<span>${esc(titulo)}</span><ul>${itens}</ul></div>`
  );
}

export function chipsMunicipiosPopulares(
  existe?: (codigo: string) => boolean,
): { href: string; rotulo: string }[] {
  return PARES_COMPARAR_MUNICIPIOS.filter(
    (p) => !existe || (existe(p.codigos[0]) && existe(p.codigos[1])),
  ).map((p) => ({
    href: hashComparar([...p.codigos]),
    rotulo: p.rotulo,
  }));
}

export function chipsEstadosPopulares(
  existe?: (uf: string) => boolean,
): { href: string; rotulo: string }[] {
  return PARES_COMPARAR_ESTADOS.filter(
    (p) => !existe || (existe(p.itens[0]) && existe(p.itens[1])),
  ).map((p) => ({
    href: hashCompararEstados([...p.itens]),
    rotulo: p.rotulo,
  }));
}

export function chipsRegioesPopulares(): { href: string; rotulo: string }[] {
  return PARES_COMPARAR_REGIOES.map((p) => ({
    href: hashCompararRegioes([...p.itens]),
    rotulo: p.rotulo,
  }));
}

export function chipsMarcasPopulares(
  existe?: (slug: string) => boolean,
): { href: string; rotulo: string }[] {
  return PARES_COMPARAR_MARCAS.filter(
    (p) => !existe || (existe(p.itens[0]) && existe(p.itens[1])),
  ).map((p) => ({
    href: hashCompararMM("marcas", [...p.itens], { comModelo: p.comModelo }),
    rotulo: p.rotulo,
  }));
}

export function chipsModelosPopulares(
  existe?: (chave: string) => boolean,
): { href: string; rotulo: string }[] {
  return PARES_COMPARAR_MODELOS.filter(
    (p) => !existe || (existe(p.itens[0]) && existe(p.itens[1])),
  ).map((p) => ({
    href: hashCompararMM("modelos", [...p.itens]),
    rotulo: p.rotulo,
  }));
}

/** Link `#/pesquisa` a partir de um local territorial. */
export function hashPesquisaComparar(local: LocalPesquisa): string {
  return hashPesquisa({ ...ESTADO_PESQUISA_PADRAO, local });
}

/**
 * Pesquisa a partir da comparação: com ≥1 município abre no primeiro;
 * sem seleção, Brasil.
 */
export function hashPesquisaDaComparacaoMunicipios(
  codigos: readonly string[],
): string {
  if (codigos.length >= 1 && /^\d{7}$/.test(codigos[0]!))
    return hashPesquisaComparar({ tipo: "municipio", codigo: codigos[0]! });
  return hashPesquisaComparar({ tipo: "brasil" });
}

export function hashPesquisaDaComparacaoEstados(
  ufs: readonly string[],
): string {
  if (ufs.length >= 1)
    return hashPesquisaComparar({ tipo: "uf", uf: ufs[0]!.toUpperCase() });
  return hashPesquisaComparar({ tipo: "brasil" });
}

export function hashPesquisaDaComparacaoRegioes(
  slugs: readonly string[],
): string {
  if (slugs.length >= 1)
    return hashPesquisaComparar({ tipo: "regiao", slug: slugs[0]! });
  return hashPesquisaComparar({ tipo: "brasil" });
}

export function hashPesquisaDaComparacaoMM(
  aba: "marcas" | "modelos",
  itens: readonly string[],
  comModelo = false,
): string {
  const primeiro = itens[0];
  if (!primeiro) return hashPesquisaComparar({ tipo: "brasil" });
  if (aba === "marcas") {
    return hashPesquisa({
      ...ESTADO_PESQUISA_PADRAO,
      marca: primeiro,
      comModelo,
    });
  }
  const [marca, modelo] = primeiro.split("/");
  if (!marca || !modelo) return hashPesquisaComparar({ tipo: "brasil" });
  return hashPesquisa({
    ...ESTADO_PESQUISA_PADRAO,
    marca,
    modelo,
  });
}

// ---------- rankings: atalhos populares ----------

export type AtalhoRanking =
  | {
      id: string;
      rotulo: string;
      destino: "ranking-municipios";
      estado: Partial<EstadoRankingMunicipios>;
    }
  | {
      id: string;
      rotulo: string;
      destino: "pesquisa";
      pesquisa: Partial<EstadoPesquisa>;
    };

/**
 * Chips de rankings / recortes populares.
 * Dimensões (potência, coleção, cor) abrem `#/pesquisa` com slugs de
 * `public/data/dim/meta.json`.
 */
export const ATALHOS_RANKING_POPULARES: readonly AtalhoRanking[] = [
  {
    id: "frota-total",
    rotulo: "Maior frota",
    destino: "ranking-municipios",
    estado: { indicador: "total", tipo: "TOTAL", pop: 0 },
  },
  {
    id: "carros-por-mil",
    rotulo: "Mais carros / 1.000 hab.",
    destino: "ranking-municipios",
    estado: {
      indicador: "automoveis-por-mil",
      tipo: "TOTAL",
      pop: 10_000,
    },
  },
  {
    id: "motocicletas",
    rotulo: "Mais motocicletas",
    destino: "ranking-municipios",
    estado: { indicador: "total", tipo: "MOTOCICLETA", pop: 0 },
  },
  {
    id: "eletricos",
    rotulo: "Mais elétricos",
    destino: "ranking-municipios",
    estado: { indicador: "eletricos", tipo: "TOTAL", pop: 10_000 },
  },
  {
    id: "acima-500",
    rotulo: "Mais acima de 500 cv",
    destino: "pesquisa",
    pesquisa: { potencia: "acima-500" },
  },
  {
    id: "colecao",
    rotulo: "Mais veículos de coleção",
    destino: "pesquisa",
    pesquisa: { especie: "colecao" },
  },
  {
    id: "vermelhos",
    rotulo: "Mais carros vermelhos",
    destino: "pesquisa",
    pesquisa: { cor: "vermelha", tipo: "AUTOMOVEL" },
  },
];

/** Href de um atalho, preservando UF/região do ranking atual quando aplicável. */
export function hrefAtalhoRanking(
  atalho: AtalhoRanking,
  base: Pick<EstadoRankingMunicipios, "uf" | "regiao"> = {
    uf: null,
    regiao: null,
  },
): string {
  if (atalho.destino === "pesquisa") {
    const local: LocalPesquisa = base.uf
      ? { tipo: "uf", uf: base.uf }
      : base.regiao
        ? { tipo: "regiao", slug: base.regiao }
        : { tipo: "brasil" };
    return hashPesquisa({
      ...ESTADO_PESQUISA_PADRAO,
      local,
      ...atalho.pesquisa,
    });
  }
  return hashRankingMunicipios({
    ...ESTADO_PADRAO,
    uf: base.uf,
    regiao: base.regiao,
    ...atalho.estado,
  });
}

export function htmlChipsRankingPopulares(
  base: Pick<EstadoRankingMunicipios, "uf" | "regiao"> = {
    uf: null,
    regiao: null,
  },
  ativoId: string | null = null,
): string {
  const chips = ATALHOS_RANKING_POPULARES.map((a) => {
    const href = hrefAtalhoRanking(a, base);
    const ligado = a.id === ativoId;
    return (
      `<a class="preset-chip${ligado ? " ativo" : ""}" href="${esc(href)}"` +
      (ligado ? ' aria-current="true"' : ' aria-current="false"') +
      `>${esc(a.rotulo)}</a>`
    );
  }).join("");
  return (
    `<div class="rm-presets rm-populares" role="group" aria-label="Rankings populares">` +
    chips +
    `</div>`
  );
}

/** Id do atalho de ranking que casa com o estado atual (só destino ranking). */
export function atalhoRankingAtivo(e: EstadoRankingMunicipios): string | null {
  for (const a of ATALHOS_RANKING_POPULARES) {
    if (a.destino !== "ranking-municipios") continue;
    const alvo = {
      ...ESTADO_PADRAO,
      ...a.estado,
    };
    if (
      e.indicador === alvo.indicador &&
      e.tipo === alvo.tipo &&
      (a.estado.pop === undefined || e.pop === (a.estado.pop ?? 0))
    ) {
      return a.id;
    }
  }
  return null;
}

/** `#/pesquisa` espelhando o recorte geográfico do ranking. */
export function hashPesquisaDoRankingMunicipios(
  e: Pick<EstadoRankingMunicipios, "uf" | "regiao">,
): string {
  const local: LocalPesquisa = e.uf
    ? { tipo: "uf", uf: e.uf }
    : e.regiao
      ? { tipo: "regiao", slug: e.regiao }
      : { tipo: "brasil" };
  return hashPesquisa({ ...ESTADO_PESQUISA_PADRAO, local });
}

export function hashPesquisaDoRankingEstados(regiao: string | null): string {
  const local: LocalPesquisa = regiao
    ? { tipo: "regiao", slug: regiao }
    : { tipo: "brasil" };
  return hashPesquisa({ ...ESTADO_PESQUISA_PADRAO, local });
}

/** Bloco de ações rápidas (pesquisa + mapa) — hrefs já resolvidos pela página. */
export function htmlAcoesRapidasRanking(
  hrefPesquisa: string,
  hrefMapa: string,
): string {
  return (
    `<div class="mun-acoes-rapidas rm-acoes-rapidas" role="group" aria-label="Ações rápidas">` +
    `<a class="mun-acao mun-acao-destaque" href="${esc(hrefPesquisa)}">Abrir recorte na Pesquisa</a>` +
    `<a class="mun-acao rm-ver-mapa" href="${esc(hrefMapa)}">Ver no mapa</a>` +
    `</div>`
  );
}

export function htmlAcoesRapidasRankingResumo(uf: string | null): string {
  const pesquisa = uf
    ? hashPesquisa({
        ...ESTADO_PESQUISA_PADRAO,
        local: { tipo: "uf", uf: uf.toUpperCase() },
      })
    : hashPesquisa({ ...ESTADO_PESQUISA_PADRAO });
  const mapa = uf
    ? linkMapaFoco({ tipo: "uf", uf: uf.toUpperCase() })
    : linkMapa();
  return htmlAcoesRapidasRanking(pesquisa, mapa);
}

/**
 * Href de atalho para `#/ranking/estados` (montagem leve, sem importar
 * ranking-estados.ts). Só escreve tipo/indicador/região.
 */
export function hrefAtalhoRankingEstadosLeve(
  atalho: AtalhoRanking,
  regiao: string | null = null,
): string {
  if (atalho.destino === "pesquisa") {
    return hashPesquisa({
      ...ESTADO_PESQUISA_PADRAO,
      local: regiao ? { tipo: "regiao", slug: regiao } : { tipo: "brasil" },
      ...atalho.pesquisa,
    });
  }
  const p = new URLSearchParams();
  const tipo = atalho.estado.tipo ?? "TOTAL";
  const indicador = atalho.estado.indicador ?? "total";
  if (tipo !== "TOTAL") p.set("tipo", tipo.toLowerCase().replace(/\s+/g, "-"));
  if (indicador !== "total") p.set("indicador", indicador);
  if (regiao) p.set("regiao", regiao);
  const qs = p.toString().replace(/\+/g, "%20");
  return "#/ranking/estados" + (qs ? "?" + qs : "");
}

export function htmlChipsRankingEstadosPopulares(
  regiao: string | null = null,
  ativoId: string | null = null,
): string {
  const chips = ATALHOS_RANKING_POPULARES.map((a) => {
    const href = hrefAtalhoRankingEstadosLeve(a, regiao);
    const ligado = a.id === ativoId;
    return (
      `<a class="preset-chip${ligado ? " ativo" : ""}" href="${esc(href)}"` +
      (ligado ? ' aria-current="true"' : ' aria-current="false"') +
      `>${esc(a.rotulo)}</a>`
    );
  }).join("");
  return (
    `<div class="rm-presets rm-populares" role="group" aria-label="Rankings populares">` +
    chips +
    `</div>`
  );
}

/** Quantidade de uma coluna SENATRAN na linha do município. */
export function qtdColunaFrota(
  colunas: readonly string[],
  linha: readonly number[] | undefined,
  coluna: string,
): number | null {
  if (!linha) return null;
  const i = colunas.indexOf(coluna);
  if (i < 0) return null;
  return linha[i] ?? 0;
}
