/**
 * CSS/HTML de ritmo de leitura do bloco fontes/metodologia em `#/sobre`.
 * Arquivo isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Dados } from "./dados";
import {
  htmlCartoesFontesPrincipais,
  htmlResumoRapidoLeitura,
  htmlSobre,
} from "./pagina-sobre";

const ler = (p: string) =>
  JSON.parse(
    readFileSync(new URL("../public/data/" + p, import.meta.url), "utf8"),
  );

(globalThis as { window?: unknown }).window ??= {
  location: { pathname: "/quantos-carros/", search: "" },
};

const meta = ler("meta.json");
const municipios = ler("municipios.json");
const dados = { meta, municipios } as unknown as Dados;
const metas = {
  historico: ler("historico/meta.json"),
  mm: ler("mm/indice.json"),
  dim: ler("dim/meta.json"),
};

const css = readFileSync(
  new URL("./sobre-leitura-moderno.css", import.meta.url),
  "utf8",
);
const sobreModulo = readFileSync(
  new URL("./pagina-sobre.ts", import.meta.url),
  "utf8",
);
const styleModulo = readFileSync(
  new URL("./style.css", import.meta.url),
  "utf8",
);
const mainModulo = readFileSync(new URL("./main.ts", import.meta.url), "utf8");

describe("sobre-leitura-moderno.css", () => {
  it("é importado por pagina-sobre.ts e não por style.css / main.ts", () => {
    expect(sobreModulo).toContain('import "./sobre-leitura-moderno.css"');
    expect(
      sobreModulo.indexOf('import "./sobre-leitura-moderno.css"'),
    ).toBeGreaterThan(
      sobreModulo.indexOf('import "./sobre-a11y-ux-moderno.css"'),
    );
    expect(sobreModulo).not.toContain('import "./style.css"');
    expect(styleModulo).not.toContain("sobre-leitura-moderno");
    expect(mainModulo).not.toContain("sobre-leitura-moderno");
    expect(css).not.toMatch(/@import\s+["'].*style\.css/);
    expect(css).not.toMatch(/@import\s+["'].*design-system\.css/);
  });

  it("cobre medida de leitura, resumo, escuro, 360px, motion e print", () => {
    expect(css).toContain(".sobre-ui.sobre-leitura");
    expect(css).toContain(".sobre-leitura-resumo");
    expect(css).toContain(".sobre-leitura-mes-valor");
    expect(css).toContain(".sobre-leitura-fontes-linha");
    expect(css).toContain(".sobre-leitura-dica");
    expect(css).toContain(".sobre-leitura-secao");
    // Medida confortável (~68–72ch) harmonizada na coluna de 64rem.
    expect(css).toMatch(/--sl-medida:\s*min\(\s*7[0-2]ch/);
    expect(css).toContain("64rem");
    expect(css).toContain("tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 900px)");
    expect(css).toMatch(/data-tema="escuro"/);
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*?\.sobre-leitura-dica[\s\S]*?display:\s*none/,
    );
    expect(css).toContain("overflow-x: clip");
    // Separação limpa entre blocos de metodologia / fontes / perguntas.
    expect(css).toMatch(
      /\.sobre-leitura-secao\s*\{[\s\S]*?border-top:\s*1px solid/,
    );
    expect(css).toMatch(
      /\.sobre-lista li \+ li[\s\S]*?border-top:\s*1px solid/,
    );
  });
});

describe("HTML de leitura em #/sobre (fontes / metodologia)", () => {
  const html = htmlSobre(dados, metas, Object.keys(municipios).length);

  it("marca wrapper e seções de fontes/cuidados para o CSS de leitura", () => {
    expect(html).toContain(
      'class="sobre-ui sobre-moderno sobre-pagina sobre-a11y-ux sobre-leitura"',
    );
    expect(html).toContain('id="sobre-fontes"');
    expect(html).toContain("sobre-leitura-secao");
    expect(html).toContain('id="sobre-cuidados"');
    expect(html).toMatch(
      /id="sobre-fontes"[^>]*sobre-leitura-secao|sobre-leitura-secao[^>]*id="sobre-fontes"/,
    );
    expect(html).toMatch(
      /id="sobre-cuidados"[^>]*sobre-leitura-secao|sobre-leitura-secao[^>]*id="sobre-cuidados"/,
    );
  });

  it("destaca resumo rápido com mês de referência e fontes reais", () => {
    expect(html).toContain("sobre-leitura-resumo");
    expect(html).toContain('aria-label="Resumo rápido das fontes"');
    expect(html).toContain("sobre-leitura-mes-valor");
    expect(html).toContain("Mês de referência");
    expect(html).toContain("sobre-leitura-fontes-linha");
    expect(html).toContain("SENATRAN (frota)");
    expect(html).toContain("IBGE (malha e população");
    expect(html).toContain("RENAVAM (marcas e modelos");
    expect(html).toContain("sobre-leitura-dica");
  });

  it("mantém divulgação progressiva fechada no bloco metodológico", () => {
    expect(html).toContain("Dicionário de fontes oficiais");
    expect(html).toContain("Planilhas separadas (sem cruzamento individual)");
    expect(html).toContain("Páginas estáticas de SEO");
    expect(html).toContain("scripts/gerar-seo-estatico.mjs");
    expect(html).toContain("Limitações e particularidades");
    expect(html).not.toMatch(/<details class="sobre-ui-detalhe" open/);
    const abertos = html.match(/<details\b[^>]*\bopen\b/g) ?? [];
    expect(abertos).toHaveLength(0);
  });

  it("htmlResumoRapidoLeitura usa só metadados reais (sem inventar datas)", () => {
    const resumo = htmlResumoRapidoLeitura(dados, metas);
    expect(resumo).toContain("sobre-leitura-resumo");
    expect(resumo).toContain(String(meta.populacao.ano));
    expect(resumo).toContain("SENATRAN");
    expect(resumo).toContain("IBGE");
    expect(resumo).toContain("RENAVAM");
    // Não vaza ISO cru do mês de referência no resumo.
    expect(resumo).not.toMatch(/>\s*20\d{2}-\d{2}\s*</);
    if (meta.senatran.modificado_em) {
      expect(resumo).toContain("publicado em");
    }
    const cards = htmlCartoesFontesPrincipais(dados, metas);
    expect(cards).toContain("sobre-fonte-card");
  });
});
