import { afterEach, describe, expect, it, vi } from "vitest";
import {
  HASH_MAPA,
  ROTAS_ACORDE_G,
  SELETOR_COM_MODELO,
  TEMPO_ACORDE_G_MS,
  acaoEsc,
  acionarAtalhoFavoritar,
  acionarComModelo,
  alvoAtalhoFavoritar,
  botaoCidadeAleatoria,
  codigoDaRota,
  controleComModeloVisivel,
  deveAlternarAjuda,
  deveAlternarComModelo,
  deveAlternarTema,
  deveBaixarCartaoPng,
  deveBaixarCsv,
  deveCopiarLink,
  deveCopiarResumo,
  acionarInverterOrdem,
  acionarSortearDuelo,
  acionarSorteioAtalhoS,
  botaoPresetAleatorioMapaVisivel,
  botaoSorteioAtalhoS,
  SELETOR_PRESET_ALEATORIO_MAPA,
  botaoInverterOrdemVisivel,
  botaoSortearDueloVisivel,
  deveAbrirBuscaGlobal,
  deveFocarBusca,
  deveFocarFiltroTabela,
  deveInverterOrdem,
  deveSortearCidadeAleatoria,
  deveSortearDuelo,
  ehAtalhoFavoritar,
  ehCampoDeTexto,
  ehFiltroTabela,
  escolherAleatorio,
  filtroTabelaVisivel,
  focarFiltroTabela,
  ligarAtalhos,
  processarAcordeG,
  rotaDoAcordeG,
  tratarEscFiltroTabela,
} from "./atalhos";
import { acionarCopiarResumo, botaoCopiarResumoVisivel } from "./copiar-resumo";
import { markupAjudaAtalhos } from "./atalhos-ajuda";
import { acionarBaixarCsv, botaoBaixarCsvVisivel } from "./csv";
import {
  acionarBaixarCartao,
  botaoBaixarCartaoVisivel,
} from "./cartao-resumo-botao";
import {
  HASH_BRASIL,
  HASH_DESTAQUES,
  HASH_EXCLUSIVOS,
  HASH_SOBRE,
} from "./rotas";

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

describe("atalho Ctrl+K / Cmd+K", () => {
  it("abre com Ctrl+K ou Meta+K", () => {
    expect(deveAbrirBuscaGlobal({ key: "k", ctrlKey: true })).toBe(true);
    expect(deveAbrirBuscaGlobal({ key: "K", metaKey: true })).toBe(true);
  });

  it("não abre com K sozinho nem com Alt", () => {
    expect(deveAbrirBuscaGlobal({ key: "k" })).toBe(false);
    expect(deveAbrirBuscaGlobal({ key: "k", altKey: true })).toBe(false);
    expect(
      deveAbrirBuscaGlobal({ key: "k", ctrlKey: true, defaultPrevented: true }),
    ).toBe(false);
    expect(
      deveAbrirBuscaGlobal({ key: "k", ctrlKey: true, isComposing: true }),
    ).toBe(false);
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

  it("fecha a ajuda antes da busca, painéis e cartão", () => {
    expect(
      acaoEsc(
        { key: "Escape" },
        { ...nada, ajudaAberta: true, buscaAberta: true, painelAberto: true },
      ),
    ).toBe("ajuda");
  });

  it("fecha a busca global antes da busca do topo", () => {
    expect(
      acaoEsc(
        { key: "Escape" },
        { ...nada, buscaGlobalAberta: true, buscaAberta: true },
      ),
    ).toBe("busca-global");
    expect(
      acaoEsc(
        { key: "Escape" },
        { ...nada, ajudaAberta: true, buscaGlobalAberta: true },
      ),
    ).toBe("ajuda");
  });

  it("fecha a gaveta de filtros do mapa antes da busca e dos painéis", () => {
    expect(
      acaoEsc(
        { key: "Escape" },
        {
          ...nada,
          filtrosMapaAberto: true,
          buscaAberta: true,
          painelAberto: true,
          infoVisivel: true,
        },
      ),
    ).toBe("filtros-mapa");
    expect(
      acaoEsc(
        { key: "Escape" },
        { ...nada, ajudaAberta: true, filtrosMapaAberto: true },
      ),
    ).toBe("ajuda");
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
    expect(
      acaoEsc({ key: "Escape", ctrlKey: true }, { ...nada, ajudaAberta: true }),
    ).toBe(null);
  });
});

describe("atalho ?", () => {
  it("alterna a ajuda fora de campos de texto", () => {
    expect(deveAlternarAjuda({ key: "?" }, { tagName: "BODY" })).toBe(true);
    expect(deveAlternarAjuda({ key: "?", shiftKey: true }, null)).toBe(true);
  });

  it("é ignorado dentro de input, textarea, select e contentEditable", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(deveAlternarAjuda({ key: "?" }, { tagName: tag })).toBe(false);
    }
    expect(
      deveAlternarAjuda(
        { key: "?" },
        { tagName: "DIV", isContentEditable: true },
      ),
    ).toBe(false);
  });

  it("é ignorado com Ctrl, Meta ou Alt", () => {
    expect(deveAlternarAjuda({ key: "?", ctrlKey: true }, null)).toBe(false);
    expect(deveAlternarAjuda({ key: "?", metaKey: true }, null)).toBe(false);
    expect(deveAlternarAjuda({ key: "?", altKey: true }, null)).toBe(false);
    expect(deveAlternarAjuda({ key: "/" }, null)).toBe(false);
  });
});

describe("acorde g", () => {
  it("mapeia as rotas de navegação rápida", () => {
    expect(rotaDoAcordeG("m")).toBe(HASH_MAPA);
    expect(rotaDoAcordeG("b")).toBe(HASH_BRASIL);
    expect(rotaDoAcordeG("r")).toBe("#/ranking");
    expect(rotaDoAcordeG("u")).toBe("#/ranking/municipios");
    expect(rotaDoAcordeG("e")).toBe("#/ranking/estados");
    expect(rotaDoAcordeG("c")).toBe("#/comparar");
    expect(rotaDoAcordeG("d")).toBe(HASH_DESTAQUES);
    expect(rotaDoAcordeG("x")).toBe(HASH_EXCLUSIVOS);
    expect(rotaDoAcordeG("p")).toBe("#/pesquisa");
    expect(rotaDoAcordeG("s")).toBe(HASH_SOBRE);
    expect(rotaDoAcordeG("M")).toBe(HASH_MAPA);
    expect(rotaDoAcordeG("z")).toBe(null);
    expect(TEMPO_ACORDE_G_MS).toBe(800);
    expect(Object.keys(ROTAS_ACORDE_G).sort().join("")).toBe("bcdemprsux");
  });

  it("inicia com g e navega com a segunda tecla", () => {
    expect(
      processarAcordeG({ key: "g" }, { tagName: "BODY" }, false, {
        modalAberto: false,
      }),
    ).toEqual({ tipo: "iniciar" });
    expect(
      processarAcordeG({ key: "G" }, null, false, { modalAberto: false }),
    ).toEqual({ tipo: "iniciar" });
    for (const [tecla, hash] of Object.entries(ROTAS_ACORDE_G)) {
      expect(
        processarAcordeG({ key: tecla }, null, true, { modalAberto: false }),
      ).toEqual({ tipo: "navegar", hash });
    }
  });

  it("cancela com tecla inválida ou timeout", () => {
    expect(
      processarAcordeG({ key: "z" }, null, true, { modalAberto: false }),
    ).toEqual({ tipo: "cancelar" });
    expect(
      processarAcordeG({ key: "m" }, null, true, {
        modalAberto: false,
        expirado: true,
      }),
    ).toEqual({ tipo: "cancelar" });
  });

  it("ignora em campos, com modificadores ou com o modal aberto", () => {
    expect(
      processarAcordeG({ key: "g" }, { tagName: "INPUT" }, false, {
        modalAberto: false,
      }),
    ).toEqual({ tipo: "ignorar" });
    expect(
      processarAcordeG({ key: "g", ctrlKey: true }, null, false, {
        modalAberto: false,
      }),
    ).toEqual({ tipo: "ignorar" });
    expect(
      processarAcordeG({ key: "g" }, null, false, { modalAberto: true }),
    ).toEqual({ tipo: "ignorar" });
    expect(
      processarAcordeG({ key: "m" }, { tagName: "TEXTAREA" }, true, {
        modalAberto: false,
      }),
    ).toEqual({ tipo: "cancelar" });
    expect(
      processarAcordeG({ key: "m" }, null, true, { modalAberto: true }),
    ).toEqual({ tipo: "cancelar" });
  });
});

describe("atalho a (cidade aleatória no mapa)", () => {
  it("ativa com a/A fora de campos e sem modificadores", () => {
    expect(deveSortearCidadeAleatoria({ key: "a" }, { tagName: "BODY" })).toBe(
      true,
    );
    expect(deveSortearCidadeAleatoria({ key: "A" }, null)).toBe(true);
  });

  it("ignora campos de texto, modificadores, Shift e teclas ocupadas", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(deveSortearCidadeAleatoria({ key: "a" }, { tagName: tag })).toBe(
        false,
      );
    }
    expect(
      deveSortearCidadeAleatoria(
        { key: "a" },
        { tagName: "DIV", isContentEditable: true },
      ),
    ).toBe(false);
    expect(deveSortearCidadeAleatoria({ key: "a", ctrlKey: true }, null)).toBe(
      false,
    );
    expect(deveSortearCidadeAleatoria({ key: "a", metaKey: true }, null)).toBe(
      false,
    );
    expect(deveSortearCidadeAleatoria({ key: "a", altKey: true }, null)).toBe(
      false,
    );
    expect(deveSortearCidadeAleatoria({ key: "a", shiftKey: true }, null)).toBe(
      false,
    );
    expect(
      deveSortearCidadeAleatoria({ key: "a", defaultPrevented: true }, null),
    ).toBe(false);
    expect(deveSortearCidadeAleatoria({ key: "x" }, null)).toBe(false);
    expect(deveSortearCidadeAleatoria({ key: "/" }, null)).toBe(false);
  });

  it("não conflita com as segundas teclas do acorde g", () => {
    const segundas = Object.keys(ROTAS_ACORDE_G);
    expect(segundas).toContain("x");
    expect(segundas).not.toContain("a");
  });
});

describe("atalho t (alternar tema)", () => {
  it("ativa com t/T fora de campos e sem modificadores", () => {
    expect(deveAlternarTema({ key: "t" }, { tagName: "BODY" })).toBe(true);
    expect(deveAlternarTema({ key: "T" }, null)).toBe(true);
  });

  it("ignora campos de texto, modificadores, Shift e teclas ocupadas", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(deveAlternarTema({ key: "t" }, { tagName: tag })).toBe(false);
    }
    expect(
      deveAlternarTema(
        { key: "t" },
        { tagName: "DIV", isContentEditable: true },
      ),
    ).toBe(false);
    expect(deveAlternarTema({ key: "t", ctrlKey: true }, null)).toBe(false);
    expect(deveAlternarTema({ key: "t", metaKey: true }, null)).toBe(false);
    expect(deveAlternarTema({ key: "t", altKey: true }, null)).toBe(false);
    expect(deveAlternarTema({ key: "t", shiftKey: true }, null)).toBe(false);
    expect(deveAlternarTema({ key: "t", defaultPrevented: true }, null)).toBe(
      false,
    );
    expect(deveAlternarTema({ key: "t", isComposing: true }, null)).toBe(false);
    expect(deveAlternarTema({ key: "a" }, null)).toBe(false);
  });

  it("ignora quando o acorde g está pendente", () => {
    expect(deveAlternarTema({ key: "t" }, null, true)).toBe(false);
    expect(deveAlternarTema({ key: "t" }, null, false)).toBe(true);
  });

  it("não conflita com as segundas teclas do acorde g", () => {
    expect(Object.keys(ROTAS_ACORDE_G)).not.toContain("t");
  });
});

