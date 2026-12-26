import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { catalogoPadraoParser } from "./pesquisa-parser";
import {
  gerarSugestoesPesquisa,
  htmlListaSugestoesPesquisa,
  indiceAtivoSugestoesAposAtualizar,
  moverIndiceSugestaoPesquisa,
  partesSugestaoPesquisa,
  rotuloFiltrosParser,
  submitBuscaRapidaUsaSugestao,
} from "./pesquisa-sugestoes";

describe("gerarSugestoesPesquisa", () => {
  const cat = {
    ...catalogoPadraoParser(),
    municipios: new Map([
      ["4106902", ["curitiba", "curitiba pr"]],
      ["3550308", ["sao paulo", "sao paulo sp"]],
    ]),
  };

  const ctx = {
    tipos: [
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
      { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
    ],
    ufs: { SP: "São Paulo", PR: "Paraná", RJ: "Rio de Janeiro" },
    municipios: {
      "4106902": { nome: "Curitiba", uf: "PR" },
      "3550308": { nome: "São Paulo", uf: "SP" },
    },
    rotulosDim: {
      cor: { vermelha: "Vermelha", preta: "Preta" },
      combustivel: { eletrico: "Elétrico" },
    },
  };

  it("gera prévia Aplicar com filtros reconhecidos", () => {
    const s = gerarSugestoesPesquisa("vermelhos Curitiba", cat, ctx);
    expect(s.length).toBeGreaterThan(0);
    expect(s[0]!.tipo).toBe("aplicar");
    expect(s[0]!.rotulo).toMatch(/^Aplicar:/);
    expect(s[0]!.rotulo).toContain("Vermelha");
    expect(s[0]!.rotulo).toContain("Curitiba");
    expect(s[0]!.filtros.cor).toBe("vermelha");
    expect(s[0]!.filtros.local).toEqual({
      tipo: "municipio",
      valor: "4106902",
    });
  });

  it("sugere autocompletar cidade pelo prefixo", () => {
    const s = gerarSugestoesPesquisa("curi", cat, ctx);
    const cidade = s.find((x) => x.id === "mun:4106902");
    expect(cidade).toBeDefined();
    expect(cidade!.rotulo).toContain("Curitiba");
    expect(cidade!.filtros.local).toEqual({
      tipo: "municipio",
      valor: "4106902",
    });
  });

  it("sugere UF, região e marca", () => {
    const uf = gerarSugestoesPesquisa("parana", cat, ctx);
    expect(
      uf.some(
        (x) => x.filtros.local?.tipo === "uf" && x.filtros.local.valor === "PR",
      ),
    ).toBe(true);
    expect(
      gerarSugestoesPesquisa("sudes", cat, ctx).some(
        (x) => x.id === "reg:sudeste",
      ),
    ).toBe(true);
    expect(
      gerarSugestoesPesquisa("pors", cat, ctx).some(
        (x) => x.id === "marca:porsche",
      ),
    ).toBe(true);
  });

  it("sugere modelo Civic com marca honda", () => {
    // Prefixo incompleto → autocompletar modelo (não só "Aplicar").
    const s = gerarSugestoesPesquisa("civi", cat, ctx);
    const modelo = s.find((x) => x.id === "modelo:honda/civic");
    expect(modelo).toBeDefined();
    expect(modelo!.filtros.marca).toBe("honda");
    expect(modelo!.filtros.modelo).toBe("civic");
    expect(modelo!.rotulo).toMatch(/Civic/i);
  });

  it("prévia Aplicar inclui marca+modelo", () => {
    const s = gerarSugestoesPesquisa("Civic no Brasil", cat, ctx);
    expect(s[0]!.tipo).toBe("aplicar");
    expect(s[0]!.filtros.marca).toBe("honda");
    expect(s[0]!.filtros.modelo).toBe("civic");
    expect(s[0]!.rotulo).toMatch(/Honda Civic/i);
  });

  it("limita a no máximo 8 sugestões", () => {
    const s = gerarSugestoesPesquisa("a", cat, ctx, 8);
    expect(s.length).toBeLessThanOrEqual(8);
  });

  it("nunca sugere Sem modelo informado", () => {
    const marcas = new Map(cat.marcas);
    marcas.set("sem-modelo-informado", ["sem modelo informado"]);
    const comLixo = { ...cat, marcas };
    const s = gerarSugestoesPesquisa("sem modelo", comLixo, ctx);
    expect(s.every((x) => !/sem modelo informado/i.test(x.rotulo))).toBe(true);
    expect(s.every((x) => x.id !== "marca:sem-modelo-informado")).toBe(true);
  });

  it("com ?com_modelo=1 continua excluindo Sem modelo informado", () => {
    const marcas = new Map(cat.marcas);
    marcas.set("sem-modelo-informado", ["sem modelo informado"]);
    const modelos = new Map(cat.modelos);
    modelos.set("fiat/sem-modelo-informado", ["sem modelo informado"]);
    const comLixo = { ...cat, marcas, modelos };
    const s = gerarSugestoesPesquisa("sem modelo", comLixo, {
      ...ctx,
      comModelo: true,
    });
    expect(s.every((x) => !/sem modelo informado/i.test(x.rotulo))).toBe(true);
    expect(
      s.every(
        (x) =>
          x.id !== "marca:sem-modelo-informado" &&
          x.id !== "modelo:fiat/sem-modelo-informado",
      ),
    ).toBe(true);
  });

  it("rotuloFiltrosParser monta prévia legível", () => {
    expect(
      rotuloFiltrosParser(
        {
          resto: [],
          tipo: "AUTOMOVEL",
          cor: "vermelha",
          local: { tipo: "municipio", valor: "4106902" },
        },
        ctx,
      ),
    ).toBe("Automóvel · Cor: Vermelha · Curitiba (PR)");
  });

  it("rotuloFiltrosParser separa carros e motos exclusivos", () => {
    expect(
      rotuloFiltrosParser(
        {
          resto: [],
          exclusivos: "carros",
          local: { tipo: "municipio", valor: "4106902" },
        },
        ctx,
      ),
    ).toBe("Carros exclusivos · Curitiba (PR)");
    expect(
      rotuloFiltrosParser(
        {
          resto: [],
          exclusivos: "motos",
          local: { tipo: "uf", valor: "SC" },
        },
        ctx,
      ),
    ).toBe("Motos exclusivas · SC");
    expect(rotuloFiltrosParser({ resto: [], exclusivos: "carros" }, ctx)).toBe(
      "Carros exclusivos",
    );
    expect(rotuloFiltrosParser({ resto: [], exclusivos: "motos" }, ctx)).toBe(
      "Motos exclusivas",
    );
  });
});

describe("Enter/Buscar na busca rápida — sem pré-seleção automática", () => {
  const cat = {
    ...catalogoPadraoParser(),
    municipios: new Map([
      ["4106902", ["curitiba", "curitiba pr"]],
      ["3509502", ["campinas", "campinas sp"]],
    ]),
  };
  const ctx = {
    tipos: [
      { coluna: "AUTOMOVEL", rotulo: "Automóvel" },
      { coluna: "MOTOCICLETA", rotulo: "Motocicleta" },
      { coluna: "CAMINHAO", rotulo: "Caminhão" },
    ],
    ufs: { SP: "São Paulo", PR: "Paraná" },
    municipios: {
      "4106902": { nome: "Curitiba", uf: "PR" },
      "3509502": { nome: "Campinas", uf: "SP" },
    },
  };

  const frasesNl = [
    "cidades com mais motos por habitante",
    "comparar campinas e curitiba",
    "cidades com mais caminhões",
  ] as const;

  it("não pré-seleciona a 1ª sugestão ao atualizar o listbox", () => {
    expect(indiceAtivoSugestoesAposAtualizar(0)).toBe(-1);
    expect(indiceAtivoSugestoesAposAtualizar(3)).toBe(-1);
  });

  it("Enter/Buscar sem ↑/↓ usam o texto (não a prévia Aplicar)", () => {
    for (const q of frasesNl) {
      const s = gerarSugestoesPesquisa(q, cat, ctx);
      // Frases NL costumam gerar "Aplicar: …" parcial — o bug era interceptá-la.
      expect(s.length, q).toBeGreaterThan(0);
      expect(s[0]!.tipo, q).toBe("aplicar");
      const ativo = indiceAtivoSugestoesAposAtualizar(s.length);
      expect(ativo, q).toBe(-1);
      expect(submitBuscaRapidaUsaSugestao(true, ativo), q).toBe(false);
      expect(submitBuscaRapidaUsaSugestao(false, 0), q).toBe(false);
    }
  });

  it("↓ + Enter aplica a sugestão destacada explicitamente", () => {
    const s = gerarSugestoesPesquisa(
      "cidades com mais motos por habitante",
      cat,
      ctx,
    );
    expect(s.length).toBeGreaterThan(0);
    let ativo = indiceAtivoSugestoesAposAtualizar(s.length);
    expect(submitBuscaRapidaUsaSugestao(true, ativo)).toBe(false);
    ativo = moverIndiceSugestaoPesquisa(ativo, 1, s.length);
    expect(ativo).toBe(0);
    expect(submitBuscaRapidaUsaSugestao(true, ativo)).toBe(true);
    expect(s[ativo]!.tipo).toBe("aplicar");
  });

  it("moverIndiceSugestaoPesquisa: ↑ sem destaque vai à última opção", () => {
    expect(moverIndiceSugestaoPesquisa(-1, -1, 4)).toBe(3);
    expect(moverIndiceSugestaoPesquisa(0, -1, 4)).toBe(3);
    expect(moverIndiceSugestaoPesquisa(3, 1, 4)).toBe(0);
    expect(moverIndiceSugestaoPesquisa(-1, 1, 0)).toBe(-1);
  });

  it("html sem destaque: nenhuma opção aria-selected=true", () => {
    const html = htmlListaSugestoesPesquisa(
      [
        {
          id: "aplicar",
          tipo: "aplicar",
          rotulo: "Aplicar: Motocicleta",
          filtros: { resto: [], tipo: "motocicleta" },
        },
      ],
      indiceAtivoSugestoesAposAtualizar(1),
    );
    expect(html).toContain('aria-selected="false"');
    expect(html).not.toContain('aria-selected="true"');
    expect(html).not.toContain(" ativa");
  });
});

describe("htmlListaSugestoesPesquisa / partesSugestaoPesquisa", () => {
  it("separa tipo e rótulo para hierarquia visual", () => {
    expect(
      partesSugestaoPesquisa({
        id: "aplicar",
        tipo: "aplicar",
        rotulo: "Aplicar: Vermelha · Curitiba (PR)",
        filtros: { resto: [] },
      }),
    ).toEqual({ tipo: "Aplicar", rotulo: "Vermelha · Curitiba (PR)" });
    expect(
      partesSugestaoPesquisa({
        id: "mun:1",
        tipo: "completar",
        rotulo: "Cidade: Curitiba (PR)",
        filtros: { resto: [] },
        texto: "Curitiba",
      }),
    ).toEqual({ tipo: "Cidade", rotulo: "Curitiba (PR)" });
  });

  it("marca opção ativa com aria-selected e aria-label em português", () => {
    const html = htmlListaSugestoesPesquisa(
      [
        {
          id: "aplicar",
          tipo: "aplicar",
          rotulo: "Aplicar: Elétrico · SP",
          filtros: { resto: [] },
        },
        {
          id: "mun:4106902",
          tipo: "completar",
          rotulo: "Cidade: Curitiba (PR)",
          filtros: { resto: [] },
          texto: "Curitiba",
        },
      ],
      1,
    );
    expect(html).toContain('id="pq-sug-0"');
    expect(html).toContain('id="pq-sug-1"');
    expect(html).toContain('aria-selected="false"');
    expect(html).toContain('aria-selected="true"');
    expect(html).toContain("pq-sugestao pq-descoberta-sug ativa");
    expect(html).toContain('aria-label="Aplicar: Elétrico · SP"');
    expect(html).toContain('aria-label="Cidade: Curitiba (PR)"');
    expect(html).toContain('class="pq-sugestao-tipo"');
    expect(html).toContain(">Aplicar<");
    expect(html).toContain(">Cidade<");
  });

  it("importa CSS UX e descoberta modernos dedicados", () => {
    const fonte = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), "pesquisa-sugestoes.ts"),
      "utf8",
    );
    expect(fonte).toContain('import "./pesquisa-ux-moderno.css"');
    expect(fonte).toContain('import "./pesquisa-descoberta-moderno.css"');
    expect(fonte).toContain('import "./autocomplete-busca-moderno.css"');
    expect(fonte).toContain("htmlListaSugestoesPesquisa");
  });

  it("markup de descoberta marca tipo e classe pq-descoberta-sug", () => {
    const html = htmlListaSugestoesPesquisa(
      [
        {
          id: "aplicar",
          tipo: "aplicar",
          rotulo: "Aplicar: Elétrico · SP",
          filtros: { resto: [] },
        },
      ],
      0,
    );
    expect(html).toContain("pq-descoberta-sug");
    expect(html).toContain('data-pq-sug-tipo="aplicar"');
  });
});
