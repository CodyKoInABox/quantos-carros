import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import * as copiarResumoDestaques from "./copiar-resumo-destaques";
import * as destaques from "./destaques";
import * as temas from "./destaques-temas";
import * as mes from "./mes-crescimento";
import * as ajuda from "./atalhos-ajuda";
import * as regiaoEstado from "./regiao-estado";
import * as regiaoBase from "./regiao-estado-base";
import * as paginas from "./copiar-resumo-paginas";
import { lerRota } from "./rotas";
import * as mmGeo from "./mm-geo";
import * as mmGeoBase from "./mm-geo-base";
import * as rankingMunicipios from "./ranking-municipios";
import * as estadoLeve from "./ranking-municipios-estado";

const ler = (arquivo: string) =>
  readFileSync(new URL(arquivo, import.meta.url), "utf8");

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Imports estáticos de valor (ignora `import type`, apagado na compilação). */
function importsDeValor(arquivo: string): string[] {
  const fonte = ler(arquivo);
  const re = /^import\s+(type\s+)?[\s\S]*?from\s+"(\.[^"]+)";/gm;
  return [...fonte.matchAll(re)].filter((m) => !m[1]).map((m) => m[2]);
}

describe("chunk inicial sem o cálculo dos Destaques", () => {
  it("presets do mapa não importam destaques.ts", () => {
    expect(importsDeValor("./presets-mapa.ts")).not.toContain("./destaques");
    expect(importsDeValor("./presets-mapa.ts")).toContain("./mes-crescimento");
  });

  it("copiar-resumo.ts não importa destaques.ts nem o catálogo de temas", () => {
    const imports = importsDeValor("./copiar-resumo.ts");
    expect(imports).not.toContain("./destaques");
    expect(imports).not.toContain("./destaques-temas");
    expect(imports).not.toContain("./copiar-resumo-destaques");
  });

  it("páginas de estado e região montam links com destaques-temas", () => {
    const imports = importsDeValor("./pagina-regiao-estado.ts");
    expect(imports).not.toContain("./destaques");
    expect(imports).toContain("./destaques-temas");
  });

  it("módulos leves não importam destaques.ts", () => {
    expect(importsDeValor("./destaques-temas.ts")).not.toContain("./destaques");
    expect(importsDeValor("./mes-crescimento.ts")).toEqual([]);
  });
});

describe("reexports mantêm a API de destaques.ts", () => {
  it("mês base do crescimento", () => {
    expect(mes.MES_COMPARAR_CRESCIMENTO).toBe("2013-12");
    expect(destaques.MES_COMPARAR_CRESCIMENTO).toBe(
      mes.MES_COMPARAR_CRESCIMENTO,
    );
  });

  it("temas e catálogo são os mesmos objetos", () => {
    expect(destaques.CARTOES_DESTAQUES).toBe(temas.CARTOES_DESTAQUES);
    expect(destaques.TEMAS_DESTAQUES).toBe(temas.TEMAS_DESTAQUES);
    expect(destaques.ROTULOS_TEMA_DESTAQUES).toBe(temas.ROTULOS_TEMA_DESTAQUES);
    expect(destaques.cartaoPertenceAoTema).toBe(temas.cartaoPertenceAoTema);
    expect(destaques.ehTemaDestaques).toBe(temas.ehTemaDestaques);
    expect(destaques.filtrarCartoesPorTema).toBe(temas.filtrarCartoesPorTema);
  });

  it("hash de #/destaques é o mesmo", () => {
    expect(destaques.hashDestaques).toBe(temas.hashDestaques);
    expect(destaques.FILTRO_DESTAQUES_PADRAO).toBe(
      temas.FILTRO_DESTAQUES_PADRAO,
    );
    expect(temas.hashDestaques({ regiao: null, uf: "SP" })).toBe(
      "#/destaques?uf=sp",
    );
    expect(temas.cartaoPertenceAoTema("diesel", "curiosidades")).toBe(true);
    expect(temas.cartaoPertenceAoTema("diesel", "recordes")).toBe(false);
  });

  it("resumo de texto dos Destaques continua filtrando por tema", () => {
    const base = {
      recorte: "Brasil",
      mes: "2026-10",
      autosPorMil: { nome: "Belo Horizonte", uf: "MG", valor: 767 },
      marcaLider: { nome: "Honda", total: 100 },
      url: "https://exemplo/#/destaques",
    };
    const todos = copiarResumoDestaques.resumoTextoDestaques(base);
    expect(todos).toContain("Automóveis/1.000 hab.: Belo Horizonte (MG)");
    expect(todos).toContain("Marca líder: Honda");
    const recordes = copiarResumoDestaques.resumoTextoDestaques({
      ...base,
      tema: "recordes",
    });
    expect(recordes).toContain("Brasil · Recordes");
    expect(recordes).toContain("Automóveis/1.000 hab.");
    expect(recordes).not.toContain("Marca líder");
  });
});

