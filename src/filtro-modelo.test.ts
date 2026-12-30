import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  DICA_COM_MODELO,
  NOME_SEM_MODELO_INFORMADO,
  NOTA_COM_MODELO_ATIVO,
  NOTA_COM_MODELO_LISTA,
  QUERY_COM_MODELO,
  ROTULO_IGNORAR_SEM_MODELO,
  SUFIXO_COM_MODELO_ATIVO,
  SUMARIO_DETALHE_COM_MODELO,
  comModeloNoHash,
  lerComModeloDoHash,
  serializarComModelo,
} from "./dados-mm";
import {
  htmlCheckboxComModelo,
  htmlDetalheComModelo,
  htmlNotaComModeloAtivo,
  htmlRotuloIgnorarSemModelo,
  htmlVazioModelosMarca,
} from "./filtro-modelo";

const css = readFileSync(
  new URL("./filtro-modelo-moderno.css", import.meta.url),
  "utf8",
);
const modulo = readFileSync(
  new URL("./filtro-modelo.ts", import.meta.url),
  "utf8",
);

describe("filtro-modelo (copy pt-BR)", () => {
  it("mantém rótulos canônicos consistentes", () => {
    expect(ROTULO_IGNORAR_SEM_MODELO).toBe(
      `Ignorar "${NOME_SEM_MODELO_INFORMADO}"`,
    );
    expect(SUFIXO_COM_MODELO_ATIVO).toBe(`sem "${NOME_SEM_MODELO_INFORMADO}"`);
    expect(NOTA_COM_MODELO_ATIVO).toContain(NOME_SEM_MODELO_INFORMADO);
    expect(NOTA_COM_MODELO_LISTA).toContain(NOME_SEM_MODELO_INFORMADO);
    expect(SUMARIO_DETALHE_COM_MODELO).toContain(NOME_SEM_MODELO_INFORMADO);
    expect(DICA_COM_MODELO.toLowerCase()).toContain("omite");
  });

  it("serializa ?com_modelo=1 de forma canônica", () => {
    expect(serializarComModelo(true)).toBe(QUERY_COM_MODELO);
    expect(serializarComModelo(false)).toBe("");
    expect(lerComModeloDoHash(comModeloNoHash("#/exclusivos", true))).toBe(
      true,
    );
    expect(
      lerComModeloDoHash(comModeloNoHash("#/marca/fiat?com_modelo=1", false)),
    ).toBe(false);
  });
});

describe("filtro-modelo (HTML)", () => {
  it("checkbox usa id, classes e aspas escapadas", () => {
    const html = htmlCheckboxComModelo({
      id: "mm-com-modelo",
      checked: true,
      qtdIgnorados: 12,
      dataAttr: true,
    });
    expect(html).toContain('id="mm-com-modelo"');
    expect(html).toContain("filtro-com-modelo");
    expect(html).toContain("mm-filtros-check");
    expect(html).toContain("rm-favoritas");
    expect(html).toContain(" checked");
    expect(html).toContain("data-com-modelo");
    expect(html).toContain(htmlRotuloIgnorarSemModelo());
    expect(html).toContain("filtro-com-modelo-qtd");
    expect(html).toContain("(12)");
    expect(html).toContain(`title="${DICA_COM_MODELO}"`);
  });

  it("details e nota fazem divulgação progressiva", () => {
    const detalhe = htmlDetalheComModelo("12 ignorados");
    expect(detalhe).toContain("filtro-com-modelo-detalhe");
    expect(detalhe).toContain("mm-filtros-detalhe");
    expect(detalhe).toContain("mm-com-modelo-detalhe");
    expect(detalhe).toContain("Detalhe do filtro");
    expect(detalhe).toContain("12 ignorados");
    expect(htmlNotaComModeloAtivo()).toContain(
      "Ignorando entradas &quot;Sem modelo informado&quot;.",
    );
    expect(htmlNotaComModeloAtivo()).toContain("mm-filtros-nota");
  });

  it("vazio amigável quando a marca só tem Sem modelo informado", () => {
    const vazio = htmlVazioModelosMarca({ comModelo: true, qtdIgnorados: 1 });
    expect(vazio).toContain("data-mm-modelos-vazio");
    expect(vazio).toContain("data-mm-mostrar-sem-modelo");
    expect(vazio).toContain("Incluir");
    expect(vazio).toContain(NOME_SEM_MODELO_INFORMADO);
    expect(
      htmlVazioModelosMarca({ comModelo: false, qtdIgnorados: 1 }),
    ).toContain("Nenhum modelo com nome definido");
    expect(
      htmlVazioModelosMarca({ comModelo: true, qtdIgnorados: 0 }),
    ).toContain("Nenhum modelo com nome definido");
  });
});

describe("filtro-modelo-moderno.css", () => {
  it("é importado pelo módulo e não por style.css/main.ts", () => {
    expect(modulo).toContain('import "./filtro-modelo-moderno.css"');
    expect(modulo).toContain('import "./mm-filtros-moderno.css"');
    const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");
    const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
    expect(style).not.toContain("filtro-modelo-moderno.css");
    expect(main).not.toContain("filtro-modelo-moderno.css");
    expect(style).not.toContain("mm-filtros-moderno");
    expect(main).not.toContain("mm-filtros-moderno");
  });

  it("ajuda de atalhos espelha o rótulo canônico sem importar dados-mm", () => {
    const ajuda = readFileSync(
      new URL("./atalhos-teclado.ts", import.meta.url),
      "utf8",
    );
    expect(ajuda).toContain(`Alternar ${ROTULO_IGNORAR_SEM_MODELO}`);
    expect(ajuda).not.toMatch(/from ["']\.\/dados-mm["']/);
    expect(ajuda).not.toMatch(/from ["']\.\/filtro-modelo["']/);
  });

  it("cobre label, details, nota, foco e print", () => {
    expect(css).toContain(".filtro-com-modelo");
    expect(css).toContain(".filtro-com-modelo-detalhe");
    expect(css).toContain(".filtro-com-modelo-nota");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media print");
    expect(css).toContain("prefers-reduced-motion");
  });
});