describe("atalho l (copiar link)", () => {
  it("ativa com l/L fora de campos e sem modificadores", () => {
    expect(deveCopiarLink({ key: "l" }, { tagName: "BODY" })).toBe(true);
    expect(deveCopiarLink({ key: "L" }, null)).toBe(true);
  });

  it("nunca intercepta Ctrl+L / Cmd+L da barra de endereço", () => {
    expect(deveCopiarLink({ key: "l", ctrlKey: true }, null)).toBe(false);
    expect(deveCopiarLink({ key: "L", ctrlKey: true }, null)).toBe(false);
    expect(deveCopiarLink({ key: "l", metaKey: true }, null)).toBe(false);
    expect(deveCopiarLink({ key: "L", metaKey: true }, null)).toBe(false);
  });

  it("ignora campos de texto, Alt, Shift e composição", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(deveCopiarLink({ key: "l" }, { tagName: tag })).toBe(false);
    }
    expect(
      deveCopiarLink({ key: "l" }, { tagName: "DIV", isContentEditable: true }),
    ).toBe(false);
    expect(deveCopiarLink({ key: "l", altKey: true }, null)).toBe(false);
    expect(deveCopiarLink({ key: "l", shiftKey: true }, null)).toBe(false);
    expect(deveCopiarLink({ key: "l", defaultPrevented: true }, null)).toBe(
      false,
    );
    expect(deveCopiarLink({ key: "l", isComposing: true }, null)).toBe(false);
  });

  it("ignora quando o acorde g está pendente", () => {
    expect(deveCopiarLink({ key: "l" }, null, true)).toBe(false);
    expect(deveCopiarLink({ key: "l" }, null, false)).toBe(true);
  });

  it("não conflita com as segundas teclas do acorde g", () => {
    expect(Object.keys(ROTAS_ACORDE_G)).not.toContain("l");
  });
});

describe("atalho r (copiar resumo)", () => {
  it("ativa com r/R fora de campos e sem modificadores", () => {
    expect(deveCopiarResumo({ key: "r" }, { tagName: "BODY" })).toBe(true);
    expect(deveCopiarResumo({ key: "R" }, null)).toBe(true);
  });

  it("ignora campos de texto, modificadores, Shift e composição", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(deveCopiarResumo({ key: "r" }, { tagName: tag })).toBe(false);
    }
    expect(
      deveCopiarResumo(
        { key: "r" },
        { tagName: "DIV", isContentEditable: true },
      ),
    ).toBe(false);
    expect(deveCopiarResumo({ key: "r", ctrlKey: true }, null)).toBe(false);
    expect(deveCopiarResumo({ key: "r", metaKey: true }, null)).toBe(false);
    expect(deveCopiarResumo({ key: "r", altKey: true }, null)).toBe(false);
    expect(deveCopiarResumo({ key: "r", shiftKey: true }, null)).toBe(false);
    expect(deveCopiarResumo({ key: "r", defaultPrevented: true }, null)).toBe(
      false,
    );
    expect(deveCopiarResumo({ key: "r", isComposing: true }, null)).toBe(false);
    expect(deveCopiarResumo({ key: "l" }, null)).toBe(false);
  });

  it("cede para g+r (ranking) quando o acorde g está pendente", () => {
    expect(Object.keys(ROTAS_ACORDE_G)).toContain("r");
    expect(deveCopiarResumo({ key: "r" }, null, true)).toBe(false);
    expect(deveCopiarResumo({ key: "r" }, null, false)).toBe(true);
  });
});

describe("atalho c (baixar CSV)", () => {
  it("ativa com c/C fora de campos e sem modificadores", () => {
    expect(deveBaixarCsv({ key: "c" }, { tagName: "BODY" })).toBe(true);
    expect(deveBaixarCsv({ key: "C" }, null)).toBe(true);
  });

  it("ignora campos de texto, modificadores, Shift e composição", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(deveBaixarCsv({ key: "c" }, { tagName: tag })).toBe(false);
    }
    expect(
      deveBaixarCsv({ key: "c" }, { tagName: "DIV", isContentEditable: true }),
    ).toBe(false);
    expect(deveBaixarCsv({ key: "c", ctrlKey: true }, null)).toBe(false);
    expect(deveBaixarCsv({ key: "c", metaKey: true }, null)).toBe(false);
    expect(deveBaixarCsv({ key: "c", altKey: true }, null)).toBe(false);
    expect(deveBaixarCsv({ key: "c", shiftKey: true }, null)).toBe(false);
    expect(deveBaixarCsv({ key: "c", defaultPrevented: true }, null)).toBe(
      false,
    );
    expect(deveBaixarCsv({ key: "c", isComposing: true }, null)).toBe(false);
    expect(deveBaixarCsv({ key: "p" }, null)).toBe(false);
  });

  it("cede para g+c (comparador) quando o acorde g está pendente", () => {
    expect(Object.keys(ROTAS_ACORDE_G)).toContain("c");
    expect(deveBaixarCsv({ key: "c" }, null, true)).toBe(false);
    expect(deveBaixarCsv({ key: "c" }, null, false)).toBe(true);
  });
});

describe("atalho p (baixar cartão PNG)", () => {
  it("ativa com p/P fora de campos e sem modificadores", () => {
    expect(deveBaixarCartaoPng({ key: "p" }, { tagName: "BODY" })).toBe(true);
    expect(deveBaixarCartaoPng({ key: "P" }, null)).toBe(true);
  });

  it("ignora campos de texto, modificadores, Shift e composição", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(deveBaixarCartaoPng({ key: "p" }, { tagName: tag })).toBe(false);
    }
    expect(
      deveBaixarCartaoPng(
        { key: "p" },
        { tagName: "DIV", isContentEditable: true },
      ),
    ).toBe(false);
    expect(deveBaixarCartaoPng({ key: "p", ctrlKey: true }, null)).toBe(false);
    expect(deveBaixarCartaoPng({ key: "p", metaKey: true }, null)).toBe(false);
    expect(deveBaixarCartaoPng({ key: "p", altKey: true }, null)).toBe(false);
    expect(deveBaixarCartaoPng({ key: "p", shiftKey: true }, null)).toBe(false);
    expect(
      deveBaixarCartaoPng({ key: "p", defaultPrevented: true }, null),
    ).toBe(false);
    expect(deveBaixarCartaoPng({ key: "p", isComposing: true }, null)).toBe(
      false,
    );
    expect(deveBaixarCartaoPng({ key: "c" }, null)).toBe(false);
  });

  it("cede para g+p (Pesquisa) quando o acorde g está pendente", () => {
    expect(Object.keys(ROTAS_ACORDE_G)).toContain("p");
    expect(deveBaixarCartaoPng({ key: "p" }, null, true)).toBe(false);
    expect(deveBaixarCartaoPng({ key: "p" }, null, false)).toBe(true);
  });
});

describe("atalho f (focar filtro da tabela)", () => {
  it("ativa com f/F fora de campos e sem modificadores", () => {
    expect(deveFocarFiltroTabela({ key: "f" }, { tagName: "BODY" })).toBe(true);
    expect(deveFocarFiltroTabela({ key: "F" }, null)).toBe(true);
  });

  it("ignora campos de texto, modificadores, Shift e composição", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(deveFocarFiltroTabela({ key: "f" }, { tagName: tag })).toBe(false);
    }
    expect(
      deveFocarFiltroTabela(
        { key: "f" },
        { tagName: "DIV", isContentEditable: true },
      ),
    ).toBe(false);
    expect(deveFocarFiltroTabela({ key: "f", ctrlKey: true }, null)).toBe(
      false,
    );
    expect(deveFocarFiltroTabela({ key: "f", metaKey: true }, null)).toBe(
      false,
    );
    expect(deveFocarFiltroTabela({ key: "f", altKey: true }, null)).toBe(false);
    expect(deveFocarFiltroTabela({ key: "f", shiftKey: true }, null)).toBe(
      false,
    );
    expect(
      deveFocarFiltroTabela({ key: "f", defaultPrevented: true }, null),
    ).toBe(false);
    expect(deveFocarFiltroTabela({ key: "f", isComposing: true }, null)).toBe(
      false,
    );
    expect(deveFocarFiltroTabela({ key: "/" }, null)).toBe(false);
    expect(deveFocarFiltroTabela({ key: "a" }, null)).toBe(false);
  });

  it("ignora quando o acorde g está pendente e não conflita com g", () => {
    expect(Object.keys(ROTAS_ACORDE_G)).not.toContain("f");
    expect(deveFocarFiltroTabela({ key: "f" }, null, true)).toBe(false);
    expect(deveFocarFiltroTabela({ key: "f" }, null, false)).toBe(true);
  });
});

describe("atalho i (inverter ordem)", () => {
  it("ativa com i/I fora de campos e sem modificadores", () => {
    expect(deveInverterOrdem({ key: "i" }, { tagName: "BODY" })).toBe(true);
    expect(deveInverterOrdem({ key: "I" }, null)).toBe(true);
  });

  it("ignora campos de texto, modificadores, Shift e composição", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(deveInverterOrdem({ key: "i" }, { tagName: tag })).toBe(false);
    }
    expect(
      deveInverterOrdem(
        { key: "i" },
        { tagName: "DIV", isContentEditable: true },
      ),
    ).toBe(false);
    expect(deveInverterOrdem({ key: "i", ctrlKey: true }, null)).toBe(false);
    expect(deveInverterOrdem({ key: "i", metaKey: true }, null)).toBe(false);
    expect(deveInverterOrdem({ key: "i", altKey: true }, null)).toBe(false);
    expect(deveInverterOrdem({ key: "i", shiftKey: true }, null)).toBe(false);
    expect(deveInverterOrdem({ key: "i", defaultPrevented: true }, null)).toBe(
      false,
    );
    expect(deveInverterOrdem({ key: "i", isComposing: true }, null)).toBe(
      false,
    );
    expect(deveInverterOrdem({ key: "s" }, null)).toBe(false);
  });

  it("ignora quando o acorde g está pendente e não conflita com g", () => {
    expect(Object.keys(ROTAS_ACORDE_G)).not.toContain("i");
    expect(deveInverterOrdem({ key: "i" }, null, true)).toBe(false);
    expect(deveInverterOrdem({ key: "i" }, null, false)).toBe(true);
  });
});

describe("atalho s (sortear duelo)", () => {
  it("ativa com s/S fora de campos e sem modificadores", () => {
    expect(deveSortearDuelo({ key: "s" }, { tagName: "BODY" })).toBe(true);
    expect(deveSortearDuelo({ key: "S" }, null)).toBe(true);
  });

  it("ignora campos de texto, modificadores, Shift e composição", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(deveSortearDuelo({ key: "s" }, { tagName: tag })).toBe(false);
    }
    expect(
      deveSortearDuelo(
        { key: "s" },
        { tagName: "DIV", isContentEditable: true },
      ),
    ).toBe(false);
    expect(deveSortearDuelo({ key: "s", ctrlKey: true }, null)).toBe(false);
    expect(deveSortearDuelo({ key: "s", metaKey: true }, null)).toBe(false);
    expect(deveSortearDuelo({ key: "s", altKey: true }, null)).toBe(false);
    expect(deveSortearDuelo({ key: "s", shiftKey: true }, null)).toBe(false);
    expect(deveSortearDuelo({ key: "s", defaultPrevented: true }, null)).toBe(
      false,
    );
    expect(deveSortearDuelo({ key: "s", isComposing: true }, null)).toBe(false);
    expect(deveSortearDuelo({ key: "i" }, null)).toBe(false);
  });

  it("cede para g+s (Sobre) quando o acorde g está pendente", () => {
    expect(Object.keys(ROTAS_ACORDE_G)).toContain("s");
    expect(deveSortearDuelo({ key: "s" }, null, true)).toBe(false);
    expect(deveSortearDuelo({ key: "s" }, null, false)).toBe(true);
  });
});

