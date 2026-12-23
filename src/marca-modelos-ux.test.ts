import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import {
  atribuirPosicoesOficiaisModelosMarca,
  botaoLimparBuscaModelosMarca,
  filtrarModelosMarcaPorBusca,
  hashDueloTopModelosMarca,
  htmlAtalhoDueloTopModelosMarca,
  htmlCelulaParticipacaoMarca,
  htmlContagemModelosMarca,
  htmlControlesBuscaModelosMarca,
  htmlPosicaoModeloMarca,
  larguraBarraParticipacaoMarca,
  parDueloTopModelosMarca,
  participacaoModeloNaMarca,
  temBuscaModelosMarca,
  textoContagemModelosMarca,
  textoPosicaoModeloMarca,
  type ModeloMarcaLinha,
} from "./marca-modelos-ux";

const vw: ModeloMarcaLinha[] = [
  { id: "gol", nome: "Gol", qtd: 500 },
  { id: "fox", nome: "Fox", qtd: 300 },
  { id: "voyage", nome: "Voyage", qtd: 200 },
  {
    id: SLUG_SEM_MODELO_INFORMADO,
    nome: NOME_SEM_MODELO_INFORMADO,
    qtd: 900,
  },
  { id: "fusca", nome: "Fusca", qtd: 100 },
];

describe("atribuirPosicoesOficiaisModelosMarca", () => {
  it("ordena por qtd e atribui #N estável (inclui Sem modelo informado)", () => {
    const comPos = atribuirPosicoesOficiaisModelosMarca(vw);
    expect(comPos.map((l) => [l.id, l.pos])).toEqual([
      [SLUG_SEM_MODELO_INFORMADO, 1],
      ["gol", 2],
      ["fox", 3],
      ["voyage", 4],
      ["fusca", 5],
    ]);
  });
});

describe("filtrarModelosMarcaPorBusca (sem acentos, preserva #N)", () => {
  const ranqueados = atribuirPosicoesOficiaisModelosMarca([
    { id: "onix", nome: "Onix", qtd: 10 },
    { id: "celta", nome: "Celta", qtd: 8 },
    { id: "corsa", nome: "Corsa", qtd: 5 },
    { id: "montana", nome: "Montaña", qtd: 3 },
  ]);

  it("ignora acentos e maiúsculas", () => {
    const porMontana = filtrarModelosMarcaPorBusca(ranqueados, "montana");
    expect(porMontana).toHaveLength(1);
    expect(porMontana[0]!.id).toBe("montana");
    expect(porMontana[0]!.pos).toBe(4);

    const porAcento = filtrarModelosMarcaPorBusca(ranqueados, "MONTAÑA");
    expect(porAcento.map((l) => l.id)).toEqual(["montana"]);
    expect(porAcento[0]!.pos).toBe(4);
  });

  it("preserva a posição oficial ao filtrar (não renumera)", () => {
    const soC = filtrarModelosMarcaPorBusca(ranqueados, "c");
    expect(soC.map((l) => [l.id, l.pos])).toEqual([
      ["celta", 2],
      ["corsa", 3],
    ]);
    expect(textoPosicaoModeloMarca(soC[0]!.pos)).toBe("#2");
    expect(htmlPosicaoModeloMarca(soC[1]!.pos)).toContain("#3");
  });

  it("aceita múltiplos tokens", () => {
    const linhas = atribuirPosicoesOficiaisModelosMarca([
      { id: "gol-1-0", nome: "Gol 1.0", qtd: 9 },
      { id: "gol-gti", nome: "Gol GTI", qtd: 2 },
    ]);
    expect(
      filtrarModelosMarcaPorBusca(linhas, "gol 1").map((l) => l.id),
    ).toEqual(["gol-1-0"]);
  });
});

