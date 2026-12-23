import { describe, expect, it } from "vitest";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import {
  botaoModeloAleatorio,
  eModeloGenericoParaSorteio,
  modelosValidosParaSorteio,
  partesChaveModelo,
  sortearModeloAleatorio,
  temModelosParaSortear,
} from "./modelo-aleatorio";

describe("eModeloGenericoParaSorteio / modelosValidosParaSorteio", () => {
  it("reconhece Sem modelo informado por slug, nome canônico e nome composto", () => {
    expect(
      eModeloGenericoParaSorteio({
        chave: `vw/${SLUG_SEM_MODELO_INFORMADO}`,
        nome: `Volkswagen ${NOME_SEM_MODELO_INFORMADO}`,
      }),
    ).toBe(true);
    expect(
      eModeloGenericoParaSorteio({
        chave: "x/qualquer",
        nome: NOME_SEM_MODELO_INFORMADO,
      }),
    ).toBe(true);
    expect(
      eModeloGenericoParaSorteio({
        chave: "fiat/sem-modelo-informado",
        nome: "Fiat Uno",
      }),
    ).toBe(true);
    expect(
      eModeloGenericoParaSorteio({
        chave: "vw/gol",
        nome: "Volkswagen Gol",
      }),
    ).toBe(false);
  });

  it("filtra genéricos da lista", () => {
    const lista = [
      { chave: "vw/gol", nome: "Volkswagen Gol" },
      {
        chave: `vw/${SLUG_SEM_MODELO_INFORMADO}`,
        nome: `Volkswagen ${NOME_SEM_MODELO_INFORMADO}`,
      },
      { chave: "fiat/uno", nome: "Fiat Uno" },
    ];
    expect(modelosValidosParaSorteio(lista).map((m) => m.chave)).toEqual([
      "vw/gol",
      "fiat/uno",
    ]);
  });
});

describe("sortearModeloAleatorio", () => {
  const lista = (
    itens: readonly { chave: string; nome?: string }[],
  ): readonly { chave: string; nome: string }[] =>
    itens.map((m) => ({
      chave: m.chave,
      nome: m.nome ?? m.chave,
    }));

  it("retorna null para lista vazia", () => {
    expect(sortearModeloAleatorio([])).toBeNull();
    expect(sortearModeloAleatorio([], "vw/gol")).toBeNull();
  });

  it("ignora Sem modelo informado e retorna null se só restam genéricos", () => {
    const soGenericos = lista([
      {
        chave: `vw/${SLUG_SEM_MODELO_INFORMADO}`,
        nome: NOME_SEM_MODELO_INFORMADO,
      },
      {
        chave: `fiat/${SLUG_SEM_MODELO_INFORMADO}`,
        nome: `Fiat ${NOME_SEM_MODELO_INFORMADO}`,
      },
    ]);
    expect(sortearModeloAleatorio(soGenericos)).toBeNull();
  });

  it("devolve o único modelo válido quando não há exclusão", () => {
    const um = lista([
      { chave: "vw/gol", nome: "Gol" },
      {
        chave: `vw/${SLUG_SEM_MODELO_INFORMADO}`,
        nome: NOME_SEM_MODELO_INFORMADO,
      },
    ]);
    expect(sortearModeloAleatorio(um)?.chave).toBe("vw/gol");
    expect(sortearModeloAleatorio(um, "fiat/uno")?.chave).toBe("vw/gol");
  });

  it("permite repetir o único válido quando ele é o excluído", () => {
    expect(
      sortearModeloAleatorio(lista([{ chave: "vw/gol" }]), "vw/gol")?.chave,
    ).toBe("vw/gol");
  });

  it("exclui excluirChave entre várias opções válidas (sem Sem modelo informado)", () => {
    const modelos = lista([
      { chave: "vw/gol" },
      { chave: "fiat/uno" },
      { chave: "chevrolet/onix" },
      {
        chave: `vw/${SLUG_SEM_MODELO_INFORMADO}`,
        nome: NOME_SEM_MODELO_INFORMADO,
      },
    ]);
    for (let i = 0; i < 40; i++) {
      const s = sortearModeloAleatorio(modelos, "vw/gol");
      expect(s?.chave).not.toBe("vw/gol");
      expect(s?.chave).not.toContain(SLUG_SEM_MODELO_INFORMADO);
      expect(s?.nome).not.toBe(NOME_SEM_MODELO_INFORMADO);
      expect(["fiat/uno", "chevrolet/onix"]).toContain(s?.chave);
    }
  });

  it("é determinístico com rng/aleatorio customizado e clampeia >= 1", () => {
    const modelos = lista([
      { chave: "a/x" },
      { chave: "b/y" },
      { chave: "c/z" },
    ]);
    expect(sortearModeloAleatorio(modelos, undefined, () => 0)?.chave).toBe(
      "a/x",
    );
    expect(sortearModeloAleatorio(modelos, undefined, () => 0.5)?.chave).toBe(
      "b/y",
    );
    expect(
      sortearModeloAleatorio(modelos, undefined, () => 0.9999)?.chave,
    ).toBe("c/z");
    expect(sortearModeloAleatorio(modelos, undefined, () => 1)?.chave).toBe(
      "c/z",
    );
    expect(sortearModeloAleatorio(modelos, undefined, () => 2)?.chave).toBe(
      "c/z",
    );
    expect(sortearModeloAleatorio(modelos, undefined, () => -0.5)?.chave).toBe(
      "a/x",
    );
  });
});

