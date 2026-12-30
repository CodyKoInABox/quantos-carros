import { describe, expect, it } from "vitest";

import {
  MARGEM_DICA_ESTREITA,
  MARGEM_DICA_PADRAO,
  agruparPorQuadro,
  aplicarPosicaoDica,
  criarDestaqueDeduplicado,
  dicaDentroDaArea,
  htmlConteudoDica,
  posicaoDica,
  prepararDicaMapa,
  prepararElementoDica,
} from "./hover-mapa";

describe("prepararElementoDica / aplicarPosicaoDica", () => {
  it("define aria-live e pointer-events:none sem capturar o mouse", () => {
    const attrs: Record<string, string> = {};
    const style: { pointerEvents?: string; left?: string; top?: string } = {};
    const el = {
      setAttribute(n: string, v: string) {
        attrs[n] = v;
      },
      style,
    };
    prepararElementoDica(el);
    expect(attrs.role).toBe("status");
    expect(attrs["aria-live"]).toBe("polite");
    expect(attrs["aria-atomic"]).toBe("true");
    expect(style.pointerEvents).toBe("none");
    aplicarPosicaoDica(el, { esquerda: 40, topo: 80 });
    expect(style.left).toBe("40px");
    expect(style.top).toBe("80px");
  });
});

describe("criarDestaqueDeduplicado", () => {
  it("só aplica quando o município apontado muda", () => {
    const chamadas: [string | null, string | null][] = [];
    const destacar = criarDestaqueDeduplicado((c, a) => chamadas.push([c, a]));
    expect(destacar("3550308")).toBe(true);
    expect(destacar("3550308")).toBe(false);
    expect(destacar("3550308")).toBe(false);
    expect(destacar("3509502")).toBe(true);
    expect(chamadas).toEqual([
      ["3550308", null],
      ["3509502", "3550308"],
    ]);
  });

  it("limpar (null) só aplica se havia destaque e pode voltar ao mesmo município", () => {
    const chamadas: [string | null, string | null][] = [];
    const destacar = criarDestaqueDeduplicado((c, a) => chamadas.push([c, a]));
    expect(destacar(null)).toBe(false);
    destacar("3550308");
    expect(destacar(null)).toBe(true);
    expect(destacar(null)).toBe(false);
    expect(destacar("3550308")).toBe(true);
    expect(chamadas).toEqual([
      ["3550308", null],
      [null, "3550308"],
      ["3550308", null],
    ]);
  });
});

