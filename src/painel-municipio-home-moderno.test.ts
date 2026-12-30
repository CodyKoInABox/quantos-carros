/**
 * CSS isolado do painel/sheet de município na Home + divulgação progressiva.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { htmlCartaoMapaMobile } from "./cartao-mapa-mobile";

const dir = dirname(fileURLToPath(import.meta.url));
const ler = (arquivo: string) => readFileSync(join(dir, arquivo), "utf8");

const css = ler("painel-municipio-home-moderno.css");
const cartaoModulo = ler("cartao-mapa-mobile.ts");
const main = ler("main.ts");
const style = ler("style.css");
const homeMapa = ler("home-mapa-ui.css");
const mapaMobileUx = ler("mapa-mobile-ux-moderno.css");
const rodape = ler("rodape-moderno.css");

const IMPORT_CSS = 'import "./painel-municipio-home-moderno.css"';

describe("painel-municipio-home-moderno.css (isolamento)", () => {
  it("é importado pelo módulo do cartão e não por style/main/rodape", () => {
    expect(cartaoModulo).toContain(IMPORT_CSS);
    expect(main).not.toContain("painel-municipio-home-moderno");
    expect(style).not.toContain("painel-municipio-home-moderno");
    expect(rodape).not.toContain("painel-municipio-home-moderno");
    expect(homeMapa).not.toContain("painel-municipio-home-moderno");
    expect(mapaMobileUx).not.toContain("painel-municipio-home-moderno");
  });

  it("entra depois de mapa-card-moderno (vence no cascade)", () => {
    const iCard = cartaoModulo.indexOf('import "./mapa-card-moderno.css"');
    const iPainel = cartaoModulo.indexOf(IMPORT_CSS);
    expect(iCard).toBeGreaterThan(-1);
    expect(iPainel).toBeGreaterThan(iCard);
  });

  it("não define regras de select do mapa nem do rodapé", () => {
    expect(css).not.toContain("#tipo");
    expect(css).not.toContain("#rodape");
    expect(css).not.toContain(".rodape");
    expect(css).not.toMatch(/^\s*#tipo\b/m);
    // Arquivos vizinhos permanecem donos das regras de #tipo.
    expect(homeMapa).toMatch(/#tipo/);
  });
});

describe("painel-municipio-home-moderno.css (visual)", () => {
  it("cabeçalho limpo: nome, local, fechar confortável e favorito discreto", () => {
    expect(css).toContain(".mapa-palco .info-cabecalho");
    expect(css).toContain(".mapa-palco .info-nome");
    expect(css).toContain(".mapa-palco .info-local");
    expect(css).toContain(".mapa-palco .info-fechar");
    expect(css).toMatch(
      /\.mapa-palco \.info-fechar\s*\{[\s\S]*?width:\s*2\.5rem[\s\S]*?height:\s*2\.5rem/s,
    );
    expect(css).toContain(
      ".mapa-palco .info-cabecalho-acoes .btn-favorito.info-favorito",
    );
    expect(css).toMatch(/--pmh-texto|--pmh-suave|--pmh-anel/);
  });

  it("KPIs com hierarquia tipográfica e tabular-nums, menos ruído de caixa", () => {
    expect(css).toContain(".mapa-palco .info .info-principal");
    expect(css).toContain(".mapa-palco .info.info--sheet .info-principal");
    expect(css).toContain(".mapa-palco .info-principal-valor");
    expect(css).toContain(".mapa-palco .info-metrica-valor");
    expect(css).toMatch(
      /\.mapa-palco \.info-principal-valor\s*\{[\s\S]*?font-variant-numeric:\s*tabular-nums/s,
    );
    expect(css).toMatch(
      /\.mapa-palco \.info-metrica-valor\s*\{[\s\S]*?font-variant-numeric:\s*tabular-nums/s,
    );
    expect(css).toMatch(
      /\.mapa-palco \.info\.info--sheet \.info-principal\s*\{[\s\S]*?background:\s*transparent[\s\S]*?border:\s*0/s,
    );
  });

  it("largo (>600px, incl. toque): conteúdo rolável e cresce com Mais opções", () => {
    expect(css).toMatch(
      /@media \(min-width:\s*601px\)[\s\S]*?\.info-conteudo[\s\S]*?overflow-y:\s*auto/s,
    );
    expect(css).toContain(":has(.info-mais[open])");
    expect(css).toMatch(
      /@media \(min-width:\s*601px\)[\s\S]*?max-height:\s*min\(58vh,\s*28rem\)/s,
    );
    // Folga ≥44px acima do rodapé — não depende de (hover: hover).
    expect(css).toMatch(
      /@media \(min-width:\s*601px\)[\s\S]*?bottom:\s*max\(\s*44px/s,
    );
  });

  it("CTA Abrir ficha evidente; secundárias sob Mais opções", () => {
    expect(css).toContain(".mapa-palco .info-link-ficha");
    expect(css).toContain(".mapa-palco .info-mais");
    expect(css).toContain(".mapa-palco .info-mais-corpo .info-link");
    expect(css).toMatch(
      /\.mapa-palco \.info-acoes\s*\{[\s\S]*?flex-direction:\s*column/s,
    );
    expect(css).toMatch(
      /\.mapa-palco \.info-acoes \.info-link\s*\{[\s\S]*?width:\s*100%/s,
    );
  });

  it("mobile ≤600px / 360px: sheet confortável acima da nav, sem overflow", () => {
    expect(css).toContain("@media (max-width: 600px)");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("--altura-nav-mobile");
    expect(css).toContain("env(safe-area-inset-bottom");
    expect(css).toMatch(/overflow-x:\s*clip/);
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*?max-width:\s*100%/s,
    );
    // Fallback 58px + safe-area; padding interno no corpo rolável.
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*?var\(--altura-nav-mobile,\s*58px\)/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*?\.info-conteudo[\s\S]*?overflow-y:\s*auto/s,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*?\.info-conteudo[\s\S]*?padding-bottom:\s*max\(0\.5rem/s,
    );
    // Open inicial ~52dvh (+56px vs 45dvh) p/ caber "Mais opções" sem scroll.
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*?\.info--expandido\s*\{[\s\S]*?--info-sheet-altura:\s*min\(\s*52dvh/s,
    );
  });

  it("largo (>600px): cartão compacto com respiro acima do rodapé", () => {
    expect(css).toMatch(
      /@media \(min-width:\s*601px\)[\s\S]*?max-width:\s*min\(24\.5rem/s,
    );
  });

  it("modo escuro, prefers-reduced-motion e @media print ocultam controles", () => {
    expect(css).toMatch(/data-tema="escuro"[\s\S]*?\.mapa-palco \.info/);
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*?\.mapa-palco \.info[\s\S]*?display:\s*none/s,
    );
    expect(css).toMatch(/@media print[\s\S]*?\.info-acoes/);
    expect(css).toMatch(/@media print[\s\S]*?\.info-fechar/);
  });
});

describe("htmlCartaoMapaMobile (painel Home moderno)", () => {
  it("mantém CTA único e recolhe Comparar/Pesquisar sob Mais opções", () => {
    const h = htmlCartaoMapaMobile({
      codigo: "3550308",
      nome: "São Paulo",
      uf: "SP",
      regiao: "Sudeste",
      principal: { rotulo: "Frota total", valor: "8.987.654" },
      complementares: [
        { rotulo: "Por 1.000 hab.", valor: "725,3" },
        { rotulo: "População (2024)", valor: "12.396.372" },
      ],
    });

    expect(h).toContain('class="info-cabecalho"');
    expect(h).toContain('class="info-nome"');
    expect(h).toContain("SP · Sudeste");
    expect(h).toContain('aria-label="Fechar prévia do município"');
    expect(h).toContain('class="info-principal-valor"');
    expect(h).toContain("8.987.654");
    expect(h).toContain("Por 1.000 hab.");
    expect(h).toContain(">Abrir ficha</a>");
    expect(h).toContain("Mais opções");
    expect(h).toContain('class="info-link info-link-comparar"');
    expect(h).toContain("Pesquisar na cidade");

    const iAcoes = h.indexOf('class="info-acoes"');
    const iFicha = h.indexOf("info-link-ficha");
    const iMais = h.indexOf('class="info-mais"');
    const iComparar = h.indexOf("info-link-comparar");
    const iPesquisa = h.indexOf("info-link-pesquisa");
    expect(iAcoes).toBeGreaterThan(-1);
    expect(iFicha).toBeGreaterThan(iAcoes);
    expect(iMais).toBeGreaterThan(iFicha);
    expect(iComparar).toBeGreaterThan(iMais);
    expect(iPesquisa).toBeGreaterThan(iComparar);
    // Só um link nas ações principais (Abrir ficha).
    const blocoAcoes = h.slice(iAcoes, iMais);
    expect(blocoAcoes).toContain("info-link-ficha");
    expect(blocoAcoes).not.toContain("info-link-comparar");
    expect(blocoAcoes).not.toContain("info-link-pesquisa");
  });

  it("rótulos e cópia em pt-BR", () => {
    const h = htmlCartaoMapaMobile({
      codigo: "4106902",
      nome: "Curitiba",
      uf: "PR",
      principal: { rotulo: "Automóveis", valor: "1.234" },
    });
    expect(h).toContain("Abrir ficha");
    expect(h).toContain("Mais opções");
    expect(h).toContain("Comparar");
    expect(h).toContain("Pesquisar na cidade");
    expect(h).toContain("Fechar prévia do município");
    expect(h).not.toMatch(/\bClose\b|\bOpen\b|\bMore options\b/i);
  });
});
