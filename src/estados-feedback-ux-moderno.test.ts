/**
 * CSS + comportamento observável dos estados de feedback global
 * (toast, skeleton, erro de rede) e filtros de Favoritas.
 * Arquivo isolado — não edita style.css / main.ts.
 */
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  MENSAGEM_ERRO_REDE,
  ROTULO_TENTAR_NOVAMENTE,
  markupErroRede,
} from "./erro-rede";
import {
  htmlControlesFavoritos,
  htmlLimparFiltrosFavoritosSeAtivo,
  temFiltrosFavoritosAtivos,
} from "./favoritos-filtros";
import {
  renderizarEstadoVazio,
  renderizarSkeletonLista,
  renderizarSkeletonPagina,
} from "./skeleton";
import {
  CLASSE_TOAST_FECHAR,
  ID_REGIAO_TOAST,
  ROTULO_FECHAR_TOAST,
  limparToast,
  mostrarToast,
  type DocToast,
} from "./toast";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

const css = ler("./estados-feedback-ux-moderno.css");
const toastSrc = ler("./toast.ts");
const skeletonSrc = ler("./skeleton.ts");
const erroSrc = ler("./erro-rede.ts");
const filtrosSrc = ler("./favoritos-filtros.ts");
const style = ler("./style.css");
const main = ler("./main.ts");

type NoFake = {
  id: string;
  className: string;
  textContent: string;
  attrs: Record<string, string>;
  filhos: NoFake[];
  listeners: Record<string, Array<(ev?: unknown) => void>>;
  setAttribute(nome: string, valor: string): void;
  getAttribute(nome: string): string | null;
  appendChild(no: NoFake): NoFake;
  replaceChildren(...nos: NoFake[]): void;
  addEventListener(tipo: string, fn: (ev?: unknown) => void): void;
};

function noFake(): NoFake {
  const no: NoFake = {
    id: "",
    className: "",
    textContent: "",
    attrs: {},
    filhos: [],
    listeners: {},
    setAttribute(nome, valor) {
      no.attrs[nome] = valor;
    },
    getAttribute(nome) {
      return no.attrs[nome] ?? null;
    },
    appendChild(filho) {
      no.filhos.push(filho);
      return filho;
    },
    replaceChildren(...nos) {
      no.filhos = [...nos];
      if (nos.length === 0) no.textContent = "";
    },
    addEventListener(tipo, fn) {
      (no.listeners[tipo] ??= []).push(fn);
    },
  };
  return no;
}

function docFake(): { doc: DocToast; nos: Map<string, NoFake> } {
  const nos = new Map<string, NoFake>();
  const doc: DocToast = {
    getElementById(id) {
      return (nos.get(id) as unknown as HTMLElement) ?? null;
    },
    createElement() {
      return noFake() as unknown as HTMLElement;
    },
    body: {
      appendChild(no) {
        const el = no as unknown as NoFake;
        if (el.id) nos.set(el.id, el);
        return no;
      },
    },
  };
  return { doc, nos };
}

describe("estados-feedback-ux-moderno.css (isolamento)", () => {
  it("é importado pelos quatro módulos e não por style.css / main.ts", () => {
    expect(toastSrc).toContain('import "./estados-feedback-ux-moderno.css"');
    expect(skeletonSrc).toContain('import "./estados-feedback-ux-moderno.css"');
    expect(erroSrc).toContain('import "./estados-feedback-ux-moderno.css"');
    expect(filtrosSrc).toContain('import "./estados-feedback-ux-moderno.css"');
    expect(
      toastSrc.indexOf('import "./estados-feedback-ux-moderno.css"'),
    ).toBeGreaterThan(toastSrc.indexOf('import "./feedback-ux-moderno.css"'));
    expect(
      skeletonSrc.indexOf('import "./estados-feedback-ux-moderno.css"'),
    ).toBeGreaterThan(
      skeletonSrc.indexOf('import "./feedback-ux-moderno.css"'),
    );
    expect(style).not.toContain("estados-feedback-ux-moderno");
    expect(main).not.toContain("estados-feedback-ux-moderno");
    expect(toastSrc).not.toContain('import "./style.css"');
    expect(skeletonSrc).not.toContain('import "./style.css"');
    expect(erroSrc).not.toContain('import "./style.css"');
    expect(filtrosSrc).not.toContain('import "./style.css"');
  });

  it("cobre toast, skeleton, erro, favoritos, escuro, 360px, motion e print", () => {
    expect(css).toContain(".qc-toast-regiao");
    expect(css).toContain(".qc-toast");
    expect(css).toContain(".qc-toast-fechar:focus-visible");
    expect(css).toContain("border-inline-start");
    expect(css).toContain(".esqueleto");
    expect(css).toContain("content-visibility: auto");
    expect(css).toContain("contain: layout style");
    expect(css).toContain(".erro-rede");
    expect(css).toContain(".erro-rede-marca");
    expect(css).toContain(".erro-rede-corpo");
    expect(css).toContain(".erro-rede-retry:focus-visible");
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toContain(".fav-controles");
    expect(css).toContain(".fav-busca-input");
    expect(css).toContain(".fav-limpar-filtros");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(/@media print[\s\S]*?\.qc-toast-regiao/);
    expect(css).toMatch(/@media print[\s\S]*?\.esqueleto/);
    expect(css).toMatch(/@media print[\s\S]*?\.erro-rede/);
    expect(css).toMatch(/@media print[\s\S]*?\.fav-controles/);
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("max-width: 100%");
  });
});

