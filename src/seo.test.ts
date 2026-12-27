import { readFileSync, existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { lerRota } from "./rotas";
import {
  DESCRICAO_PADRAO,
  HASHES_SITEMAP,
  ID_JSONLD_BREADCRUMB,
  ID_JSONLD_WEBPAGE,
  LIMITE_DESC_MAX,
  LIMITE_DESC_MAX_PADRAO,
  LIMITE_DESC_MIN,
  LIMITE_TITULO_SEO,
  URL_BUSCA_TEMPLATE,
  URL_CANONICA,
  URL_LICENCA_GPL3,
  URL_OG_IMAGE,
  aplicarMetaSeo,
  atualizarMetaPorRota,
  breadcrumbPorRota,
  cortarNoLimiteSeo,
  filtrosMunicipiosEstadoDoHash,
  filtrosPesquisaDoHash,
  filtrosRankingDoHash,
  filtrosRankingMmDoHash,
  cidadesCompararDoHash,
  inserirEscopoNoTituloSeo,
  itensCompararDoHash,
  jsonLdBreadcrumb,
  jsonLdWebPage,
  limparFinalSeo,
  metaDocumentEstado,
  metaPorRota,
  metaSeoValida,
  montarWebSiteJsonLd,
  sanitizarDescricaoSeo,
  sanitizarTituloSeo,
  textoSeoLimpo,
  tituloDocumentCompararCidades,
  tituloDocumentCompararModelos,
  tituloDocumentEstado,
  tituloDocumentPesquisa,
  tituloDocumentRankingMm,
  tituloDocumentRankingTerritorio,
} from "./seo-meta";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const lerRaiz = (rel: string) => readFileSync(join(raiz, rel), "utf8");

describe("index.html — SEO estático", () => {
  const html = lerRaiz("index.html");

  it("define lang=pt-BR, description, robots e canonical", () => {
    expect(html).toMatch(/<html\s+lang="pt-BR">/);
    expect(html).toMatch(
      /<meta\s+name="description"\s+content="Quantos carros tem no Brasil/,
    );
    expect(html).toContain('name="robots" content="index, follow"');
    expect(html).toMatch(
      /rel="canonical"[\s\S]*?href="https:\/\/codykoinabox\.github\.io\/quantos-carros\/"/,
    );
  });

  it("declara theme-color claro e escuro com media", () => {
    expect(html).toMatch(
      /name="theme-color"\s+media="\(prefers-color-scheme: light\)"\s+content="#1d68b2"/,
    );
    expect(html).toMatch(
      /name="theme-color"\s+media="\(prefers-color-scheme: dark\)"\s+content="#0f172a"/,
    );
    // Meta sem media permanece para o script inline / tema.ts.
    expect(html).toMatch(/<meta name="theme-color" content="#1d68b2" \/>/);
  });

  it("inclui Open Graph completo", () => {
    expect(html).toContain('property="og:type" content="website"');
    expect(html).toContain('property="og:site_name" content="Quantos Carros"');
    expect(html).toContain('property="og:locale" content="pt_BR"');
    expect(html).toMatch(
      /property="og:url"[\s\S]*?content="https:\/\/codykoinabox\.github\.io\/quantos-carros\/"/,
    );
    expect(html).toMatch(
      /property="og:title"[\s\S]*?content="Quantos carros tem no Brasil/,
    );
    expect(html).toMatch(
      /property="og:description"[\s\S]*?content="Quantos carros tem no Brasil/,
    );
    expect(html).toMatch(
      /property="og:image"[\s\S]*?content="https:\/\/codykoinabox\.github\.io\/quantos-carros\/og-image\.png"/,
    );
    expect(html).toContain('property="og:image:width" content="1200"');
    expect(html).toContain('property="og:image:height" content="630"');
    expect(html).toMatch(/property="og:image:alt"\s+content="Quantos Carros/);
  });

  it("inclui Twitter Card summary_large_image", () => {
    expect(html).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toMatch(
      /name="twitter:title"[\s\S]*?content="Quantos carros tem no Brasil/,
    );
    expect(html).toMatch(
      /name="twitter:description"[\s\S]*?content="Quantos carros tem no Brasil/,
    );
    expect(html).toMatch(
      /name="twitter:image"[\s\S]*?content="https:\/\/codykoinabox\.github\.io\/quantos-carros\/og-image\.png"/,
    );
    expect(html).toMatch(
      /name="twitter:image:alt"[\s\S]*?content="Quantos Carros/,
    );
  });

  it("inclui JSON-LD válido com WebSite, SearchAction, WebApplication e Dataset", () => {
    const m = html.match(
      /<script type="application\/ld\+json" id="jsonld-grafo">\s*([\s\S]*?)\s*<\/script>/,
    );
    expect(m).not.toBeNull();
    const dados = JSON.parse(m![1]!);
    expect(dados["@context"]).toBe("https://schema.org");
    expect(Array.isArray(dados["@graph"])).toBe(true);
    const tipos = dados["@graph"].map((n: { "@type": string }) => n["@type"]);
    expect(tipos).toContain("WebSite");
    expect(tipos).toContain("WebApplication");
    expect(tipos).toContain("Dataset");

    const site = dados["@graph"].find(
      (n: { "@type": string }) => n["@type"] === "WebSite",
    );
    expect(site.name).toBe("Quantos Carros");
    expect(site.url).toBe(URL_CANONICA);
    expect(site.inLanguage).toBe("pt-BR");
    expect(site.license).toBe(URL_LICENCA_GPL3);
    expect(site.description).toBe(DESCRICAO_PADRAO);
    expect(site.potentialAction["@type"]).toBe("SearchAction");
    expect(site.potentialAction["query-input"]).toBe(
      "required name=search_term_string",
    );
    expect(site.potentialAction.target["@type"]).toBe("EntryPoint");
    expect(site.potentialAction.target.urlTemplate).toBe(URL_BUSCA_TEMPLATE);
    expect(site.potentialAction.target.urlTemplate).toBe(
      "https://codykoinabox.github.io/quantos-carros/#/pesquisa?q={search_term_string}",
    );

    const app = dados["@graph"].find(
      (n: { "@type": string }) => n["@type"] === "WebApplication",
    );
    const dataset = dados["@graph"].find(
      (n: { "@type": string }) => n["@type"] === "Dataset",
    );
    expect(app.inLanguage).toBe("pt-BR");
    expect(app.license).toContain("gpl-3.0");
    expect(app.url).toBe(URL_CANONICA);
    expect(Array.isArray(app.featureList)).toBe(true);
    expect(app.featureList.join(" ")).toMatch(/pesquisa avançada/i);
    expect(app.featureList.join(" ")).toMatch(/exclusivos/i);
    expect(app.featureList.join(" ")).toMatch(/seis dimensões/i);
    expect(dataset.inLanguage).toBe("pt-BR");
    expect(dataset.license).toContain("gpl-3.0");
    expect(dataset.isAccessibleForFree).toBe(true);
    expect(dataset.publisher.name).toBe("Quantos Carros");
    expect(dataset.publisher.url).toBe(URL_CANONICA);
    expect(dataset.spatialCoverage.name).toBe("Brasil");
    expect(String(dataset.spatialCoverage.description)).toMatch(/5\.570/);
    expect(String(dataset.description)).toMatch(/seis dimensões|planilhas/i);
    expect(String(dataset.description)).toMatch(/5\.570/);
    expect(dataset.temporalCoverage).toBeUndefined(); // preenchido em runtime
    expect(Array.isArray(dataset.variableMeasured)).toBe(true);
    expect(dataset.variableMeasured.join(" ")).toMatch(/Combustível/);
    expect(dataset.variableMeasured.join(" ")).toMatch(/Restrição/);
    const criadores = dataset.creator.map((c: { name: string }) => c.name);
    expect(criadores).toContain("SENATRAN");
    expect(criadores).toContain("IBGE");
  });

  it("tem noscript informativo em português", () => {
    expect(html).toMatch(/<noscript>\s*<p>\s*O Quantos Carros/);
    expect(html).toContain("SENATRAN");
    expect(html).toContain("IBGE");
    expect(html).toContain("Ative o JavaScript");
    expect(html).toContain("#/pesquisa");
    expect(html).toContain("veículos exclusivos");
    expect(html).toContain("seis dimensões oficiais da SENATRAN");
  });

  it("aponta o manifest PWA e os meta de app instalável", () => {
    expect(html).toContain('rel="manifest" href="./manifest.webmanifest"');
    expect(html).toContain(
      'rel="apple-touch-icon" href="./apple-touch-icon.png"',
    );
    expect(html).toContain('name="mobile-web-app-capable" content="yes"');
    expect(html).toContain('name="apple-mobile-web-app-capable" content="yes"');
    expect(html).toContain(
      'name="apple-mobile-web-app-title" content="Quantos Carros"',
    );
  });
});

describe("arquivos estáticos de descoberta", () => {
  it("robots.txt existe e aponta para o sitemap", () => {
    const txt = lerRaiz("public/robots.txt");
    expect(txt).toContain("User-agent: *");
    expect(txt).toContain("Allow: /");
    expect(txt).toContain(
      "Sitemap: https://codykoinabox.github.io/quantos-carros/sitemap.xml",
    );
    expect(txt).not.toMatch(/Disallow:\s*\//);
    expect(txt.trim().split(/\n+/).length).toBeGreaterThanOrEqual(3);
  });

  it("sitemap.xml existe com a URL canônica e as rotas principais", () => {
    const xml = lerRaiz("public/sitemap.xml");
    expect(xml).toContain(
      'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    );
    expect(xml).toContain(
      "<loc>https://codykoinabox.github.io/quantos-carros/</loc>",
    );
    expect(xml).toMatch(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/);
    // lastmod alinha à data real dos dados (senatran.modificado_em em meta.json).
    const metaDados = JSON.parse(lerRaiz("public/data/meta.json")) as {
      mes_referencia: string;
      senatran: { modificado_em: string };
    };
    expect(metaDados.mes_referencia).toMatch(/^\d{4}-\d{2}$/);
    const lastmodEsperado = metaDados.senatran.modificado_em.slice(0, 10);
    expect(lastmodEsperado).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(xml).toContain(`<lastmod>${lastmodEsperado}</lastmod>`);
    expect(xml).not.toMatch(/<lastmod>undefined<\/lastmod>/);
    const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]!);
    expect(locs.length).toBeGreaterThanOrEqual(15);
    expect(new Set(locs).size).toBe(locs.length);
    for (const loc of locs) {
      expect(
        loc.startsWith("https://codykoinabox.github.io/quantos-carros"),
      ).toBe(true);
      expect(loc).not.toMatch(/undefined|null/i);
    }
    // Sem rota inventada: #/duelo não existe (duelo vive em #/comparar*).
    expect(xml).not.toContain("#/duelo");
    for (const hash of HASHES_SITEMAP) {
      expect(xml).toContain(
        `<loc>https://codykoinabox.github.io/quantos-carros/${hash}</loc>`,
      );
    }
  });

  it("og-image.png existe com tamanho plausível de imagem PNG", () => {
    const caminho = join(raiz, "public/og-image.png");
    expect(existsSync(caminho)).toBe(true);
    const buf = readFileSync(caminho);
    expect(buf[0]).toBe(0x89);
    expect(buf[1]).toBe(0x50); // P
    expect(buf[2]).toBe(0x4e); // N
    expect(buf[3]).toBe(0x47); // G
    // IHDR width/height big-endian
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    expect(width).toBe(1200);
    expect(height).toBe(630);
    // PNG de marca flat (paleta) — leve, mas com payload real.
    expect(statSync(caminho).size).toBeGreaterThan(2_000);
    expect(statSync(caminho).size).toBeLessThan(80_000);
  });

  it("manifest.webmanifest é JSON válido com nome, ícones PNG e cores", () => {
    const m = JSON.parse(lerRaiz("public/manifest.webmanifest"));
    expect(m.name).toBe("Quantos Carros — Frota de Veículos do Brasil");
    expect(m.short_name).toBe("Quantos Carros");
    expect(m.lang).toBe("pt-BR");
    expect(m.start_url).toBe("./");
    expect(m.scope).toBe("./");
    expect(m.display).toBe("standalone");
    expect(m.theme_color).toBe("#1d68b2");
    expect(m.background_color).toBe("#ffffff");
    expect(String(m.description)).toMatch(/SENATRAN|frota|veículos/i);
    const fontes = m.icons.map((i: { src: string }) => i.src);
    expect(fontes).toContain("./icon-192.png");
    expect(fontes).toContain("./icon-512.png");
    const purposes = m.icons.map((i: { purpose: string }) => i.purpose);
    expect(purposes).toContain("any");
    expect(purposes).toContain("maskable");
    const maskable = m.icons.filter(
      (i: { purpose: string }) => i.purpose === "maskable",
    );
    expect(maskable.length).toBeGreaterThanOrEqual(1);
    expect(maskable.some((i: { sizes: string }) => i.sizes === "512x512")).toBe(
      true,
    );
  });

  it("site.webmanifest espelha o manifesto principal", () => {
    const principal = lerRaiz("public/manifest.webmanifest");
    const copia = lerRaiz("public/site.webmanifest");
    expect(JSON.parse(copia)).toEqual(JSON.parse(principal));
  });

  it("ícones PNG PWA existem com dimensões corretas", () => {
    const casos: [string, number, number][] = [
      ["public/icon-192.png", 192, 192],
      ["public/icon-512.png", 512, 512],
      ["public/icon-192-maskable.png", 192, 192],
      ["public/icon-512-maskable.png", 512, 512],
      ["public/apple-touch-icon.png", 180, 180],
    ];
    for (const [rel, w, h] of casos) {
      const caminho = join(raiz, rel);
      expect(existsSync(caminho), rel).toBe(true);
      const buf = readFileSync(caminho);
      expect(buf[0]).toBe(0x89);
      expect(buf[1]).toBe(0x50);
      expect(buf.readUInt32BE(16), rel).toBe(w);
      expect(buf.readUInt32BE(20), rel).toBe(h);
    }
  });
});

describe("seo-meta — metadados por rota", () => {
  it("mapa usa a descrição padrão e a URL canônica com #/", () => {
    const meta = metaPorRota(lerRota("#/"));
    expect(meta.descricao).toBe(DESCRICAO_PADRAO);
    expect(meta.url).toBe(URL_CANONICA + "#/");
    expect(meta.titulo).toContain("Quantos Carros");
  });

  it("cobre as rotas principais com títulos e URLs distintos", () => {
    const casos: {
      hash: string;
      titulo: RegExp;
      url: string;
      descricao?: RegExp;
    }[] = [
      {
        hash: "#/",
        titulo: /Quantos carros tem no Brasil/,
        url: URL_CANONICA + "#/",
      },
      {
        hash: "#/brasil",
        titulo: /Quantos carros tem no Brasil/,
        url: URL_CANONICA + "brasil/",
      },
      {
        hash: "#/estado/SP",
        titulo: /Quantos carros tem em SP/,
        url: URL_CANONICA + "estado/sp/",
      },
      {
        hash: "#/regiao/nordeste",
        titulo: /Região Nordeste/,
        url: URL_CANONICA + "regiao/nordeste/",
      },
      {
        hash: "#/municipio/3550308-sao-paulo",
        titulo: /município 3550308/i,
        url: URL_CANONICA + "#/municipio/3550308",
        descricao: /IBGE 3550308/,
      },
      {
        hash: "#/destaques",
        titulo: /Destaques da frota de carros/,
        url: URL_CANONICA + "#/destaques",
        descricao: /Pesquisa avançada/,
      },
      {
        hash: "#/exclusivos",
        titulo: /Carros exclusivos no Brasil/,
        url: URL_CANONICA + "exclusivos/carros/",
        descricao: /cidade|UF|região|raridade|exclusivas/i,
      },
      {
        hash: "#/pesquisa",
        titulo: /Pesquisar quantos carros tem/,
        url: URL_CANONICA + "pesquisa/",
        descricao: /cidade|estado|marca|SENATRAN|IBGE/i,
      },
      {
        hash: "#/favoritos",
        titulo: /Favoritos da frota de carros/,
        url: URL_CANONICA + "#/favoritos",
        descricao: /favoritos|navegador/i,
      },
      {
        hash: "#/ranking",
        titulo: /Ranking de marcas e modelos de carros/i,
        url: URL_CANONICA + "rankings/marcas-mais-registradas/",
      },
      {
        hash: "#/rankings/municipios",
        titulo: /maior frota/i,
        url: URL_CANONICA + "rankings/cidades-maior-frota/",
        descricao: /frota total|maior frota/i,
      },
      {
        hash: "#/ranking/estados",
        titulo: /maior frota/i,
        url: URL_CANONICA + "rankings/estados-maior-frota/",
        descricao: /frota total|maior frota/i,
      },
      {
        hash: "#/comparar",
        titulo: /Comparar frota de carros entre cidades/,
        url: URL_CANONICA + "comparar/",
        descricao: /cidade.*duelo/i,
      },
      {
        hash: "#/comparar/estados",
        titulo: /Comparar frota de carros entre estados/,
        url: URL_CANONICA + "#/comparar/estados",
        descricao: /estados/i,
      },
      {
        hash: "#/comparar/regioes",
        titulo: /Comparar frota de carros entre regiões/,
        url: URL_CANONICA + "#/comparar/regioes",
        descricao: /regiões/i,
      },
      {
        hash: "#/comparar/marcas",
        titulo: /Comparar marcas e modelos de carros/,
        url: URL_CANONICA + "#/comparar/marcas",
        descricao: /marcas/i,
      },
      {
        hash: "#/comparar/modelos",
        titulo: /Comparar modelos de carros/,
        url: URL_CANONICA + "#/comparar/modelos",
        descricao: /modelos de carros|duelo/i,
      },
      {
        hash: "#/marca/fiat",
        titulo: /Quantos Fiat existem no Brasil/,
        url: URL_CANONICA + "#/marca/fiat",
        descricao: /Fiat|SENATRAN/,
      },
      {
        hash: "#/modelo/vw/gol",
        titulo: /Quantos Vw Gol/,
        url: URL_CANONICA + "#/modelo/vw/gol",
        descricao: /raridade|perfil SENATRAN|Vw Gol/,
      },
      {
        hash: "#/sobre",
        titulo: /Sobre a frota de carros|Sobre os dados SENATRAN/,
        url: URL_CANONICA + "#/sobre",
        descricao: /SENATRAN|IBGE|GPL-3\.0/,
      },
    ];
    const descricoes = new Set<string>();
    const titulos = new Set<string>();
    for (const c of casos) {
      const meta = metaPorRota(lerRota(c.hash));
      expect(meta.titulo, c.hash).toMatch(c.titulo);
      expect(meta.titulo.length, c.hash + " título").toBeLessThanOrEqual(
        LIMITE_TITULO_SEO,
      );
      expect(meta.url, c.hash).toBe(c.url);
      expect(metaSeoValida(meta), c.hash + " meta válida").toBe(true);
      const maxDesc =
        c.hash === "#/" ? LIMITE_DESC_MAX_PADRAO : LIMITE_DESC_MAX;
      expect(
        meta.descricao.length,
        c.hash + " desc≥" + LIMITE_DESC_MIN,
      ).toBeGreaterThanOrEqual(LIMITE_DESC_MIN);
      expect(
        meta.descricao.length,
        c.hash + " desc≤" + maxDesc,
      ).toBeLessThanOrEqual(maxDesc);
      expect(meta.descricao, c.hash).toMatch(/SENATRAN|IBGE|frota|veículos/i);
      if (c.descricao) expect(meta.descricao, c.hash).toMatch(c.descricao);
      descricoes.add(meta.descricao);
      titulos.add(meta.titulo);
    }
    expect(descricoes.size).toBe(casos.length);
    expect(titulos.size).toBe(casos.length);

    const sobre = metaPorRota(lerRota("#/sobre"));
    expect(sobre.descricao).not.toMatch(/planilhas por dimensão/i);
    expect(sobre.descricao).not.toMatch(/cruzamento individual/i);
    expect(sobre.descricao.length).toBeLessThanOrEqual(150);
    expect(sobre.descricao).toMatch(/GPL-3\.0/);
    expect(sobre.descricao).toBe(
      sanitizarDescricaoSeo(sobre.descricao, LIMITE_DESC_MAX),
    );
  });

  it("todas as rotas da app têm meta completa, limpa e JSON-LD Breadcrumb coerente", () => {
    const hashes = [
      "#/",
      "#/municipio/3550308",
      "#/estado/RJ",
      "#/regiao/sul",
      "#/regiao/centro-oeste",
      "#/brasil",
      "#/ranking",
      "#/ranking/sp",
      "#/ranking/estados",
      "#/ranking/municipios",
      "#/pesquisa",
      "#/exclusivos",
      "#/comparar",
      "#/comparar/estados",
      "#/comparar/regioes",
      "#/comparar/marcas",
      "#/comparar/modelos",
      "#/destaques",
      "#/favoritos",
      "#/marca/chevrolet",
      "#/modelo/fiat/uno",
      "#/sobre",
    ];
    for (const hash of hashes) {
      const rota = lerRota(hash);
      const meta = metaPorRota(rota);
      expect(metaSeoValida(meta), hash).toBe(true);
      expect(textoSeoLimpo(meta.titulo), hash + " título").toBe(true);
      expect(textoSeoLimpo(meta.descricao), hash + " desc").toBe(true);
      expect(meta.titulo.length, hash).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
      const maxDesc =
        rota.pagina === "mapa" ? LIMITE_DESC_MAX_PADRAO : LIMITE_DESC_MAX;
      expect(meta.descricao.length, hash).toBeGreaterThanOrEqual(
        LIMITE_DESC_MIN,
      );
      expect(meta.descricao.length, hash).toBeLessThanOrEqual(maxDesc);

      const attrs = new Map<string, string>();
      const scripts = new Map<string, { textContent: string }>();
      const doc = {
        title: "",
        querySelector: (sel: string) => {
          const chaves: Record<string, string> = {
            'meta[name="description"]': "description",
            'meta[property="og:title"]': "og:title",
            'meta[property="og:description"]': "og:description",
            'meta[property="og:url"]': "og:url",
            'meta[name="twitter:title"]': "twitter:title",
            'meta[name="twitter:description"]': "twitter:description",
            'link[rel="canonical"]': "canonical",
          };
          const chave = chaves[sel];
          if (!chave) return null;
          return {
            setAttribute: (_n: string, v: string) => void attrs.set(chave, v),
          };
        },
        getElementById: (id: string) => {
          const s = scripts.get(id);
          if (!s) return null;
          return {
            get textContent() {
              return s.textContent;
            },
            set textContent(v: string) {
              s.textContent = v;
            },
            remove: () => void scripts.delete(id),
          };
        },
        createElement: () => ({ type: "", id: "", textContent: "" }),
        head: {
          appendChild: (el: { id: string; textContent: string }) => {
            scripts.set(el.id, { textContent: el.textContent });
          },
        },
      };
      atualizarMetaPorRota(rota, doc);
      expect(doc.title, hash + " document.title").toBe(meta.titulo);
      expect(attrs.get("description"), hash).toBe(meta.descricao);
      expect(attrs.get("og:title"), hash).toBe(meta.titulo);
      expect(attrs.get("og:description"), hash).toBe(meta.descricao);
      expect(attrs.get("twitter:title"), hash).toBe(meta.titulo);
      expect(attrs.get("twitter:description"), hash).toBe(meta.descricao);
      expect(attrs.get("og:url"), hash).toBe(meta.url);
      expect(attrs.get("canonical"), hash).toBe(meta.url);

      expect(scripts.has(ID_JSONLD_WEBPAGE), hash + " WebPage").toBe(true);
      const wp = JSON.parse(scripts.get(ID_JSONLD_WEBPAGE)!.textContent);
      expect(wp["@type"]).toBe("WebPage");
      expect(wp.name).toBe(meta.titulo);
      expect(wp.description).toBe(meta.descricao);
      expect(wp.url).toBe(meta.url);
      expect(wp.inLanguage).toBe("pt-BR");
      expect(String(wp.name + wp.description)).not.toMatch(
        /Sem modelo informado/i,
      );

      const bc = breadcrumbPorRota(rota);
      if (rota.pagina === "mapa") {
        expect(bc).toBeNull();
        expect(scripts.has(ID_JSONLD_BREADCRUMB)).toBe(false);
      } else {
        expect(bc?.length, hash).toBeGreaterThanOrEqual(2);
        expect(scripts.has(ID_JSONLD_BREADCRUMB), hash).toBe(true);
        const ld = JSON.parse(scripts.get(ID_JSONLD_BREADCRUMB)!.textContent);
        expect(ld["@context"]).toBe("https://schema.org");
        expect(ld["@type"]).toBe("BreadcrumbList");
        expect(Array.isArray(ld.itemListElement)).toBe(true);
        expect(ld.itemListElement).toHaveLength(bc!.length);
        for (const item of ld.itemListElement) {
          expect(item["@type"]).toBe("ListItem");
          expect(textoSeoLimpo(item.name)).toBe(true);
          expect(item.item.startsWith(URL_CANONICA)).toBe(true);
          expect(item.item).not.toMatch(/undefined|null/i);
          expect(item.name).not.toMatch(/Sem modelo informado/i);
        }
      }
    }
  });

  it("textoSeoLimpo rejeita vazios, undefined literais, U+FFFD e Sem modelo informado", () => {
    expect(textoSeoLimpo("Frota SENATRAN")).toBe(true);
    expect(textoSeoLimpo("")).toBe(false);
    expect(textoSeoLimpo("   ")).toBe(false);
    expect(textoSeoLimpo("Município undefined")).toBe(false);
    expect(textoSeoLimpo("valor null aqui")).toBe(false);
    expect(textoSeoLimpo("quebrado\uFFFD")).toBe(false);
    expect(textoSeoLimpo("Ferrari Sem modelo informado")).toBe(false);
    expect(textoSeoLimpo("Sem modelo informado – Quantos Carros")).toBe(false);
  });

  it("DESCRICAO_PADRAO menciona pesquisa, carros e motos exclusivos e cabe em 120–160 chars", () => {
    expect(DESCRICAO_PADRAO).toMatch(/Pesquisa/i);
    expect(DESCRICAO_PADRAO).toMatch(/carros e motos exclusivos/i);
    expect(DESCRICAO_PADRAO.length).toBeGreaterThanOrEqual(LIMITE_DESC_MIN);
    expect(DESCRICAO_PADRAO.length).toBeLessThanOrEqual(LIMITE_DESC_MAX_PADRAO);
  });

  it("#/duelo não é rota própria; o canônico #/comparar/modelos gera meta de duelo", () => {
    expect(lerRota("#/duelo").pagina).toBe("mapa");
    const meta = metaPorRota(lerRota("#/comparar/modelos"));
    expect(meta.titulo).toMatch(/Comparar modelos de carros/);
    expect(meta.descricao).toMatch(/modelos de carros|duelo/i);
    expect(meta.url).toBe(URL_CANONICA + "#/comparar/modelos");
  });

  it("exclusivos mantém carros e motos separados na copy", () => {
    const carros = metaPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "carros",
    });
    expect(carros.titulo).toMatch(/Carros exclusivos/i);
    expect(carros.titulo).not.toMatch(/Motos exclusivas/i);
    expect(carros.descricao).toMatch(/Carros exclusivos/i);
    expect(carros.descricao).toMatch(/sem misturar com motos/i);
    expect(carros.descricao).not.toMatch(/Motos exclusivas/i);
    expect(carros.url).toBe(URL_CANONICA + "exclusivos/carros/");

    const motos = metaPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "motos",
    });
    expect(motos.titulo).toMatch(/Motos exclusivas/i);
    // Sufixo "Quantos Carros" é o nome do site; o segmento fica na cabeça.
    expect(motos.titulo).not.toMatch(/Carros exclusivos/i);
    expect(motos.descricao).toMatch(/Motos exclusivas/i);
    expect(motos.descricao).toMatch(/sem misturar com carros/i);
    expect(motos.descricao).not.toMatch(/Carros exclusivos/i);
    expect(motos.url).toBe(URL_CANONICA + "exclusivos/motos/");
  });

  it("exclusivos com ?marca= e filtros territoriais não misturam segmentos", () => {
    const carros = metaPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "carros",
      marcaExclusivos: "ferrari",
      nomeMarca: "Ferrari",
      uf: "SP",
    });
    expect(carros.titulo).toMatch(/Carros exclusivos Ferrari em SP/);
    expect(carros.titulo).not.toMatch(/Motos/i);
    // Com marca: canonical permanece hash SPA (sem página estática garantida).
    expect(carros.url).toBe(URL_CANONICA + "#/exclusivos?marca=ferrari&uf=sp");

    const motos = metaPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "motos",
      marcaExclusivos: "ducati",
      regiaoExclusivos: "sul",
    });
    expect(motos.titulo).toMatch(/Motos exclusivas Ducati no Sul/);
    expect(motos.titulo).not.toMatch(/Carros exclusivos/i);
    expect(motos.url).toContain("cat=motos-exclusivas");
    expect(motos.url).toContain("marca=ducati");

    // UF / região sem marca/cidade → páginas estáticas (carros ≠ motos).
    expect(
      metaPorRota(lerRota("#/exclusivos"), {
        grupoExclusivo: "carros",
        uf: "SP",
      }).url,
    ).toBe(URL_CANONICA + "exclusivos/carros/sp/");
    expect(
      metaPorRota(lerRota("#/exclusivos"), {
        grupoExclusivo: "motos",
        uf: "SC",
      }).url,
    ).toBe(URL_CANONICA + "exclusivos/motos/sc/");
    expect(
      metaPorRota(lerRota("#/exclusivos"), {
        grupoExclusivo: "carros",
        regiaoExclusivos: "sudeste",
      }).url,
    ).toBe(URL_CANONICA + "exclusivos/carros/regiao/sudeste/");
    expect(
      metaPorRota(lerRota("#/exclusivos"), {
        grupoExclusivo: "motos",
        regiaoExclusivos: "norte",
      }).url,
    ).toBe(URL_CANONICA + "exclusivos/motos/regiao/norte/");
  });

  it("jsonLdWebPage espelha título, description e URL da meta", () => {
    const meta = metaPorRota(lerRota("#/comparar"));
    const ld = jsonLdWebPage(meta);
    expect(ld["@type"]).toBe("WebPage");
    expect(ld.name).toBe(meta.titulo);
    expect(ld.description).toBe(meta.descricao);
    expect(ld.url).toBe(meta.url);
    expect(ld.inLanguage).toBe("pt-BR");
    expect(ld.isPartOf["@type"]).toBe("WebSite");
    expect(ld.name).toMatch(/Comparar frota de carros entre cidades/);
  });

  it("montarWebSiteJsonLd espelha SearchAction para #/pesquisa", () => {
    const site = montarWebSiteJsonLd();
    expect(site["@type"]).toBe("WebSite");
    expect(site.url).toBe(URL_CANONICA);
    expect(site.inLanguage).toBe("pt-BR");
    expect(site.license).toBe(URL_LICENCA_GPL3);
    expect(site.potentialAction["@type"]).toBe("SearchAction");
    expect(site.potentialAction["query-input"]).toBe(
      "required name=search_term_string",
    );
    expect(site.potentialAction.target.urlTemplate).toBe(URL_BUSCA_TEMPLATE);
  });

  it("#/pesquisa personaliza SEO com filtros estruturados (marca/tipo/local)", () => {
    const hub = metaPorRota(lerRota("#/pesquisa"));
    expect(hub.titulo).toMatch(/Pesquisar quantos carros tem/i);
    expect(hub.url).toBe(URL_CANONICA + "pesquisa/");
    expect(hub.descricao.length).toBeLessThanOrEqual(LIMITE_DESC_MAX);

    const casos: {
      hash: string;
      extras?: Parameters<typeof metaPorRota>[1];
      titulo: RegExp;
      descricao: RegExp;
      url: string;
    }[] = [
      {
        hash: "#/pesquisa?marca=ferrari&local=uf:sp",
        extras: {
          nomeMarca: "Ferrari",
          nomeEstado: "São Paulo",
          uf: "SP",
        },
        titulo: /Ferrari em São Paulo \(SP\).*pesquisa de frota/i,
        descricao: /Ferrari.*SENATRAN/i,
        url: URL_CANONICA + "#/pesquisa?local=uf%3Asp&marca=ferrari",
      },
      {
        hash: "#/pesquisa?marca=ferrari&local=municipio:3550308",
        extras: {
          nomeMarca: "Ferrari",
          nomeMunicipio: "São Paulo",
          uf: "SP",
        },
        titulo: /Ferrari em São Paulo \(SP\).*pesquisa de frota/i,
        descricao: /Ferrari.*São Paulo/i,
        url:
          URL_CANONICA + "#/pesquisa?local=municipio%3A3550308&marca=ferrari",
      },
      {
        hash: "#/pesquisa?tipo=caminhao&local=uf:pr",
        extras: { nomeEstado: "Paraná", uf: "PR" },
        titulo: /Caminhões no Paraná.*pesquisa de frota/i,
        descricao: /Caminhões.*SENATRAN/i,
        url: URL_CANONICA + "#/pesquisa?local=uf%3Apr&tipo=caminhao",
      },
      {
        hash: "#/pesquisa?marca=porsche",
        extras: { nomeMarca: "Porsche" },
        titulo: /Porsche.*pesquisa de frota/i,
        descricao: /Porsche.*SENATRAN/i,
        url: URL_CANONICA + "#/pesquisa?marca=porsche",
      },
      {
        // ?q= tem prioridade sobre filtros estruturados.
        hash: "#/pesquisa?q=Ferrari%20em%20Curitiba&marca=ferrari&local=uf:pr",
        titulo: /^Pesquisa: Ferrari em Curitiba/,
        descricao: /Ferrari em Curitiba/,
        url: URL_CANONICA + "#/pesquisa?q=Ferrari%20em%20Curitiba",
      },
    ];

    for (const c of casos) {
      const filtros = filtrosPesquisaDoHash(c.hash);
      const meta = metaPorRota(lerRota(c.hash), { ...filtros, ...c.extras });
      expect(meta.titulo).toMatch(c.titulo);
      expect(meta.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
      expect(meta.descricao).toMatch(c.descricao);
      expect(meta.descricao.length).toBeLessThanOrEqual(LIMITE_DESC_MAX);
      expect(meta.url).toBe(c.url);
      expect(metaSeoValida(meta)).toBe(true);
    }

    // Sem modelo informado nunca entra no título/canonical.
    const semModelo = metaPorRota(lerRota("#/pesquisa"), {
      ...filtrosPesquisaDoHash(
        "#/pesquisa?marca=ferrari&modelo=sem-modelo-informado&local=uf:sp",
      ),
      nomeMarca: "Ferrari",
      nomeModelo: "Sem modelo informado",
      nomeEstado: "São Paulo",
      uf: "SP",
    });
    expect(semModelo.titulo).not.toMatch(/Sem modelo informado/i);
    expect(semModelo.descricao).not.toMatch(/Sem modelo informado/i);
    expect(semModelo.url).not.toMatch(/sem-modelo-informado/);
    expect(semModelo.titulo).toMatch(/Ferrari em São Paulo/i);

    // filtrosPesquisaDoHash ignora inválidos e aceita cidade: como alias.
    expect(filtrosPesquisaDoHash("#/pesquisa?marca=!!!&tipo=nave")).toEqual({});
    expect(
      filtrosPesquisaDoHash("#/pesquisa?local=cidade:3550308&marca=ferrari"),
    ).toEqual({
      marcaPesquisa: "ferrari",
      localPesquisa: "municipio:3550308",
    });
    expect(
      filtrosPesquisaDoHash("#/pesquisa?modelo=gol"), // modelo sem marca
    ).toEqual({});

    // Helper de document.title + página não usa tituloPagina genérico.
    expect(
      tituloDocumentPesquisa("#/pesquisa?marca=ferrari&local=uf:sp", {
        nomeMarca: "Ferrari",
        nomeEstado: "São Paulo",
        uf: "SP",
      }),
    ).toMatch(/Ferrari em São Paulo \(SP\).*pesquisa de frota/i);
    const pagina = lerRaiz("src/pagina-pesquisa.ts");
    expect(pagina).toContain("metaPorRota");
    expect(pagina).toContain("filtrosPesquisaDoHash");
    expect(pagina).toContain("aplicarMetaSeo");
    expect(pagina).not.toMatch(/document\.title\s*=\s*tituloPagina\(/);
  });

  it("URL_OG_IMAGE aponta para o PNG absoluto", () => {
    expect(URL_OG_IMAGE).toBe(
      "https://codykoinabox.github.io/quantos-carros/og-image.png",
    );
  });

  it("limparFinalSeo remove símbolos sobrando sem apagar ponto final de frase", () => {
    expect(limparFinalSeo("Frota SENATRAN. ")).toBe("Frota SENATRAN.");
    expect(limparFinalSeo("texto —")).toBe("texto");
    expect(limparFinalSeo("texto ···")).toBe("texto");
    expect(limparFinalSeo("texto...")).toBe("texto.");
    expect(limparFinalSeo("  espaços   duplos  ")).toBe("espaços duplos");
    expect(limparFinalSeo("")).toBe("");
  });

  it("cortarNoLimiteSeo não parte palavra no meio e limpa o final", () => {
    const longo =
      "Carros exclusivos em São Paulo com filtros de raridade e país de origem SENATRAN oficiais";
    const curto = cortarNoLimiteSeo(longo, 48);
    expect(curto.length).toBeLessThanOrEqual(48);
    expect(curto).not.toMatch(/\s$/);
    expect(curto).not.toMatch(/[—–,;:·…|-]$/u);
    // Não termina no meio de "exclusivos" / "São" / etc.
    expect(longo.startsWith(curto)).toBe(true);
    expect(curto).toMatch(/\S$/);
    // Corte no meio sem espaço seguro ainda limpa símbolos.
    expect(cortarNoLimiteSeo("abcdefghij—", 8)).toBe("abcdefgh");
  });

  it("sanitizarDescricaoSeo respeita o teto e é idempotente", () => {
    const bruto =
      "Consulta oficial SENATRAN: cor preta; combustível flex; ano 2010–2015 em São Paulo (SP) com vários critérios extras que estouram o limite — ";
    const uma = sanitizarDescricaoSeo(bruto, LIMITE_DESC_MAX);
    const duas = sanitizarDescricaoSeo(uma, LIMITE_DESC_MAX);
    expect(uma).toBe(duas);
    expect(uma.length).toBeLessThanOrEqual(LIMITE_DESC_MAX);
    expect(uma).not.toMatch(/[—–,;:·…|\-/]$/u);
    expect(uma).not.toMatch(/\b(e|de|da|do|em|com|para|por)\s*$/iu);
    // slice(0, N) clássico quebraria no meio; sanitizar não.
    const pedaco = (bruto + "palavraextremamentelonga").slice(0, 90);
    const limpo = sanitizarDescricaoSeo(pedaco, 90);
    expect(limpo.length).toBeLessThanOrEqual(90);
    expect(limpo).not.toMatch(/\b(e|de|da|do|em|com|para|por)\s*$/iu);
    if (limpo.includes(" ")) {
      const ultima = limpo
        .split(" ")
        .at(-1)!
        .replace(/[.,;:!?…]+$/u, "");
      expect(
        pedaco
          .split(" ")
          .some((p) => p.replace(/[.,;:!?…]+$/u, "") === ultima) ||
          limpo === pedaco.trim(),
      ).toBe(true);
    }
  });

  it("sanitizarDescricaoSeo não deixa conjunção/preposição solta no fim", () => {
    // Caso da auditoria Playwright v29: corte em "SENATRAN e".
    const auditoria =
      "Cidades pequenas (até 20 mil) de Minas Gerais com mais carros no Brasil: frota por município, densidade e participação, com dados oficiais da SENATRAN e do IBGE.";
    expect(auditoria.length).toBeGreaterThan(LIMITE_DESC_MAX);
    const limpa = sanitizarDescricaoSeo(auditoria, LIMITE_DESC_MAX);
    expect(limpa.length).toBeLessThanOrEqual(LIMITE_DESC_MAX);
    expect(limpa).not.toMatch(/SENATRAN e\s*$/u);
    expect(limpa).not.toMatch(/\b(e|de|da|do|em|com|para|por|a|o)\s*$/iu);
  });

  it("sanitizarTituloSeo preserva o sufixo do site ao encurtar", () => {
    const longo = sanitizarTituloSeo(
      "Pesquisa cor preta · combustível flex · ano 2010 · potência alta em São Paulo (SP) – Quantos Carros",
    );
    expect(longo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(longo.endsWith(" – Quantos Carros")).toBe(true);
    expect(longo).not.toMatch(/\s{2}– Quantos Carros$/);
    expect(sanitizarTituloSeo("Curto – Quantos Carros")).toBe(
      "Curto – Quantos Carros",
    );
  });

  it("aplicarMetaSeo atualiza tags com segurança quando seletores faltam", () => {
    const attrs = new Map<string, string>();
    const doc = {
      title: "",
      querySelector: (sel: string) => {
        // Simula página parcial: só description e og:title existem.
        if (
          sel !== 'meta[name="description"]' &&
          sel !== 'meta[property="og:title"]'
        ) {
          return null;
        }
        return {
          setAttribute: (_n: string, v: string) => void attrs.set(sel, v),
        };
      },
    };
    expect(() =>
      aplicarMetaSeo(
        {
          titulo: "Brasil – Quantos Carros",
          descricao:
            "Painel Brasil: frota nacional com dados oficiais da SENATRAN e população do IBGE para indicadores per capita e composição.",
          url: URL_CANONICA + "#/brasil",
        },
        doc,
      ),
    ).not.toThrow();
    expect(doc.title).toBe("Brasil – Quantos Carros");
    expect(attrs.get('meta[name="description"]')).toMatch(/Painel Brasil/);
    expect(attrs.get('meta[property="og:title"]')).toBe(doc.title);
    expect(attrs.size).toBe(2);
  });

  it("aplicarMetaSeo sanitiza descrição truncada no meio da palavra (slice bruto)", () => {
    const attrs = new Map<string, string>();
    const doc = {
      title: "",
      querySelector: (sel: string) => ({
        setAttribute: (_n: string, v: string) => void attrs.set(sel, v),
      }),
    };
    // Simula o `.slice(0, 300)` das páginas: texto longo cortado no meio do token.
    const bruto =
      "Veículos exclusivos SENATRAN: carros exclusivos em São Paulo (SP). " +
      "Carros e motos em abas separadas, sem misturar totais. " +
      "Filtros por cidade, UF, região, raridade e país de origem com dados oficiais. " +
      "palavraextremamentelongaparagarantirquecortenomeiodotokenrestante";
    expect(bruto.length).toBeGreaterThan(LIMITE_DESC_MAX_PADRAO);
    const fatiado = bruto.slice(0, 180);
    expect(fatiado.length).toBeGreaterThan(LIMITE_DESC_MAX_PADRAO);
    expect(bruto.charAt(180)).toMatch(/\S/); // próximo char continua a palavra
    aplicarMetaSeo(
      {
        titulo: "Carros exclusivos em São Paulo (SP) – Quantos Carros",
        descricao: fatiado,
        url: URL_CANONICA + "#/exclusivos",
      },
      doc,
    );
    const desc = attrs.get('meta[name="description"]')!;
    expect(desc.length).toBeLessThanOrEqual(LIMITE_DESC_MAX_PADRAO);
    expect(desc.length).toBeLessThan(fatiado.length);
    expect(desc).not.toMatch(/[—–,;:·…|\-/]$/u);
    // Resultado é prefixo do bruto em limite de palavra (sem token inventado).
    expect(bruto.startsWith(desc) || bruto.startsWith(desc + " ")).toBe(true);
    const ultima = desc.split(/\s+/).at(-1)!;
    expect(fatiado).toContain(ultima);
  });

  it("atualizarMetaPorRota escreve document.title, description, OG, Twitter e canonical", () => {
    const attrs = new Map<string, string>();
    const doc = {
      title: "",
      scripts: new Map<string, { textContent: string; removed: boolean }>(),
      querySelector: (sel: string) => {
        const chaves: Record<string, string> = {
          'meta[name="description"]': "description",
          'meta[property="og:title"]': "og:title",
          'meta[property="og:description"]': "og:description",
          'meta[property="og:url"]': "og:url",
          'meta[name="twitter:title"]': "twitter:title",
          'meta[name="twitter:description"]': "twitter:description",
          'link[rel="canonical"]': "canonical",
        };
        const chave = chaves[sel];
        if (!chave) return null;
        return {
          setAttribute: (_n: string, v: string) => void attrs.set(chave, v),
        };
      },
      getElementById: (id: string) => {
        const s = doc.scripts.get(id);
        if (!s) return null;
        return {
          get textContent() {
            return s.textContent;
          },
          set textContent(v: string) {
            s.textContent = v;
          },
          remove: () => {
            s.removed = true;
            doc.scripts.delete(id);
          },
        };
      },
      createElement: (tag: string) => {
        expect(tag).toBe("script");
        const el = { type: "", id: "", textContent: "" };
        return el;
      },
      head: {
        appendChild: (el: { id: string; textContent: string }) => {
          doc.scripts.set(el.id, {
            textContent: el.textContent,
            removed: false,
          });
        },
      },
    };
    atualizarMetaPorRota(lerRota("#/brasil"), doc);
    expect(doc.title).toMatch(/Brasil/);
    expect(attrs.get("description")).toMatch(/Brasil/);
    expect(attrs.get("og:title")).toBe(doc.title);
    expect(attrs.get("og:description")).toMatch(/Brasil/);
    expect(attrs.get("og:url")).toBe(URL_CANONICA + "brasil/");
    expect(attrs.get("twitter:title")).toBe(doc.title);
    expect(attrs.get("twitter:description")).toMatch(/Brasil/);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "brasil/");
    const ld = JSON.parse(doc.scripts.get(ID_JSONLD_BREADCRUMB)!.textContent);
    expect(ld["@type"]).toBe("BreadcrumbList");
    expect(ld.itemListElement.map((i: { name: string }) => i.name)).toEqual([
      "Início",
      "Brasil",
    ]);
    expect(ld.itemListElement[1].item).toBe(URL_CANONICA + "brasil/");
  });

  it("#/brasil/<tema> personaliza título, description, canonical path e breadcrumb", () => {
    const hub = metaPorRota(lerRota("#/brasil"));
    expect(hub.url).toBe(URL_CANONICA + "brasil/");
    expect(hub.titulo).toMatch(/Quantos carros tem no Brasil/);
    expect(breadcrumbPorRota(lerRota("#/brasil"))?.map((i) => i.nome)).toEqual([
      "Início",
      "Brasil",
    ]);

    const casos: {
      tema:
        | "combustivel"
        | "cores"
        | "ano-fabricacao"
        | "tipos-de-veiculos"
        | "historico";
      titulo: RegExp;
      descricao: RegExp;
      breadcrumb: string;
      url: string;
    }[] = [
      {
        tema: "combustivel",
        titulo: /combustível/i,
        descricao: /elétricos|híbridos|flex|gasolina|diesel/i,
        breadcrumb: "Combustível",
        url: "brasil/combustivel/",
      },
      {
        tema: "cores",
        titulo: /cor de carro mais comum/i,
        descricao: /cor/i,
        breadcrumb: "Cores",
        url: "brasil/cores/",
      },
      {
        tema: "ano-fabricacao",
        titulo: /ano de fabricação/i,
        descricao: /fabricação/i,
        breadcrumb: "Ano de fabricação",
        url: "brasil/ano-fabricacao/",
      },
      {
        tema: "tipos-de-veiculos",
        titulo: /tipo de veículo/i,
        descricao: /automóveis|motos|caminhões/i,
        breadcrumb: "Tipos de veículo",
        url: "brasil/tipos-de-veiculos/",
      },
      {
        tema: "historico",
        titulo: /evolução da frota|histórico/i,
        descricao: /histórico de carros|evolução|SENATRAN/i,
        breadcrumb: "Histórico",
        url: "brasil/historico/",
      },
    ];

    const titulos = new Set<string>();
    const descricoes = new Set<string>();
    for (const c of casos) {
      const hash = `#/brasil/${c.tema}`;
      const meta = metaPorRota(lerRota(hash), { temaBrasil: c.tema });
      expect(meta.titulo, hash).toMatch(c.titulo);
      expect(meta.titulo.length, hash).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
      expect(meta.descricao, hash).toMatch(c.descricao);
      expect(meta.descricao.length, hash).toBeGreaterThanOrEqual(
        LIMITE_DESC_MIN,
      );
      expect(meta.descricao.length, hash).toBeLessThanOrEqual(LIMITE_DESC_MAX);
      expect(meta.url, hash).toBe(URL_CANONICA + c.url);
      expect(metaSeoValida(meta), hash).toBe(true);
      // Sem inventar totais numéricos na copy dinâmica.
      expect(meta.titulo + meta.descricao, hash).not.toMatch(
        /\d{1,3}(?:\.\d{3})+/,
      );

      const bc = breadcrumbPorRota(lerRota(hash), {
        temaBrasil: c.tema,
        hash,
      });
      expect(
        bc?.map((i) => i.nome),
        hash,
      ).toEqual(["Início", "Brasil", c.breadcrumb]);
      expect(bc?.[0]?.url).toBe(URL_CANONICA + "#/");
      expect(bc?.[1]?.url).toBe(URL_CANONICA + "brasil/");
      expect(bc?.[2]?.url).toBe(URL_CANONICA + c.url);

      titulos.add(meta.titulo);
      descricoes.add(meta.descricao);
      expect(meta.titulo, hash).not.toBe(hub.titulo);
      expect(meta.descricao, hash).not.toBe(hub.descricao);
      expect(meta.url, hash).not.toBe(hub.url);
    }
    expect(titulos.size).toBe(casos.length);
    expect(descricoes.size).toBe(casos.length);

    // Hub sem tema permanece idêntico (mesmo com hash temático ignorado na rota).
    const hubDeNovo = metaPorRota(lerRota("#/brasil/combustivel"));
    expect(hubDeNovo).toEqual(hub);
  });

  it("atualizarMetaPorRota deriva tema de extras.hash em #/brasil/<tema>", () => {
    const attrs = new Map<string, string>();
    const scripts = new Map<string, { textContent: string }>();
    const doc = {
      title: "",
      querySelector: (sel: string) => {
        const chaves: Record<string, string> = {
          'meta[name="description"]': "description",
          'meta[property="og:title"]': "og:title",
          'meta[property="og:description"]': "og:description",
          'meta[property="og:url"]': "og:url",
          'meta[name="twitter:title"]': "twitter:title",
          'meta[name="twitter:description"]': "twitter:description",
          'link[rel="canonical"]': "canonical",
        };
        const chave = chaves[sel];
        if (!chave) return null;
        return {
          setAttribute: (_n: string, v: string) => void attrs.set(chave, v),
        };
      },
      getElementById: (id: string) => {
        const s = scripts.get(id);
        if (!s) return null;
        return {
          get textContent() {
            return s.textContent;
          },
          set textContent(v: string) {
            s.textContent = v;
          },
          remove: () => void scripts.delete(id),
        };
      },
      createElement: () => ({ type: "", id: "", textContent: "" }),
      head: {
        appendChild: (el: { id: string; textContent: string }) => {
          scripts.set(el.id, { textContent: el.textContent });
        },
      },
    };

    atualizarMetaPorRota(lerRota("#/brasil/cores"), doc, {
      hash: "#/brasil/cores",
    });
    expect(doc.title).toMatch(/cor de carro mais comum/i);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "brasil/cores/");
    expect(attrs.get("og:url")).toBe(URL_CANONICA + "brasil/cores/");
    const ld = JSON.parse(scripts.get(ID_JSONLD_BREADCRUMB)!.textContent);
    expect(ld.itemListElement.map((i: { name: string }) => i.name)).toEqual([
      "Início",
      "Brasil",
      "Cores",
    ]);
    expect(ld.itemListElement[2].item).toBe(URL_CANONICA + "brasil/cores/");
  });

  it("#/estado/SP/<tema> personaliza título, description, canonical e breadcrumb", () => {
    const hub = metaPorRota(lerRota("#/estado/SP"));
    expect(hub.url).toBe(URL_CANONICA + "estado/sp/");
    expect(hub.titulo).toMatch(/Quantos carros tem em SP/);
    expect(
      breadcrumbPorRota(lerRota("#/estado/SP"))?.map((i) => i.nome),
    ).toEqual(["Início", "Estados", "SP"]);

    const casos: {
      tema:
        | "combustivel"
        | "cores"
        | "ano-fabricacao"
        | "tipos-de-veiculos"
        | "marcas"
        | "modelos"
        | "exclusivos"
        | "historico";
      titulo: RegExp;
      descricao: RegExp;
      breadcrumb: string;
      url: string;
    }[] = [
      {
        tema: "combustivel",
        titulo: /combustível.*em São Paulo/i,
        descricao: /elétricos|híbridos|flex|gasolina|diesel/i,
        breadcrumb: "Combustível",
        url: "estado/sp/combustivel/",
      },
      {
        tema: "cores",
        titulo: /cor de carro mais comum em São Paulo/i,
        descricao: /cor/i,
        breadcrumb: "Cores",
        url: "estado/sp/cores/",
      },
      {
        tema: "ano-fabricacao",
        titulo: /ano de fabricação|idade da frota/i,
        descricao: /fabricação/i,
        breadcrumb: "Ano de fabricação",
        url: "estado/sp/ano-fabricacao/",
      },
      {
        tema: "tipos-de-veiculos",
        titulo: /tipo de veículo.*em São Paulo/i,
        descricao: /automóveis|motos|caminhões/i,
        breadcrumb: "Tipos de veículo",
        url: "estado/sp/tipos-de-veiculos/",
      },
      {
        tema: "marcas",
        titulo: /marcas mais registradas em São Paulo/i,
        descricao: /marcas|SENATRAN/i,
        breadcrumb: "Marcas",
        url: "estado/sp/marcas/",
      },
      {
        tema: "modelos",
        titulo: /modelos mais registrados em São Paulo/i,
        descricao: /modelos|SENATRAN/i,
        breadcrumb: "Modelos",
        url: "estado/sp/modelos/",
      },
      {
        tema: "exclusivos",
        titulo: /exclusivos.*em São Paulo/i,
        descricao: /exclusivos|raros|SENATRAN/i,
        breadcrumb: "Exclusivos",
        url: "exclusivos/carros/sp/",
      },
      {
        tema: "historico",
        titulo: /evolução da frota|histórico/i,
        descricao: /evolução|histórico|SENATRAN/i,
        breadcrumb: "Histórico",
        url: "estado/sp/historico/",
      },
    ];

    const titulos = new Set<string>();
    const descricoes = new Set<string>();
    for (const c of casos) {
      const hash = `#/estado/SP/${c.tema}`;
      const meta = metaPorRota(lerRota("#/estado/SP"), {
        temaEstadoRegiao: c.tema,
      });
      expect(meta.titulo, hash).toMatch(c.titulo);
      expect(meta.titulo.length, hash).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
      expect(meta.descricao, hash).toMatch(c.descricao);
      expect(meta.descricao.length, hash).toBeGreaterThanOrEqual(
        LIMITE_DESC_MIN,
      );
      expect(meta.descricao.length, hash).toBeLessThanOrEqual(LIMITE_DESC_MAX);
      expect(meta.url, hash).toBe(URL_CANONICA + c.url);
      expect(metaSeoValida(meta), hash).toBe(true);
      expect(meta.titulo + meta.descricao, hash).not.toMatch(
        /\d{1,3}(?:\.\d{3})+/,
      );

      const bc = breadcrumbPorRota(lerRota("#/estado/SP"), {
        temaEstadoRegiao: c.tema,
        hash,
      });
      expect(
        bc?.map((i) => i.nome),
        hash,
      ).toEqual(["Início", "Brasil", "São Paulo", c.breadcrumb]);
      expect(bc?.[0]?.url).toBe(URL_CANONICA + "#/");
      expect(bc?.[1]?.url).toBe(URL_CANONICA + "brasil/");
      expect(bc?.[2]?.url).toBe(URL_CANONICA + "estado/sp/");
      expect(bc?.[3]?.url).toBe(URL_CANONICA + c.url);

      titulos.add(meta.titulo);
      descricoes.add(meta.descricao);
      expect(meta.titulo, hash).not.toBe(hub.titulo);
      expect(meta.descricao, hash).not.toBe(hub.descricao);
      expect(meta.url, hash).not.toBe(hub.url);
    }
    expect(titulos.size).toBe(casos.length);
    expect(descricoes.size).toBe(casos.length);

    // Hub sem tema permanece idêntico.
    const hubDeNovo = metaPorRota(lerRota("#/estado/SP"));
    expect(hubDeNovo).toEqual(hub);
  });

  it("#/regiao/sudeste/<tema> personaliza título, description, canonical e breadcrumb", () => {
    const hub = metaPorRota(lerRota("#/regiao/sudeste"));
    expect(hub.url).toBe(URL_CANONICA + "regiao/sudeste/");
    expect(hub.titulo).toMatch(/Região Sudeste/);
    expect(
      breadcrumbPorRota(lerRota("#/regiao/sudeste"))?.map((i) => i.nome),
    ).toEqual(["Início", "Brasil", "Região Sudeste"]);

    const casos: {
      tema:
        | "combustivel"
        | "cores"
        | "ano-fabricacao"
        | "tipos-de-veiculos"
        | "marcas"
        | "modelos"
        | "exclusivos"
        | "historico";
      titulo: RegExp;
      descricao: RegExp;
      breadcrumb: string;
      url: string;
    }[] = [
      {
        tema: "combustivel",
        titulo: /combustível.*no Sudeste/i,
        descricao: /elétricos|híbridos|flex|gasolina|diesel/i,
        breadcrumb: "Combustível",
        url: "regiao/sudeste/combustivel/",
      },
      {
        tema: "cores",
        titulo: /cor de carro mais comum no Sudeste/i,
        descricao: /cor/i,
        breadcrumb: "Cores",
        url: "regiao/sudeste/cores/",
      },
      {
        tema: "ano-fabricacao",
        titulo: /ano de fabricação|idade da frota/i,
        descricao: /fabricação/i,
        breadcrumb: "Ano de fabricação",
        url: "regiao/sudeste/ano-fabricacao/",
      },
      {
        tema: "tipos-de-veiculos",
        titulo: /tipo de veículo.*no Sudeste/i,
        descricao: /automóveis|motos|caminhões/i,
        breadcrumb: "Tipos de veículo",
        url: "regiao/sudeste/tipos-de-veiculos/",
      },
      {
        tema: "marcas",
        titulo: /marcas mais registradas no Sudeste/i,
        descricao: /marcas|SENATRAN/i,
        breadcrumb: "Marcas",
        url: "regiao/sudeste/marcas/",
      },
      {
        tema: "modelos",
        titulo: /modelos mais registrados no Sudeste/i,
        descricao: /modelos|SENATRAN/i,
        breadcrumb: "Modelos",
        url: "regiao/sudeste/modelos/",
      },
      {
        tema: "exclusivos",
        titulo: /exclusivos.*no Sudeste/i,
        descricao: /exclusivos|raros|SENATRAN/i,
        breadcrumb: "Exclusivos",
        url: "exclusivos/carros/regiao/sudeste/",
      },
      {
        tema: "historico",
        titulo: /evolução da frota|histórico/i,
        descricao: /evolução|histórico|SENATRAN/i,
        breadcrumb: "Histórico",
        url: "regiao/sudeste/historico/",
      },
    ];

    const titulos = new Set<string>();
    const descricoes = new Set<string>();
    for (const c of casos) {
      const hash = `#/regiao/sudeste/${c.tema}`;
      const meta = metaPorRota(lerRota("#/regiao/sudeste"), {
        temaEstadoRegiao: c.tema,
      });
      expect(meta.titulo, hash).toMatch(c.titulo);
      expect(meta.titulo.length, hash).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
      expect(meta.descricao, hash).toMatch(c.descricao);
      expect(meta.descricao.length, hash).toBeGreaterThanOrEqual(
        LIMITE_DESC_MIN,
      );
      expect(meta.descricao.length, hash).toBeLessThanOrEqual(LIMITE_DESC_MAX);
      expect(meta.url, hash).toBe(URL_CANONICA + c.url);
      expect(metaSeoValida(meta), hash).toBe(true);
      expect(meta.titulo + meta.descricao, hash).not.toMatch(
        /\d{1,3}(?:\.\d{3})+/,
      );

      const bc = breadcrumbPorRota(lerRota("#/regiao/sudeste"), {
        temaEstadoRegiao: c.tema,
        hash,
      });
      expect(
        bc?.map((i) => i.nome),
        hash,
      ).toEqual(["Início", "Brasil", "Sudeste", c.breadcrumb]);
      expect(bc?.[0]?.url).toBe(URL_CANONICA + "#/");
      expect(bc?.[1]?.url).toBe(URL_CANONICA + "brasil/");
      expect(bc?.[2]?.url).toBe(URL_CANONICA + "regiao/sudeste/");
      expect(bc?.[3]?.url).toBe(URL_CANONICA + c.url);

      titulos.add(meta.titulo);
      descricoes.add(meta.descricao);
      expect(meta.titulo, hash).not.toBe(hub.titulo);
      expect(meta.descricao, hash).not.toBe(hub.descricao);
      expect(meta.url, hash).not.toBe(hub.url);
    }
    expect(titulos.size).toBe(casos.length);
    expect(descricoes.size).toBe(casos.length);

    const hubDeNovo = metaPorRota(lerRota("#/regiao/sudeste"));
    expect(hubDeNovo).toEqual(hub);
  });

  it("atualizarMetaPorRota deriva tema de extras.hash em #/estado e #/regiao", () => {
    const attrs = new Map<string, string>();
    const scripts = new Map<string, { textContent: string }>();
    const doc = {
      title: "",
      querySelector: (sel: string) => {
        const chaves: Record<string, string> = {
          'meta[name="description"]': "description",
          'meta[property="og:title"]': "og:title",
          'meta[property="og:description"]': "og:description",
          'meta[property="og:url"]': "og:url",
          'meta[name="twitter:title"]': "twitter:title",
          'meta[name="twitter:description"]': "twitter:description",
          'link[rel="canonical"]': "canonical",
        };
        const chave = chaves[sel];
        if (!chave) return null;
        return {
          setAttribute: (_n: string, v: string) => void attrs.set(chave, v),
        };
      },
      getElementById: (id: string) => {
        const s = scripts.get(id);
        if (!s) return null;
        return {
          get textContent() {
            return s.textContent;
          },
          set textContent(v: string) {
            s.textContent = v;
          },
          remove: () => void scripts.delete(id),
        };
      },
      createElement: () => ({ type: "", id: "", textContent: "" }),
      head: {
        appendChild: (el: { id: string; textContent: string }) => {
          scripts.set(el.id, { textContent: el.textContent });
        },
      },
    };

    atualizarMetaPorRota(lerRota("#/estado/SP"), doc, {
      hash: "#/estado/SP/cores",
    });
    expect(doc.title).toMatch(/cor de carro mais comum em São Paulo/i);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "estado/sp/cores/");
    expect(attrs.get("og:url")).toBe(URL_CANONICA + "estado/sp/cores/");
    let ld = JSON.parse(scripts.get(ID_JSONLD_BREADCRUMB)!.textContent);
    expect(ld.itemListElement.map((i: { name: string }) => i.name)).toEqual([
      "Início",
      "Brasil",
      "São Paulo",
      "Cores",
    ]);
    expect(ld.itemListElement[3].item).toBe(URL_CANONICA + "estado/sp/cores/");

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/regiao/sudeste"), doc, {
      hash: "#/regiao/sudeste/marcas",
    });
    expect(doc.title).toMatch(/marcas mais registradas no Sudeste/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "regiao/sudeste/marcas/",
    );
    ld = JSON.parse(scripts.get(ID_JSONLD_BREADCRUMB)!.textContent);
    expect(ld.itemListElement.map((i: { name: string }) => i.name)).toEqual([
      "Início",
      "Brasil",
      "Sudeste",
      "Marcas",
    ]);
    expect(ld.itemListElement[3].item).toBe(
      URL_CANONICA + "regiao/sudeste/marcas/",
    );
  });

  it("atualizarMetaPorRota deriva ?indicador= da tabela de municípios em #/estado/<UF>", () => {
    const attrs = new Map<string, string>();
    const scripts = new Map<string, { textContent: string }>();
    const doc = {
      title: "",
      querySelector: (sel: string) => {
        const chaves: Record<string, string> = {
          'meta[name="description"]': "description",
          'meta[property="og:title"]': "og:title",
          'meta[property="og:description"]': "og:description",
          'meta[property="og:url"]': "og:url",
          'meta[name="twitter:title"]': "twitter:title",
          'meta[name="twitter:description"]': "twitter:description",
          'link[rel="canonical"]': "canonical",
        };
        const chave = chaves[sel];
        if (!chave) return null;
        return {
          setAttribute: (_n: string, v: string) => void attrs.set(chave, v),
        };
      },
      getElementById: (id: string) => {
        const s = scripts.get(id);
        if (!s) return null;
        return {
          get textContent() {
            return s.textContent;
          },
          set textContent(v: string) {
            s.textContent = v;
          },
          remove: () => void scripts.delete(id),
        };
      },
      createElement: () => ({ type: "", id: "", textContent: "" }),
      head: {
        appendChild: (el: { id: string; textContent: string }) => {
          scripts.set(el.id, { textContent: el.textContent });
        },
      },
    };

    const hubTitulo = metaPorRota(lerRota("#/estado/SP")).titulo;

    atualizarMetaPorRota(lerRota("#/estado/SP"), doc, {
      hash: "#/estado/SP?indicador=idade-media",
      nomeEstado: "São Paulo",
    });
    expect(doc.title).toMatch(/frota mais antiga/i);
    expect(doc.title).not.toMatch(/nova/i);
    expect(doc.title).not.toBe(hubTitulo);
    expect(attrs.get("description")).toMatch(/frota mais antiga|idade média/i);
    expect(attrs.get("og:title")).toBe(doc.title);
    expect(attrs.get("og:description")).toBe(attrs.get("description"));
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "estado/sp/");
    expect(attrs.get("og:url")).toBe(URL_CANONICA + "estado/sp/");

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/estado/SP"), doc, {
      hash: "#/estado/SP?indicador=idade-media&ord=valor-asc",
      nomeEstado: "São Paulo",
    });
    expect(doc.title).toMatch(/frota mais nova/i);
    expect(doc.title).not.toMatch(/antiga/i);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "estado/sp/");

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/estado/SP"), doc, {
      hash: "#/estado/SP?indicador=idade-media&ord=valor-desc",
      nomeEstado: "São Paulo",
    });
    expect(doc.title).toMatch(/frota mais antiga/i);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "estado/sp/");

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/estado/MG"), doc, {
      hash: "#/estado/MG?indicador=eletricos-pct",
      nomeEstado: "Minas Gerais",
    });
    expect(doc.title).toMatch(/elétrico/i);
    expect(doc.title).not.toMatch(/menor/i);
    expect(attrs.get("description")).toMatch(/elétrico|híbrido/i);
    expect(attrs.get("og:title")).toBe(doc.title);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "estado/mg/");

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/estado/MG"), doc, {
      hash: "#/estado/MG?indicador=eletricos-pct&ord=valor-asc",
      nomeEstado: "Minas Gerais",
    });
    expect(doc.title).toMatch(/menor|proporção|%/i);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "estado/mg/");

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/estado/PR"), doc, {
      hash: "#/estado/PR?indicador=diesel-pct",
      nomeEstado: "Paraná",
    });
    expect(doc.title).toMatch(/diesel/i);
    expect(doc.title).not.toMatch(/menor/i);
    expect(attrs.get("description")).toMatch(/diesel/i);
    expect(attrs.get("og:title")).toBe(doc.title);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "estado/pr/");

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/estado/PR"), doc, {
      hash: "#/estado/PR?indicador=diesel-pct&ord=valor-asc",
      nomeEstado: "Paraná",
    });
    expect(doc.title).toMatch(/menor|proporção|%/i);
    expect(doc.title).toMatch(/diesel/i);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "estado/pr/");

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/estado/PR"), doc, {
      hash: "#/estado/PR?indicador=flex-pct",
      nomeEstado: "Paraná",
    });
    expect(doc.title).toMatch(/flex/i);
    expect(doc.title).not.toMatch(/menor/i);
    expect(attrs.get("description")).toMatch(/flex/i);
    expect(attrs.get("og:title")).toBe(doc.title);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "estado/pr/");

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/estado/PR"), doc, {
      hash: "#/estado/PR?indicador=flex-pct&ord=valor-asc",
      nomeEstado: "Paraná",
    });
    expect(doc.title).toMatch(/menor|proporção|%/i);
    expect(doc.title).toMatch(/flex/i);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "estado/pr/");

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/estado/PR"), doc, {
      hash: "#/estado/PR?indicador=gasolina-pct",
      nomeEstado: "Paraná",
    });
    expect(doc.title).toMatch(/gasolina/i);
    expect(doc.title).not.toMatch(/menor/i);
    expect(attrs.get("description")).toMatch(/gasolina/i);
    expect(attrs.get("og:title")).toBe(doc.title);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "estado/pr/");

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/estado/PR"), doc, {
      hash: "#/estado/PR?indicador=gasolina-pct&ord=valor-asc",
      nomeEstado: "Paraná",
    });
    expect(doc.title).toMatch(/menor|proporção|%/i);
    expect(doc.title).toMatch(/gasolina/i);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "estado/pr/");

    // Hub sem indicador permanece o título padrão; canonical limpo.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/estado/SP"), doc, {
      hash: "#/estado/SP",
    });
    expect(doc.title).toBe(hubTitulo);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "estado/sp/");

    expect(
      filtrosMunicipiosEstadoDoHash("#/estado/SP?indicador=idade-media"),
    ).toEqual({ indicadorMunicipiosEstado: "idade-media" });
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/SP?indicador=eletricos-pct&ord=valor-asc",
      ),
    ).toEqual({
      indicadorMunicipiosEstado: "eletricos-pct",
      municipiosEstadoOrdemAsc: true,
    });
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/PR?indicador=diesel-pct&ord=valor-asc",
      ),
    ).toEqual({
      indicadorMunicipiosEstado: "diesel-pct",
      municipiosEstadoOrdemAsc: true,
    });
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/PR?indicador=flex-pct&ord=valor-asc",
      ),
    ).toEqual({
      indicadorMunicipiosEstado: "flex-pct",
      municipiosEstadoOrdemAsc: true,
    });
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/PR?indicador=gasolina-pct&ord=valor-asc",
      ),
    ).toEqual({
      indicadorMunicipiosEstado: "gasolina-pct",
      municipiosEstadoOrdemAsc: true,
    });
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/SP?tipo=automovel&indicador=tipo-pct",
      ),
    ).toEqual({
      indicadorMunicipiosEstado: "tipo-pct",
      tipoMunicipiosEstado: "automovel",
    });
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/SP?tipo=automovel&indicador=tipo-pct&ord=valor-asc",
      ),
    ).toEqual({
      indicadorMunicipiosEstado: "tipo-pct",
      tipoMunicipiosEstado: "automovel",
      municipiosEstadoOrdemAsc: true,
    });
    expect(
      filtrosMunicipiosEstadoDoHash("#/estado/SP?indicador=tipo-pct"),
    ).toEqual({});
    expect(
      filtrosMunicipiosEstadoDoHash(
        "#/estado/SP?tipo=total&indicador=tipo-pct",
      ),
    ).toEqual({});
  });

  it("document.title após render de #/estado/<UF> respeita ?indicador=idade-media|eletricos-pct|diesel-pct|flex-pct|gasolina-pct|tipo-pct", () => {
    const genericoSp = /^São Paulo \(SP\)\s*[–—-]\s*Quantos Carros$/u;
    const hub = tituloDocumentEstado("SP", {
      hash: "#/estado/SP",
      nomeEstado: "São Paulo",
    });
    expect(hub).toMatch(/Quantos carros tem em SP/i);
    expect(hub).not.toMatch(genericoSp);
    expect(hub).toBe(
      metaPorRota(lerRota("#/estado/SP"), { nomeEstado: "São Paulo" }).titulo,
    );

    const casos: { hash: string; titulo: RegExp; anti?: RegExp }[] = [
      {
        hash: "#/estado/SP?indicador=idade-media",
        titulo: /frota mais antiga/i,
        anti: /nova/i,
      },
      {
        hash: "#/estado/SP?indicador=idade-media&ord=valor-asc",
        titulo: /frota mais nova/i,
        anti: /antiga/i,
      },
      {
        hash: "#/estado/SP?indicador=idade-media&ord=valor-desc",
        titulo: /frota mais antiga/i,
        anti: /nova/i,
      },
      {
        hash: "#/estado/SP?indicador=eletricos-pct",
        titulo: /elétrico/i,
        anti: /menor/i,
      },
      {
        hash: "#/estado/SP?indicador=eletricos-pct&ord=valor-asc",
        titulo: /menor|proporção|%/i,
      },
      {
        hash: "#/estado/SP?indicador=diesel-pct",
        titulo: /diesel/i,
        anti: /menor/i,
      },
      {
        hash: "#/estado/SP?indicador=diesel-pct&ord=valor-asc",
        titulo: /menor|proporção|%/i,
      },
      {
        hash: "#/estado/SP?indicador=flex-pct",
        titulo: /flex/i,
        anti: /menor/i,
      },
      {
        hash: "#/estado/SP?indicador=flex-pct&ord=valor-asc",
        titulo: /menor|proporção|%/i,
      },
      {
        hash: "#/estado/SP?indicador=gasolina-pct",
        titulo: /gasolina/i,
        anti: /menor/i,
      },
      {
        hash: "#/estado/SP?indicador=gasolina-pct&ord=valor-asc",
        titulo: /menor|proporção|%/i,
      },
      {
        hash: "#/estado/SP?tipo=automovel&indicador=tipo-pct",
        titulo: /carros/i,
        anti: /menor/i,
      },
      {
        hash: "#/estado/SP?tipo=automovel&indicador=tipo-pct&ord=valor-asc",
        titulo: /menor|proporção|%/i,
      },
      {
        hash: "#/estado/SP?tipo=motocicleta&indicador=tipo-pct",
        titulo: /motos/i,
        anti: /menor/i,
      },
      {
        hash: "#/estado/SP?tipo=caminhonete&indicador=tipo-pct",
        titulo: /caminhonetes/i,
        anti: /menor/i,
      },
      {
        hash: "#/estado/SP?tipo=caminhonete&indicador=tipo-pct&ord=valor-asc",
        titulo: /menor|proporção|%/i,
      },
      {
        hash: "#/estado/SP?tipo=onibus&indicador=tipo-pct",
        titulo: /ônibus/i,
        anti: /menor/i,
      },
      {
        hash: "#/estado/SP?tipo=onibus&indicador=tipo-pct&ord=valor-asc",
        titulo: /menor|proporção|%/i,
      },
    ];

    for (const c of casos) {
      // main.ts aplica SEO; a página reafirma o título ao terminar o render.
      const doc = { title: "", querySelector: () => null };
      atualizarMetaPorRota(lerRota("#/estado/SP"), doc, {
        hash: c.hash,
        nomeEstado: "São Paulo",
      });
      expect(doc.title, c.hash + " (meta)").toMatch(c.titulo);
      if (c.anti) expect(doc.title, c.hash + " (meta)").not.toMatch(c.anti);
      expect(doc.title, c.hash).not.toMatch(genericoSp);

      const aposRender = tituloDocumentEstado("SP", {
        hash: c.hash,
        nomeEstado: "São Paulo",
      });
      expect(aposRender, c.hash + " (após render)").toBe(doc.title);
      expect(aposRender, c.hash).toMatch(c.titulo);
      if (c.anti) expect(aposRender, c.hash).not.toMatch(c.anti);
      expect(aposRender, c.hash).not.toMatch(genericoSp);

      // aplicarMetaSeo pós-render (como pagina-regiao-estado) mantém sync.
      const meta = metaDocumentEstado("SP", {
        hash: c.hash,
        nomeEstado: "São Paulo",
      });
      expect(meta.titulo).toBe(aposRender);
      expect(meta.url).toBe(URL_CANONICA + "estado/sp/");
      aplicarMetaSeo(meta, doc);
      expect(doc.title, c.hash + " (aplicarMetaSeo)").toBe(aposRender);
    }

    // tipo=total / sem tipo → cai no hub (não personaliza).
    const hubTipoTotal = tituloDocumentEstado("SP", {
      hash: "#/estado/SP?tipo=total&indicador=tipo-pct",
      nomeEstado: "São Paulo",
    });
    expect(hubTipoTotal).toBe(hub);
    const hubSemTipo = tituloDocumentEstado("SP", {
      hash: "#/estado/SP?indicador=tipo-pct",
      nomeEstado: "São Paulo",
    });
    expect(hubSemTipo).toBe(hub);

    // Página do estado usa helper SEO (não sobrescreve o hub com tituloPagina).
    const pagina = lerRaiz("src/pagina-regiao-estado.ts");
    expect(pagina).toContain("metaDocumentEstado");
    expect(pagina).toContain("aplicarMetaSeo");
    expect(pagina).toContain("sincronizarSeoEstado");
    expect(pagina).toMatch(
      /lugar\.tipo\s*===\s*"estado"[\s\S]*metaDocumentEstado/,
    );
  });

  it("#/municipio/3550308/<tema> personaliza título, description, canonical da cidade e breadcrumb", () => {
    const hub = metaPorRota(lerRota("#/municipio/3550308"), {
      nomeMunicipio: "São Paulo",
      uf: "SP",
    });
    expect(hub.url).toBe(URL_CANONICA + "#/municipio/3550308");
    expect(hub.titulo).toMatch(/Quantos carros tem em São Paulo/);
    expect(
      breadcrumbPorRota(lerRota("#/municipio/3550308"), {
        rotuloMunicipio: "São Paulo (SP)",
      })?.map((i) => i.nome),
    ).toEqual(["Início", "Estados", "SP", "São Paulo"]);

    const casos: {
      tema:
        | "exclusivos"
        | "marcas"
        | "modelos"
        | "combustivel"
        | "cores"
        | "ano-fabricacao"
        | "tipos-de-veiculos"
        | "historico";
      titulo: RegExp;
      descricao: RegExp;
      breadcrumb: string;
    }[] = [
      {
        tema: "exclusivos",
        titulo: /exclusivos.*em São Paulo \(SP\)/i,
        descricao: /exclusivos|raros|SENATRAN/i,
        breadcrumb: "Exclusivos",
      },
      {
        tema: "marcas",
        titulo: /marcas mais registradas em São Paulo \(SP\)/i,
        descricao: /marcas|SENATRAN/i,
        breadcrumb: "Marcas",
      },
      {
        tema: "modelos",
        titulo: /modelos mais registrados em São Paulo \(SP\)/i,
        descricao: /modelos|SENATRAN/i,
        breadcrumb: "Modelos",
      },
      {
        tema: "combustivel",
        titulo: /combustível.*em São Paulo \(SP\)/i,
        descricao: /elétricos|híbridos|flex|gasolina|diesel/i,
        breadcrumb: "Combustível",
      },
      {
        tema: "cores",
        titulo: /cor de carro mais comum em São Paulo \(SP\)/i,
        descricao: /cor/i,
        breadcrumb: "Cores",
      },
      {
        tema: "ano-fabricacao",
        titulo: /ano de fabricação|idade da frota/i,
        descricao: /fabricação/i,
        breadcrumb: "Ano de fabricação",
      },
      {
        tema: "tipos-de-veiculos",
        titulo: /tipo de veículo.*em São Paulo \(SP\)/i,
        descricao: /automóveis|motos|caminhões/i,
        breadcrumb: "Tipos de veículo",
      },
      {
        tema: "historico",
        titulo: /evolução da frota|histórico/i,
        descricao: /evolução|histórico|SENATRAN/i,
        breadcrumb: "Histórico",
      },
    ];

    const titulos = new Set<string>();
    const descricoes = new Set<string>();
    for (const c of casos) {
      const hash = `#/municipio/3550308/${c.tema}`;
      const meta = metaPorRota(lerRota(hash), {
        nomeMunicipio: "São Paulo",
        uf: "SP",
        temaMunicipio: c.tema,
      });
      expect(meta.titulo, hash).toMatch(c.titulo);
      expect(meta.titulo.length, hash).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
      expect(meta.descricao, hash).toMatch(c.descricao);
      expect(meta.descricao.length, hash).toBeGreaterThanOrEqual(
        LIMITE_DESC_MIN,
      );
      expect(meta.descricao.length, hash).toBeLessThanOrEqual(LIMITE_DESC_MAX);
      // Sem página estática por tema: canonical da cidade.
      expect(meta.url, hash).toBe(URL_CANONICA + "cidade/sao-paulo/");
      expect(metaSeoValida(meta), hash).toBe(true);
      expect(meta.titulo + meta.descricao, hash).not.toMatch(
        /\d{1,3}(?:\.\d{3})+/,
      );

      const bc = breadcrumbPorRota(lerRota(hash), {
        rotuloMunicipio: "São Paulo (SP)",
        uf: "SP",
        temaMunicipio: c.tema,
        hash,
      });
      expect(
        bc?.map((i) => i.nome),
        hash,
      ).toEqual(["Início", "SP", "São Paulo", c.breadcrumb]);
      expect(bc?.[0]?.url).toBe(URL_CANONICA + "#/");
      expect(bc?.[1]?.url).toBe(URL_CANONICA + "estado/sp/");
      expect(bc?.[2]?.url).toBe(URL_CANONICA + "cidade/sao-paulo/");
      expect(bc?.[3]?.url).toBe(URL_CANONICA + "cidade/sao-paulo/");

      titulos.add(meta.titulo);
      descricoes.add(meta.descricao);
      expect(meta.titulo, hash).not.toBe(hub.titulo);
      expect(meta.descricao, hash).not.toBe(hub.descricao);
      expect(meta.url, hash).not.toBe(hub.url);
    }
    expect(titulos.size).toBe(casos.length);
    expect(descricoes.size).toBe(casos.length);

    // Hub sem tema permanece idêntico.
    const hubDeNovo = metaPorRota(lerRota("#/municipio/3550308"), {
      nomeMunicipio: "São Paulo",
      uf: "SP",
    });
    expect(hubDeNovo).toEqual(hub);
  });

  it("#/ranking/municipios e #/ranking/estados personalizam SEO com ?indicador= e ?tipo=", () => {
    const hubMun = metaPorRota(lerRota("#/ranking/municipios"));
    const hubEst = metaPorRota(lerRota("#/ranking/estados"));
    // Hub padrão = frota total → *-maior-frota (não *-mais-carros).
    expect(hubMun.url).toBe(URL_CANONICA + "rankings/cidades-maior-frota/");
    expect(hubMun.titulo).toMatch(/maior frota/i);
    expect(hubMun.descricao).toMatch(/frota total|maior frota/i);
    expect(hubEst.url).toBe(URL_CANONICA + "rankings/estados-maior-frota/");
    expect(hubEst.titulo).toMatch(/maior frota/i);
    expect(hubEst.descricao).toMatch(/frota total|maior frota/i);

    const casos: {
      hash: string;
      titulo: RegExp;
      descricao: RegExp;
      url: string;
    }[] = [
      {
        hash: "#/ranking/municipios?tipo=automovel",
        titulo: /cidades com mais (carros|automóveis)/i,
        descricao: /mais (carros|automóveis)|tipo SENATRAN/i,
        url: URL_CANONICA + "rankings/cidades-mais-carros/",
      },
      {
        hash: "#/ranking/estados?tipo=automovel",
        titulo: /estados com mais (carros|automóveis)/i,
        descricao: /mais (carros|automóveis)|tipo SENATRAN/i,
        url: URL_CANONICA + "rankings/estados-mais-carros/",
      },
      {
        hash: "#/ranking/municipios?indicador=automoveis-por-mil",
        titulo: /cidades com mais carros por habitante/i,
        descricao: /carros por habitante|automóveis por 1\.000/i,
        url: URL_CANONICA + "rankings/carros-por-habitante/",
      },
      {
        hash: "#/ranking/municipios?indicador=por-mil",
        titulo:
          /cidades com mais veículos por habitante|veículos por habitante/i,
        descricao: /veículos por habitante|densidade da frota por 1\.000/i,
        url: URL_CANONICA + "rankings/cidades-veiculos-por-habitante/",
      },
      {
        hash: "#/ranking/municipios?indicador=motocicletas-por-mil",
        titulo: /cidades com mais motos por habitante/i,
        descricao: /motos por habitante|motocicletas por 1\.000/i,
        url: URL_CANONICA + "rankings/motos-por-habitante/",
      },
      {
        hash: "#/ranking/municipios?tipo=caminhao",
        titulo: /cidades com mais caminhões/i,
        descricao: /mais caminhões|tipo SENATRAN/i,
        url: URL_CANONICA + "rankings/cidades-mais-caminhoes/",
      },
      {
        hash: "#/ranking/municipios?tipo=motocicleta",
        titulo: /cidades com mais motos/i,
        descricao: /mais motos|tipo SENATRAN/i,
        url: URL_CANONICA + "rankings/cidades-mais-motos/",
      },
      {
        hash: "#/ranking/municipios?tipo=onibus",
        titulo: /cidades com mais ônibus/i,
        descricao: /mais ônibus|tipo SENATRAN/i,
        url: URL_CANONICA + "rankings/cidades-mais-onibus/",
      },
      {
        hash: "#/ranking/estados?tipo=motocicleta",
        titulo: /estados com mais motos/i,
        descricao: /mais motos|tipo SENATRAN/i,
        url: URL_CANONICA + "rankings/estados-mais-motos/",
      },
      {
        hash: "#/ranking/estados?indicador=automoveis-por-mil",
        titulo: /estados com mais carros por habitante/i,
        descricao: /carros por habitante|automóveis por 1\.000/i,
        url: URL_CANONICA + "rankings/estados-carros-por-habitante/",
      },
      {
        hash: "#/ranking/estados?indicador=por-mil",
        titulo:
          /estados com mais veículos por habitante|veículos por habitante/i,
        descricao: /veículos por habitante|densidade da frota por 1\.000/i,
        url: URL_CANONICA + "rankings/estados-veiculos-por-habitante/",
      },
      {
        hash: "#/ranking/estados?indicador=motocicletas-por-mil",
        titulo: /estados com mais motos por habitante/i,
        descricao: /motos por habitante|motocicletas por 1\.000/i,
        url: URL_CANONICA + "rankings/estados-motos-por-habitante/",
      },
      {
        hash: "#/ranking/estados?tipo=caminhao",
        titulo: /estados com mais caminhões/i,
        descricao: /mais caminhões|tipo SENATRAN/i,
        url: URL_CANONICA + "rankings/estados-mais-caminhoes/",
      },
      {
        hash: "#/ranking/municipios?indicador=eletricos",
        titulo: /cidades com mais elétricos e híbridos/i,
        descricao: /elétricos e híbridos/i,
        url: URL_CANONICA + "rankings/cidades-veiculos-eletricos/",
      },
      {
        hash: "#/ranking/estados?indicador=eletricos",
        titulo: /estados com mais elétricos e híbridos/i,
        descricao: /elétricos e híbridos/i,
        url: URL_CANONICA + "rankings/estados-veiculos-eletricos/",
      },
      {
        hash: "#/ranking/municipios?indicador=crescimento",
        titulo: /crescimento da frota/i,
        descricao: /crescimento da frota/i,
        url: URL_CANONICA + "rankings/cidades-crescimento-frota/",
      },
      {
        hash: "#/ranking/estados?indicador=crescimento",
        titulo: /crescimento da frota/i,
        descricao: /crescimento da frota/i,
        url: URL_CANONICA + "rankings/estados-crescimento-frota/",
      },
      {
        hash: "#/ranking/estados?indicador=motos-pct",
        titulo: /% de motos na frota/i,
        descricao: /motocicletas na frota/i,
        url: URL_CANONICA + "rankings/estados-proporcao-motos/",
      },
      {
        hash: "#/ranking/municipios?indicador=motos-pct",
        titulo: /% de motos na frota/i,
        descricao: /motocicletas na frota/i,
        url: URL_CANONICA + "rankings/cidades-proporcao-motos/",
      },
      {
        hash: "#/ranking/estados?indicador=eletricos-pct",
        titulo: /estados com maior % de elétricos e híbridos/i,
        descricao: /elétricos e híbridos na frota/i,
        url: URL_CANONICA + "rankings/estados-proporcao-eletricos/",
      },
      {
        hash: "#/ranking/municipios?indicador=eletricos-pct",
        titulo: /cidades com maior % de elétricos e híbridos/i,
        descricao: /elétricos e híbridos na frota/i,
        url: URL_CANONICA + "rankings/cidades-proporcao-eletricos/",
      },
      {
        hash: "#/ranking/estados?tipo=automovel&indicador=tipo-pct",
        titulo: /% de carros na frota/i,
        descricao: /% de carros na frota/i,
        url: URL_CANONICA + "rankings/estados-proporcao-carros/",
      },
      {
        hash: "#/ranking/municipios?tipo=automovel&indicador=tipo-pct",
        titulo: /% de carros na frota/i,
        descricao: /% de carros na frota/i,
        url: URL_CANONICA + "rankings/cidades-proporcao-carros/",
      },
      {
        hash: "#/ranking/estados?tipo=caminhao&indicador=tipo-pct",
        titulo: /% de caminhões na frota/i,
        descricao: /% de caminhões na frota/i,
        url: URL_CANONICA + "rankings/estados-proporcao-caminhoes/",
      },
      {
        hash: "#/ranking/municipios?tipo=caminhao&indicador=tipo-pct",
        titulo: /% de caminhões na frota/i,
        descricao: /% de caminhões na frota/i,
        url: URL_CANONICA + "rankings/cidades-proporcao-caminhoes/",
      },
      {
        hash: "#/ranking/estados?tipo=caminhonete&indicador=tipo-pct",
        titulo: /% de caminhonetes na frota/i,
        descricao: /% de caminhonetes na frota/i,
        url: URL_CANONICA + "rankings/estados-proporcao-caminhonetes/",
      },
      {
        hash: "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct",
        titulo: /% de caminhonetes na frota/i,
        descricao: /% de caminhonetes na frota/i,
        url: URL_CANONICA + "rankings/cidades-proporcao-caminhonetes/",
      },
      {
        hash: "#/ranking/estados?tipo=onibus&indicador=tipo-pct",
        titulo: /% de ônibus na frota/i,
        descricao: /% de ônibus na frota/i,
        url: URL_CANONICA + "rankings/estados-proporcao-onibus/",
      },
      {
        hash: "#/ranking/municipios?tipo=onibus&indicador=tipo-pct",
        titulo: /% de ônibus na frota/i,
        descricao: /% de ônibus na frota/i,
        url: URL_CANONICA + "rankings/cidades-proporcao-onibus/",
      },
    ];

    // `ord=valor-asc` / `ordem=asc` → canonical *-menos-carros + título “menos”.
    const munAsc = metaPorRota(
      lerRota("#/ranking/municipios"),
      filtrosRankingDoHash("#/ranking/municipios?ord=valor-asc"),
    );
    expect(munAsc.url).toBe(URL_CANONICA + "rankings/cidades-menos-carros/");
    expect(munAsc.titulo).toMatch(/cidades com menos carros/i);
    expect(munAsc.descricao).toMatch(/menos carros/i);
    const munAscLegado = metaPorRota(
      lerRota("#/ranking/municipios"),
      filtrosRankingDoHash("#/ranking/municipios?ordem=asc"),
    );
    expect(munAscLegado.url).toBe(
      URL_CANONICA + "rankings/cidades-menos-carros/",
    );
    expect(munAscLegado.titulo).toMatch(/cidades com menos carros/i);

    // Porte + uf refletem no título; canonical permanece hash SPA.
    const porteUf = metaPorRota(
      lerRota("#/ranking/municipios"),
      filtrosRankingDoHash("#/ranking/municipios?porte=ate-20k&uf=sp"),
    );
    expect(porteUf.titulo).toMatch(/cidades pequenas/i);
    expect(porteUf.titulo).toMatch(/são paulo/i);
    // Sem path estático → canonical hash SPA (metaPorRota deriva do hash).
    expect(porteUf.url).toBe(URL_CANONICA + "#/ranking/municipios");

    const estAsc = metaPorRota(
      lerRota("#/ranking/estados"),
      filtrosRankingDoHash("#/ranking/estados?ord=valor-asc"),
    );
    expect(estAsc.titulo).toMatch(/estados com menos carros/i);
    expect(estAsc.url).toBe(URL_CANONICA + "rankings/estados-menos-carros/");
    const estAscLegado = metaPorRota(
      lerRota("#/ranking/estados"),
      filtrosRankingDoHash("#/ranking/estados?ordem=asc"),
    );
    expect(estAscLegado.url).toBe(
      URL_CANONICA + "rankings/estados-menos-carros/",
    );
    expect(estAscLegado.titulo).toMatch(/estados com menos carros/i);

    // Filtros extras / tipo / outro indicador → canonical SPA (não *-menos-carros).
    expect(
      metaPorRota(
        lerRota("#/ranking/estados"),
        filtrosRankingDoHash("#/ranking/estados?regiao=norte&ord=valor-asc"),
      ).url,
    ).toBe(URL_CANONICA + "#/ranking/estados");
    expect(
      metaPorRota(
        lerRota("#/ranking/estados"),
        filtrosRankingDoHash(
          "#/ranking/estados?indicador=motos-pct&ord=valor-asc",
        ),
      ).url,
    ).toBe(URL_CANONICA + "#/ranking/estados?indicador=motos-pct");
    expect(
      metaPorRota(
        lerRota("#/ranking/estados"),
        filtrosRankingDoHash(
          "#/ranking/estados?tipo=motocicleta&ord=valor-asc",
        ),
      ).url,
    ).toBe(URL_CANONICA + "#/ranking/estados?tipo=motocicleta");

    // por-mil + automovel/moto → mesmas páginas de *-por-mil (título pode
    // coincidir após o teto SERP; validamos só o canonical aqui).
    expect(
      metaPorRota(
        lerRota("#/ranking/municipios"),
        filtrosRankingDoHash(
          "#/ranking/municipios?indicador=por-mil&tipo=automovel",
        ),
      ).url,
    ).toBe(URL_CANONICA + "rankings/carros-por-habitante/");
    expect(
      metaPorRota(
        lerRota("#/ranking/municipios"),
        filtrosRankingDoHash(
          "#/ranking/municipios?indicador=por-mil&tipo=motocicleta",
        ),
      ).url,
    ).toBe(URL_CANONICA + "rankings/motos-por-habitante/");
    expect(
      metaPorRota(
        lerRota("#/ranking/municipios"),
        filtrosRankingDoHash(
          "#/ranking/municipios?indicador=por-mil&tipo=caminhao",
        ),
      ).url,
    ).toBe(
      URL_CANONICA + "#/ranking/municipios?tipo=caminhao&indicador=por-mil",
    );
    expect(
      metaPorRota(
        lerRota("#/ranking/municipios"),
        filtrosRankingDoHash("#/ranking/municipios?indicador=por-mil&uf=sp"),
      ).url,
    ).toBe(URL_CANONICA + "#/ranking/municipios?indicador=por-mil");
    expect(
      metaPorRota(
        lerRota("#/ranking/municipios"),
        filtrosRankingDoHash("#/ranking/municipios?indicador=por-mil&ord=asc"),
      ).url,
    ).toBe(URL_CANONICA + "#/ranking/municipios?indicador=por-mil");
    expect(
      metaPorRota(
        lerRota("#/ranking/estados"),
        filtrosRankingDoHash(
          "#/ranking/estados?indicador=por-mil&tipo=automovel",
        ),
      ).url,
    ).toBe(URL_CANONICA + "rankings/estados-carros-por-habitante/");
    expect(
      metaPorRota(
        lerRota("#/ranking/estados"),
        filtrosRankingDoHash(
          "#/ranking/estados?indicador=por-mil&tipo=motocicleta",
        ),
      ).url,
    ).toBe(URL_CANONICA + "rankings/estados-motos-por-habitante/");
    expect(
      metaPorRota(
        lerRota("#/ranking/estados"),
        filtrosRankingDoHash(
          "#/ranking/estados?indicador=por-mil&tipo=caminhao",
        ),
      ).url,
    ).toBe(URL_CANONICA + "#/ranking/estados?tipo=caminhao&indicador=por-mil");
    expect(
      metaPorRota(
        lerRota("#/ranking/estados"),
        filtrosRankingDoHash(
          "#/ranking/estados?indicador=por-mil&regiao=sudeste",
        ),
      ).url,
    ).toBe(URL_CANONICA + "#/ranking/estados?indicador=por-mil");
    expect(
      metaPorRota(
        lerRota("#/ranking/estados"),
        filtrosRankingDoHash("#/ranking/estados?indicador=por-mil&ord=asc"),
      ).url,
    ).toBe(URL_CANONICA + "#/ranking/estados?indicador=por-mil");

    const titulos = new Set<string>();
    for (const c of casos) {
      const rota = lerRota(c.hash);
      const filtros = filtrosRankingDoHash(c.hash);
      const meta = metaPorRota(rota, filtros);
      expect(meta.titulo, c.hash).toMatch(c.titulo);
      expect(meta.titulo.length, c.hash).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
      expect(meta.descricao, c.hash).toMatch(c.descricao);
      expect(meta.descricao.length, c.hash).toBeGreaterThanOrEqual(
        LIMITE_DESC_MIN,
      );
      expect(meta.descricao.length, c.hash).toBeLessThanOrEqual(
        LIMITE_DESC_MAX,
      );
      expect(meta.url, c.hash).toBe(c.url);
      expect(metaSeoValida(meta), c.hash).toBe(true);
      expect(meta.titulo, c.hash).not.toBe(
        rota.pagina === "ranking-municipios" ? hubMun.titulo : hubEst.titulo,
      );
      titulos.add(meta.titulo);
    }
    expect(titulos.size).toBe(casos.length);

    // Parâmetros desconhecidos (ou indicador=total) preservam o hub.
    expect(
      metaPorRota(lerRota("#/ranking/municipios"), {
        ...filtrosRankingDoHash("#/ranking/municipios?indicador=xyz"),
      }),
    ).toEqual(hubMun);
    expect(
      metaPorRota(lerRota("#/ranking/municipios"), {
        ...filtrosRankingDoHash("#/ranking/municipios?tipo=nave-espacial"),
      }),
    ).toEqual(hubMun);
    expect(
      metaPorRota(lerRota("#/ranking/estados"), {
        ...filtrosRankingDoHash("#/ranking/estados?indicador=total&tipo=total"),
      }),
    ).toEqual(hubEst);
    expect(filtrosRankingDoHash("#/ranking/municipios?indicador=xyz")).toEqual(
      {},
    );
    expect(filtrosRankingDoHash("#/ranking/estados?tipo=foo")).toEqual({});

    // idade-media nos municípios: SPA cai no hub — sem ?indicador= no canonical.
    expect(
      filtrosRankingDoHash("#/ranking/municipios?indicador=idade-media"),
    ).toEqual({});
    expect(
      metaPorRota(lerRota("#/ranking/municipios"), {
        ...filtrosRankingDoHash("#/ranking/municipios?indicador=idade-media"),
      }),
    ).toEqual(hubMun);
    expect(
      filtrosRankingDoHash("#/ranking/municipios?indicador=idade-media&uf=SP"),
    ).toMatchObject({ uf: "SP", rankingFiltroExtra: true });
    expect(
      filtrosRankingDoHash("#/ranking/municipios?indicador=idade-media&uf=SP")
        .indicadorRanking,
    ).toBeUndefined();
    const munIdadeUf = metaPorRota(lerRota("#/ranking/municipios"), {
      ...filtrosRankingDoHash(
        "#/ranking/municipios?indicador=idade-media&uf=SP",
      ),
    });
    expect(munIdadeUf.url).toBe(URL_CANONICA + "#/ranking/municipios");
    expect(munIdadeUf.url).not.toContain("idade-media");
    // Nos estados o indicador continua válido.
    expect(
      filtrosRankingDoHash("#/ranking/estados?indicador=idade-media"),
    ).toEqual({ indicadorRanking: "idade-media" });
  });

  it("document.title após render do ranking territorial respeita ?indicador=/?tipo=", () => {
    const genericoMun = /^Ranking de municípios – Brasil/;
    const genericoEst = /^Ranking de estados – Brasil/;
    const casos: {
      hash: string;
      pagina: "ranking-municipios" | "ranking-estados";
      titulo: RegExp;
    }[] = [
      {
        hash: "#/ranking/municipios?indicador=automoveis-por-mil",
        pagina: "ranking-municipios",
        titulo: /cidades com mais carros por habitante/i,
      },
      {
        hash: "#/ranking/municipios?tipo=caminhao",
        pagina: "ranking-municipios",
        titulo: /cidades com mais caminhões/i,
      },
      {
        hash: "#/ranking/estados?indicador=automoveis-por-mil",
        pagina: "ranking-estados",
        titulo: /estados com mais carros por habitante/i,
      },
    ];

    for (const c of casos) {
      // main.ts aplica SEO; a página reafirma o título ao terminar o render.
      const doc = { title: "", querySelector: () => null };
      atualizarMetaPorRota(lerRota(c.hash), doc, { hash: c.hash });
      expect(doc.title, c.hash + " (meta)").toMatch(c.titulo);

      doc.title = tituloDocumentRankingTerritorio(c.pagina, {
        hash: c.hash,
        lugar: "Brasil",
      });
      expect(doc.title, c.hash + " (após render)").toMatch(c.titulo);
      expect(doc.title, c.hash).not.toMatch(
        c.pagina === "ranking-municipios" ? genericoMun : genericoEst,
      );
    }

    // UF/região: filtro SEO + escopo, sem cair no genérico antigo.
    // indicador sem porte/asc → geo só no sufixo (não no sujeito do ranking).
    const comUf = tituloDocumentRankingTerritorio("ranking-municipios", {
      hash: "#/ranking/municipios?indicador=automoveis-por-mil&uf=sc",
      lugar: "Santa Catarina",
    });
    expect(comUf).toMatch(/carros por habitante/i);
    expect(comUf).toContain("Santa Catarina");
    expect(comUf).toMatch(/Quantos Carros$/);
    expect(comUf).not.toMatch(genericoMun);

    const hubComRegiao = tituloDocumentRankingTerritorio("ranking-estados", {
      hash: "#/ranking/estados",
      lugar: "Sul",
    });
    expect(hubComRegiao).toContain("Sul");
    expect(hubComRegiao).toMatch(/maior frota/i);
    expect(inserirEscopoNoTituloSeo("Só o hub", "Brasil")).toBe("Só o hub");

    // porte/asc já trazem o estado no sujeito → sem sufixo duplicado.
    const spAsc = tituloDocumentRankingTerritorio("ranking-municipios", {
      hash: "#/ranking/municipios?uf=SP&ord=valor-asc",
      lugar: "São Paulo",
    });
    expect(spAsc).toMatch(/são paulo/i);
    expect(spAsc).toMatch(/menos carros/i);
    expect(spAsc).toBe(inserirEscopoNoTituloSeo(spAsc, "São Paulo"));
    expect(spAsc.match(/São Paulo/gi)?.length).toBe(1);

    const mgPorte = tituloDocumentRankingTerritorio("ranking-municipios", {
      hash: "#/ranking/municipios?porte=ate-20k&uf=MG",
      lugar: "Minas Gerais",
    });
    expect(mgPorte).toMatch(/minas gerais|em mg/i);
    expect(mgPorte).not.toMatch(/Minas Gerais\s*[–—-]\s*Minas Gerais/u);
    expect(mgPorte).toBe(inserirEscopoNoTituloSeo(mgPorte, "Minas Gerais"));
  });

  it("páginas de ranking usam título SEO dinâmico (não genérico hardcoded)", () => {
    const mun = lerRaiz("src/pagina-ranking-municipios.ts");
    const est = lerRaiz("src/pagina-ranking-estados.ts");
    const mm = lerRaiz("src/pagina-ranking.ts");
    expect(mun).toContain("tituloDocumentRankingTerritorio");
    expect(est).toContain("tituloDocumentRankingTerritorio");
    expect(mm).toContain("tituloDocumentRankingMm");
    expect(mun).not.toMatch(
      /document\.title\s*=\s*tituloPagina\(\s*"Ranking de municípios"/,
    );
    expect(est).not.toMatch(
      /document\.title\s*=\s*tituloPagina\(\s*"Ranking de estados"/,
    );
    expect(mm).not.toMatch(
      /document\.title\s*=\s*tituloPagina\(\s*"Catálogo de Marcas e Modelos"/,
    );
    expect(tituloDocumentRankingMm(null, "#/ranking?tipo=modelos")).toMatch(
      /modelos mais registrados/i,
    );
    expect(tituloDocumentRankingMm("sp", "#/ranking/sp?tipo=marcas")).toMatch(
      /marcas mais registradas/i,
    );
  });

  it("#/ranking e #/ranking/:uf personalizam SEO com ?tipo=marcas|modelos", () => {
    const hubBr = metaPorRota(lerRota("#/ranking"));
    const hubSp = metaPorRota(lerRota("#/ranking/sp"));
    const hubMg = metaPorRota(lerRota("#/ranking/mg"));
    expect(hubBr.url).toBe(URL_CANONICA + "rankings/marcas-mais-registradas/");
    expect(hubBr.titulo).toMatch(/Ranking de marcas e modelos/i);
    expect(hubSp.titulo).toMatch(/Ranking de marcas e modelos em SP/i);
    expect(hubSp.url).toBe(URL_CANONICA + "#/ranking/sp");
    expect(hubMg.titulo).toMatch(/Ranking de marcas e modelos em MG/i);

    const casos: {
      hash: string;
      titulo: RegExp;
      descricao: RegExp;
      url: string;
      /** Título/description de carros exclusivos não misturam motos. */
      semMotos?: boolean;
      /** Título/description de motos exclusivas não misturam carros. */
      semCarrosExclusivos?: boolean;
    }[] = [
      {
        hash: "#/ranking?tipo=modelos",
        titulo: /modelos mais registrados no Brasil/i,
        descricao: /modelos.*registrados no Brasil|por modelo.*SENATRAN/i,
        url: URL_CANONICA + "rankings/modelos-mais-registrados/",
      },
      {
        hash: "#/ranking?tipo=modelos&com_modelo=1",
        titulo: /modelos mais registrados no Brasil/i,
        descricao: /modelos.*registrados no Brasil|por modelo.*SENATRAN/i,
        url: URL_CANONICA + "rankings/modelos-mais-registrados/",
      },
      {
        hash: "#/ranking/sp?tipo=modelos",
        titulo: /modelos mais registrados em São Paulo/i,
        descricao: /modelos.*São Paulo \(SP\)|por modelo.*SENATRAN/i,
        url: URL_CANONICA + "#/ranking/sp?tipo=modelos",
      },
      {
        hash: "#/ranking?tipo=marcas",
        titulo: /marcas mais registradas no Brasil/i,
        descricao: /marcas.*registradas no Brasil|por marca.*SENATRAN/i,
        url: URL_CANONICA + "rankings/marcas-mais-registradas/",
      },
      {
        hash: "#/ranking/mg?tipo=marcas",
        titulo: /marcas mais registradas em Minas Gerais/i,
        descricao: /marcas.*Minas Gerais \(MG\)|por marca.*SENATRAN/i,
        url: URL_CANONICA + "#/ranking/mg?tipo=marcas",
      },
      {
        hash: "#/ranking?tipo=marcas&exclusivas=carros",
        titulo: /marcas de carros exclusivos/i,
        descricao: /carros exclusivos.*sem misturar motos|SENATRAN/i,
        url: URL_CANONICA + "rankings/marcas-carros-exclusivos/",
        semMotos: true,
      },
      {
        hash: "#/ranking?tipo=marcas&exclusivas=1",
        titulo: /marcas de carros exclusivos/i,
        descricao: /carros exclusivos.*sem misturar motos|SENATRAN/i,
        url: URL_CANONICA + "rankings/marcas-carros-exclusivos/",
        semMotos: true,
      },
      {
        hash: "#/ranking?tipo=marcas&exclusivas=motos",
        titulo: /marcas de motos exclusivas/i,
        descricao: /motos exclusivas.*sem misturar carros|SENATRAN/i,
        url: URL_CANONICA + "rankings/marcas-motos-exclusivas/",
        semCarrosExclusivos: true,
      },
      {
        hash: "#/ranking?tipo=marcas&exclusivas=carros&q=ferrari",
        titulo: /marcas de carros exclusivos/i,
        descricao: /carros exclusivos.*sem misturar motos|SENATRAN/i,
        url: URL_CANONICA + "#/ranking?tipo=marcas&exclusivas=1",
        semMotos: true,
      },
      {
        hash: "#/ranking/sp?tipo=marcas&exclusivas=motos",
        titulo: /marcas de motos exclusivas em São Paulo/i,
        descricao: /motos exclusivas.*São Paulo \(SP\)|sem misturar carros/i,
        url: URL_CANONICA + "#/ranking/sp?tipo=marcas&exclusivas=motos",
        semCarrosExclusivos: true,
      },
      {
        hash: "#/ranking?tipo=modelos&exclusivas=carros",
        titulo: /modelos de carros exclusivos/i,
        descricao: /carros exclusivos.*sem misturar motos|SENATRAN/i,
        url: URL_CANONICA + "rankings/modelos-carros-exclusivos/",
        semMotos: true,
      },
      {
        hash: "#/ranking?tipo=modelos&exclusivas=1",
        titulo: /modelos de carros exclusivos/i,
        descricao: /carros exclusivos.*sem misturar motos|SENATRAN/i,
        url: URL_CANONICA + "rankings/modelos-carros-exclusivos/",
        semMotos: true,
      },
      {
        hash: "#/ranking?tipo=modelos&exclusivas=carros&com_modelo=1",
        titulo: /modelos de carros exclusivos/i,
        descricao: /carros exclusivos.*sem misturar motos|SENATRAN/i,
        url: URL_CANONICA + "rankings/modelos-carros-exclusivos/",
        semMotos: true,
      },
      {
        hash: "#/ranking?tipo=modelos&exclusivas=motos",
        titulo: /modelos de motos exclusivas/i,
        descricao: /motos exclusivas.*sem misturar carros|SENATRAN/i,
        url: URL_CANONICA + "rankings/modelos-motos-exclusivas/",
        semCarrosExclusivos: true,
      },
      {
        hash: "#/ranking?tipo=modelos&exclusivas=motos&com_modelo=1",
        titulo: /modelos de motos exclusivas/i,
        descricao: /motos exclusivas.*sem misturar carros|SENATRAN/i,
        url: URL_CANONICA + "rankings/modelos-motos-exclusivas/",
        semCarrosExclusivos: true,
      },
      {
        hash: "#/ranking?tipo=modelos&exclusivas=carros&q=cayenne",
        titulo: /modelos de carros exclusivos/i,
        descricao: /carros exclusivos.*sem misturar motos|SENATRAN/i,
        url: URL_CANONICA + "#/ranking?tipo=modelos&exclusivas=1",
        semMotos: true,
      },
      {
        hash: "#/ranking/sp?tipo=modelos&exclusivas=motos",
        titulo: /modelos de motos exclusivas em São Paulo/i,
        descricao: /motos exclusivas.*São Paulo \(SP\)|sem misturar carros/i,
        url: URL_CANONICA + "#/ranking/sp?tipo=modelos&exclusivas=motos",
        semCarrosExclusivos: true,
      },
    ];

    for (const c of casos) {
      const rota = lerRota(c.hash);
      const filtros = filtrosRankingMmDoHash(c.hash);
      const meta = metaPorRota(rota, filtros);
      expect(meta.titulo, c.hash).toMatch(c.titulo);
      expect(meta.titulo.length, c.hash).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
      expect(meta.descricao, c.hash).toMatch(c.descricao);
      expect(meta.descricao.length, c.hash).toBeGreaterThanOrEqual(
        LIMITE_DESC_MIN,
      );
      expect(meta.descricao.length, c.hash).toBeLessThanOrEqual(
        LIMITE_DESC_MAX,
      );
      expect(meta.url, c.hash).toBe(c.url);
      expect(metaSeoValida(meta), c.hash).toBe(true);
      if (c.semMotos) {
        expect(meta.titulo, c.hash).not.toMatch(/motos/i);
        expect(meta.descricao, c.hash).not.toMatch(/motos exclusivas/i);
      }
      if (c.semCarrosExclusivos) {
        expect(meta.titulo, c.hash).not.toMatch(/carros exclusivos/i);
        expect(meta.descricao, c.hash).not.toMatch(/carros exclusivos/i);
      }
      const hub = c.hash.startsWith("#/ranking/sp")
        ? hubSp
        : c.hash.startsWith("#/ranking/mg")
          ? hubMg
          : hubBr;
      expect(meta.titulo, c.hash).not.toBe(hub.titulo);
      // Hub nacional e `?tipo=marcas` compartilham a mesma página estática.
      if (c.url !== hub.url) {
        expect(meta.url, c.hash).not.toBe(hub.url);
      }
    }

    // ?com_modelo=1 não muda título/description nem a canonical estática.
    const semCom = metaPorRota(
      lerRota("#/ranking?tipo=modelos"),
      filtrosRankingMmDoHash("#/ranking?tipo=modelos"),
    );
    const comCom = metaPorRota(
      lerRota("#/ranking?tipo=modelos&com_modelo=1"),
      filtrosRankingMmDoHash("#/ranking?tipo=modelos&com_modelo=1"),
    );
    expect(comCom.titulo).toBe(semCom.titulo);
    expect(comCom.descricao).toBe(semCom.descricao);
    expect(comCom.url).toBe(semCom.url);
    expect(comCom.url).toBe(
      URL_CANONICA + "rankings/modelos-mais-registrados/",
    );

    // Parâmetros desconhecidos (ou tipo SENATRAN territorial) preservam o hub.
    expect(
      metaPorRota(lerRota("#/ranking"), {
        ...filtrosRankingMmDoHash("#/ranking?tipo=xyz"),
      }),
    ).toEqual(hubBr);
    expect(
      metaPorRota(lerRota("#/ranking"), {
        ...filtrosRankingMmDoHash("#/ranking?tipo=caminhao"),
      }),
    ).toEqual(hubBr);
    expect(
      metaPorRota(lerRota("#/ranking/sp"), {
        ...filtrosRankingMmDoHash("#/ranking/sp?tipo=nave"),
      }),
    ).toEqual(hubSp);
    expect(filtrosRankingMmDoHash("#/ranking?tipo=xyz")).toEqual({});
    expect(filtrosRankingMmDoHash("#/ranking?tipo=caminhao")).toEqual({});
    expect(filtrosRankingMmDoHash("#/ranking?com_modelo=1")).toEqual({});
    expect(
      filtrosRankingMmDoHash("#/ranking?tipo=marcas&com_modelo=1"),
    ).toEqual({ tipoRankingMm: "marcas" });
    expect(
      filtrosRankingMmDoHash("#/ranking?tipo=modelos&com_modelo=1"),
    ).toEqual({ tipoRankingMm: "modelos", comModeloRankingMm: true });
    expect(
      filtrosRankingMmDoHash("#/ranking?tipo=marcas&exclusivas=carros"),
    ).toEqual({ tipoRankingMm: "marcas", exclusivasRankingMm: "carros" });
    expect(
      filtrosRankingMmDoHash("#/ranking?tipo=marcas&exclusivas=1"),
    ).toEqual({ tipoRankingMm: "marcas", exclusivasRankingMm: "carros" });
    expect(
      filtrosRankingMmDoHash("#/ranking?tipo=marcas&exclusivas=motos"),
    ).toEqual({ tipoRankingMm: "marcas", exclusivasRankingMm: "motos" });
    expect(
      filtrosRankingMmDoHash(
        "#/ranking?tipo=marcas&exclusivas=carros&q=ferrari",
      ),
    ).toEqual({
      tipoRankingMm: "marcas",
      exclusivasRankingMm: "carros",
      rankingFiltroExtra: true,
    });
    expect(
      filtrosRankingMmDoHash("#/ranking?tipo=modelos&exclusivas=carros"),
    ).toEqual({ tipoRankingMm: "modelos", exclusivasRankingMm: "carros" });
    expect(
      filtrosRankingMmDoHash(
        "#/ranking?tipo=modelos&exclusivas=motos&com_modelo=1",
      ),
    ).toEqual({
      tipoRankingMm: "modelos",
      comModeloRankingMm: true,
      exclusivasRankingMm: "motos",
    });
    expect(
      filtrosRankingMmDoHash(
        "#/ranking?tipo=modelos&exclusivas=carros&q=cayenne",
      ),
    ).toEqual({
      tipoRankingMm: "modelos",
      exclusivasRankingMm: "carros",
      rankingFiltroExtra: true,
    });
  });

  it("atualizarMetaPorRota deriva ?indicador=/?tipo= de extras.hash nos rankings", () => {
    const attrs = new Map<string, string>();
    const scripts = new Map<string, { textContent: string }>();
    const doc = {
      title: "",
      querySelector: (sel: string) => {
        const chaves: Record<string, string> = {
          'meta[name="description"]': "description",
          'meta[property="og:title"]': "og:title",
          'meta[property="og:description"]': "og:description",
          'meta[property="og:url"]': "og:url",
          'meta[name="twitter:title"]': "twitter:title",
          'meta[name="twitter:description"]': "twitter:description",
          'link[rel="canonical"]': "canonical",
        };
        const chave = chaves[sel];
        if (!chave) return null;
        return {
          setAttribute: (_n: string, v: string) => void attrs.set(chave, v),
        };
      },
      getElementById: (id: string) => {
        const s = scripts.get(id);
        if (!s) return null;
        return {
          get textContent() {
            return s.textContent;
          },
          set textContent(v: string) {
            s.textContent = v;
          },
          remove: () => void scripts.delete(id),
        };
      },
      createElement: () => ({ type: "", id: "", textContent: "" }),
      head: {
        appendChild: (el: { id: string; textContent: string }) => {
          scripts.set(el.id, { textContent: el.textContent });
        },
      },
    };

    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=automoveis-por-mil",
    });
    expect(doc.title).toMatch(/cidades com mais carros por habitante/i);
    expect(doc.title.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/carros-por-habitante/",
    );
    expect(attrs.get("og:title")).toBe(doc.title);
    expect(attrs.get("twitter:description")).toMatch(/carros por habitante/i);

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?tipo=motocicleta",
    });
    expect(doc.title).toMatch(/estados com mais motos/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-mais-motos/",
    );
    expect(attrs.get("description")).toMatch(/motos/i);

    // Desconhecido → hub (canonical estático do padrão = frota total).
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?tipo=dragao",
    });
    expect(doc.title).toMatch(/maior frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-maior-frota/",
    );

    // Filtro extra (uf) → canonical permanece hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?tipo=caminhao&uf=sp",
    });
    expect(doc.title).toMatch(/cidades com mais caminhões/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?tipo=caminhao",
    );

    // Elétricos sem filtro → páginas estáticas; com uf/região → hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=eletricos",
    });
    expect(doc.title).toMatch(/cidades com mais elétricos e híbridos/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-veiculos-eletricos/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=eletricos",
    });
    expect(doc.title).toMatch(/estados com mais elétricos e híbridos/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-veiculos-eletricos/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=eletricos&uf=sp",
    });
    expect(doc.title).toMatch(/elétricos e híbridos/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?indicador=eletricos",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=eletricos&regiao=sudeste",
    });
    expect(doc.title).toMatch(/elétricos e híbridos/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?indicador=eletricos",
    );

    // Crescimento sem filtro → página estática; com região/UF → hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=crescimento",
    });
    expect(doc.title).toMatch(/crescimento da frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-crescimento-frota/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=crescimento&uf=sp",
    });
    expect(doc.title).toMatch(/crescimento da frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?indicador=crescimento",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=crescimento",
    });
    expect(doc.title).toMatch(/crescimento da frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-crescimento-frota/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=crescimento&regiao=sudeste",
    });
    expect(doc.title).toMatch(/crescimento da frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?indicador=crescimento",
    );

    // motos-pct sem filtro → página estática; com recorte → hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=motos-pct",
    });
    expect(doc.title).toMatch(/% de motos na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-proporcao-motos/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=motos-pct&regiao=sudeste",
    });
    expect(doc.title).toMatch(/% de motos na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?indicador=motos-pct",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=motos-pct",
    });
    expect(doc.title).toMatch(/% de motos na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-motos/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=motos-pct&uf=sp",
    });
    expect(doc.title).toMatch(/% de motos na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?indicador=motos-pct",
    );

    // eletricos-pct sem filtro → página estática; com recorte → hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=eletricos-pct",
    });
    expect(doc.title).toMatch(/estados com maior % de elétricos e híbridos/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-proporcao-eletricos/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=eletricos-pct&regiao=sudeste",
    });
    expect(doc.title).toMatch(/% de elétricos e híbridos/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?indicador=eletricos-pct",
    );

    // diesel-pct sem filtro → estados-proporcao-diesel; com região → hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=diesel-pct",
    });
    expect(doc.title).toMatch(
      /estados com maior proporção de veículos a diesel/i,
    );
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-proporcao-diesel/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=diesel-pct&regiao=centro-oeste",
    });
    expect(doc.title).toMatch(/proporção de veículos a diesel/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?indicador=diesel-pct",
    );
    // diesel-pct em municípios sem filtro → cidades-proporcao-diesel;
    // com UF → hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=diesel-pct",
    });
    expect(doc.title).toMatch(
      /cidades com maior proporção de veículos a diesel/i,
    );
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-diesel/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=diesel-pct&uf=sp",
    });
    expect(doc.title).toMatch(/proporção de veículos a diesel/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?indicador=diesel-pct",
    );

    // flex-pct sem filtro → estados-proporcao-flex; com região → hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=flex-pct",
    });
    expect(doc.title).toMatch(/estados com maior proporção de carros flex/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-proporcao-flex/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=flex-pct&regiao=centro-oeste",
    });
    expect(doc.title).toMatch(/proporção de carros flex/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?indicador=flex-pct",
    );
    // flex-pct em municípios sem filtro → cidades-proporcao-flex;
    // com UF → hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=flex-pct",
    });
    expect(doc.title).toMatch(/cidades com maior proporção de carros flex/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-flex/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=flex-pct&uf=sp",
    });
    expect(doc.title).toMatch(/proporção de (carros|veículos) flex/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?indicador=flex-pct",
    );

    // gasolina-pct sem filtro → estados-proporcao-gasolina; com região → hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=gasolina-pct",
    });
    expect(doc.title).toMatch(/estados com maior proporção de gasolina/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-proporcao-gasolina/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=gasolina-pct&regiao=centro-oeste",
    });
    expect(doc.title).toMatch(/proporção de (veículos a )?gasolina/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?indicador=gasolina-pct",
    );
    // gasolina-pct em municípios sem filtro → cidades-proporcao-gasolina;
    // com UF → hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=gasolina-pct",
    });
    expect(doc.title).toMatch(
      /cidades com maior proporção de (veículos a )?gasolina/i,
    );
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-gasolina/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=gasolina-pct&uf=sp",
    });
    expect(doc.title).toMatch(/proporção de (veículos a )?gasolina/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?indicador=gasolina-pct",
    );

    // idade-media sem filtro → estados-frota-mais-nova; com região → hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=idade-media",
    });
    expect(doc.title).toMatch(/estados com a frota mais nova/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-frota-mais-nova/",
    );
    // idade-media + ord=valor-desc → estados-frota-mais-antiga.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=idade-media&ord=valor-desc",
    });
    expect(doc.title).toMatch(/estados com a frota mais antiga/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-frota-mais-antiga/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=idade-media&regiao=sudeste",
    });
    expect(doc.title).toMatch(/frota mais nova/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?indicador=idade-media",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=idade-media&ord=valor-desc&regiao=sul",
    });
    expect(doc.title).toMatch(/frota mais antiga/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?indicador=idade-media&ord=valor-desc",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=eletricos-pct",
    });
    expect(doc.title).toMatch(/cidades com maior % de elétricos e híbridos/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-eletricos/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=eletricos-pct&uf=sp",
    });
    expect(doc.title).toMatch(/% de elétricos e híbridos/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?indicador=eletricos-pct",
    );

    // por-mil (frota total) → *-veiculos-por-habitante;
    // tipo=automovel/motocicleta → *-por-habitante; caminhão / filtro / ord → SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=por-mil",
    });
    expect(doc.title).toMatch(/veículos por habitante/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-veiculos-por-habitante/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=por-mil&tipo=automovel",
    });
    expect(doc.title).toMatch(/cidades com mais carros por habitante/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/carros-por-habitante/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=por-mil&tipo=motocicleta",
    });
    expect(doc.title).toMatch(/cidades com mais motos por habitante/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/motos-por-habitante/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=por-mil&tipo=caminhao",
    });
    expect(doc.title).toMatch(/caminhões por habitante/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?tipo=caminhao&indicador=por-mil",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=por-mil&uf=sp",
    });
    expect(doc.title).toMatch(/veículos por habitante/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?indicador=por-mil",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?indicador=por-mil&ord=asc",
    });
    expect(doc.title).toMatch(/veículos por habitante/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?indicador=por-mil",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=por-mil",
    });
    expect(doc.title).toMatch(/veículos por habitante/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-veiculos-por-habitante/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=por-mil&tipo=automovel",
    });
    expect(doc.title).toMatch(/estados com mais carros por habitante/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-carros-por-habitante/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=por-mil&tipo=motocicleta",
    });
    expect(doc.title).toMatch(/estados com mais motos por habitante/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-motos-por-habitante/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=por-mil&tipo=caminhao",
    });
    expect(doc.title).toMatch(/caminhões por habitante/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?tipo=caminhao&indicador=por-mil",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=por-mil&regiao=sudeste",
    });
    expect(doc.title).toMatch(/veículos por habitante/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?indicador=por-mil",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=por-mil&ord=asc",
    });
    expect(doc.title).toMatch(/veículos por habitante/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?indicador=por-mil",
    );

    // tipo-pct automóvel sem filtro → página estática; com recorte → hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?tipo=automovel&indicador=tipo-pct",
    });
    expect(doc.title).toMatch(/% de carros na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-proporcao-carros/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?tipo=automovel&indicador=tipo-pct&regiao=sul",
    });
    expect(doc.title).toMatch(/% de carros na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?tipo=automovel&indicador=tipo-pct",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?tipo=automovel&indicador=tipo-pct",
    });
    expect(doc.title).toMatch(/% de carros na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-carros/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?tipo=automovel&indicador=tipo-pct&uf=sp",
    });
    expect(doc.title).toMatch(/% de carros na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?tipo=automovel&indicador=tipo-pct",
    );

    // tipo-pct caminhão sem filtro → página estática; com recorte → hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?tipo=caminhao&indicador=tipo-pct",
    });
    expect(doc.title).toMatch(/% de caminhões na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-proporcao-caminhoes/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?tipo=caminhao&indicador=tipo-pct&regiao=sul",
    });
    expect(doc.title).toMatch(/% de caminhões na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?tipo=caminhao&indicador=tipo-pct",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?tipo=caminhao&indicador=tipo-pct",
    });
    expect(doc.title).toMatch(/% de caminhões na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-caminhoes/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?tipo=caminhao&indicador=tipo-pct&uf=sp",
    });
    expect(doc.title).toMatch(/% de caminhões na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?tipo=caminhao&indicador=tipo-pct",
    );

    // tipo-pct caminhonete sem filtro → página estática; com recorte → hash SPA.
    // ord=valor-asc (como nos irmãos tipo-pct) mantém canonical em hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?tipo=caminhonete&indicador=tipo-pct",
    });
    expect(doc.title).toMatch(/% de caminhonetes na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-proporcao-caminhonetes/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?tipo=caminhonete&indicador=tipo-pct&regiao=sul",
    });
    expect(doc.title).toMatch(/% de caminhonetes na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?tipo=caminhonete&indicador=tipo-pct",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?tipo=caminhonete&indicador=tipo-pct&ord=valor-asc",
    });
    expect(doc.title).toMatch(/menor proporção de caminhonetes/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?tipo=caminhonete&indicador=tipo-pct",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct",
    });
    expect(doc.title).toMatch(/% de caminhonetes na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-caminhonetes/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct&uf=sp",
    });
    expect(doc.title).toMatch(/% de caminhonetes na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct&ord=valor-asc",
    });
    expect(doc.title).toMatch(/menor proporção de caminhonetes/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct",
    );

    // tipo-pct ônibus sem filtro → página estática; com recorte → hash SPA.
    // ord=valor-asc (como nos irmãos tipo-pct) mantém canonical em hash SPA.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?tipo=onibus&indicador=tipo-pct",
    });
    expect(doc.title).toMatch(/% de ônibus na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-proporcao-onibus/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?tipo=onibus&indicador=tipo-pct&regiao=sul",
    });
    expect(doc.title).toMatch(/% de ônibus na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?tipo=onibus&indicador=tipo-pct",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?tipo=onibus&indicador=tipo-pct&ord=valor-asc",
    });
    expect(doc.title).toMatch(/menor proporção de ônibus/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?tipo=onibus&indicador=tipo-pct",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?tipo=onibus&indicador=tipo-pct",
    });
    expect(doc.title).toMatch(/% de ônibus na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-onibus/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?tipo=onibus&indicador=tipo-pct&uf=sp",
    });
    expect(doc.title).toMatch(/% de ônibus na frota/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?tipo=onibus&indicador=tipo-pct",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?tipo=onibus&indicador=tipo-pct&ord=valor-asc",
    });
    expect(doc.title).toMatch(/menor proporção de ônibus/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/municipios?tipo=onibus&indicador=tipo-pct",
    );

    // Frota total crescente (`ord=valor-asc`) → *-menos-carros + “menos”;
    // com uf/região → hash SPA. Legado `ordem=asc` também mapeia.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?ord=valor-asc",
    });
    expect(doc.title).toMatch(/cidades com menos carros/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-menos-carros/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?ordem=asc",
    });
    expect(doc.title).toMatch(/cidades com menos carros/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/cidades-menos-carros/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?ord=valor-asc&uf=sp",
    });
    expect(doc.title).toMatch(/são paulo/i);
    expect(doc.title).toMatch(/menos carros/i);
    // hash canônico SPA omite `ord`/`uf` (só tipo/indicador em
    // `hashRankingTerritorioSeo`); com filtro extra → sem path estático.
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "#/ranking/municipios");

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/municipios"), doc, {
      hash: "#/ranking/municipios?porte=acima-500k",
    });
    expect(doc.title).toMatch(/metrópoles/i);
    expect(doc.title).toMatch(/mais carros/i);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "#/ranking/municipios");

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?ord=valor-asc",
    });
    expect(doc.title).toMatch(/estados com menos carros/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-menos-carros/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?ordem=asc",
    });
    expect(doc.title).toMatch(/estados com menos carros/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/estados-menos-carros/",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?regiao=norte&ord=valor-asc",
    });
    expect(doc.title).toMatch(/norte/i);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "#/ranking/estados");
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?indicador=motos-pct&ord=valor-asc",
    });
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?indicador=motos-pct",
    );
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/estados"), doc, {
      hash: "#/ranking/estados?tipo=motocicleta&ord=valor-asc",
    });
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/estados?tipo=motocicleta",
    );

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking"), doc, {
      hash: "#/ranking?tipo=modelos&com_modelo=1",
    });
    expect(doc.title).toMatch(/modelos mais registrados no Brasil/i);
    expect(doc.title.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/modelos-mais-registrados/",
    );
    expect(attrs.get("og:title")).toBe(doc.title);
    expect(attrs.get("twitter:description")).toMatch(/modelos/i);

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking/mg"), doc, {
      hash: "#/ranking/mg?tipo=marcas",
    });
    expect(doc.title).toMatch(/marcas mais registradas em Minas Gerais/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/ranking/mg?tipo=marcas",
    );

    // Desconhecido em #/ranking → hub (canonical estático de marcas).
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/ranking"), doc, {
      hash: "#/ranking?tipo=dragao",
    });
    expect(doc.title).toMatch(/Ranking de marcas e modelos/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "rankings/marcas-mais-registradas/",
    );
  });

  it("#/comparar/estados|regioes|marcas personalizam SEO com ?itens= (duelo ativo)", () => {
    const hubEst = metaPorRota(lerRota("#/comparar/estados"));
    const hubReg = metaPorRota(lerRota("#/comparar/regioes"));
    const hubMar = metaPorRota(lerRota("#/comparar/marcas"));
    expect(hubEst.url).toBe(URL_CANONICA + "#/comparar/estados");
    expect(hubEst.titulo).toMatch(/Comparar frota de carros entre estados/i);
    expect(hubReg.titulo).toMatch(/Comparar frota de carros entre regiões/i);
    expect(hubMar.titulo).toMatch(/Comparar marcas e modelos de carros/i);

    const casos: {
      hash: string;
      titulo: RegExp;
      descricao: RegExp;
      url: string;
    }[] = [
      {
        hash: "#/comparar/estados?itens=SP,RJ",
        titulo: /SP × RJ: comparar frota de carros|São Paulo × Rio de Janeiro/i,
        descricao: /SP e RJ|São Paulo.*Rio de Janeiro/i,
        url: URL_CANONICA + "#/comparar/estados?itens=SP,RJ",
      },
      {
        hash: "#/comparar/estados?itens=SP,RJ,MG",
        titulo: /SP, RJ e MG|SP × RJ \(\+1\)/i,
        descricao: /SP, RJ e MG/i,
        url: URL_CANONICA + "#/comparar/estados?itens=SP,RJ,MG",
      },
      {
        hash: "#/comparar/regioes?itens=sudeste,sul",
        titulo: /Sudeste × Sul: comparar frota de carros/i,
        descricao: /Sudeste e Sul/i,
        url: URL_CANONICA + "#/comparar/regioes?itens=sudeste,sul",
      },
      {
        hash: "#/comparar/marcas?itens=ferrari,porsche",
        titulo: /Ferrari × Porsche: comparar marcas/i,
        descricao: /Ferrari e Porsche/i,
        url: URL_CANONICA + "#/comparar/marcas?itens=ferrari,porsche",
      },
    ];

    for (const c of casos) {
      const rota = lerRota(c.hash);
      const filtros = itensCompararDoHash(c.hash);
      const meta = metaPorRota(rota, filtros);
      expect(meta.titulo, c.hash).toMatch(c.titulo);
      expect(meta.titulo.length, c.hash).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
      expect(meta.descricao, c.hash).toMatch(c.descricao);
      expect(meta.descricao.length, c.hash).toBeGreaterThanOrEqual(
        LIMITE_DESC_MIN,
      );
      expect(meta.descricao.length, c.hash).toBeLessThanOrEqual(
        LIMITE_DESC_MAX,
      );
      expect(meta.url, c.hash).toBe(c.url);
      expect(metaSeoValida(meta), c.hash).toBe(true);
      // Rota sozinha (itens no hash) também personaliza — sem extras.
      const soRota = metaPorRota(rota);
      expect(soRota.titulo, c.hash).toBe(meta.titulo);
      expect(soRota.url, c.hash).toBe(meta.url);
    }

    // 0–1 item / inválidos / vazios preservam o hub (título, desc, canonical).
    expect(
      metaPorRota(lerRota("#/comparar/estados"), {
        ...itensCompararDoHash("#/comparar/estados"),
      }),
    ).toEqual(hubEst);
    expect(
      metaPorRota(lerRota("#/comparar/estados?itens=SP"), {
        ...itensCompararDoHash("#/comparar/estados?itens=SP"),
      }),
    ).toEqual(hubEst);
    expect(
      metaPorRota(lerRota("#/comparar/estados?itens="), {
        ...itensCompararDoHash("#/comparar/estados?itens="),
      }),
    ).toEqual(hubEst);
    expect(
      metaPorRota(lerRota("#/comparar/estados?itens=XX,YY"), {
        ...itensCompararDoHash("#/comparar/estados?itens=XX,YY"),
      }),
    ).toEqual(hubEst);
    expect(
      metaPorRota(lerRota("#/comparar/estados?itens=SP,XX"), {
        ...itensCompararDoHash("#/comparar/estados?itens=SP,XX"),
      }),
    ).toEqual(hubEst);
    expect(
      metaPorRota(lerRota("#/comparar/regioes?itens=xyz,abc"), {
        ...itensCompararDoHash("#/comparar/regioes?itens=xyz,abc"),
      }),
    ).toEqual(hubReg);
    expect(
      metaPorRota(lerRota("#/comparar/marcas?itens=!!!"), {
        ...itensCompararDoHash("#/comparar/marcas?itens=!!!"),
      }),
    ).toEqual(hubMar);
    expect(itensCompararDoHash("#/comparar/estados?itens=XX,YY")).toEqual({});
    expect(itensCompararDoHash("#/comparar/estados?itens=SP")).toEqual({
      itensComparar: ["SP"],
    });
    expect(itensCompararDoHash("#/comparar/estados?itens=SP,RJ")).toEqual({
      itensComparar: ["SP", "RJ"],
    });
    expect(
      itensCompararDoHash("#/comparar/marcas?itens=ferrari,porsche"),
    ).toEqual({ itensComparar: ["ferrari", "porsche"] });

    // atualizarMetaPorRota deriva ?itens= de extras.hash.
    const attrs = new Map<string, string>();
    const scripts = new Map<string, { textContent: string }>();
    const doc = {
      title: "",
      querySelector: (sel: string) => {
        const chaves: Record<string, string> = {
          'meta[name="description"]': "description",
          'meta[property="og:title"]': "og:title",
          'meta[property="og:description"]': "og:description",
          'meta[property="og:url"]': "og:url",
          'meta[name="twitter:title"]': "twitter:title",
          'meta[name="twitter:description"]': "twitter:description",
          'link[rel="canonical"]': "canonical",
        };
        const chave = chaves[sel];
        if (!chave) return null;
        return {
          setAttribute: (_n: string, v: string) => void attrs.set(chave, v),
        };
      },
      getElementById: (id: string) => {
        const s = scripts.get(id);
        if (!s) return null;
        return {
          get textContent() {
            return s.textContent;
          },
          set textContent(v: string) {
            s.textContent = v;
          },
          remove: () => void scripts.delete(id),
        };
      },
      head: {
        appendChild: (el: { id: string; textContent: string }) => {
          scripts.set(el.id, el);
        },
      },
      createElement: (tag: string) => {
        if (tag !== "script") throw new Error(tag);
        return {
          id: "",
          type: "",
          textContent: "",
        };
      },
    };

    atualizarMetaPorRota(lerRota("#/comparar/estados"), doc, {
      hash: "#/comparar/estados?itens=SP,RJ",
    });
    expect(doc.title).toMatch(
      /SP × RJ: comparar frota de carros|São Paulo × Rio de Janeiro/i,
    );
    expect(doc.title.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/comparar/estados?itens=SP,RJ",
    );
    expect(attrs.get("og:title")).toBe(doc.title);

    attrs.clear();
    atualizarMetaPorRota(lerRota("#/comparar/marcas"), doc, {
      hash: "#/comparar/marcas?itens=ferrari,porsche",
    });
    expect(doc.title).toMatch(/Ferrari × Porsche: comparar marcas/i);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/comparar/marcas?itens=ferrari,porsche",
    );

    // Query vazia/inválida → hub.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/comparar/estados"), doc, {
      hash: "#/comparar/estados?itens=XX",
    });
    expect(doc.title).toBe(hubEst.titulo);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "#/comparar/estados");
  });

  it("#/comparar?cidades= personaliza SEO com duelo ativo de municípios", () => {
    const hub = metaPorRota(lerRota("#/comparar"));
    expect(hub.url).toBe(URL_CANONICA + "comparar/");
    expect(hub.titulo).toMatch(/Comparar frota de carros entre cidades/i);

    const spRj = [
      { codigo: "3550308", nome: "São Paulo", uf: "SP" },
      { codigo: "3304557", nome: "Rio de Janeiro", uf: "RJ" },
    ];
    const spRjBh = [
      ...spRj,
      { codigo: "3106200", nome: "Belo Horizonte", uf: "MG" },
    ];

    // 2 cidades resolvidas → título/description/canonical do duelo.
    const meta2 = metaPorRota(lerRota("#/comparar?cidades=3550308,3304557"), {
      cidadesComparar: spRj,
    });
    expect(meta2.titulo).toMatch(
      /São Paulo \(SP\) × Rio de Janeiro \(RJ\)|São Paulo × Rio de Janeiro/i,
    );
    expect(meta2.titulo).toMatch(/comparar frota|comparar/i);
    expect(meta2.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(meta2.descricao).toMatch(/São Paulo \(SP\).*Rio de Janeiro \(RJ\)/i);
    expect(meta2.descricao).toMatch(/SENATRAN/i);
    expect(meta2.descricao).toMatch(/IBGE/i);
    expect(meta2.descricao.length).toBeGreaterThanOrEqual(LIMITE_DESC_MIN);
    expect(meta2.descricao.length).toBeLessThanOrEqual(LIMITE_DESC_MAX);
    expect(meta2.url).toBe(URL_CANONICA + "#/comparar?cidades=3550308,3304557");
    expect(metaSeoValida(meta2)).toBe(true);

    // 3+ cidades → forma compacta no título.
    const meta3 = metaPorRota(
      lerRota("#/comparar?cidades=3550308,3304557,3106200"),
      { cidadesComparar: spRjBh },
    );
    expect(meta3.titulo).toMatch(
      /São Paulo \(SP\).*Rio de Janeiro \(RJ\).*(\+1|Belo Horizonte)|São Paulo × Rio de Janeiro \(\+1\)/i,
    );
    expect(meta3.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(meta3.descricao).toMatch(/São Paulo \(SP\).*Rio de Janeiro \(RJ\)/i);
    expect(meta3.descricao.length).toBeLessThanOrEqual(LIMITE_DESC_MAX);
    expect(meta3.url).toBe(
      URL_CANONICA + "#/comparar?cidades=3550308,3304557,3106200",
    );
    expect(metaSeoValida(meta3)).toBe(true);

    // Códigos ≥2 na rota (sem nomes) → canonical com query; título do hub.
    const soCodigos = metaPorRota(
      lerRota("#/comparar?cidades=3550308,3304557"),
    );
    expect(soCodigos.titulo).toBe(hub.titulo);
    expect(soCodigos.descricao).toBe(hub.descricao);
    expect(soCodigos.url).toBe(
      URL_CANONICA + "#/comparar?cidades=3550308,3304557",
    );

    // 0–1 cidade / query vazia / código inválido → hub intacto.
    expect(metaPorRota(lerRota("#/comparar"), { cidadesComparar: [] })).toEqual(
      hub,
    );
    expect(
      metaPorRota(lerRota("#/comparar?cidades="), {
        cidadesComparar: [],
      }),
    ).toEqual(hub);
    expect(
      metaPorRota(lerRota("#/comparar?cidades=3550308"), {
        cidadesComparar: [spRj[0]!],
      }),
    ).toEqual(hub);
    expect(metaPorRota(lerRota("#/comparar?cidades=9999999,8888888"))).toEqual(
      expect.objectContaining({
        titulo: hub.titulo,
        descricao: hub.descricao,
        url: URL_CANONICA + "#/comparar?cidades=9999999,8888888",
      }),
    );
    // Códigos inválidos (não IBGE) → hub sem query.
    expect(metaPorRota(lerRota("#/comparar?cidades=abc,xyz"))).toEqual(hub);
    expect(cidadesCompararDoHash("#/comparar")).toEqual([]);
    expect(cidadesCompararDoHash("#/comparar?cidades=3550308")).toEqual([
      "3550308",
    ]);
    expect(cidadesCompararDoHash("#/comparar?cidades=3550308,3304557")).toEqual(
      ["3550308", "3304557"],
    );
    expect(cidadesCompararDoHash("#/comparar?cidades=abc,12")).toEqual([]);
    expect(cidadesCompararDoHash("#/comparar/estados?itens=SP,RJ")).toEqual([]);

    // Sem nome real (só código) nos extras → não inventa título.
    expect(
      metaPorRota(lerRota("#/comparar?cidades=3550308,3304557"), {
        cidadesComparar: [
          { codigo: "3550308", nome: "", uf: "SP" },
          { codigo: "3304557", nome: "Rio de Janeiro", uf: "RJ" },
        ],
      }).titulo,
    ).toBe(hub.titulo);

    // atualizarMetaPorRota + preservação de document.title dinâmico.
    const attrs = new Map<string, string>();
    const scripts = new Map<string, { textContent: string }>();
    const doc = {
      title: "",
      querySelector: (sel: string) => {
        const chaves: Record<string, string> = {
          'meta[name="description"]': "description",
          'meta[property="og:title"]': "og:title",
          'meta[property="og:description"]': "og:description",
          'meta[property="og:url"]': "og:url",
          'meta[name="twitter:title"]': "twitter:title",
          'meta[name="twitter:description"]': "twitter:description",
          'link[rel="canonical"]': "canonical",
        };
        const chave = chaves[sel];
        if (!chave) return null;
        return {
          setAttribute: (_n: string, v: string) => void attrs.set(chave, v),
        };
      },
      getElementById: (id: string) => {
        const s = scripts.get(id);
        if (!s) return null;
        return {
          get textContent() {
            return s.textContent;
          },
          set textContent(v: string) {
            s.textContent = v;
          },
          remove: () => void scripts.delete(id),
        };
      },
      head: {
        appendChild: (el: { id: string; textContent: string }) => {
          scripts.set(el.id, el);
        },
      },
      createElement: (tag: string) => {
        if (tag !== "script") throw new Error(tag);
        return { id: "", type: "", textContent: "" };
      },
    };

    atualizarMetaPorRota(lerRota("#/comparar?cidades=3550308,3304557"), doc, {
      cidadesComparar: spRj,
    });
    expect(doc.title).toMatch(
      /São Paulo \(SP\) × Rio de Janeiro \(RJ\)|São Paulo × Rio de Janeiro/i,
    );
    expect(doc.title.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(attrs.get("canonical")).toBe(
      URL_CANONICA + "#/comparar?cidades=3550308,3304557",
    );
    expect(attrs.get("og:title")).toBe(doc.title);
    expect(attrs.get("description")).toBe(meta2.descricao);

    // Helper de document.title (pós-render) preserva o SEO dinâmico.
    const aposRender = tituloDocumentCompararCidades(spRj);
    expect(aposRender).toBe(doc.title);
    expect(aposRender).not.toMatch(/^Comparar municípios/);
    expect(aposRender).not.toMatch(/^Comparar frota de carros entre cidades/);

    // Fallback hub quando falta duelo resolvido.
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/comparar"), doc, {
      cidadesComparar: [spRj[0]!],
    });
    expect(doc.title).toBe(hub.titulo);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "comparar/");

    // Página do comparador sincroniza SEO (não usa tituloPagina genérico).
    const pagina = lerRaiz("src/pagina-comparar.ts");
    expect(pagina).toContain("aplicarMetaSeo");
    expect(pagina).toContain("metaPorRota");
    expect(pagina).toContain("cidadesComparar");
    expect(pagina).not.toMatch(/document\.title\s*=\s*tituloPagina\(/);
  });

  it("#/comparar/modelos?itens= personaliza SEO com duelo ativo de modelos", () => {
    const hub = metaPorRota(lerRota("#/comparar/modelos"));
    expect(hub.url).toBe(URL_CANONICA + "#/comparar/modelos");
    expect(hub.titulo).toMatch(/Comparar modelos de carros/i);

    const hash2 = "#/comparar/modelos?itens=volkswagen/gol,fiat/uno";
    const hash3 =
      "#/comparar/modelos?itens=volkswagen/gol,fiat/uno,toyota/hilux";
    const hashSem =
      "#/comparar/modelos?itens=volkswagen/gol,fiat/sem-modelo-informado,fiat/uno";

    // 2 modelos válidos → título/description/canonical do duelo.
    const meta2 = metaPorRota(lerRota(hash2));
    expect(meta2.titulo).toMatch(
      /Gol × Uno: comparar modelos|Volkswagen Gol × Fiat Uno/i,
    );
    expect(meta2.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(meta2.descricao).toMatch(/Volkswagen Gol.*Fiat Uno|Gol.*Uno/i);
    expect(meta2.descricao).toMatch(/SENATRAN/i);
    expect(meta2.descricao.length).toBeGreaterThanOrEqual(LIMITE_DESC_MIN);
    expect(meta2.descricao.length).toBeLessThanOrEqual(LIMITE_DESC_MAX);
    expect(meta2.url).toBe(URL_CANONICA + hash2);
    expect(metaSeoValida(meta2)).toBe(true);
    expect(meta2.titulo).not.toMatch(/Sem modelo informado/i);
    expect(meta2.descricao).not.toMatch(/Sem modelo informado/i);

    // 3+ modelos → forma compacta no título.
    const meta3 = metaPorRota(lerRota(hash3));
    expect(meta3.titulo).toMatch(
      /Gol, Uno e \+1|Gol × Uno \(\+1\)|Gol, Uno e Hilux/i,
    );
    expect(meta3.titulo.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(meta3.descricao).toMatch(/SENATRAN/i);
    expect(meta3.descricao.length).toBeLessThanOrEqual(LIMITE_DESC_MAX);
    expect(meta3.url).toBe(URL_CANONICA + hash3);
    expect(metaSeoValida(meta3)).toBe(true);

    // Exclui "Sem modelo informado" — sobram ≥2 válidos → duelo sem o genérico.
    const metaSem = metaPorRota(lerRota(hashSem));
    expect(metaSem.titulo).toMatch(
      /Gol × Uno: comparar modelos|Volkswagen Gol × Fiat Uno/i,
    );
    expect(metaSem.url).toBe(
      URL_CANONICA + "#/comparar/modelos?itens=volkswagen/gol,fiat/uno",
    );
    expect(metaSem.titulo).not.toMatch(/Sem modelo informado/i);
    expect(metaSem.descricao).not.toMatch(/Sem modelo informado/i);
    expect(itensCompararDoHash(hashSem)).toEqual({
      itensComparar: ["volkswagen/gol", "fiat/uno"],
    });

    // 0–1 item / inválidos / só Sem modelo → hub intacto.
    expect(metaPorRota(lerRota("#/comparar/modelos"))).toEqual(hub);
    expect(
      metaPorRota(lerRota("#/comparar/modelos?itens=volkswagen/gol")),
    ).toEqual(hub);
    expect(metaPorRota(lerRota("#/comparar/modelos?itens="))).toEqual(hub);
    expect(
      metaPorRota(
        lerRota("#/comparar/modelos?itens=fiat/sem-modelo-informado"),
      ),
    ).toEqual(hub);
    expect(
      metaPorRota(
        lerRota(
          "#/comparar/modelos?itens=fiat/sem-modelo-informado,vw/sem-modelo-informado",
        ),
      ),
    ).toEqual(hub);
    expect(metaPorRota(lerRota("#/comparar/modelos?itens=gol,uno"))).toEqual(
      hub,
    );
    expect(itensCompararDoHash("#/comparar/modelos")).toEqual({});
    expect(
      itensCompararDoHash("#/comparar/modelos?itens=volkswagen/gol"),
    ).toEqual({ itensComparar: ["volkswagen/gol"] });
    expect(itensCompararDoHash(hash2)).toEqual({
      itensComparar: ["volkswagen/gol", "fiat/uno"],
    });

    // atualizarMetaPorRota + preservação de document.title dinâmico.
    const attrs = new Map<string, string>();
    const scripts = new Map<string, { textContent: string }>();
    const doc = {
      title: "",
      querySelector: (sel: string) => {
        const chaves: Record<string, string> = {
          'meta[name="description"]': "description",
          'meta[property="og:title"]': "og:title",
          'meta[property="og:description"]': "og:description",
          'meta[property="og:url"]': "og:url",
          'meta[name="twitter:title"]': "twitter:title",
          'meta[name="twitter:description"]': "twitter:description",
          'link[rel="canonical"]': "canonical",
        };
        const chave = chaves[sel];
        if (!chave) return null;
        return {
          setAttribute: (_n: string, v: string) => void attrs.set(chave, v),
        };
      },
      getElementById: (id: string) => {
        const s = scripts.get(id);
        if (!s) return null;
        return {
          get textContent() {
            return s.textContent;
          },
          set textContent(v: string) {
            s.textContent = v;
          },
          remove: () => void scripts.delete(id),
        };
      },
      head: {
        appendChild: (el: { id: string; textContent: string }) => {
          scripts.set(el.id, el);
        },
      },
      createElement: (tag: string) => {
        if (tag !== "script") throw new Error(tag);
        return { id: "", type: "", textContent: "" };
      },
    };

    atualizarMetaPorRota(lerRota("#/comparar/modelos"), doc, {
      hash: hash2,
    });
    expect(doc.title).toMatch(
      /Gol × Uno: comparar modelos|Volkswagen Gol × Fiat Uno/i,
    );
    expect(doc.title.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + hash2);
    expect(attrs.get("og:title")).toBe(doc.title);
    expect(attrs.get("description")).toBe(meta2.descricao);
    expect(attrs.get("twitter:title")).toBe(doc.title);

    // Helper de document.title (pós-render) preserva o SEO dinâmico.
    const aposRender = tituloDocumentCompararModelos([
      "volkswagen/gol",
      "fiat/uno",
    ]);
    expect(aposRender).toBe(doc.title);
    expect(aposRender).not.toMatch(/^Comparar modelos/);
    expect(aposRender).not.toMatch(/^Duelo de Modelos/);

    // Fallback hub quando falta duelo (≥2 válidos).
    attrs.clear();
    atualizarMetaPorRota(lerRota("#/comparar/modelos"), doc, {
      hash: "#/comparar/modelos?itens=volkswagen/gol",
    });
    expect(doc.title).toBe(hub.titulo);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "#/comparar/modelos");

    // Página de modelos sincroniza SEO (não sobrescreve com tituloPagina).
    const pagina = lerRaiz("src/pagina-comparar-mm.ts");
    expect(pagina).toContain("aplicarMetaSeo");
    expect(pagina).toContain("metaPorRota");
    expect(pagina).toContain('aba === "modelos"');
    expect(pagina).toMatch(
      /if\s*\(\s*aba\s*===\s*"modelos"\s*\)\s*\{[\s\S]*?aplicarMetaSeo/,
    );
  });

  it("atualizarMetaPorRota deriva tema de extras.hash em #/municipio/<cod>/<tema>", () => {
    const attrs = new Map<string, string>();
    const scripts = new Map<string, { textContent: string }>();
    const doc = {
      title: "",
      querySelector: (sel: string) => {
        const chaves: Record<string, string> = {
          'meta[name="description"]': "description",
          'meta[property="og:title"]': "og:title",
          'meta[property="og:description"]': "og:description",
          'meta[property="og:url"]': "og:url",
          'meta[name="twitter:title"]': "twitter:title",
          'meta[name="twitter:description"]': "twitter:description",
          'link[rel="canonical"]': "canonical",
        };
        const chave = chaves[sel];
        if (!chave) return null;
        return {
          setAttribute: (_n: string, v: string) => void attrs.set(chave, v),
        };
      },
      getElementById: (id: string) => {
        const s = scripts.get(id);
        if (!s) return null;
        return {
          get textContent() {
            return s.textContent;
          },
          set textContent(v: string) {
            s.textContent = v;
          },
          remove: () => void scripts.delete(id),
        };
      },
      createElement: () => ({ type: "", id: "", textContent: "" }),
      head: {
        appendChild: (el: { id: string; textContent: string }) => {
          scripts.set(el.id, { textContent: el.textContent });
        },
      },
    };

    atualizarMetaPorRota(lerRota("#/municipio/3550308"), doc, {
      hash: "#/municipio/3550308/cores",
      rotuloMunicipio: "São Paulo (SP)",
      uf: "SP",
    });
    expect(doc.title).toMatch(/cor de carro mais comum em São Paulo \(SP\)/i);
    expect(attrs.get("canonical")).toBe(URL_CANONICA + "cidade/sao-paulo/");
    expect(attrs.get("og:url")).toBe(URL_CANONICA + "cidade/sao-paulo/");
    const ld = JSON.parse(scripts.get(ID_JSONLD_BREADCRUMB)!.textContent);
    expect(ld.itemListElement.map((i: { name: string }) => i.name)).toEqual([
      "Início",
      "SP",
      "São Paulo",
      "Cores",
    ]);
    expect(ld.itemListElement[3].item).toBe(URL_CANONICA + "cidade/sao-paulo/");
  });
});

describe("seo-meta — BreadcrumbList JSON-LD", () => {
  it("home remove/simplifica (sem breadcrumb)", () => {
    expect(breadcrumbPorRota(lerRota("#/"))).toBeNull();
  });

  it("gera migalhas coerentes por rota", () => {
    const casos: { hash: string; nomes: string[] }[] = [
      { hash: "#/estado/SP", nomes: ["Início", "Estados", "SP"] },
      {
        hash: "#/municipio/3550308",
        nomes: ["Início", "Estados", "Município 3550308"],
      },
      { hash: "#/pesquisa", nomes: ["Início", "Pesquisa"] },
      { hash: "#/favoritos", nomes: ["Início", "Favoritos"] },
      {
        hash: "#/exclusivos",
        nomes: ["Início", "Exclusivos", "Carros exclusivos"],
      },
      { hash: "#/ranking", nomes: ["Início", "Ranking"] },
      { hash: "#/ranking/sp", nomes: ["Início", "Ranking", "SP"] },
      {
        hash: "#/ranking/municipios",
        nomes: ["Início", "Ranking", "Municípios"],
      },
      { hash: "#/ranking/estados", nomes: ["Início", "Ranking", "Estados"] },
      { hash: "#/marca/fiat", nomes: ["Início", "Marcas", "Fiat"] },
      { hash: "#/modelo/vw/gol", nomes: ["Início", "Marcas", "Vw", "Gol"] },
      {
        hash: "#/regiao/sudeste",
        nomes: ["Início", "Brasil", "Região Sudeste"],
      },
      { hash: "#/brasil", nomes: ["Início", "Brasil"] },
      { hash: "#/destaques", nomes: ["Início", "Destaques"] },
      { hash: "#/sobre", nomes: ["Início", "Sobre"] },
      { hash: "#/comparar/estados", nomes: ["Início", "Comparar", "Estados"] },
    ];
    for (const c of casos) {
      const itens = breadcrumbPorRota(lerRota(c.hash));
      expect(
        itens?.map((i) => i.nome),
        c.hash,
      ).toEqual(c.nomes);
      expect(itens?.[0]?.url).toBe(URL_CANONICA + "#/");
      expect(itens?.at(-1)?.url.startsWith(URL_CANONICA)).toBe(true);
    }
  });

  it("aceita rótulo enriquecido do município (Início › Estados › UF › Município)", () => {
    const itens = breadcrumbPorRota(lerRota("#/municipio/3550308"), {
      rotuloMunicipio: "São Paulo (SP)",
    });
    expect(itens?.map((i) => i.nome)).toEqual([
      "Início",
      "Estados",
      "SP",
      "São Paulo",
    ]);
    expect(itens?.[2]?.url).toBe(URL_CANONICA + "estado/sp/");
    expect(itens?.[3]?.url).toBe(URL_CANONICA + "#/municipio/3550308");
  });

  it("exclusivos separa Carros exclusivos e Motos exclusivas no BreadcrumbList", () => {
    const carros = breadcrumbPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "carros",
    });
    expect(carros?.map((i) => i.nome)).toEqual([
      "Início",
      "Exclusivos",
      "Carros exclusivos",
    ]);
    expect(carros?.at(-1)?.url).toBe(URL_CANONICA + "exclusivos/carros/");

    const motos = breadcrumbPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "motos",
    });
    expect(motos?.map((i) => i.nome)).toEqual([
      "Início",
      "Exclusivos",
      "Motos exclusivas",
    ]);
    expect(motos?.at(-1)?.url).toBe(URL_CANONICA + "exclusivos/motos/");
    expect(motos?.at(-1)?.nome).not.toBe(carros?.at(-1)?.nome);
  });

  it("jsonLdBreadcrumb monta ListItem com position, name e item", () => {
    const ld = jsonLdBreadcrumb([
      { nome: "Início", url: URL_CANONICA + "#/" },
      { nome: "Estados", url: URL_CANONICA + "#/ranking/estados" },
      { nome: "SP", url: URL_CANONICA + "#/estado/SP" },
    ]);
    expect(ld["@context"]).toBe("https://schema.org");
    expect(ld["@type"]).toBe("BreadcrumbList");
    expect(ld.itemListElement).toEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "Início",
        item: URL_CANONICA + "#/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Estados",
        item: URL_CANONICA + "#/ranking/estados",
      },
      {
        "@type": "ListItem",
        position: 3,
        name: "SP",
        item: URL_CANONICA + "#/estado/SP",
      },
    ]);
    for (const [i, item] of ld.itemListElement.entries()) {
      expect(item.position).toBe(i + 1);
      expect(item.name.length).toBeGreaterThan(0);
      expect(item.item.startsWith(URL_CANONICA)).toBe(true);
    }
  });

  it("atualizarMetaPorRota remove o JSON-LD na home", () => {
    const scripts = new Map<string, { textContent: string }>([
      [ID_JSONLD_BREADCRUMB, { textContent: '{"@type":"BreadcrumbList"}' }],
    ]);
    const doc = {
      querySelector: () => ({
        setAttribute: () => undefined,
      }),
      getElementById: (id: string) => {
        const s = scripts.get(id);
        if (!s) return null;
        return {
          get textContent() {
            return s.textContent;
          },
          set textContent(v: string) {
            s.textContent = v;
          },
          remove: () => void scripts.delete(id),
        };
      },
    };
    atualizarMetaPorRota(lerRota("#/"), doc);
    expect(scripts.has(ID_JSONLD_BREADCRUMB)).toBe(false);
  });

  it("troca de rota atualiza BreadcrumbList sem duplicar scripts JSON-LD", () => {
    const scripts = new Map<string, { textContent: string }>();
    let appends = 0;
    const doc = {
      querySelector: () => ({
        setAttribute: () => undefined,
      }),
      getElementById: (id: string) => {
        const s = scripts.get(id);
        if (!s) return null;
        return {
          get textContent() {
            return s.textContent;
          },
          set textContent(v: string) {
            s.textContent = v;
          },
          remove: () => void scripts.delete(id),
        };
      },
      createElement: () => ({ type: "", id: "", textContent: "" }),
      head: {
        appendChild: (el: { id: string; textContent: string }) => {
          appends += 1;
          scripts.set(el.id, { textContent: el.textContent });
        },
      },
    };

    atualizarMetaPorRota(lerRota("#/estado/SP"), doc);
    // WebPage + BreadcrumbList (2 scripts); upserts posteriores não duplicam.
    expect(scripts.size).toBe(2);
    expect(appends).toBe(2);
    expect(scripts.has(ID_JSONLD_WEBPAGE)).toBe(true);
    const ld1 = JSON.parse(scripts.get(ID_JSONLD_BREADCRUMB)!.textContent);
    expect(ld1.itemListElement.map((i: { name: string }) => i.name)).toEqual([
      "Início",
      "Estados",
      "SP",
    ]);

    atualizarMetaPorRota(lerRota("#/exclusivos"), doc, {
      grupoExclusivo: "motos",
    });
    expect(scripts.size).toBe(2);
    expect(appends).toBe(2); // upsert nos mesmos ids — sem scripts extras
    const ld2 = JSON.parse(scripts.get(ID_JSONLD_BREADCRUMB)!.textContent);
    expect(ld2["@type"]).toBe("BreadcrumbList");
    expect(ld2.itemListElement.map((i: { name: string }) => i.name)).toEqual([
      "Início",
      "Exclusivos",
      "Motos exclusivas",
    ]);
    expect(ld2.itemListElement.at(-1).item).toBe(
      URL_CANONICA + "exclusivos/motos/",
    );
    const wpMotos = JSON.parse(scripts.get(ID_JSONLD_WEBPAGE)!.textContent);
    expect(wpMotos["@type"]).toBe("WebPage");
    expect(wpMotos.name).toMatch(/Motos exclusivas/);
    expect(wpMotos.name).not.toMatch(/Carros exclusivos/);

    atualizarMetaPorRota(lerRota("#/marca/ferrari"), doc);
    expect(scripts.size).toBe(2);
    expect(appends).toBe(2);
    const ld3 = JSON.parse(scripts.get(ID_JSONLD_BREADCRUMB)!.textContent);
    expect(ld3.itemListElement.map((i: { name: string }) => i.name)).toEqual([
      "Início",
      "Marcas",
      "Ferrari",
    ]);

    atualizarMetaPorRota(lerRota("#/"), doc);
    expect(scripts.has(ID_JSONLD_BREADCRUMB)).toBe(false);
    expect(scripts.has(ID_JSONLD_WEBPAGE)).toBe(true); // WebPage permanece na home
    expect(appends).toBe(2);
  });

  it("breadcrumb de modelo nunca usa Sem modelo informado", () => {
    const itens = breadcrumbPorRota(
      lerRota("#/modelo/ferrari/sem-modelo-informado"),
      { nomeMarca: "Ferrari", nomeModelo: "Sem modelo informado" },
    );
    expect(itens?.map((i) => i.nome)).toEqual([
      "Início",
      "Marcas",
      "Ferrari",
      "Modelo",
    ]);
    expect(itens?.every((i) => !/Sem modelo informado/i.test(i.nome))).toBe(
      true,
    );
  });

  it("exclusivos: sem recorte preserva migalha; com filtro acrescenta folha", () => {
    const sem = breadcrumbPorRota(lerRota("#/exclusivos"));
    expect(sem?.map((i) => i.nome)).toEqual([
      "Início",
      "Exclusivos",
      "Carros exclusivos",
    ]);
    expect(sem?.at(-1)?.url).toBe(URL_CANONICA + "exclusivos/carros/");

    // UF / região sem marca/cidade → folha aponta para página estática.
    const ufHash = "#/exclusivos?uf=sp";
    const uf = breadcrumbPorRota(lerRota(ufHash), { hash: ufHash, uf: "SP" });
    expect(uf?.map((i) => i.nome)).toEqual([
      "Início",
      "Exclusivos",
      "Carros exclusivos",
      "SP",
    ]);
    expect(uf?.[2]?.url).toBe(URL_CANONICA + "exclusivos/carros/");
    expect(uf?.at(-1)?.url).toBe(URL_CANONICA + "exclusivos/carros/sp/");

    const regMotosHash = "#/exclusivos?cat=motos-exclusivas&regiao=sul";
    const regMotos = breadcrumbPorRota(lerRota(regMotosHash), {
      hash: regMotosHash,
      grupoExclusivo: "motos",
      nomeRegiaoExclusivos: "Sul",
    });
    expect(regMotos?.map((i) => i.nome)).toEqual([
      "Início",
      "Exclusivos",
      "Motos exclusivas",
      "Sul",
    ]);
    expect(regMotos?.[2]?.url).toBe(URL_CANONICA + "exclusivos/motos/");
    expect(regMotos?.at(-1)?.url).toBe(
      URL_CANONICA + "exclusivos/motos/regiao/sul/",
    );

    // Marca / cidade → canonical permanece hash SPA.
    const hash = "#/exclusivos?marca=ferrari&cidade=4106902";
    const com = breadcrumbPorRota(lerRota(hash), {
      hash,
      nomeMarca: "Ferrari",
      nomeMunicipioExclusivos: "Curitiba",
      uf: "PR",
    });
    expect(com?.map((i) => i.nome)).toEqual([
      "Início",
      "Exclusivos",
      "Carros exclusivos",
      "Ferrari em Curitiba (PR)",
    ]);
    expect(com?.[2]?.url).toBe(URL_CANONICA + "exclusivos/carros/");
    expect(com?.at(-1)?.url).toBe(
      URL_CANONICA + "#/exclusivos?marca=ferrari&cidade=4106902",
    );

    const motosHash =
      "#/exclusivos?cat=motos-exclusivas&marca=ducati&regiao=sul";
    const motos = breadcrumbPorRota(lerRota(motosHash), {
      hash: motosHash,
      grupoExclusivo: "motos",
      nomeMarca: "Ducati",
      nomeRegiaoExclusivos: "Sul",
    });
    expect(motos?.map((i) => i.nome)).toEqual([
      "Início",
      "Exclusivos",
      "Motos exclusivas",
      "Ducati no Sul",
    ]);
    expect(motos?.[2]?.url).toBe(URL_CANONICA + "exclusivos/motos/");
    expect(motos?.at(-1)?.url).toContain("cat=motos-exclusivas");
    expect(motos?.at(-1)?.url).toContain("marca=ducati");
  });

  it("pesquisa: sem recorte preserva migalha; com q=/filtros acrescenta folha", () => {
    const hubBc = breadcrumbPorRota(lerRota("#/pesquisa"));
    expect(hubBc?.map((i) => i.nome)).toEqual(["Início", "Pesquisa"]);
    expect(hubBc?.[1]?.url).toBe(URL_CANONICA + "pesquisa/");

    const comQ = breadcrumbPorRota(lerRota("#/pesquisa?q=gol"), {
      hash: "#/pesquisa?q=gol",
    });
    expect(comQ?.map((i) => i.nome)).toEqual(["Início", "Pesquisa", "gol"]);
    expect(comQ?.[1]?.url).toBe(URL_CANONICA + "pesquisa/");
    expect(comQ?.at(-1)?.url).toBe(URL_CANONICA + "#/pesquisa?q=gol");

    const filtros = "#/pesquisa?marca=ferrari&local=uf:sp";
    const comFiltros = breadcrumbPorRota(lerRota(filtros), {
      hash: filtros,
      nomeMarca: "Ferrari",
      nomeEstado: "São Paulo",
      uf: "SP",
    });
    expect(comFiltros?.map((i) => i.nome)).toEqual([
      "Início",
      "Pesquisa",
      "Ferrari em São Paulo (SP)",
    ]);
    expect(comFiltros?.at(-1)?.url).toContain("marca=ferrari");
    expect(comFiltros?.at(-1)?.url).toContain("local=uf%3Asp");

    const semModelo = breadcrumbPorRota(
      lerRota(
        "#/pesquisa?marca=ferrari&modelo=sem-modelo-informado&local=uf:sp",
      ),
      {
        hash: "#/pesquisa?marca=ferrari&modelo=sem-modelo-informado&local=uf:sp",
        nomeMarca: "Ferrari",
        nomeModelo: "Sem modelo informado",
        nomeEstado: "São Paulo",
        uf: "SP",
      },
    );
    expect(semModelo?.map((i) => i.nome)).toEqual([
      "Início",
      "Pesquisa",
      "Ferrari em São Paulo (SP)",
    ]);
    expect(semModelo?.every((i) => !/Sem modelo informado/i.test(i.nome))).toBe(
      true,
    );
  });

  it("ranking MM: sem recorte preserva migalha; tipo/exclusivas acrescentam folha", () => {
    const hubBr = breadcrumbPorRota(lerRota("#/ranking"));
    expect(hubBr?.map((i) => i.nome)).toEqual(["Início", "Ranking"]);
    expect(hubBr?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/marcas-mais-registradas/",
    );
    expect(
      breadcrumbPorRota(lerRota("#/ranking/sp"))?.map((i) => i.nome),
    ).toEqual(["Início", "Ranking", "SP"]);

    const modelos = breadcrumbPorRota(lerRota("#/ranking/sp?tipo=modelos"), {
      hash: "#/ranking/sp?tipo=modelos",
    });
    expect(modelos?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "SP",
      "Modelos",
    ]);
    expect(modelos?.at(-1)?.url).toBe(
      URL_CANONICA + "#/ranking/sp?tipo=modelos",
    );

    const marcas = breadcrumbPorRota(lerRota("#/ranking?tipo=marcas"), {
      hash: "#/ranking?tipo=marcas",
    });
    expect(marcas?.map((i) => i.nome)).toEqual(["Início", "Ranking", "Marcas"]);
    expect(marcas?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/marcas-mais-registradas/",
    );

    const motosExc = breadcrumbPorRota(lerRota("#/ranking?exclusivas=motos"), {
      hash: "#/ranking?exclusivas=motos",
    });
    expect(motosExc?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Motos exclusivas",
    ]);
    expect(motosExc?.at(-1)?.url).toContain("exclusivas=motos");

    const marcasCarrosExc = breadcrumbPorRota(
      lerRota("#/ranking?tipo=marcas&exclusivas=carros"),
      { hash: "#/ranking?tipo=marcas&exclusivas=carros" },
    );
    expect(marcasCarrosExc?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Marcas de carros exclusivos",
    ]);
    expect(marcasCarrosExc?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/marcas-carros-exclusivos/",
    );

    const marcasMotosExc = breadcrumbPorRota(
      lerRota("#/ranking?tipo=marcas&exclusivas=motos"),
      { hash: "#/ranking?tipo=marcas&exclusivas=motos" },
    );
    expect(marcasMotosExc?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Marcas de motos exclusivas",
    ]);
    expect(marcasMotosExc?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/marcas-motos-exclusivas/",
    );

    // Com busca, canonical permanece hash SPA.
    const comBusca = breadcrumbPorRota(
      lerRota("#/ranking?tipo=marcas&exclusivas=carros&q=ferrari"),
      { hash: "#/ranking?tipo=marcas&exclusivas=carros&q=ferrari" },
    );
    expect(comBusca?.at(-1)?.nome).toBe("Marcas de carros exclusivos");
    expect(comBusca?.at(-1)?.url).toContain("exclusivas=1");
    expect(comBusca?.at(-1)?.url).toContain("#/ranking");

    const modelosCarrosExc = breadcrumbPorRota(
      lerRota("#/ranking?tipo=modelos&exclusivas=carros"),
      { hash: "#/ranking?tipo=modelos&exclusivas=carros" },
    );
    expect(modelosCarrosExc?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Modelos de carros exclusivos",
    ]);
    expect(modelosCarrosExc?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/modelos-carros-exclusivos/",
    );

    const modelosMotosExc = breadcrumbPorRota(
      lerRota("#/ranking?tipo=modelos&exclusivas=motos&com_modelo=1"),
      { hash: "#/ranking?tipo=modelos&exclusivas=motos&com_modelo=1" },
    );
    expect(modelosMotosExc?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Modelos de motos exclusivas",
    ]);
    expect(modelosMotosExc?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/modelos-motos-exclusivas/",
    );

    const modelosComBusca = breadcrumbPorRota(
      lerRota("#/ranking?tipo=modelos&exclusivas=carros&q=cayenne"),
      { hash: "#/ranking?tipo=modelos&exclusivas=carros&q=cayenne" },
    );
    expect(modelosComBusca?.at(-1)?.nome).toBe("Modelos de carros exclusivos");
    expect(modelosComBusca?.at(-1)?.url).toContain("exclusivas=1");
    expect(modelosComBusca?.at(-1)?.url).toContain("#/ranking");
  });

  it("ranking municípios/estados: sem recorte preserva; indicador/tipo acrescentam folha", () => {
    const hubMun = breadcrumbPorRota(lerRota("#/ranking/municipios"));
    expect(hubMun?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Municípios",
    ]);
    expect(hubMun?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/cidades-maior-frota/",
    );
    const hubEst = breadcrumbPorRota(lerRota("#/ranking/estados"));
    expect(hubEst?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Estados",
    ]);
    expect(hubEst?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/estados-maior-frota/",
    );

    const caminhoes = breadcrumbPorRota(
      lerRota("#/ranking/municipios?tipo=caminhao"),
      { hash: "#/ranking/municipios?tipo=caminhao" },
    );
    expect(caminhoes?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Municípios",
      "Caminhões",
    ]);
    expect(caminhoes?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/cidades-mais-caminhoes/",
    );

    const porHab = breadcrumbPorRota(
      lerRota("#/ranking/estados?indicador=automoveis-por-mil"),
      { hash: "#/ranking/estados?indicador=automoveis-por-mil" },
    );
    expect(porHab?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Estados",
      "Carros por habitante",
    ]);
    expect(porHab?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/estados-carros-por-habitante/",
    );

    const eletricosMun = breadcrumbPorRota(
      lerRota("#/ranking/municipios?indicador=eletricos"),
      { hash: "#/ranking/municipios?indicador=eletricos" },
    );
    expect(eletricosMun?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Municípios",
      "Elétricos",
    ]);
    expect(eletricosMun?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/cidades-veiculos-eletricos/",
    );

    const eletricosEst = breadcrumbPorRota(
      lerRota("#/ranking/estados?indicador=eletricos"),
      { hash: "#/ranking/estados?indicador=eletricos" },
    );
    expect(eletricosEst?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Estados",
      "Elétricos",
    ]);
    expect(eletricosEst?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/estados-veiculos-eletricos/",
    );

    const crescimentoMun = breadcrumbPorRota(
      lerRota("#/ranking/municipios?indicador=crescimento"),
      { hash: "#/ranking/municipios?indicador=crescimento" },
    );
    expect(crescimentoMun?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Municípios",
      "Crescimento",
    ]);
    expect(crescimentoMun?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/cidades-crescimento-frota/",
    );

    const crescimentoEst = breadcrumbPorRota(
      lerRota("#/ranking/estados?indicador=crescimento"),
      { hash: "#/ranking/estados?indicador=crescimento" },
    );
    expect(crescimentoEst?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Estados",
      "Crescimento",
    ]);
    expect(crescimentoEst?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/estados-crescimento-frota/",
    );

    const motosPctEst = breadcrumbPorRota(
      lerRota("#/ranking/estados?indicador=motos-pct"),
      { hash: "#/ranking/estados?indicador=motos-pct" },
    );
    expect(motosPctEst?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Estados",
      "% de motos",
    ]);
    expect(motosPctEst?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/estados-proporcao-motos/",
    );

    const motosPctMun = breadcrumbPorRota(
      lerRota("#/ranking/municipios?indicador=motos-pct"),
      { hash: "#/ranking/municipios?indicador=motos-pct" },
    );
    expect(motosPctMun?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Municípios",
      "% de motos",
    ]);
    expect(motosPctMun?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-motos/",
    );

    const eletricosPctEst = breadcrumbPorRota(
      lerRota("#/ranking/estados?indicador=eletricos-pct"),
      { hash: "#/ranking/estados?indicador=eletricos-pct" },
    );
    expect(eletricosPctEst?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Estados",
      "% de elétricos",
    ]);
    expect(eletricosPctEst?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/estados-proporcao-eletricos/",
    );

    const eletricosPctMun = breadcrumbPorRota(
      lerRota("#/ranking/municipios?indicador=eletricos-pct"),
      { hash: "#/ranking/municipios?indicador=eletricos-pct" },
    );
    expect(eletricosPctMun?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Municípios",
      "% de elétricos",
    ]);
    expect(eletricosPctMun?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-eletricos/",
    );

    const carrosPctEst = breadcrumbPorRota(
      lerRota("#/ranking/estados?tipo=automovel&indicador=tipo-pct"),
      { hash: "#/ranking/estados?tipo=automovel&indicador=tipo-pct" },
    );
    expect(carrosPctEst?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Estados",
      "% de carros",
    ]);
    expect(carrosPctEst?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/estados-proporcao-carros/",
    );

    const carrosPctMun = breadcrumbPorRota(
      lerRota("#/ranking/municipios?tipo=automovel&indicador=tipo-pct"),
      { hash: "#/ranking/municipios?tipo=automovel&indicador=tipo-pct" },
    );
    expect(carrosPctMun?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Municípios",
      "% de carros",
    ]);
    expect(carrosPctMun?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-carros/",
    );

    const caminhoesPctEst = breadcrumbPorRota(
      lerRota("#/ranking/estados?tipo=caminhao&indicador=tipo-pct"),
      { hash: "#/ranking/estados?tipo=caminhao&indicador=tipo-pct" },
    );
    expect(caminhoesPctEst?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Estados",
      "% de caminhões",
    ]);
    expect(caminhoesPctEst?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/estados-proporcao-caminhoes/",
    );

    const caminhoesPctMun = breadcrumbPorRota(
      lerRota("#/ranking/municipios?tipo=caminhao&indicador=tipo-pct"),
      { hash: "#/ranking/municipios?tipo=caminhao&indicador=tipo-pct" },
    );
    expect(caminhoesPctMun?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Municípios",
      "% de caminhões",
    ]);
    expect(caminhoesPctMun?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-caminhoes/",
    );

    const caminhonetesPctEst = breadcrumbPorRota(
      lerRota("#/ranking/estados?tipo=caminhonete&indicador=tipo-pct"),
      { hash: "#/ranking/estados?tipo=caminhonete&indicador=tipo-pct" },
    );
    expect(caminhonetesPctEst?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Estados",
      "% de caminhonetes",
    ]);
    expect(caminhonetesPctEst?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/estados-proporcao-caminhonetes/",
    );

    const caminhonetesPctMun = breadcrumbPorRota(
      lerRota("#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct"),
      { hash: "#/ranking/municipios?tipo=caminhonete&indicador=tipo-pct" },
    );
    expect(caminhonetesPctMun?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Municípios",
      "% de caminhonetes",
    ]);
    expect(caminhonetesPctMun?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-caminhonetes/",
    );

    const onibusPctEst = breadcrumbPorRota(
      lerRota("#/ranking/estados?tipo=onibus&indicador=tipo-pct"),
      { hash: "#/ranking/estados?tipo=onibus&indicador=tipo-pct" },
    );
    expect(onibusPctEst?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Estados",
      "% de ônibus",
    ]);
    expect(onibusPctEst?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/estados-proporcao-onibus/",
    );

    const onibusPctMun = breadcrumbPorRota(
      lerRota("#/ranking/municipios?tipo=onibus&indicador=tipo-pct"),
      { hash: "#/ranking/municipios?tipo=onibus&indicador=tipo-pct" },
    );
    expect(onibusPctMun?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Municípios",
      "% de ônibus",
    ]);
    expect(onibusPctMun?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/cidades-proporcao-onibus/",
    );

    const menosCarros = breadcrumbPorRota(
      lerRota("#/ranking/municipios?ord=valor-asc"),
      { hash: "#/ranking/municipios?ord=valor-asc" },
    );
    expect(menosCarros?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Municípios",
    ]);
    expect(menosCarros?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/cidades-menos-carros/",
    );

    const menosCarrosEst = breadcrumbPorRota(
      lerRota("#/ranking/estados?ord=valor-asc"),
      { hash: "#/ranking/estados?ord=valor-asc" },
    );
    expect(menosCarrosEst?.map((i) => i.nome)).toEqual([
      "Início",
      "Ranking",
      "Estados",
    ]);
    expect(menosCarrosEst?.at(-1)?.url).toBe(
      URL_CANONICA + "rankings/estados-menos-carros/",
    );
  });

  it("comparar: sem duelo preserva migalha; duelo válido acrescenta folha", () => {
    const hubCmp = breadcrumbPorRota(lerRota("#/comparar"));
    expect(hubCmp?.map((i) => i.nome)).toEqual(["Início", "Comparar"]);
    expect(hubCmp?.[1]?.url).toBe(URL_CANONICA + "comparar/");
    const marcasHub = breadcrumbPorRota(lerRota("#/comparar/marcas"));
    expect(marcasHub?.map((i) => i.nome)).toEqual([
      "Início",
      "Comparar",
      "Marcas",
    ]);
    expect(marcasHub?.[1]?.url).toBe(URL_CANONICA + "comparar/");

    const cidades = breadcrumbPorRota(
      lerRota("#/comparar?cidades=3550308,3304557"),
      {
        hash: "#/comparar?cidades=3550308,3304557",
        cidadesComparar: [
          { codigo: "3550308", nome: "São Paulo", uf: "SP" },
          { codigo: "3304557", nome: "Rio de Janeiro", uf: "RJ" },
        ],
      },
    );
    expect(cidades?.map((i) => i.nome)).toEqual([
      "Início",
      "Comparar",
      "São Paulo (SP) × Rio de Janeiro (RJ)",
    ]);
    expect(cidades?.[1]?.url).toBe(URL_CANONICA + "comparar/");
    expect(cidades?.at(-1)?.url).toBe(
      URL_CANONICA + "#/comparar?cidades=3550308,3304557",
    );

    const marcas = breadcrumbPorRota(
      lerRota("#/comparar/marcas?itens=ferrari,porsche"),
      { hash: "#/comparar/marcas?itens=ferrari,porsche" },
    );
    expect(marcas?.map((i) => i.nome)).toEqual([
      "Início",
      "Comparar",
      "Marcas",
      "Ferrari × Porsche",
    ]);
    expect(marcas?.[1]?.url).toBe(URL_CANONICA + "comparar/");
    expect(marcas?.at(-1)?.url).toBe(
      URL_CANONICA + "#/comparar/marcas?itens=ferrari,porsche",
    );

    const estados = breadcrumbPorRota(
      lerRota("#/comparar/estados?itens=SP,RJ"),
      { hash: "#/comparar/estados?itens=SP,RJ" },
    );
    expect(estados?.map((i) => i.nome)).toEqual([
      "Início",
      "Comparar",
      "Estados",
      "SP × RJ",
    ]);

    // Um item só / inválido → sem folha extra.
    expect(
      breadcrumbPorRota(lerRota("#/comparar/marcas?itens=ferrari"), {
        hash: "#/comparar/marcas?itens=ferrari",
      })?.map((i) => i.nome),
    ).toEqual(["Início", "Comparar", "Marcas"]);
  });
});

describe("seo-meta no chunk inicial", () => {
  it("main.ts importa seo-meta de forma estática (sem import dinâmico)", () => {
    const main = lerRaiz("src/main.ts");
    expect(main).toMatch(
      /import\s+\{\s*aplicarCompetenciaDataset,\s*atualizarMetaPorRota,\s*metaPorRota,\s*\}\s+from\s+"\.\/seo-meta"/s,
    );
    expect(main).not.toContain('import("./seo-meta")');
    expect(main).toContain("atualizarMetaPorRota(rota)");
    expect(main).toContain(
      "aplicarCompetenciaDataset(dados.meta.mes_referencia)",
    );
  });

  it("seo-meta.ts só depende de rotas, títulos e seo-metadados", () => {
    const fonte = lerRaiz("src/seo-meta.ts");
    const imports = [
      ...fonte.matchAll(/^import\s+(?:type\s+)?[\s\S]*?from\s+"(\.[^"]+)";/gm),
    ].map((m) => m[1]);
    expect(imports).toEqual(["./rotas", "./seo-metadados", "./titulos"]);
  });
});
