import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  badgeUfLiderConcentracao,
  badgesPegadaGeografica,
  formatarPctConcentracao,
} from "./exclusivos-raridade";
import {
  badgesHeroMm,
  filtrarCidadesMmComPosicaoOficial,
  filtrarCidadesMmEnriquecido,
  hashPesquisaMm,
  htmlAtalhoPesquisaMm,
  htmlBadgesHeroMm,
  htmlResumoConcentracaoMm,
  htmlSecaoPerfilLocalMm,
  opcoesRegiaoMm,
  opcoesSedePerfilMm,
  pctCidadeNoAlvo,
  ranquearCidadesMmComPosicaoOficial,
  resumoConcentracaoMm,
  resumoGeoDeCidadesMm,
  rotuloPctCidadeNoAlvo,
  sedePadraoPerfilMm,
  slugRegiaoDaUfMm,
  ufsDasCidadesMm,
} from "./mm-enriquecido";

const cidades = [
  { codigo: "3550308", nome: "São Paulo", uf: "SP", qtd: 70 },
  { codigo: "3304557", nome: "Rio de Janeiro", uf: "RJ", qtd: 20 },
  { codigo: "4106902", nome: "Curitiba", uf: "PR", qtd: 10 },
  { codigo: "4314902", nome: "Porto Alegre", uf: "RS", qtd: 5 },
];

describe("pctCidadeNoAlvo", () => {
  it("calcula participação no total da marca/modelo", () => {
    expect(pctCidadeNoAlvo(70, 100)).toBeCloseTo(0.7);
    expect(pctCidadeNoAlvo(0, 100)).toBe(0);
    expect(pctCidadeNoAlvo(10, 0)).toBeNull();
    expect(rotuloPctCidadeNoAlvo(70, 100)).toBe(formatarPctConcentracao(0.7));
  });
});

describe("filtrarCidadesMmEnriquecido", () => {
  it("filtra por busca, UF e região sem misturar critérios", () => {
    expect(filtrarCidadesMmEnriquecido(cidades, { busca: "paulo" })).toEqual([
      cidades[0],
    ]);
    expect(filtrarCidadesMmEnriquecido(cidades, { uf: "pr" })).toEqual([
      cidades[2],
    ]);
    expect(
      filtrarCidadesMmEnriquecido(cidades, { regiao: "sul" }).map((c) => c.uf),
    ).toEqual(["PR", "RS"]);
    expect(
      filtrarCidadesMmEnriquecido(cidades, {
        regiao: "sudeste",
        busca: "rio",
      }),
    ).toEqual([cidades[1]]);
    expect(filtrarCidadesMmEnriquecido(cidades, { regiao: "norte" })).toEqual(
      [],
    );
  });

  it("busca instantânea ignora acentos (São → sao)", () => {
    expect(
      filtrarCidadesMmEnriquecido(cidades, { busca: "sao paulo" }),
    ).toEqual([cidades[0]]);
    expect(filtrarCidadesMmEnriquecido(cidades, { busca: "curiti" })).toEqual([
      cidades[2],
    ]);
  });

  it("busca aceita cidade + UF com vírgula (Curitiba, PR)", () => {
    expect(
      filtrarCidadesMmEnriquecido(cidades, { busca: "Curitiba, PR" }),
    ).toEqual([cidades[2]]);
    expect(
      filtrarCidadesMmEnriquecido(cidades, { busca: "Curitiba, SP" }),
    ).toEqual([]);
    expect(
      filtrarCidadesMmEnriquecido(cidades, { busca: "sao paulo sp" }),
    ).toEqual([cidades[0]]);
  });

  it("ufsDasCidadesMm respeita a região", () => {
    expect(ufsDasCidadesMm(cidades)).toEqual(["PR", "RJ", "RS", "SP"]);
    expect(ufsDasCidadesMm(cidades, "sul")).toEqual(["PR", "RS"]);
    expect(opcoesRegiaoMm("sul")).toContain('value="sul" selected');
    expect(slugRegiaoDaUfMm("SP")).toBe("sudeste");
  });
});

describe("ranquearCidadesMmComPosicaoOficial + filtro", () => {
  it("atribui posição oficial por qtd e preserva ao filtrar (busca e UF do cartograma)", () => {
    const ranqueadas = ranquearCidadesMmComPosicaoOficial(cidades);
    expect(ranqueadas.map((c) => [c.nome, c.posicaoOficial])).toEqual([
      ["São Paulo", 1],
      ["Rio de Janeiro", 2],
      ["Curitiba", 3],
      ["Porto Alegre", 4],
    ]);

    const soBusca = filtrarCidadesMmComPosicaoOficial(ranqueadas, {
      busca: "porto",
    });
    expect(soBusca).toHaveLength(1);
    expect(soBusca[0]!.nome).toBe("Porto Alegre");
    expect(soBusca[0]!.posicaoOficial).toBe(4);

    // Integração com filtro de UF do cartograma (AND com a busca).
    const buscaEUf = filtrarCidadesMmComPosicaoOficial(ranqueadas, {
      busca: "paulo",
      uf: "SP",
    });
    expect(buscaEUf).toHaveLength(1);
    expect(buscaEUf[0]!.posicaoOficial).toBe(1);

    const ufErrada = filtrarCidadesMmComPosicaoOficial(ranqueadas, {
      busca: "paulo",
      uf: "RJ",
    });
    expect(ufErrada).toEqual([]);

    const soUfCartograma = filtrarCidadesMmComPosicaoOficial(ranqueadas, {
      uf: "PR",
    });
    expect(soUfCartograma.map((c) => c.posicaoOficial)).toEqual([3]);
  });
});

