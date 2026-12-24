/**
 * Testes do gerador de páginas SEO estáticas (scripts/gerar-seo-estatico.mjs).
 */
import { mkdtempSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  URL_BASE,
  atribuirSlugsCidades,
  escapeHtml,
  formatarNumero,
  gerarSeoEstatico,
  lastmodDeMeta,
  montarHtmlPagina,
  montarSitemap,
  rotuloMes,
  selecionarCidades,
  selecionarMarcas,
  slugNome,
  topModelosDaMarca,
} from "../scripts/gerar-seo-estatico.mjs";

const dirsTemp: string[] = [];

afterEach(() => {
  while (dirsTemp.length) {
    const d = dirsTemp.pop();
    if (d) rmSync(d, { recursive: true, force: true });
  }
});

describe("slugNome", () => {
  it("normaliza acentos e espaços", () => {
    expect(slugNome("São Paulo")).toBe("sao-paulo");
    expect(slugNome("Minas Gerais")).toBe("minas-gerais");
    expect(slugNome("Alta Floresta D'Oeste")).toBe("alta-floresta-d-oeste");
  });

  it("remove hífens extras nas bordas", () => {
    expect(slugNome("  Rio de Janeiro  ")).toBe("rio-de-janeiro");
    expect(slugNome("---")).toBe("");
  });
});