describe("posicaoDica", () => {
  it("fica abaixo e à direita do cursor quando cabe", () => {
    expect(posicaoDica(100, 50, 200, 100, 1000, 600)).toEqual({
      esquerda: 112,
      topo: 62,
    });
  });

  it("vira para a esquerda perto da borda direita", () => {
    expect(posicaoDica(900, 50, 200, 100, 1000, 600)).toEqual({
      esquerda: 688,
      topo: 62,
    });
  });

  it("vira para cima perto da borda inferior", () => {
    expect(posicaoDica(100, 550, 200, 100, 1000, 600)).toEqual({
      esquerda: 112,
      topo: 438,
    });
  });

  it("nunca fica com coordenadas negativas", () => {
    expect(posicaoDica(5, 5, 200, 100, 150, 80)).toEqual({
      esquerda: 0,
      topo: 0,
    });
  });

  it("prende nas quatro bordas quando a dica é maior que a área", () => {
    // Área 150×80, dica 200×100: só cabe encostada em (0, 0).
    expect(posicaoDica(80, 40, 200, 100, 150, 80)).toEqual({
      esquerda: 0,
      topo: 0,
    });
  });

  it("no mobile 360px não vaza pela direita nem pela esquerda", () => {
    const area = 360;
    const largura = 220;
    // Perto da direita: vira à esquerda e ainda cabe.
    const direita = posicaoDica(340, 80, largura, 60, area, 640);
    expect(direita.esquerda).toBeGreaterThanOrEqual(0);
    expect(direita.esquerda + largura).toBeLessThanOrEqual(area);
    // Perto da esquerda: fica à direita e não passa da borda.
    const esquerda = posicaoDica(8, 80, largura, 60, area, 640);
    expect(esquerda.esquerda).toBeGreaterThanOrEqual(0);
    expect(esquerda.esquerda + largura).toBeLessThanOrEqual(area);
  });

  it("no mobile 360px não vaza pelo topo nem pela base", () => {
    const areaAltura = 640;
    const altura = 120;
    const baixo = posicaoDica(100, 620, 180, altura, 360, areaAltura);
    expect(baixo.topo).toBeGreaterThanOrEqual(0);
    expect(baixo.topo + altura).toBeLessThanOrEqual(areaAltura);
    const cima = posicaoDica(100, 4, 180, altura, 360, areaAltura);
    expect(cima.topo).toBeGreaterThanOrEqual(0);
    expect(cima.topo + altura).toBeLessThanOrEqual(areaAltura);
  });

  it("no desktop evita o canto inferior direito da legenda", () => {
    const areaLargura = 1000;
    const areaAltura = 600;
    const largura = 200;
    const altura = 100;
    // Cursor no canto inferior direito: a posição ingênua cobriria a legenda.
    const pos = posicaoDica(
      920,
      540,
      largura,
      altura,
      areaLargura,
      areaAltura,
      {
        reservaLargura: 280,
        reservaAltura: 140,
      },
    );
    expect(pos.esquerda).toBeGreaterThanOrEqual(0);
    expect(pos.topo).toBeGreaterThanOrEqual(0);
    expect(pos.esquerda + largura).toBeLessThanOrEqual(areaLargura);
    expect(pos.topo + altura).toBeLessThanOrEqual(areaAltura);
    // Não invade o retângulo reservado da legenda.
    const rEsq = areaLargura - 280;
    const rTopo = areaAltura - 140;
    const invade = !(
      pos.esquerda + largura <= rEsq ||
      pos.esquerda >= areaLargura ||
      pos.topo + altura <= rTopo ||
      pos.topo >= areaAltura
    );
    expect(invade).toBe(false);
  });

  it("pode desligar a reserva da legenda", () => {
    const pos = posicaoDica(900, 50, 200, 100, 1000, 600, {
      reservarLegenda: false,
    });
    expect(pos).toEqual({ esquerda: 688, topo: 62 });
  });

  it("usa margem estreita por padrão em área ≤360px", () => {
    const comPadrao = posicaoDica(100, 50, 180, 80, 360, 640);
    expect(comPadrao).toEqual({
      esquerda: 100 + MARGEM_DICA_ESTREITA,
      topo: 50 + MARGEM_DICA_ESTREITA,
    });
    expect(MARGEM_DICA_ESTREITA).toBeLessThan(MARGEM_DICA_PADRAO);
    expect(dicaDentroDaArea(comPadrao, 180, 80, 360, 640)).toBe(true);
  });

  it("htmlConteudoDica e prepararDicaMapa cobrem conteúdo e a11y", () => {
    const html = htmlConteudoDica({
      nome: "Natal",
      uf: "RN",
      linhas: ["Total: 10"],
    });
    expect(html).toContain("<strong>Natal – RN</strong>");
    expect(html).toContain("dica-acao");

    const attrs = new Map<string, string>();
    const classes = new Set<string>();
    prepararDicaMapa({
      classList: {
        add(...tokens: string[]) {
          for (const t of tokens) classes.add(t);
        },
      },
      setAttribute(nome, valor) {
        attrs.set(nome, valor);
      },
    });
    expect(classes.has("dica")).toBe(true);
    expect(attrs.get("role")).toBe("status");
    expect(attrs.get("aria-atomic")).toBe("true");
  });
});

describe("agruparPorQuadro", () => {
  function agendadorManual() {
    let proximo = 1;
    const fila = new Map<number, () => void>();
    return {
      agendar: (cb: () => void) => {
        const id = proximo++;
        fila.set(id, cb);
        return id;
      },
      cancelar: (id: number) => {
        fila.delete(id);
      },
      rodarQuadro: () => {
        const cbs = [...fila.values()];
        fila.clear();
        for (const cb of cbs) cb();
      },
      tamanho: () => fila.size,
    };
  }

  it("junta várias chamadas no mesmo quadro e usa os argumentos da última", () => {
    const a = agendadorManual();
    const vistas: [string | null, number][] = [];
    const f = agruparPorQuadro(
      (c: string | null, x: number) => vistas.push([c, x]),
      a.agendar,
      a.cancelar,
    );
    f("1", 10);
    f("2", 20);
    f("3", 30);
    expect(a.tamanho()).toBe(1);
    expect(vistas).toEqual([]);
    a.rodarQuadro();
    expect(vistas).toEqual([["3", 30]]);
    f("4", 40);
    a.rodarQuadro();
    expect(vistas).toEqual([
      ["3", 30],
      ["4", 40],
    ]);
  });

  it("cancelar descarta a chamada pendente (mouseleave antes do quadro)", () => {
    const a = agendadorManual();
    const vistas: string[] = [];
    const f = agruparPorQuadro(
      (c: string) => vistas.push(c),
      a.agendar,
      a.cancelar,
    );
    f("1");
    f.cancelar();
    a.rodarQuadro();
    expect(vistas).toEqual([]);
    // Depois de cancelar, volta a aceitar chamadas normalmente.
    f("2");
    a.rodarQuadro();
    expect(vistas).toEqual(["2"]);
  });
});
