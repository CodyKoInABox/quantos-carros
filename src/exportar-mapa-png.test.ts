import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it, vi } from "vitest";
import { copiarCanvasPngOuBaixar } from "./cartao-clipboard";
import {
  CORES_EXPORTACAO,
  canvasParaBlob,
  coresExportacaoDoTema,
  distribuirLegenda,
  escalaExportacao,
  mesReferenciaParaArquivo,
  montarSubtitulo,
  nomeArquivoPng,
  periodoCurto,
  slug,
  temaExportacaoDoDocumento,
  textoFonte,
} from "./exportar-mapa-png";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const modulo = readFileSync(join(raiz, "src/exportar-mapa-png.ts"), "utf8");
const css = readFileSync(join(raiz, "src/compartilhar-moderno.css"), "utf8");

describe("isolamento CSS / módulo", () => {
  it("importa CSS dedicado e não toca style.css / main.ts", () => {
    expect(modulo).toContain('import "./compartilhar-moderno.css"');
    expect(modulo).toContain('import "./graficos-export-ux-moderno.css"');
    expect(modulo).not.toContain('import "./style.css"');
    const main = readFileSync(join(raiz, "src/main.ts"), "utf8");
    const style = readFileSync(join(raiz, "src/style.css"), "utf8");
    expect(main).not.toContain("compartilhar-moderno");
    expect(main).not.toContain("graficos-export-ux-moderno");
    expect(style).not.toContain("--cm-anel");
    expect(style).not.toContain("--ge-ux-anel");
  });

  it("CSS cobre :focus-visible, tema escuro, contraste e @media print", () => {
    expect(css).toContain(":focus-visible");
    expect(css).toContain(".copiar-link");
    expect(css).toContain("[data-copiar-link]");
    expect(css).toContain(".salvar-imagem");
    expect(css).toContain(".copiar-imagem-mapa");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media print");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("--cm-link");
  });
});

describe("tema e fundo sólido (claro / escuro)", () => {
  it("expõe paleta sólida distinta para claro e escuro", () => {
    expect(coresExportacaoDoTema("claro").fundo).toBe("#ffffff");
    expect(coresExportacaoDoTema("escuro").fundo).toBe("#0f172a");
    expect(CORES_EXPORTACAO.claro.texto).toBe("#1f2328");
    expect(CORES_EXPORTACAO.escuro.texto).toBe("#e2e8f0");
    expect(coresExportacaoDoTema("claro").fundo).not.toBe(
      coresExportacaoDoTema("escuro").fundo,
    );
    expect(coresExportacaoDoTema("claro").textoSuave).toBe("#57606a");
    expect(coresExportacaoDoTema("escuro").textoSuave).toBe("#a3b1c2");
  });

  it("lê data-tema do documento", () => {
    const doc = (tema: string | null) =>
      ({
        documentElement: {
          getAttribute: (nome: string) => (nome === "data-tema" ? tema : null),
        },
      }) as Pick<Document, "documentElement">;
    expect(temaExportacaoDoDocumento(doc("escuro"))).toBe("escuro");
    expect(temaExportacaoDoDocumento(doc(null))).toBe("claro");
    expect(temaExportacaoDoDocumento(doc("claro"))).toBe("claro");
  });
});

describe("período e subtítulo", () => {
  it("abrevia o mês por extenso", () => {
    expect(periodoCurto("outubro de 2026")).toBe("out/2026");
    expect(periodoCurto("dezembro de 2020")).toBe("dez/2020");
    expect(periodoCurto("março de 2014")).toBe("mar/2014");
  });

  it("mantém períodos já curtos ou de crescimento", () => {
    expect(periodoCurto("dez/2013 → out/2026")).toBe("dez/2013 → out/2026");
    expect(periodoCurto("")).toBe("");
  });

  it("monta o subtítulo com recorte e período", () => {
    expect(montarSubtitulo("Brasil", "outubro de 2026")).toBe(
      "Brasil · out/2026",
    );
    expect(montarSubtitulo("Região Nordeste", "dezembro de 2020")).toBe(
      "Região Nordeste · dez/2020",
    );
    expect(montarSubtitulo("São Paulo", "dez/2013 → out/2026")).toBe(
      "São Paulo · dez/2013 → out/2026",
    );
    expect(montarSubtitulo("", "")).toBe("Brasil");
  });

  it("monta a linha de fonte com SENATRAN, IBGE e mês", () => {
    expect(textoFonte("outubro de 2026")).toBe(
      "Fonte: SENATRAN (out/2026) · IBGE · codykoinabox.github.io/quantos-carros",
    );
    expect(textoFonte("")).toBe(
      "Fonte: SENATRAN · IBGE · codykoinabox.github.io/quantos-carros",
    );
    expect(textoFonte("2026-10")).toBe(
      "Fonte: SENATRAN (2026-10) · IBGE · codykoinabox.github.io/quantos-carros",
    );
  });
});

