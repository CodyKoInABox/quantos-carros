import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { htmlPerfilComparacaoLugares } from "./comparar-perfil";
import { decodificarDimensoes } from "./dim";
import type { MetaDim, NacionalDim } from "./dim";

const ler = <T>(p: string) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

const meta = ler<MetaDim>("dim/meta.json");
const nac = ler<NacionalDim>("dim/nacional.json");
const dims = ["SP", "RJ"].map((uf) => decodificarDimensoes(meta, nac.ufs[uf]));

const envolver = (titulo: string, linhas: string) =>
  `<table><thead><tr><th scope="col">${titulo}</th></tr></thead><tbody>${linhas}</tbody></table>`;

describe("nota de idade no perfil da comparação", () => {
  it("explica faixas com dados SENATRAN sem nome interno de planilha", () => {
    const html = htmlPerfilComparacaoLugares(
      meta,
      ["São Paulo", "Rio de Janeiro"],
      dims,
      envolver,
      { lugar: "estado", idade: true },
    );

    expect(html).toContain("Idade (ano de fabricação)");
    expect(html).toContain(
      "dados oficiais de ano de fabricação da SENATRAN, publicados separadamente das demais características",
    );
    expect(html).not.toContain("f_ano_fab_mod");
    expect(html).not.toContain("<code>");
    expect(html).not.toMatch(/planilhas de ano/i);
  });
});