describe("participação e barra proporcional", () => {
  it("calcula fração e largura em relação ao total da marca", () => {
    expect(participacaoModeloNaMarca(25, 100)).toBe(0.25);
    expect(larguraBarraParticipacaoMarca(25, 100)).toBe(25);
    expect(larguraBarraParticipacaoMarca(100, 100)).toBe(100);
    expect(larguraBarraParticipacaoMarca(0, 100)).toBe(0);
    expect(larguraBarraParticipacaoMarca(10, 0)).toBe(0);
    expect(larguraBarraParticipacaoMarca(-1, 50)).toBe(0);
  });

  it("célula HTML embute percentual e mini-barra", () => {
    const html = htmlCelulaParticipacaoMarca("12,5%", 125, 1000);
    expect(html).toContain('data-rotulo="% da marca"');
    expect(html).toContain("rm-barra-inline");
    expect(html).toContain("12,5%");
    expect(html).toContain('style="width:12.5%"');
  });
});

describe("parDueloTopModelosMarca / Duelo Top 1 × Top 2", () => {
  it("escolhe os 2 maiores excluindo Sem modelo informado", () => {
    const par = parDueloTopModelosMarca(vw)!;
    expect(par.a.id).toBe("gol");
    expect(par.b.id).toBe("fox");
    expect(par.a.nome).toBe("Gol");
    expect(par.b.nome).toBe("Fox");

    const hash = hashDueloTopModelosMarca("volkswagen", vw);
    expect(hash).toBe("#/comparar/modelos?itens=volkswagen/gol,volkswagen/fox");

    const html = htmlAtalhoDueloTopModelosMarca("volkswagen", vw);
    expect(html).toContain("Duelo: Gol × Fox");
    expect(html).toContain("data-mm-duelo-top");
    expect(html).toContain(hash!);
    expect(html.toLowerCase()).not.toContain("sem modelo informado");
  });

  it("retorna null / vazio com 0 ou 1 modelo válido", () => {
    expect(parDueloTopModelosMarca([])).toBeNull();
    expect(
      parDueloTopModelosMarca([
        {
          id: SLUG_SEM_MODELO_INFORMADO,
          nome: NOME_SEM_MODELO_INFORMADO,
          qtd: 99,
        },
      ]),
    ).toBeNull();
    expect(
      parDueloTopModelosMarca([{ id: "unico", nome: "Único", qtd: 1 }]),
    ).toBeNull();
    expect(
      parDueloTopModelosMarca([
        { id: "unico", nome: "Único", qtd: 1 },
        {
          id: SLUG_SEM_MODELO_INFORMADO,
          nome: NOME_SEM_MODELO_INFORMADO,
          qtd: 50,
        },
      ]),
    ).toBeNull();

    expect(hashDueloTopModelosMarca("fiat", [])).toBeNull();
    expect(htmlAtalhoDueloTopModelosMarca("fiat", [])).toBe("");
    expect(
      htmlAtalhoDueloTopModelosMarca("fiat", [
        { id: "uno", nome: "Uno", qtd: 10 },
      ]),
    ).toBe("");
  });
});

