import { afterEach, describe, expect, it, vi } from "vitest";
import type { Position } from "geojson";

import type { MunicipioFeature } from "./dados";
import { readFileSync } from "node:fs";
import {
  CHAVE_MINHA_CIDADE,
  CHAVE_MINHA_CIDADE_META,
  DISTANCIA_MAX_KM,
  EVENTO_MINHA_CIDADE,
  MSG_FALHA_LOCALIZACAO,
  MSG_FORA_BRASIL,
  MSG_SEM_SUPORTE,
  ROTULO_LOCALIZANDO,
  ROTULO_MINHA_CIDADE,
  ROTULO_SUA_CIDADE,
  centroideDeGeometria,
  centroideDoAnel,
  definirEstadoBotaoLocalizando,
  distanciaHaversineKm,
  formatarMinhaCidade,
  formatarRotuloMinhaCidade,
  geolocalizacaoDisponivel,
  garantirCentroides,
  htmlBadgeMinhaCidade,
  htmlChipSuaCidade,
  htmlControleMinhaCidade,
  htmlSugestoesMinhaCidade,
  limparCacheCentroides,
  limparMinhaCidade,
  localizarMinhaCidade,
  lerMinhaCidade,
  lerMinhaCidadeFormatada,
  mensagemFalha,
  mensagemLocalizado,
  municipioMaisProximo,
  normalizarBuscaMinhaCidade,
  obterPosicaoAtual,
  salvarMinhaCidade,
  sugerirMinhaCidade,
  type GeoNav,
} from "./minha-cidade";

const quadrado = (x: number, y: number, l: number): Position[][] => [
  [
    [x, y],
    [x + l, y],
    [x + l, y + l],
    [x, y + l],
    [x, y],
  ],
];

const fcSintetica: MunicipioFeature = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      id: "3550308",
      properties: {},
      // Centróide ≈ (-46.5, -23.5)
      geometry: { type: "Polygon", coordinates: quadrado(-47, -24, 1) },
    },
    {
      type: "Feature",
      id: "3304557",
      properties: {},
      // Centróide ≈ (-43.5, -22.5)
      geometry: { type: "Polygon", coordinates: quadrado(-44, -23, 1) },
    },
    {
      type: "Feature",
      id: "multi-ilhas",
      properties: {},
      geometry: {
        type: "MultiPolygon",
        coordinates: [quadrado(-48, -23, 0.5), quadrado(-45, -25, 0.5)],
      },
    },
  ],
};

afterEach(() => {
  limparCacheCentroides();
});

describe("centroideDoAnel / centroideDeGeometria", () => {
  it("calcula a média dos vértices (ignorando o fechamento)", () => {
    const c = centroideDoAnel(quadrado(-47, -24, 1)[0]!);
    expect(c).toEqual({ lon: -46.5, lat: -23.5 });
  });

  it("centróide de MultiPolygon é a média dos exteriores", () => {
    const c = centroideDeGeometria("MultiPolygon", [
      quadrado(-48, -23, 0.5),
      quadrado(-45, -25, 0.5),
    ]);
    expect(c?.lon).toBeCloseTo((-47.75 + -44.75) / 2, 5);
    expect(c?.lat).toBeCloseTo((-22.75 + -24.75) / 2, 5);
  });

  it("devolve null para anel vazio", () => {
    expect(centroideDoAnel([])).toBeNull();
  });
});

describe("distanciaHaversineKm", () => {
  it("é ~0 para o mesmo ponto", () => {
    expect(distanciaHaversineKm(-23.5, -46.5, -23.5, -46.5)).toBeCloseTo(0, 6);
  });

  it("aproxima a distância SP ↔ RJ (~360 km)", () => {
    // São Paulo ≈ -23.55,-46.63; Rio ≈ -22.91,-43.17
    const d = distanciaHaversineKm(-23.55, -46.63, -22.91, -43.17);
    expect(d).toBeGreaterThan(350);
    expect(d).toBeLessThan(380);
  });
});

