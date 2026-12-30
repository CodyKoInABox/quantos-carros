import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import {
  GRADE_UF_CARTOGRAMA,
  NIVEIS_INTENSIDADE_UF,
  NOMES_UF,
  UFS_CARTOGRAMA,
  ariaLabelUfCartograma,
  formatarPctUfCartograma,
  formatarResumoUfCartograma,
  hrefEstadoUfCartograma,
  htmlAtalhoDuelarModelo,
  htmlCartogramaUf,
  htmlOpcoesFiltroUfCartograma,
  ligarCartogramaUf,
  maxTotaisUf,
  minTotaisUfPositivo,
  nivelIntensidadeUf,
  nomeUfCartograma,
  normalizarTotaisPorUf,
  pctUfNoTotal,
  totaisPorUfDeCidades,
} from "./mapa-uf-cartograma";

describe("GRADE_UF_CARTOGRAMA", () => {
  it("tem exatamente as 27 UFs sem duplicatas", () => {
    expect(GRADE_UF_CARTOGRAMA).toHaveLength(27);
    expect(UFS_CARTOGRAMA).toHaveLength(27);
    expect(new Set(UFS_CARTOGRAMA).size).toBe(27);
    expect(Object.keys(NOMES_UF).sort()).toEqual([...UFS_CARTOGRAMA].sort());
  });

  it("não sobrepõe coordenadas na grade", () => {
    const coords = GRADE_UF_CARTOGRAMA.map((c) => `${c.col},${c.row}`);
    expect(new Set(coords).size).toBe(27);
  });

  it("posiciona Norte no topo e Sul na base (RR/AP; PR/SC/RS)", () => {
    const porUf = Object.fromEntries(GRADE_UF_CARTOGRAMA.map((c) => [c.uf, c]));
    expect(porUf.RR!.row).toBeLessThan(porUf.RS!.row);
    expect(porUf.AP!.row).toBeLessThan(porUf.SC!.row);
    expect(porUf.AC!.col).toBeLessThan(porUf.RN!.col);
    expect(porUf.SP!.row).toBeLessThan(porUf.RS!.row);
    expect(porUf.MG!.col).toBeLessThanOrEqual(porUf.ES!.col);
  });
});

describe("nivelIntensidadeUf", () => {
  it("zera sem unidades e escala até o máximo", () => {
    expect(nivelIntensidadeUf(0, 100)).toBe(0);
    expect(nivelIntensidadeUf(10, 0)).toBe(0);
    expect(nivelIntensidadeUf(100, 100)).toBe(NIVEIS_INTENSIDADE_UF);
    expect(nivelIntensidadeUf(1, 100)).toBe(1);
    expect(nivelIntensidadeUf(50, 100)).toBeGreaterThanOrEqual(3);
    expect(nivelIntensidadeUf(50, 100)).toBeLessThanOrEqual(
      NIVEIS_INTENSIDADE_UF,
    );
  });

  it("normalizarTotaisPorUf ignora UFs inválidas e soma repetidas", () => {
    const m = normalizarTotaisPorUf({ sp: 10, XX: 5, RJ: 3, SP: 2 });
    expect(m.get("SP")).toBe(12);
    expect(m.get("RJ")).toBe(3);
    expect(m.has("XX")).toBe(false);
    expect(maxTotaisUf(m)).toBe(12);
  });
});

describe("formatação pt-BR", () => {
  it("formata % e resumo em português", () => {
    expect(pctUfNoTotal(25, 100)).toBeCloseTo(0.25);
    expect(formatarPctUfCartograma(25, 100)).toMatch(/25/);
    expect(formatarPctUfCartograma(25, 100)).toContain("%");
    const resumo = formatarResumoUfCartograma({
      uf: "SP",
      qtd: 1234,
      totalNacional: 2468,
    });
    expect(resumo).toContain("São Paulo");
    expect(resumo).toContain("SP");
    expect(resumo).toContain("1.234");
    expect(resumo).toMatch(/50[,.]0%/);
    expect(nomeUfCartograma("rj")).toBe("Rio de Janeiro");
  });

  it("participações minúsculas: zero real, < 0,1% e valores normais", () => {
    expect(formatarPctUfCartograma(0, 100_000_000)).toBe("0,0%");
    expect(formatarPctUfCartograma(1, 100_000_000)).toBe("< 0,1%");
    expect(formatarPctUfCartograma(1, 100_000_000)).not.toBe("0,0%");
    expect(formatarPctUfCartograma(99, 100_000_000)).toBe("< 0,1%");
    expect(formatarPctUfCartograma(100_000, 100_000_000)).toBe("0,1%");
    expect(formatarPctUfCartograma(25, 100)).toBe("25,0%");
  });

  it("aria-label descreve quantidade, % e toggle", () => {
    const a = ariaLabelUfCartograma({
      uf: "PR",
      qtd: 10,
      totalNacional: 100,
      selecionada: false,
    });
    expect(a).toContain("Paraná");
    expect(a).toContain("10");
    expect(a.toLowerCase()).toContain("filtrar");
    const vazia = ariaLabelUfCartograma({
      uf: "AC",
      qtd: 0,
      totalNacional: 100,
      selecionada: false,
    });
    expect(vazia.toLowerCase()).toContain("sem unidades");
    const pesquisa = ariaLabelUfCartograma({
      uf: "SP",
      qtd: 10,
      totalNacional: 100,
      selecionada: false,
      acaoFiltro: "Clique para filtrar a pesquisa neste estado.",
    });
    expect(pesquisa.toLowerCase()).toContain("pesquisa");
  });
});