describe("toast: a11y e dismiss observáveis", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    limparToast();
    vi.useRealTimers();
  });

  it("erro usa alert/assertive; fechar limpa a região", () => {
    const { doc, nos } = docFake();
    mostrarToast("Falha de rede", doc, { tipo: "erro" });
    const regiao = nos.get(ID_REGIAO_TOAST)!;
    expect(regiao.getAttribute("role")).toBe("alert");
    expect(regiao.getAttribute("aria-live")).toBe("assertive");
    const fechar = regiao.filhos[0].filhos[2];
    expect(fechar.className).toBe(CLASSE_TOAST_FECHAR);
    expect(fechar.getAttribute("aria-label")).toBe(ROTULO_FECHAR_TOAST);
    fechar.listeners.click![0]!();
    expect(regiao.filhos).toHaveLength(0);
  });

  it("info/sucesso permanecem polite/status", () => {
    const { doc, nos } = docFake();
    mostrarToast("Ok", doc, { tipo: "sucesso" });
    const regiao = nos.get(ID_REGIAO_TOAST)!;
    expect(regiao.getAttribute("role")).toBe("status");
    expect(regiao.getAttribute("aria-live")).toBe("polite");
  });
});

describe("skeleton / estado vazio", () => {
  it("skeleton anuncia carregamento com role=status e aria-busy", () => {
    const html = renderizarSkeletonPagina({ kpis: 1, linhas: 2 });
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain("Carregando conteúdo");
    expect(renderizarSkeletonLista(3)).toContain("esqueleto--lista");
  });

  it("estado vazio expõe aria-live polite e ação acessível", () => {
    const html = renderizarEstadoVazio({
      titulo: "Nada salvo",
      texto: "Favorite um município.",
      acao: { rotulo: "Abrir mapa", href: "#/" },
    });
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
    expect(html).toContain("qc-estado-vazio-titulo");
    expect(html).toContain('href="#/"');
  });
});

describe("erro de rede", () => {
  it("marca visual + corpo + alert assertive + retry", () => {
    const html = markupErroRede({ detalhe: "HTTP 503" });
    expect(html).toContain('role="alert"');
    expect(html).toContain('aria-live="assertive"');
    expect(html).toContain('aria-atomic="true"');
    expect(html).toContain("erro-rede-marca");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("erro-rede-corpo");
    expect(html).toContain(MENSAGEM_ERRO_REDE);
    expect(html).toContain(ROTULO_TENTAR_NOVAMENTE);
    expect(html).toContain("data-erro-rede-retry");
    expect(html).toContain("HTTP 503");
  });
});

describe("filtros de favoritas", () => {
  it("controles com role=search, enterkeyhint e divulgação progressiva", () => {
    const html = htmlControlesFavoritos("fiat", "nome");
    expect(html).toContain('role="search"');
    expect(html).toContain('enterkeyhint="search"');
    expect(html).toContain("data-fav-controles");
    expect(html).toContain('aria-label="Buscar favoritos"');
    expect(html).toContain('aria-label="Ordenar favoritos"');
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');

    expect(temFiltrosFavoritosAtivos({ busca: "fiat" })).toBe(true);
    expect(htmlLimparFiltrosFavoritosSeAtivo({ busca: "fiat" })).toContain(
      "data-fav-limpar-filtros",
    );
    expect(htmlLimparFiltrosFavoritosSeAtivo({})).toBe("");
  });
});
