import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { lerRota } from "./rotas";
import {
  DESCRICAO_PADRAO,
  ID_JSONLD_FAQ,
  ID_JSONLD_GRAFO,
  LIMITE_TITULO_SEO,
  TOTAL_MUNICIPIOS_IBGE,
  URL_BUSCA_TEMPLATE,
  URL_CANONICA,
  URL_LICENCA_GPL3,
  aplicarCompetenciaDataset,
  aplicarFaqJsonLd,
  atualizarMetaPorRota,
  consultaPesquisaDoHash,
  contextoSeoDeExtras,
  filtrosExclusivosDoHash,
  grupoExclusivoDoHash,
  jsonLdFaqSobre,
  limparFinalTituloSeo,
  metaPorRota,
  montarDatasetJsonLd,
  montarWebSiteJsonLd,
  perguntasFaqSobre,
  sanitizarTituloSeo,
  temporalCoverageDeCompetencia,
} from "./seo-meta";
import { tituloMunicipioBusca } from "./seo-metadados";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const metaDados = JSON.parse(
  readFileSync(join(raiz, "public/data/meta.json"), "utf8"),
) as { mes_referencia: string };

type ScriptStore = Map<string, { textContent: string }>;

function docComScripts(iniciais?: ScriptStore) {
  const scripts: ScriptStore = iniciais ?? new Map();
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
    createElement: (tag: string) => {
      expect(tag).toBe("script");
      return { type: "", id: "", textContent: "" };
    },
    head: {
      appendChild: (el: { id: string; textContent: string }) => {
        scripts.set(el.id, { textContent: el.textContent });
      },
    },
  };
  return { doc, scripts };
}

describe("montarWebSiteJsonLd", () => {
  it("gera WebSite com SearchAction para #/pesquisa?q=", () => {
    const site = montarWebSiteJsonLd();
    expect(site["@type"]).toBe("WebSite");
    expect(site.name).toBe("Quantos Carros");
    expect(site.url).toBe(URL_CANONICA);
    expect(site.description).toBe(DESCRICAO_PADRAO);
    expect(site.inLanguage).toBe("pt-BR");
    expect(site.license).toBe(URL_LICENCA_GPL3);
    expect(site.potentialAction).toEqual({
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: URL_BUSCA_TEMPLATE,
      },
      "query-input": "required name=search_term_string",
    });
    expect(URL_BUSCA_TEMPLATE).toContain("#/pesquisa?q={search_term_string}");
  });
});

describe("montarDatasetJsonLd", () => {
  it("gera Dataset Schema.org válido sem temporalCoverage", () => {
    const ds = montarDatasetJsonLd();
    expect(ds["@type"]).toBe("Dataset");
    expect(ds.name).toMatch(/SENATRAN/);
    expect(ds.description).toMatch(/5\.570 municípios/);
    expect(ds.url).toBe(URL_CANONICA);
    expect(ds.license).toBe(URL_LICENCA_GPL3);
    expect(ds.inLanguage).toBe("pt-BR");
    expect(ds.isAccessibleForFree).toBe(true);
    expect(ds.spatialCoverage.name).toBe("Brasil");
    expect(ds.spatialCoverage.description).toContain(
      TOTAL_MUNICIPIOS_IBGE.toLocaleString("pt-BR"),
    );
    expect(ds.spatialCoverage.description).toMatch(/municípios/);
    expect(ds.creator.map((c) => c.name)).toEqual(["SENATRAN", "IBGE"]);
    expect(ds.publisher.name).toBe("Quantos Carros");
    expect(ds.publisher.url).toBe(URL_CANONICA);
    expect(ds.temporalCoverage).toBeUndefined();
  });

  it("inclui temporalCoverage quando a competência YYYY-MM é válida", () => {
    const ds = montarDatasetJsonLd({ competencia: "2026-10" });
    expect(ds.temporalCoverage).toBe("2026-10");
  });

  it("usa a competência real de public/data/meta.json (nunca inventada)", () => {
    expect(metaDados.mes_referencia).toMatch(/^\d{4}-(0[1-9]|1[0-2])$/);
    const ds = montarDatasetJsonLd({ competencia: metaDados.mes_referencia });
    expect(ds.temporalCoverage).toBe(metaDados.mes_referencia);
    // FAQPage não embute datas inventadas.
    const faq = JSON.stringify(jsonLdFaqSobre());
    expect(faq).not.toMatch(/2020-01-01|2099|undefined/);
    expect(faq).not.toContain(String(new Date().getFullYear() + 1));
  });

  it("ignora competência inválida", () => {
    expect(
      montarDatasetJsonLd({ competencia: "2026-13" }).temporalCoverage,
    ).toBeUndefined();
    expect(
      montarDatasetJsonLd({ competencia: "outubro" }).temporalCoverage,
    ).toBeUndefined();
    expect(
      montarDatasetJsonLd({ competencia: null }).temporalCoverage,
    ).toBeUndefined();
    expect(
      montarDatasetJsonLd({ competencia: "" }).temporalCoverage,
    ).toBeUndefined();
  });
});

