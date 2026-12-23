/**
 * Parser puro da busca rápida de `#/pesquisa`.
 * Reconhece localização, tipo, cor, combustível, ano/faixa, potência,
 * espécie, restrição e marca a partir de texto livre (pt-BR).
 */

import { normalizar } from "./busca";

/** Faixa de anos (inclusive). */
export type FaixaAnoParser = { de: number; ate: number };

/** Filtros reconhecidos no texto (parcial — só o que o parser achou). */
export interface FiltrosParser {
  /** "brasil" | slug de região | sigla UF | código IBGE 7 dígitos. */
  local?: {
    tipo: "brasil" | "regiao" | "uf" | "municipio";
    valor: string;
  };
  /** Coluna SENATRAN (ex.: "AUTOMOVEL") ou slug ("automovel"). */
  tipo?: string;
  marca?: string;
  cor?: string;
  combustivel?: string;
  potencia?: string;
  especie?: string;
  eixos?: string;
  restricao?: string;
  anoFab?: number | FaixaAnoParser;
  anoMod?: number | FaixaAnoParser;
  /** Tokens não reconhecidos (úteis para UI / debug). */
  resto: string[];
}

export interface CatalogoParser {
  /** Slug → rótulos/sinônimos normalizados. */
  cores: ReadonlyMap<string, readonly string[]>;
  combustiveis: ReadonlyMap<string, readonly string[]>;
  potencias: ReadonlyMap<string, readonly string[]>;
  especies: ReadonlyMap<string, readonly string[]>;
  eixos: ReadonlyMap<string, readonly string[]>;
  restricoes: ReadonlyMap<string, readonly string[]>;
  /** Coluna SENATRAN → sinônimos. */
  tipos: ReadonlyMap<string, readonly string[]>;
  /** Slug marca → sinônimos (nome, slug). */
  marcas: ReadonlyMap<string, readonly string[]>;
  /** Slug região → sinônimos. */
  regioes: ReadonlyMap<string, readonly string[]>;
  /** Sigla UF → sinônimos (nome do estado, sigla). */
  ufs: ReadonlyMap<string, readonly string[]>;
  /** Código IBGE → sinônimos (nome, "nome uf"). */
  municipios: ReadonlyMap<string, readonly string[]>;
  anoMin?: number;
  anoMax?: number;
}