describe("htmlCartogramaUf", () => {
  it("renderiza 27 botões com escala e legenda", () => {
    const html = htmlCartogramaUf({
      totais: { SP: 70, RJ: 20, PR: 10 },
      ufSelecionada: "SP",
      idPrefixo: "t",
    });
    expect(html).toContain("data-cartouf");
    expect(html.match(/data-cartouf-uf="/g)?.length).toBe(27);
    expect(html).toContain('data-cartouf-uf="SP"');
    expect(html).toContain("cartouf-uf--sel");
    expect(html).toContain('aria-current="true"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain("Todas as UFs");
    expect(html).toContain("Escala de intensidade");
    expect(html).toContain("cartouf-meta");
    expect(html).toContain("cartouf-legenda-barra");
    expect(html).toContain('data-cartouf-uf="AC"');
    expect(html).toMatch(/cartouf-uf--n[1-6]/);
    // UFs zeradas desabilitadas
    expect(html).toMatch(/data-cartouf-uf="AC"[^>]*disabled/);
    expect(html).not.toMatch(/data-cartouf-uf="SP"[^>]*disabled/);
    // Sigla + valor compacto + link para ficha do estado
    expect(html).toContain('class="cartouf-sigla"');
    expect(html).toContain('class="cartouf-valor"');
    expect(html).toContain('href="#/estado/SP"');
    expect(html).toContain("data-cartouf-ver-estado");
    expect(html).toContain("Ver SP");
    expect(html).toContain('data-cartouf-href="#/estado/SP"');
  });

  it("totaisPorUfDeCidades agrega qtd/total", () => {
    const m = totaisPorUfDeCidades([
      { uf: "SP", qtd: 5 },
      { uf: "sp", total: 3 },
      { uf: "RJ", qtd: 2 },
    ]);
    expect(m.get("SP")).toBe(8);
    expect(m.get("RJ")).toBe(2);
    expect(minTotaisUfPositivo(m)).toBe(2);
    expect(hrefEstadoUfCartograma("sp")).toBe("#/estado/SP");
    expect(hrefEstadoUfCartograma("XX")).toBe("#/brasil");
  });
});

/** DOM mínimo (sem jsdom) para exercitar ligarCartogramaUf. */
function montarDomCartouf(
  ufs: { uf: string; qtd: number; disabled?: boolean }[],
) {
  const clickFns = new Set<EventListener>();
  const attrs = new Map<string, string>([["data-cartouf-sel", ""]]);
  const status = { textContent: "" };
  const todas = { hidden: true };
  const verEstado = {
    hidden: true,
    href: "#/brasil",
    textContent: "Ver estado",
    setAttribute() {},
  };
  const botoes = ufs.map((u) => {
    const a = new Map<string, string>([
      ["data-cartouf-uf", u.uf],
      ["data-cartouf-qtd", String(u.qtd)],
      ["aria-pressed", "false"],
      ["aria-label", u.uf],
    ]);
    const classes = new Set<string>(["cartouf-uf"]);
    const btn = {
      disabled: Boolean(u.disabled || u.qtd <= 0),
      getAttribute(nome: string) {
        return a.get(nome) ?? null;
      },
      setAttribute(nome: string, valor: string) {
        a.set(nome, valor);
      },
      removeAttribute(nome: string) {
        a.delete(nome);
      },
      classList: {
        toggle(nome: string, on?: boolean) {
          if (on === true) classes.add(nome);
          else if (on === false) classes.delete(nome);
          else if (classes.has(nome)) classes.delete(nome);
          else classes.add(nome);
        },
        contains(nome: string) {
          return classes.has(nome);
        },
      },
      closest(sel: string) {
        if (sel === "[data-cartouf-uf]") return btn;
        if (sel === "[data-cartouf-todas]") return null;
        return null;
      },
    };
    return btn;
  });

  const root = {
    matches(sel: string) {
      return sel === "[data-cartouf]";
    },
    querySelector(sel: string) {
      if (sel === "[data-cartouf-status]") return status;
      if (sel === "[data-cartouf-todas]") return todas;
      if (sel === "[data-cartouf-ver-estado]") return verEstado;
      const m = /^\[data-cartouf-uf="([A-Z]{2})"\]$/.exec(sel);
      if (m)
        return (
          botoes.find((b) => b.getAttribute("data-cartouf-uf") === m[1]) ?? null
        );
      return null;
    },
    querySelectorAll(sel: string) {
      if (sel === "[data-cartouf-uf]") return botoes;
      return [];
    },
    setAttribute(nome: string, valor: string) {
      attrs.set(nome, valor);
    },
    getAttribute(nome: string) {
      return attrs.get(nome) ?? null;
    },
    addEventListener(tipo: string, fn: EventListener) {
      if (tipo === "click") clickFns.add(fn);
    },
    removeEventListener(tipo: string, fn: EventListener) {
      if (tipo === "click") clickFns.delete(fn);
    },
    contains() {
      return true;
    },
  };

  return {
    root: root as unknown as HTMLElement,
    botoes,
    attrs,
    todas,
    verEstado,
    status,
    disparar(alvo: { closest: (sel: string) => unknown }) {
      const ev = { target: alvo } as unknown as Event;
      for (const fn of [...clickFns]) fn(ev);
    },
  };
}

describe("ligarCartogramaUf", () => {
  it("filtra ao clicar e faz toggle na mesma UF", () => {
    const dom = montarDomCartouf([
      { uf: "SP", qtd: 10 },
      { uf: "RJ", qtd: 5 },
    ]);
    const onFiltro = vi.fn();
    const ctrl = ligarCartogramaUf(dom.root, { onFiltro });

    dom.disparar(dom.botoes[0]!);
    expect(onFiltro).toHaveBeenLastCalledWith("SP");
    expect(ctrl.ufSelecionada()).toBe("SP");
    expect(dom.attrs.get("data-cartouf-sel")).toBe("SP");
    expect(dom.todas.hidden).toBe(false);
    expect(dom.verEstado.hidden).toBe(false);
    expect(dom.verEstado.href).toBe("#/estado/SP");
    expect(dom.verEstado.textContent).toBe("Ver SP");
    expect(dom.botoes[0]!.getAttribute("aria-current")).toBe("true");
    expect(dom.botoes[0]!.getAttribute("aria-pressed")).toBe("true");
    expect(dom.botoes[1]!.getAttribute("aria-current")).toBeNull();

    dom.disparar(dom.botoes[0]!);
    expect(onFiltro).toHaveBeenLastCalledWith("");
    expect(ctrl.ufSelecionada()).toBe("");
    expect(dom.verEstado.hidden).toBe(true);
    expect(dom.botoes[0]!.getAttribute("aria-current")).toBeNull();
    expect(dom.botoes[0]!.getAttribute("aria-pressed")).toBe("false");

    dom.disparar(dom.botoes[1]!);
    expect(onFiltro).toHaveBeenLastCalledWith("RJ");
    expect(dom.verEstado.href).toBe("#/estado/RJ");

    const btnTodas = {
      closest(sel: string) {
        return sel === "[data-cartouf-todas]" ? btnTodas : null;
      },
    };
    dom.disparar(btnTodas);
    expect(onFiltro).toHaveBeenLastCalledWith("");

    onFiltro.mockClear();
    ctrl.setUf("SP", true);
    expect(ctrl.ufSelecionada()).toBe("SP");
    expect(onFiltro).not.toHaveBeenCalled();

    ctrl.destruir();
  });

  it("não dispara filtro em UF sem unidades", () => {
    const dom = montarDomCartouf([
      { uf: "SP", qtd: 1 },
      { uf: "AC", qtd: 0, disabled: true },
    ]);
    const onFiltro = vi.fn();
    ligarCartogramaUf(dom.root, { onFiltro });
    expect(dom.botoes[1]!.disabled).toBe(true);
    dom.disparar(dom.botoes[1]!);
    expect(onFiltro).not.toHaveBeenCalled();
  });
});

describe("htmlAtalhoDuelarModelo", () => {
  it("gera link de duelo e nunca sugere Sem modelo informado", () => {
    const ok = htmlAtalhoDuelarModelo({
      marcaSlug: "ferrari",
      modeloSlug: "488-gtb",
    });
    expect(ok).toContain("Duelar com outro modelo");
    expect(ok).toContain("#/comparar/modelos?itens=ferrari/488-gtb");
    expect(ok.toLowerCase()).not.toContain("sem modelo informado");
    expect(ok.toLowerCase()).not.toContain("sem-modelo-informado");

    expect(
      htmlAtalhoDuelarModelo({
        marcaSlug: "fiat",
        modeloSlug: "sem-modelo-informado",
      }),
    ).toBe("");
    expect(
      htmlAtalhoDuelarModelo({
        marcaSlug: "fiat",
        modeloSlug: "uno",
        modeloNome: "Sem modelo informado",
      }),
    ).toBe("");
  });
});

describe("htmlOpcoesFiltroUfCartograma", () => {
  it("lista Todas as UFs e estados com unidades", () => {
    const totais = totaisPorUfDeCidades([
      { uf: "SP", qtd: 1 },
      { uf: "RJ", qtd: 2 },
    ]);
    const html = htmlOpcoesFiltroUfCartograma({
      totais,
      selecionada: "RJ",
    });
    expect(html).toContain('value="">Todas as UFs');
    expect(html).toContain('value="RJ" selected');
    expect(html).toContain('value="SP"');
    expect(html).not.toContain('value="AC"');
  });
});

describe("integração com painéis (fonte)", () => {
  it("exclusivos, marca/modelo e pesquisa reutilizam o cartograma", () => {
    const painel = readFileSync(
      new URL("./exclusivos-painel.ts", import.meta.url),
      "utf8",
    );
    const mm = readFileSync(new URL("./pagina-mm.ts", import.meta.url), "utf8");
    const exc = readFileSync(
      new URL("./pagina-exclusivos.ts", import.meta.url),
      "utf8",
    );
    const pq = readFileSync(
      new URL("./pagina-pesquisa.ts", import.meta.url),
      "utf8",
    );
    expect(painel).toContain("htmlCartogramaUf");
    expect(painel).toContain("htmlAtalhoDuelarModelo");
    expect(painel).toContain("filtroUf");
    expect(mm).toContain("htmlCartogramaUf");
    expect(mm).toContain("ligarCartogramaUf");
    expect(mm).toContain("htmlAtalhoDuelarMaisAcoesMm");
    expect(mm).toContain("secaoCartogramaMm");
    expect(mm).toContain("ufsParaCartograma");
    expect(exc).toContain("ligarCartogramaUf");
    expect(exc).toContain("data-exc-det-uf");
    expect(pq).toContain("htmlCartogramaUf");
    expect(pq).toContain("ligarCartogramaUf");
    expect(pq).toContain("totaisUfCartogramaPesquisa");
    expect(pq).toContain("data-pq-cartouf-secao");
    expect(pq).toContain("ligarCartogramaPesquisa");
  });
});

describe("cartograma no stylesheet isolado (toque + a11y)", () => {
  const css = () =>
    readFileSync(new URL("./cartograma-ui.css", import.meta.url), "utf8");

  it("células UF e atalho Duelar têm alvo ≥44px", () => {
    const texto = css();
    expect(texto).toMatch(/\.cartouf-uf\s*\{[^}]*min-height:\s*(?:44|48)px/s);
    expect(texto).toMatch(
      /\.municipio-comparar \.cartouf-duelo\s*\{[^}]*min-height:\s*44px/s,
    );
    expect(texto).not.toMatch(
      /\.municipio-comparar \.cartouf-duelo\s*\{[^}]*min-height:\s*36px/s,
    );
  });

  it("respeita reduced-motion, impressão e contraste automático", () => {
    const texto = css();
    expect(texto).toContain("prefers-reduced-motion");
    expect(texto).toContain("@media print");
    expect(texto).toContain("contrast-color");
    expect(texto).toContain("tabular-nums");
    expect(texto).toContain("cartouf-legenda-barra");
    expect(texto).toMatch(/max-width:\s*430px/);
  });

  it("mapa-uf-cartograma importa o CSS isolado, o moderno e uf-blocos", () => {
    const src = readFileSync(
      new URL("./mapa-uf-cartograma.ts", import.meta.url),
      "utf8",
    );
    expect(src).toContain('import "./cartograma-ui.css"');
    expect(src).toContain('import "./cartograma-moderno.css"');
    expect(src).toContain('import "./uf-blocos-moderno.css"');
  });
});