describe("temporalCoverageDeCompetencia", () => {
  it("aceita só YYYY-MM com mês 01–12", () => {
    expect(temporalCoverageDeCompetencia("2026-10")).toBe("2026-10");
    expect(temporalCoverageDeCompetencia("2013-12")).toBe("2013-12");
    expect(temporalCoverageDeCompetencia("2026-00")).toBeNull();
    expect(temporalCoverageDeCompetencia("2026-1")).toBeNull();
    expect(temporalCoverageDeCompetencia(undefined)).toBeNull();
  });
});

describe("grupoExclusivoDoHash", () => {
  it("só motos-exclusivas é motos; demais (e ausência) são carros", () => {
    expect(grupoExclusivoDoHash("#/exclusivos")).toBe("carros");
    expect(grupoExclusivoDoHash("#/exclusivos?cat=todas")).toBe("carros");
    expect(grupoExclusivoDoHash("#/exclusivos?cat=alto-luxo")).toBe("carros");
    expect(grupoExclusivoDoHash("#/exclusivos?cat=motos-exclusivas")).toBe(
      "motos",
    );
    expect(
      grupoExclusivoDoHash("#/exclusivos?cat=motos-exclusivas&q=ducati"),
    ).toBe("motos");
  });
});

describe("filtrosExclusivosDoHash / consultaPesquisaDoHash", () => {
  it("extrai cidade, UF, região e marca de #/exclusivos", () => {
    expect(
      filtrosExclusivosDoHash("#/exclusivos?cidade=4106902&uf=pr"),
    ).toEqual({ cidadeExclusivos: "4106902", uf: "PR" });
    expect(filtrosExclusivosDoHash("#/exclusivos?regiao=sul")).toEqual({
      regiaoExclusivos: "sul",
    });
    expect(
      filtrosExclusivosDoHash(
        "#/exclusivos?cat=motos-exclusivas&marca=ducati&uf=sp",
      ),
    ).toEqual({ marcaExclusivos: "ducati", uf: "SP" });
    expect(filtrosExclusivosDoHash("#/exclusivos?marca=Ferrari")).toEqual({
      marcaExclusivos: "ferrari",
    });
    expect(filtrosExclusivosDoHash("#/exclusivos")).toEqual({});
  });

  it("extrai ?q= de #/pesquisa", () => {
    expect(consultaPesquisaDoHash("#/pesquisa?q=Ferrari%20em%20Curitiba")).toBe(
      "Ferrari em Curitiba",
    );
    expect(consultaPesquisaDoHash("#/pesquisa")).toBe("");
    expect(consultaPesquisaDoHash("#/pesquisa?q=")).toBe("");
  });

  it("contextoSeoDeExtras monta recorte de exclusivos e pesquisa a partir do hash", () => {
    const exc = contextoSeoDeExtras(lerRota("#/exclusivos"), {
      hash: "#/exclusivos?cat=motos-exclusivas&uf=sp",
      nomeMunicipioExclusivos: undefined,
    });
    expect(exc.grupoExclusivo).toBe("motos");
    expect(exc.uf).toBe("SP");

    const comCidade = contextoSeoDeExtras(lerRota("#/exclusivos"), {
      hash: "#/exclusivos?cidade=4106902",
      nomeMunicipioExclusivos: "Curitiba",
      uf: "PR",
    });
    expect(comCidade.cidadeExclusivos).toBe("4106902");
    expect(comCidade.nomeMunicipio).toBe("Curitiba");
    expect(comCidade.uf).toBe("PR");
    expect(comCidade.grupoExclusivo).toBe("carros");

    const comMarca = contextoSeoDeExtras(lerRota("#/exclusivos"), {
      hash: "#/exclusivos?marca=ferrari&regiao=sul",
      nomeMarca: "Ferrari",
    });
    expect(comMarca.marcaExclusivos).toBe("ferrari");
    expect(comMarca.nomeMarca).toBe("Ferrari");
    expect(comMarca.regiaoExclusivos).toBe("sul");
    expect(comMarca.grupoExclusivo).toBe("carros");

    const pesq = contextoSeoDeExtras(lerRota("#/pesquisa"), {
      hash: "#/pesquisa?q=Ferrari%20em%20Curitiba",
    });
    expect(pesq.consultaPesquisa).toBe("Ferrari em Curitiba");
  });

  it("metaPorRota reflete filtros do contexto em URL canônica e título", () => {
    const meta = metaPorRota(lerRota("#/exclusivos"), {
      grupoExclusivo: "carros",
      nomeMunicipio: "Curitiba",
      uf: "PR",
      cidadeExclusivos: "4106902",
    });
    expect(meta.titulo).toMatch(/Carros exclusivos em Curitiba \(PR\)/);
    expect(meta.titulo).not.toMatch(/Motos/i);
    expect(meta.url).toBe(URL_CANONICA + "#/exclusivos?cidade=4106902");

    const pesq = metaPorRota(lerRota("#/pesquisa"), {
      consultaPesquisa: "Ferrari em Curitiba",
    });
    expect(pesq.titulo).toMatch(/Pesquisa: Ferrari em Curitiba/);
    expect(pesq.url).toBe(
      URL_CANONICA + "#/pesquisa?q=Ferrari%20em%20Curitiba",
    );
  });
});