describe("badgesPegadaGeografica / hero", () => {
  it("inclui concentração na cidade e UF líder", () => {
    expect(
      badgesPegadaGeografica({
        qtdCidades: 3,
        qtdUfs: 2,
        liderNome: "São Paulo",
        liderUf: "SP",
        liderPct: 0.425,
      }),
    ).toEqual([
      "Em 3 cidades · 2 UFs",
      `Líder: São Paulo (SP) — ${formatarPctConcentracao(0.425)}`,
    ]);
    expect(
      badgeUfLiderConcentracao({
        nome: "São Paulo",
        uf: "SP",
        pct: 0.55,
      }),
    ).toBe(`UF líder: São Paulo (SP) — ${formatarPctConcentracao(0.55)}`);
  });

  it("monta badges de raridade + exclusivos com link", () => {
    const badges = badgesHeroMm({
      total: 1,
      qtdCidades: 1,
      qtdUfs: 1,
      cidadeLider: {
        nome: "Campinas",
        uf: "SP",
        pct: 1,
        codigo: "3509502",
      },
      ufLider: { nome: "São Paulo", uf: "SP", pct: 1 },
      exclusivos: {
        rotulo: "Carros exclusivos",
        href: "#/exclusivos",
      },
    });
    expect(badges.some((b) => b.rotulo === "Único no Brasil")).toBe(true);
    expect(badges.some((b) => b.rotulo.startsWith("Em 1 cidade"))).toBe(true);
    expect(badges.some((b) => b.rotulo.includes("Campinas"))).toBe(true);
    expect(badges.some((b) => b.rotulo.startsWith("UF líder:"))).toBe(true);
    const exc = badges.find((b) => b.rotulo === "Carros exclusivos");
    expect(exc?.href).toBe("#/exclusivos");
    const html = htmlBadgesHeroMm(badges);
    expect(html).toContain("exc-badge-raridade--unico");
    expect(html).toContain('href="#/exclusivos"');
  });
});

describe("hashPesquisaMm", () => {
  it("pré-filtra marca, modelo, com_modelo e local", () => {
    expect(hashPesquisaMm({ marcaSlug: "ferrari" })).toBe(
      "#/pesquisa?marca=ferrari",
    );
    expect(
      hashPesquisaMm({
        marcaSlug: "ferrari",
        modeloSlug: "488-gtb",
        comModelo: true,
        local: { tipo: "municipio", codigo: "3550308" },
      }),
    ).toBe(
      "#/pesquisa?local=municipio%3A3550308&marca=ferrari&modelo=488-gtb&com_modelo=1",
    );
    expect(
      hashPesquisaMm({
        marcaSlug: "ducati",
        local: { tipo: "uf", uf: "SP" },
      }),
    ).toBe("#/pesquisa?local=uf%3Asp&marca=ducati");
    expect(htmlAtalhoPesquisaMm("#/pesquisa?marca=porsche")).toContain(
      "Explorar na Pesquisa avançada",
    );
  });
});

describe("opcoesSedePerfilMm / seção HTML", () => {
  it("oferece cidade líder, UF líder e Top 10", () => {
    const top = Array.from({ length: 12 }, (_, i) => ({
      codigo: String(3500000 + i),
      nome: `Cidade ${i}`,
      uf: "SP",
      qtd: 100 - i,
    }));
    const opts = opcoesSedePerfilMm({
      cidadeLider: top[0]!,
      ufLider: { uf: "SP", nome: "São Paulo" },
      topCidades: top,
    });
    expect(opts[0]!.valor).toBe(top[0]!.codigo);
    expect(opts[0]!.rotulo).toContain("cidade líder");
    expect(opts[1]!.valor).toBe("uf:SP");
    // líder + UF + 9 outras (Top 10 sem repetir líder) = 11
    expect(opts.length).toBe(11);
    expect(sedePadraoPerfilMm({ cidadeLider: top[0]! })).toBe(top[0]!.codigo);

    const html = htmlSecaoPerfilLocalMm({
      sede: top[0]!.codigo,
      opcoes: opts.slice(0, 3),
      rotuloSede: "São Paulo, SP",
    });
    expect(html).toContain("Perfil oficial da frota na localidade sede");
    expect(html).toContain("não</strong> cruza");
    expect(html).toContain("dados oficiais da SENATRAN");
    expect(html).not.toContain("planilhas oficiais");
    expect(html).toContain("data-mm-perfil-slot");
    expect(html).toContain("data-mm-perfil-sede");
  });
});

