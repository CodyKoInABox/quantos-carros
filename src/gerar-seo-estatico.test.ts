/**
 * Testes do gerador de páginas SEO estáticas (scripts/gerar-seo-estatico.mjs).
 */
import { mkdtempSync, readFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  HASH_EXCLUSIVOS_CARROS,
  HASH_EXCLUSIVOS_MOTOS,
  MARCAS_CARROS_EXCLUSIVOS,
  MARCAS_MOTOS_EXCLUSIVAS,
  NOME_SEM_MODELO_INFORMADO,
  URL_BASE,
  agregarCidadesDoBlocoMarca,
  atribuirSlugsCidades,
  desfazerDelta,
  eModeloSemInformacao,
  escapeHtml,
  formatarNumero,
  formatarParticipacao,
  gerarSeoEstatico,
  lastmodDeMeta,
  linksPaginasSeoAltaIntencao,
  montarHtmlPagina,
  montarSitemap,
  rotuloMes,
  selecionarCidades,
  selecionarMarcas,
  selecionarMarcasExclusivas,
  selecionarMarcasParaMarcaCidade,
  slugNome,
  topCidadesDaMarca,
  topModelosDaMarca,
  topModelosNacionais,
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

describe("formatarNumero / rotuloMes / lastmod / participação", () => {
  it("formata inteiros em pt-BR", () => {
    expect(formatarNumero(133826988)).toBe("133.826.988");
    expect(formatarNumero(1731)).toBe("1.731");
  });

  it("formata participação percentual em pt-BR", () => {
    expect(formatarParticipacao(27.61)).toBe("27,61");
    expect(formatarParticipacao(9.89)).toBe("9,89");
    expect(formatarParticipacao(0)).toBe("0,0");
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

describe("desfazerDelta / agregarCidadesDoBlocoMarca", () => {
  it("desfaz delta-encoding de índices", () => {
    expect(desfazerDelta([3, 1, 4])).toEqual([3, 4, 8]);
    expect(desfazerDelta([])).toEqual([]);
  });

  it("agrega quantidades e modelos por posição geográfica", () => {
    const bloco = {
      modelos: [10, 20],
      cidades: [
        [
          [5, 2],
          [3, 7],
        ],
        [
          [5, 10],
          [1, 4],
        ],
      ],
    };
    const porPos = agregarCidadesDoBlocoMarca(bloco);
    expect(porPos.get(5)?.qtd).toBe(4); // 3+1
    expect(porPos.get(7)?.qtd).toBe(7);
    expect(porPos.get(15)?.qtd).toBe(4);
    expect(porPos.get(5)?.modelos.get(10)).toBe(3);
    expect(porPos.get(5)?.modelos.get(20)).toBe(1);

    const top = topCidadesDaMarca(porPos, {
      geoCodigos: Array.from({ length: 20 }, (_, i) => `c${i}`),
      municipios: {
        c7: { nome: "Alpha", uf: "SP" },
        c5: { nome: "Beta", uf: "RJ" },
        c15: { nome: "Gama", uf: "MG" },
      },
      nomesModelos: { 10: "Modelo A", 20: "Modelo B" },
      topN: 2,
    });
    expect(top).toHaveLength(2);
    expect(top[0]!.nome).toBe("Alpha");
    expect(top[0]!.qtd).toBe(7);
    expect(top[0]!.posicaoRanking).toBe(1);
    expect(top[0]!.modelos[0]!.nome).toBe("Modelo A");
  });
});

describe("selecionarMarcasParaMarcaCidade", () => {
  it("só inclui marcas curadas presentes no índice", () => {
    const indiceMarcas = {
      nome: ["Honda", "Ferrari", "Mini"],
      slug: ["honda", "ferrari", "mini"],
      grupo: [0, 0, 0],
      total: [1000, 20, 5],
      arquivo: [-1, -1, -1],
    };
    const sel = selecionarMarcasParaMarcaCidade(indiceMarcas, {
      curadas: ["ferrari", "porsche", "honda"],
    });
    expect(sel.map((m: { slug: string }) => m.slug)).toEqual([
      "ferrari",
      "honda",
    ]);
  });
});

describe("eModeloSemInformacao / topModelos / exclusivos", () => {
  it('detecta "Sem modelo informado" canônico e composto', () => {
    expect(
      eModeloSemInformacao({
        nome: NOME_SEM_MODELO_INFORMADO,
        slug: "sem-modelo-informado",
      }),
    ).toBe(true);
    expect(
      eModeloSemInformacao({
        nome: "Bugatti Sem modelo informado",
        slug: "bugatti-sem-modelo-informado",
      }),
    ).toBe(true);
    expect(eModeloSemInformacao({ nome: "458", slug: "458" })).toBe(false);
    expect(eModeloSemInformacao({ nome: "Gol", slug: "" })).toBe(true);
  });

  it("catálogos de carros e motos exclusivos não se intersectam", () => {
    const carros = new Set(MARCAS_CARROS_EXCLUSIVOS);
    const motos = new Set(MARCAS_MOTOS_EXCLUSIVAS);
    for (const slug of motos) {
      expect(carros.has(slug)).toBe(false);
    }
    expect(HASH_EXCLUSIVOS_CARROS).toBe("#/exclusivos");
    expect(HASH_EXCLUSIVOS_MOTOS).toBe("#/exclusivos?cat=motos-exclusivas");
  });

  it("selecionarMarcasExclusivas só devolve slugs curados com total > 0", () => {
    const indiceMarcas = {
      nome: ["Ferrari", "Ducati", "Honda"],
      slug: ["ferrari", "ducati", "honda"],
      total: [100, 50, 999],
    };
    const carros = selecionarMarcasExclusivas(
      indiceMarcas,
      MARCAS_CARROS_EXCLUSIVOS,
    );
    const motos = selecionarMarcasExclusivas(
      indiceMarcas,
      MARCAS_MOTOS_EXCLUSIVAS,
    );
    expect(carros.map((m: { slug: string }) => m.slug)).toEqual(["ferrari"]);
    expect(motos.map((m: { slug: string }) => m.slug)).toEqual(["ducati"]);
    expect(carros.some((m: { slug: string }) => m.slug === "ducati")).toBe(
      false,
    );
    expect(motos.some((m: { slug: string }) => m.slug === "ferrari")).toBe(
      false,
    );
  });

  it('topModelosDaMarca e topModelosNacionais omitem "Sem modelo informado"', () => {
    const indice = {
      marcas: {
        nome: ["Ferrari", "Fiat"],
        slug: ["ferrari", "fiat"],
        total: [100, 200],
      },
      modelos: {
        marca: [0, 0, 1],
        nome: [NOME_SEM_MODELO_INFORMADO, "458", "Uno"],
        slug: ["sem-modelo-informado", "458", "uno"],
        total: [80, 20, 200],
      },
    };
    const top = topModelosDaMarca(indice, 0, 5);
    expect(top.map((m: { slug: string }) => m.slug)).toEqual(["458"]);
    expect(
      top.every((m: { nome: string }) => m.nome !== NOME_SEM_MODELO_INFORMADO),
    ).toBe(true);
    const nac = topModelosNacionais(indice, 10);
    expect(nac.map((m: { slug: string }) => m.slug)).toEqual(["uno", "458"]);
    expect(
      nac.some((m: { nome: string }) => m.nome === NOME_SEM_MODELO_INFORMADO),
    ).toBe(false);
  });

  it("linksPaginasSeoAltaIntencao respeita profundidade", () => {
    expect(linksPaginasSeoAltaIntencao(1)[0]!.href).toBe(
      "../exclusivos/carros/",
    );
    expect(linksPaginasSeoAltaIntencao(2)[2]!.href).toBe("../../rankings/");
    expect(linksPaginasSeoAltaIntencao(3)[3]!.href).toBe("../../../comparar/");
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

  it("monta página Marca × Cidade com profundidade 3, CTAs e JSON-LD", () => {
    const html = montarHtmlPagina({
      profundidade: 3,
      titulo: "Quantas Ferrari existem em São Paulo (SP)? – Quantos Carros",
      descricao: "Há 478 veículos Ferrari em São Paulo.",
      canonical: `${URL_BASE}/marca/ferrari/sao-paulo/`,
      h1: "Quantas Ferrari existem em São Paulo (SP)?",
      lead: "Frota oficial.",
      total: 478,
      competenciaRotulo: "outubro de 2026",
      fonteNome: "SENATRAN",
      fonteUrl: "https://www.gov.br/example",
      ctas: [
        {
          href: "../../../#/municipio/3550308",
          rotulo: "Abrir painel de São Paulo →",
        },
        {
          href: "../../../#/marca/ferrari",
          rotulo: "Abrir painel da marca Ferrari →",
        },
      ],
      destaquesTitulo: "Modelos",
      destaques: [{ rotulo: "458", total: 32 }],
      secaoExtra: {
        titulo: "Não deve aparecer vazio",
        links: [],
      },
      links: [
        { href: "../", rotulo: "Ferrari no Brasil" },
        {
          href: "../../../cidade/sao-paulo/",
          rotulo: "Frota total em São Paulo",
        },
      ],
      faq: [
        {
          pergunta: "Quantas Ferrari tem em São Paulo?",
          resposta: "Há 478 veículos.",
        },
      ],
      datasetNome: "Frota Ferrari em São Paulo",
      datasetDescricao: "Dados SENATRAN",
      temporalCoverage: "2026-10",
    });

    expect(html).toContain('href="../../../"');
    expect(html).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/marca/ferrari/sao-paulo/"',
    );
    expect(html).toContain(
      "<h1>Quantas Ferrari existem em São Paulo (SP)?</h1>",
    );
    expect(html).toContain("478");
    expect(html).toContain('href="../../../#/municipio/3550308"');
    expect(html).toContain('href="../../../#/marca/ferrari"');
    expect(html).toContain('href="../"');
    expect(html).toContain('href="../../../cidade/sao-paulo/"');
    expect(html).not.toContain("Não deve aparecer vazio");
    expect(html).not.toMatch(/http-equiv=["']refresh/i);

    const m = html.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(m).not.toBeNull();
    const dados = JSON.parse(m![1]!);
    const tipos = dados["@graph"].map((n: { "@type": string }) => n["@type"]);
    expect(tipos).toContain("Dataset");
    expect(tipos).toContain("FAQPage");
    const faq = dados["@graph"].find(
      (n: { "@type": string }) => n["@type"] === "FAQPage",
    );
    expect(faq.mainEntity[0].name).toBe("Quantas Ferrari tem em São Paulo?");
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
  it("grava brasil, estado, cidade, marca, marca×cidade e sitemap com números reais", () => {
    const dirDist = mkdtempSync(join(tmpdir(), "qc-seo-"));
    dirsTemp.push(dirDist);

    const stats = gerarSeoEstatico({
      dirDist,
      topCidades: 30,
      topMarcas: 20,
      topCidadesPorMarca: 15,
    });

    expect(stats.brasil).toBe(1);
    expect(stats.estados).toBe(27);
    expect(stats.cidades).toBeGreaterThanOrEqual(27);
    expect(stats.marcas).toBeGreaterThanOrEqual(20);
    expect(stats.marcaCidades).toBeGreaterThanOrEqual(15 * 10);
    expect(stats.marcaCidades).toBeLessThanOrEqual(30 * 20);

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
    // Cross-links para páginas Marca × Cidade
    expect(ferrari).toContain("Cidades com mais Ferrari");
    expect(ferrari).toContain("./sao-paulo/");
    expect(ferrari).toContain("São Paulo (SP)");

    const mcPath = join(dirDist, "marca/ferrari/sao-paulo/index.html");
    expect(existsSync(mcPath)).toBe(true);
    const mc = readFileSync(mcPath, "utf8");
    expect(mc).toContain("Quantas Ferrari existem em São Paulo (SP)?");
    expect(mc).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/marca/ferrari/sao-paulo/"',
    );
    expect(mc).toContain("Quantas Ferrari tem em São Paulo?");
    expect(mc).toContain('href="../../../#/municipio/3550308"');
    expect(mc).toContain('href="../../../#/marca/ferrari"');
    expect(mc).toContain('href="../"');
    expect(mc).toContain('href="../../../cidade/sao-paulo/"');
    expect(mc).toContain("478"); // total real Ferrari em SP
    expect(mc).not.toMatch(/http-equiv=["']refresh/i);

    const mJson = mc.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mJson).not.toBeNull();
    const ld = JSON.parse(mJson![1]!);
    expect(
      ld["@graph"].some((n: { "@type": string }) => n["@type"] === "Dataset"),
    ).toBe(true);
    expect(
      ld["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"),
    ).toBe(true);

    // BYD × Brasília (busca real típica)
    expect(existsSync(join(dirDist, "marca/byd/brasilia/index.html"))).toBe(
      true,
    );
    const byd = readFileSync(
      join(dirDist, "marca/byd/brasilia/index.html"),
      "utf8",
    );
    expect(byd).toContain("Quantas BYD existem em Brasília (DF)?");
    expect(byd).toContain("Quantas BYD tem em Brasília?");

    // Lamborghini vem de outras-N.json — ainda assim gera páginas
    expect(existsSync(join(dirDist, "marca/lamborghini/index.html"))).toBe(
      true,
    );
    const lambo = readFileSync(
      join(dirDist, "marca/lamborghini/index.html"),
      "utf8",
    );
    expect(lambo).toContain("Cidades com mais Lamborghini");

    const sitemap = readFileSync(join(dirDist, "sitemap.xml"), "utf8");
    expect(sitemap).toContain(`${URL_BASE}/brasil/`);
    expect(sitemap).toContain(`${URL_BASE}/estado/sp/`);
    expect(sitemap).toContain(`${URL_BASE}/cidade/sao-paulo/`);
    expect(sitemap).toContain(`${URL_BASE}/marca/ferrari/`);
    expect(sitemap).toContain(`${URL_BASE}/marca/ferrari/sao-paulo/`);
    expect(sitemap).toContain(`${URL_BASE}/marca/byd/brasilia/`);
    expect(sitemap).toContain(`${URL_BASE}/exclusivos/carros/`);
    expect(sitemap).toContain(`${URL_BASE}/exclusivos/motos/`);
    expect(sitemap).toContain(`${URL_BASE}/rankings/`);
    expect(sitemap).toContain(`${URL_BASE}/comparar/`);
    expect(sitemap).toContain("<changefreq>monthly</changefreq>");
    expect(sitemap).toContain(`<lastmod>${stats.lastmod}</lastmod>`);
    // sem duplicatas de loc
    const locs = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
    expect(new Set(locs).size).toBe(locs.length);

    // ——— 4 páginas de alta intenção ———
    expect(stats.exclusivosCarros).toBe(1);
    expect(stats.exclusivosMotos).toBe(1);
    expect(stats.rankings).toBe(1);
    expect(stats.comparar).toBe(1);

    const excCarros = readFileSync(
      join(dirDist, "exclusivos/carros/index.html"),
      "utf8",
    );
    expect(excCarros).toContain(
      "Carros exclusivos e raros no Brasil — Frota SENATRAN | Quantos Carros",
    );
    expect(excCarros).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/exclusivos/carros/"',
    );
    expect(excCarros).toContain(
      `class="cta" href="../../${HASH_EXCLUSIVOS_CARROS}"`,
    );
    expect(excCarros).not.toContain(
      `class="cta" href="../../${HASH_EXCLUSIVOS_MOTOS}"`,
    );
    expect(excCarros).toContain("Ferrari");
    expect(excCarros).not.toMatch(/<td>Ducati<\/td>/);
    expect(excCarros).not.toMatch(/<td>Harley-Davidson<\/td>/);
    expect(excCarros).not.toContain(NOME_SEM_MODELO_INFORMADO);
    expect(brasil).toContain("../exclusivos/carros/");

    const mCarros = excCarros.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mCarros).not.toBeNull();
    const ldCarros = JSON.parse(mCarros![1]!);
    expect(
      ldCarros["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
    expect(
      ldCarros["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);

    const excMotos = readFileSync(
      join(dirDist, "exclusivos/motos/index.html"),
      "utf8",
    );
    expect(excMotos).toContain(
      "Motos exclusivas e raras no Brasil — Frota SENATRAN | Quantos Carros",
    );
    expect(excMotos).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/exclusivos/motos/"',
    );
    expect(excMotos).toContain(
      `class="cta" href="../../${HASH_EXCLUSIVOS_MOTOS}"`,
    );
    expect(excMotos).toContain("Ducati");
    expect(excMotos).toContain("Harley-Davidson");
    expect(excMotos).not.toMatch(/<td>Ferrari<\/td>/);
    expect(excMotos).not.toMatch(/<td>Lamborghini<\/td>/);
    expect(excMotos).not.toMatch(/<td>Porsche<\/td>/);
    expect(excMotos).not.toContain(NOME_SEM_MODELO_INFORMADO);

    // Totais reais do índice (carros ≠ motos)
    const iFerrari = indice.marcas.slug.indexOf("ferrari");
    const iDucati = indice.marcas.slug.indexOf("ducati");
    expect(excCarros).toContain(
      formatarNumero(indice.marcas.total[iFerrari] as number),
    );
    expect(excMotos).toContain(
      formatarNumero(indice.marcas.total[iDucati] as number),
    );

    const rankings = readFileSync(join(dirDist, "rankings/index.html"), "utf8");
    expect(rankings).toContain(
      "Ranking de cidades e estados com mais carros no Brasil — SENATRAN | Quantos Carros",
    );
    expect(rankings).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/rankings/"',
    );
    expect(rankings).toContain("../#/ranking");
    expect(rankings).toContain("../cidade/sao-paulo/");
    expect(rankings).toContain("../estado/sp/");
    expect(rankings).toContain("São Paulo");
    const mRank = rankings.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mRank).not.toBeNull();
    const ldRank = JSON.parse(mRank![1]!);
    expect(
      ldRank["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "FAQPage",
      ),
    ).toBe(true);

    const comparar = readFileSync(join(dirDist, "comparar/index.html"), "utf8");
    expect(comparar).toContain(
      "Comparar frota de veículos entre cidades e modelos no Brasil — Quantos Carros",
    );
    expect(comparar).toContain(
      'rel="canonical" href="https://codykoinabox.github.io/quantos-carros/comparar/"',
    );
    expect(comparar).toContain("../#/comparar");
    expect(comparar).toContain("#/comparar?cidades=");
    expect(comparar).toContain("3550308");
    expect(comparar).not.toContain(NOME_SEM_MODELO_INFORMADO);
    const mCmp = comparar.match(
      /<script type="application\/ld\+json" id="jsonld-seo-estatico">([\s\S]*?)<\/script>/,
    );
    expect(mCmp).not.toBeNull();
    const ldCmp = JSON.parse(mCmp![1]!);
    expect(
      ldCmp["@graph"].some(
        (n: { "@type": string }) => n["@type"] === "Dataset",
      ),
    ).toBe(true);
  });
});