describe("FAQPage em #/sobre", () => {
  it("perguntas cobrem origem, periodicidade, exclusivos e planilhas", () => {
    const itens = perguntasFaqSobre();
    expect(itens.length).toBe(4);
    const texto = itens
      .map((i) => i.pergunta + " " + i.resposta)
      .join("\n")
      .toLowerCase();
    expect(texto).toMatch(/senatran/);
    expect(texto).toMatch(/ibge/);
    expect(texto).toMatch(/mensal/);
    expect(texto).toMatch(/carros/);
    expect(texto).toMatch(/motos/);
    expect(texto).toMatch(/planilhas/);
    expect(texto).toMatch(/cruz/);
  });

  it("jsonLdFaqSobre monta FAQPage Schema.org em pt-BR", () => {
    const ld = jsonLdFaqSobre();
    expect(ld["@context"]).toBe("https://schema.org");
    expect(ld["@type"]).toBe("FAQPage");
    expect(ld.inLanguage).toBe("pt-BR");
    expect(ld.mainEntity).toHaveLength(4);
    for (const q of ld.mainEntity) {
      expect(q["@type"]).toBe("Question");
      expect(q.name.length).toBeGreaterThan(10);
      expect(q.acceptedAnswer["@type"]).toBe("Answer");
      expect(q.acceptedAnswer.text.length).toBeGreaterThan(20);
    }
  });

  it("injeta FAQPage ao entrar em #/sobre e remove ao sair", () => {
    const { doc, scripts } = docComScripts();
    atualizarMetaPorRota(lerRota("#/sobre"), doc);
    expect(scripts.has(ID_JSONLD_FAQ)).toBe(true);
    const faq = JSON.parse(scripts.get(ID_JSONLD_FAQ)!.textContent);
    expect(faq["@type"]).toBe("FAQPage");
    expect(faq.mainEntity).toHaveLength(4);

    atualizarMetaPorRota(lerRota("#/pesquisa"), doc);
    expect(scripts.has(ID_JSONLD_FAQ)).toBe(false);

    atualizarMetaPorRota(lerRota("#/"), doc);
    expect(scripts.has(ID_JSONLD_FAQ)).toBe(false);
  });

  it("aplicarFaqJsonLd(false) remove o script existente", () => {
    const { doc, scripts } = docComScripts(
      new Map([[ID_JSONLD_FAQ, { textContent: '{"@type":"FAQPage"}' }]]),
    );
    aplicarFaqJsonLd(false, doc);
    expect(scripts.has(ID_JSONLD_FAQ)).toBe(false);
  });
});

