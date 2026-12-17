import { describe, expect, it, vi } from "vitest";
import { criarMapaPreguicoso } from "./mapa-preguicoso";
import type { MapaControle, MapaOpcoes } from "./mapa";

function mapaFalso() {
  const chamadas: string[] = [];
  const controle: MapaControle = {
    redimensionar: () => chamadas.push("redimensionar"),
    definirValores: (v) => chamadas.push(`valores:${v.size}`),
    definirCor: () => chamadas.push("cor"),
    destacar: (c) => chamadas.push(`destacar:${c}`),
    enquadrar: (caixa, _z, animar) =>
      chamadas.push(
        `enquadrar:${caixa ? caixa.join(",") : "brasil"}:${animar}`,
      ),
    destacarFoco: (f) =>
      chamadas.push(
        `foco:${f === null ? "null" : "municipio" in f ? f.municipio : f.codigos.join(",")}`,
      ),
    capturarImagem: () => {
      chamadas.push("capturar");
      return Promise.resolve({} as HTMLCanvasElement);
    },
  };
  return { chamadas, controle };
}

const opcoes = () => ({}) as MapaOpcoes;

const proximoTick = () => new Promise((r) => setTimeout(r, 0));

describe("criarMapaPreguicoso", () => {
  it("não carrega o módulo do mapa antes de carregar()", () => {
    const importar = vi.fn();
    const mp = criarMapaPreguicoso(opcoes, importar);
    mp.controle.definirCor("#fff");
    mp.controle.destacarFoco({ municipio: "3550308" });
    expect(importar).not.toHaveBeenCalled();
    expect(mp.carregado()).toBe(false);
    expect(mp.iniciado()).toBe(false);
  });

  it("aplica em ordem as chamadas feitas antes de o mapa existir", async () => {
    const falso = mapaFalso();
    const criarMapa = vi.fn(async () => falso.controle);
    const mp = criarMapaPreguicoso(opcoes, async () => ({ criarMapa }));
    mp.controle.definirValores(new Map([["3550308", 1]]));
    mp.controle.definirCor("#fff");
    // Foco ?municipio=3550308 vindo da URL antes de o mapa montar.
    mp.controle.enquadrar([-47, -24, -46, -23], 12, false);
    mp.controle.destacarFoco({ municipio: "3550308" });
    mp.controle.destacar(null);
    expect(falso.chamadas).toEqual([]);

    await mp.carregar();
    expect(mp.carregado()).toBe(true);
    expect(falso.chamadas).toEqual([
      "valores:1",
      "cor",
      "enquadrar:-47,-24,-46,-23:false",
      "foco:3550308",
      "destacar:null",
    ]);

    mp.controle.enquadrar(null, 22, true);
    expect(falso.chamadas.at(-1)).toBe("enquadrar:brasil:true");
  });

  it("cria o mapa uma única vez mesmo com chamadas simultâneas", async () => {
    const falso = mapaFalso();
    const criarMapa = vi.fn(async () => falso.controle);
    const importar = vi.fn(async () => ({ criarMapa }));
    const mp = criarMapaPreguicoso(opcoes, importar);
    const [a, b] = await Promise.all([mp.carregar(), mp.carregar()]);
    await mp.carregar();
    expect(a).toBe(b);
    expect(importar).toHaveBeenCalledTimes(1);
    expect(criarMapa).toHaveBeenCalledTimes(1);
  });

  it("lê as opções (e o tema atual) só na hora de criar o mapa", async () => {
    const falso = mapaFalso();
    let tema = "claro";
    const lerOpcoes = vi.fn(() => ({ tema }) as unknown as MapaOpcoes);
    const criarMapa = vi.fn(async () => falso.controle);
    const mp = criarMapaPreguicoso(lerOpcoes, async () => ({ criarMapa }));
    tema = "escuro";
    expect(lerOpcoes).not.toHaveBeenCalled();
    await mp.carregar();
    expect(criarMapa).toHaveBeenCalledWith({ tema: "escuro" });
  });

  it("permite tentar de novo depois de uma falha, mantendo a fila", async () => {
    const falso = mapaFalso();
    const criarMapa = vi.fn(async () => falso.controle);
    const importar = vi
      .fn()
      .mockRejectedValueOnce(new Error("rede"))
      .mockResolvedValueOnce({ criarMapa });
    const mp = criarMapaPreguicoso(opcoes, importar);
    mp.controle.destacarFoco({ codigos: ["1", "2"] });
    await expect(mp.carregar()).rejects.toThrow("rede");
    await proximoTick();
    expect(mp.iniciado()).toBe(false);
    await mp.carregar();
    expect(falso.chamadas).toEqual(["foco:1,2"]);
  });
});
