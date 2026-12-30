import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { REGIOES } from "./regiao-estado-base";
import {
  htmlNavPillsEstado,
  htmlNavPillsRegiao,
  htmlNavPillsTerritorio,
} from "./territorio-nav-pills";

const NOMES_UF: Record<string, string> = {
  AC: "Acre",
  AL: "Alagoas",
  AM: "Amazonas",
  AP: "Amapá",
  BA: "Bahia",
  CE: "Ceará",
  DF: "Distrito Federal",
  ES: "Espírito Santo",
  GO: "Goiás",
  MA: "Maranhão",
  MG: "Minas Gerais",
  MS: "Mato Grosso do Sul",
  MT: "Mato Grosso",
  PA: "Pará",
  PB: "Paraíba",
  PE: "Pernambuco",
  PI: "Piauí",
  PR: "Paraná",
  RJ: "Rio de Janeiro",
  RN: "Rio Grande do Norte",
  RO: "Rondônia",
  RR: "Roraima",
  RS: "Rio Grande do Sul",
  SC: "Santa Catarina",
  SE: "Sergipe",
  SP: "São Paulo",
  TO: "Tocantins",
};

const cssModerno = () =>
  readFileSync(
    new URL("./territorio-nav-pills-moderno.css", import.meta.url),
    "utf8",
  );
const moduloPills = () =>
  readFileSync(new URL("./territorio-nav-pills.ts", import.meta.url), "utf8");
const style = () =>
  readFileSync(new URL("./style.css", import.meta.url), "utf8");
const main = () => readFileSync(new URL("./main.ts", import.meta.url), "utf8");

describe("htmlNavPillsRegiao", () => {
  it("lista exatamente as 5 Grandes Regiões com links corretos", () => {
    const html = htmlNavPillsRegiao("sudeste");
    expect(html).toContain('aria-label="Outras regiões do Brasil"');
    expect(html).toMatch(
      /<nav class="lug-pilulas lug-nav-pills lug-ux-moderno"/,
    );

    const nomes = REGIOES.map((r) => r.nome);
    expect(nomes).toEqual([
      "Norte",
      "Nordeste",
      "Sudeste",
      "Sul",
      "Centro-Oeste",
    ]);
    expect(REGIOES).toHaveLength(5);

    for (const r of REGIOES) {
      expect(html).toContain(`href="#/regiao/${r.slug}"`);
      expect(html).toContain(`>${r.nome}</a>`);
    }

    const matches = html.match(/href="#\/regiao\//g) ?? [];
    expect(matches).toHaveLength(5);
  });

  it('marca a região atual com aria-current="page" e classe atual', () => {
    const html = htmlNavPillsRegiao("nordeste");
    expect(html).toContain(
      'href="#/regiao/nordeste" aria-current="page">Nordeste</a>',
    );
    expect(html).toContain('class="lug-pilula atual"');
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).not.toContain('href="#/regiao/sul" aria-current');
  });

  it("não inclui pills de estados (sem duplicar a faixa de UF)", () => {
    const html = htmlNavPillsRegiao("sul");
    expect(html).not.toContain("#/estado/");
    expect(html).not.toContain("Estados da região");
  });

  it("normaliza slug em maiúsculas", () => {
    const html = htmlNavPillsRegiao("CENTRO-OESTE");
    expect(html).toContain(
      'href="#/regiao/centro-oeste" aria-current="page">Centro-Oeste</a>',
    );
  });

  it("com tema, preserva a sub-rota em todos os links de região", () => {
    const html = htmlNavPillsRegiao("sudeste", "combustivel");
    for (const r of REGIOES) {
      expect(html).toContain(`href="#/regiao/${r.slug}/combustivel"`);
    }
    expect(html).toContain(
      'href="#/regiao/sudeste/combustivel" aria-current="page">Sudeste</a>',
    );
    expect(html).not.toContain('href="#/regiao/sul"');
    expect(html).not.toContain('href="#/regiao/norte"');
  });

  it("preserva exclusivos e histórico nas pills de região", () => {
    const exc = htmlNavPillsRegiao("sul", "exclusivos");
    expect(exc).toContain('href="#/regiao/sul/exclusivos" aria-current="page"');
    expect(exc).toContain('href="#/regiao/nordeste/exclusivos"');
    const hist = htmlNavPillsRegiao("norte", "historico");
    expect(hist).toContain(
      'href="#/regiao/norte/historico" aria-current="page"',
    );
    expect(hist).toContain('href="#/regiao/sudeste/historico"');
  });

  it("sem tema (undefined/null) mantém links do hub", () => {
    expect(htmlNavPillsRegiao("sul")).toContain('href="#/regiao/norte"');
    expect(htmlNavPillsRegiao("sul", null)).toContain('href="#/regiao/norte"');
    expect(htmlNavPillsRegiao("sul", undefined)).toContain(
      'href="#/regiao/norte"',
    );
  });
});

