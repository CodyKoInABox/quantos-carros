/**
 * Compartilhamento nativo (Web Share API) com fallback para copiar o link
 * e feedback via toast. Normaliza deep-links (query limpa) e monta textos
 * pt-BR contextuais. Sem dependências externas.
 */

import "./compartilhar-moderno.css";
import "./acoes-compartilhar-ux-moderno.css";
import { copiarTexto } from "./clipboard";
import { lerComModeloDoHash, SUFIXO_COM_MODELO_ATIVO } from "./dados-mm";
import { lerRota } from "./rotas";
import { mostrarToast } from "./toast";
import { NOME_SITE, tituloPagina } from "./titulos";

/** Mensagem do toast quando o link foi copiado (fallback). */
export const TEXTO_LINK_COPIADO = "Link copiado para a área de transferência";

/** Mensagem do toast quando share e clipboard falham. */
export const TEXTO_COMPARTILHAR_FALHOU = "Não foi possível compartilhar o link";

export const ROTULO_COMPARTILHAR = "Compartilhar";
export const ROTULO_COPIAR_LINK = "Copiar link";
export const TITLE_COMPARTILHAR = "Compartilhar esta página";
export const TITLE_COPIAR_LINK = "Copiar o link desta página";

export type ResultadoCompartilhar =
  "compartilhado" | "copiado" | "cancelado" | "falhou";

export type OpcoesCompartilhar = {
  titulo: string;
  texto?: string;
  url: string;
};

type NavShare = {
  share?: (data: ShareData) => Promise<void>;
  canShare?: (data: ShareData) => boolean;
  clipboard?: { writeText(texto: string): Promise<void> };
};

function ehAbortError(erro: unknown): boolean {
  if (!erro || typeof erro !== "object") return false;
  const e = erro as { name?: string; code?: number };
  return e.name === "AbortError" || e.code === 20;
}

/** Separa caminho e query de um hash (`#/path?a=1` → `["#/path", "a=1"]`). */
export function partesHashCompartilhar(hash: string): [string, string] {
  const i = hash.indexOf("?");
  return i < 0 ? [hash, ""] : [hash.slice(0, i), hash.slice(i + 1)];
}

/**
 * Valores de query que são redundantes (padrão / desligado) e podem sair
 * do link compartilhado sem mudar o significado da página.
 */
function valorQueryRedundante(
  chave: string,
  valor: string,
  caminho: string,
): boolean {
  if (!valor) return true;

  // Em `#/comparar/modelos`, `com_modelo` não se aplica (nem `=1` residual).
  if (chave === "com_modelo" && /^#\/comparar\/modelos\/?$/i.test(caminho)) {
    return true;
  }

  // Em `#/marca/…`, o filtro é ligado por padrão: `?com_modelo=0` é override
  // explícito e deve ser preservado; `1` / outros valores não-`0` seguem a
  // forma canônica abaixo (não são redundantes no sentido de omitir).
  if (chave === "com_modelo" && /^#\/marca\//i.test(caminho)) {
    return false;
  }

  // Demais páginas: `?com_modelo=1` é filtro ativo; `0` / vazio / outros = omitir.
  if (chave === "com_modelo") return valor !== "1";

  // Flags booleanas: só `1` / `true` importam.
  if (
    chave === "raras" ||
    chave === "exclusivas" ||
    chave === "favoritas" ||
    chave === "so_favoritas"
  ) {
    return valor !== "1" && valor.toLowerCase() !== "true";
  }

  // `#/exclusivos`: aba padrão = carros (`todas`); `cat=todas` é redundante.
  // `cat=motos-exclusivas` (e demais categorias) deve ser preservado.
  if (
    /^#\/exclusivos\/?$/i.test(caminho) &&
    chave === "cat" &&
    (valor === "todas" || valor === "carros" || valor === "carros-exclusivos")
  ) {
    return true;
  }

  // Faixa de raridade padrão.
  if (chave === "raridade" && (valor === "todos" || valor === "todas")) {
    return true;
  }

  return false;
}

/**
 * Serializa a query no estilo dos deep-links do app: espaços como `%20`,
 * vírgulas e barras literais (como em `itens=fiat,ford` / `vw/gol`).
 */
function serializarQueryCompartilhar(params: URLSearchParams): string {
  const partes: string[] = [];
  for (const [chave, valor] of params) {
    partes.push(
      encodeURIComponent(chave) +
        "=" +
        encodeURIComponent(valor)
          .replace(/%2C/gi, ",")
          .replace(/%2F/gi, "/")
          .replace(/\+/g, "%20"),
    );
  }
  return partes.join("&");
}

