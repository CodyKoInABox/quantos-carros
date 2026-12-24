import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  ARIA_COPIAR_GRAFICO,
  ARIA_SALVAR_GRAFICO,
  CORES_FUNDO_GRAFICO,
  ESCALA_EXPORTACAO_GRAFICO,
  TEMPO_FEEDBACK_GRAFICO_MS,
  TEXTO_BOTAO_COPIAR_GRAFICO,
  TEXTO_BOTAO_SALVAR_GRAFICO,
  TEXTO_IMAGEM_BAIXADA,
  TEXTO_IMAGEM_COPIADA,
  botaoCopiarGrafico,
  botaoSalvarGrafico,
  botaoSoSalvarGrafico,
  cabecalhoEvolucao,
  coresFundoDoTema,
  injetarFundoSolidoSvgXml,
  markupFundoSolidoSvg,
  mesReferenciaParaArquivo,
  nomeArquivoExportacaoGrafico,
  prepararSvgXmlParaExportacao,
  resolverVarsCss,
  resolverVarsNoSvgXml,
  temaGraficoDoDocumento,
} from "./salvar-grafico";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const css = readFileSync(join(raiz, "src/salvar-grafico-moderno.css"), "utf8");
const modulo = readFileSync(join(raiz, "src/salvar-grafico.ts"), "utf8");
const style = readFileSync(join(raiz, "src/style.css"), "utf8");
const main = readFileSync(join(raiz, "src/main.ts"), "utf8");

const SVG_EXEMPLO =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 40" width="100" height="40">' +
  '<path d="M0 20 L100 20" stroke="var(--cor-acento)" fill="none"/>' +
  '<text x="4" y="12" fill="var(--cor-texto)" style="stroke:var(--cor-linha, #ccc)">SP</text>' +
  "</svg>";