describe("escapeHtml", () => {
  it("escapa caracteres perigosos contra XSS", () => {
    expect(escapeHtml(`<script>alert("x")</script>`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;",
    );
    expect(escapeHtml("a & b")).toBe("a &amp; b");
    expect(escapeHtml("o's")).toBe("o&#39;s");
  });

  it("não inventa conteúdo a partir de null/undefined", () => {
    expect(escapeHtml(null)).toBe("");
    expect(escapeHtml(undefined)).toBe("");
  });
});

describe("formatarNumero / rotuloMes / lastmod", () => {
  it("formata inteiros em pt-BR", () => {
    expect(formatarNumero(133826988)).toBe("133.826.988");
    expect(formatarNumero(1731)).toBe("1.731");
  });

  it("converte competência YYYY-MM", () => {
    expect(rotuloMes("2026-10")).toBe("outubro de 2026");
    expect(rotuloMes("2024-01")).toBe("janeiro de 2024");
  });

  it("extrai lastmod de meta.senatran.modificado_em", () => {
    expect(
      lastmodDeMeta({
        senatran: { modificado_em: "2026-11-23T15:22:00+00:00" },
      }),
    ).toBe("2026-11-23");
  });
});

describe("atribuirSlugsCidades", () => {
  it("desambigua nomes repetidos com sufixo UF", () => {
    const slugs = atribuirSlugsCidades([
      { codigo: "1", nome: "Bom Jesus", uf: "PI", total: 100 },
      { codigo: "2", nome: "Bom Jesus", uf: "RN", total: 50 },
      { codigo: "3", nome: "Bom Jesus", uf: "PB", total: 200 },
    ]);
    const porCod = Object.fromEntries(
      slugs.map((c: { codigo: string; slug: string }) => [c.codigo, c.slug]),
    );
    expect(porCod["3"]).toBe("bom-jesus");
    expect(porCod["1"]).toBe("bom-jesus-pi");
    expect(porCod["2"]).toBe("bom-jesus-rn");
  });
});

describe("selecionarCidades / selecionarMarcas", () => {
  it("inclui capitais mesmo fora do top N", () => {
    const municipios = {
      "3550308": { nome: "São Paulo", uf: "SP", populacao: 1 },
      "1200401": { nome: "Rio Branco", uf: "AC", populacao: 1 },
      "9999999": { nome: "Gigante", uf: "SP", populacao: 1 },
    };
    const frotaPorCodigo = new Map([
      ["3550308", 100],
      ["1200401", 10],
      ["9999999", 1_000_000],
    ]);
    const sel = selecionarCidades({
      municipios,
      frotaPorCodigo,
      topN: 1,
    });
    const codigos = new Set(sel.map((c: { codigo: string }) => c.codigo));
    expect(codigos.has("9999999")).toBe(true);
    expect(codigos.has("3550308")).toBe(true);
    expect(codigos.has("1200401")).toBe(true);
  });

  it("une top N com marcas icônicas presentes", () => {
    const indiceMarcas = {
      nome: ["Honda", "Mini", "Ferrari"],
      slug: ["honda", "mini", "ferrari"],
      grupo: [0, 0, 0],
      total: [1000, 5, 20],
      arquivo: [-1, -1, -1],
    };
    const sel = selecionarMarcas(indiceMarcas, {
      topN: 1,
      iconicas: ["ferrari", "porsche"],
    });
    const slugs = sel.map((m: { slug: string }) => m.slug);
    expect(slugs).toContain("honda");
    expect(slugs).toContain("ferrari");
    expect(slugs).not.toContain("porsche");
    expect(slugs).not.toContain("mini");
  });
});

describe("montarHtmlPagina", () => {
  it("inclui canonical, JSON-LD Dataset+FAQ e CTA sem redirect", () => {
    const html = montarHtmlPagina({
      profundidade: 2,
      titulo: "Quantas Ferrari existem no Brasil? – Quantos Carros",
      descricao: "Há 1.731 veículos da marca Ferrari no Brasil.",
      canonical: `${URL_BASE}/marca/ferrari/`,
      h1: "Quantas Ferrari existem no Brasil?",
      lead: "Frota oficial.",
      total: 1731,
      competenciaRotulo: "outubro de 2026",
      fonteNome: "SENATRAN",
      fonteUrl: "https://www.gov.br/example",
      ctaHref: "../../#/marca/ferrari",
      destaquesTitulo: "Modelos",
      destaques: [{ rotulo: "458", total: 157 }],
      links: [{ href: "../../brasil/", rotulo: "Brasil" }],
      faq: [
        {
          pergunta: "Quantas Ferrari tem no Brasil?",
          resposta: "Há 1.731 veículos.",
        },
        {
          pergunta: "Fonte?",
          resposta: "SENATRAN.",
        },
      ],
      datasetNome: "Frota Ferrari",
      datasetDescricao: "Dados SENATRAN",
      temporalCoverage: "2026-10",
    });

    expect(html).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/marca/ferrari/"',
    );
    expect(html).toContain("<h1>Quantas Ferrari existem no Brasil?</h1>");
    expect(html).toContain("1.731");
    expect(html).toContain("Abrir painel interativo completo →");
    expect(html).toContain('href="../../#/marca/ferrari"');
    expect(html).not.toMatch(/http-equiv=["']refresh/i);
    expect(html).not.toContain("location.replace");
    expect(html).not.toContain("window.location");

    const m = html.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(m).not.toBeNull();
    const dados = JSON.parse(m![1]!);
    expect(dados["@context"]).toBe("https://schema.org");
    const tipos = dados["@graph"].map((n: { "@type": string }) => n["@type"]);
    expect(tipos).toContain("Dataset");
    expect(tipos).toContain("FAQPage");
    const dataset = dados["@graph"].find(
      (n: { "@type": string }) => n["@type"] === "Dataset",
    );
    expect(dataset.temporalCoverage).toBe("2026-10");
    expect(dataset.url).toBe(`${URL_BASE}/marca/ferrari/`);
  });

  it("escapa HTML perigoso nos campos da página", () => {
    const html = montarHtmlPagina({
      profundidade: 1,
      titulo: "<img src=x onerror=alert(1)>",
      descricao: '"><script>evil()</script>',
      canonical: `${URL_BASE}/brasil/`,
      h1: "<svg/onload=alert(1)>",
      lead: "ok",
      total: 1,
      competenciaRotulo: "outubro de 2026",
      fonteNome: "SENATRAN",
      fonteUrl: "https://example.com/?a=1&b=2",
      ctaHref: "../#/brasil",
      destaquesTitulo: "X",
      destaques: [{ rotulo: "<b>y</b>", total: 2 }],
      links: [],
      faq: [{ pergunta: "P?", resposta: "R<script>" }],
      datasetNome: "D",
      datasetDescricao: "D",
      temporalCoverage: "2026-10",
    });
    expect(html).not.toContain("<img src=x");
    expect(html).not.toContain("<svg/onload");
    expect(html).not.toContain("<b>y</b>");
    expect(html).toContain("&lt;img src=x");
    expect(html).toContain("&lt;b&gt;y&lt;/b&gt;");
  });
});

describe("montarSitemap", () => {
  it("gera XML válido com loc, lastmod e changefreq monthly", () => {
    const xml = montarSitemap(
      [
        { loc: `${URL_BASE}/`, priority: "1.0" },
        { loc: `${URL_BASE}/brasil/`, priority: "0.9" },
      ],
      "2026-11-23",
    );
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain(
      'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    );
    expect(xml).toContain(`<loc>${URL_BASE}/</loc>`);
    expect(xml).toContain(`<loc>${URL_BASE}/brasil/</loc>`);
    expect(xml).toContain("<lastmod>2026-11-23</lastmod>");
    expect(xml).toContain("<changefreq>monthly</changefreq>");
  });
});

describe("gerarSeoEstatico (integração leve)", () => {
  it("grava brasil, estado, cidade, marca e sitemap com números reais", () => {
    const dirDist = mkdtempSync(join(tmpdir(), "qc-seo-"));
    dirsTemp.push(dirDist);

    const stats = gerarSeoEstatico({
      dirDist,
      topCidades: 30,
      topMarcas: 20,
    });

    expect(stats.brasil).toBe(1);
    expect(stats.estados).toBe(27);
    expect(stats.cidades).toBeGreaterThanOrEqual(27);
    expect(stats.marcas).toBeGreaterThanOrEqual(20);

    const brasil = readFileSync(join(dirDist, "brasil/index.html"), "utf8");
    expect(brasil).toContain("Quantos carros tem no Brasil?");
    expect(brasil).toMatch(/\d{1,3}(\.\d{3})+/); // número formatado
    expect(brasil).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/brasil/"',
    );
    expect(brasil).toContain("../#/brasil");
    expect(brasil).not.toMatch(/http-equiv=["']refresh/i);

    const sp = readFileSync(join(dirDist, "estado/sp/index.html"), "utf8");
    expect(sp).toContain("São Paulo");
    expect(sp).toContain("../../#/estado/sp");

    expect(existsSync(join(dirDist, "cidade/sao-paulo/index.html"))).toBe(true);
    const cidade = readFileSync(
      join(dirDist, "cidade/sao-paulo/index.html"),
      "utf8",
    );
    expect(cidade).toContain("3550308");
    expect(cidade).toContain("../../#/municipio/3550308");

    expect(existsSync(join(dirDist, "marca/ferrari/index.html"))).toBe(true);
    const ferrari = readFileSync(
      join(dirDist, "marca/ferrari/index.html"),
      "utf8",
    );
    expect(ferrari).toContain("Ferrari");
    expect(ferrari).toContain("../../#/marca/ferrari");
    // total real do índice (não inventado)
    const indice = JSON.parse(
      readFileSync(join(process.cwd(), "public/data/mm/indice.json"), "utf8"),
    );
    const i = indice.marcas.slug.indexOf("ferrari");
    const totalFerrari = indice.marcas.total[i] as number;
    expect(ferrari).toContain(formatarNumero(totalFerrari));
    const modelos = topModelosDaMarca(indice, i, 3);
    for (const m of modelos) {
      expect(ferrari).toContain(escapeHtml(m.nome));
    }

    const sitemap = readFileSync(join(dirDist, "sitemap.xml"), "utf8");
    expect(sitemap).toContain(`${URL_BASE}/brasil/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/sp/`);
    expect(sitemap).toContain(`${URL_BASE}/cidade/sao-paulo/`);
    expect(sitemap).toContain(`${URL_BASE}/marca/ferrari/`);
    expect(sitemap).toContain("<changefreq>monthly</changefreq>");
    expect(sitemap).toContain(`<lastmod>${stats.lastmod}</lastmod>`);
  });
});
