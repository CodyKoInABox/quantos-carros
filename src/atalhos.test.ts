import { describe, expect, it } from "vitest";
import {
  acaoEsc,
  botaoCidadeAleatoria,
  codigoDaRota,
  deveFocarBusca,
  ehCampoDeTexto,
  escolherAleatorio,
} from "./atalhos";

describe("atalho /", () => {
  it("foca a busca fora de campos de texto", () => {
    expect(deveFocarBusca({ key: "/" }, { tagName: "BODY" })).toBe(true);
    expect(deveFocarBusca({ key: "/" }, null)).toBe(true);
    expect(deveFocarBusca({ key: "/" }, { tagName: "A" })).toBe(true);
  });

  it("é ignorado dentro de input, textarea, select e contentEditable", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT", "input"]) {
      expect(deveFocarBusca({ key: "/" }, { tagName: tag })).toBe(false);
    }
    expect(ehCampoDeTexto({ tagName: "DIV", isContentEditable: true })).toBe(
      true,
    );
    expect(
      deveFocarBusca({ key: "/" }, { tagName: "DIV", isContentEditable: true }),
    ).toBe(false);
  });

  it("é ignorado com Ctrl, Meta ou Alt, e com outras teclas", () => {
    expect(deveFocarBusca({ key: "/", ctrlKey: true }, null)).toBe(false);
    expect(deveFocarBusca({ key: "/", metaKey: true }, null)).toBe(false);
    expect(deveFocarBusca({ key: "/", altKey: true }, null)).toBe(false);
    expect(deveFocarBusca({ key: "a" }, null)).toBe(false);
    expect(deveFocarBusca({ key: "/", defaultPrevented: true }, null)).toBe(
      false,
    );
  });
});

describe("Esc", () => {
  const nada = {
    buscaAberta: false,
    buscaFocada: false,
    painelAberto: false,
    infoVisivel: false,
  };

  it("fecha a busca do topo primeiro", () => {
    expect(acaoEsc({ key: "Escape" }, { ...nada, buscaAberta: true })).toBe(
      "busca",
    );
    expect(
      acaoEsc(
        { key: "Escape" },
        { ...nada, buscaFocada: true, painelAberto: true },
      ),
    ).toBe("busca");
  });

  it("depois fecha painéis do mapa e o cartão da cidade", () => {
    expect(
      acaoEsc(
        { key: "Escape" },
        { ...nada, painelAberto: true, infoVisivel: true },
      ),
    ).toBe("painel");
    expect(acaoEsc({ key: "Escape" }, { ...nada, infoVisivel: true })).toBe(
      "info",
    );
    expect(acaoEsc({ key: "Escape" }, nada)).toBe(null);
  });

  it("ignora outras teclas e Esc já tratado", () => {
    expect(acaoEsc({ key: "Enter" }, { ...nada, buscaAberta: true })).toBe(
      null,
    );
    expect(
      acaoEsc(
        { key: "Escape", defaultPrevented: true },
        { ...nada, buscaAberta: true },
      ),
    ).toBe(null);
  });
});

describe("cidade aleatória", () => {
  const codigos = ["1100015", "3550308", "3304557"];

  it("nunca devolve a cidade atual", () => {
    for (let i = 0; i < 50; i++) {
      const c = escolherAleatorio(codigos, "3550308");
      expect(c).not.toBe("3550308");
      expect(codigos).toContain(c);
    }
  });

  it("usa todo o intervalo, inclusive as pontas", () => {
    expect(escolherAleatorio(codigos, null, () => 0)).toBe("1100015");
    expect(escolherAleatorio(codigos, null, () => 0.999999)).toBe("3304557");
    expect(escolherAleatorio(codigos, null, () => 1)).toBe("3304557");
  });

  it("trata casos extremos", () => {
    expect(escolherAleatorio([], null)).toBe(null);
    expect(escolherAleatorio(["3550308"], "3550308")).toBe(null);
    expect(escolherAleatorio(["3550308"], "1100015")).toBe("3550308");
    expect(escolherAleatorio(codigos, "9999999", () => 0)).toBe("1100015");
  });

  it("lê o código do município na rota", () => {
    expect(codigoDaRota("#/municipio/3550308-sao-paulo")).toBe("3550308");
    expect(codigoDaRota("#/municipio/3550308")).toBe("3550308");
    expect(codigoDaRota("#/brasil")).toBe(null);
    expect(codigoDaRota("")).toBe(null);
  });

  it("gera o botão com o município atual quando informado", () => {
    expect(botaoCidadeAleatoria()).toContain("Cidade aleatória");
    expect(botaoCidadeAleatoria()).not.toContain("data-atual");
    const b = botaoCidadeAleatoria("3550308", "Outra cidade aleatória");
    expect(b).toContain('data-atual="3550308"');
    expect(b).toContain("Outra cidade aleatória");
  });
});