/** Catálogo embutido (slugs oficiais de dim/meta + tipos comuns). */
export function catalogoPadraoParser(): CatalogoParser {
  const map = (
    entradas: readonly (readonly [string, readonly string[]])[],
  ): Map<string, readonly string[]> =>
    new Map(entradas.map(([k, v]) => [k, v.map(normalizar)]));

  return {
    cores: map([
      ["branca", ["branca", "branco", "brancas", "brancos"]],
      ["preta", ["preta", "preto", "pretas", "pretos"]],
      ["prata", ["prata", "pratas"]],
      ["vermelha", ["vermelha", "vermelho", "vermelhas", "vermelhos"]],
      ["cinza", ["cinza", "cinzas"]],
      ["azul", ["azul", "azuis"]],
      ["verde", ["verde", "verdes"]],
      ["bege", ["bege", "beges"]],
      ["amarela", ["amarela", "amarelo", "amarelas", "amarelos"]],
      ["marrom", ["marrom", "marrons"]],
      ["laranja", ["laranja", "laranjas"]],
      ["roxa", ["roxa", "roxo", "roxas", "roxos"]],
      ["dourada", ["dourada", "dourado", "douradas", "dourados"]],
      ["fantasia", ["fantasia", "fantasias"]],
      ["rosa", ["rosa", "rosas"]],
      ["grena", ["grena", "grená", "grenas"]],
    ]),
    combustiveis: map([
      ["eletrico", ["eletrico", "eletricos", "eletrica", "eletricas", "ev"]],
      ["hibrido", ["hibrido", "hibridos", "hibrida", "hibridas"]],
      ["hibrido-plug-in", ["hibrido plug in", "plug in", "plugin", "phev"]],
      ["diesel", ["diesel"]],
      ["gasolina", ["gasolina"]],
      ["alcool", ["alcool", "etanol"]],
      [
        "alcool-gasolina",
        ["flex", "alcool gasolina", "alcool/gasolina", "bicombustivel"],
      ],
      ["gas-natural-veicular", ["gnv", "gas natural", "gas natural veicular"]],
      ["eletrico-fonte-externa", ["eletrico fonte externa", "bev"]],
    ]),
    potencias: map([
      [
        "acima-500",
        ["acima de 500", "acima 500", "mais de 500", "+500", "500 cv"],
      ],
      ["301-500", ["301 a 500", "301-500"]],
      ["201-300", ["201 a 300", "201-300"]],
      ["151-200", ["151 a 200", "151-200"]],
      ["126-150", ["126 a 150", "126-150"]],
      ["101-125", ["101 a 125", "101-125"]],
      ["76-100", ["76 a 100", "76-100"]],
      ["51-75", ["51 a 75", "51-75"]],
      ["21-50", ["21 a 50", "21-50"]],
      ["ate-20", ["ate 20", "até 20"]],
    ]),
    especies: map([
      ["passageiro", ["passageiro", "passageiros"]],
      ["carga", ["carga"]],
      ["misto", ["misto", "mistos"]],
      ["especial", ["especial", "especiais"]],
      ["tracao", ["tracao", "tração"]],
      [
        "colecao",
        ["colecao", "coleção", "classico", "classicos", "antigo", "antigos"],
      ],
      ["corrida", ["corrida", "corridas"]],
    ]),
    eixos: map([
      ["1", ["1 eixo", "um eixo"]],
      ["2", ["2 eixos", "dois eixos"]],
      ["3", ["3 eixos", "tres eixos"]],
      ["4", ["4 eixos", "quatro eixos"]],
      ["5-ou-mais", ["5 eixos", "5 ou mais", "cinco eixos"]],
    ]),
    restricoes: map([
      ["sem-restricao", ["sem restricao", "sem restrição"]],
      [
        "alienacao-fiduciaria",
        ["alienacao", "alienação", "fiduciaria", "fiduciária"],
      ],
      ["restricao-administrativa", ["restricao administrativa"]],
      ["restricao-judical", ["restricao judicial", "judicial"]],
      ["arrendamento", ["arrendamento"]],
      ["penhor", ["penhor"]],
      ["restricao-por-roubo-e-furto", ["roubo", "furto", "roubo e furto"]],
    ]),
    tipos: map([
      ["AUTOMOVEL", ["automovel", "automoveis", "carro", "carros", "auto"]],
      ["MOTOCICLETA", ["motocicleta", "motocicletas", "moto", "motos"]],
      ["MOTONETA", ["motoneta", "motonetas"]],
      ["CAMINHAO", ["caminhao", "caminhoes", "truck"]],
      ["CAMINHAO TRATOR", ["caminhao trator", "cavalinho"]],
      ["CAMINHONETE", ["caminhonete", "caminhonetes", "pickup", "pick up"]],
      ["CAMIONETA", ["camioneta", "camionetas"]],
      ["ONIBUS", ["onibus", "ônibus"]],
      ["MICRO-ONIBUS", ["micro onibus", "microonibus", "van"]],
      ["CICLOMOTOR", ["ciclomotor", "ciclomotores"]],
      ["UTILITARIO", ["utilitario", "utilitarios"]],
      ["REBOQUE", ["reboque", "reboques"]],
      ["SEMI-REBOQUE", ["semirreboque", "semi reboque"]],
      ["TRICICLO", ["triciclo", "triciclos"]],
      ["QUADRICICLO", ["quadriciclo", "quadriciclos"]],
    ]),
    marcas: map([
      ["porsche", ["porsche"]],
      ["ferrari", ["ferrari"]],
      ["lamborghini", ["lamborghini"]],
      ["honda", ["honda"]],
      ["volkswagen", ["volkswagen", "vw"]],
      ["fiat", ["fiat"]],
      ["chevrolet", ["chevrolet", "chevy", "gm"]],
      ["toyota", ["toyota"]],
      ["ford", ["ford"]],
      ["hyundai", ["hyundai"]],
      ["bmw", ["bmw"]],
      ["mercedes-benz", ["mercedes", "mercedes benz", "mercedes-benz"]],
      ["audi", ["audi"]],
      ["jeep", ["jeep"]],
      ["nissan", ["nissan"]],
      ["renault", ["renault"]],
      ["peugeot", ["peugeot"]],
      ["citroen", ["citroen", "citroën"]],
      ["yamaha", ["yamaha"]],
      ["suzuki", ["suzuki"]],
      ["kawasaki", ["kawasaki"]],
      ["harley-davidson", ["harley", "harley davidson"]],
      ["byd", ["byd"]],
      ["tesla", ["tesla"]],
    ]),
    regioes: map([
      ["norte", ["norte"]],
      ["nordeste", ["nordeste"]],
      ["sudeste", ["sudeste"]],
      ["sul", ["sul"]],
      ["centro-oeste", ["centro oeste", "centro-oeste"]],
    ]),
    ufs: map([
      ["AC", ["ac", "acre"]],
      ["AL", ["al", "alagoas"]],
      ["AM", ["am", "amazonas"]],
      ["AP", ["ap", "amapa"]],
      ["BA", ["ba", "bahia"]],
      ["CE", ["ce", "ceara"]],
      ["DF", ["df", "distrito federal", "brasilia"]],
      ["ES", ["es", "espirito santo"]],
      ["GO", ["go", "goias"]],
      ["MA", ["ma", "maranhao"]],
      ["MG", ["mg", "minas gerais", "minas"]],
      ["MS", ["ms", "mato grosso do sul"]],
      ["MT", ["mt", "mato grosso"]],
      ["PA", ["pa", "para"]],
      ["PB", ["pb", "paraiba"]],
      ["PE", ["pe", "pernambuco"]],
      ["PI", ["pi", "piaui"]],
      ["PR", ["pr", "parana"]],
      ["RJ", ["rj", "rio de janeiro"]],
      ["RN", ["rn", "rio grande do norte"]],
      ["RO", ["ro", "rondonia"]],
      ["RR", ["rr", "roraima"]],
      ["RS", ["rs", "rio grande do sul"]],
      ["SC", ["sc", "santa catarina"]],
      ["SE", ["se", "sergipe"]],
      ["SP", ["sp", "sao paulo"]],
      ["TO", ["to", "tocantins"]],
    ]),
    municipios: new Map(),
    anoMin: 1900,
    anoMax: 2027,
  };
}

