import { describe, expect, it } from "vitest";

import type { Foco } from "./foco-mapa";
import {
  LIMITES_BRASIL,
  OPCOES_ZOOM_REGIAO,
  ativoZoomDoFoco,
  caixaZoomRegiao,
  caixaZoomValida,
  duracaoZoomRegiao,
  ehIdZoomRegiao,
  focoDoZoomRegiao,
  htmlZoomRegiao,
  opcaoZoomRegiao,
  proximoAtivoZoomRegiao,
} from "./mapa-zoom-regiao";
import { REGIOES } from "./regiao-estado-base";

describe("OPCOES_ZOOM_REGIAO", () => {
  it("lista Brasil + as 5 grandes regiões na ordem da UI", () => {
    expect(OPCOES_ZOOM_REGIAO.map((o) => o.id)).toEqual([
      "brasil",
      "norte",
      "nordeste",
      "centro-oeste",
      "sudeste",
      "sul",
    ]);
    expect(OPCOES_ZOOM_REGIAO).toHaveLength(6);
    expect(OPCOES_ZOOM_REGIAO.map((o) => o.rotulo)).toEqual([
      "Brasil",
      "Norte",
      "Nordeste",
      "Centro-Oeste",
      "Sudeste",
      "Sul",
    ]);
  });

  it("cobre exatamente as 5 regiões do IBGE em REGIOES", () => {
    const regioes = OPCOES_ZOOM_REGIAO.filter((o) => o.id !== "brasil").map(
      (o) => o.id,
    );
    expect(new Set(regioes)).toEqual(new Set(REGIOES.map((r) => r.slug)));
  });
});

describe("caixaZoomValida / caixas", () => {
  it("cada opção tem bbox válido dentro dos limites do Brasil", () => {
    for (const o of OPCOES_ZOOM_REGIAO) {
      const c = caixaZoomRegiao(o.id);
      expect(c[0], o.id).toBeLessThan(c[2]);
      expect(c[1], o.id).toBeLessThan(c[3]);
      expect(caixaZoomValida(c), o.id).toBe(true);
      expect(c[0]).toBeGreaterThanOrEqual(LIMITES_BRASIL[0]);
      expect(c[1]).toBeGreaterThanOrEqual(LIMITES_BRASIL[1]);
      expect(c[2]).toBeLessThanOrEqual(LIMITES_BRASIL[2]);
      expect(c[3]).toBeLessThanOrEqual(LIMITES_BRASIL[3]);
    }
  });

  it("rejeita caixas invertidas ou fora do Brasil", () => {
    expect(caixaZoomValida([0, 0, -1, 1])).toBe(false);
    expect(caixaZoomValida([-50, 10, -40, 20])).toBe(false);
    expect(caixaZoomValida([-80, -20, -70, -10])).toBe(false);
  });
});

describe("proximoAtivoZoomRegiao", () => {
  it("Brasil sempre volta ao enquadramento nacional", () => {
    expect(proximoAtivoZoomRegiao("sul", "brasil")).toBe("brasil");
    expect(proximoAtivoZoomRegiao(null, "brasil")).toBe("brasil");
    expect(proximoAtivoZoomRegiao("brasil", "brasil")).toBe("brasil");
  });

  it("clicar na região ativa reseta para Brasil", () => {
    expect(proximoAtivoZoomRegiao("norte", "norte")).toBe("brasil");
    expect(proximoAtivoZoomRegiao("sudeste", "sudeste")).toBe("brasil");
  });

  it("clicar em outra região ativa essa região", () => {
    expect(proximoAtivoZoomRegiao("brasil", "sul")).toBe("sul");
    expect(proximoAtivoZoomRegiao("norte", "nordeste")).toBe("nordeste");
    expect(proximoAtivoZoomRegiao(null, "centro-oeste")).toBe("centro-oeste");
  });
});

describe("ativoZoomDoFoco / focoDoZoomRegiao", () => {
  it("sincroniza com foco null e ?regiao=", () => {
    expect(ativoZoomDoFoco(null)).toBe("brasil");
    expect(ativoZoomDoFoco({ tipo: "regiao", slug: "sul" })).toBe("sul");
    expect(ativoZoomDoFoco({ tipo: "uf", uf: "SP" })).toBeNull();
    expect(
      ativoZoomDoFoco({ tipo: "municipio", codigo: "3550308" }),
    ).toBeNull();
  });

  it("round-trip id ↔ foco", () => {
    expect(focoDoZoomRegiao("brasil")).toBeNull();
    const f: Foco = { tipo: "regiao", slug: "nordeste" };
    expect(focoDoZoomRegiao("nordeste")).toEqual(f);
    expect(ativoZoomDoFoco(focoDoZoomRegiao("centro-oeste"))).toBe(
      "centro-oeste",
    );
  });
});

describe("duracaoZoomRegiao (prefers-reduced-motion)", () => {
  it("zera a animação quando reduzirMovimento é true", () => {
    expect(duracaoZoomRegiao(false)).toBe(600);
    expect(duracaoZoomRegiao(false, 400)).toBe(400);
    expect(duracaoZoomRegiao(true)).toBe(0);
    expect(duracaoZoomRegiao(true, 800)).toBe(0);
  });
});

describe("html / helpers", () => {
  it("ehIdZoomRegiao e opcaoZoomRegiao", () => {
    expect(ehIdZoomRegiao("brasil")).toBe(true);
    expect(ehIdZoomRegiao("amazonia")).toBe(false);
    expect(opcaoZoomRegiao("sul")?.rotulo).toBe("Sul");
    expect(opcaoZoomRegiao("x")).toBeUndefined();
  });

  it("htmlZoomRegiao marca aria-pressed na ativa", () => {
    const html = htmlZoomRegiao("sudeste");
    expect(html).toContain('data-zoom-regiao="brasil"');
    expect(html).toContain('data-zoom-regiao="centro-oeste"');
    expect(html).toContain('data-zoom-regiao="sudeste" aria-pressed="true"');
    expect(html).toMatch(/data-zoom-regiao="brasil" aria-pressed="false"/);
  });

  it("ciclo ativo → reset → Brasil via proximoAtivo + html", () => {
    let ativo: ReturnType<typeof ativoZoomDoFoco> = "brasil";
    ativo = proximoAtivoZoomRegiao(ativo, "norte");
    expect(ativo).toBe("norte");
    expect(htmlZoomRegiao(ativo)).toContain(
      'data-zoom-regiao="norte" aria-pressed="true"',
    );
    ativo = proximoAtivoZoomRegiao(ativo, "norte");
    expect(ativo).toBe("brasil");
    expect(htmlZoomRegiao(ativo)).toContain(
      'data-zoom-regiao="brasil" aria-pressed="true"',
    );
  });
});
