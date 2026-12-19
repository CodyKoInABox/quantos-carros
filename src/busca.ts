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
} from "./rotas";
import { REGIOES } from "./regiao-estado-base";

export type TipoBusca =
  "cidade" | "marca" | "modelo" | "estado" | "regiao" | "brasil" | "exclusivos";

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

/** Monta o índice de busca a partir de municipios.json. */
export function criarIndice(municipios: Municipios): ItemBusca[] {
  return Object.entries(municipios).map(([codigo, m]) => ({
    tipo: "cidade" as const,
    codigo,
    nome: m.nome,
    uf: m.uf,
    detalhe: m.uf,
    hash: hashMunicipio(codigo, m.nome),
    chave: normalizar(m.nome),
    peso: 0,
  }));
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
 */
export function buscar(
  indice: ItemBusca[],
  consulta: string,
  limite = 8,
): ItemBusca[] {
  const q = normalizar(consulta);
  if (!q) return [];
  const achados: { item: ItemBusca; nota: number }[] = [];
  for (const item of indice) {
    let nota = notaChave(item.chave, q);
    // Na forma "marca modelo" só vale acerto no começo de palavra ("chamonix s90" não acha "onix").
    if (item.chave2) {
      const n2 = notaChave(item.chave2, q);
      if (n2 <= 2) nota = Math.min(nota, n2);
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
  achados.sort(
    (a, b) =>
      a.nota - b.nota ||
      b.item.peso - a.item.peso ||
      a.item.chave.localeCompare(b.item.chave, "pt-BR"),
  );
  return achados.slice(0, limite).map((a) => a.item);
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