function acharPorSinonimo(
  catalogo: ReadonlyMap<string, readonly string[]>,
  termo: string,
): string | null {
  const t = normalizar(termo);
  if (!t) return null;
  for (const [slug, sins] of catalogo) {
    if (slug === t || sins.includes(t)) return slug;
  }
  return null;
}

/** Tenta casar a maior sequência de tokens (até `max`) no catálogo. */
function acharMulti(
  tokens: string[],
  i: number,
  catalogo: ReadonlyMap<string, readonly string[]>,
  max = 4,
): { slug: string; consumidos: number } | null {
  const limite = Math.min(max, tokens.length - i);
  for (let n = limite; n >= 1; n--) {
    const termo = tokens.slice(i, i + n).join(" ");
    const slug = acharPorSinonimo(catalogo, termo);
    if (slug) return { slug, consumidos: n };
  }
  return null;
}

const PREPOSICOES = new Set([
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
]);

/**
 * Extrai faixa ou ano: "2020 a 2026", "2020-2026", "entre 2020 e 2026", "2025".
 * Prefere ano de fabricação; use `anoModelo: true` para forçar ano do modelo
 * quando o texto tiver "modelo".
 */
function lerAnoOuFaixa(
  tokens: string[],
  i: number,
  anoMin: number,
  anoMax: number,
): { valor: number | FaixaAnoParser; consumidos: number } | null {
  const t0 = tokens[i]!;
  const t1 = tokens[i + 1];
  const t2 = tokens[i + 2];

  // "2020-2026" num único token
  const faixaToken = /^(\d{4})-(\d{4})$/.exec(t0);
  if (faixaToken) {
    const de = Number(faixaToken[1]);
    const ate = Number(faixaToken[2]);
    if (de >= anoMin && ate <= anoMax && de <= ate)
      return { valor: { de, ate }, consumidos: 1 };
  }

  const a = Number(t0);
  if (!Number.isInteger(a) || a < anoMin || a > anoMax) return null;

  if (
    t1 &&
    t2 &&
    (t1 === "a" || t1 === "ate" || t1 === "até" || t1 === "e" || t1 === "-")
  ) {
    const b = Number(t2);
    if (Number.isInteger(b) && b >= anoMin && b <= anoMax && a <= b)
      return { valor: { de: a, ate: b }, consumidos: 3 };
  }

  // "entre 2020 e 2026" — o "entre" já foi consumido pelo chamador
  if (t1 === "e" && t2) {
    const b = Number(t2);
    if (Number.isInteger(b) && b >= anoMin && b <= anoMax && a <= b)
      return { valor: { de: a, ate: b }, consumidos: 3 };
  }

  return { valor: a, consumidos: 1 };
}