/**
 * Normaliza o hash para deep-link compartilhado: remove parâmetros vazios e
 * defaults redundantes, preserva filtros ativos (`com_modelo=1`, abas,
 * ordenação, comparações) e a separação estrita carros vs. motos em
 * `#/exclusivos` (`?cat=motos-exclusivas`).
 */
export function normalizarHashCompartilhar(hash: string): string {
  const bruto = (hash || "").trim();
  if (!bruto) return "#/";

  const comHash = bruto.startsWith("#") ? bruto : "#" + bruto;
  const [caminhoBruto, qs] = partesHashCompartilhar(comHash);
  // Barra final opcional → forma canônica sem `/` (exceto `#/`).
  let caminho = caminhoBruto.replace(/\/+$/, "");
  if (caminho === "#" || caminho === "") caminho = "#/";

  if (!qs) return caminho;

  const params = new URLSearchParams(qs);
  const saida = new URLSearchParams();
  const vistos = new Set<string>();

  for (const [chaveBruta, valorBruto] of params) {
    const chave = chaveBruta.trim();
    if (!chave || vistos.has(chave)) continue;
    vistos.add(chave);
    const valor = valorBruto.trim();
    if (valorQueryRedundante(chave, valor, caminho)) continue;
    // `com_modelo`: na marca, preserva `0` (override); demais → forma `1`.
    if (chave === "com_modelo") {
      saida.set(chave, valor === "0" ? "0" : "1");
      continue;
    }
    saida.set(chave, valor);
  }

  const limpo = serializarQueryCompartilhar(saida);
  return limpo ? caminho + "?" + limpo : caminho;
}

/**
 * Normaliza uma URL absoluta (ou relativa com hash) para compartilhar:
 * limpa a query do hash; preserva origem/caminho/search da página.
 */
export function normalizarUrlCompartilhar(url: string): string {
  const bruto = url.trim();
  if (!bruto) return "";

  // URL absoluta com hash.
  try {
    if (/^[a-z][a-z0-9+.-]*:/i.test(bruto) || bruto.startsWith("//")) {
      const u = new URL(bruto);
      if (u.hash) u.hash = normalizarHashCompartilhar(u.hash);
      return u.toString();
    }
  } catch {
    // Continua com tratamento de hash / relativo.
  }

  // Só hash (`#/exclusivos?…`).
  if (bruto.startsWith("#")) return normalizarHashCompartilhar(bruto);

  // Relativo com hash (`/quantos-carros/#/…`).
  const i = bruto.indexOf("#");
  if (i >= 0) {
    return bruto.slice(0, i) + normalizarHashCompartilhar(bruto.slice(i));
  }
  return bruto;
}

/** Aba de exclusivos a partir da query (`motos` vs. `carros`). */
export function grupoExclusivosDoHash(hash: string): "carros" | "motos" {
  const qs = partesHashCompartilhar(hash)[1];
  const cat = (new URLSearchParams(qs).get("cat") ?? "").trim().toLowerCase();
  return cat === "motos-exclusivas" ? "motos" : "carros";
}

function rotuloAbaComparar(aba: string): string {
  switch (aba) {
    case "estados":
      return "estados";
    case "regioes":
      return "regiões";
    case "marcas":
      return "marcas";
    case "modelos":
      return "modelos";
    default:
      return "cidades";
  }
}

/**
 * Título e texto pt-BR para Web Share / clipboard, contextuais à página
 * atual (sem inventar números). Usa `document.title` quando já estiver
 * específico; completa a descrição conforme a rota e filtros ativos.
 */
