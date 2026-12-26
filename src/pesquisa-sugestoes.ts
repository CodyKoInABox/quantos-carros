/**
 * Sugestões de autocomplete da busca rápida em `#/pesquisa`.
 * Prévia interpretada + autocompletar cidades/UFs/regiões/marcas/dimensões.
 */

import "./pesquisa-ux-moderno.css";
import "./pesquisa-descoberta-moderno.css";
import "./autocomplete-busca-moderno.css";
import { normalizar } from "./busca";
import { esc } from "./html";
import {
  catalogoPadraoParser,
  filtrosParserTemConteudo,
  parsearBuscaRapida,
  type CatalogoParser,
  type FaixaAnoParser,
  type FiltrosParser,
} from "./pesquisa-parser";

const MAX_SUGESTOES = 8;
const MAX_COMPLETAR = 6;

/** Marcas genéricas que nunca devem aparecer nas sugestões. */
const MARCAS_BLOQUEADAS = new Set([
  "sem-modelo-informado",
  "sem-informacao",
  "sem-modelo",
]);

const RE_SEM_MODELO = /sem modelo informado/i;

export type TipoSugestaoPesquisa = "aplicar" | "completar";

export interface SugestaoPesquisa {
  id: string;
  tipo: TipoSugestaoPesquisa;
  /** Texto exibido no listbox. */
  rotulo: string;
  /** Filtros a aplicar ao escolher (completar também pode carregar filtros). */
  filtros: FiltrosParser;
  /** Texto sugerido para a caixa (só em completar). */
  texto?: string;
}

export interface CtxRotulosSugestao {
  tipos?: readonly { coluna: string; rotulo: string }[];
  ufs?: Record<string, string>;
  municipios?: Record<string, { nome: string; uf: string }>;
  /** Rótulos oficiais dim/meta (slug → rótulo). */
  rotulosDim?: {
    cor?: Record<string, string>;
    combustivel?: Record<string, string>;
    potencia?: Record<string, string>;
    especie?: Record<string, string>;
    eixos?: Record<string, string>;
    restricao?: Record<string, string>;
  };
  /**
   * Quando `true` (`?com_modelo=1`), reforça a exclusão de
   * “Sem modelo informado” nas sugestões.
   */
  comModelo?: boolean;
}

function rotuloAno(v: number | FaixaAnoParser): string {
  if (typeof v === "number") return String(v);
  return v.de === v.ate ? String(v.de) : `${v.de}–${v.ate}`;
}

function rotuloTipo(coluna: string, ctx: CtxRotulosSugestao): string {
  return ctx.tipos?.find((t) => t.coluna === coluna)?.rotulo ?? coluna;
}

function rotuloLocal(
  local: NonNullable<FiltrosParser["local"]>,
  ctx: CtxRotulosSugestao,
): string {
  if (local.tipo === "brasil") return "Brasil";
  if (local.tipo === "regiao") {
    const nomes: Record<string, string> = {
      norte: "Norte",
      nordeste: "Nordeste",
      sudeste: "Sudeste",
      sul: "Sul",
      "centro-oeste": "Centro-Oeste",
    };
    return nomes[local.valor] ?? local.valor;
  }
  if (local.tipo === "uf") {
    const nome = ctx.ufs?.[local.valor];
    return nome ? `${nome} (${local.valor})` : local.valor;
  }
  const m = ctx.municipios?.[local.valor];
  return m ? `${m.nome} (${m.uf})` : local.valor;
}

function rotuloDim(
  dim: keyof NonNullable<CtxRotulosSugestao["rotulosDim"]>,
  slug: string,
  ctx: CtxRotulosSugestao,
  fallbackPrefix: string,
): string {
  const rotulo = ctx.rotulosDim?.[dim]?.[slug];
  return rotulo ? `${fallbackPrefix}: ${rotulo}` : `${fallbackPrefix}: ${slug}`;
}

/**
 * Prévia legível dos filtros reconhecidos
 * (ex.: "Automóveis · Cor: Vermelha · Curitiba (PR)").
 */