describe("chunk inicial sem mm-geo.ts nem os rankings de municípios/estados", () => {
  it("a camada de marca/modelo do mapa usa só mm-geo-base", () => {
    const imports = importsDeValor("./camada.ts");
    expect(imports).not.toContain("./mm-geo");
    expect(imports).toContain("./mm-geo-base");
    expect(importsDeValor("./mm-geo-base.ts")).toEqual([]);
  });

  it("mm-geo.ts reexporta os mesmos montarGeografia e somarCidades", () => {
    expect(mmGeo.montarGeografia).toBe(mmGeoBase.montarGeografia);
    expect(mmGeo.somarCidades).toBe(mmGeoBase.somarCidades);
  });

  it("rotas.ts não importa ranking-municipios.ts nem ranking-estados.ts", () => {
    const imports = importsDeValor("./rotas.ts");
    expect(imports).not.toContain("./ranking-municipios");
    expect(imports).not.toContain("./ranking-estados");
  });

  it("a ponte Mapa → Ranking usa só ranking-municipios-estado", () => {
    const imports = importsDeValor("./ranking-para-mapa.ts");
    expect(imports).not.toContain("./ranking-municipios");
    expect(imports).not.toContain("./ranking-estados");
    expect(imports).toContain("./ranking-municipios-estado");
  });

  it("ranking-municipios-estado não importa os módulos pesados", () => {
    const imports = importsDeValor("./ranking-municipios-estado.ts");
    expect(imports).not.toContain("./ranking-municipios");
    expect(imports).not.toContain("./ranking-estados");
    expect(imports).not.toContain("./favoritos");
  });

  it("ranking-municipios.ts reexporta os mesmos valores do módulo leve", () => {
    expect(rankingMunicipios.ESTADO_PADRAO).toBe(estadoLeve.ESTADO_PADRAO);
    expect(rankingMunicipios.hashRankingMunicipios).toBe(
      estadoLeve.hashRankingMunicipios,
    );
    expect(rankingMunicipios.reconciliarRegiaoUf).toBe(
      estadoLeve.reconciliarRegiaoUf,
    );
    expect(rankingMunicipios.reconciliarTipoIndicador).toBe(
      estadoLeve.reconciliarTipoIndicador,
    );
    expect(rankingMunicipios.SLUGS_ELETRICOS).toBe(estadoLeve.SLUGS_ELETRICOS);
    expect(rankingMunicipios.serializarOrdemMunicipios).toBe(
      estadoLeve.serializarOrdemMunicipios,
    );
  });

  it("lerRota reconhece as abas de ranking sem carregar o estado", () => {
    expect(lerRota("#/ranking/municipios?uf=sp")).toEqual({
      pagina: "ranking-municipios",
    });
    expect(lerRota("#/rankings/municipios/")).toEqual({
      pagina: "ranking-municipios",
    });
    expect(lerRota("#/ranking/estados?regiao=sul")).toEqual({
      pagina: "ranking-estados",
    });
    expect(lerRota("#/RANKINGS/ESTADOS")).toEqual({
      pagina: "ranking-estados",
    });
    expect(lerRota("#/ranking/municipiosx")).toEqual({ pagina: "mapa" });
    expect(lerRota("#/ranking/sp")).toEqual({ pagina: "ranking", uf: "sp" });
  });

  it("as páginas de ranking leem o estado do hash quando não recebem estado", () => {
    expect(ler("./pagina-ranking-municipios.ts")).toContain(
      "lerEstadoRankingMunicipios(\n    window.location.hash,\n  )",
    );
    expect(ler("./pagina-ranking-estados.ts")).toContain(
      "lerEstadoRankingEstados(\n    window.location.hash,\n  )",
    );
    const principal = ler("./main.ts");
    expect(principal).toContain("m.renderizarRankingMunicipios(pagina, dados)");
    expect(principal).toContain("m.renderizarRankingEstados(pagina, dados)");
  });
});

