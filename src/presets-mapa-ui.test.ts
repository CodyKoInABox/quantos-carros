import { describe, expect, it } from "vitest";
import {
  GRUPOS_PRESETS_MAPA,
  PRESETS_MAPA,
  contarPresetsPorGrupo,
  filtrarPresetsMapa,
} from "./presets-mapa";
import type { FiltroGrupoPresetMapa } from "./presets-mapa";
import {
  ESTADO_FILTRO_PRESETS_INICIAL,
  ROTULO_PRESETS_MAPA,
  filtroPresetsAtivo,
  htmlCabecalhoPresets,
  htmlFaixaPresets,
  htmlGruposPresets,
  htmlPresetsMapaUi,
  montarPresetsMapaUi,
  presetsVisiveis,
  textoContadorPresets,
} from "./presets-mapa-ui";
import type { EstadoFiltroPresetsUi } from "./presets-mapa-ui";

const est = (
  grupo: FiltroGrupoPresetMapa = "todos",
  busca = "",
): EstadoFiltroPresetsUi => ({ grupo, busca });

const GRUPOS: FiltroGrupoPresetMapa[] = [
  "geral",
  "combustivel",
  "cor",
  "especie",
  "restricao",
  "potencia",
  "eixos",
];

function idsDe(html: string): string[] {
  return [...html.matchAll(/data-preset="([^"]+)"/g)].map((m) => m[1]!);
}

function contar(html: string, re: RegExp): number {
  return [...html.matchAll(re)].length;
}

// ---------------------------------------------------------------------------
// DOM mínimo (sem jsdom/happy-dom) só com o que montarPresetsMapaUi usa.
// ---------------------------------------------------------------------------

interface Ouvinte {
  tipo: string;
  fn: (ev: unknown) => void;
}

class ElFalso {
  tagName: string;
  filhos: ElFalso[] = [];
  pai: ElFalso | null = null;
  attrs = new Map<string, string>();
  classes = new Set<string>();
  texto = "";
  hidden = false;
  value = "";
  focado = false;
  ouvintes: Ouvinte[] = [];
  dataset: Record<string, string>;

  constructor(tag: string) {
    this.tagName = tag.toUpperCase();
    const attrs = this.attrs;
    this.dataset = new Proxy(
      {},
      {
        get(_t, prop: string) {
          return attrs.get("data-" + camelParaAttr(prop));
        },
        set(_t, prop: string, v: string) {
          attrs.set("data-" + camelParaAttr(prop), v);
          return true;
        },
      },
    );
  }

  get className(): string {
    return [...this.classes].join(" ");
  }
  set className(v: string) {
    this.classes = new Set(v.split(/\s+/).filter(Boolean));
  }

  get textContent(): string {
    return this.texto + this.filhos.map((f) => f.textContent).join("");
  }
  set textContent(v: string) {
    this.filhos = [];
    this.texto = v;
  }

  set innerHTML(html: string) {
    this.filhos = [];
    this.texto = "";
    for (const f of parsear(html)) {
      f.pai = this;
      this.filhos.push(f);
    }
  }

  setAttribute(nome: string, valor: string): void {
    if (nome === "class") this.className = valor;
    else if (nome === "hidden") this.hidden = true;
    else if (nome === "value") this.value = valor;
    else this.attrs.set(nome, valor);
  }
  getAttribute(nome: string): string | null {
    if (nome === "class") return this.className;
    if (nome === "hidden") return this.hidden ? "" : null;
    return this.attrs.get(nome) ?? null;
  }

  appendChild(f: ElFalso): void {
    f.pai = this;
    this.filhos.push(f);
  }

  *descendentes(): Generator<ElFalso> {
    for (const f of this.filhos) {
      yield f;
      yield* f.descendentes();
    }
  }

  casa(sel: string): boolean {
    if (sel.startsWith(".")) return this.classes.has(sel.slice(1));
    const m = /^\[([\w-]+)(?:="([^"]*)")?\]$/.exec(sel);
    if (m) {
      const nome = m[1]!;
      const v = this.getAttribute(nome);
      if (v === null) return false;
      return m[2] === undefined || v === m[2];
    }
    return this.tagName === sel.toUpperCase();
  }

