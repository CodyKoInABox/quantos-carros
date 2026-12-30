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

const fonte = readFileSync(
  new URL("./exclusivos-perfil-local.ts", import.meta.url),
  "utf8",
);
const css = readFileSync(
  new URL("./exclusivos-detalhe-moderno.css", import.meta.url),
  "utf8",
);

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
    expect(html).toContain("dados oficiais da SENATRAN por município/UF");
    expect(html).not.toContain("planilhas oficiais");
    expect(html).not.toContain("fonte: planilhas");
    expect(html).toContain("#/pesquisa");
    expect(html).toContain("marca=ferrari");
    expect(html).toContain("exc-perfil-kpis");
    expect(html).toContain("exc-perfil-mais");
    expect(html).toContain("<details");
    expect(html).toContain("Mais detalhes da frota local");
    expect(html).toContain("exc-perfil-extras");
    // KPIs acima da dobra; extras sob demanda.
    expect(html.indexOf("exc-perfil-kpis")).toBeLessThan(
      html.indexOf("exc-perfil-mais"),
    );
    expect(html.indexOf("exc-perfil-mais")).toBeLessThan(
      html.indexOf("exc-perfil-extras"),
    );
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

describe("copy do perfil local", () => {
  it("usa dados oficiais da SENATRAN em vez de jargão de planilhas", () => {
    expect(fonte).toContain("dados oficiais da SENATRAN por município/UF");
    expect(fonte).not.toContain("planilhas oficiais");
    expect(fonte).not.toContain("fonte: planilhas");
  });
});

describe("CSS/a11y do perfil local", () => {
  it("importa exclusivos-detalhe-moderno.css e não style.css", () => {
    expect(fonte).toContain('import "./exclusivos-detalhe-moderno.css"');
    expect(fonte).not.toContain('import "./style.css"');
    expect(css).toContain(".exc-perfil-local");
    expect(css).toContain(".exc-perfil-mais");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
  });
});
