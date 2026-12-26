/**
 * CSS + helpers de descoberta moderna em `#/pesquisa`
 * (sugestões, exemplos, histórico, CSV).
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { botaoExportarCsvPesquisa } from "./pesquisa-csv";
import {
  EXEMPLOS_GALERIA_PESQUISA,
  htmlGaleriaExemplosPesquisa,
  textoStatusExemplosPesquisa,
} from "./pesquisa-exemplos";
import {
  htmlHistoricoPesquisa,
  textoStatusHistoricoPesquisa,
  type ItemPesquisaHistorico,
} from "./pesquisa-historico";
import {
  htmlListaSugestoesPesquisa,
  textoStatusSugestoesPesquisa,
} from "./pesquisa-sugestoes";
import { ESTADO_PESQUISA_PADRAO } from "./pesquisa";

const dir = dirname(fileURLToPath(import.meta.url));
const ler = (nome: string) => readFileSync(join(dir, nome), "utf8");

describe("pesquisa-descoberta-moderno.css", () => {
  const css = ler("pesquisa-descoberta-moderno.css");

  it("é importado pelos quatro módulos e não toca style.css/main.ts", () => {
    expect(ler("pesquisa-historico.ts")).toContain(
      'import "./pesquisa-descoberta-moderno.css"',
    );
    expect(ler("pesquisa-sugestoes.ts")).toContain(
      'import "./pesquisa-descoberta-moderno.css"',
    );
    expect(ler("pesquisa-exemplos.ts")).toContain(
      'import "./pesquisa-descoberta-moderno.css"',
    );
    expect(ler("pesquisa-csv.ts")).toContain(
      'import "./pesquisa-descoberta-moderno.css"',
    );
    expect(ler("style.css")).not.toContain("pesquisa-descoberta-moderno");
    expect(ler("main.ts")).not.toContain("pesquisa-descoberta-moderno");
  });

  it("cobre histórico, sugestões, exemplos, atalhos e CSV com foco visível", () => {
    expect(css).toContain(".pq-recentes.pq-descoberta");
    expect(css).toContain(".pq-descoberta .pq-recente-chip:focus-visible");
    expect(css).toContain(".pq-descoberta .pq-recente-remover:focus-visible");
    expect(css).toContain(".pq-descoberta .pq-recentes-limpar:focus-visible");
    expect(css).toContain(".pq-sugestao.pq-descoberta-sug");
    expect(css).toContain(".pq-sugestao.pq-descoberta-sug:focus-visible");
    expect(css).toContain(".pq-exemplos.pq-descoberta");
    expect(css).toContain(".pq-descoberta .pq-exemplo-chip:focus-visible");
    expect(css).toContain(".pq-descoberta .pq-exemplo-atalho:focus-visible");
    expect(css).toContain(".pq-descoberta .pq-exemplos-toggle:focus-visible");
    expect(css).toContain(".pq-exemplos-destino");
    expect(css).toContain("button.rm-csv[data-pq-csv]");
    expect(css).toContain("button.rm-csv[data-pq-csv]:focus-visible");
  });

  it("tem contraste no tema escuro, motion reduzido e print", () => {
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toMatch(
      /@media print[\s\S]*\.pq-recentes\.pq-descoberta[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.pq-busca-sugestoes:has\(\.pq-descoberta-sug\)[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.pq-exemplos\.pq-descoberta[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*button\.rm-csv\[data-pq-csv\][\s\S]*display:\s*none\s*!important/,
    );
  });

  it("evita overflow horizontal em ~360px", () => {
    expect(css).toMatch(/@media \(max-width:\s*380px\)/);
    expect(css).toMatch(/overflow-x:\s*clip/);
    expect(css).toContain("max-width: 100%");
  });

  it("hierarquiza exemplos sob histórico via :has", () => {
    expect(css).toContain(":has(.pq-recentes.pq-descoberta)");
    expect(css).toContain("border-style: dashed");
  });

  it("agrupa atalhos e exemplos por intenção com hierarquia e wrap limpo", () => {
    expect(css).toContain(".pq-exemplos-grupos");
    expect(css).toContain(".pq-exemplos-grupo");
    expect(css).toContain(".pq-exemplos-cat");
    expect(css).toContain(".pq-exemplos-destino");
    expect(css).toContain(".pq-exemplo-atalho");
    expect(css).toMatch(
      /\.pq-descoberta\s+\.pq-exemplos-grupos[\s\S]*?flex-direction:\s*column/,
    );
    expect(css).toMatch(
      /\.pq-descoberta\s+\.pq-exemplos-chips[\s\S]*?flex-wrap:\s*wrap/,
    );
    expect(css).toMatch(
      /@media \(max-width:\s*600px\)[\s\S]*\.pq-exemplos-chips[\s\S]*flex-wrap:\s*wrap/,
    );
    expect(css).toMatch(
      /prefers-reduced-motion:\s*reduce[\s\S]*\.pq-exemplo-atalho/,
    );
  });
});

describe("textoStatus* descoberta", () => {
  it("formata contagens de sugestões em português", () => {
    expect(textoStatusSugestoesPesquisa(0)).toBe("Nenhuma sugestão");
    expect(textoStatusSugestoesPesquisa(1)).toBe("1 sugestão");
    expect(textoStatusSugestoesPesquisa(3)).toBe("3 sugestões");
  });

  it("formata status de exemplos abertos/ocultos", () => {
    expect(textoStatusExemplosPesquisa(false, 6)).toBe("Exemplos ocultos");
    expect(textoStatusExemplosPesquisa(true, 0)).toBe("Nenhum exemplo");
    expect(textoStatusExemplosPesquisa(true, 1)).toBe("1 exemplo visível");
    expect(textoStatusExemplosPesquisa(true, 6)).toBe("6 exemplos visíveis");
  });

  it("formata contagens de histórico em português", () => {
    expect(textoStatusHistoricoPesquisa(0)).toBe("Nenhuma busca recente");
    expect(textoStatusHistoricoPesquisa(1)).toBe("1 busca recente");
    expect(textoStatusHistoricoPesquisa(2)).toBe("2 buscas recentes");
  });
});

describe("markup descoberta nos módulos", () => {
  const sp: ItemPesquisaHistorico = {
    rotulo: "Elétrico · São Paulo (SP)",
    href: "#/pesquisa?local=uf%3Asp&combustivel=eletrico",
  };

  it("histórico inclui pq-descoberta, aria-live e limpar só com itens", () => {
    const html = htmlHistoricoPesquisa([sp]);
    expect(html).toContain('class="pq-recentes pq-descoberta"');
    expect(html).toContain("data-pq-historico-status");
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("1 busca recente");
    expect(html).toContain('aria-label="Limpar histórico de buscas"');
  });

  it("sugestões usam pq-descoberta-sug e data-pq-sug-tipo", () => {
    const html = htmlListaSugestoesPesquisa(
      [
        {
          id: "aplicar",
          tipo: "aplicar",
          rotulo: "Aplicar: Elétrico · SP",
          filtros: { resto: [] },
        },
        {
          id: "mun:4106902",
          tipo: "completar",
          rotulo: "Cidade: Curitiba (PR)",
          filtros: { resto: [] },
          texto: "Curitiba",
        },
      ],
      0,
    );
    expect(html).toContain("pq-sugestao pq-descoberta-sug");
    expect(html).toContain('data-pq-sug-tipo="aplicar"');
    expect(html).toContain('data-pq-sug-tipo="completar"');
    expect(html).toContain('aria-selected="true"');
  });

  it("exemplos incluem pq-descoberta, atalhos, seções e status aria-live", () => {
    const html = htmlGaleriaExemplosPesquisa(ESTADO_PESQUISA_PADRAO, {
      aberto: true,
    });
    expect(html).toContain('class="pq-exemplos pq-descoberta"');
    expect(html).toContain("data-pq-exemplos-status");
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("Por onde começar");
    expect(html).toContain("Ir direto para");
    expect(html).toContain("Brasil inteiro");
    expect(html).toContain("estados com mais carros");
    expect(html).toContain("cidades com mais motos por habitante");
    expect(html).toContain("comparar campinas e curitiba");
    expect(html).toContain("ferrari vs porsche");
    expect(html).toContain("evolução da frota no brasil");
    expect(html).toContain("Carros exclusivos");
    expect(html).toContain("Motos exclusivas");
    expect(html).toContain('class="pq-exemplos-grupos"');
    expect(html).toContain("pq-exemplos-destino");
    expect(html).toContain(
      `${EXEMPLOS_GALERIA_PESQUISA.length} exemplos visíveis`,
    );
  });

  it("botão CSV mantém classes base e data-pq-csv para o CSS", () => {
    const html = botaoExportarCsvPesquisa();
    expect(html).toContain('class="cmp-link-cidade rm-csv baixar-csv"');
    expect(html).toContain("data-pq-csv");
    expect(html).toContain("Exportar CSV");
    expect(html).toContain('aria-label="');
  });
});
