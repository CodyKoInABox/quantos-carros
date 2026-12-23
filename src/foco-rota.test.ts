import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chavePaginaRota, lerRota } from "./rotas";

const ler = (arquivo: string) =>
  readFileSync(new URL(arquivo, import.meta.url), "utf8");
const chave = (hash: string) => chavePaginaRota(lerRota(hash));

describe("chavePaginaRota", () => {
  it("ignora filtros e query da mesma página", () => {
    expect(chave("#/destaques?q=paulo")).toBe(chave("#/destaques"));
    expect(chave("#/exclusivos?cat=motos-exclusivas")).toBe(
      chave("#/exclusivos"),
    );
    expect(chave("#/brasil?q=par")).toBe(chave("#/brasil"));
    expect(chave("#/estado/SP?q=camp")).toBe(chave("#/estado/sp"));
    expect(chave("#/municipio/3550308?q_marcas=fi")).toBe(
      chave("#/municipio/3550308-sao-paulo"),
    );
    expect(chave("#/ranking/municipios?q=camp")).toBe(
      chave("#/rankings/municipios"),
    );
    expect(chave("#/comparar?cidades=3550308,3304557")).toBe(
      chave("#/comparar"),
    );
    // O lugar de marcas e modelos é um filtro escolhido num <select>.
    expect(chave("#/ranking/ac")).toBe(chave("#/ranking"));
  });

  it("muda quando o tipo ou o caminho da página muda", () => {
    const paginas = [
      "#/",
      "#/brasil",
      "#/estado/SP",
      "#/estado/RJ",
      "#/regiao/sul",
      "#/municipio/3550308",
      "#/municipio/3304557",
      "#/destaques",
      "#/exclusivos",
      "#/ranking",
      "#/ranking/municipios",
      "#/ranking/estados",
      "#/comparar",
      "#/comparar/estados",
      "#/comparar/regioes",
      "#/comparar/marcas",
      "#/comparar/modelos",
      "#/pesquisa",
      "#/marca/fiat",
      "#/modelo/fiat/uno",
      "#/sobre",
    ];
    const chaves = paginas.map(chave);
    expect(new Set(chaves).size).toBe(paginas.length);
  });
});

describe("foco ao trocar de rota (main.ts)", () => {
  const main = ler("./main.ts");
  it("move o foco para #conteudo-principal só quando a página muda", () => {
    expect(main).toContain("let chavePaginaAnterior: string | null = null;");
    expect(main).toMatch(
      /chavePaginaAnterior !== null &&\s*chavePagina !== chavePaginaAnterior/,
    );
    expect(main).toContain("conteudoPrincipal.focus({ preventScroll: true });");
    expect(main).toContain("anunciarTituloRota(metaPorRota(rota).titulo)");
    expect(main).toContain("chavePaginaAnterior = chavePagina;");
  });

  it("mostra skeleton na troca de página sem alterar a regra de foco", () => {
    expect(main).toContain("renderizarSkeletonParaRota(rota.pagina)");
    expect(main).toContain("ligarPrefetchNavegacao(document");
    expect(main).toMatch(
      /const paginaMudou =\s*chavePaginaAnterior === null \|\| chavePagina !== chavePaginaAnterior/,
    );
  });
});

describe("foco preservado ao redesenhar filtros da mesma página", () => {
  it("rankings de marcas e modelos devolve o foco ao controle alterado", () => {
    const fonte = ler("./pagina-ranking.ts");
    expect(fonte).toContain("container.contains(ativoAntes)");
    expect(fonte).toMatch(
      /\.querySelector<HTMLElement>\("#" \+ focoId\)\s*\?\.focus\(/,
    );
  });

  it("ranking de municípios preserva o foco no controle alterado", () => {
    const fonte = ler("./pagina-ranking-municipios.ts");
    expect(fonte).toContain('container.dataset.rmAba === "1"');
    expect(fonte).toContain("focoId");
    expect(fonte).toMatch(
      /\.querySelector<HTMLElement>\("#" \+ focoId\)\s*\?\.focus\(/,
    );
    expect(fonte).toContain("htmlAcoesRapidasRanking");
    expect(fonte).toContain("htmlChipsRankingPopulares");
  });

  it("ranking de estados preserva o foco no controle alterado", () => {
    const fonte = ler("./pagina-ranking-estados.ts");
    expect(fonte).toContain('container.dataset.reAba === "1"');
    expect(fonte).toContain("focoId");
    expect(fonte).toMatch(
      /\.querySelector<HTMLElement>\("#" \+ focoId\)\s*\?\.focus\(/,
    );
    expect(fonte).toContain("htmlAcoesRapidasRanking");
    expect(fonte).toContain("htmlChipsRankingEstadosPopulares");
  });

  it("abas de exclusivos devolvem o foco à aba ativa", () => {
    const fonte = ler("./pagina-exclusivos.ts");
    expect(fonte).toContain('closest(".abas-exclusivos")');
    expect(fonte).toContain('.abas-exclusivos a[aria-current="page"]');
  });
});

describe("níveis de cabeçalho em exclusivos", () => {
  it("a composição usa h3, sem pular de h2 para h4", () => {
    const fonte = ler("./pagina-exclusivos.ts");
    expect(fonte).toContain(
      '<h3 class="composicao-titulo">${esc(titulo)}</h3>',
    );
    expect(fonte).not.toContain('<h4 class="composicao-titulo">');
  });
});
