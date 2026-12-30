/**
 * Estados vazios e “não encontrado” (município / estado / marca / 404).
 * Card centralizado, tipografia hierárquica e atalhos úteis.
 * Estilos em `estado-vazio-moderno.css` (não editar style.css / main.ts).
 */
import "./estado-vazio-moderno.css";

import { esc } from "./html";
import { linkMapa } from "./link-mapa";
import { HASH_DESTAQUES, hashRanking } from "./rotas";

export type VarianteEstadoVazio = "vazio" | "erro" | "offline" | "404";

export interface AcaoEstadoVazio {
  /** Rótulo do botão ou link de recuperação. */
  rotulo: string;
  /** Se definido, renderiza `<a href="…">`; senão, `<button type="button">`. */
  href?: string;
  /**
   * Atributos extras já escapados pelo chamador (ex.: `data-limpar`).
   * Preferir valores sem aspas; o helper escapa o conteúdo textual.
   */
  attrs?: string;
  /** Destaca o atalho principal (mapa, limpar filtros, etc.). */
  primaria?: boolean;
}

export interface OpcoesEstadoVazio {
  titulo: string;
  texto?: string;
  variante?: VarianteEstadoVazio;
  /** Uma ação (compatível com o helper antigo de skeleton). */
  acao?: AcaoEstadoVazio;
  /** Vários atalhos (preferível em páginas “não encontrado”). */
  acoes?: readonly AcaoEstadoVazio[];
  /**
   * Card de página (centralizado, largura confortável, título em heading).
   * Use em município/estado/marca ausentes e rotas inválidas.
   */
  pagina?: boolean;
}

function markupAcao(acao: AcaoEstadoVazio): string {
  const rotulo = esc(acao.rotulo.trim());
  if (!rotulo) return "";
  const extras = acao.attrs?.trim() ? ` ${acao.attrs.trim()}` : "";
  const primaria = acao.primaria ? " qc-estado-vazio-acao--primaria" : "";
  const classe = `qc-estado-vazio-acao${primaria}`;
  if (acao.href) {
    return (
      `<a class="${classe}" href="${esc(acao.href)}"${extras}>` +
      `${rotulo}</a>`
    );
  }
  return (
    `<button type="button" class="${classe}"${extras}>` + `${rotulo}</button>`
  );
}

function listaAcoes(opcoes: OpcoesEstadoVazio): AcaoEstadoVazio[] {
  const deLista = (opcoes.acoes ?? []).filter((a) => a.rotulo.trim());
  if (deLista.length) return [...deLista];
  if (opcoes.acao?.rotulo.trim()) return [opcoes.acao];
  return [];
}

/**
 * Estado vazio calmo (sem resultados, entidade ausente, erro ou offline)
 * com hierarquia limpa e atalhos opcionais de recuperação.
 */
export function renderizarEstadoVazio(opcoes: OpcoesEstadoVazio): string {
  const variante: VarianteEstadoVazio = opcoes.variante ?? "vazio";
  const pagina = !!opcoes.pagina;
  const titulo = esc(opcoes.titulo.trim() || "Nada por aqui");
  const texto = opcoes.texto?.trim() ? esc(opcoes.texto.trim()) : "";
  const acoes = listaAcoes(opcoes).map(markupAcao).filter(Boolean).join("");
  const atalhos = acoes
    ? `<footer class="qc-estado-vazio-atalhos">${acoes}</footer>`
    : "";
  const tituloTag = pagina ? "h2" : "p";
  const classes = [
    "qc-estado-vazio",
    `qc-estado-vazio--${variante}`,
    pagina ? "qc-estado-vazio--pagina" : "",
    "ev-moderno",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    `<article class="${classes}" role="status" aria-live="polite">` +
    `<span class="qc-estado-vazio-marca" aria-hidden="true"></span>` +
    `<${tituloTag} class="qc-estado-vazio-titulo">${titulo}</${tituloTag}>` +
    (texto ? `<p class="qc-estado-vazio-texto">${texto}</p>` : "") +
    atalhos +
    `</article>`
  );
}