describe("resumoGeoDeCidadesMm", () => {
  it("deriva líderes e contagens das cidades reais", () => {
    const r = resumoGeoDeCidadesMm(cidades, 105, (uf) =>
      uf === "SP" ? "São Paulo" : uf,
    );
    expect(r.qtdCidades).toBe(4);
    expect(r.qtdUfs).toBe(4);
    expect(r.cidadeLider?.codigo).toBe("3550308");
    expect(r.cidadeLider?.pct).toBeCloseTo(70 / 105);
    expect(r.ufLider?.uf).toBe("SP");
    expect(r.ufLider?.nome).toBe("São Paulo");
    expect(r.topCidades[0]!.codigo).toBe("3550308");
    expect(r.ufsOrd.map((u) => u.uf)).toEqual(["SP", "RJ", "PR", "RS"]);
  });
});

describe("resumoConcentracaoMm", () => {
  it("calcula % da cidade líder, % Top 3 UFs e contagens reais", () => {
    const conc = resumoConcentracaoMm(cidades, 105, (uf) =>
      uf === "SP" ? "São Paulo" : uf === "RJ" ? "Rio de Janeiro" : uf,
    );
    expect(conc.qtdCidades).toBe(4);
    expect(conc.qtdUfs).toBe(4);
    expect(conc.pctCidadeLider).toBeCloseTo(70 / 105);
    // Top 3 UFs: SP 70 + RJ 20 + PR 10 = 100 / 105
    expect(conc.pctTop3Ufs).toBeCloseTo(100 / 105);
    expect(conc.cidadeLider?.nome).toBe("São Paulo");
    expect(conc.top3Ufs.map((u) => u.uf)).toEqual(["SP", "RJ", "PR"]);
    expect(conc.top3Ufs[0]!.nome).toBe("São Paulo");

    const html = htmlResumoConcentracaoMm(conc, { rotuloAlvo: "modelo" });
    expect(html).toContain("Concentração geográfica");
    expect(html).toContain("data-mm-concentracao");
    expect(html).toContain("% na cidade líder");
    expect(html).toContain("Top 3 UFs");
    expect(html).toContain(formatarPctConcentracao(70 / 105));
    expect(html).toContain(formatarPctConcentracao(100 / 105));
    expect(html).toContain("(SP, RJ, PR)");
  });

  it("com uma única UF rotula % na UF líder e não inventa Top 3", () => {
    const uma = [{ codigo: "3550308", nome: "São Paulo", uf: "SP", qtd: 10 }];
    const conc = resumoConcentracaoMm(uma, 10);
    expect(conc.pctCidadeLider).toBe(1);
    expect(conc.pctTop3Ufs).toBe(1);
    expect(conc.top3Ufs).toHaveLength(1);
    const html = htmlResumoConcentracaoMm(conc);
    expect(html).toContain("% na UF líder");
    expect(html).not.toContain("Top 3");
  });

  it("lista vazia devolve percentuais zero sem inventar líder", () => {
    const conc = resumoConcentracaoMm([], 0);
    expect(conc.qtdCidades).toBe(0);
    expect(conc.qtdUfs).toBe(0);
    expect(conc.cidadeLider).toBeNull();
    expect(conc.top3Ufs).toEqual([]);
    expect(conc.pctCidadeLider).toBe(0);
    expect(conc.pctTop3Ufs).toBe(0);
    expect(htmlResumoConcentracaoMm(conc)).toBe("");
  });
});

describe("pagina-mm carrega perfil local sob demanda", () => {
  it("não importa exclusivos-perfil-local estaticamente", () => {
    const fonte = readFileSync(
      new URL("./pagina-mm.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).not.toMatch(
      /^import\s+.*from\s+"\.\/exclusivos-perfil-local"/m,
    );
    expect(fonte).toContain('import("./exclusivos-perfil-local")');
    expect(fonte).toContain("./mm-enriquecido");
    expect(fonte).toContain("htmlResumoConcentracaoMm");
    expect(fonte).toContain("ranquearCidadesMmComPosicaoOficial");
    expect(fonte).toContain("data-mm-cidades-limpar");
  });

  it("importa municipio-mm-moderno.css sem editar style.css/main.ts", () => {
    const fonte = readFileSync(
      new URL("./mm-enriquecido.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).toContain('import "./municipio-mm-moderno.css"');
    expect(
      readFileSync(new URL("./style.css", import.meta.url), "utf8"),
    ).not.toContain("municipio-mm-moderno");
    expect(
      readFileSync(new URL("./main.ts", import.meta.url), "utf8"),
    ).not.toContain("municipio-mm-moderno");
  });
});
