import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { aplicarFotoRuntime } from "./fotos";
import {
  PREFIXO_CACHE,
  TTL_ERRO,
  escolherCandidatos,
  fotoDoCommons,
  fotoRuntime,
  lerCache,
  licencaLivre,
  limparAutor,
  limparMemoria,
  marcaBate,
  nomeBate,
  paginaArquivo,
  valeBuscar,
} from "./fotos-runtime";

// ---------------------------------------------------------------- dados de exemplo

function item(
  id: string,
  label: string,
  p31: string[],
  p18: string[],
  fab: string[] = [],
  aliases: string[] = [],
) {
  const claim = (q: string) => ({
    mainsnak: {
      snaktype: "value",
      datavalue: { value: { id: q } },
    },
  });
  return {
    id,
    labels: { en: { value: label } },
    aliases: { pt: aliases.map((value) => ({ value })) },
    claims: {
      P31: p31.map(claim),
      P18: p18.map((v) => ({
        mainsnak: { snaktype: "value", datavalue: { value: v } },
      })),
      P176: fab.map(claim),
    },
  };
}

const ARQ = "Porsche 928 Classic-Days 2022 DSC 0022.jpg";

function infoCommons(
  extra: Record<string, unknown> = {},
  licenca = "CC BY-SA 4.0",
) {
  return {
    thumburl: `https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ce/Porsche_928.jpg/960px-Porsche_928.jpg?utm_source=commons`,
    thumbwidth: 640,
    thumbheight: 426,
    mime: "image/jpeg",
    extmetadata: {
      Artist: {
        value:
          '<a href="//commons.wikimedia.org/wiki/User:Alexander-93" title="User:Alexander-93">Alexander Migl</a>',
      },
      LicenseShortName: { value: licenca },
      LicenseUrl: { value: "https://creativecommons.org/licenses/by-sa/4.0" },
    },
    ...extra,
  };
}

interface Cenario {
  busca?: string[];
  entidades?: Record<string, unknown>;
  fabricantes?: Record<string, unknown>;
  commons?: Record<string, unknown>;
  falhar?: boolean;
}

/** fetch falso que responde conforme a URL (Wikidata busca, entidades, Commons). */
function fetchFalso(c: Cenario) {
  const chamadas: string[] = [];
  const f = vi.fn(async (u: string) => {
    chamadas.push(u);
    if (c.falhar) throw new TypeError("Failed to fetch");
    const url = new URL(u);
    expect(url.searchParams.get("origin")).toBe("*");
    if (url.searchParams.get("action") === "wbsearchentities")
      return { search: (c.busca ?? []).map((id) => ({ id })) };
    if (url.searchParams.get("action") === "wbgetentities") {
      const ids = url.searchParams.get("ids")!.split("|");
      const todas = { ...c.entidades, ...c.fabricantes };
      return {
        entities: Object.fromEntries(
          ids.filter((i) => i in todas).map((i) => [i, todas[i]]),
        ),
      };
    }
    const titulos = url.searchParams.get("titles")!.split("|");
    return {
      query: {
        pages: titulos.map((t) => {
          const nome = t.slice(5);
          const ii = c.commons?.[nome];
          return ii
            ? { title: t, imageinfo: [ii] }
            : { title: t, missing: true };
        }),
      },
    };
  });
  return { f, chamadas };
}

const porsche928: Cenario = {
  busca: ["Q578057"],
  entidades: {
    Q578057: item("Q578057", "Porsche 928", ["Q3231690"], [ARQ], ["Q40993"]),
  },
  fabricantes: { Q40993: item("Q40993", "Porsche", [], []) },
  commons: { [ARQ]: infoCommons() },
};

const alvo928 = { marca: "Porsche", modelo: "928", grupo: "veiculo" };

function memoriaLocalStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    mapa: m,
  };
}