describe("mês YYYY-MM para nome de arquivo", () => {
  it("aceita ISO, mês longo e curto", () => {
    expect(mesReferenciaParaArquivo("2026-10")).toBe("2026-10");
    expect(mesReferenciaParaArquivo(" 2026-10 ")).toBe("2026-10");
    expect(mesReferenciaParaArquivo("outubro de 2026")).toBe("2026-10");
    expect(mesReferenciaParaArquivo("março de 2014")).toBe("2014-03");
    expect(mesReferenciaParaArquivo("out/2026")).toBe("2026-10");
    expect(mesReferenciaParaArquivo("dez/2020")).toBe("2020-12");
  });

  it("rejeita faixas, vazios e valores inválidos", () => {
    expect(mesReferenciaParaArquivo("dez/2013 → out/2026")).toBe(null);
    expect(mesReferenciaParaArquivo("2026-10-01")).toBe(null);
    expect(mesReferenciaParaArquivo("2026-13")).toBe(null);
    expect(mesReferenciaParaArquivo("")).toBe(null);
    expect(mesReferenciaParaArquivo(undefined)).toBe(null);
  });
});

describe("nome do arquivo", () => {
  it("gera slug sem acentos", () => {
    expect(slug("Região Nordeste")).toBe("regiao-nordeste");
    expect(slug("Motocicletas por 1.000 hab.")).toBe(
      "motocicletas-por-1-000-hab",
    );
    expect(slug("Total: % da frota")).toBe("total-pct-da-frota");
    expect(slug("Motocicleta (% da frota)")).toBe("motocicleta-pct-da-frota");
    expect(slug("Automóvel (% da frota)")).toBe("automovel-pct-da-frota");
  });

  it("inclui título, recorte e YYYY-MM quando o mês é parseável", () => {
    expect(
      nomeArquivoPng("Total de veículos", "Brasil", "outubro de 2026"),
    ).toBe("quantos-carros-mapa-total-de-veiculos-brasil-2026-10.png");
    expect(nomeArquivoPng("Total", "SP", "out/2026")).toBe(
      "quantos-carros-mapa-total-sp-2026-10.png",
    );
    expect(
      nomeArquivoPng("Total", "Brasil", "dezembro de 2020", "2020-12"),
    ).toBe("quantos-carros-mapa-total-brasil-2020-12.png");
  });

  it("preserva faixa de crescimento no slug descritivo", () => {
    expect(
      nomeArquivoPng(
        "Total de veículos: crescimento (%)",
        "São Paulo",
        "dez/2013 → out/2026",
      ),
    ).toBe(
      "quantos-carros-mapa-total-de-veiculos-crescimento-pct-sao-paulo-dez-2013-a-out-2026.png",
    );
  });

  it("tem um nome padrão quando não há texto", () => {
    expect(nomeArquivoPng("", "", "")).toBe("quantos-carros-mapa-brasil.png");
  });
});

describe("layout", () => {
  it("usa pelo menos 2× e não reduz o canvas do mapa", () => {
    expect(escalaExportacao(1000, 1000)).toBe(2);
    expect(escalaExportacao(3000, 1000)).toBe(3);
    expect(escalaExportacao(800, 0)).toBe(2);
  });

  it("quebra a legenda em linhas que cabem na largura", () => {
    const itens = [1, 2, 3, 4, 5].map((n) => ({
      cor: "#000",
      rotulo: String(n),
      largura: 100,
    }));
    const linhas = distribuirLegenda(itens, 320, 10);
    expect(linhas.map((l) => l.length)).toEqual([3, 2]);
    expect(distribuirLegenda([], 320, 10)).toEqual([]);
    // Item maior que a largura fica sozinho, sem sumir.
    expect(
      distribuirLegenda([{ cor: "", rotulo: "x", largura: 500 }], 100, 10),
    ).toHaveLength(1);
  });
});