describe("atalho m (com_modelo)", () => {
  it("ativa com m/M fora de campos e sem modificadores", () => {
    expect(deveAlternarComModelo({ key: "m" }, { tagName: "BODY" })).toBe(true);
    expect(deveAlternarComModelo({ key: "M" }, null)).toBe(true);
  });

  it("ignora campos de texto, modificadores, Shift e composição", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(deveAlternarComModelo({ key: "m" }, { tagName: tag })).toBe(false);
    }
    expect(
      deveAlternarComModelo(
        { key: "m" },
        { tagName: "DIV", isContentEditable: true },
      ),
    ).toBe(false);
    expect(deveAlternarComModelo({ key: "m", ctrlKey: true }, null)).toBe(
      false,
    );
    expect(deveAlternarComModelo({ key: "m", metaKey: true }, null)).toBe(
      false,
    );
    expect(deveAlternarComModelo({ key: "m", altKey: true }, null)).toBe(false);
    expect(deveAlternarComModelo({ key: "m", shiftKey: true }, null)).toBe(
      false,
    );
    expect(
      deveAlternarComModelo({ key: "m", defaultPrevented: true }, null),
    ).toBe(false);
    expect(deveAlternarComModelo({ key: "m", isComposing: true }, null)).toBe(
      false,
    );
    expect(deveAlternarComModelo({ key: "s" }, null)).toBe(false);
  });

  it("cede para g+m (Mapa) quando o acorde g está pendente", () => {
    expect(Object.keys(ROTAS_ACORDE_G)).toContain("m");
    expect(ROTAS_ACORDE_G.m).toBe(HASH_MAPA);
    expect(deveAlternarComModelo({ key: "m" }, null, true)).toBe(false);
    expect(deveAlternarComModelo({ key: "m" }, null, false)).toBe(true);
  });
});

describe("atalho v (favoritar)", () => {
  it("ativa com v/V fora de campos e sem modificadores", () => {
    expect(ehAtalhoFavoritar({ key: "v" }, { tagName: "BODY" })).toBe(true);
    expect(ehAtalhoFavoritar({ key: "V" }, null)).toBe(true);
  });

  it("ignora campos de texto, modificadores, Shift e composição", () => {
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(ehAtalhoFavoritar({ key: "v" }, { tagName: tag })).toBe(false);
    }
    expect(
      ehAtalhoFavoritar(
        { key: "v" },
        { tagName: "DIV", isContentEditable: true },
      ),
    ).toBe(false);
    expect(ehAtalhoFavoritar({ key: "v", ctrlKey: true }, null)).toBe(false);
    expect(ehAtalhoFavoritar({ key: "v", metaKey: true }, null)).toBe(false);
    expect(ehAtalhoFavoritar({ key: "v", altKey: true }, null)).toBe(false);
    expect(ehAtalhoFavoritar({ key: "v", shiftKey: true }, null)).toBe(false);
    expect(ehAtalhoFavoritar({ key: "v", defaultPrevented: true }, null)).toBe(
      false,
    );
    expect(ehAtalhoFavoritar({ key: "v", isComposing: true }, null)).toBe(
      false,
    );
    expect(ehAtalhoFavoritar({ key: "m" }, null)).toBe(false);
  });

  it("ignora quando o acorde g está pendente e não conflita com g", () => {
    expect(Object.keys(ROTAS_ACORDE_G)).not.toContain("v");
    expect(ehAtalhoFavoritar({ key: "v" }, null, true)).toBe(false);
    expect(ehAtalhoFavoritar({ key: "v" }, null, false)).toBe(true);
  });
});

describe("alvoAtalhoFavoritar", () => {
  function botaoFavoritoMock(
    codigo: string,
    opcoes: {
      hidden?: boolean;
      disabled?: boolean;
      soIcone?: boolean;
      dentroHidden?: boolean;
    } = {},
  ) {
    const span = {
      className: opcoes.soIcone ? "sr-only" : "",
    };
    const self = {
      tagName: "BUTTON",
      hidden: !!opcoes.hidden,
      disabled: !!opcoes.disabled,
      click: vi.fn(),
      getAttribute(nome: string) {
        return nome === "data-favorito" ? codigo : null;
      },
      querySelector(sel: string) {
        return sel === "span" ? span : null;
      },
      closest(sel: string) {
        if (sel === "[hidden]" && (opcoes.hidden || opcoes.dentroHidden))
          return self;
        return null;
      },
      getClientRects() {
        return opcoes.hidden || opcoes.dentroHidden || opcoes.disabled
          ? []
          : [{ width: 1, height: 1 }];
      },
    };
    return self;
  }

  it("na ficha #/municipio/<ibge>, escolhe o botão principal do código da rota", () => {
    const principal = botaoFavoritoMock("3550308");
    const compactoOutra = botaoFavoritoMock("3304557", { soIcone: true });
    const compactoMesma = botaoFavoritoMock("3550308", { soIcone: true });
    const doc = {
      querySelectorAll(sel: string) {
        if (sel === '[data-favorito="3550308"]')
          return [compactoMesma, principal];
        if (sel === '[data-favorito="3304557"]') return [compactoOutra];
        return [];
      },
      getElementById() {
        return null;
      },
      querySelector() {
        return null;
      },
    } as unknown as Document;

    expect(alvoAtalhoFavoritar(doc, "#/municipio/3550308-sao-paulo")).toBe(
      principal,
    );
    expect(alvoAtalhoFavoritar(doc, "#/municipio/3550308")).toBe(principal);
    expect(alvoAtalhoFavoritar(doc, "#/municipio/3304557-rio")).toBe(
      compactoOutra,
    );
  });

  it("no mapa, escolhe o favoritar do cartão #info da cidade selecionada", () => {
    const botao = botaoFavoritoMock("4202404");
    const infoAcoes = {
      querySelectorAll(sel: string) {
        return sel === "[data-favorito]" ? [botao] : [];
      },
    };
    const info = {
      id: "info",
      hidden: false,
      closest() {
        return null;
      },
      getClientRects() {
        return [{ width: 1, height: 1 }];
      },
      querySelector(sel: string) {
        return sel === ".info-acoes" ? infoAcoes : null;
      },
      querySelectorAll(sel: string) {
        return sel === "[data-favorito]" ? [botao] : [];
      },
    };
    const doc = {
      querySelectorAll() {
        return [];
      },
      getElementById(id: string) {
        return id === "info" ? info : null;
      },
      querySelector(sel: string) {
        return sel === "#info" ? info : null;
      },
    } as unknown as Document;

    expect(alvoAtalhoFavoritar(doc, "#/")).toBe(botao);
    expect(alvoAtalhoFavoritar(doc, "#/?tipo=TOTAL")).toBe(botao);
  });

  it("ignora ocultos/desabilitados e páginas sem cidade atual", () => {
    const oculto = botaoFavoritoMock("3550308", { hidden: true });
    const desabilitado = botaoFavoritoMock("3550308", { disabled: true });
    const docMunicipio = {
      querySelectorAll(sel: string) {
        return sel === '[data-favorito="3550308"]'
          ? [oculto, desabilitado]
          : [];
      },
      getElementById() {
        return null;
      },
      querySelector() {
        return null;
      },
    } as unknown as Document;
    expect(alvoAtalhoFavoritar(docMunicipio, "#/municipio/3550308")).toBe(null);

    const infoOculto = {
      id: "info",
      hidden: true,
      closest(sel: string) {
        return sel === "[hidden]" ? infoOculto : null;
      },
      getClientRects() {
        return [];
      },
      querySelector() {
        return null;
      },
      querySelectorAll() {
        return [botaoFavoritoMock("3550308")];
      },
    };
    const docMapaSemSelecao = {
      querySelectorAll() {
        return [];
      },
      getElementById(id: string) {
        return id === "info" ? infoOculto : null;
      },
      querySelector() {
        return null;
      },
    } as unknown as Document;
    expect(alvoAtalhoFavoritar(docMapaSemSelecao, "#/")).toBe(null);

    const docOutras = {
      querySelectorAll() {
        return [botaoFavoritoMock("3550308", { soIcone: true })];
      },
      getElementById() {
        return null;
      },
      querySelector() {
        return null;
      },
    } as unknown as Document;
    expect(alvoAtalhoFavoritar(docOutras, "#/ranking")).toBe(null);
    expect(alvoAtalhoFavoritar(docOutras, "#/brasil")).toBe(null);
    expect(alvoAtalhoFavoritar(docOutras, "#/comparar")).toBe(null);
    expect(() => acionarAtalhoFavoritar(docOutras, "#/ranking")).not.toThrow();
  });

  it("acionarAtalhoFavoritar clica no alvo resolvido", () => {
    const principal = botaoFavoritoMock("3550308");
    const doc = {
      querySelectorAll(sel: string) {
        return sel === '[data-favorito="3550308"]' ? [principal] : [];
      },
      getElementById() {
        return null;
      },
      querySelector() {
        return null;
      },
    } as unknown as Document;
    acionarAtalhoFavoritar(doc, "#/municipio/3550308-sao-paulo");
    expect(principal.click).toHaveBeenCalledTimes(1);
  });
});

describe("botões inverter ordem / sortear duelo (visibilidade)", () => {
  function botoesMock() {
    const click = vi.fn();
    const botaoVisivel = {
      tagName: "BUTTON",
      hidden: false,
      disabled: false,
      click,
      closest() {
        return null;
      },
      getClientRects() {
        return [{ width: 1, height: 1 }];
      },
    };
    const botaoOculto = {
      tagName: "BUTTON",
      hidden: true,
      disabled: false,
      click: vi.fn(),
      closest(sel: string) {
        return sel === "[hidden]" ? botaoOculto : null;
      },
      getClientRects() {
        return [];
      },
    };
    const botaoDesabilitado = {
      tagName: "BUTTON",
      hidden: false,
      disabled: true,
      click: vi.fn(),
      closest() {
        return null;
      },
      getClientRects() {
        return [{ width: 1, height: 1 }];
      },
    };
    return { click, botaoVisivel, botaoOculto, botaoDesabilitado };
  }

  it("aciona Inverter ordem só quando o botão está visível e habilitado", () => {
    const inv = botoesMock();
    const docOk = {
      querySelectorAll(sel: string) {
        return sel === "[data-inverter-ordem]" ? [inv.botaoVisivel] : [];
      },
    } as unknown as Document;
    expect(botaoInverterOrdemVisivel(docOk)).toBe(inv.botaoVisivel);
    acionarInverterOrdem(docOk);
    expect(inv.click).toHaveBeenCalledTimes(1);

    const docAusente = {
      querySelectorAll(sel: string) {
        return sel === "[data-inverter-ordem]"
          ? [inv.botaoOculto, inv.botaoDesabilitado]
          : [];
      },
    } as unknown as Document;
    expect(botaoInverterOrdemVisivel(docAusente)).toBe(null);
    acionarInverterOrdem(docAusente);
    expect(inv.botaoOculto.click).not.toHaveBeenCalled();
    expect(inv.botaoDesabilitado.click).not.toHaveBeenCalled();
    expect(() =>
      acionarInverterOrdem({
        querySelectorAll() {
          return [];
        },
      } as unknown as Document),
    ).not.toThrow();
  });

  it("aciona Sortear duelo só quando o botão está visível e habilitado", () => {
    const sort = botoesMock();
    const docOk = {
      querySelectorAll(sel: string) {
        return sel === "[data-sortear-duelo]" ? [sort.botaoVisivel] : [];
      },
    } as unknown as Document;
    expect(botaoSortearDueloVisivel(docOk)).toBe(sort.botaoVisivel);
    acionarSortearDuelo(docOk);
    expect(sort.click).toHaveBeenCalledTimes(1);

    const docAusente = {
      querySelectorAll(sel: string) {
        return sel === "[data-sortear-duelo]"
          ? [sort.botaoOculto, sort.botaoDesabilitado]
          : [];
      },
    } as unknown as Document;
    expect(botaoSortearDueloVisivel(docAusente)).toBe(null);
    acionarSortearDuelo(docAusente);
    expect(sort.botaoOculto.click).not.toHaveBeenCalled();
    expect(sort.botaoDesabilitado.click).not.toHaveBeenCalled();
    expect(() =>
      acionarSortearDuelo({
        querySelectorAll() {
          return [];
        },
      } as unknown as Document),
    ).not.toThrow();
  });
});