describe("prefetch e skeleton ficam leves no chunk inicial", () => {
  it("prefetch.ts só carrega páginas por import() dinâmico", () => {
    const fonte = ler("./prefetch.ts");
    // cache-dados é o único import estático de valor (Save-Data / LRU helpers).
    expect(importsDeValor("./prefetch.ts")).toEqual(["./cache-dados"]);
    for (const mod of [
      "./pagina-brasil",
      "./pagina-ranking",
      "./pagina-ranking-municipios",
      "./pagina-ranking-estados",
      "./pagina-exclusivos",
      "./pagina-comparar",
      "./pagina-pesquisa",
      "./pagina-favoritos",
      "./pagina-destaques",
      "./pagina-sobre",
      "./busca-global",
    ]) {
      expect(fonte).toContain(`import("${mod}")`);
    }
  });

  it("skeleton.ts não importa módulos de página", () => {
    expect(importsDeValor("./skeleton.ts")).toEqual([]);
  });
});

describe("rodada 8: CSS crítico da Home e prefetch ocioso", () => {
  it("main.ts não importa estaticamente offline-banner (PWA CSS fora do index)", () => {
    const imports = importsDeValor("./main.ts");
    expect(imports).not.toContain("./offline-banner");
    expect(imports).not.toContain("./pwa");
    expect(ler("./main.ts")).toContain('import("./offline-banner")');
    expect(ler("./main.ts")).toContain("agendarPrefetchOcioso");
  });

  it("style.css não embute a palette da busca global nem a ajuda dos atalhos", () => {
    const css = ler("./style.css");
    // Botão Ctrl+K permanece no CSS crítico; o dialog fica em busca-global-ui.css.
    expect(css).toContain(".busca-global-botao");
    expect(css).not.toContain("/* Palette de busca global (dialog) */");
    expect(css).not.toContain(
      "/* Janela de ajuda dos atalhos de teclado (?). */",
    );
    expect(ler("./busca-global-ui.css")).toContain(".busca-global");
    expect(ler("./atalhos-teclado.css")).toContain(".atalhos-ajuda");
  });

  it("após build, index-*.css fica abaixo do teto e pwa/busca-global em chunks", () => {
    const assets = join(raiz, "dist", "assets");
    if (!existsSync(assets)) return;
    const nomes = readdirSync(assets);
    const indexCss = nomes.filter((n) => /^index-.*\.css$/.test(n));
    expect(indexCss.length).toBeGreaterThanOrEqual(1);
    for (const nome of indexCss) {
      // Após a rodada 8: CSS crítico sem dialog Ctrl+K / ajuda / PWA flutuante.
      // Com codeSplitting do MapLibre, o CSS da lib (~71 KiB) sai do grafo do
      // mapa; o index fica ~480 KiB (tokens + home). Margem para regressões.
      expect(statSync(join(assets, nome)).size, nome).toBeLessThan(520_000);
      const fonte = readFileSync(join(assets, nome), "utf8");
      // Regras de layout do banner vivem em pwa-ui.css (chunk dinâmico).
      expect(fonte).not.toContain(".qc-offline-banner-fechar");
      expect(fonte).not.toContain(".atalhos-ajuda-lista");
      expect(fonte).not.toContain(".busca-global-lista");
    }
    expect(nomes.some((n) => /^busca-global-.*\.css$/.test(n))).toBe(true);
    expect(
      nomes.some(
        (n) =>
          /^pwa-ui-.*\.css$/.test(n) ||
          /^offline-banner-.*\.css$/.test(n) ||
          /^pwa-.*\.css$/.test(n),
      ),
    ).toBe(true);
  });
});

describe("rodada 5: overlay, cache de indicadores e aquecimento ocioso leves", () => {
  it("mapa-carregando e mapa-indicador-cache não puxam MapLibre nem páginas", () => {
    expect(importsDeValor("./mapa-carregando.ts")).toEqual([]);
    const importsCache = importsDeValor("./mapa-indicador-cache.ts");
    expect(importsCache).not.toContain("maplibre-gl");
    expect(importsCache).toContain("./escala");
    expect(importsCache).toContain("./selecao");
    expect(importsDeValor("./prefetch.ts")).toEqual(["./cache-dados"]);
  });

  it("main.ts importa os módulos leves da rodada 5", () => {
    const imports = importsDeValor("./main.ts");
    expect(imports).toContain("./mapa-carregando");
    expect(imports).toContain("./mapa-indicador-cache");
    expect(imports).toContain("./prefetch");
  });
});

