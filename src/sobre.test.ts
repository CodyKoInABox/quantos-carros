import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { lerRota, HASH_SOBRE } from "./rotas";
import {
  ARIA_BREADCRUMB_SOBRE,
  descGuiaMapaSobre,
  GUIA_POR_ONDE_COMECAR,
  HASH_DUELO_SOBRE,
  HASH_INICIO_SOBRE,
  htmlBreadcrumbSobre,
  htmlSobre,
  rotulosEletricos,
} from "./pagina-sobre";
import type { Dados } from "./dados";
import { formatarInteiro } from "./format";
import { tituloMunicipio, tituloPagina, TITULO_MAPA } from "./titulos";
import { botaoCopiarLink, copiarTexto, TEXTO_COPIADO } from "./copiar-link";

const ler = (p: string) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  );

(globalThis as { window?: unknown }).window ??= {
  location: { pathname: "/quantos-carros/", search: "" },
};

const meta = ler("meta.json");
const municipios = ler("municipios.json");
const totalMunicipios = Object.keys(municipios).length;
const totalMunicipiosFmt = formatarInteiro(totalMunicipios);
const dados = { meta, municipios } as unknown as Dados;
const metas = {
  historico: ler("historico/meta.json"),
  mm: ler("mm/indice.json"),
  dim: ler("dim/meta.json"),
};

describe("rota #/sobre", () => {
  it("reconhece #/sobre com ou sem barra", () => {
    expect(lerRota("#/sobre")).toEqual({ pagina: "sobre" });
    expect(lerRota("#/sobre/")).toEqual({ pagina: "sobre" });
    expect(lerRota("#/SOBRE")).toEqual({ pagina: "sobre" });
    expect(HASH_SOBRE).toBe("#/sobre");
  });

  it("não confunde com outras rotas", () => {
    expect(lerRota("#/sobre/x")).toEqual({ pagina: "mapa" });
    expect(lerRota("#/brasil")).toEqual({ pagina: "brasil" });
  });
});

describe("breadcrumb Início › Sobre", () => {
  it("emite Início › Sobre com aria-label e aria-current", () => {
    const bc = htmlBreadcrumbSobre();
    expect(bc).toContain('aria-label="' + ARIA_BREADCRUMB_SOBRE + '"');
    expect(bc).toContain('aria-label="Você está em"');
    expect(bc).toContain("data-sobre-breadcrumb");
    expect(bc).toContain(`href="${HASH_INICIO_SOBRE}"`);
    expect(bc).toContain(">Início</a>");
    expect(bc).toContain(`href="${HASH_SOBRE}"`);
    expect(bc).toContain('aria-current="page"');
    expect(bc).toContain(">Sobre</a>");
    expect(bc.match(/aria-current="page"/g)?.length).toBe(1);
  });

  it("htmlSobre inclui o breadcrumb no topo", () => {
    const html = htmlSobre(dados, metas, totalMunicipios);
    expect(html).toContain(htmlBreadcrumbSobre());
    expect(html.indexOf("data-sobre-breadcrumb")).toBeLessThan(
      html.indexOf("sobre-ui-titulo"),
    );
  });
});

