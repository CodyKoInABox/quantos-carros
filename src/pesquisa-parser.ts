/**
 * Parser puro da busca rápida de `#/pesquisa`.
 * Reconhece localização, tipo, cor, combustível, ano/faixa, potência,
 * espécie, restrição e marca a partir de texto livre (pt-BR), inclusive
 * perguntas naturais (“quantos carros em…”, “frota de…”, plurais de marca).
 */

import { normalizar } from "./busca";
import {
  normalizarConsultaNatural,
  singularizarTermoMarca,
} from "./busca-global-intencao";

/** Faixa de anos (inclusive). */
export type FaixaAnoParser = { de: number; ate: number };

/** Recorte de exclusivos (carros ≠ motos) quando a consulta pede a página irmã. */
export type ExclusivosParser = "carros" | "motos";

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
  /** Slug do modelo (exige `marca` correspondente no catálogo). */
  modelo?: string;
  cor?: string;
  combustivel?: string;
  potencia?: string;
  especie?: string;
  eixos?: string;
  restricao?: string;
  anoFab?: number | FaixaAnoParser;
  anoMod?: number | FaixaAnoParser;
  /**
   * Intenção de `#/exclusivos` (carros ou motos), sem misturar os dois.
   * Quando presente, a UI pode redirecionar para a página irmã.
   */
  exclusivos?: ExclusivosParser;
  /** Tokens não reconhecidos (úteis para UI / debug). */
  resto: string[];
}

/**
 * Entrada de modelo no catálogo do parser.
 * A chave canônica é `marca/modelo` (slugs); sinônimos incluem o nome curto.
 */