export function rotuloFiltrosParser(
  f: FiltrosParser,
  ctx: CtxRotulosSugestao = {},
): string {
  const partes: string[] = [];
  // Exclusivos primeiro: deixa claro o recorte (carros ≠ motos) na prévia.
  if (f.exclusivos === "motos") partes.push("Motos exclusivas");
  else if (f.exclusivos === "carros") partes.push("Carros exclusivos");
  if (f.tipo) partes.push(rotuloTipo(f.tipo, ctx));
  if (f.marca) {
    const nomeMarca = f.marca
      .split("-")
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join("-");
    if (f.modelo) {
      const nomeModelo = f.modelo
        .split("-")
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join("-");
      partes.push(nomeMarca + " " + nomeModelo);
    } else {
      partes.push(nomeMarca);
    }
  } else if (f.modelo) {
    const nomeModelo = f.modelo
      .split("-")
      .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
      .join("-");
    partes.push(nomeModelo);
  }
  if (f.cor) partes.push(rotuloDim("cor", f.cor, ctx, "Cor"));
  if (f.combustivel)
    partes.push(rotuloDim("combustivel", f.combustivel, ctx, "Combustível"));
  if (f.anoFab !== undefined) partes.push("Ano: " + rotuloAno(f.anoFab));
  if (f.anoMod !== undefined) partes.push("Ano modelo: " + rotuloAno(f.anoMod));
  if (f.potencia)
    partes.push(rotuloDim("potencia", f.potencia, ctx, "Potência"));
  if (f.especie) partes.push(rotuloDim("especie", f.especie, ctx, "Espécie"));
  if (f.eixos) partes.push(rotuloDim("eixos", f.eixos, ctx, "Eixos"));
  if (f.restricao)
    partes.push(rotuloDim("restricao", f.restricao, ctx, "Restrição"));
  if (f.local) partes.push(rotuloLocal(f.local, ctx));
  return partes.join(" · ");
}

function ultimoTermo(texto: string): string {
  const n = normalizar(texto);
  if (!n) return "";
  const parts = n.split(" ").filter(Boolean);
  return parts[parts.length - 1] ?? "";
}

function prefixoSemUltimo(texto: string): string {
  const bruto = texto.trimEnd();
  const i = bruto.lastIndexOf(" ");
  return i < 0 ? "" : bruto.slice(0, i + 1);
}

function casaPrefixo(termo: string, candidatos: readonly string[]): boolean {
  if (!termo || termo.length < 1) return false;
  return candidatos.some(
    (c) => c === termo || c.startsWith(termo) || termo.startsWith(c),
  );
}

function entradasQueCasam(
  catalogo: ReadonlyMap<string, readonly string[]>,
  termo: string,
  limite: number,
): { slug: string; sinonimo: string }[] {
  if (!termo) return [];
  const out: { slug: string; sinonimo: string; nota: number }[] = [];
  for (const [slug, sins] of catalogo) {
    if (MARCAS_BLOQUEADAS.has(slug) || slug.includes("sem-modelo")) continue;
    let melhor: string | null = null;
    let nota = 9;
    const todos = [slug, ...sins];
    for (const s of todos) {
      if (!s) continue;
      if (s === termo) {
        melhor = s;
        nota = 0;
        break;
      }
      if (s.startsWith(termo) && nota > 1) {
        melhor = s;
        nota = 1;
      } else if (s.includes(termo) && nota > 2) {
        melhor = s;
        nota = 2;
      }
    }
    if (melhor !== null) out.push({ slug, sinonimo: melhor, nota });
  }
  out.sort(
    (a, b) => a.nota - b.nota || a.sinonimo.localeCompare(b.sinonimo, "pt-BR"),
  );
  return out.slice(0, limite).map(({ slug, sinonimo }) => ({ slug, sinonimo }));
}

function completarTexto(textoAtual: string, complemento: string): string {
  const pref = prefixoSemUltimo(textoAtual);
  return (pref + complemento).replace(/\s+/g, " ").trim();
}

/**
 * Gera até {@link MAX_SUGESTOES} sugestões para a caixa de busca rápida.
 * Inclui prévia "Aplicar: …" quando há filtros reconhecidos e
 * autocompletar do último termo (cidade, UF, região, marca, dimensões).
 */