describe("controle com_modelo (visibilidade)", () => {
  function controleMock(
    opcoes: {
      tagName?: string;
      id?: string;
      hidden?: boolean;
      disabled?: boolean;
      dataAttr?: boolean;
    } = {},
  ) {
    const self = {
      tagName: opcoes.tagName ?? "INPUT",
      id: opcoes.id ?? "rmm-com-modelo",
      hidden: !!opcoes.hidden,
      disabled: !!opcoes.disabled,
      click: vi.fn(),
      closest(sel: string) {
        return sel === "[hidden]" && opcoes.hidden ? self : null;
      },
      getClientRects() {
        return opcoes.hidden || opcoes.disabled
          ? []
          : [{ width: 1, height: 1 }];
      },
      matches(sel: string) {
        if (sel === SELETOR_COM_MODELO) return true;
        return false;
      },
    };
    return self;
  }

  it("aciona checkbox, botão ou link visível e habilitado", () => {
    for (const tag of ["INPUT", "BUTTON", "A"] as const) {
      const ctrl = controleMock({
        tagName: tag,
        id: tag === "INPUT" ? "mm-com-modelo" : "exc-com-modelo",
      });
      const docOk = {
        querySelectorAll(sel: string) {
          return sel === SELETOR_COM_MODELO ? [ctrl] : [];
        },
      } as unknown as Document;
      expect(controleComModeloVisivel(docOk)).toBe(ctrl);
      acionarComModelo(docOk);
      expect(ctrl.click).toHaveBeenCalledTimes(1);
    }
  });

  it("cobre os ids das páginas e [data-com-modelo]", () => {
    expect(SELETOR_COM_MODELO).toContain("#rmm-com-modelo");
    expect(SELETOR_COM_MODELO).toContain("#mm-com-modelo");
    expect(SELETOR_COM_MODELO).toContain("#exc-com-modelo");
    expect(SELETOR_COM_MODELO).toContain("#cmp-mm-com-modelo");
    expect(SELETOR_COM_MODELO).toContain("[data-com-modelo]");
  });

  it("silencia quando oculto, desabilitado ou ausente", () => {
    const oculto = controleMock({ hidden: true });
    const desabilitado = controleMock({
      id: "cmp-mm-com-modelo",
      disabled: true,
    });
    const docAusente = {
      querySelectorAll(sel: string) {
        return sel === SELETOR_COM_MODELO ? [oculto, desabilitado] : [];
      },
    } as unknown as Document;
    expect(controleComModeloVisivel(docAusente)).toBe(null);
    acionarComModelo(docAusente);
    expect(oculto.click).not.toHaveBeenCalled();
    expect(desabilitado.click).not.toHaveBeenCalled();
    expect(() =>
      acionarComModelo({
        querySelectorAll() {
          return [];
        },
      } as unknown as Document),
    ).not.toThrow();
  });
});