describe("municipioMaisProximo (Haversine + centróides)", () => {
  it("acha o município cujo centróide está mais perto", () => {
    const r = municipioMaisProximo(-23.5, -46.5, fcSintetica);
    expect(r?.codigo).toBe("3550308");
    expect(r!.distanciaKm).toBeLessThan(1);
  });

  it("escolhe o vizinho mais próximo entre dois", () => {
    // Ponto perto do segundo polígono
    const r = municipioMaisProximo(-22.5, -43.5, fcSintetica);
    expect(r?.codigo).toBe("3304557");
  });

  it("rejeita coordenada fora do Brasil (> 250 km do centróide mais próximo)", () => {
    // Lisboa
    expect(municipioMaisProximo(38.7223, -9.1393, fcSintetica)).toBeNull();
    // Nova York
    expect(municipioMaisProximo(40.7128, -74.006, fcSintetica)).toBeNull();
    // Atlântico aberto, bem longe dos centróides sintéticos
    expect(municipioMaisProximo(0, -30, fcSintetica)).toBeNull();
  });

  it("respeita o teto DISTANCIA_MAX_KM", () => {
    expect(DISTANCIA_MAX_KM).toBe(250);
    // ~111 km ao norte do centróide (−23.5): aceito com 250 km, rejeitado com 50 km
    const perto = municipioMaisProximo(-22.5, -46.5, fcSintetica, 250);
    expect(perto?.codigo).toBe("3550308");
    expect(perto!.distanciaKm).toBeGreaterThan(50);
    expect(municipioMaisProximo(-22.5, -46.5, fcSintetica, 50)).toBeNull();
  });

  it("cacheia centróides sob demanda", () => {
    const a = garantirCentroides(fcSintetica);
    const b = garantirCentroides(fcSintetica);
    expect(a).toBe(b);
    expect(a.length).toBe(3);
  });
});

describe("geolocalizacaoDisponivel / obterPosicaoAtual", () => {
  it("detecta ausência de suporte", () => {
    expect(geolocalizacaoDisponivel({})).toBe(false);
    expect(geolocalizacaoDisponivel(undefined)).toBe(false);
  });

  it("resolve com lat/lon em sucesso", async () => {
    const nav: GeoNav = {
      geolocation: {
        getCurrentPosition(success) {
          success({
            coords: { latitude: -23.55, longitude: -46.63 },
          } as GeolocationPosition);
        },
      },
    };
    await expect(obterPosicaoAtual(nav)).resolves.toEqual({
      lat: -23.55,
      lon: -46.63,
    });
  });

  it("rejeita permissão negada", async () => {
    const nav: GeoNav = {
      geolocation: {
        getCurrentPosition(_s, error) {
          error?.({
            code: 1,
            message: "denied",
            PERMISSION_DENIED: 1,
          } as GeolocationPositionError);
        },
      },
    };
    await expect(obterPosicaoAtual(nav)).rejects.toBe("negada");
  });

  it("rejeita timeout", async () => {
    const nav: GeoNav = {
      geolocation: {
        getCurrentPosition(_s, error) {
          error?.({
            code: 3,
            message: "timeout",
            TIMEOUT: 3,
          } as GeolocationPositionError);
        },
      },
    };
    await expect(obterPosicaoAtual(nav)).rejects.toBe("timeout");
  });

  it("rejeita sem suporte", async () => {
    await expect(obterPosicaoAtual({})).rejects.toBe("sem-suporte");
  });
});

describe("localizarMinhaCidade", () => {
  it("devolve o código IBGE quando a posição está no Brasil", async () => {
    const nav: GeoNav = {
      geolocation: {
        getCurrentPosition(success) {
          success({
            coords: { latitude: -23.5, longitude: -46.5 },
          } as GeolocationPosition);
        },
      },
    };
    const r = await localizarMinhaCidade(fcSintetica, nav);
    expect(r).toEqual({
      ok: true,
      codigo: "3550308",
      distanciaKm: expect.any(Number),
    });
    if (r.ok) expect(r.distanciaKm).toBeLessThan(1);
  });

  it("marca fora-brasil quando > 250 km", async () => {
    const nav: GeoNav = {
      geolocation: {
        getCurrentPosition(success) {
          success({
            coords: { latitude: 38.72, longitude: -9.14 },
          } as GeolocationPosition);
        },
      },
    };
    await expect(localizarMinhaCidade(fcSintetica, nav)).resolves.toEqual({
      ok: false,
      motivo: "fora-brasil",
    });
  });

  it("propaga permissão negada", async () => {
    const nav: GeoNav = {
      geolocation: {
        getCurrentPosition(_s, error) {
          error?.({
            code: 1,
            message: "no",
            PERMISSION_DENIED: 1,
          } as GeolocationPositionError);
        },
      },
    };
    await expect(localizarMinhaCidade(fcSintetica, nav)).resolves.toEqual({
      ok: false,
      motivo: "negada",
    });
  });
});