export function gerarSugestoesPesquisa(
  texto: string,
  catalogo: CatalogoParser = catalogoPadraoParser(),
  ctx: CtxRotulosSugestao = {},
  limite = MAX_SUGESTOES,
): SugestaoPesquisa[] {
  const q = texto.trim();
  if (!q) return [];

  const out: SugestaoPesquisa[] = [];
  const filtros = parsearBuscaRapida(q, catalogo);

  if (filtrosParserTemConteudo(filtros)) {
    const prev = rotuloFiltrosParser(filtros, ctx);
    if (prev) {
      out.push({
        id: "aplicar",
        tipo: "aplicar",
        rotulo: "Aplicar: " + prev,
        filtros,
      });
    }
  }

  const termo = ultimoTermo(q);
  if (termo.length < 1) return out.slice(0, limite);

  const restam = Math.max(0, Math.min(MAX_COMPLETAR, limite - out.length));
  if (restam === 0) return out.slice(0, limite);

  type Cand = {
    id: string;
    rotulo: string;
    filtros: FiltrosParser;
    texto: string;
    nota: number;
  };
  const cands: Cand[] = [];

  const addCat = (
    mapa: ReadonlyMap<string, readonly string[]>,
    montar: (slug: string) => {
      rotulo: string;
      filtros: FiltrosParser;
      texto: string;
    },
    prefixoId: string,
  ) => {
    for (const { slug, sinonimo } of entradasQueCasam(mapa, termo, restam)) {
      // Evitar repetir o que o parser já consumiu por completo.
      if (casaPrefixo(termo, [sinonimo]) && sinonimo === termo) {
        const ja =
          (prefixoId === "cor" && filtros.cor === slug) ||
          (prefixoId === "comb" && filtros.combustivel === slug) ||
          (prefixoId === "tipo" && filtros.tipo === slug) ||
          (prefixoId === "marca" && filtros.marca === slug) ||
          (prefixoId === "modelo" &&
            filtros.modelo === slug.slice(slug.indexOf("/") + 1) &&
            filtros.marca === slug.slice(0, slug.indexOf("/"))) ||
          (prefixoId === "uf" &&
            filtros.local?.tipo === "uf" &&
            filtros.local.valor === slug) ||
          (prefixoId === "reg" &&
            filtros.local?.tipo === "regiao" &&
            filtros.local.valor === slug) ||
          (prefixoId === "mun" &&
            filtros.local?.tipo === "municipio" &&
            filtros.local.valor === slug) ||
          (prefixoId === "rest" && filtros.restricao === slug) ||
          (prefixoId === "esp" && filtros.especie === slug) ||
          (prefixoId === "pot" && filtros.potencia === slug);
        if (ja) continue;
      }
      const m = montar(slug);
      if (!m.rotulo) continue;
      cands.push({
        id: `${prefixoId}:${slug}`,
        rotulo: m.rotulo,
        filtros: m.filtros,
        texto: m.texto,
        nota: sinonimo === termo ? 0 : sinonimo.startsWith(termo) ? 1 : 2,
      });
    }
  };

  addCat(
    catalogo.municipios,
    (slug) => {
      const m = ctx.municipios?.[slug];
      const nome = m ? `${m.nome} (${m.uf})` : slug;
      return {
        rotulo: "Cidade: " + nome,
        filtros: {
          resto: [],
          local: { tipo: "municipio", valor: slug },
        },
        texto: completarTexto(q, m?.nome ?? slug),
      };
    },
    "mun",
  );

  addCat(
    catalogo.ufs,
    (slug) => {
      const nome = ctx.ufs?.[slug] ?? slug;
      return {
        rotulo: "UF: " + nome + " (" + slug + ")",
        filtros: { resto: [], local: { tipo: "uf", valor: slug } },
        texto: completarTexto(q, slug),
      };
    },
    "uf",
  );

  addCat(
    catalogo.regioes,
    (slug) => {
      const nomes: Record<string, string> = {
        norte: "Norte",
        nordeste: "Nordeste",
        sudeste: "Sudeste",
        sul: "Sul",
        "centro-oeste": "Centro-Oeste",
      };
      const nome = nomes[slug] ?? slug;
      return {
        rotulo: "Região: " + nome,
        filtros: { resto: [], local: { tipo: "regiao", valor: slug } },
        texto: completarTexto(q, nome),
      };
    },
    "reg",
  );

  addCat(
    catalogo.marcas,
    (slug) => {
      const rotuloMarca = slug
        .split("-")
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join("-");
      return {
        rotulo: "Marca: " + rotuloMarca,
        filtros: { resto: [], marca: slug },
        texto: completarTexto(q, rotuloMarca),
      };
    },
    "marca",
  );

  addCat(
    catalogo.modelos,
    (chave) => {
      const barra = chave.indexOf("/");
      const marcaSlug = barra > 0 ? chave.slice(0, barra) : "";
      const modeloSlug = barra > 0 ? chave.slice(barra + 1) : chave;
      if (
        /sem-modelo|sem-informacao/i.test(chave) ||
        /sem modelo informado/i.test(modeloSlug)
      ) {
        return {
          rotulo: "",
          filtros: { resto: [] },
          texto: q,
        };
      }
      const rotuloModelo = modeloSlug
        .split("-")
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join("-");
      const rotuloMarca = marcaSlug
        .split("-")
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join("-");
      return {
        rotulo: "Modelo: " + rotuloMarca + " " + rotuloModelo,
        filtros: {
          resto: [],
          marca: marcaSlug || undefined,
          modelo: modeloSlug,
        },
        texto: completarTexto(q, rotuloModelo),
      };
    },
    "modelo",
  );

  addCat(
    catalogo.cores,
    (slug) => ({
      rotulo: rotuloDim("cor", slug, ctx, "Cor"),
      filtros: { resto: [], cor: slug },
      texto: completarTexto(q, ctx.rotulosDim?.cor?.[slug] ?? slug),
    }),
    "cor",
  );

  addCat(
    catalogo.combustiveis,
    (slug) => ({
      rotulo: rotuloDim("combustivel", slug, ctx, "Combustível"),
      filtros: { resto: [], combustivel: slug },
      texto: completarTexto(q, ctx.rotulosDim?.combustivel?.[slug] ?? slug),
    }),
    "comb",
  );

  addCat(
    catalogo.tipos,
    (slug) => ({
      rotulo: "Tipo: " + rotuloTipo(slug, ctx),
      filtros: { resto: [], tipo: slug },
      texto: completarTexto(q, rotuloTipo(slug, ctx)),
    }),
    "tipo",
  );

  addCat(
    catalogo.restricoes,
    (slug) => ({
      rotulo: rotuloDim("restricao", slug, ctx, "Restrição"),
      filtros: { resto: [], restricao: slug },
      texto: completarTexto(q, ctx.rotulosDim?.restricao?.[slug] ?? slug),
    }),
    "rest",
  );

  addCat(
    catalogo.especies,
    (slug) => ({
      rotulo: rotuloDim("especie", slug, ctx, "Espécie"),
      filtros: { resto: [], especie: slug },
      texto: completarTexto(q, ctx.rotulosDim?.especie?.[slug] ?? slug),
    }),
    "esp",
  );

  addCat(
    catalogo.potencias,
    (slug) => ({
      rotulo: rotuloDim("potencia", slug, ctx, "Potência"),
      filtros: { resto: [], potencia: slug },
      texto: completarTexto(q, ctx.rotulosDim?.potencia?.[slug] ?? slug),
    }),
    "pot",
  );

  cands.sort(
    (a, b) => a.nota - b.nota || a.rotulo.localeCompare(b.rotulo, "pt-BR"),
  );

  const vistos = new Set(out.map((s) => s.id));
  for (const c of cands) {
    if (out.length >= limite) break;
    if (vistos.has(c.id)) continue;
    // Nunca sugerir "Sem modelo informado" (também com ?com_modelo=1).
    if (RE_SEM_MODELO.test(c.rotulo) || RE_SEM_MODELO.test(c.texto)) continue;
    if (
      c.filtros.modelo &&
      /sem-modelo|sem-informacao/i.test(c.filtros.modelo)
    ) {
      continue;
    }
    if (
      ctx.comModelo &&
      c.filtros.marca &&
      MARCAS_BLOQUEADAS.has(c.filtros.marca)
    ) {
      continue;
    }
    vistos.add(c.id);
    out.push({
      id: c.id,
      tipo: "completar",
      rotulo: c.rotulo,
      filtros: c.filtros,
      texto: c.texto,
    });
  }

  return out.filter((s) => !RE_SEM_MODELO.test(s.rotulo)).slice(0, limite);
}