describe("filtro de tabela (helpers)", () => {
  function inputFiltro(opcoes: {
    id?: string;
    disabled?: boolean;
    hidden?: boolean;
    role?: string | null;
    dentroHidden?: boolean;
  }) {
    const self = {
      tagName: "INPUT",
      type: "search",
      id: opcoes.id ?? "filtro",
      disabled: !!opcoes.disabled,
      hidden: !!opcoes.hidden,
      focus: vi.fn(),
      select: vi.fn(),
      scrollIntoView: vi.fn(),
      getAttribute(nome: string) {
        if (nome === "role") return opcoes.role ?? null;
        return null;
      },
      closest(sel: string) {
        if (sel === "[hidden]" && (opcoes.hidden || opcoes.dentroHidden))
          return self;
        return null;
      },
      getClientRects() {
        return opcoes.hidden || opcoes.dentroHidden || opcoes.disabled
          ? []
          : [{ width: 1, height: 1 }];
      },
    };
    return self;
  }

  it("escolhe o primeiro filtro de tabela visível e habilitado", () => {
    const global = inputFiltro({ id: "busca-cidades", role: "combobox" });
    const oculto = inputFiltro({ id: "oculto", hidden: true });
    const desabilitado = inputFiltro({ id: "off", disabled: true });
    const combobox = inputFiltro({ id: "cmp-busca", role: "combobox" });
    const filtro = inputFiltro({ id: "rm-busca" });
    const outro = inputFiltro({ id: "re-busca" });

    const buscaGlobal = {
      contains(el: unknown) {
        return el === global;
      },
    } as unknown as HTMLElement;

    const doc = {
      querySelectorAll(sel: string) {
        return sel === 'input[type="search"]'
          ? [global, oculto, desabilitado, combobox, filtro, outro]
          : [];
      },
    } as unknown as Document;

    expect(filtroTabelaVisivel(doc, buscaGlobal)).toBe(filtro);
    expect(focarFiltroTabela(doc, buscaGlobal)).toBe(true);
    expect(filtro.focus).toHaveBeenCalled();
    expect(filtro.select).toHaveBeenCalled();
    expect(filtro.scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
    expect(outro.focus).not.toHaveBeenCalled();
    expect(global.focus).not.toHaveBeenCalled();
    expect(combobox.focus).not.toHaveBeenCalled();
  });

  it("ignora a busca global e comboboxes; não faz nada sem filtro", () => {
    const global = inputFiltro({ id: "busca-cidades", role: "combobox" });
    const veiculo = inputFiltro({ id: "filtro-veiculo", role: "combobox" });
    const oculto = inputFiltro({ id: "rm-busca", dentroHidden: true });

    const buscaGlobal = {
      contains(el: unknown) {
        return el === global;
      },
    } as unknown as HTMLElement;

    const docSoGlobal = {
      querySelectorAll(sel: string) {
        return sel === 'input[type="search"]' ? [global, veiculo, oculto] : [];
      },
    } as unknown as Document;
    expect(filtroTabelaVisivel(docSoGlobal, buscaGlobal)).toBe(null);
    expect(focarFiltroTabela(docSoGlobal, buscaGlobal)).toBe(false);
    expect(global.focus).not.toHaveBeenCalled();
    expect(veiculo.focus).not.toHaveBeenCalled();

    const docVazio = {
      querySelectorAll() {
        return [];
      },
    } as unknown as Document;
    expect(filtroTabelaVisivel(docVazio, buscaGlobal)).toBe(null);
    expect(() => focarFiltroTabela(docVazio, buscaGlobal)).not.toThrow();
  });

  it("reconhece filtro de tabela e exclui busca global / combobox", () => {
    const buscaTopo = inputFiltro({ id: "busca-cidades", role: "combobox" });
    const combobox = inputFiltro({ id: "cmp-busca", role: "combobox" });
    const filtro = inputFiltro({ id: "rm-busca" });
    const buscaGlobal = {
      contains(el: unknown) {
        return el === buscaTopo;
      },
    } as unknown as HTMLElement;

    expect(ehFiltroTabela(filtro as unknown as Element, buscaGlobal)).toBe(
      true,
    );
    expect(ehFiltroTabela(buscaTopo as unknown as Element, buscaGlobal)).toBe(
      false,
    );
    expect(ehFiltroTabela(combobox as unknown as Element, buscaGlobal)).toBe(
      false,
    );
    expect(ehFiltroTabela(null, buscaGlobal)).toBe(false);
    expect(
      ehFiltroTabela({ tagName: "DIV" } as unknown as Element, buscaGlobal),
    ).toBe(false);
  });

  it("foca a busca dos presets rápidos quando visível no mapa", () => {
    const buscaTopo = inputFiltro({ id: "busca-cidades", role: "combobox" });
    const presets = inputFiltro({ id: "presets-mapa-busca-input" });

    const buscaGlobal = {
      contains(el: unknown) {
        return el === buscaTopo;
      },
    } as unknown as HTMLElement;

    const doc = {
      querySelectorAll(sel: string) {
        return sel === 'input[type="search"]' ? [buscaTopo, presets] : [];
      },
    } as unknown as Document;

    expect(filtroTabelaVisivel(doc, buscaGlobal)).toBe(presets);
    expect(focarFiltroTabela(doc, buscaGlobal)).toBe(true);
    expect(presets.focus).toHaveBeenCalled();
    expect(presets.select).toHaveBeenCalled();
    expect(buscaTopo.focus).not.toHaveBeenCalled();
  });

  it("não foca a busca dos presets rápidos do mapa quando oculta", () => {
    const buscaTopo = inputFiltro({ id: "busca-cidades", role: "combobox" });
    const presets = inputFiltro({
      id: "presets-mapa-busca-input",
      dentroHidden: true,
    });

    const buscaGlobal = {
      contains(el: unknown) {
        return el === buscaTopo;
      },
    } as unknown as HTMLElement;

    const doc = {
      querySelectorAll(sel: string) {
        return sel === 'input[type="search"]' ? [buscaTopo, presets] : [];
      },
    } as unknown as Document;

    expect(focarFiltroTabela(doc, buscaGlobal)).toBe(false);
    expect(presets.focus).not.toHaveBeenCalled();
  });

  it("foca a busca dos destaques (#dst-busca) quando visível", () => {
    const buscaTopo = inputFiltro({ id: "busca-cidades", role: "combobox" });
    const destaques = inputFiltro({ id: "dst-busca" });

    const buscaGlobal = {
      contains(el: unknown) {
        return el === buscaTopo;
      },
    } as unknown as HTMLElement;

    const doc = {
      querySelectorAll(sel: string) {
        return sel === 'input[type="search"]' ? [buscaTopo, destaques] : [];
      },
    } as unknown as Document;

    expect(focarFiltroTabela(doc, buscaGlobal)).toBe(true);
    expect(destaques.focus).toHaveBeenCalled();
    expect(buscaTopo.focus).not.toHaveBeenCalled();
  });
});

describe("Esc no filtro de tabela", () => {
  function filtroComValor(valor: string) {
    return {
      tagName: "INPUT",
      type: "search",
      value: valor,
      disabled: false,
      blur: vi.fn(),
      dispatchEvent: vi.fn(),
      getAttribute() {
        return null;
      },
    };
  }

  it("com texto limpa o valor, dispara input e mantém o foco", () => {
    const filtro = filtroComValor("sp");
    expect(tratarEscFiltroTabela({ key: "Escape" }, filtro as never)).toBe(
      true,
    );
    expect(filtro.value).toBe("");
    expect(filtro.dispatchEvent).toHaveBeenCalledTimes(1);
    const ev = filtro.dispatchEvent.mock.calls[0]![0] as Event;
    expect(ev.type).toBe("input");
    expect(ev.bubbles).toBe(true);
    expect(filtro.blur).not.toHaveBeenCalled();
  });

  it("vazio chama blur()", () => {
    const filtro = filtroComValor("");
    expect(tratarEscFiltroTabela({ key: "Escape" }, filtro as never)).toBe(
      true,
    );
    expect(filtro.blur).toHaveBeenCalledTimes(1);
    expect(filtro.dispatchEvent).not.toHaveBeenCalled();
  });

  it("ignora outras teclas, modificadores e Esc já tratado", () => {
    const filtro = filtroComValor("x");
    expect(tratarEscFiltroTabela({ key: "Enter" }, filtro as never)).toBe(
      false,
    );
    expect(
      tratarEscFiltroTabela(
        { key: "Escape", defaultPrevented: true },
        filtro as never,
      ),
    ).toBe(false);
    expect(
      tratarEscFiltroTabela({ key: "Escape", ctrlKey: true }, filtro as never),
    ).toBe(false);
    expect(filtro.value).toBe("x");
    expect(filtro.blur).not.toHaveBeenCalled();
  });
});

describe("markup da ajuda", () => {
  it("expõe dialog acessível com as teclas pedidas", () => {
    const html = markupAjudaAtalhos();
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('aria-labelledby="atalhos-ajuda-titulo"');
    expect(html).toContain('id="atalhos-ajuda-titulo"');
    expect(html).toContain("<kbd>/</kbd>");
    expect(html).toContain("<kbd>f</kbd>");
    expect(html).toContain("Focar filtro da página ou dos presets do mapa");
    expect(html).not.toContain("Focar filtro da tabela atual");
    expect(html).toContain(
      '<kbd>f</kbd></span><span class="atalhos-ajuda-desc">Focar filtro da página ou dos presets do mapa</span>',
    );
    expect(html).toContain("<kbd>Esc</kbd>");
    expect(html).toContain("Fechar modais, menus, busca ou painéis");
    expect(html).toContain("<kbd>?</kbd>");
    expect(html).toContain("Abrir ou fechar esta ajuda");
    expect(html).toContain("<kbd>←</kbd>");
    expect(html).toContain("<kbd>→</kbd>");
    expect(html).toContain("Navegar pontos nos gráficos interativos");
    expect(html).toContain("<kbd>a</kbd>");
    expect(html).toContain("Cidade aleatória no mapa");
    expect(html).toContain("<kbd>t</kbd>");
    expect(html).toContain("Alternar tema claro/escuro");
    expect(html).toContain("<kbd>l</kbd>");
    expect(html).toContain("Copiar link da página");
    expect(html).toContain("<kbd>r</kbd>");
    expect(html).toContain("Copiar resumo da página ou cidade selecionada");
    expect(html).toContain("<kbd>c</kbd>");
    expect(html).toContain("Baixar CSV da visão atual");
    expect(html).toContain("<kbd>p</kbd>");
    expect(html).toContain("Baixar cartão PNG da visão atual");
    expect(html).toContain("<kbd>i</kbd>");
    expect(html).toContain("Inverter ordem no comparador");
    expect(html).toContain("<kbd>s</kbd>");
    expect(html).toContain("Sortear duelo no comparador ou preset no mapa");
    expect(html).toContain(
      '<kbd>s</kbd></span><span class="atalhos-ajuda-desc">Sortear duelo no comparador ou preset no mapa</span>',
    );
    expect(html).not.toContain(
      'atalhos-ajuda-desc">Sortear duelo no comparador</span>',
    );
    expect(html).toContain("<kbd>m</kbd>");
    expect(html).toContain('Alternar Ignorar "Sem modelo informado"');
    expect(html).toContain("<kbd>v</kbd>");
    expect(html).toContain("Favoritar ou desfavoritar a cidade atual");
    expect(html).toContain("<kbd>g</kbd>");
    expect(html).toContain("<kbd>b</kbd>");
    expect(html).toContain("<kbd>r</kbd>");
    expect(html).toContain("<kbd>u</kbd>");
    expect(html).toContain("<kbd>e</kbd>");
    expect(html).toContain("<kbd>c</kbd>");
    expect(html).toContain("<kbd>d</kbd>");
    expect(html).toContain("<kbd>x</kbd>");
    expect(html).toContain("<kbd>p</kbd>");
    expect(html).not.toContain("Focar a busca do topo");
    expect(html).toContain("Abrir a busca global");
    expect(html).toContain("⌘K no Mac");
    expect(html).toContain("<kbd>Ctrl</kbd>");
    expect(html).toContain("<kbd>K</kbd>");
    expect(html).toContain("Ir para Rankings");
    expect(html).toContain("Ir para Ranking de municípios");
    expect(html).toContain("Ir para Ranking de estados");
    expect(html).toContain("Ir para Exclusivos");
    expect(html).toContain("Ir para Pesquisa");
    expect(html).toContain("Ir para Sobre");
    expect(html).toContain("data-atalhos-fechar");
  });
});

/** Documento mínimo para exercitar ligarAtalhos sem jsdom. */
function docAtalhos() {
  const ouvintes = new Map<string, Set<EventListener>>();
  let ativo: HTMLElement | null = null;
  const dialogOuvintes = new Map<string, Set<EventListener>>();

  const fecharBtn = {
    focus: vi.fn(),
    addEventListener(tipo: string, fn: EventListener) {
      if (!dialogOuvintes.has(tipo)) dialogOuvintes.set(tipo, new Set());
      dialogOuvintes.get(tipo)!.add(fn);
    },
    closest(sel: string) {
      return sel === "[data-atalhos-fechar]" || sel === "button"
        ? fecharBtn
        : null;
    },
  };

  const dialog = {
    open: false,
    className: "atalhos-ajuda",
    tagName: "DIALOG",
    showModal() {
      this.open = true;
    },
    close() {
      if (!this.open) return;
      this.open = false;
      for (const fn of dialogOuvintes.get("close") ?? []) {
        fn({} as Event);
      }
    },
    getBoundingClientRect() {
      return { left: 100, right: 300, top: 100, bottom: 300 };
    },
    addEventListener(tipo: string, fn: EventListener) {
      if (!dialogOuvintes.has(tipo)) dialogOuvintes.set(tipo, new Set());
      dialogOuvintes.get(tipo)!.add(fn);
    },
    querySelector(sel: string) {
      if (sel === "[data-atalhos-fechar]" || sel === "dialog") return fecharBtn;
      return null;
    },
    matches(sel: string) {
      return sel === "dialog.atalhos-ajuda" || sel === "dialog";
    },
  };

  const input = {
    tagName: "INPUT",
    type: "search",
    value: "",
    focus: vi.fn(),
    select: vi.fn(),
    blur: vi.fn(),
    dispatchEvent: vi.fn(),
    setAttribute: vi.fn(),
    removeAttribute: vi.fn(),
    getAttribute(nome: string) {
      return nome === "role" ? "combobox" : null;
    },
  };

  const lista = { hidden: true, tagName: "DIV" };

  const busca = {
    querySelector(sel: string) {
      if (sel === "input") return input;
      if (sel === ".busca-lista") return lista;
      return null;
    },
    contains(el: unknown) {
      return el === input;
    },
  };

  let filtrosTabela: unknown[] = [];
  let botoesInverter: unknown[] = [];
  let botoesSortear: unknown[] = [];
  let botoesPresetAleatorio: unknown[] = [];
  let controlesComModelo: unknown[] = [];

  const bodyKids: unknown[] = [];
  const body = {
    appendChild(el: unknown) {
      bodyKids.push(el);
      return el;
    },
    querySelector(sel: string) {
      if (sel === "dialog.atalhos-ajuda" && bodyKids.includes(dialog))
        return dialog;
      return null;
    },
  };

  const doc = {
    body,
    get activeElement() {
      return ativo;
    },
    createElement(tag: string) {
      if (tag === "div") {
        return {
          innerHTML: "",
          querySelector(sel: string) {
            if (sel === "dialog" && this.innerHTML.includes("atalhos-ajuda"))
              return dialog;
            return null;
          },
        };
      }
      return {};
    },
    addEventListener(tipo: string, fn: EventListener) {
      if (!ouvintes.has(tipo)) ouvintes.set(tipo, new Set());
      ouvintes.get(tipo)!.add(fn);
    },
    querySelector() {
      return null;
    },
    querySelectorAll(sel: string) {
      if (sel === 'input[type="search"]') return filtrosTabela;
      if (sel === "[data-inverter-ordem]") return botoesInverter;
      if (sel === "[data-sortear-duelo]") return botoesSortear;
      if (sel === SELETOR_PRESET_ALEATORIO_MAPA) return botoesPresetAleatorio;
      if (sel === SELETOR_COM_MODELO) return controlesComModelo;
      return [];
    },
  };

  return {
    doc: doc as unknown as Document,
    busca: busca as unknown as HTMLElement,
    input,
    lista,
    dialog,
    fecharBtn,
    setFiltrosTabela(els: unknown[]) {
      filtrosTabela = els;
    },
    setBotoesInverter(els: unknown[]) {
      botoesInverter = els;
    },
    setBotoesSortear(els: unknown[]) {
      botoesSortear = els;
    },
    setBotoesPresetAleatorio(els: unknown[]) {
      botoesPresetAleatorio = els;
    },
    setControlesComModelo(els: unknown[]) {
      controlesComModelo = els;
    },
    setAtivo(el: HTMLElement | null) {
      ativo = el;
    },
    dispararKey(
      ev: Record<string, unknown>,
      alvo: unknown = { tagName: "BODY" },
    ) {
      const evento = {
        ...ev,
        target: alvo,
        preventDefault: vi.fn(),
      };
      for (const fn of [...(ouvintes.get("keydown") ?? [])]) {
        fn(evento as unknown as Event);
      }
      return evento;
    },
    dispararClick(alvo: { closest?: (sel: string) => unknown }) {
      const evento = {
        target: alvo,
        preventDefault: vi.fn(),
      };
      for (const fn of [...(ouvintes.get("click") ?? [])]) {
        fn(evento as unknown as Event);
      }
      return evento;
    },
  };
}

describe("ligarAtalhos (integração)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("abre e fecha a ajuda com ?, Esc e o botão ×, restaurando o foco", async () => {
    const ctx = docAtalhos();
    const clicks = new Set<EventListener>();
    const addOrig = ctx.fecharBtn.addEventListener;
    ctx.fecharBtn.addEventListener = (tipo: string, fn: EventListener) => {
      if (tipo === "click") clicks.add(fn);
      addOrig(tipo, fn);
    };

    const focoAnterior = vi.fn();
    const anterior = {
      tagName: "BUTTON",
      focus: focoAnterior,
    } as unknown as HTMLElement;
    ctx.setAtivo(anterior);

    ligarAtalhos({ busca: ctx.busca, raizAjuda: ctx.doc.body }, ctx.doc);

    expect(ctx.dialog.open).toBe(false);
    ctx.dispararKey({ key: "?" });
    await vi.dynamicImportSettled();
    expect(ctx.dialog.open).toBe(true);
    expect(ctx.fecharBtn.focus).toHaveBeenCalled();

    ctx.dispararKey({ key: "?" });
    expect(ctx.dialog.open).toBe(false);
    expect(focoAnterior).toHaveBeenCalled();

    ctx.setAtivo(anterior);
    focoAnterior.mockClear();
    ctx.dispararKey({ key: "?" });
    await vi.dynamicImportSettled();
    expect(ctx.dialog.open).toBe(true);
    ctx.dispararKey({ key: "Escape" });
    expect(ctx.dialog.open).toBe(false);
    expect(focoAnterior).toHaveBeenCalled();

    ctx.setAtivo(anterior);
    focoAnterior.mockClear();
    ctx.dispararKey({ key: "?" });
    await vi.dynamicImportSettled();
    expect(ctx.dialog.open).toBe(true);
    expect(clicks.size).toBeGreaterThan(0);
    for (const fn of clicks) fn({} as Event);
    expect(ctx.dialog.open).toBe(false);
    expect(focoAnterior).toHaveBeenCalled();
  });

  it("ignora ? dentro de inputs/selects/textareas ou com modificadores", () => {
    const ctx = docAtalhos();
    ligarAtalhos({ busca: ctx.busca, raizAjuda: ctx.doc.body }, ctx.doc);

    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      ctx.dispararKey({ key: "?" }, { tagName: tag });
      expect(ctx.dialog.open).toBe(false);
    }
    ctx.dispararKey({ key: "?", ctrlKey: true });
    expect(ctx.dialog.open).toBe(false);
    ctx.dispararKey({ key: "?", metaKey: true });
    expect(ctx.dialog.open).toBe(false);
    ctx.dispararKey({ key: "?", altKey: true });
    expect(ctx.dialog.open).toBe(false);
  });

  it("dispara aoCidadeAleatoria com a e ignora com ajuda aberta ou sem callback", async () => {
    const ctx = docAtalhos();
    const aoCidade = vi.fn();
    ligarAtalhos(
      {
        busca: ctx.busca,
        raizAjuda: ctx.doc.body,
        aoCidadeAleatoria: aoCidade,
      },
      ctx.doc,
    );

    const ev = ctx.dispararKey({ key: "a" });
    expect(aoCidade).toHaveBeenCalledTimes(1);
    expect(ev.preventDefault).toHaveBeenCalled();

    ctx.dispararKey({ key: "?" });
    await vi.dynamicImportSettled();
    expect(ctx.dialog.open).toBe(true);
    aoCidade.mockClear();
    ctx.dispararKey({ key: "a" });
    expect(aoCidade).not.toHaveBeenCalled();

    const ctx2 = docAtalhos();
    ligarAtalhos({ busca: ctx2.busca, raizAjuda: ctx2.doc.body }, ctx2.doc);
    ctx2.dispararKey({ key: "a" }); // sem callback: não explode
  });

  it("dispara aoAlternarTema com t, aoCopiarLink com l, aoCopiarResumo com r, CSV com c, PNG com p e favoritar com v", async () => {
    const ctx = docAtalhos();
    const aoTema = vi.fn();
    const aoLink = vi.fn();
    const aoResumo = vi.fn();
    const aoCsv = vi.fn();
    const aoPng = vi.fn();
    const aoFavoritar = vi.fn();
    const rotas: string[] = [];
    ligarAtalhos(
      {
        busca: ctx.busca,
        raizAjuda: ctx.doc.body,
        aoAlternarTema: aoTema,
        aoCopiarLink: aoLink,
        aoCopiarResumo: aoResumo,
        aoBaixarCsv: aoCsv,
        aoBaixarCartaoPng: aoPng,
        aoFavoritar,
        irPara: (h) => rotas.push(h),
      },
      ctx.doc,
    );

    const evT = ctx.dispararKey({ key: "t" });
    expect(aoTema).toHaveBeenCalledTimes(1);
    expect(evT.preventDefault).toHaveBeenCalled();

    const evL = ctx.dispararKey({ key: "l" });
    expect(aoLink).toHaveBeenCalledTimes(1);
    expect(evL.preventDefault).toHaveBeenCalled();

    const evR = ctx.dispararKey({ key: "r" });
    expect(aoResumo).toHaveBeenCalledTimes(1);
    expect(evR.preventDefault).toHaveBeenCalled();

    const evC = ctx.dispararKey({ key: "c" });
    expect(aoCsv).toHaveBeenCalledTimes(1);
    expect(evC.preventDefault).toHaveBeenCalled();

    const evP = ctx.dispararKey({ key: "p" });
    expect(aoPng).toHaveBeenCalledTimes(1);
    expect(evP.preventDefault).toHaveBeenCalled();

    const evV = ctx.dispararKey({ key: "v" });
    expect(aoFavoritar).toHaveBeenCalledTimes(1);
    expect(evV.preventDefault).toHaveBeenCalled();

    // Ctrl+L / Cmd+L não disparam o atalho.
    aoLink.mockClear();
    ctx.dispararKey({ key: "l", ctrlKey: true });
    ctx.dispararKey({ key: "l", metaKey: true });
    expect(aoLink).not.toHaveBeenCalled();

    // Acorde g pendente: t/l/v cancelam sem disparar; g+p/g+r/g+c navegam.
    aoTema.mockClear();
    aoLink.mockClear();
    aoResumo.mockClear();
    aoCsv.mockClear();
    aoPng.mockClear();
    aoFavoritar.mockClear();
    ctx.dispararKey({ key: "g" });
    ctx.dispararKey({ key: "t" });
    expect(aoTema).not.toHaveBeenCalled();
    ctx.dispararKey({ key: "g" });
    ctx.dispararKey({ key: "l" });
    expect(aoLink).not.toHaveBeenCalled();
    ctx.dispararKey({ key: "g" });
    ctx.dispararKey({ key: "p" });
    expect(aoPng).not.toHaveBeenCalled();
    expect(rotas.at(-1)).toBe("#/pesquisa");
    ctx.dispararKey({ key: "g" });
    ctx.dispararKey({ key: "v" });
    expect(aoFavoritar).not.toHaveBeenCalled();
    ctx.dispararKey({ key: "g" });
    ctx.dispararKey({ key: "r" });
    expect(aoResumo).not.toHaveBeenCalled();
    expect(rotas.at(-1)).toBe("#/ranking");
    ctx.dispararKey({ key: "g" });
    ctx.dispararKey({ key: "c" });
    expect(aoCsv).not.toHaveBeenCalled();
    expect(rotas.at(-1)).toBe("#/comparar");

    // Com ajuda aberta, não dispara.
    ctx.dispararKey({ key: "?" });
    await vi.dynamicImportSettled();
    expect(ctx.dialog.open).toBe(true);
    aoTema.mockClear();
    aoLink.mockClear();
    aoResumo.mockClear();
    aoCsv.mockClear();
    aoPng.mockClear();
    aoFavoritar.mockClear();
    ctx.dispararKey({ key: "t" });
    ctx.dispararKey({ key: "l" });
    ctx.dispararKey({ key: "r" });
    ctx.dispararKey({ key: "c" });
    ctx.dispararKey({ key: "p" });
    ctx.dispararKey({ key: "v" });
    expect(aoTema).not.toHaveBeenCalled();
    expect(aoLink).not.toHaveBeenCalled();
    expect(aoResumo).not.toHaveBeenCalled();
    expect(aoCsv).not.toHaveBeenCalled();
    expect(aoPng).not.toHaveBeenCalled();
    expect(aoFavoritar).not.toHaveBeenCalled();
  });

  it("aciona Copiar resumo só quando o botão está visível e habilitado", () => {
    const click = vi.fn();
    const botaoVisivel = {
      tagName: "BUTTON",
      hidden: false,
      disabled: false,
      click,
      closest() {
        return null;
      },
      getClientRects() {
        return [{ width: 1, height: 1 }];
      },
    };
    const botaoOculto = {
      tagName: "BUTTON",
      hidden: true,
      disabled: false,
      click: vi.fn(),
      closest(sel: string) {
        return sel === "[hidden]" ? botaoOculto : null;
      },
      getClientRects() {
        return [];
      },
    };
    const botaoDesabilitado = {
      tagName: "BUTTON",
      hidden: false,
      disabled: true,
      click: vi.fn(),
      closest() {
        return null;
      },
      getClientRects() {
        return [{ width: 1, height: 1 }];
      },
    };

    const docComBotao = {
      querySelectorAll(sel: string) {
        return sel === "[data-copiar-resumo]" ? [botaoVisivel] : [];
      },
    } as unknown as Document;
    expect(botaoCopiarResumoVisivel(docComBotao)).toBe(botaoVisivel);
    acionarCopiarResumo(docComBotao);
    expect(click).toHaveBeenCalledTimes(1);

    const docSemVisivel = {
      querySelectorAll(sel: string) {
        return sel === "[data-copiar-resumo]"
          ? [botaoOculto, botaoDesabilitado]
          : [];
      },
    } as unknown as Document;
    expect(botaoCopiarResumoVisivel(docSemVisivel)).toBe(null);
    acionarCopiarResumo(docSemVisivel);
    expect(botaoOculto.click).not.toHaveBeenCalled();
    expect(botaoDesabilitado.click).not.toHaveBeenCalled();

    const docVazio = {
      querySelectorAll() {
        return [];
      },
    } as unknown as Document;
    expect(botaoCopiarResumoVisivel(docVazio)).toBe(null);
    expect(() => acionarCopiarResumo(docVazio)).not.toThrow();
  });

  it("aciona Baixar CSV e cartão PNG só quando o botão está visível e habilitado", () => {
    function botoesMock() {
      const click = vi.fn();
      const botaoVisivel = {
        tagName: "BUTTON",
        hidden: false,
        disabled: false,
        click,
        closest() {
          return null;
        },
        getClientRects() {
          return [{ width: 1, height: 1 }];
        },
      };
      const botaoOculto = {
        tagName: "BUTTON",
        hidden: true,
        disabled: false,
        click: vi.fn(),
        closest(sel: string) {
          return sel === "[hidden]" ? botaoOculto : null;
        },
        getClientRects() {
          return [];
        },
      };
      const botaoDesabilitado = {
        tagName: "BUTTON",
        hidden: false,
        disabled: true,
        click: vi.fn(),
        closest() {
          return null;
        },
        getClientRects() {
          return [{ width: 1, height: 1 }];
        },
      };
      return { click, botaoVisivel, botaoOculto, botaoDesabilitado };
    }

    const csv = botoesMock();
    const docCsv = {
      querySelectorAll(sel: string) {
        return sel === "[data-baixar-csv]" ? [csv.botaoVisivel] : [];
      },
    } as unknown as Document;
    expect(botaoBaixarCsvVisivel(docCsv)).toBe(csv.botaoVisivel);
    acionarBaixarCsv(docCsv);
    expect(csv.click).toHaveBeenCalledTimes(1);

    const docCsvAusente = {
      querySelectorAll(sel: string) {
        return sel === "[data-baixar-csv]"
          ? [csv.botaoOculto, csv.botaoDesabilitado]
          : [];
      },
    } as unknown as Document;
    expect(botaoBaixarCsvVisivel(docCsvAusente)).toBe(null);
    acionarBaixarCsv(docCsvAusente);
    expect(csv.botaoOculto.click).not.toHaveBeenCalled();
    expect(csv.botaoDesabilitado.click).not.toHaveBeenCalled();
    expect(() =>
      acionarBaixarCsv({
        querySelectorAll() {
          return [];
        },
      } as unknown as Document),
    ).not.toThrow();

    const png = botoesMock();
    const docPng = {
      querySelectorAll(sel: string) {
        return sel === "[data-baixar-cartao]" ? [png.botaoVisivel] : [];
      },
    } as unknown as Document;
    expect(botaoBaixarCartaoVisivel(docPng)).toBe(png.botaoVisivel);
    acionarBaixarCartao(docPng);
    expect(png.click).toHaveBeenCalledTimes(1);

    const docPngAusente = {
      querySelectorAll(sel: string) {
        return sel === "[data-baixar-cartao]"
          ? [png.botaoOculto, png.botaoDesabilitado]
          : [];
      },
    } as unknown as Document;
    expect(botaoBaixarCartaoVisivel(docPngAusente)).toBe(null);
    acionarBaixarCartao(docPngAusente);
    expect(png.botaoOculto.click).not.toHaveBeenCalled();
    expect(png.botaoDesabilitado.click).not.toHaveBeenCalled();
    expect(() =>
      acionarBaixarCartao({
        querySelectorAll() {
          return [];
        },
      } as unknown as Document),
    ).not.toThrow();
  });

  it("navega com g + m/b/r/u/e/c/d/s e cancela timeout ou tecla inválida", async () => {
    vi.useFakeTimers();
    let agora = 1_000;
    const rotas: string[] = [];
    const ctx = docAtalhos();
    ligarAtalhos(
      {
        busca: ctx.busca,
        raizAjuda: ctx.doc.body,
        irPara: (h) => rotas.push(h),
        agora: () => agora,
        tempoAcordeMs: 1000,
      },
      ctx.doc,
    );

    const casos: Array<[string, string]> = [
      ["m", HASH_MAPA],
      ["b", HASH_BRASIL],
      ["r", "#/ranking"],
      ["u", "#/ranking/municipios"],
      ["e", "#/ranking/estados"],
      ["c", "#/comparar"],
      ["d", HASH_DESTAQUES],
      ["s", HASH_SOBRE],
    ];
    for (const [tecla, hash] of casos) {
      ctx.dispararKey({ key: "g" });
      ctx.dispararKey({ key: tecla });
      expect(rotas.at(-1)).toBe(hash);
    }

    // Timeout: após 1000ms o "g" pendente some e "m" sozinho não navega.
    const antes = rotas.length;
    ctx.dispararKey({ key: "g" });
    agora += 1001;
    vi.advanceTimersByTime(1001);
    ctx.dispararKey({ key: "m" });
    expect(rotas.length).toBe(antes);

    // Tecla inválida cancela sem navegar.
    ctx.dispararKey({ key: "g" });
    ctx.dispararKey({ key: "z" });
    expect(rotas.length).toBe(antes);

    // Ignorado dentro de input.
    ctx.dispararKey({ key: "g" }, { tagName: "INPUT" });
    ctx.dispararKey({ key: "r" }, { tagName: "INPUT" });
    expect(rotas.length).toBe(antes);

    // Ignorado com modal aberto.
    ctx.dispararKey({ key: "?" });
    await vi.dynamicImportSettled();
    expect(ctx.dialog.open).toBe(true);
    ctx.dispararKey({ key: "g" });
    ctx.dispararKey({ key: "r" });
    expect(rotas.length).toBe(antes);
  });

  it("mantém / focando a busca e Esc fechando a lista", () => {
    const ctx = docAtalhos();
    ctx.lista.hidden = false;
    ctx.setAtivo(ctx.input as unknown as HTMLElement);
    ligarAtalhos({ busca: ctx.busca, raizAjuda: ctx.doc.body }, ctx.doc);

    ctx.dispararKey({ key: "/" });
    expect(ctx.input.focus).toHaveBeenCalled();
    expect(ctx.input.select).toHaveBeenCalled();

    ctx.dispararKey({ key: "Escape" });
    expect(ctx.lista.hidden).toBe(true);
    expect(ctx.input.blur).toHaveBeenCalled();
  });

  it("Esc no filtro de tabela limpa texto ou tira o foco; não intercepta a busca global", async () => {
    const ctx = docAtalhos();
    const filtro = {
      tagName: "INPUT",
      type: "search",
      value: "são paulo",
      disabled: false,
      focus: vi.fn(),
      select: vi.fn(),
      blur: vi.fn(),
      dispatchEvent: vi.fn(),
      scrollIntoView: vi.fn(),
      getAttribute() {
        return null;
      },
      closest() {
        return null;
      },
      getClientRects() {
        return [{ width: 1, height: 1 }];
      },
    };
    ctx.setFiltrosTabela([filtro]);
    ligarAtalhos({ busca: ctx.busca, raizAjuda: ctx.doc.body }, ctx.doc);

    // Com texto: limpa, dispara input, mantém foco.
    const evLimpa = ctx.dispararKey({ key: "Escape" }, filtro);
    expect(evLimpa.preventDefault).toHaveBeenCalled();
    expect(filtro.value).toBe("");
    expect(filtro.dispatchEvent).toHaveBeenCalledTimes(1);
    const inputEv = filtro.dispatchEvent.mock.calls[0]![0] as Event;
    expect(inputEv.type).toBe("input");
    expect(inputEv.bubbles).toBe(true);
    expect(filtro.blur).not.toHaveBeenCalled();

    // Vazio: blur.
    filtro.dispatchEvent.mockClear();
    const evBlur = ctx.dispararKey({ key: "Escape" }, filtro);
    expect(evBlur.preventDefault).toHaveBeenCalled();
    expect(filtro.blur).toHaveBeenCalledTimes(1);
    expect(filtro.dispatchEvent).not.toHaveBeenCalled();

    // Busca global `/`: Esc não limpa pelo filtro — fecha a lista e tira o foco.
    ctx.lista.hidden = false;
    ctx.input.value = "rio";
    ctx.input.dispatchEvent.mockClear();
    ctx.input.blur.mockClear();
    ctx.setAtivo(ctx.input as unknown as HTMLElement);
    const evBusca = ctx.dispararKey({ key: "Escape" }, ctx.input);
    expect(ctx.lista.hidden).toBe(true);
    expect(ctx.input.blur).toHaveBeenCalled();
    expect(ctx.input.value).toBe("rio");
    expect(ctx.input.dispatchEvent).not.toHaveBeenCalled();
    expect(evBusca.preventDefault).not.toHaveBeenCalled();

    // Com o modal `?` aberto, Esc fecha a ajuda (prioridade) sem limpar o filtro.
    filtro.value = "abc";
    filtro.blur.mockClear();
    filtro.dispatchEvent.mockClear();
    ctx.dispararKey({ key: "?" });
    await vi.dynamicImportSettled();
    expect(ctx.dialog.open).toBe(true);
    const evModal = ctx.dispararKey({ key: "Escape" }, filtro);
    expect(ctx.dialog.open).toBe(false);
    expect(evModal.preventDefault).toHaveBeenCalled();
    expect(filtro.value).toBe("abc");
    expect(filtro.blur).not.toHaveBeenCalled();
    expect(filtro.dispatchEvent).not.toHaveBeenCalled();
  });

  it("foca o filtro de tabela com f e ignora busca global, ocultos e campos", async () => {
    const ctx = docAtalhos();
    const comboboxMapa = {
      tagName: "INPUT",
      type: "search",
      disabled: false,
      hidden: false,
      focus: vi.fn(),
      select: vi.fn(),
      scrollIntoView: vi.fn(),
      getAttribute(nome: string) {
        return nome === "role" ? "combobox" : null;
      },
      closest() {
        return null;
      },
      getClientRects() {
        return [{ width: 1, height: 1 }];
      },
    };
    const filtroOculto = {
      tagName: "INPUT",
      type: "search",
      disabled: false,
      hidden: true,
      focus: vi.fn(),
      select: vi.fn(),
      scrollIntoView: vi.fn(),
      getAttribute() {
        return null;
      },
      closest(sel: string) {
        return sel === "[hidden]" ? filtroOculto : null;
      },
      getClientRects() {
        return [];
      },
    };
    const filtro = {
      tagName: "INPUT",
      type: "search",
      disabled: false,
      hidden: false,
      focus: vi.fn(),
      select: vi.fn(),
      scrollIntoView: vi.fn(),
      getAttribute() {
        return null;
      },
      closest() {
        return null;
      },
      getClientRects() {
        return [{ width: 1, height: 1 }];
      },
    };

    // Busca global (dentro de #busca) + combobox do mapa + filtro oculto + filtro ok.
    ctx.setFiltrosTabela([ctx.input, comboboxMapa, filtroOculto, filtro]);
    ligarAtalhos({ busca: ctx.busca, raizAjuda: ctx.doc.body }, ctx.doc);

    const ev = ctx.dispararKey({ key: "f" });
    expect(ev.preventDefault).toHaveBeenCalled();
    expect(filtro.focus).toHaveBeenCalled();
    expect(filtro.select).toHaveBeenCalled();
    expect(filtro.scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
    expect(ctx.input.focus).not.toHaveBeenCalled();
    expect(comboboxMapa.focus).not.toHaveBeenCalled();
    expect(filtroOculto.focus).not.toHaveBeenCalled();

    // Dentro de input / com modificadores: não refoca.
    filtro.focus.mockClear();
    filtro.select.mockClear();
    ctx.dispararKey({ key: "f" }, { tagName: "INPUT" });
    ctx.dispararKey({ key: "f", ctrlKey: true });
    ctx.dispararKey({ key: "f", metaKey: true });
    ctx.dispararKey({ key: "f", altKey: true });
    ctx.dispararKey({ key: "f", shiftKey: true });
    expect(filtro.focus).not.toHaveBeenCalled();

    // Com ajuda aberta: não foca.
    ctx.dispararKey({ key: "?" });
    await vi.dynamicImportSettled();
    expect(ctx.dialog.open).toBe(true);
    ctx.dispararKey({ key: "f" });
    expect(filtro.focus).not.toHaveBeenCalled();

    // Sem filtro visível: não preventDefault e não explode.
    const ctx2 = docAtalhos();
    ctx2.setFiltrosTabela([comboboxMapa, filtroOculto]);
    ligarAtalhos({ busca: ctx2.busca, raizAjuda: ctx2.doc.body }, ctx2.doc);
    const ev2 = ctx2.dispararKey({ key: "f" });
    expect(ev2.preventDefault).not.toHaveBeenCalled();
    expect(comboboxMapa.focus).not.toHaveBeenCalled();
  });

  it("aciona i/s nos botões Inverter ordem e Sortear duelo visíveis", async () => {
    function botaoMock(
      opcoes: {
        hidden?: boolean;
        disabled?: boolean;
      } = {},
    ) {
      const self = {
        tagName: "BUTTON",
        hidden: !!opcoes.hidden,
        disabled: !!opcoes.disabled,
        click: vi.fn(),
        closest(sel: string) {
          return sel === "[hidden]" && opcoes.hidden ? self : null;
        },
        getClientRects() {
          return opcoes.hidden || opcoes.disabled
            ? []
            : [{ width: 1, height: 1 }];
        },
      };
      return self;
    }

    const inverter = botaoMock();
    const sortear = botaoMock();
    const ctx = docAtalhos();
    ctx.setBotoesInverter([inverter]);
    ctx.setBotoesSortear([sortear]);
    const rotas: string[] = [];
    ligarAtalhos(
      {
        busca: ctx.busca,
        raizAjuda: ctx.doc.body,
        irPara: (h) => rotas.push(h),
      },
      ctx.doc,
    );

    const evI = ctx.dispararKey({ key: "i" });
    expect(evI.preventDefault).toHaveBeenCalled();
    expect(inverter.click).toHaveBeenCalledTimes(1);

    const evS = ctx.dispararKey({ key: "s" });
    expect(evS.preventDefault).toHaveBeenCalled();
    expect(sortear.click).toHaveBeenCalledTimes(1);

    // Dentro de input / com modificadores: não aciona.
    inverter.click.mockClear();
    sortear.click.mockClear();
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      ctx.dispararKey({ key: "i" }, { tagName: tag });
      ctx.dispararKey({ key: "s" }, { tagName: tag });
    }
    ctx.dispararKey({ key: "i", ctrlKey: true });
    ctx.dispararKey({ key: "s", metaKey: true });
    ctx.dispararKey({ key: "i", altKey: true });
    ctx.dispararKey({ key: "s", shiftKey: true });
    expect(inverter.click).not.toHaveBeenCalled();
    expect(sortear.click).not.toHaveBeenCalled();

    // Com ajuda aberta: não aciona.
    ctx.dispararKey({ key: "?" });
    await vi.dynamicImportSettled();
    expect(ctx.dialog.open).toBe(true);
    ctx.dispararKey({ key: "i" });
    ctx.dispararKey({ key: "s" });
    expect(inverter.click).not.toHaveBeenCalled();
    expect(sortear.click).not.toHaveBeenCalled();
    ctx.dispararKey({ key: "?" }); // fecha ajuda
    expect(ctx.dialog.open).toBe(false);

    // Acorde g pendente: i cancela sem disparar; g+s navega para Sobre.
    ctx.dispararKey({ key: "g" });
    ctx.dispararKey({ key: "i" });
    expect(inverter.click).not.toHaveBeenCalled();
    ctx.dispararKey({ key: "g" });
    ctx.dispararKey({ key: "s" });
    expect(sortear.click).not.toHaveBeenCalled();
    expect(rotas.at(-1)).toBe(HASH_SOBRE);

    // Botão oculto / desabilitado / ausente: não preventDefault.
    const oculto = botaoMock({ hidden: true });
    const desabilitado = botaoMock({ disabled: true });
    const ctx2 = docAtalhos();
    ctx2.setBotoesInverter([oculto, desabilitado]);
    ctx2.setBotoesSortear([]);
    ligarAtalhos({ busca: ctx2.busca, raizAjuda: ctx2.doc.body }, ctx2.doc);
    const evOculto = ctx2.dispararKey({ key: "i" });
    expect(evOculto.preventDefault).not.toHaveBeenCalled();
    expect(oculto.click).not.toHaveBeenCalled();
    expect(desabilitado.click).not.toHaveBeenCalled();
    const evAusente = ctx2.dispararKey({ key: "s" });
    expect(evAusente.preventDefault).not.toHaveBeenCalled();
  });

  it("aciona m no controle com_modelo visível; g+m navega para o mapa", async () => {
    function controleMock(
      opcoes: {
        tagName?: string;
        hidden?: boolean;
        disabled?: boolean;
      } = {},
    ) {
      const self = {
        tagName: opcoes.tagName ?? "INPUT",
        hidden: !!opcoes.hidden,
        disabled: !!opcoes.disabled,
        click: vi.fn(),
        closest(sel: string) {
          return sel === "[hidden]" && opcoes.hidden ? self : null;
        },
        getClientRects() {
          return opcoes.hidden || opcoes.disabled
            ? []
            : [{ width: 1, height: 1 }];
        },
      };
      return self;
    }

    const checkbox = controleMock({ tagName: "INPUT" });
    const ctx = docAtalhos();
    ctx.setControlesComModelo([checkbox]);
    const rotas: string[] = [];
    ligarAtalhos(
      {
        busca: ctx.busca,
        raizAjuda: ctx.doc.body,
        irPara: (h) => rotas.push(h),
      },
      ctx.doc,
    );

    const evM = ctx.dispararKey({ key: "m" });
    expect(evM.preventDefault).toHaveBeenCalled();
    expect(checkbox.click).toHaveBeenCalledTimes(1);

    // M maiúsculo também aciona.
    checkbox.click.mockClear();
    const evMaiusculo = ctx.dispararKey({ key: "M" });
    expect(evMaiusculo.preventDefault).toHaveBeenCalled();
    expect(checkbox.click).toHaveBeenCalledTimes(1);

    // Dentro de input / com modificadores: não aciona.
    checkbox.click.mockClear();
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      ctx.dispararKey({ key: "m" }, { tagName: tag });
    }
    ctx.dispararKey({ key: "m", ctrlKey: true });
    ctx.dispararKey({ key: "m", metaKey: true });
    ctx.dispararKey({ key: "m", altKey: true });
    ctx.dispararKey({ key: "m", shiftKey: true });
    expect(checkbox.click).not.toHaveBeenCalled();

    // Com ajuda aberta: não aciona.
    ctx.dispararKey({ key: "?" });
    await vi.dynamicImportSettled();
    expect(ctx.dialog.open).toBe(true);
    ctx.dispararKey({ key: "m" });
    expect(checkbox.click).not.toHaveBeenCalled();
    ctx.dispararKey({ key: "?" }); // fecha ajuda
    expect(ctx.dialog.open).toBe(false);

    // Acorde g+m: navega para o mapa; m isolado não dispara o toggle.
    checkbox.click.mockClear();
    ctx.dispararKey({ key: "g" });
    ctx.dispararKey({ key: "m" });
    expect(checkbox.click).not.toHaveBeenCalled();
    expect(rotas.at(-1)).toBe(HASH_MAPA);

    // Botão e link também são acionados quando visíveis.
    for (const tag of ["BUTTON", "A"] as const) {
      const ctrl = controleMock({ tagName: tag });
      const ctxTag = docAtalhos();
      ctxTag.setControlesComModelo([ctrl]);
      ligarAtalhos(
        { busca: ctxTag.busca, raizAjuda: ctxTag.doc.body },
        ctxTag.doc,
      );
      const ev = ctxTag.dispararKey({ key: "m" });
      expect(ev.preventDefault).toHaveBeenCalled();
      expect(ctrl.click).toHaveBeenCalledTimes(1);
    }

    // Oculto / desabilitado / ausente: não preventDefault.
    const oculto = controleMock({ hidden: true });
    const desabilitado = controleMock({ disabled: true });
    const ctx2 = docAtalhos();
    ctx2.setControlesComModelo([oculto, desabilitado]);
    ligarAtalhos({ busca: ctx2.busca, raizAjuda: ctx2.doc.body }, ctx2.doc);
    const evOculto = ctx2.dispararKey({ key: "m" });
    expect(evOculto.preventDefault).not.toHaveBeenCalled();
    expect(oculto.click).not.toHaveBeenCalled();
    expect(desabilitado.click).not.toHaveBeenCalled();

    const ctx3 = docAtalhos();
    ctx3.setControlesComModelo([]);
    ligarAtalhos({ busca: ctx3.busca, raizAjuda: ctx3.doc.body }, ctx3.doc);
    const evAusente = ctx3.dispararKey({ key: "m" });
    expect(evAusente.preventDefault).not.toHaveBeenCalled();
  });

  it("abre a ajuda pelo gatilho data-atalhos-ajuda do rodapé", async () => {
    const ctx = docAtalhos();
    ligarAtalhos({ busca: ctx.busca, raizAjuda: ctx.doc.body }, ctx.doc);
    ctx.dispararClick({
      closest(sel: string) {
        return sel === "[data-atalhos-ajuda]" ? {} : null;
      },
    });
    await vi.dynamicImportSettled();
    expect(ctx.dialog.open).toBe(true);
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

describe("atalho s (Aleatório dos presets do mapa)", () => {
  function botaoMock(opcoes: { hidden?: boolean; disabled?: boolean } = {}) {
    const self = {
      tagName: "BUTTON",
      hidden: !!opcoes.hidden,
      disabled: !!opcoes.disabled,
      click: vi.fn(),
      closest(sel: string) {
        return sel === "[hidden]" && opcoes.hidden ? self : null;
      },
      getClientRects() {
        return opcoes.hidden ? [] : [{ width: 1, height: 1 }];
      },
    };
    return self;
  }

  function ligar(presets: unknown[], sortear: unknown[] = []) {
    const ctx = docAtalhos();
    ctx.setBotoesPresetAleatorio(presets);
    ctx.setBotoesSortear(sortear);
    ligarAtalhos(
      { busca: ctx.busca, raizAjuda: ctx.doc.body, irPara: () => {} },
      ctx.doc,
    );
    return ctx;
  }

  afterEach(() => {
    vi.useRealTimers();
  });

  it("encontra o botão Aleatório só quando visível e habilitado", () => {
    const ok = botaoMock();
    const docOk = {
      querySelectorAll(sel: string) {
        return sel === SELETOR_PRESET_ALEATORIO_MAPA ? [ok] : [];
      },
    } as unknown as Document;
    expect(botaoPresetAleatorioMapaVisivel(docOk)).toBe(ok);
    expect(botaoSorteioAtalhoS(docOk)).toBe(ok);
    acionarSorteioAtalhoS(docOk);
    expect(ok.click).toHaveBeenCalledTimes(1);

    const oculto = botaoMock({ hidden: true });
    const desabilitado = botaoMock({ disabled: true });
    const docNao = {
      querySelectorAll(sel: string) {
        return sel === SELETOR_PRESET_ALEATORIO_MAPA
          ? [oculto, desabilitado]
          : [];
      },
    } as unknown as Document;
    expect(botaoPresetAleatorioMapaVisivel(docNao)).toBe(null);
    expect(botaoSorteioAtalhoS(docNao)).toBe(null);
    acionarSorteioAtalhoS(docNao);
    expect(oculto.click).not.toHaveBeenCalled();
    expect(desabilitado.click).not.toHaveBeenCalled();
  });

  it("prioriza Sortear duelo quando os dois estão visíveis", () => {
    const duelo = botaoMock();
    const preset = botaoMock();
    const doc = {
      querySelectorAll(sel: string) {
        if (sel === "[data-sortear-duelo]") return [duelo];
        if (sel === SELETOR_PRESET_ALEATORIO_MAPA) return [preset];
        return [];
      },
    } as unknown as Document;
    acionarSorteioAtalhoS(doc);
    expect(duelo.click).toHaveBeenCalledTimes(1);
    expect(preset.click).not.toHaveBeenCalled();

    // Duelo desabilitado não bloqueia o Aleatório do mapa.
    const dueloDesabilitado = botaoMock({ disabled: true });
    const preset2 = botaoMock();
    const doc2 = {
      querySelectorAll(sel: string) {
        if (sel === "[data-sortear-duelo]") return [dueloDesabilitado];
        if (sel === SELETOR_PRESET_ALEATORIO_MAPA) return [preset2];
        return [];
      },
    } as unknown as Document;
    acionarSorteioAtalhoS(doc2);
    expect(dueloDesabilitado.click).not.toHaveBeenCalled();
    expect(preset2.click).toHaveBeenCalledTimes(1);
  });

  it("aciona o Aleatório do mapa com s / S quando visível e habilitado", () => {
    const preset = botaoMock();
    const ctx = ligar([preset]);
    const ev = ctx.dispararKey({ key: "s" });
    expect(ev.preventDefault).toHaveBeenCalled();
    expect(preset.click).toHaveBeenCalledTimes(1);
    ctx.dispararKey({ key: "S" });
    expect(preset.click).toHaveBeenCalledTimes(2);
  });

  it("não dispara quando o Aleatório do mapa está desabilitado ou oculto", () => {
    const desabilitado = botaoMock({ disabled: true });
    const oculto = botaoMock({ hidden: true });
    const ctx = ligar([desabilitado, oculto]);
    const ev = ctx.dispararKey({ key: "s" });
    expect(ev.preventDefault).not.toHaveBeenCalled();
    expect(desabilitado.click).not.toHaveBeenCalled();
    expect(oculto.click).not.toHaveBeenCalled();

    const ctx2 = ligar([]);
    const ev2 = ctx2.dispararKey({ key: "s" });
    expect(ev2.preventDefault).not.toHaveBeenCalled();
  });

  it("continua acionando Sortear duelo nos comparadores, com prioridade", () => {
    const duelo = botaoMock();
    const preset = botaoMock();
    const ctx = ligar([preset], [duelo]);
    ctx.dispararKey({ key: "s" });
    expect(duelo.click).toHaveBeenCalledTimes(1);
    expect(preset.click).not.toHaveBeenCalled();
  });

  it("não dispara o Aleatório do mapa em campos, com modificadores ou com ajuda aberta", async () => {
    const preset = botaoMock();
    const ctx = ligar([preset]);
    for (const tag of ["INPUT", "TEXTAREA", "SELECT"]) {
      ctx.dispararKey({ key: "s" }, { tagName: tag });
    }
    ctx.dispararKey({ key: "s" }, { tagName: "DIV", isContentEditable: true });
    ctx.dispararKey({ key: "s", ctrlKey: true });
    ctx.dispararKey({ key: "s", metaKey: true });
    ctx.dispararKey({ key: "s", altKey: true });
    ctx.dispararKey({ key: "s", shiftKey: true });
    expect(preset.click).not.toHaveBeenCalled();

    ctx.dispararKey({ key: "?" });
    await vi.dynamicImportSettled();
    expect(ctx.dialog.open).toBe(true);
    ctx.dispararKey({ key: "s" });
    expect(preset.click).not.toHaveBeenCalled();
    ctx.dispararKey({ key: "?" });
    expect(ctx.dialog.open).toBe(false);

    ctx.dispararKey({ key: "s" });
    expect(preset.click).toHaveBeenCalledTimes(1);

    // Acorde g pendente: g+s navega para Sobre sem sortear preset.
    const rotas: string[] = [];
    const preset2 = botaoMock();
    const ctx2 = docAtalhos();
    ctx2.setBotoesPresetAleatorio([preset2]);
    ligarAtalhos(
      {
        busca: ctx2.busca,
        raizAjuda: ctx2.doc.body,
        irPara: (h) => rotas.push(h),
      },
      ctx2.doc,
    );
    ctx2.dispararKey({ key: "g" });
    ctx2.dispararKey({ key: "s" });
    expect(preset2.click).not.toHaveBeenCalled();
    expect(rotas).toEqual([HASH_SOBRE]);
  });
});