describe("contagem, busca e Limpar", () => {
  it("texto de contagem e Limpar quando vazio", () => {
    expect(textoContagemModelosMarca(5, 5, false)).toBe("5 modelos");
    expect(textoContagemModelosMarca(1, 1, false)).toBe("1 modelo");
    expect(textoContagemModelosMarca(2, 5, true)).toBe(
      "Mostrando 2 de 5 modelos",
    );
    expect(textoContagemModelosMarca(0, 5, true)).toBe(
      "Nenhum modelo corresponde a este filtro",
    );

    const vazio = htmlContagemModelosMarca(0, 5, true);
    expect(vazio).toContain('aria-live="polite"');
    expect(vazio).toContain("data-mm-modelos-limpar");
    expect(vazio).toContain(">Limpar<");
    expect(botaoLimparBuscaModelosMarca()).toContain("data-mm-modelos-limpar");
  });

  it("controles de busca só com mais de 8 modelos", () => {
    expect(temBuscaModelosMarca(0)).toBe(false);
    expect(temBuscaModelosMarca(8)).toBe(false);
    expect(temBuscaModelosMarca(9)).toBe(true);
    expect(htmlControlesBuscaModelosMarca(8)).toBe("");
    const html = htmlControlesBuscaModelosMarca(9);
    expect(html).toContain('id="mm-modelos-busca"');
    expect(html).toContain('type="search"');
    expect(html).toContain("mm-modelos-busca-controles");
    expect(html).toContain("mm-filtro-rapido");
    expect(html).toContain("mm-filtros");
    expect(html).toContain('role="group"');
    expect(html).toContain('aria-label="Filtrar modelos"');
    expect(html).toContain("data-mm-modelos-limpar");
    expect(html).toContain(" hidden>");
    const comValor = htmlControlesBuscaModelosMarca(9, "gol");
    expect(comValor).toContain('value="gol"');
    expect(comValor).not.toContain(" hidden>");
  });

  it("contagem usa mm-filtros-contagem e aria-live", () => {
    const html = htmlContagemModelosMarca(3, 9, true);
    expect(html).toContain("mm-filtros-contagem");
    expect(html).toContain('aria-live="polite"');
  });
});

describe("integração na página de marca", () => {
  const ler = (nome: string) =>
    readFileSync(new URL(`./${nome}`, import.meta.url), "utf8");

  it("pagina-mm usa busca, barras, #N e Duelo Top 1 × Top 2", () => {
    const pagina = ler("pagina-mm.ts");
    expect(pagina).toContain("filtrarModelosMarcaPorBusca");
    expect(pagina).toContain("htmlCelulaParticipacaoMarca");
    expect(pagina).toContain("htmlPosicaoModeloMarca");
    expect(pagina).toContain("htmlAtalhoDueloTopModelosMarca");
    expect(pagina).toContain("data-mm-duelo-top");
    expect(pagina).toContain("mm-modelos-busca");
    expect(pagina).toContain("data-mm-modelos-limpar");
    expect(pagina).toContain("atribuirPosicoesOficiaisModelosMarca");
  });

  it("CSS dedicado: alvos ≥44px, tabular-nums e ocultos em print", () => {
    const css = ler("mm-detalhe-ui.css");
    expect(css).toContain(".mm-filtro-rapido");
    expect(css).toContain("tabular-nums");
    expect(css).toMatch(
      /\.mm-detalhe \.mm-filtro-rapido \.mm-modelos-busca[^}]*min-height:\s*44px/s,
    );
    expect(css).toContain("prefers-reduced-motion");
    const print = css.slice(css.indexOf("@media print"));
    expect(print).toContain(".mm-modelos-busca-controles");
    expect(print).toContain(".mm-filtro-rapido");
  });

  it("importa mm-filtros-moderno.css sem tocar style.css/main.ts", () => {
    const ux = ler("marca-modelos-ux.ts");
    expect(ux).toContain('import "./mm-filtros-moderno.css"');
    expect(ler("style.css")).not.toContain("mm-filtros-moderno");
    expect(ler("main.ts")).not.toContain("mm-filtros-moderno");
    const mmf = ler("mm-filtros-moderno.css");
    expect(mmf).toContain(".mm-modelos-busca-controles.mm-filtros");
    expect(mmf).toContain(":focus-visible");
    expect(mmf).toContain("@media (max-width: 360px)");
  });

  it("importa municipio-mm-moderno.css (barras, lista e print)", () => {
    const ux = ler("marca-modelos-ux.ts");
    expect(ux).toContain('import "./municipio-mm-moderno.css"');
    expect(ler("style.css")).not.toContain("municipio-mm-moderno");
    expect(ler("main.ts")).not.toContain("municipio-mm-moderno");
    const moderno = ler("municipio-mm-moderno.css");
    expect(moderno).toContain(".rm-barra-inline");
    expect(moderno).toContain("tabular-nums");
    expect(moderno).toContain("@media print");
  });
});