describe("mensagens e estado do botão", () => {
  it("mensagens pt-BR cobrem os motivos", () => {
    expect(mensagemFalha("sem-suporte")).toBe(MSG_SEM_SUPORTE);
    expect(mensagemFalha("negada")).toBe(MSG_FALHA_LOCALIZACAO);
    expect(mensagemFalha("timeout")).toBe(MSG_FALHA_LOCALIZACAO);
    expect(mensagemFalha("fora-brasil")).toBe(MSG_FORA_BRASIL);
    expect(
      mensagemLocalizado("3550308", {
        "3550308": { nome: "São Paulo", uf: "SP", populacao: 1 },
      }),
    ).toBe("Localizado: São Paulo (SP)");
  });

  it("define aria-busy e desabilita durante a consulta", () => {
    const attrs = new Map<string, string>();
    const botao = {
      disabled: false,
      textContent: ROTULO_MINHA_CIDADE,
      setAttribute(k: string, v: string) {
        attrs.set(k, v);
      },
      removeAttribute(k: string) {
        attrs.delete(k);
      },
      getAttribute(k: string) {
        return attrs.get(k) ?? null;
      },
      hasAttribute(k: string) {
        return attrs.has(k);
      },
    } as unknown as HTMLButtonElement;
    definirEstadoBotaoLocalizando(botao, true);
    expect(botao.disabled).toBe(true);
    expect(botao.getAttribute("aria-busy")).toBe("true");
    expect(botao.textContent).toBe(ROTULO_LOCALIZANDO);
    definirEstadoBotaoLocalizando(botao, false);
    expect(botao.disabled).toBe(false);
    expect(botao.hasAttribute("aria-busy")).toBe(false);
    expect(botao.textContent).toBe(ROTULO_MINHA_CIDADE);
  });

  it("aceita rótulo idle customizado (Busca Global)", () => {
    const botao = {
      disabled: false,
      textContent: "",
      setAttribute() {},
      removeAttribute() {},
    } as unknown as HTMLButtonElement;
    definirEstadoBotaoLocalizando(botao, true, "Usar minha localização");
    definirEstadoBotaoLocalizando(botao, false, "Usar minha localização");
    expect(botao.textContent).toBe("Usar minha localização");
  });
});

describe("geolocalizacaoDisponivel não pede permissão", () => {
  it("só inspeciona a API — não chama getCurrentPosition", () => {
    const getCurrentPosition = vi.fn();
    const nav: GeoNav = { geolocation: { getCurrentPosition } };
    expect(geolocalizacaoDisponivel(nav)).toBe(true);
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });
});