describe("erros", () => {
  it("rejeita quando o canvas não gera PNG", async () => {
    const semBlob = {
      toBlob: (cb: (b: Blob | null) => void) => cb(null),
    } as unknown as HTMLCanvasElement;
    await expect(canvasParaBlob(semBlob)).rejects.toThrow(/PNG/);
    const vazio = {
      toBlob: (cb: (b: Blob | null) => void) => cb(new Blob([])),
    } as unknown as HTMLCanvasElement;
    await expect(canvasParaBlob(vazio)).rejects.toThrow(/PNG/);
  });

  it("resolve com o blob gerado", async () => {
    const blob = new Blob(["png"], { type: "image/png" });
    const ok = {
      toBlob: (cb: (b: Blob | null) => void) => cb(blob),
    } as unknown as HTMLCanvasElement;
    await expect(canvasParaBlob(ok)).resolves.toBe(blob);
  });
});

describe("copiar imagem do mapa", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function canvasComBlob(blob: Blob): HTMLCanvasElement {
    return {
      toBlob: (cb: (b: Blob | null) => void) => cb(blob),
    } as unknown as HTMLCanvasElement;
  }

  function docFake(): Document & { _clicks: string[] } {
    const clicks: string[] = [];
    const a = {
      href: "",
      download: "",
      rel: "",
      click: () => {
        clicks.push(a.download);
      },
      remove: () => undefined,
    };
    return {
      createElement: () => a,
      body: { appendChild: () => a },
      _clicks: clicks,
    } as unknown as Document & { _clicks: string[] };
  }

  it("expõe o botão Copiar imagem ao lado de Salvar imagem no HTML", () => {
    const html = readFileSync(join(raiz, "index.html"), "utf8");
    expect(html).toContain('id="salvar-imagem"');
    expect(html).toContain('id="copiar-imagem"');
    expect(html).toContain("copiar-imagem-mapa");
    expect(html).toContain("Copiar imagem");
  });

  it("oculta Salvar e Copiar imagem em @media print (CSS dedicado + style)", () => {
    expect(css).toContain("@media print");
    expect(css).toContain(".salvar-imagem");
    expect(css).toContain(".copiar-imagem-mapa");
    expect(css).toContain("#copiar-imagem");
    const style = readFileSync(join(raiz, "src/style.css"), "utf8");
    const blocoPrint = style.split("@media print")[1] ?? "";
    expect(blocoPrint).toContain(".salvar-imagem");
    expect(blocoPrint).toContain(".copiar-imagem-mapa");
    expect(blocoPrint).toContain("#copiar-imagem");
  });

  it("copia via ClipboardItem e devolve 'copiado'", async () => {
    const blob = new Blob(["png"], { type: "image/png" });
    const write = vi.fn(async () => undefined);
    class FakeClipboardItem {
      constructor(public readonly items: Record<string, Blob>) {}
    }
    const doc = docFake();
    const r = await copiarCanvasPngOuBaixar(
      canvasComBlob(blob),
      "quantos-carros-mapa-teste.png",
      doc,
      { write },
      FakeClipboardItem as unknown as typeof ClipboardItem,
    );
    expect(r).toBe("copiado");
    expect(write).toHaveBeenCalledTimes(1);
    expect(doc._clicks).toEqual([]);
  });

  it("faz fallback para download e devolve 'baixado'", async () => {
    const blob = new Blob(["png"], { type: "image/png" });
    const doc = docFake();
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:fake",
      revokeObjectURL: () => undefined,
    });
    const r = await copiarCanvasPngOuBaixar(
      canvasComBlob(blob),
      "quantos-carros-mapa-teste.png",
      doc,
      undefined,
      undefined,
    );
    expect(r).toBe("baixado");
    expect(doc._clicks).toEqual(["quantos-carros-mapa-teste.png"]);
  });
});