describe("sanitizarTituloSeo — corte limpo de títulos longos", () => {
  it("não deixa 'Frota de' solto ao encurtar títulos de município", () => {
    const bruto =
      "Quantos carros tem em São Paulo (SP)? Frota de 8.000.000 veículos – Quantos Carros";
    const t = sanitizarTituloSeo(bruto);
    expect(t.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(t.endsWith(" – Quantos Carros")).toBe(true);
    expect(t).toContain("(SP)");
    expect(t).not.toMatch(/Frota de\s*–/u);
    expect(t).not.toMatch(/\sFrota(\s|–|$)/u);
    expect(t).not.toMatch(
      /\s(de|da|do|dos|das|em|e|com|Frota)\s*–\s*Quantos Carros$/u,
    );
  });

  it("preserva (UF) em nomes longos quando possível", () => {
    const alta = sanitizarTituloSeo(
      "Quantos carros tem em Alta Floresta D'Oeste (RO)? – Quantos Carros",
    );
    expect(alta.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(alta).toContain("(RO)");
    expect(alta).toMatch(/Alta Floresta D'Oeste/);

    const vila = sanitizarTituloSeo(
      "Quantos carros tem em Vila Bela da Santíssima Trindade (MT)? – Quantos Carros",
    );
    expect(vila.length).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
    expect(vila).toContain("(MT)");
    expect(vila).toMatch(/Vila Bela/);
    expect(vila).not.toMatch(/\sda\s*–\s*Quantos Carros$/u);
  });

  it("limparFinalTituloSeo remove preposições e Frota incompleta", () => {
    expect(limparFinalTituloSeo("São Paulo (SP)? Frota de")).toBe(
      "São Paulo (SP)?",
    );
    expect(limparFinalTituloSeo("cidade de")).toBe("cidade");
    expect(limparFinalTituloSeo("frota em –")).toBe("frota");
  });

  it("pipeline builder + sanitizer cobre Itu, SP, Brasília e nomes longos", () => {
    const casos = [
      { nome: "Itu", uf: "SP", total: 50_000 },
      { nome: "São Paulo", uf: "SP", total: 8_000_000 },
      { nome: "Brasília", uf: "DF", total: 1_500_000 },
      { nome: "Alta Floresta D'Oeste", uf: "RO", total: 30_000 },
      { nome: "Vila Bela da Santíssima Trindade", uf: "MT", total: 20_000 },
    ];
    for (const c of casos) {
      const bruto = tituloMunicipioBusca(c.nome, c.uf, c.total);
      const t = sanitizarTituloSeo(bruto);
      expect(t.length, c.nome).toBeLessThanOrEqual(LIMITE_TITULO_SEO);
      expect(t, c.nome).toContain(`(${c.uf})`);
      expect(t, c.nome).not.toMatch(/\sFrota de(\s|–|$)/u);
      expect(t, c.nome).not.toMatch(
        /\s(de|da|do|dos|das|em|e|com|Frota)\s*–\s*Quantos Carros$/u,
      );
    }
  });
});

describe("aplicarCompetenciaDataset", () => {
  function grafoComDataset(extra?: Record<string, unknown>) {
    return JSON.stringify({
      "@context": "https://schema.org",
      "@graph": [
        { "@type": "WebApplication", name: "Quantos Carros" },
        {
          "@type": "Dataset",
          name: "Frota",
          inLanguage: "pt-BR",
          ...extra,
        },
      ],
    });
  }

  it("escreve temporalCoverage no Dataset do #jsonld-grafo", () => {
    const { doc, scripts } = docComScripts(
      new Map([[ID_JSONLD_GRAFO, { textContent: grafoComDataset() }]]),
    );
    aplicarCompetenciaDataset(metaDados.mes_referencia, doc);
    const dados = JSON.parse(scripts.get(ID_JSONLD_GRAFO)!.textContent);
    const dataset = dados["@graph"].find(
      (n: { "@type": string }) => n["@type"] === "Dataset",
    );
    expect(dataset.temporalCoverage).toBe(metaDados.mes_referencia);
  });

  it("remove temporalCoverage quando a competência é inválida", () => {
    const { doc, scripts } = docComScripts(
      new Map([
        [
          ID_JSONLD_GRAFO,
          { textContent: grafoComDataset({ temporalCoverage: "2026-10" }) },
        ],
      ]),
    );
    aplicarCompetenciaDataset(null, doc);
    const dados = JSON.parse(scripts.get(ID_JSONLD_GRAFO)!.textContent);
    const dataset = dados["@graph"].find(
      (n: { "@type": string }) => n["@type"] === "Dataset",
    );
    expect(dataset.temporalCoverage).toBeUndefined();
  });

  it("não quebra se o script estiver ausente ou inválido", () => {
    const { doc } = docComScripts();
    expect(() => aplicarCompetenciaDataset("2026-10", doc)).not.toThrow();
    const { doc: docRuim, scripts } = docComScripts(
      new Map([[ID_JSONLD_GRAFO, { textContent: "{não-json" }]]),
    );
    expect(() => aplicarCompetenciaDataset("2026-10", docRuim)).not.toThrow();
    expect(scripts.get(ID_JSONLD_GRAFO)!.textContent).toBe("{não-json");
  });
});