describe("htmlNavPillsEstado", () => {
  it("todos os estados de cada região somam 27 UFs sem duplicata", () => {
    const todas = REGIOES.flatMap((r) => r.ufs);
    expect(todas).toHaveLength(27);
    expect(new Set(todas).size).toBe(27);

    for (const r of REGIOES) {
      const html = htmlNavPillsEstado(r.ufs[0]!, NOMES_UF);
      expect(html).toContain(`aria-label="Estados da região ${r.nome}"`);
      for (const uf of r.ufs) {
        expect(html).toContain(`href="#/estado/${uf}"`);
      }
      const linksUf = html.match(/href="#\/estado\/[A-Z]{2}"/g) ?? [];
      expect(linksUf).toHaveLength(r.ufs.length);
      expect(new Set(linksUf).size).toBe(r.ufs.length);
    }
  });

  it("Sudeste: link discreto da região + pills ES, MG, RJ, SP", () => {
    const html = htmlNavPillsEstado("SP", NOMES_UF);
    expect(html).toContain(
      '<a class="lug-nav-pills-regiao" href="#/regiao/sudeste">Sudeste</a>',
    );
    expect(html).toContain('title="São Paulo"');
    expect(html).toContain('title="Rio de Janeiro"');
    expect(html).toContain('title="Minas Gerais"');
    expect(html).toContain('title="Espírito Santo"');

    for (const uf of ["ES", "MG", "RJ", "SP"]) {
      expect(html).toContain(`href="#/estado/${uf}"`);
    }
    expect(html.indexOf("ES")).toBeLessThan(html.indexOf("MG"));
    expect(html.indexOf("MG")).toBeLessThan(html.indexOf("RJ"));
    expect(html.indexOf("RJ")).toBeLessThan(html.indexOf(">SP<"));
  });

  it('marca o estado atual com aria-current="page"', () => {
    const html = htmlNavPillsEstado("rj", NOMES_UF);
    expect(html).toContain(
      'href="#/estado/RJ" title="Rio de Janeiro" aria-current="page">RJ</a>',
    );
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).not.toContain('href="#/estado/SP" aria-current');
  });

  it("não lista as 5 regiões como pills (sem duplicar a faixa de região)", () => {
    const html = htmlNavPillsEstado("MG", NOMES_UF);
    expect(html).not.toContain('aria-label="Outras regiões do Brasil"');
    const regioesComoPills = html.match(/class="lug-pilula[^"]*"[^>]*>Norte</);
    expect(regioesComoPills).toBeNull();
    expect(html.match(/href="#\/regiao\//g)).toHaveLength(1);
  });

  it("UF desconhecida devolve string vazia", () => {
    expect(htmlNavPillsEstado("XX", NOMES_UF)).toBe("");
  });

  it("com tema, preserva nos pills de UF e no link da região", () => {
    const html = htmlNavPillsEstado("SP", NOMES_UF, "cores");
    expect(html).toContain(
      '<a class="lug-nav-pills-regiao" href="#/regiao/sudeste/cores">Sudeste</a>',
    );
    for (const uf of ["ES", "MG", "RJ", "SP"]) {
      expect(html).toContain(`href="#/estado/${uf}/cores"`);
    }
    expect(html).toContain(
      'href="#/estado/SP/cores" title="São Paulo" aria-current="page">SP</a>',
    );
    expect(html).not.toContain('href="#/estado/RJ"');
    expect(html).not.toContain('href="#/regiao/sudeste"');
  });

  it("preserva exclusivos e histórico nos pills de estado", () => {
    const exc = htmlNavPillsEstado("RJ", NOMES_UF, "exclusivos");
    expect(exc).toContain(
      '<a class="lug-nav-pills-regiao" href="#/regiao/sudeste/exclusivos">Sudeste</a>',
    );
    expect(exc).toContain(
      'href="#/estado/RJ/exclusivos" title="Rio de Janeiro" aria-current="page"',
    );
    expect(exc).toContain('href="#/estado/SP/exclusivos"');
    const hist = htmlNavPillsEstado("BA", NOMES_UF, "historico");
    expect(hist).toContain(
      '<a class="lug-nav-pills-regiao" href="#/regiao/nordeste/historico">Nordeste</a>',
    );
    expect(hist).toContain(
      'href="#/estado/BA/historico" title="Bahia" aria-current="page"',
    );
  });

  it("sem tema (undefined/null) mantém links do hub", () => {
    expect(htmlNavPillsEstado("SP", NOMES_UF)).toContain('href="#/estado/RJ"');
    expect(htmlNavPillsEstado("SP", NOMES_UF, null)).toContain(
      'href="#/estado/RJ"',
    );
    expect(htmlNavPillsEstado("SP", NOMES_UF, undefined)).toContain(
      'href="#/regiao/sudeste"',
    );
  });
});

describe("htmlNavPillsTerritorio", () => {
  it("delega para região ou estado sem misturar as duas faixas", () => {
    const regiao = htmlNavPillsTerritorio({ tipo: "regiao", chave: "norte" });
    const estado = htmlNavPillsTerritorio(
      { tipo: "estado", chave: "AM" },
      NOMES_UF,
    );
    expect(regiao).toBe(htmlNavPillsRegiao("norte"));
    expect(estado).toBe(htmlNavPillsEstado("AM", NOMES_UF));
    expect(regiao).not.toContain("#/estado/");
    expect(estado).not.toContain('aria-label="Outras regiões do Brasil"');
    expect(estado).not.toContain('class="lug-pilula">Nordeste</a>');
    expect(estado).toContain('class="lug-nav-pills-regiao"');
  });

  it("repassa o tema ativo para região e estado", () => {
    const regiao = htmlNavPillsTerritorio(
      { tipo: "regiao", chave: "sudeste" },
      {},
      "combustivel",
    );
    const estado = htmlNavPillsTerritorio(
      { tipo: "estado", chave: "SP" },
      NOMES_UF,
      "cores",
    );
    expect(regiao).toBe(htmlNavPillsRegiao("sudeste", "combustivel"));
    expect(estado).toBe(htmlNavPillsEstado("SP", NOMES_UF, "cores"));
    expect(regiao).toContain('href="#/regiao/sul/combustivel"');
    expect(estado).toContain('href="#/estado/RJ/cores"');
    expect(estado).toContain('href="#/regiao/sudeste/cores"');
  });
});

describe("CSS moderno da faixa lug-nav-pills", () => {
  it("é importado por territorio-nav-pills e não por style.css/main.ts", () => {
    expect(moduloPills()).toContain(
      'import "./territorio-nav-pills-moderno.css"',
    );
    expect(moduloPills()).toContain('import "./territorio-ux-moderno.css"');
    expect(style()).not.toContain("territorio-nav-pills-moderno.css");
    expect(style()).not.toContain("territorio-ux-moderno.css");
    expect(main()).not.toContain("territorio-nav-pills-moderno.css");
    expect(main()).not.toContain("territorio-ux-moderno.css");
  });

  it("scroll/wrap mobile 360–768px, alvos ≥44px e oculto na impressão", () => {
    const texto = cssModerno();
    expect(texto).toMatch(
      /\.lug-nav-pills-rolagem \{[\s\S]*?max-width:\s*100%/,
    );
    expect(texto).toMatch(
      /\.lug-nav-pills \.lug-pilula \{[\s\S]*?min-height:\s*44px/,
    );
    expect(texto).toMatch(
      /\.lug-nav-pills \.lug-pilula \{[\s\S]*?min-width:\s*44px/,
    );
    expect(texto).toMatch(/@media \(max-width: 768px\)/);
    expect(texto).toMatch(
      /@media \(max-width: 768px\)[\s\S]*?\.lug-nav-pills-rolagem \{[\s\S]*?overflow-x:\s*auto/,
    );
    expect(texto).toMatch(/@media \(max-width: 360px\)/);
    expect(texto).toMatch(
      /@media \(max-width: 360px\)[\s\S]*?\.lug-nav-pills-rolagem \{[\s\S]*?overflow-x:\s*auto/,
    );
    expect(texto).toMatch(
      /@media print[\s\S]*?\.lug-nav-pills[\s\S]*?display:\s*none !important/,
    );
  });

  it("sticky das seções: blur, hairline, ativo nítido e scroll 768px", () => {
    const texto = cssModerno();
    expect(texto).toMatch(/\.lug-nav-secoes \{[\s\S]*?position:\s*sticky/);
    expect(texto).toMatch(
      /\.lug-nav-secoes \{[\s\S]*?backdrop-filter:\s*blur\(12px\)/,
    );
    expect(texto).toMatch(
      /\.lug-nav-secoes \{[\s\S]*?border-bottom:\s*1px solid/,
    );
    expect(texto).toMatch(
      /\.lug-nav-secoes \.mun-nav-pill\[aria-pressed="true"\] \{[\s\S]*?background:\s*var\(--cor-acento\)/,
    );
    expect(texto).toMatch(
      /\.lug-nav-secoes \.mun-nav-pill:focus-visible \{[\s\S]*?outline:\s*2px solid/,
    );
    expect(texto).toMatch(
      /@media \(max-width: 768px\)[\s\S]*?\.lug-nav-secoes \.mun-nav-secoes-rolagem \{[\s\S]*?overflow-x:\s*auto/,
    );
    expect(texto).toMatch(
      /@media \(max-width: 768px\)[\s\S]*?\.lug-nav-secoes \{[\s\S]*?overflow-x:\s*hidden/,
    );
    expect(texto).toMatch(
      /html\[data-tema="escuro"\][\s\S]*?\.lug-nav-secoes[\s\S]*?border-bottom-color/,
    );
  });

  it("contraste AA no estado atual (claro/escuro via tokens)", () => {
    const texto = cssModerno();
    expect(texto).toMatch(
      /\.lug-nav-pills \.lug-pilula\.atual[\s\S]*?background:\s*var\(--cor-acento\)/,
    );
    expect(texto).toMatch(
      /\.lug-nav-pills \.lug-pilula\.atual[\s\S]*?color:\s*var\(--cor-sobre-acento\)/,
    );
    expect(texto).toMatch(
      /\.lug-nav-pills \.lug-pilula \{[\s\S]*?color:\s*var\(--cor-link\)/,
    );
    expect(texto).toMatch(/data-tema="escuro"/);
    expect(texto).toMatch(
      /html\[data-tema="escuro"\][\s\S]*?\.lug-pilula\.atual[\s\S]*?color:\s*var\(--cor-sobre-acento\)/,
    );
  });

  it("anel de foco só em :focus-visible e respeita prefers-reduced-motion", () => {
    const texto = cssModerno();
    expect(texto).toMatch(
      /\.lug-nav-pills \.lug-pilula:focus-visible \{[\s\S]*?outline:\s*2px solid/,
    );
    expect(texto).toMatch(
      /\.lug-nav-pills \.lug-pilula:focus:not\(:focus-visible\)/,
    );
    expect(texto).toMatch(
      /@media \(prefers-reduced-motion: reduce\)[\s\S]*?\.lug-nav-pills \.lug-pilula[\s\S]*?transition:\s*none/,
    );
  });
});