export function textosCompartilharPagina(
  hash: string,
  tituloDocumento: string = "",
): { titulo: string; texto: string } {
  const hashNorm = normalizarHashCompartilhar(hash);
  const rota = lerRota(hashNorm);
  const doc = tituloDocumento.trim();
  const qs = partesHashCompartilhar(hashNorm)[1];
  const params = new URLSearchParams(qs);
  const comModelo = lerComModeloDoHash(hashNorm);
  const sufixoModelo = comModelo ? ` (${SUFIXO_COM_MODELO_ATIVO})` : "";

  switch (rota.pagina) {
    case "exclusivos": {
      const grupo = grupoExclusivosDoHash(hashNorm);
      const base = grupo === "motos" ? "Motos exclusivas" : "Carros exclusivos";
      const titulo = doc || tituloPagina(base);
      const trechos: string[] = [`${base} no Brasil`];
      const pais = (params.get("pais") ?? "").trim();
      const uf = (params.get("uf") ?? "").trim().toUpperCase();
      const q = (params.get("q") ?? "").trim();
      if (pais) trechos[0] = `${base} — origem ${pais}`;
      else if (uf) trechos[0] = `${base} em ${uf}`;
      if (q) trechos.push(`filtro “${q}”`);
      if (comModelo) trechos.push(SUFIXO_COM_MODELO_ATIVO);
      return {
        titulo,
        texto: `${trechos.join(" · ")} — ${NOME_SITE}`,
      };
    }
    case "comparar": {
      const aba = rotuloAbaComparar(rota.aba);
      const titulo =
        doc ||
        tituloPagina(rota.aba === "cidades" ? "Comparar" : "Comparar " + aba);
      const itens = (params.get("itens") ?? "").trim();
      const texto =
        (itens
          ? `Comparando ${aba} (${itens.split(",").filter(Boolean).length} itens)`
          : `Comparar ${aba} da frota brasileira`) +
        sufixoModelo +
        ` — ${NOME_SITE}`;
      return { titulo, texto };
    }
    case "ranking": {
      const titulo = doc || tituloPagina("Catálogo de Marcas e Modelos");
      const tipo = (params.get("tipo") ?? "").trim();
      const texto =
        (tipo === "marcas"
          ? "Ranking de marcas"
          : tipo === "modelos"
            ? "Ranking de modelos"
            : "Catálogo de marcas e modelos") +
        (rota.uf ? ` em ${rota.uf}` : "") +
        sufixoModelo +
        ` — ${NOME_SITE}`;
      return { titulo, texto };
    }
    case "marca": {
      const titulo = doc || tituloPagina("Marca " + rota.marca);
      return {
        titulo,
        texto:
          `Frota da marca ${rota.marca} no Brasil` +
          sufixoModelo +
          ` — ${NOME_SITE}`,
      };
    }
    case "modelo": {
      const titulo =
        doc || tituloPagina("Modelo " + rota.marca + " " + rota.modelo);
      return {
        titulo,
        texto: `Modelo ${rota.marca} ${rota.modelo} no Brasil — ${NOME_SITE}`,
      };
    }
    case "municipio": {
      const titulo = doc || tituloPagina("Município " + rota.codigo);
      return {
        titulo,
        texto:
          `Frota do município (IBGE ${rota.codigo})` +
          sufixoModelo +
          ` — ${NOME_SITE}`,
      };
    }
    case "estado": {
      const titulo = doc || tituloPagina("Estado " + rota.uf);
      return {
        titulo,
        texto: `Frota em ${rota.uf}` + sufixoModelo + ` — ${NOME_SITE}`,
      };
    }
    case "regiao": {
      const titulo = doc || tituloPagina("Região " + rota.slug);
      return {
        titulo,
        texto:
          `Frota na região ${rota.slug}` + sufixoModelo + ` — ${NOME_SITE}`,
      };
    }
    case "brasil": {
      const titulo = doc || tituloPagina("Brasil");
      return {
        titulo,
        texto: "Painel da frota no Brasil" + sufixoModelo + ` — ${NOME_SITE}`,
      };
    }
    case "destaques": {
      const titulo = doc || tituloPagina("Destaques");
      const tema = (params.get("tema") ?? "").trim();
      return {
        titulo,
        texto:
          (tema
            ? `Destaques da frota — ${tema}`
            : "Destaques e recordes da frota brasileira") +
          sufixoModelo +
          ` — ${NOME_SITE}`,
      };
    }
    case "pesquisa": {
      const titulo = doc || tituloPagina("Pesquisa avançada");
      return {
        titulo,
        texto: "Pesquisa avançada da frota — " + NOME_SITE,
      };
    }
    case "favoritos": {
      const titulo = doc || tituloPagina("Favoritos");
      return {
        titulo,
        texto: "Meus favoritos no " + NOME_SITE,
      };
    }
    case "ranking-municipios": {
      const titulo = doc || tituloPagina("Ranking de municípios");
      return {
        titulo,
        texto: "Ranking de municípios — " + NOME_SITE,
      };
    }
    case "ranking-estados": {
      const titulo = doc || tituloPagina("Ranking de estados");
      return {
        titulo,
        texto: "Ranking de estados — " + NOME_SITE,
      };
    }
    case "sobre": {
      const titulo = doc || tituloPagina("Sobre os dados");
      return {
        titulo,
        texto: "Sobre os dados e a metodologia — " + NOME_SITE,
      };
    }
    case "mapa":
    default: {
      const titulo = doc || NOME_SITE;
      return {
        titulo,
        texto: "Mapa da frota brasileira — " + NOME_SITE,
      };
    }
  }
}