/**
 * Separa o rótulo em tipo discreto + texto principal
 * (ex.: "Aplicar: Curitiba" → { tipo: "Aplicar", rotulo: "Curitiba" }).
 */
export function partesSugestaoPesquisa(s: SugestaoPesquisa): {
  tipo: string;
  rotulo: string;
} {
  if (s.tipo === "aplicar") {
    const r = s.rotulo.replace(/^Aplicar:\s*/i, "").trim();
    return { tipo: "Aplicar", rotulo: r || s.rotulo };
  }
  const i = s.rotulo.indexOf(": ");
  if (i > 0) {
    return {
      tipo: s.rotulo.slice(0, i).trim(),
      rotulo: s.rotulo.slice(i + 2).trim() || s.rotulo,
    };
  }
  return { tipo: "Sugestão", rotulo: s.rotulo };
}

/**
 * Texto curto para região `aria-live` ao atualizar o listbox
 * (ex.: "3 sugestões" / "1 sugestão" / "Nenhuma sugestão").
 */
export function textoStatusSugestoesPesquisa(quantidade: number): string {
  const n = Math.max(0, Math.floor(quantidade));
  if (n === 0) return "Nenhuma sugestão";
  if (n === 1) return "1 sugestão";
  return `${n} sugestões`;
}