describe("rodada 6: módulos secundários recentes fora do chunk inicial", () => {
  it("main.ts não importa estaticamente cartao-imagem, exclusivos-detalhe nem atalhos-teclado", () => {
    const imports = importsDeValor("./main.ts");
    expect(imports).not.toContain("./cartao-imagem");
    expect(imports).not.toContain("./cartao-imagem-botao");
    expect(imports).not.toContain("./exclusivos-detalhe");
    expect(imports).not.toContain("./atalhos-teclado");
    expect(imports).not.toContain("./atalhos-ajuda");
    expect(imports).not.toContain("./pagina-sobre");
    expect(imports).not.toContain("./pagina-exclusivos");
  });

  it("cartao-imagem só entra sob demanda via cartao-imagem-botao", () => {
    // Estado/UI leve pode ser estático; o Canvas (`cartao-imagem`) só no clique.
    expect(importsDeValor("./cartao-imagem-botao.ts")).toEqual([
      "./cartao-png-estado",
    ]);
    expect(ler("./cartao-imagem-botao.ts")).toContain(
      'import("./cartao-imagem")',
    );
    expect(importsDeValor("./cartao-imagem-botao.ts")).not.toContain(
      "./cartao-imagem",
    );
    expect(importsDeValor("./cartao-imagem.ts")).toContain(
      "./cartao-imagem-botao",
    );
  });

  it("exclusivos-detalhe fica no chunk de exclusivos, não no index", () => {
    expect(importsDeValor("./main.ts")).not.toContain("./exclusivos-detalhe");
    expect(importsDeValor("./pagina-exclusivos.ts")).toContain(
      "./exclusivos-detalhe",
    );
    expect(importsDeValor("./exclusivos-painel.ts")).toContain(
      "./exclusivos-detalhe",
    );
  });

  it("após build, index-*.js não embute strings dos módulos secundários", () => {
    const assets = join(raiz, "dist", "assets");
    if (!existsSync(assets)) return;
    const nomes = readdirSync(assets);
    const indexJs = nomes.filter((n) => /^index-.*\.js$/.test(n));
    expect(indexJs.length).toBeGreaterThanOrEqual(1);
    for (const nome of indexJs) {
      const fonte = readFileSync(join(assets, nome), "utf8");
      // Texto estável que só existe nos módulos lazy (sobrevive à minificação).
      expect(fonte).not.toContain("Navegar pontos nos gráficos interativos");
      expect(fonte).not.toContain(
        "Baixar cartão PNG 1200×630 para compartilhar",
      );
      expect(fonte).not.toContain("Top 3 UFs (");
    }
    // Chunks irmãos: prova de code-splitting (não colapsaram no index).
    expect(
      nomes.some((n) => /^cartao-imagem-[A-Za-z0-9_-]+\.js$/.test(n)),
    ).toBe(true);
    expect(nomes.some((n) => /^minha-cidade-[A-Za-z0-9_-]+\.js$/.test(n))).toBe(
      true,
    );
    expect(
      nomes.some((n) => /^atalhos-teclado-[A-Za-z0-9_-]+\.js$/.test(n)),
    ).toBe(true);
    expect(
      nomes.some((n) => /^pagina-exclusivos-[A-Za-z0-9_-]+\.js$/.test(n)),
    ).toBe(true);
  });
});

