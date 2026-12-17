import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  botaoCopiarGrafico,
  botaoSalvarGrafico,
  botaoSoSalvarGrafico,
  cabecalhoEvolucao,
  TEMPO_FEEDBACK_GRAFICO_MS,
  TEXTO_BOTAO_COPIAR_GRAFICO,
  TEXTO_BOTAO_SALVAR_GRAFICO,
  TEXTO_IMAGEM_BAIXADA,
  TEXTO_IMAGEM_COPIADA,
} from "./salvar-grafico";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");

describe("botões Salvar gráfico / Copiar imagem", () => {
  it("expõe data-salvar-grafico e data-copiar-grafico no HTML compartilhado", () => {
    const html = botaoSalvarGrafico();
    expect(html).toContain("data-salvar-grafico");
    expect(html).toContain("data-copiar-grafico");
    expect(html).toContain(TEXTO_BOTAO_SALVAR_GRAFICO);
    expect(html).toContain(TEXTO_BOTAO_COPIAR_GRAFICO);
    expect(html).toContain("salvar-grafico");
    expect(html).toContain("copiar-grafico");
    expect(html).toContain("data-salvar-grafico-status");
    expect(botaoSoSalvarGrafico()).toContain("data-salvar-grafico");
    expect(botaoCopiarGrafico()).toContain("data-copiar-grafico");
  });

  it("mantém o cabeçalho de evolução com as ações", () => {
    const html = cabecalhoEvolucao("Evolução da frota (2013–2026)");
    expect(html).toContain("<h3>Evolução da frota (2013–2026)</h3>");
    expect(html).toContain("ev-cabecalho-acoes");
    expect(html).toContain("data-copiar-grafico");
  });

  it("define feedback de cópia e fallback de download", () => {
    expect(TEXTO_IMAGEM_COPIADA).toBe("Imagem copiada");
    expect(TEXTO_IMAGEM_BAIXADA).toBe("Imagem baixada");
    expect(TEMPO_FEEDBACK_GRAFICO_MS).toBe(1800);
  });

  it("oculta ambos os botões em @media print no stylesheet", () => {
    const css = readFileSync(join(raiz, "src/style.css"), "utf8");
    const blocoPrint = css.split("@media print")[1] ?? "";
    expect(blocoPrint).toContain(".salvar-grafico");
    expect(blocoPrint).toContain(".copiar-grafico");
    expect(blocoPrint).toContain("[data-copiar-grafico]");
  });
});