/**
 * Interpreta texto livre e devolve filtros reconhecidos.
 * Não inventa dados — só mapeia termos para slugs/colunas conhecidos.
 */
export function parsearBuscaRapida(
  texto: string,
  catalogo: CatalogoParser = catalogoPadraoParser(),
): FiltrosParser {
  const bruto = normalizar(texto);
  if (!bruto) return { resto: [] };

  // Tokens com hífen preservado em faixas "2020-2026" e siglas.
  const tokens = bruto.split(" ").filter(Boolean);
  const out: FiltrosParser = { resto: [] };
  const anoMin = catalogo.anoMin ?? 1900;
  const anoMax = catalogo.anoMax ?? 2027;
  let i = 0;
  let forcarAnoModelo = false;

  while (i < tokens.length) {
    const tok = tokens[i]!;

    if (PREPOSICOES.has(tok)) {
      i += 1;
      continue;
    }

    if (tok === "brasil" || tok === "brasileiro" || tok === "brasileira") {
      out.local = { tipo: "brasil", valor: "brasil" };
      i += 1;
      continue;
    }

    if (tok === "modelo" || tok === "modelos") {
      forcarAnoModelo = true;
      i += 1;
      continue;
    }

    if (
      tok === "fabricacao" ||
      tok === "fabricação" ||
      tok === "fabricados" ||
      tok === "fabricado"
    ) {
      forcarAnoModelo = false;
      i += 1;
      continue;
    }

    if (tok === "entre" && tokens[i + 1]) {
      const faixa = lerAnoOuFaixa(tokens, i + 1, anoMin, anoMax);
      if (faixa && typeof faixa.valor === "object") {
        if (forcarAnoModelo) out.anoMod = faixa.valor;
        else out.anoFab = faixa.valor;
        i += 1 + faixa.consumidos;
        continue;
      }
    }

    const ano = lerAnoOuFaixa(tokens, i, anoMin, anoMax);
    if (ano) {
      if (forcarAnoModelo) out.anoMod = ano.valor;
      else out.anoFab = ano.valor;
      i += ano.consumidos;
      continue;
    }

    const reg = acharMulti(tokens, i, catalogo.regioes, 2);
    if (reg && !out.local) {
      out.local = { tipo: "regiao", valor: reg.slug };
      i += reg.consumidos;
      continue;
    }

    const uf = acharMulti(tokens, i, catalogo.ufs, 3);
    if (uf && !out.local) {
      out.local = { tipo: "uf", valor: uf.slug };
      i += uf.consumidos;
      continue;
    }

    const mun = acharMulti(tokens, i, catalogo.municipios, 4);
    if (mun && !out.local) {
      out.local = { tipo: "municipio", valor: mun.slug };
      i += mun.consumidos;
      continue;
    }

    const cor = acharMulti(tokens, i, catalogo.cores, 1);
    if (cor && !out.cor) {
      out.cor = cor.slug;
      i += cor.consumidos;
      continue;
    }

    const comb = acharMulti(tokens, i, catalogo.combustiveis, 3);
    if (comb && !out.combustivel) {
      out.combustivel = comb.slug;
      i += comb.consumidos;
      continue;
    }

    const pot = acharMulti(tokens, i, catalogo.potencias, 4);
    if (pot && !out.potencia) {
      out.potencia = pot.slug;
      i += pot.consumidos;
      continue;
    }

    const esp = acharMulti(tokens, i, catalogo.especies, 1);
    if (esp && !out.especie) {
      out.especie = esp.slug;
      i += esp.consumidos;
      continue;
    }

    const eix = acharMulti(tokens, i, catalogo.eixos, 3);
    if (eix && !out.eixos) {
      out.eixos = eix.slug;
      i += eix.consumidos;
      continue;
    }

    const rest = acharMulti(tokens, i, catalogo.restricoes, 3);
    if (rest && !out.restricao) {
      out.restricao = rest.slug;
      i += rest.consumidos;
      continue;
    }

    const tipo = acharMulti(tokens, i, catalogo.tipos, 2);
    if (tipo && !out.tipo) {
      out.tipo = tipo.slug;
      i += tipo.consumidos;
      continue;
    }

    const marca = acharMulti(tokens, i, catalogo.marcas, 2);
    if (marca && !out.marca) {
      out.marca = marca.slug;
      i += marca.consumidos;
      continue;
    }

    out.resto.push(tok);
    i += 1;
  }

  return out;
}
