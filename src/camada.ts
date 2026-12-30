/** O que o mapa está pintando: um tipo de veículo (arquivo por tipo) ou uma marca/modelo. */

import "./dim-mapa-moderno.css";

import type { Dados } from "./dados";
import { esc } from "./html";
import { montarGeografia, somarCidades } from "./mm-geo-base";
import type { Geografia } from "./mm-geo-base";
import { hashMarca, hashModelo } from "./rotas";
import type { FiltroVeiculo, Metrica, Tipo } from "./selecao";

export interface Camada {
  /** Nome no balão do mapa: "Veículos (total)", "Automóvel", "Chevrolet Onix". */
  nome: string;
  /** Base do título da legenda: "Total de veículos", "Automóvel", "Chevrolet Onix". */
  titulo: string;
  /** Quantidade por código IBGE. */
  base: Map<string, number>;
  /** Página da marca/modelo, quando a camada é um filtro de veículo. */
  pagina: string | null;
  /** Mostra "% da frota" no balão mesmo sem página (filtro de dimensão). */
  participacao?: boolean;
}

export function camadaDoTipo(
  tipos: Tipo[],
  coluna: string,
  base: Map<string, number>,
): Camada {
  const rotulo = tipos.find((t) => t.coluna === coluna)?.rotulo ?? coluna;
  const total = coluna === "TOTAL";
  return {
    nome: total ? "Veículos (total)" : rotulo,
    titulo: total ? "Total de veículos" : rotulo,
    base,
    pagina: null,
  };
}

export function tituloDaLegenda(c: Camada, metrica: Metrica): string {
  if (metrica === "por1000") return `${c.titulo} por 1.000 habitantes`;
  if (metrica === "pct") return `${c.titulo} (% da frota)`;
  return c.titulo;
}

export interface OpcoesStatusCamada {
  /** Inclui botão "Limpar filtro". */
  limpar?: boolean;
  /** Link "ver página" quando a camada tem `pagina`. */
  verPagina?: boolean;
}

/**
 * Status escaneável da camada ativa no mapa (“Mostrando …” + ações).
 * HTML escapado; classes alinhadas a `dim-mapa-moderno.css`.
 */
export function htmlStatusCamadaAtiva(
  c: Pick<Camada, "nome" | "pagina">,
  op: OpcoesStatusCamada = {},
): string {
  const limpar = op.limpar !== false;
  const verPagina = op.verPagina !== false && !!c.pagina;
  const partes: string[] = [`Mostrando <strong>${esc(c.nome)}</strong>`];
  if (verPagina) partes.push(`<a href="${esc(c.pagina!)}">ver página</a>`);
  if (limpar)
    partes.push(
      `<button type="button" class="filtro-limpar dim-mapa-limpar">Limpar filtro</button>`,
    );
  return (
    `<p class="dim-mapa-status filtro-ativo" role="status">` +
    partes.join(" · ") +
    `</p>`
  );
}

/** Quantidade por código para todos os municípios (0 onde não há nenhum). */
export function valoresPorPosicao(
  geo: Pick<Geografia, "codigos">,
  porPosicao: Map<number, number>,
): Map<string, number> {
  return new Map(geo.codigos.map((c, p) => [c, porPosicao.get(p) ?? 0]));
}

let geoCache: { dados: Dados; geo: Geografia } | null = null;
const cache = new Map<string, Promise<Camada | null>>();

/** Carrega a camada da marca/modelo (null se o slug não existir). Fica em cache. */
export function carregarCamadaVeiculo(
  dados: Dados,
  f: FiltroVeiculo,
): Promise<Camada | null> {
  const chave = `${f.marca}/${f.modelo ?? ""}`;
  let p = cache.get(chave);
  if (!p) {
    p = (async () => {
      // `mm` só entra quando há filtro de marca/modelo (fora do index).
      const { carregarIndice, carregarMarca } = await import("./mm");
      const indice = await carregarIndice();
      const marca = indice.marcas.find((m) => m.slug === f.marca);
      if (!marca) return null;
      const modelo = f.modelo
        ? indice.modelos.find(
            (m) => m.marca === marca.id && m.slug === f.modelo,
          )
        : undefined;
      if (f.modelo && !modelo) return null;
      const arq = await carregarMarca(indice, marca.id);
      const listas = arq.modelos
        .filter((m) => !modelo || m.modelo === modelo.id)
        .map((m) => m.cidades);
      if (geoCache?.dados !== dados)
        geoCache = { dados, geo: montarGeografia(dados) };
      const nome = modelo ? `${marca.nome} ${modelo.nome}` : marca.nome;
      return {
        nome,
        titulo: nome,
        base: valoresPorPosicao(geoCache.geo, somarCidades(listas)),
        pagina: modelo
          ? hashModelo(marca.slug, modelo.slug)
          : hashMarca(marca.slug),
      };
    })();
    cache.set(chave, p);
    p.catch(() => cache.delete(chave));
  }
  return p;
}