describe("persistência de Minha cidade (qc-minha-cidade)", () => {
  type Store = {
    dados: Record<string, string>;
    getItem: (k: string) => string | null;
    setItem: (k: string, v: string) => void;
    removeItem: (k: string) => void;
  };

  function armazem(inicial: Record<string, string> = {}): Store {
    const dados = { ...inicial };
    return {
      dados,
      getItem: (k) => (k in dados ? dados[k]! : null),
      setItem: (k, v) => {
        dados[k] = v;
      },
      removeItem: (k) => {
        delete dados[k];
      },
    };
  }

  const municipios = {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 1 },
    "3509502": { nome: "Campinas", uf: "SP", populacao: 1 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 1 },
  };

  it("lê, salva e limpa código IBGE válido", () => {
    const a = armazem();
    expect(lerMinhaCidade(a)).toBeNull();
    expect(salvarMinhaCidade("3550308", a)).toBe("3550308");
    expect(a.dados[CHAVE_MINHA_CIDADE]).toBe("3550308");
    expect(lerMinhaCidade(a)).toBe("3550308");
    limparMinhaCidade(a);
    expect(lerMinhaCidade(a)).toBeNull();
  });

  it("grava e limpa meta nome/UF junto com o código", () => {
    const a = armazem();
    salvarMinhaCidade("3509502", a, municipios);
    expect(a.dados[CHAVE_MINHA_CIDADE]).toBe("3509502");
    expect(JSON.parse(a.dados[CHAVE_MINHA_CIDADE_META]!)).toEqual({
      nome: "Campinas",
      uf: "SP",
    });
    expect(lerMinhaCidadeFormatada(null, a)).toEqual({
      codigo: "3509502",
      nome: "Campinas",
      uf: "SP",
      rotulo: "Campinas (SP)",
    });
    limparMinhaCidade(a);
    expect(a.dados[CHAVE_MINHA_CIDADE_META]).toBeUndefined();
    expect(lerMinhaCidadeFormatada(null, a)).toBeNull();
  });

  it("ignora códigos inválidos e JSON corrompido", () => {
    const a = armazem({ [CHAVE_MINHA_CIDADE]: "abc" });
    expect(lerMinhaCidade(a)).toBeNull();
    expect(salvarMinhaCidade("12", a)).toBeNull();
    expect(a.dados[CHAVE_MINHA_CIDADE]).toBe("abc");
  });

  it("localizarMinhaCidade persiste o código em sucesso", async () => {
    const a = armazem();
    const nav: GeoNav = {
      geolocation: {
        getCurrentPosition(success) {
          success({
            coords: { latitude: -23.5, longitude: -46.5 },
          } as GeolocationPosition);
        },
      },
    };
    const r = await localizarMinhaCidade(fcSintetica, nav, a, municipios);
    expect(r.ok).toBe(true);
    expect(lerMinhaCidade(a)).toBe("3550308");
    expect(lerMinhaCidadeFormatada(null, a)?.rotulo).toBe("São Paulo (SP)");
  });

  it("emite EVENTO_MINHA_CIDADE ao salvar", () => {
    const a = armazem();
    const visto = vi.fn();
    const listeners = new Map<string, Set<EventListener>>();
    vi.stubGlobal("document", {
      addEventListener(tipo: string, fn: EventListener) {
        if (!listeners.has(tipo)) listeners.set(tipo, new Set());
        listeners.get(tipo)!.add(fn);
      },
      removeEventListener(tipo: string, fn: EventListener) {
        listeners.get(tipo)?.delete(fn);
      },
      dispatchEvent(ev: Event) {
        for (const fn of listeners.get(ev.type) ?? []) fn(ev);
        return true;
      },
    });
    document.addEventListener(EVENTO_MINHA_CIDADE, visto);
    salvarMinhaCidade("3550308", a);
    expect(visto).toHaveBeenCalled();
    document.removeEventListener(EVENTO_MINHA_CIDADE, visto);
    vi.unstubAllGlobals();
  });
});