export interface EntradaModeloParser {
  marca: string;
  modelo: string;
  sinonimos: readonly string[];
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
  /**
   * Chave `marca/modelo` → sinônimos normalizados (nome, slug, "marca modelo").
   * Slugs de modelo podem repetir entre marcas; a chave composta evita colisão.
   */
  modelos: ReadonlyMap<string, readonly string[]>;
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
      [
        "eletrico",
        [
          "eletrico",
          "eletricos",
          "eletrica",
          "eletricas",
          "ev",
          "eletrico puro",
        ],
      ],
      ["hibrido", ["hibrido", "hibridos", "hibrida", "hibridas"]],
      ["hibrido-plug-in", ["hibrido plug in", "plug in", "plugin", "phev"]],
      ["diesel", ["diesel"]],
      ["gasolina", ["gasolina"]],
      ["alcool", ["alcool", "etanol", "alcool puro"]],
      [
        "alcool-gasolina",
        ["flex", "alcool gasolina", "alcool/gasolina", "bicombustivel"],
      ],
      ["gas-natural-veicular", ["gnv", "gas natural", "gas natural veicular"]],
      ["eletrico-fonte-externa", ["eletrico fonte externa", "bev"]],
      ["eletrico-fonte-interna", ["eletrico fonte interna"]],
      ["gasolina-eletrico", ["gasolina eletrico", "hibrido gasolina"]],
      [
        "gasolina-alcool-eletrico",
        ["hibrido flex", "flex hibrido", "gasolina alcool eletrico"],
      ],
      ["etanol-eletrico", ["etanol eletrico", "alcool eletrico"]],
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
        [
          "colecao",
          "coleção",
          "classico",
          "classicos",
          "classica",
          "classicas",
        ],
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
        [
          "alienacao",
          "alienação",
          "fiduciaria",
          "fiduciária",
          "financiado",
          "financiados",
          "financiada",
          "financiadas",
          "alienacao fiduciaria",
        ],
      ],
      [
        "restricao-administrativa",
        ["restricao administrativa", "administrativa"],
      ],
      ["restricao-judical", ["restricao judicial", "judicial", "judiciais"]],
      ["arrendamento", ["arrendamento", "arrendados", "arrendado"]],
      ["penhor", ["penhor"]],
      [
        "restricao-por-roubo-e-furto",
        ["roubo", "furto", "roubo e furto", "roubados", "furtados"],
      ],
      ["reserva-de-dominio", ["reserva de dominio", "reserva dominio"]],
      [
        "baixa-alienacao-por-ordem-judicial",
        ["baixa alienacao", "baixa de alienacao"],
      ],
    ]),
    tipos: map([
      [
        "AUTOMOVEL",
        ["automovel", "automoveis", "carro", "carros", "auto", "autos"],
      ],
      ["MOTOCICLETA", ["motocicleta", "motocicletas", "moto", "motos"]],
      ["MOTONETA", ["motoneta", "motonetas"]],
      ["CAMINHAO", ["caminhao", "caminhoes", "truck", "trucks"]],
      ["CAMINHAO TRATOR", ["caminhao trator", "cavalinho"]],
      [
        "CAMINHONETE",
        ["caminhonete", "caminhonetes", "pickup", "pick up", "pickups"],
      ],
      ["CAMIONETA", ["camioneta", "camionetas"]],
      ["ONIBUS", ["onibus", "ônibus"]],
      ["MICRO-ONIBUS", ["micro onibus", "microonibus", "van", "vans"]],
      ["CICLOMOTOR", ["ciclomotor", "ciclomotores"]],
      ["UTILITARIO", ["utilitario", "utilitarios"]],
      ["REBOQUE", ["reboque", "reboques"]],
      ["SEMI-REBOQUE", ["semirreboque", "semi reboque", "semirreboques"]],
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
    // Modelos populares (chave marca/modelo). Enriquecidos com o índice mm sob demanda.
    modelos: map([
      ["honda/civic", ["civic", "honda civic"]],
      ["toyota/corolla", ["corolla", "toyota corolla"]],
      ["toyota/hilux", ["hilux", "toyota hilux"]],
      ["chevrolet/onix", ["onix", "chevrolet onix"]],
      ["volkswagen/gol", ["gol", "vw gol", "volkswagen gol"]],
      ["volkswagen/fusca", ["fusca", "vw fusca", "volkswagen fusca"]],
      ["volkswagen/golf", ["golf", "vw golf", "volkswagen golf"]],
      ["fiat/uno", ["uno", "fiat uno"]],
      ["fiat/strada", ["strada", "fiat strada"]],
      ["volkswagen/polo", ["polo", "vw polo", "volkswagen polo"]],
      ["hyundai/hb20", ["hb20", "hyundai hb20"]],
      ["jeep/renegade", ["renegade", "jeep renegade"]],
      ["ford/ka", ["ford ka"]],
      ["porsche/911", ["911", "porsche 911"]],
      ["ferrari/488-gtb", ["488", "488 gtb", "ferrari 488"]],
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

/**
 * Casa marca/modelo no catálogo composto (`marca/modelo` → sinônimos).
 * Prefere o match mais longo; empate: primeira entrada do mapa.
 * Aceita plurais leves (“civics” → “civic”) via singularização.
 * Nunca aceita `"Sem modelo informado"`.
 */
function acharModelo(
  tokens: string[],
  i: number,
  catalogo: ReadonlyMap<string, readonly string[]>,
  max = 4,
): { marca: string; modelo: string; consumidos: number } | null {
  const limite = Math.min(max, tokens.length - i);
  for (let n = limite; n >= 1; n--) {
    const bruto = tokens.slice(i, i + n);
    const candidatos = [
      normalizar(bruto.join(" ")),
      // Singulariza o último token (ferraris, civics…).
      normalizar(
        [...bruto.slice(0, -1), singularizarTermoMarca(bruto[n - 1]!)].join(
          " ",
        ),
      ),
    ];
    for (const t of candidatos) {
      if (!t || t.includes("sem modelo") || t === "sem informacao") continue;
      for (const [chave, sins] of catalogo) {
        if (chave.includes("sem-modelo") || chave.endsWith("/sem-informacao"))
          continue;
        const barra = chave.indexOf("/");
        if (barra <= 0) continue;
        if (chave === t || sins.includes(t)) {
          return {
            marca: chave.slice(0, barra),
            modelo: chave.slice(barra + 1),
            consumidos: n,
          };
        }
      }
    }
  }
  return null;
}

/**
 * Casa marca no catálogo, aceitando plurais (“ferraris” → “ferrari”).
 */
function acharMarca(
  tokens: string[],
  i: number,
  catalogo: ReadonlyMap<string, readonly string[]>,
  max = 2,
): { slug: string; consumidos: number } | null {
  const direto = acharMulti(tokens, i, catalogo, max);
  if (direto) return direto;
  const tok = tokens[i];
  if (!tok) return null;
  const singular = singularizarTermoMarca(tok);
  if (!singular || singular === tok) return null;
  const slug = acharPorSinonimo(catalogo, singular);
  if (!slug) return null;
  return { slug, consumidos: 1 };
}

/** Interpreta chave canônica `marca/modelo`. */
export function chaveModeloParser(marca: string, modelo: string): string {
  return marca + "/" + modelo;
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

/** Ruído de pergunta / frota em pt-BR (“quantos carros tem…”, “frota de…”). */
const RUIDO_PERGUNTA = new Set([
  "quanto",
  "quanta",
  "quantos",
  "quantas",
  "qual",
  "quais",
  "tem",
  "ha",
  "existem",
  "existe",
  "frota",
  "total",
  "numero",
  "quantidade",
  "qtos",
  "qts",
]);

/**
 * Enchimento de página / ranking (“ranking de carros exclusivos”).
 * Não cria filtro próprio na frota — a UI redireciona via `exclusivos`.
 */
const RUIDO_PAGINA = new Set(["ranking", "rankings", "top"]);

/** Enchimento geográfico (“na região sul”) — não vira resto. */
const RUIDO_GEO = new Set([
  "regiao",
  "regioes",
  "estado",
  "estados",
  "municipio",
  "municipios",
  "capital",
  "capitais",
]);

/** Sinônimos de Brasil / frota nacional (além de “brasil”). */
const TOKEN_BRASIL = new Set([
  "brasil",
  "brasileiro",
  "brasileira",
  "brasileiros",
  "brasileiras",
  "nacional",
  "pais",
]);

/** Tokens que disparam intenção de exclusivos (não viram resto). */
const TOKEN_EXCLUSIVOS = new Set([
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
]);

const TOKEN_MOTO = new Set(["moto", "motos", "motocicleta", "motocicletas"]);

const TOKEN_CARRO = new Set([
  "carro",
  "carros",
  "veiculo",
  "veiculos",
  "automovel",
  "automoveis",
  "auto",
  "autos",
]);

/**
 * Detecta recorte de exclusivos a partir dos tokens.
 * Motos só quando a consulta fala em moto sem carro; caso contrário carros.
 */
export function detectarExclusivosParser(
  tokens: readonly string[],
): ExclusivosParser | null {
  const set = new Set(tokens);
  let temExclusivo = false;
  for (const t of TOKEN_EXCLUSIVOS) {
    if (set.has(t)) {
      temExclusivo = true;
      break;
    }
  }
  if (!temExclusivo) return null;
  let temMoto = false;
  for (const t of TOKEN_MOTO) {
    if (set.has(t)) {
      temMoto = true;
      break;
    }
  }
  let temCarro = false;
  for (const t of TOKEN_CARRO) {
    if (set.has(t)) {
      temCarro = true;
      break;
    }
  }
  if (temMoto && !temCarro) return "motos";
  return "carros";
}

/**
 * Hash de `#/exclusivos` a partir dos filtros do parser.
 * Preserva separação estrita carros ≠ motos e propaga local (cidade/UF/região).
 * Brasil / ranking nacional → `#/exclusivos` (ou `?cat=motos-exclusivas`) sem
 * misturar com `#/brasil` nem `#/ranking`.
 */
export function hrefExclusivosDoParser(f: FiltrosParser): string | null {
  if (!f.exclusivos) return null;
  const p = new URLSearchParams();
  if (f.exclusivos === "motos") p.set("cat", "motos-exclusivas");
  // Local geográfico fino; “brasil” não vira query (aba nacional da página).
  if (f.local?.tipo === "municipio") p.set("cidade", f.local.valor);
  else if (f.local?.tipo === "uf") p.set("uf", f.local.valor.toLowerCase());
  else if (f.local?.tipo === "regiao") p.set("regiao", f.local.valor);
  const q = p.toString();
  return "#/exclusivos" + (q ? "?" + q : "");
}

/** Década a partir de "80", "90", "2000", "2010"… */
function faixaDecada(
  rotulo: string,
  anoMin: number,
  anoMax: number,
): FaixaAnoParser | null {
  const t = rotulo.replace(/\D/g, "");
  if (!t) return null;
  let de: number;
  if (t.length === 2) {
    const n = Number(t);
    if (!Number.isInteger(n) || n < 0 || n > 99) return null;
    // 00–29 → 2000–2029; 30–99 → 1930–1999 (frota SENATRAN).
    de = n <= 29 ? 2000 + n : 1900 + n;
  } else if (t.length === 4) {
    de = Number(t);
  } else return null;
  if (!Number.isInteger(de)) return null;
  const ate = de + 9;
  const deClamped = Math.max(de, anoMin);
  const ateClamped = Math.min(ate, anoMax);
  if (deClamped > ateClamped) return null;
  return { de: deClamped, ate: ateClamped };
}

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

/** Lê o próximo token numérico de ano, pulando preposições. */
function proximoAno(
  tokens: string[],
  i: number,
  anoMin: number,
  anoMax: number,
): { ano: number; consumidos: number } | null {
  let j = i;
  while (j < tokens.length && PREPOSICOES.has(tokens[j]!)) j += 1;
  if (j >= tokens.length) return null;
  const n = Number(tokens[j]);
  if (!Number.isInteger(n) || n < anoMin || n > anoMax) return null;
  return { ano: n, consumidos: j - i + 1 };
}

/**
 * Expressões naturais de época: décadas, antes/depois, antigos, zero km.
 * Retorna null se o token atual não iniciar uma delas.
 */
function lerExpressaoTemporal(
  tokens: string[],
  i: number,
  anoMin: number,
  anoMax: number,
): { valor: FaixaAnoParser; consumidos: number } | null {
  const tok = tokens[i]!;
  const t1 = tokens[i + 1];
  const t2 = tokens[i + 2];

  // "anos 80", "anos 90", "anos 2000", "anos 2010"
  if (tok === "anos" && t1) {
    const faixa = faixaDecada(t1, anoMin, anoMax);
    if (faixa) return { valor: faixa, consumidos: 2 };
  }

  // "antes de 1990" / "antes 1990"
  if (tok === "antes") {
    const prox = proximoAno(tokens, i + 1, anoMin, anoMax);
    if (prox) {
      const ate = Math.max(anoMin, prox.ano - 1);
      if (ate >= anoMin)
        return {
          valor: { de: anoMin, ate },
          consumidos: 1 + prox.consumidos,
        };
    }
  }

  // "depois de 2020" / "apos 2020"
  if (tok === "depois" || tok === "apos" || tok === "após") {
    const prox = proximoAno(tokens, i + 1, anoMin, anoMax);
    if (prox) {
      const de = Math.min(anoMax, prox.ano + 1);
      if (de <= anoMax)
        return {
          valor: { de, ate: anoMax },
          consumidos: 1 + prox.consumidos,
        };
    }
  }

  // "a partir de 2015" — "a" pode ter sido consumido como preposição
  if (tok === "partir") {
    const prox = proximoAno(tokens, i + 1, anoMin, anoMax);
    if (prox)
      return {
        valor: { de: prox.ano, ate: anoMax },
        consumidos: 1 + prox.consumidos,
      };
  }

  // "zero km" / "0 km" / "zerokm"
  if (
    (tok === "zero" &&
      (t1 === "km" || t1 === "quilometro" || t1 === "quilometros")) ||
    tok === "zerokm" ||
    tok === "0km"
  ) {
    const de = Math.max(anoMin, anoMax - 1);
    return {
      valor: { de, ate: anoMax },
      consumidos: tok === "zero" ? 2 : 1,
    };
  }

  // "novos" / "novo" / "novas" / "nova"
  if (tok === "novo" || tok === "novos" || tok === "nova" || tok === "novas") {
    const de = Math.max(anoMin, anoMax - 2);
    return { valor: { de, ate: anoMax }, consumidos: 1 };
  }

  // "reliquias" / "reliquia"
  if (tok === "reliquia" || tok === "reliquias") {
    const ate = Math.min(1990, anoMax);
    if (ate >= anoMin) return { valor: { de: anoMin, ate }, consumidos: 1 };
  }

  // "carros antigos" / "carro antigo" / "veiculos antigos" (tipo + época)
  if (
    (tok === "carro" ||
      tok === "carros" ||
      tok === "veiculo" ||
      tok === "veiculos" ||
      tok === "automovel" ||
      tok === "automoveis") &&
    (t1 === "antigo" || t1 === "antigos" || t1 === "antiga" || t1 === "antigas")
  ) {
    const ate = Math.min(1990, anoMax);
    if (ate >= anoMin) return { valor: { de: anoMin, ate }, consumidos: 2 };
  }

  // "antigo" / "antigos" sozinho → faixa antiga (não confundir com coleção)
  if (
    tok === "antigo" ||
    tok === "antigos" ||
    tok === "antiga" ||
    tok === "antigas"
  ) {
    const ate = Math.min(1990, anoMax);
    if (ate >= anoMin) return { valor: { de: anoMin, ate }, consumidos: 1 };
  }

  // "entre 2015 e 2020" tratado no loop principal via "entre"
  void t2;
  return null;
}

/**
 * Interpreta texto livre e devolve filtros reconhecidos.
 * Não inventa dados — só mapeia termos para slugs/colunas conhecidos.
 * Aceita perguntas naturais (“quantos…”, “frota de…”) e plurais de marca.
 */
export function parsearBuscaRapida(
  texto: string,
  catalogo: CatalogoParser = catalogoPadraoParser(),
): FiltrosParser {
  const bruto = normalizarConsultaNatural(texto);
  if (!bruto) return { resto: [] };

  // Tokens com hífen preservado em faixas "2020-2026" e siglas.
  const tokens = bruto.split(" ").filter(Boolean);
  const out: FiltrosParser = { resto: [] };
  const exclusivos = detectarExclusivosParser(tokens);
  if (exclusivos) out.exclusivos = exclusivos;
  const anoMin = catalogo.anoMin ?? 1900;
  const anoMax = catalogo.anoMax ?? 2027;
  let i = 0;
  let forcarAnoModelo = false;

  while (i < tokens.length) {
    const tok = tokens[i]!;

    if (
      PREPOSICOES.has(tok) ||
      RUIDO_PERGUNTA.has(tok) ||
      RUIDO_PAGINA.has(tok) ||
      RUIDO_GEO.has(tok)
    ) {
      i += 1;
      continue;
    }

    if (TOKEN_EXCLUSIVOS.has(tok)) {
      i += 1;
      continue;
    }

    if (TOKEN_BRASIL.has(tok)) {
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

    // Expressões temporais naturais (décadas, antes/depois, antigos, zero km)
    // antes de casar tipo "carros" sozinho.
    const temporal = lerExpressaoTemporal(tokens, i, anoMin, anoMax);
    if (temporal && out.anoFab === undefined && out.anoMod === undefined) {
      // "carros antigos" também implica automóvel
      const t0 = tokens[i]!;
      const t1 = tokens[i + 1];
      if (
        temporal.consumidos === 2 &&
        (t0 === "carro" ||
          t0 === "carros" ||
          t0 === "automovel" ||
          t0 === "automoveis") &&
        (t1 === "antigo" ||
          t1 === "antigos" ||
          t1 === "antiga" ||
          t1 === "antigas") &&
        !out.tipo
      ) {
        out.tipo = "AUTOMOVEL";
      }
      if (forcarAnoModelo) out.anoMod = temporal.valor;
      else out.anoFab = temporal.valor;
      i += temporal.consumidos;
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

    // Até 4 tokens: “rio grande do sul”, “mato grosso do sul”.
    const uf = acharMulti(tokens, i, catalogo.ufs, 4);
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
      // Em intenção de exclusivos, "carros"/"motos" só definem o recorte
      // (já em `exclusivos`) — não viram filtro de tipo da frota.
      if (
        exclusivos &&
        (TOKEN_CARRO.has(tok) ||
          TOKEN_MOTO.has(tok) ||
          tok === "automovel" ||
          tok === "automoveis" ||
          tok === "motocicleta" ||
          tok === "motocicletas")
      ) {
        i += tipo.consumidos;
        continue;
      }
      out.tipo = tipo.slug;
      i += tipo.consumidos;
      continue;
    }

    // Modelo antes de marca: "Honda Civic" / "Civic" → marca+modelo.
    const modelo = acharModelo(tokens, i, catalogo.modelos, 3);
    if (modelo && !out.modelo) {
      out.marca = modelo.marca;
      out.modelo = modelo.modelo;
      i += modelo.consumidos;
      continue;
    }

    const marca = acharMarca(tokens, i, catalogo.marcas, 2);
    if (marca && !out.marca) {
      // Nunca sugerir / aceitar "Sem modelo informado" como marca.
      if (
        !marca.slug.includes("sem-modelo") &&
        marca.slug !== "sem-informacao"
      ) {
        out.marca = marca.slug;
        i += marca.consumidos;
        continue;
      }
    }

    out.resto.push(tok);
    i += 1;
  }

  return out;
}

/** Indica se o parser reconheceu ao menos um filtro útil. */
export function filtrosParserTemConteudo(f: FiltrosParser): boolean {
  return !!(
    f.local ||
    f.tipo ||
    f.marca ||
    f.modelo ||
    f.cor ||
    f.combustivel ||
    f.potencia ||
    f.especie ||
    f.eixos ||
    f.restricao ||
    f.exclusivos ||
    f.anoFab !== undefined ||
    f.anoMod !== undefined
  );
}
