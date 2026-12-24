import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CHAVE_FAVORITOS,
  EVENTO_FAVORITOS,
  alternarFavorito,
  limparFavoritos,
} from "./favoritos";
import {
  CHAVE_MINHA_CIDADE,
  EVENTO_MINHA_CIDADE,
  limparMinhaCidade,
  salvarMinhaCidade,
} from "./minha-cidade";
import {
  CLASSE_ESTRELA_FAVORITA,
  CLASSE_FAIXA_MINHA_CIDADE,
  CLASSE_LINHA_FAVORITA,
  CLASSE_LINHA_MINHA_CIDADE,
  classesLinhaDestaqueRanking,
  htmlBadgeDestaqueRanking,
  htmlFaixaMinhaCidadeRanking,
  lerContextoDestaqueRanking,
  ligarReatividadeDestaqueRanking,
  linhaMinhaCidadeNoUniverso,
} from "./ranking-destaque";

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

const CAMPINAS = {
  codigo: "3509502",
  nome: "Campinas",
  uf: "SP",
  posicao: 14,
};
const CURITIBA = {
  codigo: "4106902",
  nome: "Curitiba",
  uf: "PR",
  posicao: 8,
};
const SP = {
  codigo: "3550308",
  nome: "São Paulo",
  uf: "SP",
  posicao: 1,
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("lerContextoDestaqueRanking", () => {
  it("devolve null/vazio sem nada salvo (zero ruído)", () => {
    const a = armazem();
    expect(lerContextoDestaqueRanking(a)).toEqual({
      minhaCidade: null,
      favoritas: new Set(),
    });
  });

  it("lê Minha cidade e favoritos do mesmo armazém", () => {
    const a = armazem({
      [CHAVE_MINHA_CIDADE]: CAMPINAS.codigo,
      [CHAVE_FAVORITOS]: JSON.stringify([CURITIBA.codigo, SP.codigo]),
    });
    const ctx = lerContextoDestaqueRanking(a);
    expect(ctx.minhaCidade).toBe(CAMPINAS.codigo);
    expect([...ctx.favoritas].sort()).toEqual(
      [CURITIBA.codigo, SP.codigo].sort(),
    );
  });
});

describe("linhaMinhaCidadeNoUniverso / faixa", () => {
  it("só encontra quando o código está no universo filtrado", () => {
    const universo = [SP, CAMPINAS];
    expect(linhaMinhaCidadeNoUniverso(universo, CAMPINAS.codigo)).toEqual(
      CAMPINAS,
    );
    expect(linhaMinhaCidadeNoUniverso(universo, CURITIBA.codigo)).toBeNull();
    expect(linhaMinhaCidadeNoUniverso(universo, null)).toBeNull();
    expect(linhaMinhaCidadeNoUniverso(universo, "abc")).toBeNull();
  });

  it("faixa vazia sem linha; markup pt-BR com link, live e tabular pos", () => {
    expect(htmlFaixaMinhaCidadeRanking(null)).toBe("");
    const html = htmlFaixaMinhaCidadeRanking(CAMPINAS);
    expect(html).toContain(CLASSE_FAIXA_MINHA_CIDADE);
    expect(html).toContain("Sua cidade:");
    expect(html).toContain("Campinas (SP)");
    expect(html).toContain("#14");
    expect(html).toContain('href="#/municipio/');
    expect(html).toContain(CAMPINAS.codigo);
    expect(html).toContain("rm-destaque-faixa-pos");
    expect(html).toContain('role="status"');
    expect(html).toContain('aria-live="polite"');
  });
});

describe("classes e badges de linha", () => {
  it("destaca Minha cidade com prioridade sobre favorita", () => {
    const ctx = {
      minhaCidade: CAMPINAS.codigo,
      favoritas: new Set([CAMPINAS.codigo, CURITIBA.codigo]),
    };
    expect(classesLinhaDestaqueRanking(CAMPINAS.codigo, ctx)).toBe(
      CLASSE_LINHA_MINHA_CIDADE,
    );
    expect(classesLinhaDestaqueRanking(CURITIBA.codigo, ctx)).toBe(
      CLASSE_LINHA_FAVORITA,
    );
    expect(classesLinhaDestaqueRanking(SP.codigo, ctx)).toBe("");
  });

  it("badge Sua cidade ou estrela favorita; nada sem destaque", () => {
    const ctx = {
      minhaCidade: CAMPINAS.codigo,
      favoritas: new Set([CURITIBA.codigo]),
    };
    expect(htmlBadgeDestaqueRanking(CAMPINAS.codigo, ctx)).toContain(
      "Sua cidade",
    );
    expect(htmlBadgeDestaqueRanking(CURITIBA.codigo, ctx)).toContain(
      CLASSE_ESTRELA_FAVORITA,
    );
    expect(htmlBadgeDestaqueRanking(SP.codigo, ctx)).toBe("");
  });
});

describe("ligarReatividadeDestaqueRanking", () => {
  it("dispara em EVENTO_FAVORITOS, EVENTO_MINHA_CIDADE e storage", () => {
    const alvoEvento = new EventTarget();
    const alvoStorage = new EventTarget();
    const aoMudar = vi.fn();
    const off = ligarReatividadeDestaqueRanking(aoMudar, {
      alvoEvento,
      alvoStorage,
    });

    const storage = (key: string | null) =>
      Object.assign(new Event("storage"), { key }) as StorageEvent;

    alvoEvento.dispatchEvent(new Event(EVENTO_FAVORITOS));
    alvoEvento.dispatchEvent(new Event(EVENTO_MINHA_CIDADE));
    alvoStorage.dispatchEvent(storage(CHAVE_FAVORITOS));
    alvoStorage.dispatchEvent(storage(CHAVE_MINHA_CIDADE));
    alvoStorage.dispatchEvent(storage("qc-outra"));
    expect(aoMudar).toHaveBeenCalledTimes(4);

    off();
    alvoEvento.dispatchEvent(new Event(EVENTO_FAVORITOS));
    expect(aoMudar).toHaveBeenCalledTimes(4);
  });

  it("reflete salvar/limpar Minha cidade e favoritos no contexto", () => {
    const a = armazem();
    expect(lerContextoDestaqueRanking(a).minhaCidade).toBeNull();
    salvarMinhaCidade(CAMPINAS.codigo, a);
    expect(lerContextoDestaqueRanking(a).minhaCidade).toBe(CAMPINAS.codigo);
    limparMinhaCidade(a);
    expect(lerContextoDestaqueRanking(a).minhaCidade).toBeNull();

    alternarFavorito(CURITIBA.codigo, a, { nome: "Curitiba", uf: "PR" });
    expect(lerContextoDestaqueRanking(a).favoritas.has(CURITIBA.codigo)).toBe(
      true,
    );
    limparFavoritos(a);
    expect(lerContextoDestaqueRanking(a).favoritas.size).toBe(0);
  });
});

describe("CSS isolado e página", () => {
  it("ranking-destaque.css cobre contraste, reduced-motion, print e 360px", () => {
    const css = readFileSync(
      new URL("./ranking-destaque.css", import.meta.url),
      "utf8",
    );
    expect(css).toContain(".rm-destaque-faixa");
    expect(css).toContain("tabular-nums");
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("@media print");
    expect(css).toContain(':root[data-tema="escuro"]');
    expect(css).toMatch(/max-width:\s*420px/);
    expect(css).toContain("box-sizing: border-box");
  });

  it("módulo importa o CSS dedicado e a página usa os helpers", () => {
    const mod = readFileSync(
      new URL("./ranking-destaque.ts", import.meta.url),
      "utf8",
    );
    const pagina = readFileSync(
      new URL("./pagina-ranking-municipios.ts", import.meta.url),
      "utf8",
    );
    expect(mod).toContain('import "./ranking-destaque.css"');
    expect(mod).toContain('import "./ranking-territorio-moderno.css"');
    expect(mod).toContain('import "./ranking-estados-ux-moderno.css"');
    expect(pagina).toContain("htmlFaixaMinhaCidadeRanking");
    expect(pagina).toContain("ligarReatividadeDestaqueRanking");
    expect(pagina).toContain("classesLinhaDestaqueRanking");
    expect(pagina).not.toContain('import "../style.css"');
  });
});
