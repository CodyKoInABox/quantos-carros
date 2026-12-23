import { describe, expect, it, vi } from "vitest";

import type { Foco } from "./foco-mapa";
import {
  IDS_ZOOM_REGIAO_PRIMARIAS,
  LIMITES_BRASIL,
  OPCOES_ZOOM_REGIAO,
  ROTULO_GRUPO_ZOOM_REGIAO,
  ROTULO_MAIS_REGIOES,
  ariaLabelZoomRegiao,
  ativoZoomDoFoco,
  ativoZoomRegiaoNasExtras,
  caixaZoomRegiao,
  caixaZoomValida,
  duracaoZoomRegiao,
  ehIdZoomRegiao,
  focoDoZoomRegiao,
  htmlZoomRegiao,
  montarZoomRegiaoUi,
  opcaoZoomRegiao,
  partirZoomRegiao,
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

  it("partirZoomRegiao e aria-labels em português", () => {
    const { primarias, extras } = partirZoomRegiao();
    expect(primarias.map((o) => o.id)).toEqual([...IDS_ZOOM_REGIAO_PRIMARIAS]);
    expect(extras.map((o) => o.id).sort()).toEqual(
      ["centro-oeste", "norte"].sort(),
    );
    expect(ariaLabelZoomRegiao(OPCOES_ZOOM_REGIAO[0]!)).toBe(
      "Enquadrar o Brasil todo",
    );
    expect(ariaLabelZoomRegiao(opcaoZoomRegiao("sul")!)).toBe(
      "Enquadrar a região Sul",
    );
    expect(ROTULO_GRUPO_ZOOM_REGIAO).toMatch(/região/i);
    expect(ROTULO_MAIS_REGIOES).toMatch(/mais/i);
  });

  it("htmlZoomRegiao marca aria-pressed e usa divulgação progressiva", () => {
    const html = htmlZoomRegiao("sudeste");
    expect(html).toContain('data-zoom-regiao="brasil"');
    expect(html).toContain('data-zoom-regiao="centro-oeste"');
    expect(html).toContain('data-zoom-regiao="sudeste"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain(`aria-label="${ROTULO_GRUPO_ZOOM_REGIAO}"`);
    expect(html).toContain("mapa-zoom-regiao-mais");
    expect(html).toContain(ROTULO_MAIS_REGIOES);
    expect(html).toMatch(/data-zoom-regiao="brasil"[^>]*aria-pressed="false"/);
  });

  it("ciclo ativo → reset → Brasil via proximoAtivo + html", () => {
    let ativo: ReturnType<typeof ativoZoomDoFoco> = "brasil";
    ativo = proximoAtivoZoomRegiao(ativo, "norte");
    expect(ativo).toBe("norte");
    expect(ativoZoomRegiaoNasExtras(ativo, partirZoomRegiao().extras)).toBe(
      true,
    );
    expect(htmlZoomRegiao(ativo)).toMatch(
      /data-zoom-regiao="norte"[^>]*aria-pressed="true"/,
    );
    expect(htmlZoomRegiao(ativo)).toMatch(
      /<details class="mapa-zoom-regiao-mais" open>/,
    );
    ativo = proximoAtivoZoomRegiao(ativo, "norte");
    expect(ativo).toBe("brasil");
    expect(htmlZoomRegiao(ativo)).toMatch(
      /data-zoom-regiao="brasil"[^>]*aria-pressed="true"/,
    );
  });
});

/** DOM mínimo (sem jsdom) para montarZoomRegiaoUi. */
function raizZoomRegiaoFalsa() {
  const ouvintes = new Map<string, Set<EventListener>>();
  const botoes = new Map<string, BotaoFalso>();
  let detailsOpen = false;

  class BotaoFalso {
    dataset: { zoomRegiao: string };
    attrs: Record<string, string> = {};
    constructor(id: string) {
      this.dataset = { zoomRegiao: id };
    }
    setAttribute(nome: string, valor: string) {
      this.attrs[nome] = valor;
    }
    closest(sel: string) {
      if (sel === "[data-zoom-regiao]") return this;
      if (sel === "summary") return null;
      return null;
    }
  }

  for (const o of OPCOES_ZOOM_REGIAO) {
    botoes.set(o.id, new BotaoFalso(o.id));
  }

  const details = {
    get open() {
      return detailsOpen;
    },
    set open(v: boolean) {
      detailsOpen = v;
    },
    querySelectorAll(sel: string) {
      if (sel !== "[data-zoom-regiao]") return [];
      return [botoes.get("norte")!, botoes.get("centro-oeste")!];
    },
  };

  const raiz = {
    innerHTML: "",
    contains() {
      return true;
    },
    addEventListener(tipo: string, fn: EventListener) {
      if (!ouvintes.has(tipo)) ouvintes.set(tipo, new Set());
      ouvintes.get(tipo)!.add(fn);
    },
    querySelector(sel: string) {
      if (sel === ".mapa-zoom-regiao-mais") return details;
      return null;
    },
    querySelectorAll(sel: string) {
      if (sel !== "[data-zoom-regiao]") return [];
      return [...botoes.values()];
    },
  };

  return {
    raiz: raiz as unknown as HTMLElement,
    botoes,
    details,
    dispararClique(id: string) {
      const btn = botoes.get(id)!;
      const ev = { target: btn };
      for (const fn of [...(ouvintes.get("click") ?? [])]) {
        fn(ev as unknown as Event);
      }
    },
  };
}

describe("montarZoomRegiaoUi", () => {
  it("escolhe região, sincroniza aria-pressed e abre extras", () => {
    const ctx = raizZoomRegiaoFalsa();
    let ativo: ReturnType<typeof ativoZoomDoFoco> = "brasil";
    const aoEscolher = vi.fn((id: typeof ativo) => {
      ativo = id;
    });
    const ui = montarZoomRegiaoUi(
      ctx.raiz,
      () => ativo,
      aoEscolher as (id: NonNullable<typeof ativo>) => void,
    );

    ctx.dispararClique("norte");
    expect(aoEscolher).toHaveBeenCalledWith("norte");
    expect(ativo).toBe("norte");

    ui.sincronizarAtivo();
    expect(ctx.botoes.get("norte")!.attrs["aria-pressed"]).toBe("true");
    expect(ctx.botoes.get("brasil")!.attrs["aria-pressed"]).toBe("false");
    expect(ctx.details.open).toBe(true);
  });
});
