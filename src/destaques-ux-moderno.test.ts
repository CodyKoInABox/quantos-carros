/**
 * CSS/HTML moderno de Destaques / Descoberta: isolamento, a11y e regras
 * de produto (carros × motos, Sem modelo informado).
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import {
  ARIA_BREADCRUMB_DESTAQUES,
  ARIA_DESCOBERTA_DESTAQUES,
  HASH_DESTAQUES_EXCLUSIVOS_CARROS,
  HASH_DESTAQUES_EXCLUSIVOS_MOTOS,
  htmlBarraDescobertaDestaques,
  htmlBreadcrumbDestaques,
  htmlDescobertaDestaques,
  htmlOrientacaoDestaques,
  listarModelosExclusivosParaSorteio,
  sortearExclusivoDestaques,
  type ModeloExclusivoParaSorteio,
} from "./destaques-descoberta";
import { filtrarCartoesPorTema } from "./destaques-temas";
import {
  badgeTemaCartao,
  filtrarModelosInformados,
  htmlContextoComparacao,
  idsExclusivosSeparados,
  temaDoCartao,
} from "./destaques-ux";

const css = readFileSync(
  new URL("./destaques-ux-moderno.css", import.meta.url),
  "utf8",
);
const ux = readFileSync(new URL("./destaques-ux.ts", import.meta.url), "utf8");
const descoberta = readFileSync(
  new URL("./destaques-descoberta.ts", import.meta.url),
  "utf8",
);
const temas = readFileSync(
  new URL("./destaques-temas.ts", import.meta.url),
  "utf8",
);
const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");

describe("destaques-ux-moderno.css (isolamento)", () => {
  it("é importado pelos três módulos e não por style.css", () => {
    expect(ux).toContain('import "./destaques-ux-moderno.css"');
    expect(descoberta).toContain('import "./destaques-ux-moderno.css"');
    expect(temas).toContain('import "./destaques-ux-moderno.css"');
    expect(ux).not.toContain('import "./style.css"');
    expect(descoberta).not.toContain('import "./style.css"');
    expect(temas).not.toContain('import "./style.css"');
    expect(style).not.toContain("destaques-ux-moderno");
  });

  it("cobre cartões/descoberta: tabular-nums, foco, dark, mobile, motion e print", () => {
    expect(css).toContain(".dst-cartao");
    expect(css).toContain(".dst-orientacao");
    expect(css).toContain(".dst-breadcrumb");
    expect(css).toContain(".dst-descoberta-nav");
    expect(css).toContain(".dst-descoberta-atalho");
    expect(css).toContain("max-width: min(64rem, 100%)");
    expect(css).toContain(".dst-descoberta");
    expect(css).toContain(".dst-descoberta-btn");
    expect(css).toContain(".dst-badge");
    expect(css).toContain(".dst-numero");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/@media print[\s\S]*?\.dst-descoberta-nav/);
    expect(css).toMatch(/@media print[\s\S]*?\.dst-descoberta/);
    expect(css).toMatch(/@media print[\s\S]*?\.dst-acoes/);
    expect(css).toMatch(/@media print[\s\S]*?display:\s*none/);
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("max-width: 100%");
  });

  it("hierarquia escaneável: destaque, número, subtítulo e grade 64rem", () => {
    expect(css).toContain(".dst-destaque");
    expect(css).toContain(".dst-subtitulo");
    expect(css).toContain(".dst-meta");
    expect(css).toContain(".df-ui .dst-cartao .dst-numero");
    expect(css).toContain(".df-ui .dst-cartao .dst-destaque");
    expect(css).toContain(".df-ui .df-painel.dst-secao .dst-grade");
    expect(css).toContain("@media (min-width: 1200px)");
    expect(css).toMatch(/\.dst-cartao-titulo[\s\S]*?var\(--dst-ux-suave/);
    expect(css).toMatch(/\.dst-numero[\s\S]*?clamp\(/);
  });
});

describe("renderização e acessibilidade (badge / descoberta / contexto)", () => {
  it("badge expõe tema canônico e nunca 'Todos'", () => {
    const carros = badgeTemaCartao("carros-exclusivos");
    const motos = badgeTemaCartao("motos-exclusivas");
    const recordes = badgeTemaCartao("maior-frota");
    expect(carros).toContain('data-dst-tema-badge="carros-exclusivos"');
    expect(carros).toContain("Carros exclusivos");
    expect(motos).toContain('data-dst-tema-badge="motos-exclusivas"');
    expect(motos).toContain("Motos exclusivas");
    expect(recordes).toContain('data-dst-tema-badge="recordes"');
    expect(carros).not.toContain("Todos");
    expect(motos).not.toContain("Todos");
  });

  it("orientação: breadcrumb Início › Destaques com aria-current e atalhos separados", () => {
    const bc = htmlBreadcrumbDestaques();
    expect(bc).toContain(`aria-label="${ARIA_BREADCRUMB_DESTAQUES}"`);
    expect(bc).toContain(">Início</a>");
    expect(bc).toContain(">Destaques</a>");
    expect(bc).toContain('aria-current="page"');
    expect(bc.match(/aria-current="page"/g)?.length).toBe(1);

    const atalhos = htmlDescobertaDestaques();
    expect(atalhos).toContain(`aria-label="${ARIA_DESCOBERTA_DESTAQUES}"`);
    expect(atalhos).toContain(">Carros exclusivos</a>");
    expect(atalhos).toContain(">Motos exclusivas</a>");
    expect(atalhos).toContain(`href="${HASH_DESTAQUES_EXCLUSIVOS_CARROS}"`);
    expect(atalhos).toContain(`href="${HASH_DESTAQUES_EXCLUSIVOS_MOTOS}"`);
    expect(HASH_DESTAQUES_EXCLUSIVOS_CARROS).not.toBe(
      HASH_DESTAQUES_EXCLUSIVOS_MOTOS,
    );

    const topo = htmlOrientacaoDestaques();
    expect(topo).toContain("dst-orientacao");
    expect(topo).toContain("data-dst-breadcrumb");
    expect(topo).toContain('aria-current="page"');
    expect(topo).not.toContain(NOME_SEM_MODELO_INFORMADO);
  });

  it("barra Surpreenda-me separa carros/motos e usa labels acessíveis", () => {
    const html = htmlBarraDescobertaDestaques({
      temSurpresa: true,
      temCidade: true,
      temCarro: true,
      temMoto: false,
    });
    expect(html).toContain('aria-label="Surpreenda-me"');
    expect(html).toContain('aria-label="Sorteios rápidos"');
    expect(html).toContain("dst-descoberta-acoes");
    expect(html).toContain("Outros sorteios");
    expect(html).toContain("Carro exclusivo aleatório");
    expect(html).toContain("Moto exclusiva aleatória");
    expect(html).toContain("sem misturar motos");
    expect(html).toContain("sem misturar carros");
    expect(html).toMatch(/data-dst-moto-exclusiva-aleatoria[^>]*\sdisabled/);
    expect(html).toContain('aria-disabled="true"');
  });

  it("contexto omitido quando vazio e marcado quando presente", () => {
    expect(htmlContextoComparacao("")).toBe("");
    expect(htmlContextoComparacao("   ")).toBe("");
    const html = htmlContextoComparacao("Líder: Curitiba (PR)");
    expect(html).toContain('class="dst-contexto"');
    expect(html).toContain("data-dst-contexto");
    expect(html).toContain("Líder: Curitiba (PR)");
  });
});

describe("regras de produto nos módulos de destaques", () => {
  it("mantém carros e motocicletas estritamente separados", () => {
    const { carros, motos } = idsExclusivosSeparados();
    expect(carros).not.toBe(motos);
    expect(temaDoCartao(carros)).toBe("carros-exclusivos");
    expect(temaDoCartao(motos)).toBe("motos-exclusivas");
    expect(filtrarCartoesPorTema("carros-exclusivos").map((c) => c.id)).toEqual(
      [carros],
    );
    expect(filtrarCartoesPorTema("motos-exclusivas").map((c) => c.id)).toEqual([
      motos,
    ]);
  });

  it("exclui Sem modelo informado dos destaques nacionais", () => {
    const misturado = [
      {
        nome: NOME_SEM_MODELO_INFORMADO,
        slug: SLUG_SEM_MODELO_INFORMADO,
        total: 999,
      },
      { nome: "Onix", slug: "onix", total: 10 },
    ];
    expect(filtrarModelosInformados(misturado)).toEqual([
      { nome: "Onix", slug: "onix", total: 10 },
    ]);

    const carros: ModeloExclusivoParaSorteio[] = [
      {
        chave: "x/" + SLUG_SEM_MODELO_INFORMADO,
        nome: "X " + NOME_SEM_MODELO_INFORMADO,
        marcaSlug: "x",
        modeloSlug: SLUG_SEM_MODELO_INFORMADO,
      },
      {
        chave: "ferrari/488",
        nome: "Ferrari 488",
        marcaSlug: "ferrari",
        modeloSlug: "488",
      },
    ];
    for (let i = 0; i < 20; i++) {
      const s = sortearExclusivoDestaques(carros, undefined, () => i / 20);
      expect(s?.modeloSlug).not.toBe(SLUG_SEM_MODELO_INFORMADO);
      expect(s?.nome).not.toContain(NOME_SEM_MODELO_INFORMADO);
    }
    expect(listarModelosExclusivosParaSorteio).toBeTypeOf("function");
  });
});