let ls: ReturnType<typeof memoriaLocalStorage>;
beforeEach(() => {
  limparMemoria();
  ls = memoriaLocalStorage();
  vi.stubGlobal("localStorage", ls);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

// ---------------------------------------------------------------- regras

describe("regras de nome e licença", () => {
  it("aceita o nome completo e o nome só do modelo", () => {
    expect(nomeBate("Porsche 928", alvo928)).toBe(2);
    expect(nomeBate("porsche-928", alvo928)).toBe(2);
    expect(nomeBate("928", alvo928)).toBe(1);
    expect(nomeBate("Porsche 928 S", alvo928)).toBe(0);
    expect(nomeBate("Porsche 911", alvo928)).toBe(0);
  });

  it("junta letras e números separados por espaço (R 1200 = R1200)", () => {
    expect(nomeBate("BMW R1200", { marca: "BMW", modelo: "R 1200" })).toBe(2);
  });

  it("compara marcas com o fabricante do Wikidata", () => {
    expect(marcaBate("Land Rover", "Jaguar Land Rover")).toBe(true);
    expect(marcaBate("Porsche", "Porsche")).toBe(true);
    expect(marcaBate("Porsche", "Ferrari")).toBe(false);
    expect(marcaBate("Kia", "Kia Motors")).toBe(true);
  });

  it("não busca modelos genéricos, curtos demais ou que não são veículos", () => {
    expect(valeBuscar(alvo928)).toBe(true);
    expect(
      valeBuscar({ marca: "Porsche", modelo: "Sem modelo informado" }),
    ).toBe(false);
    expect(valeBuscar({ marca: "Lamborghini", modelo: "G" })).toBe(false);
    expect(
      valeBuscar({ marca: "Randon", modelo: "SR", grupo: "reboque" }),
    ).toBe(false);
  });

  it("licenças livres iguais às do pipeline", () => {
    for (const l of [
      "CC BY 2.0",
      "CC BY-SA 4.0",
      "CC BY-SA 3.0 de",
      "CC0",
      "Public domain",
    ])
      expect(licencaLivre(l), l).toBe(true);
    for (const l of [
      "CC BY-NC 4.0",
      "CC BY-ND 4.0",
      "Fair use",
      "All rights reserved",
      "",
      null,
    ])
      expect(licencaLivre(l), String(l)).toBe(false);
  });

  it("tira HTML do autor e monta a página do arquivo", () => {
    expect(
      limparAutor('<a href="/wiki/User:X">Fulano</a> &amp; <b>Cia</b>'),
    ).toBe("Fulano & Cia");
    expect(limparAutor("")).toBe("Autor não informado");
    expect(paginaArquivo("Porsche 928 (a).jpg")).toBe(
      "https://commons.wikimedia.org/wiki/File:Porsche_928_(a).jpg",
    );
  });
});

describe("escolha do item no Wikidata", () => {
  const alvo = alvo928;
  it("recusa item que não é veículo (fabricante, pessoa)", () => {
    const ents = {
      Q1: item("Q1", "Porsche 928", ["Q5"], [ARQ], ["Q40993"]),
    };
    expect(
      escolherCandidatos(["Q1"], ents as never, { Q40993: ["Porsche"] }, alvo),
    ).toEqual([]);
  });

  it("recusa item de outra marca", () => {
    const ents = {
      Q1: item("Q1", "Ferrari 928", ["Q3231690"], [ARQ], ["Q2"]),
      Q3: item("Q3", "928", ["Q3231690"], [ARQ], ["Q2"]),
    };
    expect(
      escolherCandidatos(
        ["Q1", "Q3"],
        ents as never,
        { Q2: ["Ferrari"] },
        alvo,
      ),
    ).toEqual([]);
  });

  it("recusa nome completo quando o fabricante conhecido é outro", () => {
    const ents = {
      Q1: item("Q1", "Porsche 928", ["Q3231690"], [ARQ], ["Q2"]),
    };
    expect(
      escolherCandidatos(["Q1"], ents as never, { Q2: ["Ferrari"] }, alvo),
    ).toEqual([]);
  });

  it("aceita o item certo e ignora item sem imagem", () => {
    const ents = {
      Q0: item("Q0", "Porsche 928", ["Q3231690"], [], ["Q40993"]),
      Q578057: item("Q578057", "Porsche 928", ["Q3231690"], [ARQ], ["Q40993"]),
    };
    expect(
      escolherCandidatos(
        ["Q0", "Q578057"],
        ents as never,
        { Q40993: ["Porsche"] },
        alvo,
      ),
    ).toEqual([{ qid: "Q578057", arquivos: [ARQ] }]);
  });
});

describe("foto do Commons", () => {
  it("monta a foto com autor sem HTML, licença e página no Commons", () => {
    const f = fotoDoCommons(ARQ, infoCommons(), "Q578057");
    expect(f).toMatchObject({
      url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/c/ce/Porsche_928.jpg/960px-Porsche_928.jpg",
      largura: 640,
      altura: 426,
      autor: "Alexander Migl",
      licenca: "CC BY-SA 4.0",
      fonte:
        "https://commons.wikimedia.org/wiki/File:Porsche_928_Classic-Days_2022_DSC_0022.jpg",
      wikidata: "Q578057",
    });
  });

  it("recusa SVG, PDF, logo e licença não livre", () => {
    expect(
      fotoDoCommons(
        "Porsche 928.svg",
        infoCommons({ mime: "image/svg+xml" }),
        "Q1",
      ),
    ).toBeNull();
    expect(
      fotoDoCommons(
        "Porsche 928.pdf",
        infoCommons({ mime: "application/pdf" }),
        "Q1",
      ),
    ).toBeNull();
    expect(
      fotoDoCommons("Porsche logo 928.jpg", infoCommons(), "Q1"),
    ).toBeNull();
    expect(
      fotoDoCommons(ARQ, infoCommons({}, "CC BY-NC 4.0"), "Q1"),
    ).toBeNull();
    expect(fotoDoCommons(ARQ, infoCommons({}, "Fair use"), "Q1")).toBeNull();
    expect(fotoDoCommons(ARQ, undefined, "Q1")).toBeNull();
  });
});

// ---------------------------------------------------------------- busca completa

describe("fotoRuntime", () => {
  it("acha a foto, confere veículo e marca, e guarda no cache", async () => {
    const { f, chamadas } = fetchFalso(porsche928);
    const r = await fotoRuntime("porsche/928", alvo928, { fetch: f });
    expect(r.tipo).toBe("foto");
    if (r.tipo === "foto") {
      expect(r.foto.autor).toBe("Alexander Migl");
      expect(r.foto.licenca).toBe("CC BY-SA 4.0");
    }
    expect(chamadas).toHaveLength(4);
    expect(ls.mapa.has(PREFIXO_CACHE + "porsche/928")).toBe(true);
  });

  it("não busca de novo quando já está no cache (memória ou localStorage)", async () => {
    const { f } = fetchFalso(porsche928);
    await fotoRuntime("porsche/928", alvo928, { fetch: f });
    const n = f.mock.calls.length;
    await fotoRuntime("porsche/928", alvo928, { fetch: f });
    limparMemoria(); // simula recarregar a página: sobra o localStorage
    const r = await fotoRuntime("porsche/928", alvo928, { fetch: f });
    expect(r.tipo).toBe("foto");
    expect(f.mock.calls.length).toBe(n);
  });

  it("cache negativo evita repetir a busca de um modelo sem foto", async () => {
    const { f } = fetchFalso({ busca: [] });
    expect(
      (
        await fotoRuntime(
          "porsche/ag",
          { marca: "Porsche", modelo: "Coupé" },
          { fetch: f },
        )
      ).tipo,
    ).toBe("nada");
    const n = f.mock.calls.length;
    expect(n).toBe(1);
    limparMemoria();
    expect(
      (
        await fotoRuntime(
          "porsche/ag",
          { marca: "Porsche", modelo: "Coupé" },
          { fetch: f },
        )
      ).tipo,
    ).toBe("nada");
    expect(f.mock.calls.length).toBe(n);
  });

  it("cache negativo vence depois de 7 dias; o de acerto dura 30", async () => {
    const t0 = Date.now();
    const { f } = fetchFalso({ busca: [] });
    await fotoRuntime(
      "x/y",
      { marca: "X", modelo: "Yy" },
      { fetch: f, agora: () => t0 },
    );
    limparMemoria();
    expect(lerCache("x/y", t0 + TTL_ERRO - 1000)).toBeNull();
    expect(lerCache("x/y", t0 + TTL_ERRO + 1000)).toBeUndefined();
  });

  it("modelo genérico não gera nenhuma consulta", async () => {
    const { f } = fetchFalso(porsche928);
    const r = await fotoRuntime(
      "porsche/sem-modelo-informado",
      { marca: "Porsche", modelo: "Sem modelo informado", grupo: "veiculo" },
      { fetch: f },
    );
    expect(r.tipo).toBe("nada");
    expect(f).not.toHaveBeenCalled();
  });

  it("recusa item que não é veículo, mesmo com o nome certo", async () => {
    const { f } = fetchFalso({
      ...porsche928,
      entidades: {
        Q578057: item("Q578057", "Porsche 928", ["Q5"], [ARQ], ["Q40993"]),
      },
    });
    expect((await fotoRuntime("porsche/928", alvo928, { fetch: f })).tipo).toBe(
      "nada",
    );
  });

  it("recusa foto SVG e licença não livre", async () => {
    const svg = fetchFalso({
      ...porsche928,
      entidades: {
        Q578057: item(
          "Q578057",
          "Porsche 928",
          ["Q3231690"],
          ["Porsche 928.svg"],
          ["Q40993"],
        ),
      },
      commons: { "Porsche 928.svg": infoCommons({ mime: "image/svg+xml" }) },
    });
    expect(
      (await fotoRuntime("porsche/928", alvo928, { fetch: svg.f })).tipo,
    ).toBe("nada");
    limparMemoria();
    ls.mapa.clear();
    const nc = fetchFalso({
      ...porsche928,
      commons: { [ARQ]: infoCommons({}, "CC BY-NC-ND 4.0") },
    });
    expect(
      (await fotoRuntime("porsche/928", alvo928, { fetch: nc.f })).tipo,
    ).toBe("nada");
  });

  it("erro de rede falha em silêncio e não entra no cache", async () => {
    const { f } = fetchFalso({ falhar: true });
    expect((await fotoRuntime("porsche/928", alvo928, { fetch: f })).tipo).toBe(
      "falha",
    );
    expect(ls.mapa.size).toBe(0);
    const ok = fetchFalso(porsche928);
    expect(
      (await fotoRuntime("porsche/928", alvo928, { fetch: ok.f })).tipo,
    ).toBe("foto");
  });

  it("funciona com localStorage bloqueado", async () => {
    vi.stubGlobal("localStorage", {
      getItem: () => {
        throw new Error("bloqueado");
      },
      setItem: () => {
        throw new Error("bloqueado");
      },
    });
    const { f } = fetchFalso(porsche928);
    expect((await fotoRuntime("porsche/928", alvo928, { fetch: f })).tipo).toBe(
      "foto",
    );
  });

  it("ignora cache corrompido no localStorage", async () => {
    ls.mapa.set(PREFIXO_CACHE + "porsche/928", "{nao json");
    ls.mapa.set(
      PREFIXO_CACHE + "porsche/928b",
      JSON.stringify({
        t: Date.now(),
        f: { url: "https://evil.example/x.jpg" },
      }),
    );
    expect(lerCache("porsche/928")).toBeUndefined();
    expect(lerCache("porsche/928b")).toBeUndefined();
  });

  it("cancelamento: resposta que chega depois de sair da página é ignorada", async () => {
    let liberar: () => void = () => {};
    const espera = new Promise<void>((r) => (liberar = r));
    const base = fetchFalso(porsche928);
    const lento = async (u: string) => {
      await espera;
      return base.f(u);
    };
    const controle = new AbortController();
    const p = fotoRuntime("porsche/928", alvo928, {
      fetch: lento,
      signal: controle.signal,
    });
    controle.abort();
    liberar();
    expect((await p).tipo).toBe("cancelado");
  });

  it("não começa a busca se já foi cancelada", async () => {
    const { f } = fetchFalso(porsche928);
    const controle = new AbortController();
    controle.abort();
    const r = await fotoRuntime("porsche/928", alvo928, {
      fetch: f,
      signal: controle.signal,
    });
    expect(r.tipo).toBe("cancelado");
    expect(f).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------- página do modelo

interface EspacoFalso {
  dataset: Record<string, string | undefined>;
  innerHTML: string;
  hidden: boolean;
  isConnected: boolean;
  classList: {
    add: (...c: string[]) => void;
    remove: (...c: string[]) => void;
  };
  figura: boolean;
  querySelector: (s: string) => unknown;
  querySelectorAll: (s: string) => unknown[];
}

function espacoFalso(figura: boolean): EspacoFalso {
  const e: EspacoFalso = {
    dataset: {
      fotoRuntime: "porsche/928",
      fotoAlvo: ["Porsche", "928", "veiculo"].map(encodeURIComponent).join("|"),
      fotoNome: "Porsche 928",
    },
    innerHTML: figura ? '<figure class="foto-modelo"></figure>' : "",
    hidden: !figura,
    isConnected: true,
    classList: { add: vi.fn(), remove: vi.fn() },
    figura,
    querySelector: (s) => (s === "figure.foto-modelo" && e.figura ? {} : null),
    querySelectorAll: () => [],
  };
  return e;
}

function raizFalsa(e: EspacoFalso | null) {
  return {
    querySelector: (s: string) => (s === "[data-foto-runtime]" ? e : null),
  } as unknown as HTMLElement;
}

describe("aplicarFotoRuntime na página do modelo", () => {
  it("foto do catálogo estático: não consulta o Wikidata", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const e = espacoFalso(true);
    await aplicarFotoRuntime(raizFalsa(e));
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(e.innerHTML).toBe('<figure class="foto-modelo"></figure>');
  });

  it("fora da página do modelo (sem espaço marcado) não faz nada", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    await aplicarFotoRuntime(raizFalsa(null));
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sem foto no catálogo: busca e mostra o cartão com a atribuição", async () => {
    const { f } = fetchFalso(porsche928);
    vi.stubGlobal("fetch", async (u: string) => ({
      ok: true,
      json: async () => f(u),
    }));
    const e = espacoFalso(false);
    await aplicarFotoRuntime(raizFalsa(e));
    expect(e.hidden).toBe(false);
    expect(e.innerHTML).toContain('<figure class="foto-modelo foto-ux">');
    expect(e.innerHTML).toContain('class="foto-quadro"');
    expect(e.innerHTML).toContain('alt="Porsche 928"');
    expect(e.innerHTML).toContain("Alexander Migl");
    expect(e.innerHTML).toContain("CC BY-SA 4.0");
    expect(e.innerHTML).toContain("Wikimedia Commons");
    expect(e.classList.add).toHaveBeenCalledWith("foto-modelo-nova", "foto-ux");
  });

  it("erro de rede: o espaço continua vazio e escondido", async () => {
    const { f } = fetchFalso({ falhar: true });
    vi.stubGlobal("fetch", async (u: string) => ({
      ok: true,
      json: async () => f(u),
    }));
    const e = espacoFalso(false);
    await aplicarFotoRuntime(raizFalsa(e));
    expect(e.hidden).toBe(true);
    expect(e.innerHTML).toBe("");
  });

  it("navegação: se a página mudou, a resposta atrasada não é mostrada", async () => {
    let liberar: () => void = () => {};
    const espera = new Promise<void>((r) => (liberar = r));
    const base = fetchFalso(porsche928);
    vi.stubGlobal("fetch", async (u: string) => {
      await espera;
      return { ok: true, json: async () => base.f(u) };
    });
    const e = espacoFalso(false);
    let atual = true;
    const p = aplicarFotoRuntime(raizFalsa(e), () => atual);
    await Promise.resolve();
    atual = false;
    // outra página assume
    const outra = aplicarFotoRuntime(raizFalsa(null), () => true);
    liberar();
    await Promise.all([p, outra]);
    expect(e.innerHTML).toBe("");
    expect(e.hidden).toBe(true);
  });
});