describe("temModelosParaSortear / botaoModeloAleatorio / partesChaveModelo", () => {
  it("só libera o atalho com pelo menos 2 modelos válidos", () => {
    expect(temModelosParaSortear(0)).toBe(false);
    expect(temModelosParaSortear(1)).toBe(false);
    expect(temModelosParaSortear(2)).toBe(true);
    expect(temModelosParaSortear(100)).toBe(true);
    expect(temModelosParaSortear(Number.NaN)).toBe(false);
  });

  it("omite o botão com menos de 2 válidos e monta HTML com 2+", () => {
    expect(botaoModeloAleatorio(1, "data-rmm-modelo-aleatorio")).toBe("");
    const html = botaoModeloAleatorio(
      2,
      "data-rmm-modelo-aleatorio",
      "Abrir um modelo aleatório deste recorte",
    );
    expect(html).toContain('type="button"');
    expect(html).toContain("copiar-link");
    expect(html).toContain("descoberta-aleatoria");
    expect(html).toContain("descoberta-aleatoria-icone");
    expect(html).toContain("<svg");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("<span>Modelo aleatório</span>");
    expect(html).toContain("data-rmm-modelo-aleatorio");
    expect(html).toContain('title="Abrir um modelo aleatório deste recorte"');
    expect(html).toContain(
      'aria-label="Abrir um modelo aleatório deste recorte"',
    );
    expect(
      botaoModeloAleatorio(5, "data-rmm-modelo-aleatorio", 'Abrir <&">'),
    ).toContain('title="Abrir &lt;&amp;&quot;&gt;"');
    expect(
      botaoModeloAleatorio(5, "data-rmm-modelo-aleatorio", 'Abrir <&">'),
    ).toContain('aria-label="Abrir &lt;&amp;&quot;&gt;"');
  });

  it("ignora dataAttr inválido", () => {
    expect(botaoModeloAleatorio(5, "onclick=alert(1)")).toBe("");
    expect(botaoModeloAleatorio(5, "data-ok data-outro")).toBe("");
    expect(botaoModeloAleatorio(5, "")).toBe("");
  });

  it("parte chave marca/modelo", () => {
    expect(partesChaveModelo("vw/gol")).toEqual({
      marcaSlug: "vw",
      modeloSlug: "gol",
    });
    expect(partesChaveModelo("vw")).toBeNull();
    expect(partesChaveModelo("/gol")).toBeNull();
    expect(partesChaveModelo("vw/")).toBeNull();
    expect(partesChaveModelo("a/b/c")).toBeNull();
  });
});