describe("rodada 7: mm, dim, historico e atalhos secundários fora do index", () => {
  it("main.ts não importa estaticamente mm, dim-mapa, historico nem imprimir", () => {
    const imports = importsDeValor("./main.ts");
    expect(imports).not.toContain("./mm");
    expect(imports).not.toContain("./dim-mapa");
    expect(imports).not.toContain("./dados-dim");
    expect(imports).not.toContain("./historico");
    expect(imports).not.toContain("./linha-tempo");
    expect(imports).not.toContain("./imprimir");
    expect(imports).not.toContain("./composicao-frota");
    expect(imports).toContain("./periodo-mapa");
    expect(imports).toContain("./mes-formato");
    expect(imports).toContain("./composicao-mapa-compact");
  });

  it("camada.ts carrega mm só por import() dinâmico", () => {
    expect(importsDeValor("./camada.ts")).not.toContain("./mm");
    expect(ler("./camada.ts")).toContain('import("./mm")');
  });

  it("periodo-mapa não puxa historico; linha-tempo reexporta o período", () => {
    expect(importsDeValor("./periodo-mapa.ts")).toEqual([]);
    expect(importsDeValor("./linha-tempo.ts")).toContain("./historico");
    // Reexport `export { … } from "./periodo-mapa"` (não é import de valor).
    expect(ler("./linha-tempo.ts")).toMatch(/from\s+["']\.\/periodo-mapa["']/);
    expect(importsDeValor("./estado-url-mapa.ts")).toContain("./periodo-mapa");
    expect(importsDeValor("./estado-url-mapa.ts")).not.toContain(
      "./linha-tempo",
    );
  });

  it("cartão do mapa usa composição compacta sem municipio-composicao", () => {
    expect(importsDeValor("./cartao-mapa-mobile.ts")).toContain(
      "./composicao-mapa-compact",
    );
    expect(importsDeValor("./cartao-mapa-mobile.ts")).not.toContain(
      "./municipio-composicao",
    );
    expect(importsDeValor("./composicao-mapa-compact.ts")).not.toContain(
      "./pesquisa",
    );
  });

  it("main.ts carrega mm/dim/historico/imprimir por import() dinâmico", () => {
    const fonte = ler("./main.ts");
    for (const mod of [
      "./mm",
      "./dim-mapa",
      "./dados-dim",
      "./historico",
      "./linha-tempo",
      "./imprimir",
    ]) {
      expect(fonte).toContain(`import("${mod}")`);
    }
  });

  it("após build, index-*.js não embute paths de mm/dim/historico nem string de imprimir", () => {
    const assets = join(raiz, "dist", "assets");
    if (!existsSync(assets)) return;
    const nomes = readdirSync(assets);
    const indexJs = nomes.filter((n) => /^index-.*\.js$/.test(n));
    expect(indexJs.length).toBeGreaterThanOrEqual(1);
    for (const nome of indexJs) {
      const fonte = readFileSync(join(assets, nome), "utf8");
      expect(fonte).not.toContain("mm/indice");
      expect(fonte).not.toContain("dim/mapa/");
      expect(fonte).not.toContain("historico/tipo/");
      // Imprimir só nas páginas lazy; cartão PNG de favoritos continua no index via busca-ui.
      expect(fonte).not.toContain("Imprimir / PDF");
      expect(statSync(join(assets, nome)).size, nome).toBeLessThan(170_000);
    }
  });
});

describe("rodada 4: presets, filtros mobile, onboarding e topojson fora do index", () => {
  it("main.ts não importa estaticamente presets, filtros mobile nem onboarding-ui", () => {
    const imports = importsDeValor("./main.ts");
    expect(imports).not.toContain("./presets-mapa");
    expect(imports).not.toContain("./presets-mapa-ui");
    expect(imports).not.toContain("./filtros-mapa-mobile");
    expect(imports).not.toContain("./onboarding-mapa-ui");
    expect(imports).not.toContain("./dados-geo");
    expect(imports).not.toContain("./mapa");
    expect(imports).not.toContain("./minha-cidade");
    expect(imports).not.toContain("./localizar-municipio");
  });

  it("main.ts carrega esses módulos só por import() dinâmico", () => {
    const fonte = ler("./main.ts");
    for (const mod of [
      "./presets-mapa",
      "./presets-mapa-ui",
      "./filtros-mapa-mobile",
      "./onboarding-mapa-ui",
      "./dados-geo",
      "./minha-cidade",
    ]) {
      expect(fonte).toContain(`import("${mod}")`);
    }
    // mapa-preguicoso continua estático; o MapLibre só entra via import("./mapa").
    expect(importsDeValor("./main.ts")).toContain("./mapa-preguicoso");
    expect(ler("./mapa-preguicoso.ts")).toContain('import("./mapa")');
  });

  it("dados.ts não puxa topojson-client (fica em dados-geo → chunk do mapa)", () => {
    const fonte = ler("./dados.ts");
    expect(fonte).not.toMatch(/from\s+["']topojson-client["']/);
    expect(importsDeValor("./dados.ts")).toEqual([]);
    expect(ler("./dados-geo.ts")).toMatch(/from\s+["']topojson-client["']/);
    expect(importsDeValor("./mapa.ts")).toContain("./dados-geo");
  });

  it("loaders de dim ficam fora do index (dados-dim / dim-mapa sob demanda)", () => {
    // Rodada 7: main só tipa MetaDim; o JSON entra via import() dinâmico.
    expect(importsDeValor("./main.ts")).not.toContain("./dados-dim");
    expect(importsDeValor("./main.ts")).not.toContain("./dim-mapa");
    expect(importsDeValor("./main.ts")).not.toContain("./dim");
    expect(ler("./main.ts")).toContain('import("./dados-dim")');
    expect(ler("./main.ts")).toContain('import("./dim-mapa")');
    expect(importsDeValor("./dim-mapa.ts")).toContain("./dados-dim");
    expect(importsDeValor("./dim-mapa.ts")).not.toContain("./dim");
  });

  it("ranking-para-mapa não puxa o catálogo de presets-mapa", () => {
    expect(importsDeValor("./ranking-para-mapa.ts")).not.toContain(
      "./presets-mapa",
    );
    expect(importsDeValor("./ranking-para-mapa.ts")).toContain(
      "./mes-crescimento",
    );
  });

  it("após build, index-*.js fica abaixo do teto e o MapLibre em chunk próprio", () => {
    const assets = join(raiz, "dist", "assets");
    if (!existsSync(assets)) return; // sem build local: invariante coberta no job de build
    const nomes = readdirSync(assets);
    const indexJs = nomes.filter((n) => /^index-.*\.js$/.test(n));
    // App do mapa (`mapa-<hash>.js`), sem `mapa-uf-cartograma-*.js`.
    // O hash do Vite pode incluir hífen (ex.: `mapa-CYD-4j9X.js`).
    const mapaJs = nomes.filter((n) =>
      /^mapa-(?!uf-)[A-Za-z0-9_-]+\.js$/.test(n),
    );
    // Vendor MapLibre (`maplibre-gl-<hash>.js`), sem o worker.
    const maplibreJs = nomes.filter((n) =>
      /^maplibre-gl-(?!worker-)[A-Za-z0-9_-]+\.js$/.test(n),
    );
    expect(indexJs.length).toBeGreaterThanOrEqual(1);
    expect(mapaJs.length).toBeGreaterThanOrEqual(1);
    expect(maplibreJs.length).toBeGreaterThanOrEqual(1);
    for (const nome of indexJs) {
      // Após a rodada 4 o index costuma ficar ~120–140 KiB; margem para regressões leves.
      expect(statSync(join(assets, nome)).size, nome).toBeLessThan(170_000);
    }
    for (const nome of mapaJs) {
      // Só o código da aplicação do mapa — MapLibre vive no vendor.
      expect(statSync(join(assets, nome)).size, nome).toBeLessThan(50_000);
    }
    for (const nome of maplibreJs) {
      // MapLibre isolado e cacheável: chunk grande, mas não no index nem no mapa-*.
      expect(statSync(join(assets, nome)).size, nome).toBeGreaterThan(500_000);
    }
  });
});

describe("chunk inicial sem a ajuda dos atalhos, regiao-estado.ts e os resumos das páginas", () => {
  it("atalhos.ts só carrega atalhos-teclado.ts sob demanda via acessibilidade", () => {
    const fonte = ler("./atalhos.ts");
    const a11y = ler("./acessibilidade.ts");
    expect(importsDeValor("./atalhos.ts")).not.toContain("./atalhos-teclado");
    expect(importsDeValor("./atalhos.ts")).not.toContain("./atalhos-ajuda");
    expect(importsDeValor("./atalhos.ts")).toContain("./acessibilidade");
    expect(fonte).not.toMatch(/export[^;]*from\s+"\.\/atalhos-teclado"/);
    expect(fonte).toContain("carregarAjudaAtalhosTeclado");
    expect(fonte).not.toContain("LINHAS_AJUDA");
    expect(a11y).toContain('import("./atalhos-teclado")');
    expect(importsDeValor("./atalhos-teclado.ts")).toEqual([]);
    expect(ler("./atalhos-teclado.ts")).toContain(
      'import "./atalhos-teclado.css"',
    );
  });

  it("atalhos.ts só carrega busca-global.ts por import() dinâmico", () => {
    const fonte = ler("./atalhos.ts");
    expect(importsDeValor("./atalhos.ts")).not.toContain("./busca-global");
    expect(importsDeValor("./atalhos.ts")).not.toContain(
      "./busca-global-motor",
    );
    expect(fonte).toContain('import("./busca-global")');
    expect(fonte).not.toContain("markupBuscaGlobal");
    expect(importsDeValor("./busca-global.ts")).toContain(
      "./busca-global-motor",
    );
    expect(importsDeValor("./main.ts")).not.toContain("./busca-global");
    expect(importsDeValor("./main.ts")).not.toContain("./busca-global-motor");
  });

  it("atalhos-teclado / atalhos-ajuda montam a mesma janela de ajuda", () => {
    const html = ajuda.markupAjudaAtalhos();
    expect(html).toContain('aria-labelledby="atalhos-ajuda-titulo"');
    expect(html).toContain("<kbd>?</kbd>");
    expect(html).toContain("<kbd>Ctrl</kbd>");
    expect(html).toContain("<kbd>K</kbd>");
    expect(html).toContain("Abrir a busca global");
    expect(html).toContain("Ir para Sobre");
    expect(html).toContain("Navegar pontos nos gráficos interativos");
  });

  it("módulos do mapa usam só regiao-estado-base", () => {
    for (const arquivo of [
      "./foco-mapa.ts",
      "./busca.ts",
      "./favoritos.ts",
      "./comparar.ts",
      "./comparar-capital.ts",
      "./ranking-municipios-estado.ts",
    ]) {
      const imports = importsDeValor(arquivo);
      expect(imports, arquivo).not.toContain("./regiao-estado");
      expect(imports, arquivo).toContain("./regiao-estado-base");
    }
    expect(importsDeValor("./regiao-estado-base.ts")).toEqual([]);
  });

  it("regiao-estado.ts reexporta os mesmos valores do módulo leve", () => {
    expect(regiaoEstado.REGIOES).toBe(regiaoBase.REGIOES);
    expect(regiaoEstado.CAPITAIS).toBe(regiaoBase.CAPITAIS);
    expect(regiaoEstado.regiaoPorSlug).toBe(regiaoBase.regiaoPorSlug);
    expect(regiaoEstado.regiaoDaUf).toBe(regiaoBase.regiaoDaUf);
    expect(regiaoBase.regiaoPorSlug("SUL")?.nome).toBe("Sul");
    expect(regiaoBase.regiaoDaUf("sp")?.slug).toBe("sudeste");
    expect(regiaoBase.CAPITAIS.SP).toBe("3550308");
  });

  it("copiar-resumo.ts não traz os resumos das páginas lazy", () => {
    const fonte = ler("./copiar-resumo.ts");
    expect(importsDeValor("./copiar-resumo.ts")).not.toContain(
      "./copiar-resumo-paginas",
    );
    expect(fonte).not.toMatch(/from\s+"\.\/copiar-resumo-paginas"/);
    for (const nome of [
      "resumoTextoBrasil",
      "resumoTextoTerritorio",
      "resumoTextoMunicipio",
      "resumoTextoMarca",
      "resumoTextoModelo",
      "resumoTextoExclusivos",
      "resumoTextoComparacaoTerritorial",
      "resumoTextoComparacaoFrota",
      "resumoTextoRanking",
    ]) {
      expect(fonte, nome).not.toContain(nome);
      expect(typeof (paginas as Record<string, unknown>)[nome], nome).toBe(
        "function",
      );
    }
    expect(fonte).toContain("export function resumoTextoSelecaoMapa");
    expect(fonte).toContain("export function gerarResumoFavoritas");
  });

  it("as páginas lazy importam os resumos de copiar-resumo-paginas", () => {
    for (const arquivo of [
      "./pagina-brasil.ts",
      "./pagina-regiao-estado.ts",
      "./municipio.ts",
      "./pagina-mm.ts",
      "./pagina-exclusivos.ts",
      "./pagina-comparar.ts",
      "./pagina-comparar-estados.ts",
      "./pagina-comparar-regioes.ts",
      "./pagina-comparar-mm.ts",
      "./pagina-ranking.ts",
      "./pagina-ranking-municipios.ts",
      "./pagina-ranking-estados.ts",
      "./ranking-mm-vista.ts",
    ]) {
      expect(importsDeValor(arquivo), arquivo).toContain(
        "./copiar-resumo-paginas",
      );
    }
    expect(
      paginas.resumoTextoBrasil({
        mes: "2026-10",
        total: 1000,
        municipios: 5570,
        url: "https://exemplo/#/brasil",
      }),
    ).toContain("1.000 veículos");
  });
});
