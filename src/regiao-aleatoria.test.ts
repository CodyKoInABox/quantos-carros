import { describe, expect, it } from "vitest";
import {
  botaoRegiaoAleatoria,
  sortearRegiaoAleatoria,
  temRegioesParaSortear,
} from "./regiao-aleatoria";
import { REGIOES } from "./regiao-estado";
import { hashRegiao } from "./rotas";

describe("sortearRegiaoAleatoria", () => {
  const lista = (
    slugs: readonly string[],
  ): readonly { slug: string; nome: string }[] =>
    slugs.map((slug) => ({ slug, nome: slug }));

  it("retorna null para lista vazia", () => {
    expect(sortearRegiaoAleatoria([])).toBeNull();
    expect(sortearRegiaoAleatoria([], "norte")).toBeNull();
  });

  it("cobre as 5 regiões oficiais (Norte → Centro-Oeste)", () => {
    expect(REGIOES).toHaveLength(5);
    expect(REGIOES.map((r) => r.nome)).toEqual([
      "Norte",
      "Nordeste",
      "Sudeste",
      "Sul",
      "Centro-Oeste",
    ]);
    const hashes = new Set<string>();
    for (let i = 0; i < REGIOES.length; i++) {
      const hash = sortearRegiaoAleatoria(
        REGIOES,
        undefined,
        () => (i + 0.5) / REGIOES.length,
      );
      expect(hash).not.toBeNull();
      hashes.add(hash!);
    }
    expect(hashes).toEqual(new Set(REGIOES.map((r) => hashRegiao(r.slug))));
  });

  it("devolve o hash da única região quando não há exclusão", () => {
    expect(sortearRegiaoAleatoria(lista(["norte"]))).toBe(hashRegiao("norte"));
    expect(sortearRegiaoAleatoria(lista(["norte"]), "sul")).toBe(
      hashRegiao("norte"),
    );
    expect(sortearRegiaoAleatoria(["Nordeste"])).toBe("#/regiao/nordeste");
  });

  it("retorna null quando a única região é excluída", () => {
    expect(sortearRegiaoAleatoria(lista(["norte"]), "norte")).toBeNull();
    expect(sortearRegiaoAleatoria(lista(["norte"]), "Norte")).toBeNull();
    expect(sortearRegiaoAleatoria(["sul"], "SUL")).toBeNull();
  });

  it("exclui a região atual entre as 5 oficiais", () => {
    for (let i = 0; i < 40; i++) {
      const hash = sortearRegiaoAleatoria(REGIOES, "sudeste");
      expect(hash).not.toBe(hashRegiao("sudeste"));
      expect(REGIOES.map((r) => hashRegiao(r.slug))).toContain(hash);
    }
  });

  it("é determinístico com rng customizado e clampeia >= 1", () => {
    const regioes = lista(["a", "b", "c"]);
    expect(sortearRegiaoAleatoria(regioes, undefined, () => 0)).toBe(
      hashRegiao("a"),
    );
    expect(sortearRegiaoAleatoria(regioes, undefined, () => 0.5)).toBe(
      hashRegiao("b"),
    );
    expect(sortearRegiaoAleatoria(regioes, undefined, () => 0.9999)).toBe(
      hashRegiao("c"),
    );
    expect(sortearRegiaoAleatoria(regioes, undefined, () => 1)).toBe(
      hashRegiao("c"),
    );
    expect(sortearRegiaoAleatoria(regioes, undefined, () => 2)).toBe(
      hashRegiao("c"),
    );
    expect(sortearRegiaoAleatoria(regioes, undefined, () => -0.5)).toBe(
      hashRegiao("a"),
    );
  });

  it("aceita array de strings de slug", () => {
    expect(sortearRegiaoAleatoria(["norte", "sul"], "norte", () => 0)).toBe(
      hashRegiao("sul"),
    );
  });
});

describe("temRegioesParaSortear / botaoRegiaoAleatoria", () => {
  it("só libera o atalho com pelo menos 2 regiões", () => {
    expect(temRegioesParaSortear(0)).toBe(false);
    expect(temRegioesParaSortear(1)).toBe(false);
    expect(temRegioesParaSortear(2)).toBe(true);
    expect(temRegioesParaSortear(5)).toBe(true);
    expect(temRegioesParaSortear(Number.NaN)).toBe(false);
  });

  it("omite o botão com menos de 2 e monta HTML com 2+", () => {
    expect(botaoRegiaoAleatoria(1, "data-lug-outra-regiao")).toBe("");
    const html = botaoRegiaoAleatoria(
      2,
      "data-lug-outra-regiao",
      "Abrir outra região aleatória do Brasil",
    );
    expect(html).toContain('type="button"');
    expect(html).toContain("copiar-link");
    expect(html).toContain("descoberta-aleatoria");
    expect(html).toContain("descoberta-aleatoria-icone");
    expect(html).toContain("<svg");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("<span>Região aleatória</span>");
    expect(html).toContain("data-lug-outra-regiao");
    expect(html).toContain('title="Abrir outra região aleatória do Brasil"');
    expect(html).toContain(
      'aria-label="Abrir outra região aleatória do Brasil"',
    );
    expect(
      botaoRegiaoAleatoria(5, "data-lug-outra-regiao", 'Abrir <&">'),
    ).toContain('title="Abrir &lt;&amp;&quot;&gt;"');
    expect(
      botaoRegiaoAleatoria(5, "data-lug-outra-regiao", 'Abrir <&">'),
    ).toContain('aria-label="Abrir &lt;&amp;&quot;&gt;"');
  });

  it("ignora dataAttr inválido", () => {
    expect(botaoRegiaoAleatoria(5, "onclick=alert(1)")).toBe("");
    expect(botaoRegiaoAleatoria(5, "data-ok data-outro")).toBe("");
    expect(botaoRegiaoAleatoria(5, "")).toBe("");
  });
});