/** True quando `navigator.share` está disponível. */
export function podeCompartilharNativo(
  nav: NavShare | undefined = typeof navigator !== "undefined"
    ? navigator
    : undefined,
): boolean {
  return typeof nav?.share === "function";
}

/** Rótulo do botão conforme suporte a Web Share. */
export function rotuloBotaoCompartilhar(
  nav?: NavShare,
): typeof ROTULO_COMPARTILHAR | typeof ROTULO_COPIAR_LINK {
  return podeCompartilharNativo(nav) ? ROTULO_COMPARTILHAR : ROTULO_COPIAR_LINK;
}

/** `title` do botão conforme suporte a Web Share. */
export function titleBotaoCompartilhar(
  nav?: NavShare,
): typeof TITLE_COMPARTILHAR | typeof TITLE_COPIAR_LINK {
  return podeCompartilharNativo(nav) ? TITLE_COMPARTILHAR : TITLE_COPIAR_LINK;
}

/**
 * Atualiza rótulos de `[data-copiar-link]` (ex.: botão estático do mapa)
 * conforme o suporte atual a `navigator.share`.
 */
export function atualizarRotulosCompartilhar(
  doc: Document = document,
  nav?: NavShare,
): void {
  const rotulo = rotuloBotaoCompartilhar(nav);
  const title = titleBotaoCompartilhar(nav);
  for (const botao of doc.querySelectorAll<HTMLElement>("[data-copiar-link]")) {
    botao.textContent = rotulo;
    botao.setAttribute("title", title);
    botao.setAttribute("aria-label", title);
  }
}

/**
 * Compartilha a rota atual: tenta `navigator.share`; se o usuário cancelar
 * (`AbortError`), retorna silenciosamente; em qualquer outra falha (ou sem
 * Web Share), copia a URL normalizada e mostra toast discreto.
 */
export async function compartilharRota(
  opcoes: OpcoesCompartilhar,
  nav: NavShare | undefined = typeof navigator !== "undefined"
    ? navigator
    : undefined,
  doc: Document | undefined = typeof document !== "undefined"
    ? document
    : undefined,
): Promise<ResultadoCompartilhar> {
  const url = normalizarUrlCompartilhar(opcoes.url);
  if (!url) return "falhou";

  const titulo = opcoes.titulo.trim() || NOME_SITE;
  const texto = (opcoes.texto ?? titulo).trim() || titulo;
  const dados: ShareData = { title: titulo, text: texto, url };

  if (typeof nav?.share === "function") {
    try {
      if (typeof nav.canShare === "function" && !nav.canShare(dados)) {
        // canShare rejeitou: cai no fallback de copiar.
      } else {
        await nav.share(dados);
        return "compartilhado";
      }
    } catch (erro) {
      if (ehAbortError(erro)) return "cancelado";
      // Outro erro: fallback para copiar.
    }
  }

  const ok = await copiarTexto(url, nav?.clipboard, doc);
  if (ok) {
    if (doc) mostrarToast(TEXTO_LINK_COPIADO, doc);
    return "copiado";
  }
  if (doc) mostrarToast(TEXTO_COMPARTILHAR_FALHOU, doc);
  return "falhou";
}

/**
 * Monta título/texto contextuais e URL normalizada a partir da página atual
 * (`document.title` + `location.href`), sem inventar números.
 */
/** Extrai o hash (`#/…`) de uma URL absoluta, relativa ou só-hash. */
function hashDeUrlCompartilhar(url: string): string {
  try {
    if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith("//")) {
      return new URL(url).hash;
    }
  } catch {
    // URL malformada: cai no fallback por índice.
  }
  if (url.startsWith("#")) return url;
  const i = url.indexOf("#");
  return i >= 0 ? url.slice(i) : "";
}

export function opcoesCompartilharPaginaAtual(
  url: string = typeof window !== "undefined" ? window.location.href : "",
  titulo: string = typeof document !== "undefined" ? document.title : "",
): OpcoesCompartilhar {
  const urlNorm = normalizarUrlCompartilhar(url) || url.trim();
  const hash = hashDeUrlCompartilhar(urlNorm);
  const { titulo: t, texto } = textosCompartilharPagina(hash || "#/", titulo);
  return { titulo: t, texto, url: urlNorm };
}
