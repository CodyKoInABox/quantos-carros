/** Busca de municípios, marcas e modelos por nome, sem diferenciar acentos nem maiúsculas. */

import type { Municipios } from "./dados";
import type { IndiceMM } from "./mm";
import {
  hashEstado,
  hashMarca,
  hashModelo,
  hashMunicipio,
  hashRegiao,
  HASH_BRASIL,
  HASH_EXCLUSIVOS,
  HASH_PESQUISA,
} from "./rotas";
import { REGIOES } from "./regiao-estado-base";

export type TipoBusca =
  | "cidade"
  | "marca"
  | "modelo"
  | "estado"
  | "regiao"
  | "brasil"
  | "exclusivos"
  | "pesquisa";

export interface ItemBusca {
  tipo: TipoBusca;
  nome: string;
  /** Texto curto ao lado do nome: UF, "marca", "modelo · Chevrolet". */
  detalhe: string;
  hash: string;
  /** Nome normalizado, calculado uma vez. */
  chave: string;
  /** Outra forma aceita (ex.: "chevrolet onix" para o modelo Onix). */
  chave2?: string;
  /** Sinônimos normalizados (ex.: "luxo", "raridades" → Marcas exclusivas). */
  aliases?: string[];
  /** Desempate: maior primeiro (frota nacional para marca/modelo; 0 para cidade). */
  peso: number;
  /** Reboques e máquinas: aparecem depois dos veículos com a mesma qualidade de acerto. */
  secundario?: boolean;
  codigo?: string;
  uf?: string;
}

/**
 * Categorias de `#/exclusivos` na busca global.
 * IDs iguais aos de `CATALOGO_EXCLUSIVOS` / `?cat=` em `hashExclusivos`.
 */
export const CATEGORIAS_EXCLUSIVAS = [
  {
    id: "superesportivos",
    nome: "Superesportivos",
    aliases: ["superesportivos e hipercarros", "hipercarros"],
  },
  { id: "alto-luxo", nome: "Alto luxo" },
  {
    id: "esportivos-iconicos",
    nome: "Esportivos icônicos",
    aliases: ["esportivos e icones"],
  },
  { id: "eletricos-exclusivos", nome: "Elétricos exclusivos" },
  { id: "motos-exclusivas", nome: "Motos exclusivas" },
] as const;

/**
 * Países de origem de `#/exclusivos` na busca global.
 * Slugs iguais aos de `slugPaisOrigem` / `?pais=` em `hashExclusivosEstado`.
 * Mantido leve aqui (sem importar `exclusivos.ts`) — o bundle inicial já
 * carrega `busca.ts`.
 */
export const PAISES_EXCLUSIVOS = [
  {
    slug: "italia",
    nome: "Itália",
    aliases: ["italianos", "italianas", "carros italianos", "marcas italianas"],
  },
  {
    slug: "reino-unido",
    nome: "Reino Unido",
    aliases: [
      "ingleses",
      "inglesas",
      "britanicos",
      "britanicas",
      "inglaterra",
      "carros ingleses",
    ],
  },
  {
    slug: "alemanha",
    nome: "Alemanha",
    aliases: ["alemaes", "alemas", "carros alemaes", "marcas alemas"],
  },
  {
    slug: "eua",
    nome: "EUA",
    aliases: [
      "estados unidos",
      "americanos",
      "americanas",
      "carros americanos",
      "marcas americanas",
    ],
  },
  {
    slug: "franca",
    nome: "França",
    aliases: ["franceses", "francesas", "carros franceses"],
  },
  {
    slug: "china",
    nome: "China",
    aliases: ["chineses", "chinesas", "eletricos chineses", "carros chineses"],
  },
  {
    slug: "paises-baixos",
    nome: "Países Baixos",
    aliases: ["holanda", "holandeses", "holandesas"],
  },
  {
    slug: "eua-irlanda",
    nome: "EUA/Irlanda",
    aliases: ["irlanda", "irlandeses"],
  },
  {
    slug: "brasil",
    nome: "Brasil",
    aliases: [
      "brasileiros",
      "brasileiras",
      "nacionais",
      "fora de serie",
      "fora-de-serie",
    ],
  },
  {
    slug: "japao",
    nome: "Japão",
    aliases: ["japoneses", "japonesas", "carros japoneses"],
  },
  {
    slug: "coreia-do-sul",
    nome: "Coreia do Sul",
    aliases: ["coreanos", "coreanas", "sul-coreanos", "sul coreanos", "coreia"],
  },
] as const;

