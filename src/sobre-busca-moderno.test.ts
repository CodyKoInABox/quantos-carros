/**
 * CSS/HTML moderno de `#/sobre` e da Busca Global (Ctrl+K).
 * Arquivo isolado — não edita style.css.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { markupBuscaGlobal } from "./busca-global";
import {
  GUIA_POR_ONDE_COMECAR,
  htmlCartoesFontesPrincipais,
  htmlSobre,
} from "./pagina-sobre";
import type { Dados } from "./dados";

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
  new URL("./sobre-busca-moderno.css", import.meta.url),
  "utf8",
);
const sobreModulo = readFileSync(
  new URL("./pagina-sobre.ts", import.meta.url),
  "utf8",
);
const buscaModulo = readFileSync(
  new URL("./busca-global.ts", import.meta.url),
  "utf8",
);

describe("sobre-busca-moderno.css", () => {
  it("é importado pelos módulos editados e não por style.css", () => {
    expect(sobreModulo).toContain('import "./sobre-busca-moderno.css"');
    expect(buscaModulo).toContain('import "./sobre-busca-moderno.css"');
    expect(sobreModulo).not.toContain('import "./style.css"');
    expect(buscaModulo).not.toContain('import "./style.css"');
  });

  it("cobre #/sobre: cartões, details, tabular-nums, links e print", () => {
    expect(css).toContain(".sobre-moderno");
    expect(css).toContain(".sobre-fontes-grade");
    expect(css).toContain(".sobre-fonte-card");
    expect(css).toContain(".sobre-fonte-desc a");
    expect(css).toContain(".sobre-ui-detalhe");
    expect(css).toMatch(
      /\.sobre-moderno \.sobre-ui-detalhe-sumario \{[\s\S]*?grid-template-columns:\s*auto/,
    );
    expect(css).toContain("tabular-nums");
    expect(css).toMatch(
      /\.sobre-moderno a(?::visited)?\s*\{[^}]*text-decoration:\s*none/s,
    );
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/@media print[\s\S]*?\.sobre-moderno/);
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toMatch(/data-tema="escuro"/);
  });

  it("cobre Busca Global: campo, badges, rodapé, mobile e print", () => {
    expect(css).toContain(".busca-global-moderna");
    expect(css).toContain(".busca-global-campo");
    expect(css).toContain(".busca-global-item-detalhe");
    expect(css).toContain(".busca-global-esc");
    expect(css).toContain(".busca-global-rodape");
    expect(css).toContain(".busca-global-vazio-titulo");
    expect(css).toContain(".busca-global-vazio-dica");
    expect(css).toContain("::backdrop");
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*?\.busca-global-rodape \{\s*display:\s*none/,
    );
    expect(css).toMatch(/@media \(max-width:\s*360px\)/);
    expect(css).toMatch(
      /@media print[\s\S]*?\.busca-global(?:\.busca-global-moderna|-moderna)/,
    );
  });
});

describe("HTML moderno de #/sobre", () => {
  const html = htmlSobre(dados, metas, Object.keys(municipios).length);

  it("marca o wrapper com sobre-moderno e cartões SENATRAN/IBGE", () => {
    expect(html).toContain(
      'class="sobre-ui sobre-moderno sobre-pagina sobre-a11y-ux sobre-leitura"',
    );
    expect(html).toContain("sobre-fontes-grade");
    expect(html).toContain("sobre-fonte-card");
    expect(html).toContain("SENATRAN");
    expect(html).toContain("IBGE");
    expect(html).toContain("sobre-fonte-selo");
    expect(html).toContain("Frota");
    expect(html).toContain("Território");
  });

  it("mantém divulgação progressiva nos detalhes técnicos", () => {
    expect(html).toContain('class="sobre-ui-detalhe"');
    expect(html).toContain("Dicionário de fontes oficiais");
    expect(html).toContain("Planilhas separadas (sem cruzamento individual)");
    expect(html).toContain("Páginas estáticas de SEO");
    expect(html).toContain("Detalhes das funcionalidades");
    expect(html).not.toMatch(/<details class="sobre-ui-detalhe" open/);
  });

  it("htmlCartoesFontesPrincipais usa datas reais dos metadados", () => {
    const cards = htmlCartoesFontesPrincipais(dados, metas);
    expect(cards).toContain("sobre-fonte-meta");
    expect(cards).toContain(String(meta.populacao.ano));
    expect(cards).toMatch(/Referência|publicado|série/);
    expect(GUIA_POR_ONDE_COMECAR.length).toBeGreaterThan(0);
  });
});

describe("markup moderno da Busca Global", () => {
  it("aplica classe moderna, Esc elegante e badge de tipo", () => {
    const html = markupBuscaGlobal();
    expect(html).toContain('class="busca-global busca-global-moderna"');
    expect(html).toContain('class="busca-global-esc"');
    expect(html).toContain(">Esc</kbd>");
    expect(html).toContain('role="combobox"');
    expect(html).toContain('aria-controls="busca-global-lista"');
    expect(html).toContain('class="busca-global-rodape"');
  });
});
