import { describe, expect, it } from "vitest";
import {
  botaoMarcaAleatoria,
  sortearMarcaAleatoria,
  temMarcasParaSortear,
} from "./marca-aleatoria";

describe("sortearMarcaAleatoria", () => {
  const lista = (
    slugs: readonly string[],
  ): readonly { slug: string; nome: string }[] =>
    slugs.map((slug) => ({ slug, nome: slug }));

  it("retorna null para lista vazia", () => {
    expect(sortearMarcaAleatoria([])).toBeNull();
    expect(sortearMarcaAleatoria([], "vw")).toBeNull();
  });

  it("devolve a única marca quando não há exclusão", () => {
    expect(sortearMarcaAleatoria(lista(["vw"]))?.slug).toBe("vw");
    expect(sortearMarcaAleatoria(lista(["vw"]), "fiat")?.slug).toBe("vw");
  });

  it("retorna null quando a única marca é excluída", () => {
    expect(sortearMarcaAleatoria(lista(["vw"]), "vw")).toBeNull();
  });

  it("exclui excluirSlug entre várias opções", () => {
    const marcas = lista(["vw", "fiat", "chevrolet"]);
    for (let i = 0; i < 40; i++) {
      const s = sortearMarcaAleatoria(marcas, "vw");
      expect(s?.slug).not.toBe("vw");
      expect(["fiat", "chevrolet"]).toContain(s?.slug);
    }
  });

  it("é determinístico com rng/aleatorio customizado e clampeia >= 1", () => {
    const marcas = lista(["a", "b", "c"]);
    expect(sortearMarcaAleatoria(marcas, undefined, () => 0)?.slug).toBe("a");
    expect(sortearMarcaAleatoria(marcas, undefined, () => 0.5)?.slug).toBe("b");
    expect(sortearMarcaAleatoria(marcas, undefined, () => 0.9999)?.slug).toBe(
      "c",
    );
    expect(sortearMarcaAleatoria(marcas, undefined, () => 1)?.slug).toBe("c");
    expect(sortearMarcaAleatoria(marcas, undefined, () => 2)?.slug).toBe("c");
    expect(sortearMarcaAleatoria(marcas, undefined, () => -0.5)?.slug).toBe(
      "a",
    );
  });
});

describe("temMarcasParaSortear / botaoMarcaAleatoria", () => {
  it("só libera o atalho com pelo menos 2 marcas", () => {
    expect(temMarcasParaSortear(0)).toBe(false);
    expect(temMarcasParaSortear(1)).toBe(false);
    expect(temMarcasParaSortear(2)).toBe(true);
    expect(temMarcasParaSortear(100)).toBe(true);
    expect(temMarcasParaSortear(Number.NaN)).toBe(false);
  });

  it("omite o botão com menos de 2 e monta HTML com 2+", () => {
    expect(botaoMarcaAleatoria(1, "data-rmm-marca-aleatoria")).toBe("");
    const html = botaoMarcaAleatoria(
      2,
      "data-rmm-marca-aleatoria",
      "Abrir uma marca aleatória deste recorte",
    );
    expect(html).toContain('type="button"');
    expect(html).toContain("copiar-link");
    expect(html).toContain("descoberta-aleatoria");
    expect(html).toContain("descoberta-aleatoria-icone");
    expect(html).toContain("<svg");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("<span>Marca aleatória</span>");
    expect(html).toContain("data-rmm-marca-aleatoria");
    expect(html).toContain('title="Abrir uma marca aleatória deste recorte"');
    expect(html).toContain(
      'aria-label="Abrir uma marca aleatória deste recorte"',
    );
    expect(
      botaoMarcaAleatoria(5, "data-rmm-marca-aleatoria", 'Abrir <&">'),
    ).toContain('title="Abrir &lt;&amp;&quot;&gt;"');
    expect(
      botaoMarcaAleatoria(5, "data-rmm-marca-aleatoria", 'Abrir <&">'),
    ).toContain('aria-label="Abrir &lt;&amp;&quot;&gt;"');
  });

  it("ignora dataAttr inválido", () => {
    expect(botaoMarcaAleatoria(5, "onclick=alert(1)")).toBe("");
    expect(botaoMarcaAleatoria(5, "data-ok data-outro")).toBe("");
    expect(botaoMarcaAleatoria(5, "")).toBe("");
  });
});