/**
 * Índice ativo ao abrir/atualizar o listbox da busca rápida.
 * Sem pré-seleção: Enter/Buscar executam o texto digitado até o usuário
 * destacar uma opção com ↑/↓ (evita “Aplicar: Motocicleta” interceptar NL).
 */
export function indiceAtivoSugestoesAposAtualizar(
  quantidadeSugestoes = 0,
): number {
  void quantidadeSugestoes;
  return -1;
}

/**
 * Move o destaque do listbox. Com `ativo < 0` (nenhuma pré-selecionada),
 * ↓ vai para a 1ª opção e ↑ para a última.
 */
export function moverIndiceSugestaoPesquisa(
  ativo: number,
  delta: 1 | -1,
  total: number,
): number {
  if (total <= 0) return -1;
  if (ativo < 0) return delta > 0 ? 0 : total - 1;
  return (ativo + delta + total) % total;
}

/**
 * Enter ou o botão “Buscar” só aplicam a sugestão destacada quando o
 * usuário navegou com ↑/↓ (`ativo ≥ 0`). Caso contrário, usa o texto.
 */
export function submitBuscaRapidaUsaSugestao(
  listaAberta: boolean,
  ativo: number,
): boolean {
  return listaAberta && Number.isInteger(ativo) && ativo >= 0;
}

/**
 * Markup das opções do listbox de sugestões (combobox da busca rápida).
 * Inclui `aria-selected`, hierarquia discreta tipo/rótulo e classes de
 * descoberta moderna (`pq-descoberta-sug`).
 */
export function htmlListaSugestoesPesquisa(
  sugestoes: readonly SugestaoPesquisa[],
  ativo = -1,
): string {
  return sugestoes
    .map((s, i) => {
      const id = "pq-sug-" + i;
      const selecionada = i === ativo;
      const partes = partesSugestaoPesquisa(s);
      return (
        '<div class="pq-sugestao pq-descoberta-sug' +
        (selecionada ? " ativa" : "") +
        '" role="option" id="' +
        id +
        '" data-pq-sug="' +
        i +
        '" data-pq-sug-tipo="' +
        esc(s.tipo) +
        '" aria-selected="' +
        (selecionada ? "true" : "false") +
        '" aria-label="' +
        esc(s.rotulo) +
        '">' +
        '<span class="pq-sugestao-tipo">' +
        esc(partes.tipo) +
        "</span>" +
        '<span class="pq-sugestao-rotulo">' +
        esc(partes.rotulo) +
        "</span>" +
        "</div>"
      );
    })
    .join("");
}