describe("isolamento CSS / módulo", () => {
  it("importa CSS dedicado e não toca style.css / main.ts", () => {
    expect(modulo).toContain('import "./salvar-grafico-moderno.css"');
    expect(modulo).toContain('import "./graficos-export-ux-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
    expect(main).not.toContain("salvar-grafico-moderno");
    expect(main).not.toContain("graficos-export-ux-moderno");
    expect(style).not.toContain("data-export-fundo");
    expect(style).not.toContain("--sg-anel");
    expect(style).not.toContain("--ge-ux-anel");
  });

  it("CSS cobre :focus-visible, tema escuro e @media print", () => {
    expect(css).toContain(":focus-visible");
    expect(css).toContain(".salvar-grafico");
    expect(css).toContain(".copiar-grafico");
    expect(css).toContain('[data-tema="escuro"]');
    expect(css).toContain("@media print");
    expect(css).toContain("[data-salvar-grafico]");
    expect(css).toContain("[data-copiar-grafico]");
    expect(css).toContain("[data-salvar-grafico-status]");
    expect(css).toContain("prefers-reduced-motion");
  });
});

describe("botões Salvar gráfico / Copiar imagem", () => {
  it("expõe data-salvar-grafico e data-copiar-grafico no HTML compartilhado", () => {
    const html = botaoSalvarGrafico();
    expect(html).toContain("data-salvar-grafico");
    expect(html).toContain("data-copiar-grafico");
    expect(html).toContain(TEXTO_BOTAO_SALVAR_GRAFICO);
    expect(html).toContain(TEXTO_BOTAO_COPIAR_GRAFICO);
    expect(html).toContain("salvar-grafico");
    expect(html).toContain("copiar-grafico");
    expect(html).toContain("ge-ux-png");
    expect(html).toContain("data-salvar-grafico-status");
    expect(botaoSoSalvarGrafico()).toContain("data-salvar-grafico");
    expect(botaoSoSalvarGrafico()).toContain("ge-ux-png");
    expect(botaoCopiarGrafico()).toContain("data-copiar-grafico");
    expect(botaoCopiarGrafico()).toContain("ge-ux-png");
  });

  it("expõe aria-label, title e status acessível em pt-BR", () => {
    const html = botaoSalvarGrafico();
    expect(html).toContain(`aria-label="${ARIA_SALVAR_GRAFICO}"`);
    expect(html).toContain(`aria-label="${ARIA_COPIAR_GRAFICO}"`);
    expect(html).toContain(`title="${ARIA_SALVAR_GRAFICO}"`);
    expect(html).toContain(`title="${ARIA_COPIAR_GRAFICO}"`);
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(ARIA_SALVAR_GRAFICO).toMatch(/PNG/);
    expect(ARIA_COPIAR_GRAFICO).toMatch(/PNG/);
  });

  it("mantém o cabeçalho de evolução com as ações", () => {
    const html = cabecalhoEvolucao("Evolução da frota (2013–2026)");
    expect(html).toContain("<h3>Evolução da frota (2013–2026)</h3>");
    expect(html).toContain("ev-cabecalho-acoes");
    expect(html).toContain("data-copiar-grafico");
    expect(html).toContain(`aria-label="${ARIA_SALVAR_GRAFICO}"`);
  });

  it("define feedback de cópia e fallback de download", () => {
    expect(TEXTO_IMAGEM_COPIADA).toBe("Imagem copiada");
    expect(TEXTO_IMAGEM_BAIXADA).toBe("Imagem baixada");
    expect(TEMPO_FEEDBACK_GRAFICO_MS).toBe(1800);
  });
});

describe("tema e fundo sólido (claro / escuro)", () => {
  it("expõe paleta sólida distinta para claro e escuro", () => {
    expect(coresFundoDoTema("claro").fundo).toBe("#ffffff");
    expect(coresFundoDoTema("escuro").fundo).toBe("#0f172a");
    expect(CORES_FUNDO_GRAFICO.claro.texto).toBe("#1f2328");
    expect(CORES_FUNDO_GRAFICO.escuro.texto).toBe("#e2e8f0");
    expect(coresFundoDoTema("claro").fundo).not.toBe(
      coresFundoDoTema("escuro").fundo,
    );
  });

  it("lê data-tema do documento", () => {
    const doc = (tema: string | null) =>
      ({
        documentElement: {
          getAttribute: (nome: string) => (nome === "data-tema" ? tema : null),
        },
      }) as Pick<Document, "documentElement">;
    expect(temaGraficoDoDocumento(doc("escuro"))).toBe("escuro");
    expect(temaGraficoDoDocumento(doc(null))).toBe("claro");
    expect(temaGraficoDoDocumento(doc("claro"))).toBe("claro");
  });

  it("injeta fundo sólido no SVG e preserva o conteúdo gráfico", () => {
    const claro = prepararSvgXmlParaExportacao(SVG_EXEMPLO, "claro", {
      "--cor-acento": "#2171b5",
      "--cor-texto": "#1f2328",
      "--cor-linha": "#e5e9ee",
    });
    expect(claro).toContain('data-export-fundo=""');
    expect(claro).toContain('fill="#ffffff"');
    expect(claro).toContain('d="M0 20 L100 20"');
    expect(claro).toContain(">SP</text>");
    expect(claro).toContain('stroke="#2171b5"');
    expect(claro).toContain('fill="#1f2328"');
    expect(claro).toContain("stroke:#e5e9ee");
    expect(claro).not.toContain("var(--cor-acento)");
    expect(claro).not.toContain("var(--cor-texto)");

    const escuro = prepararSvgXmlParaExportacao(SVG_EXEMPLO, "escuro", {
      "--cor-acento": "#60a5fa",
      "--cor-texto": "#e2e8f0",
    });
    expect(escuro).toContain('fill="#0f172a"');
    expect(escuro).toContain('stroke="#60a5fa"');
    expect(escuro).toContain('fill="#e2e8f0"');
    expect(escuro).toContain('d="M0 20 L100 20"');
  });

  it("é idempotente ao reinjetar o fundo", () => {
    const uma = injetarFundoSolidoSvgXml(SVG_EXEMPLO, "#ffffff");
    const duas = injetarFundoSolidoSvgXml(uma, "#0f172a");
    expect(duas.match(/data-export-fundo/g)?.length).toBe(1);
    expect(duas).toContain('fill="#0f172a"');
    expect(markupFundoSolidoSvg("#abc")).toContain('fill="#abc"');
  });
});

describe("resolução de variáveis CSS", () => {
  it("resolve var(--nome) a partir do mapa", () => {
    const vars = {
      "--cor-acento": "#2171b5",
      "--cor-linha": "#e5e9ee",
      "--cor-texto-suave": "#57606a",
    };
    expect(resolverVarsCss("var(--cor-acento)", vars)).toBe("#2171b5");
    expect(resolverVarsCss("1px solid var(--cor-linha)", vars)).toBe(
      "1px solid #e5e9ee",
    );
  });

  it("respeita fallback e encadeamento", () => {
    const vars = {
      "--a": "var(--b)",
      "--b": "#112233",
    };
    expect(resolverVarsCss("var(--a)", vars)).toBe("#112233");
    expect(resolverVarsCss("var(--inexistente, #abc)", {})).toBe("#abc");
    expect(resolverVarsCss("var(--x)", {})).toBe("var(--x)");
  });

  it("resolve atributos fill/stroke/style no XML sem alterar paths", () => {
    const out = resolverVarsNoSvgXml(SVG_EXEMPLO, {
      "--cor-acento": "#2171b5",
      "--cor-texto": "#111",
      "--cor-linha": "#ddd",
    });
    expect(out).toContain('d="M0 20 L100 20"');
    expect(out).toContain('stroke="#2171b5"');
    expect(out).toContain('fill="#111"');
    expect(out).toContain("stroke:#ddd");
  });
});

describe("nomes de arquivo", () => {
  it("só aceita YYYY-MM como mês de referência no nome", () => {
    expect(mesReferenciaParaArquivo("2026-10")).toBe("2026-10");
    expect(mesReferenciaParaArquivo(" 2026-10 ")).toBe("2026-10");
    expect(mesReferenciaParaArquivo("outubro de 2026")).toBe(null);
    expect(mesReferenciaParaArquivo("2026-10-01")).toBe(null);
    expect(mesReferenciaParaArquivo("")).toBe(null);
    expect(mesReferenciaParaArquivo(undefined)).toBe(null);
  });

  it("gera slug sem acentos e preserva YYYY-MM quando fornecido", () => {
    expect(nomeArquivoExportacaoGrafico(["São Paulo (SP)"])).toBe(
      "quantos-carros-evolucao-sao-paulo-sp.png",
    );
    expect(
      nomeArquivoExportacaoGrafico(["São Paulo (SP)"], {
        mesReferencia: "2026-10",
      }),
    ).toBe("quantos-carros-evolucao-sao-paulo-sp-2026-10.png");
    expect(
      nomeArquivoExportacaoGrafico(["Região Nordeste"], {
        mesReferencia: "outubro de 2026",
      }),
    ).toBe("quantos-carros-evolucao-regiao-nordeste.png");
    expect(nomeArquivoExportacaoGrafico([""])).toBe(
      "quantos-carros-evolucao-grafico.png",
    );
    expect(nomeArquivoExportacaoGrafico(["Brasil"], { formato: "svg" })).toBe(
      "quantos-carros-evolucao-brasil.svg",
    );
    expect(
      nomeArquivoExportacaoGrafico(["Campinas"], {
        mesReferencia: "2026-10",
        formato: "svg",
      }),
    ).toBe("quantos-carros-evolucao-campinas-2026-10.svg");
  });
});

describe("escala HiDPI", () => {
  it("usa escala 2× para rasterização nítida", () => {
    expect(ESCALA_EXPORTACAO_GRAFICO).toBe(2);
  });
});
