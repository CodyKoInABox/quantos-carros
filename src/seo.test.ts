import { readFileSync, existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { lerRota } from "./rotas";
import {
  DESCRICAO_PADRAO,
  URL_CANONICA,
  URL_OG_IMAGE,
  atualizarMetaPorRota,
  metaPorRota,
} from "./seo-meta";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const lerRaiz = (rel: string) => readFileSync(join(raiz, rel), "utf8");

describe("index.html — SEO estático", () => {
  const html = lerRaiz("index.html");

  it("define lang=pt-BR, description, robots e canonical", () => {
    expect(html).toMatch(/<html\s+lang="pt-BR">/);
    expect(html).toMatch(
      /<meta\s+name="description"\s+content="Explore o mapa interativo da frota brasileira/,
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
    expect(html).toContain('property="og:title" content="Quantos Carros"');
    expect(html).toMatch(
      /property="og:description"[\s\S]*?content="Explore o mapa/,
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
    expect(html).toContain('name="twitter:title" content="Quantos Carros"');
    expect(html).toMatch(
      /name="twitter:description"[\s\S]*?content="Explore o mapa/,
    );
    expect(html).toMatch(
      /name="twitter:image"[\s\S]*?content="https:\/\/codykoinabox\.github\.io\/quantos-carros\/og-image\.png"/,
    );
  });

  it("inclui JSON-LD válido com WebApplication e Dataset", () => {
    const m = html.match(
      /<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/,
    );
    expect(m).not.toBeNull();
    const dados = JSON.parse(m![1]!);
    expect(dados["@context"]).toBe("https://schema.org");
    expect(Array.isArray(dados["@graph"])).toBe(true);
    const tipos = dados["@graph"].map((n: { "@type": string }) => n["@type"]);
    expect(tipos).toContain("WebApplication");
    expect(tipos).toContain("Dataset");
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
    expect(dataset.spatialCoverage.name).toBe("Brasil");
    expect(String(dataset.description)).toMatch(/seis dimensões|planilhas/i);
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

  it("aponta o manifest para site.webmanifest", () => {
    expect(html).toContain('rel="manifest" href="./site.webmanifest"');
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
  });

  it("sitemap.xml existe com a URL canônica e as rotas principais", () => {
    const xml = lerRaiz("public/sitemap.xml");
    expect(xml).toContain(
      'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    );
    expect(xml).toContain(
      "<loc>https://codykoinabox.github.io/quantos-carros/</loc>",
    );
    expect(xml).toContain("<lastmod>2026-12-23</lastmod>");
    for (const hash of [
      "#/",
      "#/pesquisa",
      "#/brasil",
      "#/ranking",
      "#/ranking/municipios",
      "#/ranking/estados",
      "#/exclusivos",
      "#/comparar",
      "#/comparar/estados",
      "#/comparar/regioes",
      "#/comparar/marcas",
      "#/comparar/modelos",
      "#/destaques",
      "#/sobre",
    ]) {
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
    expect(statSync(caminho).size).toBeGreaterThan(10_000);
  });

  it("site.webmanifest é JSON válido com nome, ícones e cores", () => {
    const m = JSON.parse(lerRaiz("public/site.webmanifest"));
    expect(m.name).toBe("Quantos Carros");
    expect(m.short_name).toBe("Quantos Carros");
    expect(m.lang).toBe("pt-BR");
    expect(m.theme_color).toBe("#1d68b2");
    expect(m.background_color).toBe("#ffffff");
    expect(m.icons[0].src).toContain("favicon");
    expect(String(m.description)).toMatch(/SENATRAN|frota|veículos/i);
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
      { hash: "#/brasil", titulo: /Brasil/, url: URL_CANONICA + "#/brasil" },
      {
        hash: "#/estado/SP",
        titulo: /Estado SP/,
        url: URL_CANONICA + "#/estado/SP",
      },
      {
        hash: "#/regiao/nordeste",
        titulo: /Nordeste/,
        url: URL_CANONICA + "#/regiao/nordeste",
      },
      {
        hash: "#/municipio/3550308-sao-paulo",
        titulo: /Município 3550308/,
        url: URL_CANONICA + "#/municipio/3550308",
        descricao: /IBGE 3550308/,
      },
      {
        hash: "#/destaques",
        titulo: /Destaques/,
        url: URL_CANONICA + "#/destaques",
        descricao: /Pesquisa avançada/,
      },
      {
        hash: "#/exclusivos",
        titulo: /Exclusivos/,
        url: URL_CANONICA + "#/exclusivos",
        descricao: /carros e motos/i,
      },
      {
        hash: "#/pesquisa",
        titulo: /Pesquisa/,
        url: URL_CANONICA + "#/pesquisa",
        descricao: /sem cruzamentos inventados/,
      },
      {
        hash: "#/ranking",
        titulo: /Marcas e modelos/,
        url: URL_CANONICA + "#/ranking",
      },
      {
        hash: "#/rankings/municipios",
        titulo: /Ranking de municípios/,
        url: URL_CANONICA + "#/ranking/municipios",
      },
      {
        hash: "#/ranking/estados",
        titulo: /Ranking de estados/,
        url: URL_CANONICA + "#/ranking/estados",
      },
      {
        hash: "#/comparar",
        titulo: /Comparar/,
        url: URL_CANONICA + "#/comparar",
      },
      {
        hash: "#/comparar/estados",
        titulo: /Comparar estados/,
        url: URL_CANONICA + "#/comparar/estados",
      },
      {
        hash: "#/comparar/regioes",
        titulo: /Comparar regiões/,
        url: URL_CANONICA + "#/comparar/regioes",
      },
      {
        hash: "#/comparar/marcas",
        titulo: /Comparar marcas/,
        url: URL_CANONICA + "#/comparar/marcas",
      },
      {
        hash: "#/comparar/modelos",
        titulo: /Comparar modelos/,
        url: URL_CANONICA + "#/comparar/modelos",
      },
      {
        hash: "#/marca/fiat",
        titulo: /Marca Fiat/,
        url: URL_CANONICA + "#/marca/fiat",
        descricao: /perfil local/,
      },
      {
        hash: "#/modelo/vw/gol",
        titulo: /Modelo Vw Gol/,
        url: URL_CANONICA + "#/modelo/vw/gol",
      },
      {
        hash: "#/sobre",
        titulo: /Sobre os dados/,
        url: URL_CANONICA + "#/sobre",
        descricao: /planilhas por dimensão/,
      },
    ];
    const descricoes = new Set<string>();
    for (const c of casos) {
      const meta = metaPorRota(lerRota(c.hash));
      expect(meta.titulo, c.hash).toMatch(c.titulo);
      expect(meta.url, c.hash).toBe(c.url);
      expect(meta.descricao.length, c.hash).toBeGreaterThan(40);
      expect(meta.descricao, c.hash).toMatch(/SENATRAN|IBGE|frota|veículos/i);
      if (c.descricao) expect(meta.descricao, c.hash).toMatch(c.descricao);
      descricoes.add(meta.descricao);
    }
    expect(descricoes.size).toBe(casos.length);
  });

  it("DESCRICAO_PADRAO menciona pesquisa avançada e exclusivos", () => {
    expect(DESCRICAO_PADRAO).toMatch(/Pesquisa avançada/);
    expect(DESCRICAO_PADRAO).toMatch(/exclusivos/i);
  });

  it("URL_OG_IMAGE aponta para o PNG absoluto", () => {
    expect(URL_OG_IMAGE).toBe(
      "https://codykoinabox.github.io/quantos-carros/og-image.png",
    );
  });

  it("atualizarMetaPorRota escreve description e tags Open Graph", () => {
    const attrs = new Map<string, string>();
    const doc = {
      querySelector: (sel: string) => {
        const chaves: Record<string, string> = {
          'meta[name="description"]': "description",
          'meta[property="og:title"]': "og:title",
          'meta[property="og:description"]': "og:description",
          'meta[property="og:url"]': "og:url",
        };
        const chave = chaves[sel];
        if (!chave) return null;
        return {
          setAttribute: (_n: string, v: string) => void attrs.set(chave, v),
        };
      },
    };
    atualizarMetaPorRota(lerRota("#/brasil"), doc);
    expect(attrs.get("description")).toMatch(/Brasil/);
    expect(attrs.get("og:title")).toMatch(/Brasil/);
    expect(attrs.get("og:description")).toMatch(/Brasil/);
    expect(attrs.get("og:url")).toBe(URL_CANONICA + "#/brasil");
  });
});

describe("seo-meta no chunk inicial", () => {
  it("main.ts importa seo-meta de forma estática (sem import dinâmico)", () => {
    const main = lerRaiz("src/main.ts");
    expect(main).toMatch(
      /import\s+\{\s*atualizarMetaPorRota\s*\}\s+from\s+"\.\/seo-meta"/,
    );
    expect(main).not.toContain('import("./seo-meta")');
    expect(main).toContain("atualizarMetaPorRota(rota)");
  });

  it("seo-meta.ts só depende de rotas e títulos", () => {
    const fonte = lerRaiz("src/seo-meta.ts");
    const imports = [
      ...fonte.matchAll(/^import\s+(?:type\s+)?[\s\S]*?from\s+"(\.[^"]+)";/gm),
    ].map((m) => m[1]);
    expect(imports).toEqual(["./rotas", "./titulos"]);
  });
});