/** Hash `#/exclusivos?cat=<id>` (mesmo formato de `hashExclusivos` em exclusivos.ts). */
function hashCategoriaExclusivos(id: string): string {
  return HASH_EXCLUSIVOS + "?cat=" + id;
}

/** Hash `#/exclusivos?pais=<slug>` (mesmo formato de `hashExclusivosEstado`). */
function hashPaisExclusivos(slug: string): string {
  return HASH_EXCLUSIVOS + "?pais=" + slug;
}

/** Minúsculas, sem acentos e com espaços simples: "São  Paulo" → "sao paulo". */
export function normalizar(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/['’`-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Apelidos comuns de cidades (normalizados) → nome normalizado do município.
 * Espelha a Busca Global com o mínimo necessário na Home (bh, poa, bc…).
 */
export const APELIDOS_CIDADE_BUSCA: Readonly<Record<string, string>> = {
  bh: "belo horizonte",
  floripa: "florianopolis",
  poa: "porto alegre",
  cwb: "curitiba",
  sampa: "sao paulo",
  bc: "balneario camboriu",
};

/** Palavras de pergunta / frota que não ajudam no fuzzy da Home. */
const RUIDO_PERGUNTA_BUSCA = new Set([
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

/** Tipos de veículo usados como enchimento em perguntas naturais. */
const RUIDO_TIPO_VEICULO_BUSCA = new Set([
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

/**
 * Tokens que disparam intenção de `#/exclusivos` (mesmo espírito do
 * `pesquisa-parser` / Ctrl+K) — sem importar o parser (bundle inicial).
 */
const TOKEN_EXCLUSIVOS_BUSCA = new Set([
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

const TOKEN_MOTO_BUSCA = new Set([
  "moto",
  "motos",
  "motocicleta",
  "motocicletas",
]);

const TOKEN_CARRO_BUSCA = new Set([
  "carro",
  "carros",
  "veiculo",
  "veiculos",
  "automovel",
  "automoveis",
  "auto",
  "autos",
]);

/** Brasil / frota nacional (além de “brasil”) — alinhado ao parser. */
const TOKEN_BRASIL_BUSCA = new Set([
  "brasil",
  "brasileiro",
  "brasileira",
  "brasileiros",
  "brasileiras",
  "nacional",
  "pais",
]);

/** Enchimento de página / ranking (“ranking de carros exclusivos”). */
const RUIDO_PAGINA_BUSCA = new Set(["ranking", "rankings", "top"]);

/** Enchimento geográfico (“na região sul”) — não vira residual. */
const RUIDO_GEO_BUSCA = new Set([
  "regiao",
  "regioes",
  "estado",
  "estados",
  "municipio",
  "municipios",
  "capital",
  "capitais",
]);

/** Preposições/artigos — só removidos nas pontas após limpar o ruído. */
const STOPWORDS_BUSCA = new Set([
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
]);

/** Recorte de exclusivos na busca da Home (carros ≠ motos). */
export type ExclusivosBusca = "carros" | "motos";

/** Local geográfico resolvido para `#/exclusivos?…`. */
export type LocalExclusivosBusca = {
  tipo: "brasil" | "regiao" | "uf" | "municipio";
  /** Código IBGE, sigla UF, slug de região ou "brasil". */
  valor: string;
  /** Rótulo legível (ex.: "Curitiba (PR)", "Sul", "SP"). */
  rotulo: string;
};

/**
 * Normaliza pontuação de pergunta e acentos: "Curitiba??" → "curitiba".
 * Espelha o espírito de `normalizarConsultaNatural` (busca-global-intencao),
 * sem importá-la — o bundle inicial já carrega `busca.ts`.
 */
export function normalizarConsultaBusca(consulta: string): string {
  return normalizar(
    consulta
      .replace(/[?!¿¡]+/g, " ")
      .replace(/[.,;:]+/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

/**
 * Detecta recorte de exclusivos a partir dos tokens (Home).
 * Motos só quando a consulta fala em moto sem carro; caso contrário carros.
 * Espelha `detectarExclusivosParser` sem importar o parser.
 */
export function detectarExclusivosBusca(
  tokens: readonly string[],
): ExclusivosBusca | null {
  const set = new Set(tokens);
  let temExclusivo = false;
  for (const t of TOKEN_EXCLUSIVOS_BUSCA) {
    if (set.has(t)) {
      temExclusivo = true;
      break;
    }
  }
  if (!temExclusivo) return null;
  let temMoto = false;
  for (const t of TOKEN_MOTO_BUSCA) {
    if (set.has(t)) {
      temMoto = true;
      break;
    }
  }
  let temCarro = false;
  for (const t of TOKEN_CARRO_BUSCA) {
    if (set.has(t)) {
      temCarro = true;
      break;
    }
  }
  if (temMoto && !temCarro) return "motos";
  return "carros";
}

/**
 * Hash de `#/exclusivos` alinhado a `hrefExclusivosDoParser`:
 * preserva cidade/UF/região e separa carros ≠ motos.
 */
export function hashExclusivosDaBusca(
  grupo: ExclusivosBusca,
  local?: LocalExclusivosBusca | null,
): string {
  const p = new URLSearchParams();
  if (grupo === "motos") p.set("cat", "motos-exclusivas");
  if (local?.tipo === "municipio") p.set("cidade", local.valor);
  else if (local?.tipo === "uf") p.set("uf", local.valor.toLowerCase());
  else if (local?.tipo === "regiao") p.set("regiao", local.valor);
  const q = p.toString();
  return HASH_EXCLUSIVOS + (q ? "?" + q : "");
}

/** Base nacional do grupo (sem cidade/UF/região). */
export function baseExclusivosDaBusca(href: string): string {
  return href.includes("cat=motos-exclusivas")
    ? HASH_EXCLUSIVOS + "?cat=motos-exclusivas"
    : HASH_EXCLUSIVOS;
}

/** True se o hash de exclusivos carrega cidade, UF ou região. */
export function exclusivosComRecorteLocalBusca(href: string): boolean {
  if (!href.startsWith(HASH_EXCLUSIVOS)) return false;
  return (
    href.includes("cidade=") || href.includes("uf=") || href.includes("regiao=")
  );
}

function ehRuidoTokenExclusivosBusca(tok: string): boolean {
  return (
    STOPWORDS_BUSCA.has(tok) ||
    RUIDO_PERGUNTA_BUSCA.has(tok) ||
    RUIDO_PAGINA_BUSCA.has(tok) ||
    RUIDO_GEO_BUSCA.has(tok) ||
    TOKEN_EXCLUSIVOS_BUSCA.has(tok) ||
    TOKEN_CARRO_BUSCA.has(tok) ||
    TOKEN_MOTO_BUSCA.has(tok)
  );
}

/**
 * Resolve local geográfico no índice da Home (cidade / UF / região / Brasil).
 * Ordem alinhada ao parser: região → UF → município; Brasil por token.
 */
export function resolverLocalExclusivosBusca(
  tokens: readonly string[],
  indice: readonly ItemBusca[],
): LocalExclusivosBusca | null {
  for (const tok of tokens) {
    if (TOKEN_BRASIL_BUSCA.has(tok)) {
      return { tipo: "brasil", valor: "brasil", rotulo: "Brasil" };
    }
  }

  const regioes = indice.filter((i) => i.tipo === "regiao");
  const estados = indice.filter((i) => i.tipo === "estado");
  const cidades = indice.filter((i) => i.tipo === "cidade");

  const casarFrase = (frase: string): LocalExclusivosBusca | null => {
    if (!frase) return null;
    for (const r of regioes) {
      if (r.chave === frase) {
        const slug =
          REGIOES.find((x) => normalizar(x.nome) === frase)?.slug ??
          frase.replace(/\s+/g, "-");
        return { tipo: "regiao", valor: slug, rotulo: r.nome };
      }
    }
    for (const e of estados) {
      if (e.chave === frase || e.chave2 === frase) {
        const uf = (e.chave2 ?? "").toUpperCase() || e.detalhe;
        return {
          tipo: "uf",
          valor: (e.chave2 ?? uf).toLowerCase(),
          rotulo: e.chave2 ? e.chave2.toUpperCase() : e.nome,
        };
      }
    }
    for (const c of cidades) {
      if (!c.codigo) continue;
      if (c.codigo === frase || c.chave === frase) {
        return {
          tipo: "municipio",
          valor: c.codigo,
          rotulo: c.uf ? `${c.nome} (${c.uf})` : c.nome,
        };
      }
      if (c.chave2 && c.chave2 === frase) {
        return {
          tipo: "municipio",
          valor: c.codigo,
          rotulo: c.uf ? `${c.nome} (${c.uf})` : c.nome,
        };
      }
      if (c.aliases?.some((a) => a === frase)) {
        return {
          tipo: "municipio",
          valor: c.codigo,
          rotulo: c.uf ? `${c.nome} (${c.uf})` : c.nome,
        };
      }
    }
    return null;
  };

  // Frase mais longa primeiro; empate: primeira ocorrência nos tokens.
  for (let n = Math.min(4, tokens.length); n >= 1; n--) {
    for (let i = 0; i <= tokens.length - n; i++) {
      const fatia = tokens.slice(i, i + n);
      if (fatia.every((t) => ehRuidoTokenExclusivosBusca(t))) continue;
      if (fatia.every((t) => TOKEN_BRASIL_BUSCA.has(t))) continue;
      const frase = fatia.join(" ");
      const local = casarFrase(frase);
      if (local) return local;
    }
  }
  return null;
}

/**
 * Singularização leve de token de marca (pt-BR), sem importar o parser
 * (bundle inicial). Cobre ferraris→ferrari, porsches→porsche, bmws→bmw.
 */
export function singularizarTokenMarcaBusca(token: string): string {
  const n = normalizar(token);
  if (!n || n.length <= 2) return n;
  if (n.endsWith("ches") && n.length > 5) return n.slice(0, -1);
  if (n.endsWith("is") && n.length > 3 && !n.endsWith("ais")) {
    return n.slice(0, -1);
  }
  if (n.endsWith("es") && n.length > 3) return n.slice(0, -2);
  if (n.endsWith("s") && !n.endsWith("ss") && n.length > 3) {
    return n.slice(0, -1);
  }
  return n;
}

/** Formas candidatas de um token de marca (original + singular). */
function formasTokenMarcaBusca(token: string): string[] {
  const t = normalizar(token);
  if (!t) return [];
  const s = singularizarTokenMarcaBusca(t);
  return s && s !== t ? [t, s] : [t];
}

/**
 * Hash `#/pesquisa?marca=…&local=…` alinhado a `hashPesquisaDeFiltros`
 * (sem importar o motor global — bundle inicial).
 */
export function hashPesquisaMarcaLocalDaBusca(
  marcaSlug: string,
  local: LocalExclusivosBusca,
  consulta = "",
): string {
  const p = new URLSearchParams();
  if (local.tipo === "municipio") p.set("local", "municipio:" + local.valor);
  else if (local.tipo === "uf")
    p.set("local", "uf:" + local.valor.toLowerCase());
  else if (local.tipo === "regiao") p.set("local", "regiao:" + local.valor);
  p.set("marca", marcaSlug);
  const qq = consulta.trim().slice(0, 120);
  if (qq) p.set("q", qq);
  const qs = p.toString().replace(/\+/g, "%20");
  return HASH_PESQUISA + (qs ? "?" + qs : "");
}

/**
 * Resolve marca no índice da Home a partir dos tokens (com plural leve).
 * Prefere acerto exato da chave; desempate por peso (frota).
 */
export function resolverMarcaDaBusca(
  tokens: readonly string[],
  indice: readonly ItemBusca[],
): ItemBusca | null {
  const marcas = indice.filter((i) => i.tipo === "marca" && !i.secundario);
  if (!marcas.length) return null;
  let melhor: { item: ItemBusca; nota: number } | null = null;
  for (const tok of tokens) {
    if (ehRuidoTokenExclusivosBusca(tok)) continue;
    if (TOKEN_BRASIL_BUSCA.has(tok)) continue;
    for (const forma of formasTokenMarcaBusca(tok)) {
      for (const m of marcas) {
        let nota = 9;
        if (m.chave === forma) nota = 0;
        else if (m.chave.startsWith(forma) && forma.length >= 3) nota = 1;
        else if (forma.length >= 4 && m.chave.includes(forma)) nota = 2;
        if (nota === 9) continue;
        if (
          !melhor ||
          nota < melhor.nota ||
          (nota === melhor.nota && m.peso > melhor.item.peso)
        ) {
          melhor = { item: m, nota };
        }
      }
    }
  }
  return melhor && melhor.nota <= 1 ? melhor.item : null;
}

/**
 * Sugestão composta marca + local → `#/pesquisa?…` na busca da Home.
 * Só quando a consulta cita as duas intenções (cidade, UF ou região).
 * Brasil sozinho não gera composto (fica `#/marca/…` / frota nacional).
 */
export function itemMarcaLocalDaBusca(
  consulta: string,
  indice: readonly ItemBusca[],
): ItemBusca | null {
  const n = normalizarConsultaBusca(consulta);
  if (!n) return null;
  const tokens = n.split(" ").filter(Boolean);
  // Exclusivos têm atalho próprio — não misturar com marca+local.
  if (detectarExclusivosBusca(tokens)) return null;

  const local = resolverLocalExclusivosBusca(tokens, indice);
  if (!local || local.tipo === "brasil") return null;

  const marca = resolverMarcaDaBusca(tokens, indice);
  if (!marca) return null;

  // Exige intenção geográfica explícita (em/no/na… ou consulta com 2+ tokens
  // além da marca) — “ferrari” sozinha não vira pesquisa composta.
  const temPrepGeo = tokens.some((t) =>
    ["em", "no", "na", "nos", "nas", "do", "da", "dos", "das"].includes(t),
  );
  if (!temPrepGeo && tokens.length < 2) return null;
  // Sem preposição: só se sobrar token de local além da marca
  // (“ferrari sp”, “porsche sul”).
  if (!temPrepGeo) {
    const formasMarca = new Set(formasTokenMarcaBusca(marca.chave));
    const outros = tokens.filter((t) => {
      for (const f of formasTokenMarcaBusca(t)) {
        if (formasMarca.has(f) || marca.chave === f) return false;
      }
      return !ehRuidoTokenExclusivosBusca(t);
    });
    if (!outros.length) return null;
  }

  const slug = marca.hash.startsWith("#/marca/")
    ? marca.hash.slice("#/marca/".length)
    : marca.chave;
  const hash = hashPesquisaMarcaLocalDaBusca(slug, local, consulta.trim());
  const nome =
    local.tipo === "regiao"
      ? `${marca.nome} no ${local.rotulo}`
      : `${marca.nome} em ${local.rotulo}`;

  return {
    tipo: "pesquisa",
    nome,
    detalhe: "pesquisa avançada",
    hash,
    chave: normalizar(nome),
    peso: 6,
  };
}

/**
 * Sugestão de `#/exclusivos` para a busca da Home (dropdown).
 * Rótulos claros em pt-BR; carros e motos estritamente separados.
 * Sem cidade/UF/região, não engole categorias/países com match exato
 * (ex.: “alto luxo”, “elétricos exclusivos”, “itália”).
 */
export function itemExclusivosDaBusca(
  consulta: string,
  indice: readonly ItemBusca[],
): ItemBusca | null {
  const n = normalizarConsultaBusca(consulta);
  if (!n) return null;
  const tokens = n.split(" ").filter(Boolean);
  const grupo = detectarExclusivosBusca(tokens);
  if (!grupo) return null;

  const local = resolverLocalExclusivosBusca(tokens, indice);
  const hash = hashExclusivosDaBusca(grupo, local);

  // Nacional (ou Brasil): só sobe o atalho se não houver categoria/país
  // com nome ou sinônimo exatamente igual à consulta.
  if (!local || local.tipo === "brasil") {
    for (const item of indice) {
      if (item.tipo !== "exclusivos") continue;
      if (item.hash === hash) continue;
      const exato =
        item.chave === n || (item.aliases?.some((a) => a === n) ?? false);
      if (exato) return null;
    }
  }

  const grupoNome =
    grupo === "motos" ? "Motos exclusivas" : "Carros exclusivos";

  let nome = grupoNome;
  let detalhe = "página · exclusivos";
  if (local && local.tipo !== "brasil") {
    nome =
      local.tipo === "regiao"
        ? `${grupoNome} no ${local.rotulo}`
        : `${grupoNome} em ${local.rotulo}`;
    detalhe =
      local.tipo === "municipio"
        ? "seção · exclusivos da cidade"
        : local.tipo === "uf"
          ? "seção · exclusivos do estado"
          : "seção · exclusivos da região";
  } else if (local?.tipo === "brasil") {
    detalhe = `ranking · ${grupo === "motos" ? "motos exclusivas" : "carros exclusivos"} no Brasil`;
  }

  return {
    tipo: "exclusivos",
    nome,
    detalhe,
    hash,
    chave: normalizar(nome),
    peso: 5,
  };
}

/**
 * Remove ruído de perguntas naturais em pt-BR antes de pontuar.
 * Ex.: "quantos carros em curitiba?" → "curitiba"; "frota de campinas" → "campinas".
 * Com exclusivos (“carros exclusivos em curitiba”), deixa o local residual
 * para o fuzzy achar a cidade/UF — a sugestão `#/exclusivos?…` vem à parte.
 * Sem ruído, devolve a consulta normalizada intacta (busca por nome/UF/código/apelido).
 */
export function limparConsultaBusca(consulta: string): string {
  const n = normalizarConsultaBusca(consulta);
  if (!n) return "";
  const tokens = n.split(" ").filter(Boolean);
  const grupoExc = detectarExclusivosBusca(tokens);
  // Só limpa quando há pergunta/frota (“quantos…”, “frota de…”) ou exclusivos.
  // Assim “motos exclusivas” / “carros de luxo” continuam intactos se só sobrar ruído.
  const temPergunta = tokens.some((t) => RUIDO_PERGUNTA_BUSCA.has(t));
  if (!temPergunta && !grupoExc) return n;

  const restos = tokens.filter((t) => {
    if (RUIDO_PERGUNTA_BUSCA.has(t)) return false;
    if (RUIDO_TIPO_VEICULO_BUSCA.has(t)) return false;
    if (grupoExc && TOKEN_EXCLUSIVOS_BUSCA.has(t)) return false;
    if (grupoExc && RUIDO_PAGINA_BUSCA.has(t)) return false;
    if (grupoExc && RUIDO_GEO_BUSCA.has(t)) return false;
    return true;
  });
  while (restos.length && STOPWORDS_BUSCA.has(restos[0]!)) restos.shift();
  while (restos.length && STOPWORDS_BUSCA.has(restos[restos.length - 1]!)) {
    restos.pop();
  }
  const limpo = restos.join(" ");
  // Se só sobrou ruído, mantém a consulta original (não regressa fuzzy).
  return limpo || n;
}

function aliasesDeMunicipio(chaveNome: string): string[] | undefined {
  const aliases: string[] = [];
  for (const [apelido, alvo] of Object.entries(APELIDOS_CIDADE_BUSCA)) {
    if (alvo === chaveNome) aliases.push(apelido);
  }
  return aliases.length ? aliases : undefined;
}

/** Monta o índice de busca a partir de municipios.json. */
export function criarIndice(municipios: Municipios): ItemBusca[] {
  return Object.entries(municipios).map(([codigo, m]) => {
    const chave = normalizar(m.nome);
    const aliases = aliasesDeMunicipio(chave);
    return {
      tipo: "cidade" as const,
      codigo,
      nome: m.nome,
      uf: m.uf,
      detalhe: m.uf,
      hash: hashMunicipio(codigo, m.nome),
      chave,
      // "curitiba pr" / "campinas sp" — mesmo espírito da Busca Global.
      chave2: normalizar(`${m.nome} ${m.uf}`),
      ...(aliases ? { aliases } : {}),
      peso: 0,
    };
  });
}

/** Estados (nome e sigla) e regiões, para a busca do topo. */
export function criarIndiceLugares(ufs: Record<string, string>): ItemBusca[] {
  const out: ItemBusca[] = [
    {
      tipo: "brasil",
      nome: "Brasil",
      detalhe: "visão geral do país",
      hash: HASH_BRASIL,
      chave: "brasil",
      peso: 3,
    },
  ];
  out.push(
    ...REGIOES.map((r): ItemBusca => ({
      tipo: "regiao" as const,
      nome: r.nome,
      detalhe: "região",
      hash: hashRegiao(r.slug),
      chave: normalizar(r.nome),
      peso: 2,
    })),
  );
  for (const [uf, nome] of Object.entries(ufs)) {
    out.push({
      tipo: "estado",
      nome,
      detalhe: `estado · ${uf}`,
      hash: hashEstado(uf),
      chave: normalizar(nome),
      chave2: uf.toLowerCase(),
      peso: 1,
    });
  }
  return out;
}

/**
 * Seção Marcas exclusivas, categorias (`?cat=`) e países de origem (`?pais=`).
 * Sinônimos só na seção-pai e nos países — categorias batem pelo nome (e
 * aliases curtos). Nomes de país com prefixo "Exclusivos ·" evitam confusão
 * com municípios brasileiros (ex.: Franca).
 */
export function criarIndiceExclusivos(): ItemBusca[] {
  const secao: ItemBusca = {
    tipo: "exclusivos",
    nome: "Marcas exclusivas",
    detalhe: "seção · marcas exclusivas",
    hash: HASH_EXCLUSIVOS,
    chave: "marcas exclusivas",
    aliases: [
      "exclusivos",
      "carros de luxo",
      "luxo",
      "raridades",
      "marcas exclusivas",
    ],
    peso: 4,
  };
  const cats: ItemBusca[] = CATEGORIAS_EXCLUSIVAS.map((c) => {
    const aliases =
      "aliases" in c && c.aliases.length
        ? c.aliases.map((a) => normalizar(a))
        : undefined;
    return {
      tipo: "exclusivos" as const,
      nome: c.nome,
      detalhe: "categoria · exclusivos",
      hash: hashCategoriaExclusivos(c.id),
      chave: normalizar(c.nome),
      aliases,
      peso: 3,
    };
  });
  const paises: ItemBusca[] = PAISES_EXCLUSIVOS.map((p) => ({
    tipo: "exclusivos" as const,
    nome: "Exclusivos · " + p.nome,
    detalhe: "marcas exclusivas · país",
    hash: hashPaisExclusivos(p.slug),
    chave: normalizar(p.nome),
    aliases: p.aliases.map((a) => normalizar(a)),
    peso: 2,
  }));
  return [secao, ...cats, ...paises];
}

/** Itens de marca e modelo a partir do índice de marca/modelo (sem "sem informação"). */
export function criarIndiceVeiculos(
  mm: Pick<IndiceMM, "marcas" | "modelos">,
): ItemBusca[] {
  const out: ItemBusca[] = [];
  for (const m of mm.marcas) {
    if (m.grupo === "sem_informacao") continue;
    out.push({
      tipo: "marca",
      nome: m.nome,
      detalhe: m.grupo === "reboque" ? "marca de reboques" : "marca",
      hash: hashMarca(m.slug),
      chave: normalizar(m.nome),
      peso: m.total,
      secundario: m.grupo !== "veiculo",
    });
  }
  for (const m of mm.modelos) {
    if (m.grupo === "sem_informacao") continue;
    const marca = mm.marcas[m.marca]!;
    out.push({
      tipo: "modelo",
      nome: m.nome,
      detalhe: `modelo · ${marca.nome}`,
      hash: hashModelo(marca.slug, m.slug),
      chave: normalizar(m.nome),
      chave2: normalizar(`${marca.nome} ${m.nome}`),
      peso: m.total,
      secundario: m.grupo !== "veiculo",
    });
  }
  return out;
}

function notaChave(chave: string, q: string): number {
  const i = chave.indexOf(q);
  if (i < 0) return 9;
  return chave === q ? 0 : i === 0 ? 1 : chave[i - 1] === " " ? 2 : 3;
}

/**
 * Busca itens cujo nome contém a consulta.
 * Ordem: nome igual, nome começa com a consulta, alguma palavra começa com a
 * consulta, resto. Empates: maior peso, depois ordem alfabética.
 * Aceita perguntas naturais em pt-BR (“quantos carros em…”, “frota de…”).
 * Com exclusivos (“carros exclusivos em curitiba”), o 1º resultado é o
 * atalho `#/exclusivos?…` (alinhado a Ctrl+K / `#/pesquisa`).
 * Com marca + local (“quantas ferraris em são paulo”), o 1º é o atalho
 * `#/pesquisa?marca=…&local=…`.
 */
export function buscar(
  indice: ItemBusca[],
  consulta: string,
  limite = 8,
): ItemBusca[] {
  const sugestaoExc = itemExclusivosDaBusca(consulta, indice);
  const sugestaoMarcaLocal = sugestaoExc
    ? null
    : itemMarcaLocalDaBusca(consulta, indice);
  let q = limparConsultaBusca(consulta);
  // Composto marca+local: residual fuzzy = marca singular (ex.: “ferrari”),
  // para `#/marca/ferrari` aparecer como 2º sem perder o atalho composto.
  if (sugestaoMarcaLocal) {
    const slug = sugestaoMarcaLocal.hash.match(/[?&]marca=([^&]+)/)?.[1];
    if (slug) q = decodeURIComponent(slug);
  }
  if (!q && !sugestaoExc && !sugestaoMarcaLocal) return [];
  const achados: { item: ItemBusca; nota: number }[] = [];
  if (q) {
    for (const item of indice) {
      let nota = notaChave(item.chave, q);
      // Código IBGE digitado por inteiro (7 dígitos).
      if (item.codigo && item.codigo === q) nota = 0;
      // Na forma "marca modelo" só vale acerto no começo de palavra ("chamonix s90" não acha "onix").
      // Cidades: chave2 é "nome uf" — só exato/prefixo (evita "sp" listar todas as cidades).
      if (item.chave2) {
        const n2 = notaChave(item.chave2, q);
        const limiar = item.tipo === "cidade" ? 1 : 2;
        if (n2 <= limiar) nota = Math.min(nota, n2);
      }
      if (item.aliases) {
        for (const a of item.aliases) {
          nota = Math.min(nota, notaChave(a, q));
        }
      }
      const aliasExato = item.aliases?.some((a) => a === q) ?? false;
      // Sigla de estado igual à consulta ("sp" → São Paulo) vem antes de marcas/modelos com o mesmo nome.
      if (
        ((item.tipo === "estado" && item.chave2 === q) ||
          ((item.tipo === "estado" || item.tipo === "regiao") &&
            item.chave === q)) &&
        (item.secundario ? nota + 0.5 : nota) > -1
      )
        nota = -1;
      // "brasil" digitado por inteiro leva primeiro à visão geral do país.
      else if (item.tipo === "brasil" && item.chave === q) nota = -2;
      // Seção/categoria de exclusivos com nome ou sinônimo exato sobe ao topo.
      else if (item.tipo === "exclusivos" && (item.chave === q || aliasExato))
        nota = -1.5;
      else if (nota === 9) continue;
      else if (item.secundario) nota += 0.5;
      achados.push({ item, nota });
    }
  }
  achados.sort(
    (a, b) =>
      a.nota - b.nota ||
      b.item.peso - a.item.peso ||
      a.item.chave.localeCompare(b.item.chave, "pt-BR"),
  );
  let itens = achados.map((a) => a.item);
  if (sugestaoExc) {
    const baseLocal = exclusivosComRecorteLocalBusca(sugestaoExc.hash)
      ? baseExclusivosDaBusca(sugestaoExc.hash)
      : null;
    itens = itens.filter((it) => {
      if (it.hash === sugestaoExc.hash) return false;
      if (baseLocal && it.hash === baseLocal) return false;
      return true;
    });
    itens = [sugestaoExc, ...itens];
  } else if (sugestaoMarcaLocal) {
    itens = itens.filter((it) => it.hash !== sugestaoMarcaLocal.hash);
    itens = [sugestaoMarcaLocal, ...itens];
  }
  return itens.slice(0, limite);
}

/**
 * Próximo índice ativo ao navegar com as setas. -1 = nenhum.
 * Desce de -1 para 0; sobe de 0 para o último (circular).
 */
export function moverAtivo(
  atual: number,
  direcao: 1 | -1,
  total: number,
): number {
  if (total <= 0) return -1;
  if (atual < 0) return direcao === 1 ? 0 : total - 1;
  return (atual + direcao + total) % total;
}

/** Limita a quantidade por tipo, mantendo a ordem (evita 8 modelos e nenhuma cidade). */
export function limitarPorTipo(
  itens: ItemBusca[],
  porTipo: number,
  limite: number,
): ItemBusca[] {
  const conta = new Map<TipoBusca, number>();
  const out: ItemBusca[] = [];
  for (const it of itens) {
    const n = conta.get(it.tipo) ?? 0;
    if (n >= porTipo) continue;
    conta.set(it.tipo, n + 1);
    out.push(it);
    if (out.length >= limite) break;
  }
  return out;
}
