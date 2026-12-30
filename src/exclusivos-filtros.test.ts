import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  botaoLimparFiltrosExclusivos,
  chipsFiltrosAtivosExclusivosHtml,
  htmlSelectOrdemToolbarExclusivos,
  limparFiltrosExclusivosPreservandoAba,
  opcoesSelectOrdemExclusivos,
  ordemExclusivosDiferenteDoPadrao,
  rotuloOrdemExclusivosAtiva,
  temFiltrosListagemExclusivosAtivos,
} from "./exclusivos-filtros";
import {
  ESTADO_EXCLUSIVOS_PADRAO,
  ORDEM_EXCLUSIVOS_PADRAO,
  filtrarOrdenarExclusivos,
  hashExclusivosEstado,
  lerEstadoExclusivos,
  montarExclusivos,
  serializarOrdemExclusivos,
  sincronizarUrlExclusivos,
  tipoExclusivoDaCategoria,
  type EstadoExclusivos,
} from "./exclusivos";
import { decodificarIndice } from "./mm";
import type { IndiceMM } from "./mm";

const indice: IndiceMM = decodificarIndice(
  JSON.parse(
    readFileSync(new URL("../public/data/mm/indice.json", import.meta.url), {
      encoding: "utf8",
    }),
  ) as Parameters<typeof decodificarIndice>[0],
);

const css = readFileSync(
  new URL("./exclusivos-filtros.css", import.meta.url),
  "utf8",
);
const mod = readFileSync(
  new URL("./exclusivos-filtros.ts", import.meta.url),
  "utf8",
);
const pagina = readFileSync(
  new URL("./pagina-exclusivos.ts", import.meta.url),
  "utf8",
);

function estado(parcial: Partial<EstadoExclusivos> = {}): EstadoExclusivos {
  return {
    ...ESTADO_EXCLUSIVOS_PADRAO,
    ordem: { ...ORDEM_EXCLUSIVOS_PADRAO },
    ...parcial,
  };
}

describe("ordenação limpa na toolbar de #/exclusivos", () => {
  it("importa CSS isolado (não style.css) e coloca o select na toolbar", () => {
    expect(mod).toContain('import "./exclusivos-moderno.css"');
    expect(mod).toContain('import "./exclusivos-filtros.css"');
    expect(mod).toContain('import "./exclusivos-controles-moderno.css"');
    expect(mod).not.toContain('import "./style.css"');
    expect(pagina).toContain('from "./exclusivos-filtros"');
    expect(pagina).toContain("htmlSelectOrdemToolbarExclusivos");
    expect(pagina).not.toContain("exc-ordem-seletor");
    // Na função `controles`: busca → ordenação → Filtros → painel.
    const fn = pagina.indexOf("function controles(");
    expect(fn).toBeGreaterThan(-1);
    const bloco = pagina.slice(fn, fn + 2500);
    const busca = bloco.indexOf("exc-toolbar-busca");
    const select = bloco.indexOf("htmlSelectOrdemToolbarExclusivos");
    const filtros = bloco.indexOf("exc-filtros-toggle");
    const painel = bloco.indexOf("exc-filtros-painel");
    expect(busca).toBeGreaterThan(-1);
    expect(select).toBeGreaterThan(busca);
    expect(filtros).toBeGreaterThan(select);
    expect(painel).toBeGreaterThan(filtros);
    expect(bloco).not.toContain('id="exc-ordem"');
  });

  it("select compacto tem label, aria-label e opções reais (Padrão / Marca A–Z)", () => {
    const html = htmlSelectOrdemToolbarExclusivos(ORDEM_EXCLUSIVOS_PADRAO);
    expect(html).toContain("exc-ctrl-ordem");
    expect(html).toContain('for="exc-ordem"');
    expect(html).toContain('id="exc-ordem"');
    expect(html).toContain('aria-label="Ordenar marcas"');
    expect(html).toContain(">Ordenar</span>");
    expect(html).toContain(">Padrão</option>");
    expect(html).toContain(">Marca A–Z</option>");
    expect(html).toContain(">País A–Z</option>");
    expect(html).toContain(">Mais raros primeiro</option>");
    expect(
      opcoesSelectOrdemExclusivos({ coluna: "marca", crescente: true }),
    ).toContain('value="marca" selected');
  });

  it("serializa ?ordem= só quando ≠ padrão e lê de volta", () => {
    expect(serializarOrdemExclusivos(ORDEM_EXCLUSIVOS_PADRAO)).toEqual({});
    expect(
      serializarOrdemExclusivos({ coluna: "marca", crescente: true }),
    ).toEqual({ ordem: "nome" });
    expect(
      hashExclusivosEstado(
        estado({ ordem: { coluna: "pais", crescente: true } }),
      ),
    ).toBe("#/exclusivos?ordem=pais");
    expect(lerEstadoExclusivos("#/exclusivos?ordem=marca")).toMatchObject({
      ordem: { coluna: "marca", crescente: true },
    });
    expect(lerEstadoExclusivos("#/exclusivos?ordem=nome")).toMatchObject({
      ordem: { coluna: "marca", crescente: true },
    });
    expect(lerEstadoExclusivos("#/exclusivos")).toMatchObject({
      ordem: ORDEM_EXCLUSIVOS_PADRAO,
    });
  });

  it("ordenar por marca A–Z não mistura carros e motos", () => {
    const carros = montarExclusivos(indice, "todas");
    const motos = montarExclusivos(indice, "motos-exclusivas");
    const ordem = { coluna: "marca" as const, crescente: true };
    const filtro = {
      ordem,
      raras: false,
      busca: "",
      pais: "",
    };
    const ordCarros = filtrarOrdenarExclusivos(carros, filtro);
    const ordMotos = filtrarOrdenarExclusivos(motos, filtro);
    expect(
      ordCarros.marcas.every((m) => m.categoria !== "motos-exclusivas"),
    ).toBe(true);
    expect(
      ordMotos.marcas.every((m) => m.categoria === "motos-exclusivas"),
    ).toBe(true);
    expect(tipoExclusivoDaCategoria(ordCarros.categoria)).toBe("carros");
    expect(tipoExclusivoDaCategoria(ordMotos.categoria)).toBe("motos");
    const nomes = ordCarros.marcas.map((m) => m.nome);
    expect(nomes).toEqual(
      [...nomes].sort((a, b) => a.localeCompare(b, "pt-BR")),
    );
  });

  it("preserva aba (cat) ao sincronizar ordenação na URL", () => {
    const calls: string[] = [];
    const hash = sincronizarUrlExclusivos(
      estado({
        categoria: "motos-exclusivas",
        ordem: { coluna: "marca", crescente: true },
        busca: "ducati",
      }),
      {
        hashAtual: "#/exclusivos?cat=motos-exclusivas",
        replaceState: (_d, _u, url) => {
          calls.push(String(url));
        },
      },
    );
    expect(hash).toContain("cat=motos-exclusivas");
    expect(hash).toContain("ordem=nome");
    expect(hash).toContain("q=ducati");
    expect(hash).not.toContain("cat=superesportivos");
    expect(calls[0]).toBe(hash);
  });
});

