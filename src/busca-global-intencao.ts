/**
 * Interpretação pura de consultas em linguagem natural (pt-BR) para a Busca Global.
 * Remove ruído de pergunta (“quantos carros em…”, “frota do…”) e extrai
 * páginas, locais e marcas candidatas — sem DOM e sem inventar rotas.
 */

import { normalizar } from "./busca";
import { HASH_BRASIL, HASH_EXCLUSIVOS } from "./rotas";

export const HASH_COMPARAR_INTENCAO = "#/comparar";
export const HASH_RANKING_INTENCAO = "#/ranking";
export const HASH_MOTOS_EXCLUSIVAS_INTENCAO =
  HASH_EXCLUSIVOS + "?cat=motos-exclusivas";

/** Plurais comuns de marcas/modelos → singular canônico (normalizado). */
export const PLURAIS_MARCA_PT: Readonly<Record<string, string>> = {
  ferraris: "ferrari",
  porsches: "porsche",
  lamborghinis: "lamborghini",
  mclarens: "mclaren",
  maseratis: "maserati",
  bmws: "bmw",
  audis: "audi",
  fuscas: "fusca",
  civics: "civic",
  golfs: "golf",
  corollas: "corolla",
  onixs: "onix",
  onixes: "onix",
  hb20s: "hb20",
  mercedess: "mercedes",
  toyotaas: "toyota",
  toyotas: "toyota",
  hondas: "honda",
  fords: "ford",
  fiats: "fiat",
  nissans: "nissan",
  jeeps: "jeep",
  volkswagens: "volkswagen",
  chevrolets: "chevrolet",
  hyundais: "hyundai",
  peugeots: "peugeot",
  renaults: "renault",
};

/** Palavras de pergunta / frota que não ajudam no fuzzy. */
const RUIDO_PERGUNTA = new Set([
  "quanto",
  "quanta",
  "quantos",
  "quantas",
  "tem",
  "ha",
  "há",
  "existem",
  "existe",
  "frota",
  "total",
  "numero",
  "número",
  "quantidade",
  "qtos",
  "qts",
]);

/** Tipos de veículo usados como enchimento em perguntas naturais. */
const RUIDO_TIPO_VEICULO = new Set([
  "carro",
  "carros",
  "veiculo",
  "veiculos",
  "automovel",
  "automoveis",
  "auto",
  "autos",
  "moto",
  "motos",
  "motocicleta",
  "motocicletas",
]);

/** Preposições e artigos a ignorar no residual. */
const STOPWORDS = new Set([
  "em",
  "no",
  "na",
  "nos",
  "nas",
  "do",
  "da",
  "dos",
  "das",
  "de",
  "o",
  "a",
  "os",
  "as",
  "e",
  "com",
  "por",
  "para",
  "pelo",
  "pela",
  "pelos",
  "pelas",
  "um",
  "uma",
  "uns",
  "umas",
  "ao",
  "aos",
  "à",
  "às",
]);

/** Tokens que disparam intenção de página (não viram “marca”). */
const TOKEN_PAGINA = new Set([
  "comparar",
  "comparador",
  "ranking",
  "rankings",
  "exclusivo",
  "exclusivos",
  "exclusiva",
  "exclusivas",
  "raro",
  "raros",
  "rara",
  "raras",
  "raridade",
  "raridades",
  "luxo",
  "cidades",
  "cidade",
  "mais",
  "maiores",
  "top",
]);

export interface ContextoIntencaoBuscaGlobal {
  /** Sigla → nome do estado. */
  ufs?: Readonly<Record<string, string>>;
  /** Código → { nome, uf }. */
  municipios?: Readonly<
    Record<string, { nome: string; uf: string; populacao?: number }>
  >;
  /** Apelido normalizado → nome de município normalizado. */
  apelidos?: Readonly<Record<string, string>>;
}

export interface IntencaoBuscaGlobal {
  /** Consulta normalizada (sem ?/!). */
  normalizada: string;
  /** True se parece pergunta natural (“quantos…”, “frota de…”). */
  perguntaNatural: boolean;
  /**
   * Texto residual para fuzzy (após limpar ruído).
   * Vazio quando só restaram páginas/intenção estrutural.
   */
  consultaBusca: string;
  /** Tokens semânticos restantes (sem stopwords/ruído). */
  tokensUteis: string[];
  /** Hrefs reais de páginas a priorizar. */
  paginasPrioritarias: string[];
  /** Termos candidatos a marca/modelo (já singularizados). */
  marcasCandidatas: string[];
  /**
   * Trecho candidato a local (cidade, UF, apelido), normalizado.
   * Null se não sobrou local além de Brasil-página.
   */
  localCandidato: string | null;
  /** Mencionou Brasil como lugar / frota nacional. */
  querBrasil: boolean;
}