describe("página sobre", () => {
  const html = htmlSobre(dados, metas, totalMunicipios);

  it("mostra as datas lidas dos metadados", () => {
    expect(html).toContain("outubro de 2026");
    expect(html).toContain("dezembro de 2013");
    expect(html).toContain("23/11/2026");
    expect(html).toContain("estimativa da população 2026");
  });

  it("explica as fontes e as particularidades", () => {
    for (const t of [
      "SENATRAN",
      "RENAVAM",
      "IBGE",
      "Wikimedia Commons",
      "Boa Esperança do Norte",
      "Ibitiúva",
      "Pitangueiras",
      "sem município informado",
      "Locadoras",
      "Elétricos e híbridos",
      "GPL-3.0",
      "https://github.com/CodyKoInABox/quantos-carros",
      totalMunicipiosFmt,
    ])
      expect(html).toContain(t);
    expect(html).toContain("data-copiar-link");
  });

  it("não expõe nomes de arquivo .json nem caminhos public/data/ no HTML", () => {
    expect(html).not.toMatch(/\.json/i);
    expect(html).not.toContain("public/data/");
    expect(html).toContain("base principal de frota municipal");
    expect(html).toContain("base de características da frota");
    expect(html).toContain("índice de marcas e modelos");
  });

  it("alinha a contagem de municípios do KPI e do cartão do mapa", () => {
    expect(totalMunicipios).toBe(5571);
    expect(totalMunicipiosFmt).toBe("5.571");
    expect(html).toContain(
      `<span class="sobre-ui-metrica-valor">${totalMunicipiosFmt}</span>`,
    );
    expect(html).toContain("municípios cobertos");
    expect(html).toContain(descGuiaMapaSobre(totalMunicipios));
    expect(html).toContain(`Explore ${totalMunicipiosFmt} municípios`);
    expect(html).not.toContain("5.570 municípios");
  });

  it("tem guia Por onde começar e atalhos para as áreas principais", () => {
    expect(html).toContain("Por onde começar");
    expect(html).toContain('aria-label="Por onde começar"');
    expect(html).toContain("Mapa interativo");
    expect(html).toContain(`Explore ${totalMunicipiosFmt} municípios`);
    expect(html).toContain("Carros e motos exclusivos");
    expect(html).toContain("Comparar e Duelo");
    expect(html).toContain("Favoritos");
    expect(html).toContain('href="#/favoritos"');
    expect(html).toContain(`href="${HASH_DUELO_SOBRE}"`);
    expect(html).toContain('href="#/destaques"');
    expect(html).toContain('href="#/ranking"');
    expect(html).toContain('href="#/ranking/municipios"');
    expect(html).toContain('href="#/ranking/estados"');
    expect(html).toContain('href="#/comparar"');
    expect(html).toContain('href="#/comparar/estados"');
    expect(html).toContain('href="#/comparar/regioes"');
    expect(html).toContain('href="#/brasil"');
    expect(html).toContain('href="#/exclusivos"');
    expect(html).toContain('href="#/pesquisa"');
    expect(html).toContain(">página de pesquisa</a>");
    const buscaGlobal = /sobre-atalho-teclado[\s\S]*?<\/li>/.exec(html)?.[0];
    expect(buscaGlobal).toBeTruthy();
    expect(buscaGlobal).not.toMatch(/>#\/pesquisa</);
    expect(html).toContain("Exclusivos");
    expect(html).toContain("Pesquisa avançada");
    expect(html).toContain("Busca global");
    expect(html).toContain("<kbd>Ctrl</kbd>+<kbd>K</kbd>");
    expect(html).toContain("perguntas em português");
    expect(html).toContain("evolução histórica");
    expect(html).toContain("sobre-atalhos");
    expect(html).toContain('data-sobre-secao="sobre-explorar"');
    expect(html).toContain("Favoritas");
    expect(html).toContain("Imprimir / PDF");
    expect(html).toContain("data-imprimir");
    expect(html).toContain("<kbd>?</kbd>");
    expect(html).toContain("<kbd>a</kbd>");
    expect(html).toContain("cidade aleatória no mapa");
    expect(html).toContain("<kbd>t</kbd>");
    expect(html).toContain("<kbd>l</kbd>");
    expect(html).toContain("<kbd>r</kbd>");
    expect(html).toContain("<kbd>c</kbd>");
    expect(html).toContain("<kbd>p</kbd>");
    expect(html).toContain("<kbd>g</kbd>");
    expect(html).toContain("<kbd>x</kbd>");
    expect(html).toContain("<kbd>v</kbd>");
  });

  it("usa divulgação progressiva com details e hero de cobertura", () => {
    expect(html).toContain(
      'class="sobre-ui sobre-moderno sobre-pagina sobre-a11y-ux sobre-leitura"',
    );
    expect(html).toContain("sobre-ui-metricas");
    expect(html).toContain("municípios cobertos");
    expect(html).toContain("mês de referência");
    expect(html).toContain("série histórica");
    expect(html).toContain("sobre-fontes-grade");
    expect(html).toContain("sobre-fonte-card");
    expect(html).toContain('class="sobre-ui-detalhe"');
    expect(html).toContain("Dicionário de fontes oficiais");
    expect(html).toContain("Detalhes das funcionalidades");
    expect(html).toContain("Limitações e particularidades");
    // Detalhes extensos ficam dentro de <details>, não abertos por padrão.
    expect(html).toMatch(
      /<details class="sobre-ui-detalhe">[\s\S]*Detalhes das funcionalidades/,
    );
    expect(html).not.toMatch(/<details class="sobre-ui-detalhe" open/);
  });

  it("cartões do guia apontam para rotas válidas do roteador", () => {
    const paginaEsperada: Record<string, string> = {
      "#/": "mapa",
      "#/pesquisa": "pesquisa",
      "#/exclusivos": "exclusivos",
      "#/comparar": "comparar",
      [HASH_DUELO_SOBRE]: "comparar",
      "#/ranking/estados": "ranking-estados",
      "#/favoritos": "favoritos",
    };
    expect(GUIA_POR_ONDE_COMECAR).toHaveLength(6);
    for (const cartao of GUIA_POR_ONDE_COMECAR) {
      const rotas = [cartao.href, ...(cartao.rotasExtras ?? [])];
      for (const href of rotas) {
        expect(paginaEsperada[href], href).toBeDefined();
        expect(lerRota(href).pagina).toBe(paginaEsperada[href]);
      }
      expect(html).toContain(`href="${cartao.href}"`);
      expect(html).toContain(cartao.titulo);
      const desc =
        cartao.href === "#/" ? descGuiaMapaSobre(totalMunicipios) : cartao.desc;
      expect(html).toContain(desc);
    }
    expect(HASH_DUELO_SOBRE).toBe("#/comparar/modelos");
    expect(lerRota("#/duelo").pagina).toBe("mapa");
  });

  it("mantém a nota metodológica SENATRAN/IBGE, privacidade e GPL-3.0", () => {
    expect(html).toContain("SENATRAN");
    expect(html).toContain("IBGE");
    expect(html).toContain("Planilhas separadas (sem cruzamento individual)");
    expect(html).toContain("sem cruzar dimensões diferentes entre si");
    expect(html).toContain("100% no navegador");
    expect(html).toContain("sem rastreadores");
    expect(html).toContain("GPL-3.0");
  });

  it("explica planilhas separadas da SENATRAN e metadados reais", () => {
    expect(html).toContain("Planilhas separadas (sem cruzamento individual)");
    expect(html).toContain("base principal de frota municipal");
    expect(html).toContain("base de características da frota");
    expect(html).toContain("índice de marcas e modelos");
    expect(html).toContain("sem cruzar dimensões diferentes entre si");
    expect(html).toContain("perfil local SENATRAN");
    expect(html).toContain("cartograma de 27 UFs");
    expect(html).toContain("filtros sincronizados na URL");
  });

  it("documenta rotas principais e o gerador de SEO estático", () => {
    expect(html).toContain("Rotas principais:");
    expect(html).toContain("#/ranking*");
    expect(html).toContain("#/comparar*");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain("Motos exclusivas");
    expect(html).toContain("sempre separados");
    expect(html).toContain("#/brasil/&lt;tema&gt;");
    expect(html).toContain("#/regiao/&lt;slug&gt;/&lt;tema&gt;");
    expect(html).toContain("#/estado/&lt;UF&gt;/&lt;tema&gt;");
    expect(html).toContain("#/municipio/&lt;codigo&gt;/&lt;tema&gt;");
    expect(html).toContain("historico");
    expect(html).toContain("evolução histórica");
    expect(html).toContain("Ctrl+K e Home");
    expect(html).toContain("páginas SEO estáticas");
    expect(html).toContain("Páginas estáticas de SEO");
    expect(html).toContain("scripts/gerar-seo-estatico.mjs");
    expect(html).toContain("/brasil/*");
    expect(html).toContain("/regiao/*");
    expect(html).toContain("/estado/&lt;uf&gt;/*");
    expect(html).toContain("35");
    expect(html).toContain("189");
    expect(html).toContain("temáticas regionais");
    expect(html).toContain("temáticas estaduais");
    expect(html).toContain("/brasil/historico/");
    expect(html).toContain("/regiao/&lt;slug&gt;/historico/");
    expect(html).toContain("/estado/&lt;uf&gt;/historico/");
    expect(html).toContain("/cidade/*");
    expect(html).toContain("/marca/*");
    expect(html).toContain("/modelo/*");
    expect(html).toContain("/exclusivos/{carros,motos}/*");
    expect(html).toContain("/rankings/*");
    expect(html).toContain("/marcas/");
    expect(html).toContain("/modelos/");
    expect(html).toContain("/pesquisa/");
    expect(html).toContain("/comparar/");
    expect(html).toContain("/mapa-do-site/");
    expect(html).toContain(
      "índice navegável das seções, regiões, estados e temas",
    );
    expect(html).toContain("comparar sp e rj");
    expect(html).toContain("comparar campinas e curitiba");
    expect(html).toContain("norte vs nordeste");
    expect(html).toContain("ferrari vs porsche");
    expect(html).toContain("toyota x honda");
    expect(html).toContain("cidades com mais carros por habitante");
    expect(html).toContain("estados com mais carros");
    expect(html).toContain("marcas mais populares");

    const readme = readFileSync(
      new URL("../README.md", import.meta.url),
      "utf8",
    );
    expect(readme).toContain("## Páginas estáticas de SEO");
    expect(readme).toContain("scripts/gerar-seo-estatico.mjs");
    expect(readme).toContain("/brasil/");
    expect(readme).toContain("/regiao/<slug>/");
    expect(readme).toContain("/estado/<uf>/");
    expect(readme).toContain(
      "/regiao/<slug>/{marcas,modelos,combustivel,cores,ano-fabricacao,tipos-de-veiculos,historico}/",
    );
    expect(readme).toContain(
      "/estado/<uf>/{marcas,modelos,combustivel,cores,ano-fabricacao,tipos-de-veiculos,historico}/",
    );
    expect(readme).toContain("**35** temáticas");
    expect(readme).toContain("**189** temáticas");
    expect(readme).toContain("3.423 URLs");
    expect(readme).toContain("/brasil/historico/");
    expect(readme).toContain("/regiao/<slug>/historico/");
    expect(readme).toContain("/estado/<uf>/historico/");
    expect(readme).toContain("#/brasil/<tema>");
    expect(readme).toContain("#/regiao/<slug>/<tema>");
    expect(readme).toContain("#/estado/<UF>/<tema>");
    expect(readme).toContain("#/municipio/<code>-<slug>/<tema>");
    expect(readme).toContain("`historico`");
    expect(readme).toContain("`exclusivos`");
    expect(readme).toContain("Ctrl+K` / `⌘K` e Home");
    expect(readme).toContain("evolução histórica");
    expect(readme).toContain('"comparar sp e rj"');
    expect(readme).toContain('"comparar campinas e curitiba"');
    expect(readme).toContain('"norte vs nordeste"');
    expect(readme).toContain('"ferrari vs porsche"');
    expect(readme).toContain('"toyota x honda"');
    expect(readme).toContain('"cidades com mais carros por habitante"');
    expect(readme).toContain('"estados com mais carros"');
    expect(readme).toContain('"marcas mais populares"');
    expect(readme).toContain("chunk separado");
    expect(readme).toContain("/cidade/<slug>/");
    expect(readme).toContain("/exclusivos/carros/");
    expect(readme).toContain("/exclusivos/motos/");
    expect(readme).toContain("/rankings/");
    expect(readme).toContain("/marcas/");
    expect(readme).toContain("/modelos/");
    expect(readme).toContain("/pesquisa/");
    expect(readme).toContain("/comparar/");
    expect(readme).toContain("/mapa-do-site/");
    expect(readme).toContain(
      "índice navegável das seções, regiões, estados e temas",
    );
    expect(readme).toContain("outubro de 2026");
    expect(readme).toContain(
      "**Carros exclusivos** e **Motos exclusivas** sempre separados",
    );
    expect(readme).toContain("**Regiões** (`#/regiao/<slug>`");
    expect(readme).toContain("**Estados** (`#/estado/<UF>`");
    expect(readme).toContain("**Municípios** (`#/municipio/<codigo>-<slug>`");
    expect(readme).toContain("**Rankings** (`#/ranking*`)");
    expect(readme).toContain("**Comparativos** (`#/comparar*`)");
  });

  it("documenta Pesquisa avançada (NL, chips, cartograma, Ver no mapa) e UX recente (#524–#545)", () => {
    expect(html).toContain("linguagem natural em português");
    expect(html).toContain("autocomplete e chips removíveis");
    expect(html).toContain("compara 2 locais");
    expect(html).toContain("cartograma das 27 UFs");
    expect(html).toContain("Ver no mapa");
    expect(html).toContain("totais oficiais publicados pela SENATRAN");
    expect(html).not.toContain("sem cruzamentos inventados");
    expect(html).toContain("barra de navegação inferior fixa");
    expect(html).toContain("cartão rápido");
    expect(html).toContain("Web Share API");
    expect(html).toContain("Tentar novamente");
    expect(html).toContain("amostras reais de cor");
    expect(html).toContain("resumo de idade da frota");
    expect(html).toContain("mini-barras proporcionais");
    expect(html).toContain("manifest.webmanifest");
    expect(html).toContain("favoritos salvos no navegador (até 20 itens)");
    expect(html).not.toContain("até 20 em qc-favoritos");
    // Acorde g inclui pesquisa (g p) e exclusivos (g x).
    expect(html).toContain(
      "exclusivos com <kbd>g</kbd> <kbd>x</kbd>, pesquisa com <kbd>g</kbd> <kbd>p</kbd>, sobre)",
    );
    expect(html).toContain("<kbd>g</kbd> <kbd>p</kbd> Pesquisa");

    const readme = readFileSync(
      new URL("../README.md", import.meta.url),
      "utf8",
    );
    expect(readme).toContain("linguagem natural em PT-BR");
    expect(readme).toContain("cartograma das 27 UFs");
    expect(readme).toContain("barra de navegação\n  inferior fixa");
    expect(readme).toContain("**cartão\n  rápido**");
    expect(readme).toContain("até 20 **Favoritos** tipados");
    expect(readme).toContain("Tentar novamente");
    expect(readme).toContain("Web Share API");
    expect(readme).not.toContain("até 12 **Favoritas**");
  });

  it("menciona cartões PNG compartilháveis e Copiar imagem", () => {
    expect(html).toContain("cartão PNG 1200×630 em 2×");
    expect(html).toContain("tema claro/escuro");
    expect(html).toContain("marca, modelo, destaques e exclusivos");
    expect(html).toContain(
      "rankings (municípios, estados e marcas/modelos, com top 5 do recorte)",
    );
    expect(html).toContain("5 abas do Comparador");
    expect(html).toContain("Copiar imagem");
    expect(html).toContain("fallback para download");
  });

  it("menciona presets, % da frota, motos-pct, filtros e composição", () => {
    expect(html).toContain("presets rápidos");
    expect(html).toContain("Motos (% da frota)");
    expect(html).toContain("Caminhonetes (% da frota)");
    expect(html).toContain("Caminhões (% da frota)");
    expect(html).toContain("Ônibus (% da frota)");
    expect(html).toContain("% da frota por tipo");
    expect(html).toContain("resumo da frota");
    expect(html).toContain("% de motocicletas na frota");
    expect(html).toContain("porte");
    expect(html).toContain("Só favoritas");
    expect(html).toContain("Composição da frota");
    expect(html).toContain("cinco grupos");
  });

  it("menciona filtro por tipo nos rankings, links da distribuição e recorte em destaques", () => {
    expect(html).toContain("Tipo de veículo");
    expect(html).toContain("Ver no mapa");
    expect(html).toContain("Distribuição por tipo de veículo");
    expect(html).toContain("Ranking de municípios já filtrado");
    expect(html).toContain(
      "nos comparadores de cidades, estados e regiões, cada tipo abre o ranking filtrado",
    );
    expect(html).toContain("filtrar por região ou UF");
    expect(html).toContain("Marcas líderes");
    expect(html).toContain("Modelos líderes");
    expect(html).toContain(
      "Ver ranking de modelos abre direto na aba de modelos",
    );
    expect(html).toContain("chips rápidos de região");
    expect(html).toContain(
      "Brasil, Norte, Nordeste, Centro-Oeste, Sudeste, Sul",
    );
    expect(html).toContain("chips de filtro por tema");
    expect(html).toContain("faixa de resumo do recorte");
    expect(html).toContain(
      "link para a página do estado ou da região quando filtrado",
    );
  });

  it("menciona Exclusivos (#/exclusivos) e o atalho g x", () => {
    expect(html).toContain("#/exclusivos");
    expect(html).toContain("Exclusivos");
    expect(html).toContain("marcas exclusivas e superesportivos");
    expect(html).toContain("Só raridades");
    expect(html).toContain("comparativos prontos por tipo em 1 clique");
    expect(html).toContain("<kbd>g</kbd> <kbd>x</kbd>");
  });

  it("menciona Onde estão no Brasil?, selo em marca/modelo e Marcas exclusivas na hierarquia e nos comparadores", () => {
    expect(html).toContain("Onde estão no Brasil?");
    expect(html).toContain("por 100 mil hab.");
    expect(html).toContain("tabela de cidades ordenável");
    expect(html).toContain("tabela de estados ordenável");
    expect(html).toContain("selo clicável de categoria");
    expect(html).toContain("Raridade no Brasil");
    expect(html).toContain("Outras marcas da categoria");
    expect(html).toContain("Comparar com concorrentes");
    expect(html).toContain(
      "seções Carros exclusivos e Motos exclusivas aparecem em #/brasil, região, estado e município",
    );
    expect(html).toContain(
      "Nos comparadores de cidades, estados e regiões, as tabelas lado a lado Carros exclusivos e Motos exclusivas",
    );
  });

  it("menciona Composição por categoria, busca de exclusivos, cartão em destaques, Só exclusivas e selo no comparador MM", () => {
    expect(html).toContain("Por categoria");
    expect(html).toContain("Por país de origem");
    expect(html).toContain(
      "clique no segmento ou na legenda filtra via ?cat= ou ?pais=",
    );
    expect(html).toContain(
      "Marcas exclusivas, suas categorias (exclusivos, superesportivos, alto luxo, luxo, raridades)",
    );
    expect(html).toContain(
      "cartões Carros exclusivos e Motos exclusivas (top 5 de cada grupo",
    );
    expect(html).toContain("Só carros exclusivos / Só motos exclusivas");
    expect(html).toContain("?exclusivas=1 para carros");
    expect(html).toContain(
      "refletido em resumo, CSV, cartão PNG e Comparar top 2/3, sem misturar os dois",
    );
    expect(html).toContain("#/comparar/marcas e #/comparar/modelos");
    expect(html).toContain("país de origem");
    expect(html).toContain("Ferrari × Lamborghini × Porsche");
    expect(html).toContain("Porsche 911 × Ferrari 458");
    expect(html).toContain("botões Sortear duelo e Inverter ordem");
    expect(html).toContain(
      "em #/comparar, #/comparar/estados e #/comparar/regioes, botões Sortear comparação e Inverter ordem",
    );
    expect(html).toContain(
      "em #/comparar/regioes, até 5 regiões simultâneas, atalho Todas as 5 regiões e atalho Comparar estados líderes (com ≥ 2 UFs líderes distintas)",
    );
    expect(html).toContain(
      "em modelos nunca sorteia &quot;Sem modelo informado&quot;",
    );
  });

  it("menciona filtros UF/favoritas em marca/modelo, Só exclusivas no município, país e top 25/CSV em exclusivos", () => {
    expect(html).toContain(
      "na lista completa de cidades (Ver todas as N cidades), filtro instantâneo por cidade/UF (type=&quot;search&quot;, insensível a acentos, contagem ao vivo e Limpar filtro; ?q= via replaceState, preservando ?com_modelo=1), ordenação clicável nos cabeçalhos (com Cidade aleatória, Sortear duelo, Comparar top 3 cidades / Comparar top 2 cidades e Baixar CSV na ordem ativa — slug da busca no arquivo; botão desabilitado com 0 linhas —, respeitando ?com_modelo=1; ?ord= na URL), estrela compacta (soIcone) ao lado de cada município, filtros Estado (UF) e Só favoritas",
    );
    expect(html).toContain("Ver todas as marcas e Ver todos os modelos");
    expect(html).toContain(
      "filtro Exclusivas (Carros exclusivos / Motos exclusivas)",
    );
    expect(html).toContain("País de origem (?pais=");
    expect(html).toContain(
      "refletido em resumo, CSV, cartão PNG, Comparar top 3 e Onde estão no Brasil?",
    );
    expect(html).toContain("expansão para top 25 cidades / todos os estados");
    expect(html).toContain(
      "Comparar top 3 cidades / Comparar top 2 cidades e Baixar CSV (cidades) na ordem ativa",
    );
    expect(html).toContain("Baixar CSV (cidades)");
  });

  it("menciona Outros estados da região e Outras regiões do Brasil com atalhos de comparação", () => {
    expect(html).toContain("Outros estados da região");
    expect(html).toContain(
      "por porte populacional, com comparação 1×1 e atalho para #/comparar/estados",
    );
    expect(html).toContain("Estados de frota parecida");
    expect(html).toContain("Outras regiões do Brasil");
    expect(html).toContain(
      "chips por frota total e atalho Comparar regiões para #/comparar/regioes",
    );
  });

  it("menciona Estado aleatório, Outro estado e Outra região", () => {
    expect(html).toContain("Estado aleatório (respeitando o filtro ativo)");
    expect(html).toContain("Outro estado");
    expect(html).toContain("Outra região");
  });

  it("menciona Modelo aleatório e Sortear duelo na seção Modelos da marca (#/marca/<slug>)", () => {
    expect(html).toContain(
      "Comparar top 3 (ou 2) modelos, Modelo aleatório e Sortear duelo na seção Modelos da marca (sempre sem &quot;Sem modelo informado&quot;; duelo oculto com menos de 2 modelos válidos",
    );
  });

  it("menciona Sortear duelo no painel Favoritas com ≥ 3 favoritas distintas", () => {
    expect(html).toContain(
      "no painel Favoritas, Sortear duelo (com ≥ 3 favoritas distintas; sorteia duas delas e abre #/comparar?cidades=...)",
    );
  });

  it("menciona Estado aleatório e Sortear duelo nas tabelas de estados (exclusivos, região, marca, modelo, brasil)", () => {
    expect(html).toContain(
      "Estados da região é ordenável com Estado aleatório, Sortear duelo e Comparar top 3 estados",
    );
    expect(html).toContain(
      "Estado aleatório, Sortear duelo, Comparar top 3 estados / Comparar top 3 regiões acompanham a ordenação",
    );
    expect(html).toContain(
      "tabela de estados ordenável pelos cabeçalhos Estado, Veículos, Por 100 mil hab., % do recorte e População, com Estado aleatório, Sortear duelo, Comparar top 3 e Baixar CSV (estados) na ordem ativa",
    );
    expect(html).toContain(
      "Estado aleatório, Sortear duelo e Comparar top 3 estados / Comparar top 2 estados",
    );
  });

  it("menciona Região aleatória e Sortear duelo na seção de regiões de #/brasil", () => {
    expect(html).toContain(
      "Região aleatória, Sortear duelo e Comparar top 3 regiões (pelas 3 maiores em frota)",
    );
  });

  it("menciona Veículos por tipo, Marcas e modelos e Evolução da frota ordenáveis com CSV na ordem ativa", () => {
    expect(html).toContain(
      "as tabelas Veículos por tipo, Marcas e modelos mais comuns e Evolução da frota (números em tabela) são ordenáveis pelos cabeçalhos (com Baixar CSV na ordem ativa; ?ord_marcas= / ?ord_modelos= nas tabelas de marcas/modelos; o gráfico da evolução permanece cronológico)",
    );
  });

  it("menciona tabela de marcas ordenável em #/exclusivos com CSV na ordem ativa", () => {
    expect(html).toContain(
      "tabela de marcas ordenável pelos cabeçalhos (Marca, País, Veículos, % do segmento, Modelos, Raridade; Baixar CSV na ordem ativa)",
    );
  });

  it("menciona Distribuição por tipo e Marcas/modelos ordenáveis em #/regiao e #/estado com CSV na ordem ativa", () => {
    expect(html).toContain(
      "em #/regiao e #/estado, a Distribuição por tipo de veículo e as tabelas Marcas e modelos mais comuns também são ordenáveis pelos cabeçalhos (com Baixar CSV na ordem ativa; ?ord= na URL, preservando ?q=)",
    );
  });

  it("menciona tabelas ordenáveis em #/brasil (Regiões, Tipos, Top marcas e Top modelos) com CSV na ordem ativa", () => {
    expect(html).toContain(
      "em #/brasil, as tabelas Regiões, Tipos, Top marcas e Top modelos são ordenáveis pelos cabeçalhos (com Baixar CSV na ordem ativa; Estados já era; ?ord= na URL, preservando ?q=)",
    );
  });

  it("menciona Por estado/Por região e modelos da marca ordenáveis com CSV na ordem ativa", () => {
    expect(html).toContain(
      "as tabelas Por estado e Por região são ordenáveis pelos cabeçalhos (com Baixar CSV na ordem ativa; ?ord= na URL, preservando ?q= e ?com_modelo=1; o seletor Ordenar por continua para métricas avançadas)",
    );
    expect(html).toContain(
      "a tabela de modelos é ordenável pelos cabeçalhos (com Baixar CSV na ordem ativa; ?ord=)",
    );
  });

  it("menciona Sortear duelo / Sortear comparação e Inverter ordem nos 5 comparadores", () => {
    expect(html).toContain(
      "em #/comparar, #/comparar/estados e #/comparar/regioes, botões Sortear comparação e Inverter ordem (preservando parâmetros de URL)",
    );
    expect(html).toContain(
      "em #/comparar/regioes, até 5 regiões simultâneas, atalho Todas as 5 regiões e atalho Comparar estados líderes (com ≥ 2 UFs líderes distintas)",
    );
    expect(html).toContain(
      "botões Sortear duelo e Inverter ordem (2 marcas ou 2 modelos distintos do dataset, preferindo frota relevante; em marcas preserva ?com_modelo=1 e os demais parâmetros da URL; em modelos nunca sorteia &quot;Sem modelo informado&quot;)",
    );
    expect(html).toContain("destaque visual do líder por linha");
    expect(html).toContain("destaque do líder por linha");
  });

  it("menciona links contextuais de escalonamento entre abas do Comparador", () => {
    expect(html).toContain(
      "em #/comparar, atalho contextual Comparar os estados (com ≥ 2 UFs distintas)",
    );
    expect(html).toContain(
      "em #/comparar/estados, atalho Comparar as regiões (com ≥ 2 regiões distintas) e atalho Comparar as capitais (com ≥ 2 capitais resolvidas)",
    );
    expect(html).toContain(
      "em #/comparar/regioes, até 5 regiões simultâneas, atalho Todas as 5 regiões e atalho Comparar estados líderes (com ≥ 2 UFs líderes distintas)",
    );
    expect(html).toContain(
      "em #/comparar/modelos, atalho Comparar as marcas (preservando ?com_modelo=1)",
    );
    expect(html).toContain(
      "em #/comparar/marcas, atalho Comparar modelos líderes (sempre sem &quot;Sem modelo informado&quot;, preservando ?com_modelo=1)",
    );
  });

  it("menciona skip link Ir para o conteúdo principal sem alterar o hash SPA", () => {
    expect(html).toContain("Ir para o conteúdo principal");
    expect(html).toContain("foca #conteudo-principal sem alterar o hash SPA");
  });

  it("menciona botão flutuante Voltar ao topo (scrollY > 400px, prefers-reduced-motion, print)", () => {
    expect(html).toContain("Voltar ao topo");
    expect(html).toContain("scrollY &gt; 400px");
    expect(html).toContain("prefers-reduced-motion");
    expect(html).toContain("oculto na impressão");
  });

  it("menciona Baixar CSV completo em Destaques com Carros e Motos exclusivos separados", () => {
    expect(html).toContain(
      "Baixar CSV completo do recorte (todas as seções não vazias, mantendo Carros exclusivos e Motos exclusivas separados; respeita ?tema= e a busca)",
    );
  });

  it("menciona Marcas de porte parecido, Outros modelos da marca e origem clicável para ?pais=", () => {
    expect(html).toContain("Marcas de porte parecido");
    expect(html).toContain("Comparar com marcas vizinhas");
    expect(html).toContain("link para #/ranking");
    expect(html).toContain("Outros modelos da marca");
    expect(html).toContain("Comparar modelos da marca");
    expect(html).toContain("link para #/marca/");
    expect(html).toContain("Modelos de porte parecido");
    expect(html).toContain(
      "outras marcas, ignorando &quot;Sem modelo informado&quot;",
    );
    expect(html).toContain("origem clicável para #/exclusivos?pais=");
    expect(html).toContain("país de origem (clicável para #/exclusivos?pais=");
    expect(html).toContain("também nos cartões de #/exclusivos");
  });

  it("menciona Surpreenda-me, Município aleatório, Outro município, Cidade aleatória e Frota parecida no estado", () => {
    expect(html).toContain("barra Surpreenda-me");
    expect(html).toContain("Cidade aleatória, Carro exclusivo aleatório");
    expect(html).toContain(
      "Município aleatório (omitido em UFs com 1 município",
    );
    expect(html).toContain("Outro município");
    expect(html).toContain("botão Cidade aleatória");
    expect(html).toContain("Frota parecida no estado");
    expect(html).toContain("Comparar com semelhantes");
  });

  it("menciona Comparar com a capital na página do município e no painel do mapa", () => {
    expect(html).toContain("Comparar com &lt;Capital&gt;");
    expect(html).toContain("omitido na própria capital");
    expect(html).toContain("também no painel do mapa");
  });

  it("menciona Por região nas páginas de marca e modelo com ordenação e ?com_modelo=1", () => {
    expect(html).toContain(
      "Por região lista as 5 macrorregiões (total, %, por 100 mil hab., respeitando ?com_modelo=1)",
    );
    expect(html).toContain(
      "Estado aleatório, Sortear duelo, Comparar top 3 estados / Comparar top 3 regiões acompanham a ordenação",
    );
  });

  it("menciona Modelo aleatório / Marca aleatória no ranking e Outra marca / Outro modelo nas páginas", () => {
    expect(html).toContain(
      "Marca aleatória (aba marcas) / Modelo aleatório (aba modelos; sempre exclui &quot;Sem modelo informado&quot;)",
    );
    expect(html).toContain(
      "Sortear duelo (2 itens distintos do recorte; em modelos nunca inclui &quot;Sem modelo informado&quot;)",
    );
    expect(html).toContain("Outra marca");
    expect(html).toContain(
      "Outro modelo (sempre sem &quot;Sem modelo informado&quot;)",
    );
  });

  it("menciona Cidade aleatória e Sortear duelo nos rankings de municípios e estados", () => {
    expect(html).toContain(
      "Cidade aleatória e Sortear duelo no ranking de municípios",
    );
    expect(html).toContain("Estado aleatório (respeitando o filtro ativo)");
    expect(html).toContain("Sortear duelo e filtro instantâneo por estado/UF");
  });

  it("menciona cartões nacionais de marcas/modelos em destaques (mais nova, antiga, importados, espalhados)", () => {
    expect(html).toContain(
      "cartões de Marcas e Modelos com frota mais nova, mais antiga, mais importados e mais espalhados no Brasil",
    );
  });

  it("menciona Baixar CSV nas tabelas principais de #/brasil", () => {
    expect(html).toContain(
      "Baixar CSV nas tabelas principais (regiões, estados, tipos, marcas e modelos; na tabela de estados, slug da busca ?q= no arquivo e botão desabilitado com 0 linhas)",
    );
  });

  it("menciona Comparar top 3 regiões / estados em #/brasil com Região/Estado aleatório e Sortear duelo", () => {
    expect(html).toContain(
      "Na página do Brasil, Região aleatória, Sortear duelo e Comparar top 3 regiões (pelas 3 maiores em frota), Estado aleatório, Sortear duelo e Comparar top 3 estados / Comparar top 2 estados",
    );
  });

  it("menciona países na busca do topo e Modelos mais comuns neste recorte em exclusivos", () => {
    expect(html).toContain("países de origem (?pais=");
    expect(html).toContain(
      "aliases como italianos, britânicos, alemães, americanos, chineses, franceses, holanda, brasileiros, japoneses e coreanos",
    );
    expect(html).toContain("Modelos mais comuns neste recorte");
    expect(html).toContain("top 10 das marcas filtradas");
    expect(html).toContain("miniaturas alinhadas");
    expect(html).toContain("Comparar top 3 modelos");
    expect(html).toContain("expansão para top 25");
    expect(html).toContain("Baixar CSV (modelos) na ordem ativa");
  });

  it("menciona Sortear carro/moto exclusivo, Sortear duelo, Outra marca exclusiva e curadoria ampliada (50 marcas · abas carros/motos)", () => {
    expect(html).toContain(
      "Sortear carro exclusivo / Sortear moto exclusiva (respeitando a aba e o filtro ativo; sempre exclui &quot;Sem modelo informado&quot;; desabilitado sem elegíveis; oculta em @media print)",
    );
    expect(html).toContain("Sortear duelo");
    expect(html).toContain(
      "2 marcas distintas da aba ativa — carros ou motos — para #/comparar/marcas",
    );
    expect(html).toContain(
      "Modelo aleatório e Sortear duelo (Carros vs. Motos separados; sempre exclui &quot;Sem modelo informado&quot;; duelo oculto com menos de 2 elegíveis)",
    );
    expect(html).toContain("Outra marca exclusiva");
    expect(html).toContain("50 marcas exclusivas");
    expect(html).toContain("11 países de origem");
    expect(html).toContain("abas Carros exclusivos e Motos exclusivas");
    expect(html).not.toContain("35 marcas");
    expect(html).not.toContain("8 países");
  });

  it("menciona Cidade aleatória e Sortear duelo nas tabelas de municípios (estado, região, marca, modelo, exclusivos)", () => {
    expect(html).toContain(
      "com Cidade aleatória, Sortear duelo, Comparar top 3 cidades / Comparar top 2 cidades e Baixar CSV ao vivo conforme busca, UF, porte, favoritas e ordenação",
    );
    expect(html).toContain(
      "ordenação clicável nos cabeçalhos (com Cidade aleatória, Sortear duelo, Comparar top 3 cidades / Comparar top 2 cidades e Baixar CSV na ordem ativa",
    );
    expect(html).toContain(
      "com Cidade aleatória, Sortear duelo, Comparar top 3 cidades / Comparar top 2 cidades e Baixar CSV (cidades) na ordem ativa",
    );
  });

  it('menciona Ignorar "Sem modelo informado" (?com_modelo=1) em exclusivos, marca, ranking e comparar/marcas', () => {
    expect(html).toContain("Ignorar &quot;Sem modelo informado&quot;");
    expect(html).toContain("?com_modelo=1");
    expect(html).toContain(
      "desligado por padrão para preservar o total oficial da SENATRAN",
    );
    expect(html).toContain(
      "?com_modelo=1 ligado por padrão na tabela de modelos",
    );
    expect(html).toContain("?com_modelo=0 mostra todos");
    expect(html).toContain("total SENATRAN da marca intacto nos KPIs");
    expect(html).toContain(
      "refletido em totais, rankings, CSV, cartão PNG e Comparar top 3",
    );
    expect(html).toContain("só quando a marca tem entradas genéricas");
    expect(html).toContain("na aba Modelos Ignorar");
    expect(html).toContain(
      "refletido em lista, resumo, CSV, cartão PNG e Comparar top 2/3",
    );
    expect(html).toContain(
      "em #/comparar/marcas, atalho Comparar modelos líderes (sempre sem &quot;Sem modelo informado&quot;, preservando ?com_modelo=1) e Ignorar &quot;Sem modelo informado&quot; (?com_modelo=1, refletido em totais, CSV e cartão PNG)",
    );
    expect(html).toContain(
      "propaga nos links para #/marca e #/comparar/marcas",
    );
    expect(html).toContain(
      "propaga nos links para #/comparar/marcas e #/exclusivos",
    );
  });

  it("menciona cidades/estados/modelos ordenáveis, CSV na ordem ativa, Por região e Anos de fabricação em exclusivos", () => {
    expect(html).toContain(
      "tabela de cidades ordenável pelos cabeçalhos Município, UF, Veículos, Por 100 mil hab. e % do recorte",
    );
    expect(html).toContain("Baixar CSV (cidades) na ordem ativa");
    expect(html).toContain(
      "tabela de estados ordenável pelos cabeçalhos Estado, Veículos, Por 100 mil hab., % do recorte e População, com Estado aleatório, Sortear duelo, Comparar top 3 e Baixar CSV (estados) na ordem ativa",
    );
    expect(html).toContain("Baixar CSV (estados) na ordem ativa");
    expect(html).toContain(
      "tabela ordenável pelos cabeçalhos Modelo, Marca e Veículos",
    );
    expect(html).toContain("Baixar CSV (modelos) na ordem ativa");
    expect(html).toContain("Por região");
    expect(html).toContain(
      "taxa por 100 mil hab., % do recorte e Comparar top 3",
    );
    expect(html).toContain("Anos de fabricação neste recorte");
    expect(html).toContain("idade média vs frota do Brasil");
    expect(html).toContain("ano mais comum");
    expect(html).toContain("% até 5 / mais de 20 anos e faixas de 5 anos");
    expect(html).toContain("reaproveitando os dados já carregados");
  });

  it("menciona Ver ranking, resumo agregado e CSV/atalhos em destaques", () => {
    expect(html).toContain("Ver ranking");
    expect(html).toContain("resumo agregado do recorte");
    expect(html).toContain("% da frota do Brasil");
    expect(html).toContain("Baixar CSV completo do recorte");
    expect(html).toContain("atalhos a partir das páginas de estado e região");
  });

  it("menciona Porte, Só favoritas, Comparar top 3/CSV e resumo nas páginas de estado e região", () => {
    expect(html).toContain("Porte populacional");
    expect(html).toContain("Só favoritas");
    expect(html).toContain("Comparar top 3 cidades / Comparar top 2 cidades");
    expect(html).toContain("Baixar CSV ao vivo");
    expect(html).toContain("% da frota do estado/região");
    expect(html).toContain("porte ou favoritas");
  });

  it("menciona posições clicáveis no município, estado e região", () => {
    expect(html).toContain("Posição no ranking");
    expect(html).toContain("Automóveis por 1.000 hab.");
    expect(html).toContain("liga cada posição ao Ranking de municípios");
    expect(html).toContain("posições nacionais e na própria região");
    expect(html).toContain("Ranking de estados");
    expect(html).toContain("posições entre regiões abrem #/brasil");
  });

  it("menciona resumo no ranking de marcas/modelos e atalhos nas páginas de marca/modelo", () => {
    expect(html).toContain("ranking explorável de marcas e modelos");
    expect(html).toContain("idade média e % de importados");
    expect(html).toContain("Ordenar por");
    expect(html).toContain("Comparar top 3 estados");
    expect(html).toContain("Comparar top 3 (ou 2) modelos");
  });

  it("menciona Comparar top 3 em Brasil, região e tabelas de marcas/modelos", () => {
    expect(html).toContain("Comparar top 3 regiões");
    expect(html).toContain("3 maiores em frota");
    expect(html).toContain("Comparar top 3 estados / Comparar top 2 estados");
    expect(html).toContain("Estados da região");
    expect(html).toContain(
      "Estados da região é ordenável com Estado aleatório, Sortear duelo e Comparar top 3 estados",
    );
    expect(html).toContain("Em quantidade e Por 1.000 habitantes");
    expect(html).toContain("Marcas e Modelos mais comuns");
    expect(html).toContain("estado, região e município");
  });

  it("menciona presets rápidos nos rankings de municípios, estados e marcas/modelos", () => {
    expect(html).toContain("presets rápidos");
    expect(html).toContain("Maior frota");
    expect(html).toContain("Caminhões (% da frota)");
    expect(html).toContain("preservando região/UF/porte");
    expect(html).toContain("Marcas mais comuns");
    expect(html).toContain("mais espalhados");
    expect(html).toContain("em UF só os 2 por quantidade");
  });

  it("menciona Copiar resumo nas páginas de dados, rankings, comparadores e destaques", () => {
    expect(html).toContain("Copiar resumo");
    expect(html).toContain(
      "Copiar resumo (texto curto + link direto) nas páginas de Brasil, região, estado, município, marca, modelo, exclusivos, nas 5 abas do Comparador, nas 3 páginas de ranking e em #/destaques, e também no cartão do município selecionado no mapa e no painel Favoritas do mapa",
    );
    expect(html).toContain(
      "em #/comparar, #/comparar/estados e #/comparar/regioes, botões Sortear comparação e Inverter ordem (preservando parâmetros de URL) e Copiar resumo",
    );
    expect(html).toContain("Copiar resumo e link para #/exclusivos");
    expect(html).toContain(
      "Nas páginas de marca e de modelo, Copiar resumo (respeitando ?com_modelo=1 na marca)",
    );
    expect(html).toContain("na página do município, Copiar resumo");
    expect(html).toContain(
      "no cartão do município selecionado há também Copiar resumo",
    );
  });

  it("menciona ordenação clicável (aria-sort) nas 3 páginas de ranking", () => {
    expect(html).toContain(
      "com ordenação clicável nos cabeçalhos (aria-sort; Baixar CSV na ordem ativa — slug da busca ?q= no nome do arquivo; botão desabilitado com 0 linhas; ?ord= na URL, preservando ?q=), busca que preserva a posição oficial no ranking, mini-barras proporcionais ao líder, Comparar top 2/3 (acompanhando filtro e ordenação aria-sort), Cidade aleatória e Sortear duelo no ranking de municípios, Copiar resumo, Ver no mapa",
    );
    expect(html).toContain(
      "ordenação clicável nos cabeçalhos (aria-sort; Baixar CSV na ordem ativa — slug da busca ?q= no nome do arquivo; botão desabilitado com 0 linhas; ?ord= na URL, preservando ?q= e ?com_modelo=1), Comparar top 2/3 (acompanhando filtro e ordenação; em modelos nunca inclui &quot;Sem modelo informado&quot;), Copiar resumo, filtro Só carros exclusivos",
    );
  });

  it("menciona Baixar CSV no Perfil da frota e painel Favoritas completo (link, resumo, PNG, CSV, Limpar)", () => {
    expect(html).toContain(
      "o Perfil da frota (combustível, cor, idade, potência, espécie, eixos e restrições) tem Baixar CSV, com amostras reais de cor e resumo de idade da frota",
    );
    expect(html).toContain(
      "e o Perfil da frota (combustível, cor, idade, potência, espécie, eixos e restrições — todas as 6 dimensões da SENATRAN mais a idade —, comparados com o Brasil) tem Baixar CSV das 6 dimensões e da idade (amostras reais de cor e resumo de idade da frota); em #/brasil",
    );
    expect(html).toContain(
      "e o Perfil da frota brasileira (combustível, cor, idade, potência, espécie, eixos e restrições — todas as 6 dimensões da SENATRAN mais a idade) tem Baixar CSV das 6 dimensões e da idade (amostras reais de cor e resumo de idade da frota); a tabela Posição no ranking",
    );
    expect(html).toContain(
      "no painel Favoritas, Sortear duelo (com ≥ 3 favoritas distintas; sorteia duas delas e abre #/comparar?cidades=...), Copiar link (#/municipio/... ou #/comparar?cidades=...), Copiar resumo, Cartão PNG 1200×630, Baixar CSV e Limpar (confirmação inline Limpar → Confirmar?, sem window.confirm; só com 2+ favoritas)",
    );
    expect(html).toContain(
      "no cartão do município selecionado no mapa e no painel Favoritas do mapa",
    );
    expect(html).toContain(
      "nas 5 abas do Comparador e no painel Favoritas do mapa",
    );
  });

  it("menciona cartões de caminhões, ônibus, caminhonetes, fatia de automóveis e menor motorização em Destaques", () => {
    expect(html).toContain(
      "cartões de caminhões, ônibus e caminhonetes (por 1.000 hab. e fatia), Maior fatia de automóveis e Menos veículos por 1.000 hab. (todos com Baixar CSV e Comparar top 3)",
    );
  });

  it("menciona cartões de diesel, GNV, flex, etanol, gasolina, alta potência, coleção, carga, mistos, tração, especiais, alienação fiduciária, restrição judicial, roubo/furto, sem restrição, benefício tributário, leasing, administrativa, reserva de domínio, penhor, brancos, pretos, prata, vermelhos, cinza, azuis, verdes, amarelos, marrons, laranjas, beges, dourados, roxos, rosas, grená, fantasia, passageiros, baixa de alienação judicial, 151 a 200 cv, 126 a 150 cv, 101 a 125, 76 a 100, 51 a 75, 21 a 50, até 20 cv, acima de 500, 301 a 500, 201 a 300 cv, 2 eixos, 1 eixo, 3 eixos, 4 eixos, 5 ou mais eixos, híbridos gasolina/elétrico, híbridos flex, híbridos plug-in, flex + GNV, gasolina + GNV, híbridos, híbridos diesel/elétrico, álcool + GNV, elétricos (fonte externa), elétricos (fonte interna), gasolina / gás natural, gás metano, álcool / gás natural, diesel + GNV, gasogênio, GNL, diesel / gás natural, célula de combustível, etanol / elétrico, híbrido + GNV, corrida e pesados em Destaques", () => {
    expect(html).toContain("Mais veículos a diesel (%)");
    expect(html).toContain("Mais veículos a GNV (%)");
    expect(html).toContain("Mais veículos flex (%)");
    expect(html).toContain("Mais veículos a etanol (%)");
    expect(html).toContain("Mais veículos a gasolina (%)");
    expect(html).toContain("Mais veículos de alta potência (200+ cv, %)");
    expect(html).toContain(
      "Mais veículos de coleção (por 100 mil hab. / placa preta)",
    );
    expect(html).toContain("Mais veículos de carga (%)");
    expect(html).toContain("Mais veículos mistos (%)");
    expect(html).toContain("Mais veículos de tração (%)");
    expect(html).toContain(
      "Mais veículos financiados (alienação fiduciária, %)",
    );
    expect(html).toContain("Mais veículos com restrição judicial (%)");
    expect(html).toContain("Mais veículos com restrição de roubo/furto (%)");
    expect(html).toContain("Mais veículos sem restrição (%)");
    expect(html).toContain("Mais benefício tributário (%)");
    expect(html).toContain("Mais veículos em leasing (%)");
    expect(html).toContain("Mais veículos com restrição administrativa (%)");
    expect(html).toContain("Mais veículos brancos (%)");
    expect(html).toContain("Mais veículos pretos (%)");
    expect(html).toContain("Mais veículos prata (%)");
    expect(html).toContain("Mais veículos vermelhos (%)");
    expect(html).toContain("Mais veículos cinza (%)");
    expect(html).toContain("Mais veículos azuis (%)");
    expect(html).toContain("Mais veículos especiais (%)");
    expect(html).toContain("Mais veículos verdes (%)");
    expect(html).toContain("Mais veículos com reserva de domínio (%)");
    expect(html).toContain("Mais veículos amarelos (%)");
    expect(html).toContain("Mais veículos com penhor (%)");
    expect(html).toContain("Mais veículos de corrida (%)");
    expect(html).toContain("Mais veículos marrons (%)");
    expect(html).toContain("Mais veículos laranjas (%)");
    expect(html).toContain("Mais veículos beges (%)");
    expect(html).toContain("Mais veículos dourados (%)");
    expect(html).toContain("Mais veículos roxos (%)");
    expect(html).toContain("Mais veículos rosas (%)");
    expect(html).toContain("Mais veículos grená (%)");
    expect(html).toContain("Mais veículos fantasia (%)");
    expect(html).toContain("Mais veículos de passageiros (%)");
    expect(html).toContain("Mais veículos com baixa de alienação judicial (%)");
    expect(html).toContain("Mais veículos de 151 a 200 cv (%)");
    expect(html).toContain("Mais veículos de 126 a 150 cv (%)");
    expect(html).toContain("Mais veículos de 101 a 125 cv (%)");
    expect(html).toContain("Mais veículos de 76 a 100 cv (%)");
    expect(html).toContain("Mais veículos de 51 a 75 cv (%)");
    expect(html).toContain("Mais veículos de 21 a 50 cv (%)");
    expect(html).toContain("Mais veículos de até 20 cv (%)");
    expect(html).toContain("Mais veículos acima de 500 cv (%)");
    expect(html).toContain("Mais veículos de 301 a 500 cv (%)");
    expect(html).toContain("Mais veículos de 201 a 300 cv (%)");
    expect(html).toContain("Mais veículos de 2 eixos (%)");
    expect(html).toContain("Mais veículos de 1 eixo (%)");
    expect(html).toContain("Mais veículos de 3 eixos (%)");
    expect(html).toContain("Mais veículos de 4 eixos (%)");
    expect(html).toContain("Mais veículos de 5 ou mais eixos (%)");
    expect(html).toContain("Mais veículos híbridos gasolina/elétrico (%)");
    expect(html).toContain("Mais veículos híbridos flex (%)");
    expect(html).toContain("Mais veículos híbridos plug-in (%)");
    expect(html).toContain("Mais veículos flex + GNV (%)");
    expect(html).toContain("Mais veículos gasolina + GNV (%)");
    expect(html).toContain("Mais veículos híbridos (%)");
    expect(html).toContain("Mais veículos híbridos diesel/elétrico (%)");
    expect(html).toContain("Mais veículos álcool + GNV (%)");
    expect(html).toContain("Mais veículos elétricos (fonte externa) (%)");
    expect(html).toContain("Mais veículos elétricos (fonte interna) (%)");
    expect(html).toContain("Mais veículos gasolina / gás natural (%)");
    expect(html).toContain("Mais veículos a gás metano (%)");
    expect(html).toContain("Mais veículos álcool / gás natural (%)");
    expect(html).toContain("Mais veículos diesel + GNV (%)");
    expect(html).toContain("Mais veículos a gasogênio (%)");
    expect(html).toContain("Mais veículos a GNL (%)");
    expect(html).toContain("Mais veículos diesel / gás natural (%)");
    expect(html).toContain("Mais veículos a célula de combustível (%)");
    expect(html).toContain("Mais veículos etanol / elétrico (%)");
    expect(html).toContain("Mais veículos híbrido + GNV (%)");
    expect(html).toContain("temas anos-potencia, cores e especie-restricoes");
    expect(html).toContain("Mais veículos pesados (3+ eixos, %)");
  });

  it("menciona cartões Maior e Menor crescimento 2013 → 2026 (≥ 50 mil hab.) em Destaques", () => {
    expect(html).toContain("Maior crescimento 2013 → 2026");
    expect(html).toContain("Menor crescimento 2013 → 2026");
    expect(html).toContain("municípios ≥ 50 mil hab.");
  });

  it("menciona chips de tema (?tema=) em Destaques com contagem, aria-pressed e sync CSV/resumo/PNG", () => {
    expect(html).toContain("chips de filtro por tema (?tema=");
    expect(html).toContain("Frota e tipos");
    expect(html).toContain("Cores");
    expect(html).toContain("Combustíveis");
    expect(html).toContain("Anos e potência");
    expect(html).toContain("Espécie e restrições");
    expect(html).toContain("Exclusivos");
    expect(html).toContain("com contagem e aria-pressed");
    expect(html).toContain(
      "sincronizados com Baixar CSV, Copiar resumo e Cartão PNG",
    );
    expect(html).toContain("respeita ?tema= e a busca");
  });

  it("menciona busca de #/destaques sincronizada com CSV/resumo/PNG (?q=, slug, filtro no título, botões desabilitados)", () => {
    expect(html).toContain("?q= via replaceState");
    expect(html).toContain("slug no arquivo");
    expect(html).toContain("filtro no título");
    expect(html).toContain("botões desabilitados com 0 resultados");
    expect(html).toContain(
      "também sincronizada com Baixar CSV, Copiar resumo e Cartão PNG",
    );
  });

  it("menciona ?q= via replaceState nos rankings e nas páginas territoriais", () => {
    expect(html).toContain(
      "filtro instantâneo por estado/UF (type=&quot;search&quot;, insensível a acentos, contagem ao vivo, Limpar filtro, CSV sincronizado; ?q= via replaceState; slug da busca no arquivo; botão desabilitado com 0 linhas; preserva a posição real no ranking)",
    );
    expect(html).toContain(
      "filtro instantâneo por nome (type=&quot;search&quot;, contagem ao vivo, Limpar filtro, CSV sincronizado; ?q= via replaceState; slug da busca no arquivo; botão desabilitado com 0 linhas; posição mantida no ranking completo)",
    );
    expect(html).toContain(
      "filtro instantâneo por município/UF (?q= via replaceState; preserva a posição real)",
    );
    expect(html).toContain(
      "a tabela de estados tem filtro instantâneo (type=&quot;search&quot; por nome/UF/região, contagem ao vivo, Limpar filtro e CSV sincronizado; ?q= via replaceState; slug da busca no arquivo; botão desabilitado com 0 linhas)",
    );
    expect(html).toContain(
      "a tabela de municípios tem filtro instantâneo (type=&quot;search&quot;, insensível a acentos, contagem ao vivo e Limpar filtro; ?q= via replaceState)",
    );
  });

  it("menciona ?q= via replaceState em marca/modelo e exclusivos, e ?q_marcas=/?q_modelos= no município", () => {
    expect(html).toContain(
      "filtro instantâneo por cidade/UF (type=&quot;search&quot;, insensível a acentos, contagem ao vivo e Limpar filtro; ?q= via replaceState, preservando ?com_modelo=1)",
    );
    expect(html).toContain(
      "Comparar top 3 cidades / Comparar top 2 cidades e Baixar CSV na ordem ativa — slug da busca no arquivo; botão desabilitado com 0 linhas —, respeitando ?com_modelo=1",
    );
    expect(html).toContain("?q= via replaceState na aba ativa");
    expect(html).toContain("?q_marcas= / ?q_modelos= via replaceState");
  });

  it("menciona slug da busca no CSV e botão desabilitado com 0 linhas nas páginas filtráveis", () => {
    expect(html).toContain(
      "Baixar CSV na ordem ativa — slug da busca ?q= no nome do arquivo; botão desabilitado com 0 linhas",
    );
    expect(html).toContain(
      "CSV do recorte — slug da busca no arquivo; botão desabilitado com 0 linhas",
    );
    expect(html).toContain(
      "Baixar CSV ao vivo conforme busca, UF, porte, favoritas e ordenação (respeitando ?com_modelo=1 na URL; slug da busca no arquivo; botão desabilitado com 0 linhas)",
    );
    expect(html).toContain(
      "nas páginas filtráveis, slug da busca no nome do arquivo e botão desabilitado com 0 linhas",
    );
    expect(html).toContain(
      "Baixar CSV (modelos) na ordem ativa — slug da busca no arquivo; botão desabilitado com 0 linhas",
    );
    expect(html).toContain(
      "Baixar CSV (cidades) na ordem ativa — slug da busca no arquivo; botão desabilitado com 0 linhas",
    );
  });

  it("menciona CSV/resumo/PNG de #/exclusivos sincronizados com ?q= (slug, filtro no título, 0 marcas)", () => {
    expect(html).toContain(
      "Baixar CSV, Copiar resumo e Cartão PNG sincronizados com a busca — slug no arquivo, filtro no título; botões desabilitados com 0 marcas",
    );
  });

  it("menciona Comparar top 2/3 dinâmico nas 3 páginas de ranking", () => {
    expect(html).toContain(
      "Comparar top 2/3 (acompanhando filtro e ordenação aria-sort)",
    );
    expect(html).toContain(
      "Comparar top 2/3 (acompanhando filtro e ordenação; em modelos nunca inclui &quot;Sem modelo informado&quot;)",
    );
  });

  it("menciona contagem ao vivo e CSV do catálogo de marcas em #/exclusivos", () => {
    expect(html).toContain("Mostrando X de Y marcas");
    expect(html).toContain(
      "busca por marca/modelo/origem (?q= via replaceState na aba ativa; contagem ao vivo Mostrando X de Y marcas, Limpar filtro; Baixar CSV, Copiar resumo e Cartão PNG sincronizados com a busca — slug no arquivo, filtro no título; botões desabilitados com 0 marcas; mantendo Carros e Motos separados)",
    );
  });

  it("menciona filtro instantâneo padronizado nas tabelas (type=search, Limpar filtro, atalho f)", () => {
    expect(html).toContain("type=&quot;search&quot;");
    expect(html).toContain("Limpar filtro");
    expect(html).toContain("insensível a acentos");
    expect(html).toContain("contagem ao vivo");
    expect(html).toContain("preserva a posição real");
    expect(html).toContain("posição mantida no ranking completo");
    expect(html).toContain("filtro instantâneo por cidade/UF");
    expect(html).toContain("filtro instantâneo por modelo/marca");
    expect(html).toContain("mantendo Carros e Motos separados");
    expect(html).toContain(
      "a tabela de estados tem filtro instantâneo (type=&quot;search&quot; por nome/UF/região",
    );
    expect(html).toContain(
      "as tabelas Marcas e modelos mais comuns têm filtro instantâneo (type=&quot;search&quot;, insensível a acentos, contagem ao vivo, Limpar filtro, CSV do recorte — slug da busca no arquivo; botão desabilitado com 0 linhas — e atalho <kbd>f</kbd>; ?q_marcas= / ?q_modelos= via replaceState)",
    );
    expect(html).toContain("<kbd>f</kbd> filtro da página");
  });

  it("menciona busca instantânea nos cartões de #/destaques (NFD, combinada com ?tema=)", () => {
    expect(html).toContain("busca instantânea nos cartões");
    expect(html).toContain("NFD / case-insensitive");
    expect(html).toContain("combinada com ?tema=");
    expect(html).toContain("contagem ao vivo e Limpar filtro");
    expect(html).toContain("atalhos <kbd>f</kbd> e <kbd>Esc</kbd>");
  });

  it("menciona presets Flex, Gasolina, Etanol, GNV, Financiados, Coleção, Roubo/furto, Sem restrição, Judicial, Benefício tributário, Leasing, Administrativa, Reserva de domínio, Penhor, Brancos, Pretos, Prata, Vermelhos, Cinza, Azuis, Verdes, Amarelos, Marrons, Laranjas, Beges, Dourados, Roxos, Rosas, Grená, Fantasia, Baixa alienação judicial, Carga, Mistos, Tração, Especiais, Corrida, Passageiros, 5+ eixos, 4 eixos, 3 eixos, 2 eixos, 1 eixo, Híbrido gasolina/elétrico, Híbrido flex, Híbrido plug-in, Flex + GNV, Gasolina + GNV, Híbrido, Híbrido diesel/elétrico, Álcool + GNV, Elétrico fonte externa, Elétrico fonte interna, Gasolina / gás natural, Gás metano, Álcool / gás natural, Diesel + GNV, Gasogênio, GNL, Diesel / gás natural, Célula de combustível, Etanol / elétrico, Híbrido + GNV e potência > 500 cv / 301–500 cv / 151–200 cv / 126–150 cv / 101–125 cv / 76–100 cv / 51–75 cv / 21–50 cv / Até 20 cv no mapa (81 no total)", () => {
    expect(html).toContain("Diesel (% da frota)");
    expect(html).toContain("Alta potência (200+ cv)");
    expect(html).toContain("> 500 cv (%)");
    expect(html).toContain("301–500 cv (%)");
    expect(html).toContain("151–200 cv (%)");
    expect(html).toContain("126–150 cv (%)");
    expect(html).toContain("101–125 cv (%)");
    expect(html).toContain("76–100 cv (%)");
    expect(html).toContain("51–75 cv (%)");
    expect(html).toContain("21–50 cv (%)");
    expect(html).toContain("Até 20 cv (%)");
    expect(html).toContain("Flex (%)");
    expect(html).toContain("Gasolina (%)");
    expect(html).toContain("Etanol (%)");
    expect(html).toContain("GNV (%)");
    expect(html).toContain("Financiados (%)");
    expect(html).toContain("Coleção (%)");
    expect(html).toContain("Roubo/furto (%)");
    expect(html).toContain("Sem restrição (%)");
    expect(html).toContain("Judicial (%)");
    expect(html).toContain("Benefício tributário (%)");
    expect(html).toContain("Leasing (%)");
    expect(html).toContain("Administrativa (%)");
    expect(html).toContain("Reserva de domínio (%)");
    expect(html).toContain("Penhor (%)");
    expect(html).toContain("Baixa alienação judicial (%)");
    expect(html).toContain("Brancos (%)");
    expect(html).toContain("Pretos (%)");
    expect(html).toContain("Prata (%)");
    expect(html).toContain("Vermelhos (%)");
    expect(html).toContain("Cinza (%)");
    expect(html).toContain("Azuis (%)");
    expect(html).toContain("Verdes (%)");
    expect(html).toContain("Amarelos (%)");
    expect(html).toContain("Marrons (%)");
    expect(html).toContain("Laranjas (%)");
    expect(html).toContain("Beges (%)");
    expect(html).toContain("Dourados (%)");
    expect(html).toContain("Roxos (%)");
    expect(html).toContain("Rosas (%)");
    expect(html).toContain("Grená (%)");
    expect(html).toContain("Fantasia (%)");
    expect(html).toContain("Carga (%)");
    expect(html).toContain("Mistos (%)");
    expect(html).toContain("Tração (%)");
    expect(html).toContain("Especiais (%)");
    expect(html).toContain("Corrida (%)");
    expect(html).toContain("Passageiros (%)");
    expect(html).toContain("5+ eixos (%)");
    expect(html).toContain("4 eixos (%)");
    expect(html).toContain("3 eixos (%)");
    expect(html).toContain("2 eixos (%)");
    expect(html).toContain("1 eixo (%)");
    expect(html).toContain("Híbrido gasolina/elétrico (%)");
    expect(html).toContain("Híbrido flex (%)");
    expect(html).toContain("Híbrido plug-in (%)");
    expect(html).toContain("Flex + GNV (%)");
    expect(html).toContain("Gasolina + GNV (%)");
    expect(html).toContain("Híbrido (%)");
    expect(html).toContain("Híbrido diesel/elétrico (%)");
    expect(html).toContain("Álcool + GNV (%)");
    expect(html).toContain("Elétrico fonte externa (%)");
    expect(html).toContain("Elétrico fonte interna (%)");
    expect(html).toContain("Gasolina / gás natural (%)");
    expect(html).toContain("Gás metano (%)");
    expect(html).toContain("Álcool / gás natural (%)");
    expect(html).toContain("Diesel + GNV (%)");
    expect(html).toContain("Gasogênio (%)");
    expect(html).toContain("GNL (%)");
    expect(html).toContain("Diesel / gás natural (%)");
    expect(html).toContain("Célula de combustível (%)");
    expect(html).toContain("Etanol / elétrico (%)");
    expect(html).toContain("Híbrido + GNV (%)");
    expect(html).toContain("81 no total");
    expect(html).not.toContain("78 no total");
    expect(html).not.toContain("74 no total");
    expect(html).not.toContain("70 no total");
    expect(html).not.toContain("66 no total");
    expect(html).not.toContain("61 no total");
    expect(html).not.toContain("59 no total");
    expect(html).not.toContain("54 no total");
    expect(html).toContain(
      "validados contra a base de características da frota",
    );
    expect(html).not.toContain("50 no total");
    expect(html).not.toContain("46 no total");
    expect(html).not.toContain("41 no total");
    expect(html).not.toContain("35 no total");
    expect(html).not.toContain("31 no total");
    expect(html).not.toContain("27 no total");
    expect(html).not.toContain("26 no total");
    expect(html).not.toContain("23 no total");
    expect(html).not.toContain("22 no total");
    expect(html).not.toContain("18 no total");
    expect(html).not.toContain("14 no total");
    expect(html).not.toContain("16 no total");
    expect(html).not.toContain("12 no total");
    expect(html).not.toContain("10 no total");
  });

  it("menciona persistência de ordenação em ?ord= / ?ord_*= nas tabelas clicáveis", () => {
    expect(html).toContain("?ord= na URL, preservando ?q=");
    expect(html).toContain("?ord= na URL, preservando ?q= e ?com_modelo=1");
    expect(html).toContain("?ord_marcas= / ?ord_modelos=");
    expect(html).toContain(
      "?ord_modelos= na aba ativa, Carros e Motos separados",
    );
    expect(html).toContain(
      "?ord_cidades= na aba ativa, Carros e Motos separados",
    );
  });

  it("menciona atalhos f, Esc no filtro, i, s, m, v, t, l, r, c e p", () => {
    expect(html).toContain("<kbd>f</kbd> filtro da página");
    expect(html).toContain(
      "<kbd>Esc</kbd> limpa o filtro de tabela (ou tira o foco se já estiver vazio)",
    );
    expect(html).toContain("<kbd>i</kbd> Inverter ordem");
    expect(html).toContain(
      "<kbd>s</kbd> Sortear duelo (nos 5 comparadores e em Exclusivos)",
    );
    expect(html).toContain(
      "<kbd>m</kbd> Alternar Ignorar &quot;Sem modelo informado&quot; (cede a <kbd>g</kbd> <kbd>m</kbd> Mapa)",
    );
    expect(html).toContain(
      "<kbd>v</kbd> favoritar ou desfavoritar a cidade atual (na página do município ou na seleção do mapa)",
    );
    expect(html).toContain("<kbd>t</kbd> tema");
    expect(html).toContain("<kbd>l</kbd> copiar link");
    expect(html).toContain("<kbd>r</kbd> copiar resumo");
    expect(html).toContain("<kbd>c</kbd> baixar CSV");
    expect(html).toContain("<kbd>p</kbd> baixar cartão PNG");
  });

  it("menciona ordenação clicável e CSV na lista completa de cidades em marca/modelo", () => {
    expect(html).toContain("Ver todas as N cidades");
    expect(html).toContain(
      "filtro instantâneo por cidade/UF (type=&quot;search&quot;, insensível a acentos, contagem ao vivo e Limpar filtro; ?q= via replaceState, preservando ?com_modelo=1), ordenação clicável nos cabeçalhos (com Cidade aleatória, Sortear duelo, Comparar top 3 cidades / Comparar top 2 cidades e Baixar CSV na ordem ativa — slug da busca no arquivo; botão desabilitado com 0 linhas —, respeitando ?com_modelo=1; ?ord= na URL), estrela compacta (soIcone) ao lado de cada município, filtros Estado (UF) e Só favoritas",
    );
  });

  it("menciona Copiar resumo em Exclusivos respeitando abas e ?com_modelo=1", () => {
    expect(html).toContain(
      "Copiar resumo e Sortear carro/moto exclusivo nunca misturam os dois; o Copiar resumo respeita ?com_modelo=1",
    );
  });

  it("menciona estrela compacta (soIcone) nas listas de cidades do site", () => {
    expect(html).toContain("estrela compacta");
    expect(html).toContain("soIcone");
    expect(html).toContain("aria-label contextual");
    expect(html).toContain("oculta em @media print");
    expect(html).toContain(
      "em #/comparar, as fichas têm estrela compacta de favoritar/desfavoritar",
    );
    expect(html).toContain(
      "com estrela compacta (soIcone) ao lado de cada cidade",
    );
    expect(html).toContain("Cidades de porte parecido com estrela compacta");
    expect(html).toContain(
      "nas linhas de municípios dos cartões, estrela compacta de favoritar",
    );
    expect(html).toContain(
      "estrela compacta (soIcone) em cada município da tabela de cidades, Carros e Motos separados",
    );
    expect(html).toContain("nas sugestões de município da busca");
  });

  it("explica a privacidade de Minha cidade, Recentes, Favoritas e fotos", () => {
    expect(html).toContain("Privacidade");
    expect(html).toContain("Minha cidade");
    expect(html).toContain("100% no navegador");
    expect(html).toContain("Haversine");
    expect(html).toContain("qc-busca-recentes");
    expect(html).toContain("qc-favoritos");
    expect(html).toContain("qc-tema");
    expect(html).toContain("localStorage");
    expect(html).toContain("Wikidata");
    expect(html).toContain("Não há backend nem rastreamento");
  });

  it("funciona mesmo sem os metadados extras", () => {
    const h = htmlSobre(dados, { historico: null, mm: null, dim: null }, 5571);
    expect(h).toContain("Sobre os dados e metodologia");
    expect(h).not.toContain("Série histórica:");
  });

  it("lista os combustíveis somados em elétricos e híbridos", () => {
    const r = rotulosEletricos(metas.dim);
    expect(r.length).toBe(9);
    expect(r).toContain("Híbrido plug-in");
  });

  it("menciona grupos, busca e botão Aleatório dos presets rápidos do mapa (#476–#478)", () => {
    expect(html).toContain(
      "pílulas de grupo com contagem — Todos (81), Geral (7), Combustível (26), Cor (16), Espécie (7), Restrição (10), Potência (10) e Eixos (5)",
    );
    expect(html).toContain(
      "busca em tempo real sem diferenciar acentos nem maiúsculas",
    );
    expect(html).toContain("atalho <kbd>f</kbd> no mapa");
    expect(html).toContain(
      'contador "N de 81" e estado vazio com Limpar filtro',
    );
    expect(html).toContain(
      "botão Aleatório, que sorteia entre os presets visíveis sem repetir o atual",
    );
    expect(html).toContain(
      "<kbd>f</kbd> filtro da página (no mapa, busca dos presets rápidos)",
    );

    const readme = readFileSync(
      new URL("../README.md", import.meta.url),
      "utf8",
    );
    expect(readme).toContain(
      "**Todos** (81), **Geral** (7), **Combustível** (26),",
    );
    expect(readme).toContain(
      "**Cor** (16), **Espécie** (7), **Restrição** (10), **Potência** (10) e **Eixos** (5)",
    );
    expect(readme).toContain("sem diferenciar acentos nem maiúsculas");
    expect(readme).toContain("o atalho `f` foca");
    expect(readme).toContain("ou, no mapa,\n  a busca dos presets rápidos");
    expect(readme).toContain(
      "**Aleatório** sorteia um preset entre os visíveis (respeitando grupo e busca) sem repetir o",
    );
  });

  it("menciona que o atalho s aciona o Aleatório dos presets rápidos do mapa (#481)", () => {
    expect(html).toContain(
      "botão Aleatório, que sorteia entre os presets visíveis sem repetir o atual (também pelo atalho <kbd>s</kbd>)",
    );
    expect(html).toContain(
      "<kbd>s</kbd> Sortear duelo (nos 5 comparadores e em Exclusivos) ou, no mapa, Aleatório dos presets rápidos",
    );

    const readme = readFileSync(
      new URL("../README.md", import.meta.url),
      "utf8",
    );
    expect(readme).toContain(
      "`s` (**Sortear duelo**; no mapa, **Aleatório** dos presets rápidos)",
    );
    expect(readme).toContain(
      "O atalho `s`\n  também aciona esse botão **Aleatório** no mapa.",
    );
    expect(readme).toContain(
      "ou, no\n  mapa, o botão **Aleatório** dos presets rápidos; `m`",
    );
  });

  it("descreve o atalho f como o filtro da página ou a busca dos presets do mapa (#480)", () => {
    expect(html).toContain(
      "<kbd>f</kbd> filtro da página (no mapa, busca dos presets rápidos)",
    );
    expect(html).not.toContain("<kbd>f</kbd> filtro da tabela");

    const readme = readFileSync(
      new URL("../README.md", import.meta.url),
      "utf8",
    );
    expect(readme).toContain(
      "`f` (filtro da página ou busca dos presets do mapa)",
    );
    expect(readme).toContain("`f` foca o filtro da página atual (");
    expect(readme).not.toContain("filtro da tabela da página atual");
  });

  it("documenta as 6 dimensões da SENATRAN no Perfil da frota de #/brasil, #/estado e #/regiao (#486–#489)", () => {
    const dimensoes =
      "combustível, cor, idade, potência, espécie, eixos e restrições";
    expect(html).toContain(
      "em #/regiao e #/estado, a Distribuição por tipo de veículo",
    );
    expect(html).toContain(
      "e o Perfil da frota (" +
        dimensoes +
        " — todas as 6 dimensões da SENATRAN mais a idade —, comparados com o Brasil) tem Baixar CSV das 6 dimensões e da idade",
    );
    expect(html).toContain(
      "e o Perfil da frota brasileira (" +
        dimensoes +
        " — todas as 6 dimensões da SENATRAN mais a idade) tem Baixar CSV das 6 dimensões e da idade",
    );
    // O perfil do município também cita as 6 dimensões e a idade.
    expect(html).toContain(
      "o Perfil da frota (combustível, cor, idade, potência, espécie, eixos e restrições) tem Baixar CSV",
    );
    expect(html).not.toContain("e o Perfil da frota tem Baixar CSV");

    const readme = readFileSync(
      new URL("../README.md", import.meta.url),
      "utf8",
    );
    expect(readme).toContain(
      "- **Perfil da frota** (" +
        dimensoes +
        " — todas as 6 dimensões da SENATRAN mais a idade —, comparados com o Brasil), com **Baixar CSV** das 6 dimensões e da idade;",
    );
    expect(readme).toContain(
      "- **Perfil da frota** (" +
        dimensoes +
        " — todas as 6 dimensões da SENATRAN\n  mais a idade), com **Baixar CSV** das 6 dimensões e da idade;",
    );
    expect(readme).not.toContain(
      "- **Perfil da frota** (combustível, cor e idade, comparados com o Brasil)",
    );
    expect(readme).not.toContain(
      "combustível, cor, idade, potência, espécie e restrições",
    );
  });

  it("documenta o Perfil da frota dos comparadores de cidades, estados e regiões e seu Baixar CSV (#492–#494, #498)", () => {
    const seis =
      "todas as 6 dimensões da SENATRAN (combustível, cor, potência, espécie, eixos e restrições)";
    expect(html).toContain(
      "em #/comparar, o Perfil da frota compara " +
        seis +
        ", além de marcas, modelos e idade da frota, e tem Baixar CSV lado a lado",
    );
    expect(html).toContain(
      "em #/comparar/estados e #/comparar/regioes, a seção Perfil da frota traz " +
        seis +
        " e a idade da frota, com Baixar CSV lado a lado",
    );

    const readme = readFileSync(
      new URL("../README.md", import.meta.url),
      "utf8",
    );
    expect(readme).toContain(
      "e a seção\n**Perfil da frota**, que compara todas as 6 dimensões da SENATRAN (combustível, cor, potência,\nespécie, eixos e restrições), com **Baixar CSV** lado a lado.",
    );
    expect(readme).toContain(
      "marcas, modelos e idade da frota, tabelas lado a",
    );
    expect(readme).not.toContain("some o grupo vazio) e combustível e\ncor.");
    expect(readme).toContain(
      "o **Perfil da frota** em município / estado / região / Brasil e nos comparadores de cidades, estados e regiões,",
    );
    expect(readme).toContain(
      "e a seção **Perfil da frota** com todas as 6 dimensões da SENATRAN (combustível, cor, potência,\nespécie, eixos e restrições) e a idade da frota, com **Baixar CSV** lado a lado.",
    );
    expect(readme).toContain(
      "linha, e a seção **Perfil da frota** com todas as 6 dimensões da SENATRAN (combustível, cor,\npotência, espécie, eixos e restrições) e a idade da frota, com **Baixar CSV** lado a lado.",
    );
  });
});

describe("títulos da aba", () => {
  it("monta o título no formato página – Quantos Carros", () => {
    expect(tituloPagina("Brasil")).toBe("Brasil – Quantos Carros");
    expect(tituloPagina("Sobre os dados")).toBe(
      "Sobre os dados – Quantos Carros",
    );
    expect(tituloMunicipio("São Paulo", "SP")).toBe(
      "São Paulo (SP) – Quantos Carros",
    );
    expect(tituloPagina("Região Nordeste")).toBe(
      "Região Nordeste – Quantos Carros",
    );
    expect(tituloPagina("Volkswagen Gol")).toBe(
      "Volkswagen Gol – Quantos Carros",
    );
    expect(tituloPagina("", null, "Comparar cidades")).toBe(
      "Comparar cidades – Quantos Carros",
    );
    expect(tituloPagina("Comparar regiões")).toBe(
      "Comparar regiões – Quantos Carros",
    );
    expect(tituloPagina("Sudeste × Nordeste", "Comparar regiões")).toBe(
      "Sudeste × Nordeste – Comparar regiões – Quantos Carros",
    );
    expect(TITULO_MAPA).toBe(
      "Quantos carros tem no Brasil? Frota por cidade – Quantos Carros",
    );
  });

  it("todas as páginas usam o helper de título", () => {
    const dir = new URL("./", import.meta.url);
    for (const f of readdirSync(dir)) {
      if (!f.endsWith(".ts") || f.endsWith(".test.ts") || f === "titulos.ts")
        continue;
      const s = readFileSync(new URL(f, dir), "utf8");
      expect(
        /document\.title =\s*[\x60"][^\x60"]*Quantos Carros/.test(s),
        f,
      ).toBe(false);
    }
  });
});

describe("copiar link", () => {
  it("gera botão com aviso aria-live", () => {
    const h = botaoCopiarLink();
    expect(h).toContain("data-copiar-link");
    expect(h).toContain('aria-live="polite"');
    expect(h).toContain("Copiar link");
    expect(TEXTO_COPIADO).toBe("Link copiado!");
  });

  it("usa a API da área de transferência quando disponível", async () => {
    let copiado = "";
    const ok = await copiarTexto(
      "https://exemplo/#/brasil",
      {
        writeText: async (t) => {
          copiado = t;
        },
      },
      undefined,
    );
    expect(ok).toBe(true);
    expect(copiado).toBe("https://exemplo/#/brasil");
  });

  it("cai no textarea quando a API falha", async () => {
    let comando = "";
    let removido = false;
    const area = {
      value: "",
      style: {} as Record<string, string>,
      setAttribute() {},
      select() {},
      setSelectionRange() {},
      remove() {
        removido = true;
      },
    };
    const doc = {
      activeElement: null,
      createElement: () => area,
      body: { appendChild() {} },
      execCommand: (c: string) => {
        comando = c;
        return true;
      },
    } as unknown as Document;
    const ok = await copiarTexto(
      "abc",
      {
        writeText: async () => {
          throw new Error("negado");
        },
      },
      doc,
    );
    expect(ok).toBe(true);
    expect(comando).toBe("copy");
    expect(area.value).toBe("abc");
    expect(removido).toBe(true);
  });

  it("devolve false quando não há como copiar", async () => {
    expect(await copiarTexto("abc", undefined, undefined)).toBe(false);
  });
});