describe("limpeza de filtros e chips em #/exclusivos", () => {
  it("detecta filtros ativos incluindo ordenação ≠ padrão", () => {
    expect(temFiltrosListagemExclusivosAtivos(estado())).toBe(false);
    expect(ordemExclusivosDiferenteDoPadrao(ORDEM_EXCLUSIVOS_PADRAO)).toBe(
      false,
    );
    expect(
      temFiltrosListagemExclusivosAtivos(estado({ busca: "ferrari" })),
    ).toBe(true);
    expect(temFiltrosListagemExclusivosAtivos(estado({ uf: "SP" }))).toBe(true);
    expect(
      temFiltrosListagemExclusivosAtivos(
        estado({ ordem: { coluna: "marca", crescente: true } }),
      ),
    ).toBe(true);
    expect(
      temFiltrosListagemExclusivosAtivos(
        estado({ categoria: "motos-exclusivas" }),
      ),
    ).toBe(false);
  });

  it("limpar preserva aba carros vs motos e zera busca/UF/ordem", () => {
    const limpoCarros = limparFiltrosExclusivosPreservandoAba(
      estado({
        categoria: "superesportivos",
        busca: "ferrari",
        uf: "SP",
        pais: "italia",
        ordem: { coluna: "marca", crescente: true },
        raras: true,
        comModelo: true,
      }),
    );
    expect(limpoCarros).toMatchObject({
      categoria: "superesportivos",
      busca: "",
      uf: "",
      pais: "",
      raras: false,
      comModelo: false,
      ordem: ORDEM_EXCLUSIVOS_PADRAO,
    });
    const limpoMotos = limparFiltrosExclusivosPreservandoAba(
      estado({
        categoria: "motos-exclusivas",
        busca: "ducati",
        ordem: { coluna: "pais", crescente: true },
      }),
    );
    expect(limpoMotos.categoria).toBe("motos-exclusivas");
    expect(limpoMotos.busca).toBe("");
    expect(limpoMotos.ordem).toEqual(ORDEM_EXCLUSIVOS_PADRAO);
    expect(tipoExclusivoDaCategoria(limpoMotos.categoria)).toBe("motos");
    expect(tipoExclusivoDaCategoria(limpoCarros.categoria)).toBe("carros");
  });

  it("chips + Limpar filtros só com filtros ativos; estado vazio limpo", () => {
    expect(
      chipsFiltrosAtivosExclusivosHtml(estado(), {
        nomeCidade: null,
        ufCidade: null,
        nomeRegiao: null,
      }),
    ).toBe("");
    const comBusca = chipsFiltrosAtivosExclusivosHtml(
      estado({ busca: "ferrari" }),
      { nomeCidade: null, ufCidade: null, nomeRegiao: null },
    );
    expect(comBusca).toContain("Filtros ativos");
    expect(comBusca).toContain("Busca:");
    expect(comBusca).toContain('data-exc-remover="busca"');
    expect(comBusca).toContain(">Limpar filtro</button>");
    const comOrdem = chipsFiltrosAtivosExclusivosHtml(
      estado({
        uf: "RJ",
        ordem: { coluna: "marca", crescente: true },
      }),
      { nomeCidade: null, ufCidade: null, nomeRegiao: null },
    );
    expect(comOrdem).toContain("Estado: RJ");
    expect(comOrdem).toContain("Ordem:");
    expect(comOrdem).toContain(
      rotuloOrdemExclusivosAtiva({
        coluna: "marca",
        crescente: true,
      }),
    );
    expect(comOrdem).toContain(">Limpar filtros</button>");
    expect(botaoLimparFiltrosExclusivos()).toContain("data-exc-limpar");
  });

  it("CSS cobre toolbar, contraste escuro, reduced-motion, 360px e print", () => {
    expect(css).toContain(".exc-toolbar-ordem");
    expect(css).toContain(".exc-toolbar-ordem-sel");
    expect(css).toContain("min-height: 44px");
    expect(css).toContain("font-variant-numeric: tabular-nums");
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("prefers-reduced-motion");
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toMatch(
      /@media print[\s\S]*\.exc-toolbar-ordem[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toMatch(
      /@media print[\s\S]*\.exc-chips-ativos[\s\S]*display:\s*none\s*!important/,
    );
    expect(css).toContain("@media (max-width: 40rem)");
  });
});