  querySelectorAll<T>(sel: string): T[] {
    return [...this.descendentes()].filter((e) => e.casa(sel)) as T[];
  }
  querySelector<T>(sel: string): T | null {
    return this.querySelectorAll<T>(sel)[0] ?? null;
  }
  closest<T>(sel: string): T | null {
    if (this.casa(sel)) return this as unknown as T;
    return this.pai ? this.pai.closest<T>(sel) : null;
  }
  contains(outro: ElFalso): boolean {
    let e: ElFalso | null = outro;
    while (e) {
      if (e === this) return true;
      e = e.pai;
    }
    return false;
  }
  addEventListener(tipo: string, fn: (ev: unknown) => void): void {
    this.ouvintes.push({ tipo, fn });
  }
  focus(): void {
    this.focado = true;
  }
  blur(): void {
    this.focado = false;
  }
}

function camelParaAttr(p: string): string {
  return p.replace(/[A-Z]/g, (c) => "-" + c.toLowerCase());
}

function decodificar(s: string): string {
  return s
    .replace(/&#10005;/g, "\u2715")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

const VAZIAS = new Set(["input", "br", "img"]);

/** Parser mínimo de HTML bem formado (tags, atributos, texto). */
function parsear(html: string): ElFalso[] {
  const raiz = new ElFalso("#raiz");
  const pilha: ElFalso[] = [raiz];
  const re = /<\/?([a-zA-Z][\w-]*)((?:\s+[\w-]+(?:="[^"]*")?)*)\s*\/?>|[^<]+/g;
  for (const m of html.matchAll(re)) {
    const topo = pilha[pilha.length - 1]!;
    if (!m[1]) {
      topo.texto += decodificar(m[0]);
      continue;
    }
    const tag = m[1].toLowerCase();
    if (m[0].startsWith("</")) {
      pilha.pop();
      continue;
    }
    const el = new ElFalso(tag);
    for (const a of (m[2] ?? "").matchAll(/([\w-]+)(?:="([^"]*)")?/g)) {
      el.setAttribute(a[1]!, decodificar(a[2] ?? ""));
    }
    topo.appendChild(el);
    if (!VAZIAS.has(tag) && !m[0].endsWith("/>")) pilha.push(el);
  }
  return raiz.filhos;
}

interface EvFalso {
  target: ElFalso;
  key?: string;
  defaultPrevented: boolean;
  propagou: boolean;
  preventDefault(): void;
  stopPropagation(): void;
}

function montar(ativoInicial: string | null = null) {
  const raiz = new ElFalso("div");
  let ativo = ativoInicial;
  const ctrl = montarPresetsMapaUi(raiz as unknown as HTMLElement, () => ativo);
  const q = <T = ElFalso>(sel: string) => raiz.querySelector<T>(sel)!;
  const busca = () => q<ElFalso>(".presets-mapa-busca-input");
  const faixa = () => q<ElFalso>(".presets-mapa-faixa");
  const chips = () => faixa().querySelectorAll<ElFalso>("[data-preset]");
  const grupos = () => raiz.querySelectorAll<ElFalso>("[data-grupo-preset]");
  const grupoAtivo = () =>
    grupos()
      .filter((g) => g.getAttribute("aria-pressed") === "true")
      .map((g) => g.dataset.grupoPreset);
  const grupo = (id: string) =>
    grupos().find((g) => g.dataset.grupoPreset === id)!;

  function disparar(
    el: ElFalso,
    tipo: string,
    extra: { key?: string } = {},
  ): EvFalso {
    const ev: EvFalso = {
      target: el,
      defaultPrevented: false,
      propagou: true,
      preventDefault() {
        this.defaultPrevented = true;
      },
      stopPropagation() {
        this.propagou = false;
      },
      ...extra,
    };
    let e: ElFalso | null = el;
    while (e) {
      for (const o of e.ouvintes) if (o.tipo === tipo) o.fn(ev);
      if (!ev.propagou) break;
      e = e.pai;
    }
    return ev;
  }

  return {
    raiz,
    ctrl,
    q,
    busca,
    faixa,
    chips,
    grupos,
    grupoAtivo,
    grupo,
    disparar,
    definirAtivo(id: string | null) {
      ativo = id;
    },
    digitar(texto: string) {
      busca().value = texto;
      disparar(busca(), "input");
    },
    clicar(el: ElFalso) {
      disparar(el, "click");
    },
    ids: () => chips().map((c) => c.dataset.preset),
    ativos: () =>
      chips()
        .filter((c) => c.getAttribute("aria-pressed") === "true")
        .map((c) => c.dataset.preset),
  };
}

// ---------------------------------------------------------------------------

describe("presets-mapa-ui: funções puras", () => {
  it("estado inicial é Todos sem busca", () => {
    expect(ESTADO_FILTRO_PRESETS_INICIAL).toEqual({
      grupo: "todos",
      busca: "",
    });
    expect(filtroPresetsAtivo(ESTADO_FILTRO_PRESETS_INICIAL)).toBe(false);
    expect(ROTULO_PRESETS_MAPA).toBe("Presets rápidos");
  });

  it("filtroPresetsAtivo detecta grupo ou busca", () => {
    expect(filtroPresetsAtivo(est("todos", ""))).toBe(false);
    expect(filtroPresetsAtivo(est("todos", "   "))).toBe(false);
    expect(filtroPresetsAtivo(est("cor", ""))).toBe(true);
    expect(filtroPresetsAtivo(est("todos", "flex"))).toBe(true);
  });

  it("presetsVisiveis delega para filtrarPresetsMapa", () => {
    for (const g of ["todos", ...GRUPOS] as FiltroGrupoPresetMapa[]) {
      expect(presetsVisiveis(est(g))).toEqual(filtrarPresetsMapa({ grupo: g }));
      expect(presetsVisiveis(est(g, "elétrico"))).toEqual(
        filtrarPresetsMapa({ grupo: g, busca: "elétrico" }),
      );
    }
  });

  it("contador vazio sem filtro", () => {
    expect(textoContadorPresets(est())).toBe("");
    expect(textoContadorPresets(est("todos", "  "))).toBe("");
  });

  it("contador 'N de 81' por grupo", () => {
    const c = contarPresetsPorGrupo();
    for (const g of GRUPOS) {
      expect(textoContadorPresets(est(g))).toBe(c[g] + " de 81");
    }
  });

  it("contador com busca", () => {
    const n = filtrarPresetsMapa({ busca: "eixos" }).length;
    expect(n).toBeGreaterThan(0);
    expect(textoContadorPresets(est("todos", "eixos"))).toBe(n + " de 81");
  });

  it("contador '0 de 81' sem resultados", () => {
    expect(textoContadorPresets(est("todos", "xyzxyz"))).toBe("0 de 81");
  });
});

describe("presets-mapa-ui: HTML", () => {
  it("renderiza rótulo, busca acessível e 81 chips sem filtro", () => {
    const h = htmlPresetsMapaUi();
    expect(h).toContain(
      '<span class="presets-mapa-rotulo">Presets rápidos</span>',
    );
    expect(h).toContain('type="search"');
    expect(h).toContain('placeholder="Filtrar presets…"');
    expect(h).toContain('aria-label="Filtrar presets rápidos do mapa"');
    expect(idsDe(h)).toEqual(PRESETS_MAPA.map((p) => p.id));
    expect(idsDe(h)).toHaveLength(81);
  });

  it("contador e botão de limpar busca ficam ocultos sem filtro", () => {
    const h = htmlCabecalhoPresets(est());
    expect(h).toMatch(
      /class="presets-mapa-contador" aria-live="polite" hidden>/,
    );
    expect(h).toMatch(/data-presets-busca-limpar[^>]* hidden>/);
  });

  it("contador aparece quando filtrado", () => {
    const h = htmlCabecalhoPresets(est("eixos"));
    expect(h).toContain(">5 de 81</span>");
    expect(h).not.toMatch(/presets-mapa-contador"[^>]* hidden/);
  });

  it("botão de limpar busca aparece com texto e o valor é preservado", () => {
    const h = htmlCabecalhoPresets(est("todos", "flex"));
    expect(h).toContain('value="flex"');
    expect(h).not.toMatch(/data-presets-busca-limpar[^>]* hidden/);
  });

  it("escapa a busca no valor e no estado vazio", () => {
    const h = htmlPresetsMapaUi(est("todos", '"><b>'));
    expect(h).not.toContain("<b>");
    expect(h).toContain("&quot;&gt;&lt;b&gt;");
  });

  it("grupos: Todos + 7 grupos com contagens", () => {
    const h = htmlGruposPresets(est());
    const c = contarPresetsPorGrupo();
    const ids = [...h.matchAll(/data-grupo-preset="([^"]+)"/g)].map(
      (m) => m[1],
    );
    expect(ids).toEqual(GRUPOS_PRESETS_MAPA.map((g) => g.id));
    for (const g of GRUPOS_PRESETS_MAPA) {
      expect(h).toContain(
        g.rotulo +
          ' <span class="presets-mapa-grupo-contagem">(' +
          c[g.id] +
          ")</span>",
      );
    }
    expect(h).toContain("(81)</span>");
  });

  it("grupos: exatamente um aria-pressed=true, o grupo ativo", () => {
    for (const g of ["todos", ...GRUPOS] as FiltroGrupoPresetMapa[]) {
      const h = htmlGruposPresets(est(g));
      expect(contar(h, /aria-pressed="true"/g)).toBe(1);
      expect(h).toContain('data-grupo-preset="' + g + '" aria-pressed="true"');
    }
  });

  it("faixa: filtra por grupo preservando data-preset", () => {
    for (const g of GRUPOS) {
      const ids = idsDe(htmlFaixaPresets(est(g)));
      expect(ids).toEqual(
        PRESETS_MAPA.filter((p) => p.grupo === g).map((p) => p.id),
      );
    }
  });

  it("faixa: busca sem acento acha rótulos com acento", () => {
    const comAcento = idsDe(htmlFaixaPresets(est("todos", "elétrico")));
    const semAcento = idsDe(htmlFaixaPresets(est("todos", "eletrico")));
    expect(semAcento).toEqual(comAcento);
    expect(semAcento.length).toBeGreaterThan(0);
  });

  it("faixa: busca ignora maiúsculas", () => {
    expect(idsDe(htmlFaixaPresets(est("todos", "DIESEL")))).toEqual(
      idsDe(htmlFaixaPresets(est("todos", "diesel"))),
    );
  });

  it("faixa: grupo + busca combinam", () => {
    const ids = idsDe(htmlFaixaPresets(est("combustivel", "gnv")));
    expect(ids).toEqual(
      filtrarPresetsMapa({ grupo: "combustivel", busca: "gnv" }).map(
        (p) => p.id,
      ),
    );
    expect(ids.length).toBeGreaterThan(0);
    for (const id of ids) {
      expect(PRESETS_MAPA.find((p) => p.id === id)?.grupo).toBe("combustivel");
    }
  });

  it("faixa: marca só o preset ativo com aria-pressed=true", () => {
    const alvo = PRESETS_MAPA[3]!.id;
    const h = htmlFaixaPresets(est(), alvo);
    expect(contar(h, /aria-pressed="true"/g)).toBe(1);
    expect(h).toContain('data-preset="' + alvo + '" aria-pressed="true"');
    expect(contar(h, /aria-pressed="false"/g)).toBe(80);
  });

  it("faixa: ativo fora do filtro não marca nenhum chip", () => {
    const geral = PRESETS_MAPA.find((p) => p.grupo === "geral")!;
    const h = htmlFaixaPresets(est("eixos"), geral.id);
    expect(contar(h, /aria-pressed="true"/g)).toBe(0);
  });

  it("faixa: estado vazio amigável com botão Limpar filtro", () => {
    const h = htmlFaixaPresets(est("todos", "xyzxyz"));
    expect(h).toContain("Nenhum preset encontrado");
    expect(h).toContain("xyzxyz");
    expect(h).toContain("data-presets-limpar-filtro");
    expect(h).toContain("Limpar filtro");
    expect(idsDe(h)).toEqual([]);
  });
});

describe("presets-mapa-ui: montarPresetsMapaUi", () => {
  it("monta cabeçalho, 8 grupos e 81 chips", () => {
    const m = montar();
    expect(m.q(".presets-mapa-rotulo").textContent).toBe("Presets rápidos");
    expect(m.grupos()).toHaveLength(8);
    expect(m.chips()).toHaveLength(81);
    expect(m.grupoAtivo()).toEqual(["todos"]);
    expect(m.q(".presets-mapa-contador").hidden).toBe(true);
    expect(m.q("[data-presets-busca-limpar]").hidden).toBe(true);
    expect(m.ctrl.estado()).toEqual({ grupo: "todos", busca: "" });
  });

  it("filtra por grupo ao clicar na pílula", () => {
    const m = montar();
    m.clicar(m.grupo("cor"));
    expect(m.grupoAtivo()).toEqual(["cor"]);
    expect(m.ids()).toEqual(
      PRESETS_MAPA.filter((p) => p.grupo === "cor").map((p) => p.id),
    );
    expect(m.q(".presets-mapa-contador").hidden).toBe(false);
    expect(m.q(".presets-mapa-contador").textContent).toBe(
      contarPresetsPorGrupo().cor + " de 81",
    );
    expect(m.ctrl.estado().grupo).toBe("cor");
  });

  it("troca de grupo mantém só um ativo; Todos restaura", () => {
    const m = montar();
    for (const g of GRUPOS) {
      m.clicar(m.grupo(g));
      expect(m.grupoAtivo()).toEqual([g]);
      expect(m.chips()).toHaveLength(contarPresetsPorGrupo()[g]);
    }
    m.clicar(m.grupo("todos"));
    expect(m.grupoAtivo()).toEqual(["todos"]);
    expect(m.chips()).toHaveLength(81);
    expect(m.q(".presets-mapa-contador").hidden).toBe(true);
  });

  it("clique num filho da pílula (contagem) também filtra", () => {
    const m = montar();
    const span = m
      .grupo("eixos")
      .querySelector<ElFalso>(".presets-mapa-grupo-contagem")!;
    m.clicar(span);
    expect(m.grupoAtivo()).toEqual(["eixos"]);
    expect(m.chips()).toHaveLength(5);
  });

  it("busca filtra os chips e mostra contador e botão limpar", () => {
    const m = montar();
    m.digitar("diesel");
    const esperado = filtrarPresetsMapa({ busca: "diesel" }).map((p) => p.id);
    expect(esperado.length).toBeGreaterThan(0);
    expect(m.ids()).toEqual(esperado);
    expect(m.q(".presets-mapa-contador").textContent).toBe(
      esperado.length + " de 81",
    );
    expect(m.q("[data-presets-busca-limpar]").hidden).toBe(false);
    expect(m.busca().value).toBe("diesel");
  });

  it("busca sem acento equivale à busca com acento", () => {
    const a = montar();
    a.digitar("potência");
    const b = montar();
    b.digitar("potencia");
    expect(b.ids()).toEqual(a.ids());
    expect(a.ids().length).toBeGreaterThan(0);
  });

  it("busca combina com o grupo selecionado", () => {
    const m = montar();
    m.clicar(m.grupo("combustivel"));
    m.digitar("gnv");
    expect(m.ids()).toEqual(
      filtrarPresetsMapa({ grupo: "combustivel", busca: "gnv" }).map(
        (p) => p.id,
      ),
    );
  });

  it("botão de limpar busca esvazia o texto e mantém o grupo", () => {
    const m = montar();
    m.clicar(m.grupo("cor"));
    m.digitar("azul");
    m.clicar(m.q("[data-presets-busca-limpar]"));
    expect(m.busca().value).toBe("");
    expect(m.ctrl.estado()).toEqual({ grupo: "cor", busca: "" });
    expect(m.chips()).toHaveLength(contarPresetsPorGrupo().cor);
    expect(m.q("[data-presets-busca-limpar]").hidden).toBe(true);
    expect(m.busca().focado).toBe(true);
  });

  it("Esc com texto limpa a busca e impede a propagação", () => {
    const m = montar();
    m.digitar("flex");
    const ev = m.disparar(m.busca(), "keydown", { key: "Escape" });
    expect(m.busca().value).toBe("");
    expect(m.chips()).toHaveLength(81);
    expect(ev.defaultPrevented).toBe(true);
    expect(ev.propagou).toBe(false);
  });

  it("Esc sem texto tira o foco da busca", () => {
    const m = montar();
    m.busca().focus();
    m.disparar(m.busca(), "keydown", { key: "Escape" });
    expect(m.busca().focado).toBe(false);
  });

  it("outras teclas na busca não alteram nada", () => {
    const m = montar();
    m.digitar("flex");
    const ev = m.disparar(m.busca(), "keydown", { key: "a" });
    expect(m.busca().value).toBe("flex");
    expect(ev.propagou).toBe(true);
  });

  it("estado vazio aparece quando nada casa", () => {
    const m = montar();
    m.digitar("xyzxyz");
    expect(m.chips()).toHaveLength(0);
    expect(m.q(".presets-mapa-vazio").textContent).toContain(
      "Nenhum preset encontrado",
    );
    expect(m.q(".presets-mapa-contador").textContent).toBe("0 de 81");
    expect(m.q("[data-presets-limpar-filtro]").textContent).toBe(
      "Limpar filtro",
    );
  });

  it("botão Limpar filtro do estado vazio volta a Todos sem busca", () => {
    const m = montar();
    m.clicar(m.grupo("eixos"));
    m.digitar("xyzxyz");
    m.clicar(m.q("[data-presets-limpar-filtro]"));
    expect(m.ctrl.estado()).toEqual({ grupo: "todos", busca: "" });
    expect(m.grupoAtivo()).toEqual(["todos"]);
    expect(m.busca().value).toBe("");
    expect(m.chips()).toHaveLength(81);
    expect(m.q(".presets-mapa-contador").hidden).toBe(true);
    expect(m.busca().focado).toBe(true);
  });

  it("sincroniza o preset ativo na montagem", () => {
    const alvo = PRESETS_MAPA[5]!.id;
    const m = montar(alvo);
    expect(m.ativos()).toEqual([alvo]);
  });

  it("mantém aria-pressed do ativo após filtrar e re-renderizar", () => {
    const alvo = PRESETS_MAPA.find((p) => p.grupo === "cor")!;
    const m = montar();
    m.definirAtivo(alvo.id);
    m.ctrl.sincronizarAtivo();
    m.clicar(m.grupo("cor"));
    expect(m.ativos()).toEqual([alvo.id]);
    m.digitar(alvo.rotulo);
    expect(m.ativos()).toEqual([alvo.id]);
  });

  it("sincronizarAtivo reflete a mudança do preset ativo", () => {
    const m = montar(PRESETS_MAPA[0]!.id);
    const novo = PRESETS_MAPA[10]!.id;
    m.definirAtivo(novo);
    m.ctrl.sincronizarAtivo();
    expect(m.ativos()).toEqual([novo]);
    m.definirAtivo(null);
    m.ctrl.sincronizarAtivo();
    expect(m.ativos()).toHaveLength(0);
  });

  it("chips mantêm data-preset e o clique chega à delegação da raiz", () => {
    const m = montar();
    const recebidos: string[] = [];
    // Simula o listener delegado de main.ts em #presets-mapa.
    m.raiz.addEventListener("click", (ev) => {
      const alvo = (ev as { target: ElFalso }).target;
      const btn = alvo.closest<ElFalso>("[data-preset]");
      if (btn?.dataset.preset) recebidos.push(btn.dataset.preset);
    });
    m.clicar(m.grupo("potencia"));
    const chip = m.chips()[2]!;
    m.clicar(chip);
    expect(recebidos).toEqual([chip.dataset.preset]);
    expect(PRESETS_MAPA.some((p) => p.id === recebidos[0])).toBe(true);
    // Clicar no chip não muda o filtro.
    expect(m.ctrl.estado().grupo).toBe("potencia");
  });

  it("cliques fora de controles não alteram o estado", () => {
    const m = montar();
    m.clicar(m.q(".presets-mapa-rotulo"));
    expect(m.ctrl.estado()).toEqual({ grupo: "todos", busca: "" });
  });
});
