import { describe, expect, it } from "vitest";
import {
  botaoEstadoAleatorio,
  sortearEstadoAleatorio,
  temEstadosParaSortear,
} from "./estado-aleatorio";
import { hashEstado } from "./rotas";

describe("sortearEstadoAleatorio", () => {
  const lista = (
    ufs: readonly string[],
  ): readonly { uf: string; nome: string }[] =>
    ufs.map((uf) => ({ uf, nome: uf }));

  it("retorna null para lista vazia", () => {
    expect(sortearEstadoAleatorio([])).toBeNull();
    expect(sortearEstadoAleatorio([], "SP")).toBeNull();
  });

  it("devolve o hash do único estado quando não há exclusão", () => {
    expect(sortearEstadoAleatorio(lista(["SP"]))).toBe(hashEstado("SP"));
    expect(sortearEstadoAleatorio(lista(["SP"]), "RJ")).toBe(hashEstado("SP"));
    expect(sortearEstadoAleatorio(["mg"])).toBe("#/estado/MG");
  });

  it("permite repetir o único estado quando ele é o excluído", () => {
    expect(sortearEstadoAleatorio(lista(["SP"]), "SP")).toBe(hashEstado("SP"));
    expect(sortearEstadoAleatorio(lista(["SP"]), "sp")).toBe(hashEstado("SP"));
    expect(sortearEstadoAleatorio(["df"], "DF")).toBe(hashEstado("DF"));
  });

  it("exclui excluirUf entre várias opções (sem repetição consecutiva)", () => {
    const estados = lista(["SP", "RJ", "MG"]);
    for (let i = 0; i < 40; i++) {
      const hash = sortearEstadoAleatorio(estados, "SP");
      expect(hash).not.toBe(hashEstado("SP"));
      expect([hashEstado("RJ"), hashEstado("MG")]).toContain(hash);
    }
  });

  it("é determinístico com rng customizado e clampeia >= 1", () => {
    const estados = lista(["a", "b", "c"]);
    expect(sortearEstadoAleatorio(estados, undefined, () => 0)).toBe(
      hashEstado("a"),
    );
    expect(sortearEstadoAleatorio(estados, undefined, () => 0.5)).toBe(
      hashEstado("b"),
    );
    expect(sortearEstadoAleatorio(estados, undefined, () => 0.9999)).toBe(
      hashEstado("c"),
    );
    expect(sortearEstadoAleatorio(estados, undefined, () => 1)).toBe(
      hashEstado("c"),
    );
    expect(sortearEstadoAleatorio(estados, undefined, () => 2)).toBe(
      hashEstado("c"),
    );
    expect(sortearEstadoAleatorio(estados, undefined, () => -0.5)).toBe(
      hashEstado("a"),
    );
  });

  it("aceita array de strings de UF", () => {
    expect(sortearEstadoAleatorio(["sp", "rj"], "SP", () => 0)).toBe(
      hashEstado("RJ"),
    );
  });
});

describe("temEstadosParaSortear / botaoEstadoAleatorio", () => {
  it("só libera o atalho com pelo menos 2 estados", () => {
    expect(temEstadosParaSortear(0)).toBe(false);
    expect(temEstadosParaSortear(1)).toBe(false);
    expect(temEstadosParaSortear(2)).toBe(true);
    expect(temEstadosParaSortear(27)).toBe(true);
    expect(temEstadosParaSortear(Number.NaN)).toBe(false);
  });

  it("omite o botão com menos de 2 e monta HTML com 2+", () => {
    expect(botaoEstadoAleatorio(1, "data-re-estado-aleatorio")).toBe("");
    const html = botaoEstadoAleatorio(
      2,
      "data-re-estado-aleatorio",
      "Abrir um estado aleatório deste recorte",
    );
    expect(html).toContain('type="button"');
    expect(html).toContain("copiar-link");
    expect(html).toContain("descoberta-aleatoria");
    expect(html).toContain("descoberta-aleatoria-icone");
    expect(html).toContain("<svg");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("<span>Estado aleatório</span>");
    expect(html).toContain("data-re-estado-aleatorio");
    expect(html).toContain('title="Abrir um estado aleatório deste recorte"');
    expect(html).toContain(
      'aria-label="Abrir um estado aleatório deste recorte"',
    );
    expect(
      botaoEstadoAleatorio(5, "data-re-estado-aleatorio", 'Abrir <&">'),
    ).toContain('title="Abrir &lt;&amp;&quot;&gt;"');
    expect(
      botaoEstadoAleatorio(5, "data-re-estado-aleatorio", 'Abrir <&">'),
    ).toContain('aria-label="Abrir &lt;&amp;&quot;&gt;"');
  });

  it("ignora dataAttr inválido", () => {
    expect(botaoEstadoAleatorio(5, "onclick=alert(1)")).toBe("");
    expect(botaoEstadoAleatorio(5, "data-ok data-outro")).toBe("");
    expect(botaoEstadoAleatorio(5, "")).toBe("");
  });
});
