import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Dados } from "./dados";
import { htmlSobre } from "./pagina-sobre";
import { HASH_PESQUISA } from "./rotas";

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
const dados = { meta, municipios } as unknown as Dados;
const metas = {
  historico: ler("historico/meta.json"),
  mm: ler("mm/indice.json"),
  dim: ler("dim/meta.json"),
};

describe("cartão Busca global em #/sobre", () => {
  it("usa link legível para a página de pesquisa, sem hash bruto na prosa", () => {
    const html = htmlSobre(dados, metas, totalMunicipios);

    expect(html).toContain("Busca global");
    expect(html).toContain(`<a href="${HASH_PESQUISA}">página de pesquisa</a>`);
    const buscaGlobal = /sobre-atalho-teclado[\s\S]*?<\/li>/.exec(html)?.[0];
    expect(buscaGlobal).toBeTruthy();
    expect(buscaGlobal).toContain(">página de pesquisa</a>");
    expect(buscaGlobal).not.toMatch(/>#\/pesquisa</);
    expect(buscaGlobal).not.toMatch(/consultas de\s*#\/pesquisa/i);
  });
});

describe("prosa limpa em #/sobre (hashes e jargão)", () => {
  const html = htmlSobre(dados, metas, totalMunicipios);

  /** Trecho de "Detalhes das funcionalidades" — onde a prosa foi limpa. */
  const detalhesFuncionalidades = (() => {
    const m =
      /Detalhes das funcionalidades[\s\S]*?<\/details>/.exec(html) ??
      /id="sobre-explorar"[\s\S]*?<\/section>/.exec(html);
    return m?.[0] ?? "";
  })();

  it("explica planilhas separadas sem jargão de interseção inventada", () => {
    expect(html).toContain("sem cruzar dimensões diferentes entre si");
    expect(html).not.toContain("sem inventar a interseção entre dimensões");
  });

  it("usa prosa legível na Pesquisa avançada, favoritos e atalhos", () => {
    expect(detalhesFuncionalidades).toBeTruthy();
    expect(detalhesFuncionalidades).toContain(
      "A Pesquisa avançada aceita linguagem natural em português",
    );
    expect(detalhesFuncionalidades).toContain(
      "totais oficiais publicados pela SENATRAN",
    );
    expect(detalhesFuncionalidades).toContain(
      "favoritos salvos no navegador (até 20 itens)",
    );
    expect(detalhesFuncionalidades).toContain(
      "nos 5 comparadores e em Exclusivos",
    );
    expect(detalhesFuncionalidades).toContain(
      "na página do município ou na seleção do mapa",
    );
    expect(detalhesFuncionalidades).toContain(
      ">Pesquisa</a> (além da busca global <kbd>Ctrl</kbd>+<kbd>K</kbd> e na Home), páginas de marcas e modelos,",
    );
  });

  it("não inclui #/pesquisa, qc-favoritos nem sem cruzamentos inventados na prosa limpa", () => {
    expect(detalhesFuncionalidades).toBeTruthy();
    // Hashes/jargão removidos da prosa desta seção (hrefs de <a> podem
    // continuar apontando para HASH_*; o que não deve aparecer é o texto cru).
    const prosa = detalhesFuncionalidades
      .replace(/<a\b[^>]*>[\s\S]*?<\/a>/gi, " ")
      .replace(/<[^>]+>/g, " ");
    expect(prosa).not.toContain("#/pesquisa");
    expect(prosa).not.toContain("qc-favoritos");
    expect(prosa).not.toContain("sem cruzamentos inventados");
    expect(html).not.toContain("sem cruzamentos inventados");
    expect(html).not.toContain("A Pesquisa avançada (#/pesquisa)");
    expect(html).not.toContain("até 20 em qc-favoritos");
    expect(html).not.toContain("favoritos locais tipados");
    expect(html).not.toContain("<code>#/pesquisa</code> + busca global");
    expect(html).not.toContain("<code>#/marca/&lt;slug&gt;</code>");
    expect(html).not.toContain(
      "<code>#/modelo/&lt;marca&gt;/&lt;modelo&gt;</code>",
    );
    expect(html).not.toContain("#/municipio/&lt;ibge&gt; ou seleção do mapa");
  });
});
