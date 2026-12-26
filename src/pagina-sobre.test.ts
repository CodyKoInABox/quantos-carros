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