/** Remove pontuação de pergunta e normaliza. */
export function normalizarConsultaNatural(consulta: string): string {
  return normalizar(
    consulta
      .replace(/[?!¿¡]+/g, " ")
      .replace(/[.,;:]+/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

/**
 * Singulariza token de marca/modelo: mapa explícito + heurística pt-BR leve.
 */
export function singularizarTermoMarca(token: string): string {
  const n = normalizar(token);
  if (!n) return n;
  if (PLURAIS_MARCA_PT[n]) return PLURAIS_MARCA_PT[n]!;
  // Já no mapa ou sem plural óbvio.
  if (n.length <= 2) return n;
  if (n.endsWith("oes") && n.length > 4) return n.slice(0, -3) + "ao";
  if (n.endsWith("aes") && n.length > 4) return n.slice(0, -3) + "ao";
  if (n.endsWith("ais") && n.length > 3) return n.slice(0, -2) + "l";
  if (n.endsWith("ns") && n.length > 3) return n.slice(0, -1) + "m";
  // “porsches” → “porsche” (consoante + es); evita “brasil”→“brasi”.
  if (n.endsWith("ches") && n.length > 5) return n.slice(0, -1);
  if (n.endsWith("s") && !n.endsWith("ss") && n.length > 3) {
    return n.slice(0, -1);
  }
  return n;
}

type FraseLocal = { frase: string; tokens: string[] };

function montarFrasesLocal(ctx?: ContextoIntencaoBuscaGlobal): FraseLocal[] {
  const frases: FraseLocal[] = [];
  const push = (texto: string) => {
    const n = normalizar(texto);
    if (!n) return;
    const tokens = n.split(" ").filter(Boolean);
    if (!tokens.length) return;
    frases.push({ frase: n, tokens });
  };

  if (ctx?.ufs) {
    for (const [uf, nome] of Object.entries(ctx.ufs)) {
      push(uf);
      push(nome);
    }
  }
  if (ctx?.municipios) {
    for (const m of Object.values(ctx.municipios)) {
      push(m.nome);
      push(`${m.nome} ${m.uf}`);
    }
  }
  if (ctx?.apelidos) {
    for (const apelido of Object.keys(ctx.apelidos)) {
      push(apelido);
    }
  }

  // Mais tokens primeiro (São Paulo antes de São).
  frases.sort(
    (a, b) =>
      b.tokens.length - a.tokens.length || b.frase.length - a.frase.length,
  );
  // Dedup por frase.
  const vistos = new Set<string>();
  return frases.filter((f) => {
    if (vistos.has(f.frase)) return false;
    vistos.add(f.frase);
    return true;
  });
}

function casarFrase(
  tokens: readonly string[],
  i: number,
  frase: FraseLocal,
): boolean {
  if (i + frase.tokens.length > tokens.length) return false;
  for (let k = 0; k < frase.tokens.length; k++) {
    if (tokens[i + k] !== frase.tokens[k]) return false;
  }
  return true;
}

/**
 * Detecta páginas a partir dos tokens (comparar, ranking, exclusivos/motos).
 */
export function detectarPaginasIntencao(tokens: readonly string[]): string[] {
  const set = new Set(tokens);
  const out: string[] = [];

  if (set.has("comparar") || set.has("comparador")) {
    out.push(HASH_COMPARAR_INTENCAO);
  }

  const temRanking =
    set.has("ranking") ||
    set.has("rankings") ||
    (set.has("cidades") && set.has("mais")) ||
    (set.has("mais") && (set.has("carros") || set.has("veiculos"))) ||
    (set.has("maiores") &&
      (set.has("cidades") || set.has("frota") || set.has("frotas")));
  if (temRanking) out.push(HASH_RANKING_INTENCAO);

  const temExclusivo =
    set.has("exclusivo") ||
    set.has("exclusivos") ||
    set.has("exclusiva") ||
    set.has("exclusivas") ||
    set.has("raro") ||
    set.has("raros") ||
    set.has("rara") ||
    set.has("raras") ||
    set.has("raridade") ||
    set.has("raridades") ||
    set.has("luxo");
  const temMoto =
    set.has("moto") ||
    set.has("motos") ||
    set.has("motocicleta") ||
    set.has("motocicletas");
  const temCarro =
    set.has("carro") ||
    set.has("carros") ||
    set.has("veiculo") ||
    set.has("veiculos") ||
    set.has("automovel") ||
    set.has("automoveis");

  if (temExclusivo) {
    if (temMoto && temCarro) {
      out.push(HASH_EXCLUSIVOS);
      out.push(HASH_MOTOS_EXCLUSIVAS_INTENCAO);
    } else if (temMoto) {
      out.push(HASH_MOTOS_EXCLUSIVAS_INTENCAO);
    } else {
      out.push(HASH_EXCLUSIVOS);
    }
  }

  const vistos = new Set<string>();
  return out.filter((h) => {
    if (vistos.has(h)) return false;
    vistos.add(h);
    return true;
  });
}

/**
 * Interpreta consulta livre em pt-BR e devolve pistas para o motor priorizar
 * páginas, locais e marcas — sem inventar hrefs além das rotas reais.
 */
export function interpretarIntencaoBuscaGlobal(
  consulta: string,
  ctx?: ContextoIntencaoBuscaGlobal,
): IntencaoBuscaGlobal {
  const normalizada = normalizarConsultaNatural(consulta);
  if (!normalizada) {
    return {
      normalizada: "",
      perguntaNatural: false,
      consultaBusca: "",
      tokensUteis: [],
      paginasPrioritarias: [],
      marcasCandidatas: [],
      localCandidato: null,
      querBrasil: false,
    };
  }

  const tokens = normalizada.split(" ").filter(Boolean);
  const perguntaNatural = tokens.some(
    (t) =>
      RUIDO_PERGUNTA.has(t) ||
      t === "frota" ||
      t === "total" ||
      (t === "carros" && tokens.length > 1) ||
      (t === "veiculos" && tokens.length > 1),
  );

  const paginasPrioritarias = detectarPaginasIntencao(tokens);
  const querBrasil = tokens.some(
    (t) =>
      t === "brasil" ||
      t === "brasileiro" ||
      t === "brasileira" ||
      t === "brasileiros" ||
      t === "brasileiras" ||
      t === "nacional" ||
      t === "pais",
  );
  // “frota do brasil” / “quantos carros no brasil” → página nacional no topo.
  // Com marca (“ferraris no brasil”) o motor ainda sobe #/brasil via querBrasil.
  if (
    querBrasil &&
    !paginasPrioritarias.includes(HASH_BRASIL) &&
    !paginasPrioritarias.includes(HASH_COMPARAR_INTENCAO) &&
    !paginasPrioritarias.includes(HASH_RANKING_INTENCAO)
  ) {
    paginasPrioritarias.push(HASH_BRASIL);
  }

  const frasesLocal = montarFrasesLocal(ctx);
  const usados = new Array(tokens.length).fill(false);
  let localCandidato: string | null = null;
  const marcasCandidatas: string[] = [];

  // 1) Casar local mais longo possível (uma vez).
  for (let i = 0; i < tokens.length; i++) {
    if (usados[i]) continue;
    let casou: FraseLocal | null = null;
    for (const f of frasesLocal) {
      if (casarFrase(tokens, i, f)) {
        casou = f;
        break;
      }
    }
    if (casou) {
      // “brasil” como local → querBrasil; não vira localCandidato de município.
      const ehBrasil =
        casou.frase === "brasil" ||
        (casou.tokens.length === 1 && casou.tokens[0] === "brasil");
      for (let k = 0; k < casou.tokens.length; k++) usados[i + k] = true;
      if (!ehBrasil && !localCandidato) {
        localCandidato = casou.frase;
      }
      i += casou.tokens.length - 1;
    }
  }

  // 2) Tokens restantes → marcas ou residual (após tirar ruído).
  const tokensUteis: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    if (usados[i]) continue;
    const t = tokens[i]!;
    if (STOPWORDS.has(t)) continue;
    if (RUIDO_PERGUNTA.has(t)) continue;
    if (RUIDO_TIPO_VEICULO.has(t)) continue;
    if (TOKEN_PAGINA.has(t)) continue;
    if (
      t === "brasil" ||
      t === "brasileiro" ||
      t === "brasileira" ||
      t === "brasileiros" ||
      t === "brasileiras" ||
      t === "nacional" ||
      t === "pais"
    ) {
      continue;
    }
    const singular = singularizarTermoMarca(t);
    tokensUteis.push(singular);
    // Candidato a marca se não for só lixo numérico curto.
    if (singular.length >= 2 && !/^\d+$/.test(singular)) {
      marcasCandidatas.push(singular);
    }
  }

  // Marcas = residual após casar local. Se o único token é o próprio local, limpa.
  let marcas = [...new Set(marcasCandidatas)];
  if (
    localCandidato &&
    marcas.length === 1 &&
    normalizar(marcas[0]!) === localCandidato
  ) {
    marcas = [];
  }

  // Consulta fuzzy: marcas → local → tokens úteis.
  // Sem limpeza efetiva, mantém a consulta original (não regressa fuzzy).
  const semLimpeza =
    !perguntaNatural &&
    paginasPrioritarias.length === 0 &&
    !querBrasil &&
    marcas.length === 0 &&
    !localCandidato;
  let consultaBusca = "";
  if (semLimpeza) {
    consultaBusca = normalizada;
  } else if (marcas.length) {
    consultaBusca = marcas.join(" ");
  } else if (localCandidato) {
    consultaBusca = localCandidato;
  } else if (tokensUteis.length) {
    consultaBusca = tokensUteis.join(" ");
  }

  return {
    normalizada,
    perguntaNatural,
    consultaBusca,
    tokensUteis: [...new Set(tokensUteis)],
    paginasPrioritarias: [...new Set(paginasPrioritarias)],
    marcasCandidatas: marcas,
    localCandidato,
    querBrasil,
  };
}