describe("formatação e autocomplete de Minha cidade", () => {
  const municipios = {
    "3550308": { nome: "São Paulo", uf: "SP", populacao: 1 },
    "3509502": { nome: "Campinas", uf: "SP", populacao: 1 },
    "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 1 },
    "4202404": { nome: "Blumenau", uf: "SC", populacao: 1 },
  };

  it("formatarRotuloMinhaCidade monta Nome (UF)", () => {
    expect(formatarRotuloMinhaCidade("Campinas", "SP")).toBe("Campinas (SP)");
    expect(formatarRotuloMinhaCidade("  Rio  ", " rj ")).toBe("Rio (RJ)");
  });

  it("formatarMinhaCidade prefere municipios e cai na meta", () => {
    expect(formatarMinhaCidade("3509502", municipios)?.rotulo).toBe(
      "Campinas (SP)",
    );
    expect(formatarMinhaCidade("abc", municipios)).toBeNull();
    const dados: Record<string, string> = {
      [CHAVE_MINHA_CIDADE]: "3509502",
      [CHAVE_MINHA_CIDADE_META]: JSON.stringify({
        nome: "Campinas",
        uf: "SP",
      }),
    };
    const a = {
      getItem(k: string) {
        return k in dados ? dados[k]! : null;
      },
      setItem() {},
      removeItem() {},
    };
    expect(formatarMinhaCidade("3509502", null, a)?.nome).toBe("Campinas");
  });

  it("normalizarBuscaMinhaCidade ignora acentos e maiúsculas", () => {
    expect(normalizarBuscaMinhaCidade("São  Paulo")).toBe("sao paulo");
  });

  it("sugerirMinhaCidade é instantâneo e sem poluição a termo vazio", () => {
    expect(sugerirMinhaCidade("", municipios)).toEqual([]);
    expect(sugerirMinhaCidade("   ", municipios)).toEqual([]);
    const campinas = sugerirMinhaCidade("camp", municipios);
    expect(campinas[0]?.codigo).toBe("3509502");
    expect(campinas[0]?.rotulo).toBe("Campinas (SP)");
    const sp = sugerirMinhaCidade("são paulo", municipios);
    expect(sp.some((s) => s.codigo === "3550308")).toBe(true);
    const porUf = sugerirMinhaCidade("rj", municipios);
    expect(porUf.some((s) => s.codigo === "3304557")).toBe(true);
  });

  it("htmlBadge e chip cobrem estados vazio / salvo", () => {
    expect(htmlBadgeMinhaCidade(null)).toBe("");
    const badge = htmlBadgeMinhaCidade({
      codigo: "3509502",
      nome: "Campinas",
      uf: "SP",
      rotulo: "Campinas (SP)",
    });
    expect(badge).toContain("mc-badge");
    expect(badge).toContain("Campinas · SP");
    expect(badge).toContain("#/municipio/3509502");
    expect(htmlChipSuaCidade()).toContain(ROTULO_SUA_CIDADE);
    expect(htmlChipSuaCidade()).toContain("mc-ref-chip");
  });

  it("htmlControleMinhaCidade expõe busca, geo e limpar", () => {
    const vazio = htmlControleMinhaCidade({
      idPainel: "mc-p",
      idBusca: "mc-b",
      idLista: "mc-l",
      cidade: null,
      geoDisponivel: true,
    });
    expect(vazio).toContain("mc-moderno");
    expect(vazio).toContain("data-mc-busca");
    expect(vazio).toContain("data-mc-geo");
    expect(vazio).not.toContain("data-mc-limpar");

    const comCidade = htmlControleMinhaCidade({
      idPainel: "mc-p",
      idBusca: "mc-b",
      idLista: "mc-l",
      cidade: {
        codigo: "3509502",
        nome: "Campinas",
        uf: "SP",
        rotulo: "Campinas (SP)",
      },
    });
    expect(comCidade).toContain("Campinas (SP)");
    expect(comCidade).toContain("data-mc-limpar");
    expect(
      htmlSugestoesMinhaCidade(sugerirMinhaCidade("blu", municipios)),
    ).toContain("Blumenau");
  });
});

describe("CSS dedicado Minha cidade (moderno)", () => {
  const css = readFileSync(
    new URL("./minha-cidade-moderno.css", import.meta.url),
    "utf8",
  );
  const modulo = readFileSync(
    new URL("./minha-cidade.ts", import.meta.url),
    "utf8",
  );
  const main = readFileSync(new URL("./main.ts", import.meta.url), "utf8");
  const style = readFileSync(new URL("./style.css", import.meta.url), "utf8");

  it("é importado por minha-cidade.ts e não por main/style", () => {
    expect(modulo).toContain('import "./minha-cidade-moderno.css"');
    expect(main).not.toContain('import "./minha-cidade-moderno.css"');
    expect(style).not.toContain("minha-cidade-moderno");
  });

  it("cobre badge, painel, onboarding, tema, mobile e print", () => {
    expect(css).toContain(".mc-moderno");
    expect(css).toContain(".mc-badge");
    expect(css).toContain(".mc-painel");
    expect(css).toContain(".mc-busca");
    expect(css).toContain(".mc-sugestao");
    expect(css).toContain(".mc-limpar");
    expect(css).toContain(".mc-ref-chip");
    expect(css).toContain(".mc-onboarding-acao");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (min-width: 1100px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media print");
    expect(css).toContain(".mc-painel:popover-open");
    expect(css).not.toMatch(
      /\.mc-painel:not\(\[hidden\]\)\s*\{[\s\S]*?display:\s*flex/s,
    );
    expect(css).toContain("pointer-events: auto");
  });
});