/** Atalhos padrão: mapa (primário) + rankings. */
export function atalhosMapaERankings(): AcaoEstadoVazio[] {
  return [
    {
      rotulo: "Voltar ao mapa",
      href: linkMapa(),
      attrs: "data-voltar",
      primaria: true,
    },
    { rotulo: "Ver rankings", href: hashRanking(null) },
  ];
}

/** Atalhos para “nenhum resultado”: limpar filtros (botão) + mapa. */
export function atalhosNenhumResultado(
  attrsLimpar = "data-limpar-filtros",
): AcaoEstadoVazio[] {
  return [
    {
      rotulo: "Limpar filtros",
      attrs: attrsLimpar,
      primaria: true,
    },
    { rotulo: "Voltar ao mapa", href: linkMapa(), attrs: "data-voltar" },
  ];
}

/** Card de página: município inexistente. */
export function htmlMunicipioNaoEncontrado(codigo: string): string {
  return renderizarEstadoVazio({
    pagina: true,
    variante: "404",
    titulo: "Município não encontrado",
    texto: `Não há dados para o código ${codigo.trim() || "—"}. Confira o endereço ou volte ao mapa.`,
    acoes: [
      ...atalhosMapaERankings(),
      { rotulo: "Explorar destaques", href: HASH_DESTAQUES },
    ],
  });
}

/** Card de página: estado ou região inexistente. */
export function htmlTerritorioNaoEncontrado(
  oque: "Estado" | "Região",
  valor: string,
): string {
  const feminino = oque === "Região";
  const titulo = feminino ? "Região não encontrada" : "Estado não encontrado";
  const ref = valor.trim() || "—";
  return renderizarEstadoVazio({
    pagina: true,
    variante: "404",
    titulo,
    texto: `Não há página para “${ref}”. Confira o endereço ou escolha outro lugar no mapa.`,
    acoes: atalhosMapaERankings(),
  });
}

/** Card de página: marca ou modelo inexistente. */
export function htmlMarcaModeloNaoEncontrado(o: "Marca" | "Modelo"): string {
  const feminino = o === "Marca";
  return renderizarEstadoVazio({
    pagina: true,
    variante: "404",
    titulo: feminino ? "Marca não encontrada" : "Modelo não encontrado",
    texto:
      "Confira o endereço ou use a busca. Você também pode explorar o ranking de marcas e modelos.",
    acoes: [
      {
        rotulo: "Ver rankings",
        href: hashRanking(null),
        primaria: true,
      },
      { rotulo: "Voltar ao mapa", href: linkMapa(), attrs: "data-voltar" },
    ],
  });
}

/**
 * Card genérico de rota inválida / página ausente (404).
 * Útil quando o caminho existe no roteador mas a entidade não.
 */
export function htmlPaginaNaoEncontrada(
  texto = "Esse endereço não corresponde a nenhuma página. Volte ao mapa ou abra os rankings.",
): string {
  return renderizarEstadoVazio({
    pagina: true,
    variante: "404",
    titulo: "Página não encontrada",
    texto,
    acoes: atalhosMapaERankings(),
  });
}

/** Estado vazio de busca/filtro sem resultados. */
export function htmlNenhumResultado(opcoes?: {
  consulta?: string;
  texto?: string;
  attrsLimpar?: string;
  comLimpar?: boolean;
}): string {
  const q = opcoes?.consulta?.trim() ?? "";
  const titulo = q
    ? `Nenhum resultado para “${q}”`
    : "Nenhum resultado encontrado";
  const texto =
    opcoes?.texto?.trim() ||
    (q
      ? "Tente outro termo, limpe os filtros ou volte ao mapa."
      : "Nada corresponde aos filtros atuais. Ajuste a busca ou limpe os filtros.");
  const comLimpar = opcoes?.comLimpar !== false;
  return renderizarEstadoVazio({
    pagina: true,
    variante: "vazio",
    titulo,
    texto,
    acoes: comLimpar
      ? atalhosNenhumResultado(opcoes?.attrsLimpar)
      : [
          {
            rotulo: "Voltar ao mapa",
            href: linkMapa(),
            attrs: "data-voltar",
            primaria: true,
          },
          { rotulo: "Ver rankings", href: hashRanking(null) },
        ],
  });
}
