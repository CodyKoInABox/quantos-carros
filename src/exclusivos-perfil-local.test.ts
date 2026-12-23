import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodificarDimensoes, type MetaDim, type NacionalDim } from "./dim";
import {
  agregarUfComoMunicipio,
  htmlPerfilLocalExclusivo,
  resumirPerfilLocal,
} from "./exclusivos-perfil-local";

const ler = <T>(p: string): T =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  ) as T;

describe("resumirPerfilLocal", () => {
  it("resume cor/ano/potência/combustível/espécie de um município real", () => {
    const meta = ler<MetaDim>("dim/meta.json");
    const uf = ler<{
      uf: string;
      municipios: Record<string, Record<string, number[]>>;
    }>("dim/uf/SP.json");
    const dims = decodificarDimensoes(meta, uf.municipios["3550308"]);
    expect(dims).not.toBeNull();
    const resumo = resumirPerfilLocal(meta, dims!, {
      tipo: "municipio",
      codigo: "3550308",
      uf: "SP",
      nome: "São Paulo",
    });
    expect(resumo.totalFrota).toBeGreaterThan(0);
    expect(resumo.topCores.length).toBeGreaterThan(0);
    expect(resumo.potenciaAlta.acima500.slug).toBe("acima-500");
    expect(resumo.especie.colecao.slug).toBe("colecao");
    expect(resumo.combustivel.eletricosHibridos.qtd).toBeGreaterThanOrEqual(0);

    const html = htmlPerfilLocalExclusivo(resumo, { marcaSlug: "ferrari" });
    expect(html).toContain("Perfil oficial da frota em São Paulo, SP");
    expect(html).toContain("SENATRAN não divulga cor/ano por modelo");
    expect(html).toContain("#/pesquisa");
    expect(html).toContain("marca=ferrari");
  });

  it("agrega UF a partir dos municípios + anos nacionais", () => {
    const meta = ler<MetaDim>("dim/meta.json");
    const uf = ler<{
      uf: string;
      municipios: Record<string, Record<string, number[]>>;
    }>("dim/uf/SC.json");
    const nacional = ler<NacionalDim>("dim/nacional.json");
    const dims = agregarUfComoMunicipio(meta, uf, nacional, "SC");
    expect(dims).not.toBeNull();
    const resumo = resumirPerfilLocal(meta, dims!, {
      tipo: "uf",
      uf: "SC",
      nome: "Santa Catarina",
    });
    expect(resumo.totalFrota).toBeGreaterThan(0);
    expect(resumo.escopo.tipo).toBe("uf");
  });
});
