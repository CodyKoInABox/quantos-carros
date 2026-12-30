import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  ATTR_ME_SURPREENDA,
  CLASSE_ACAO_DESTAQUE,
  TITULO_ME_SURPREENDA,
  acoesCartaoModelosDestaques,
  acoesCartaoMunicipioDestaques,
  acoesCartaoRankingMunicipiosDestaques,
  coletarDestinosSurpresaDestaques,
  hrefCompararModelosDestaques,
  hrefCompararMunicipiosDestaques,
  hrefDueloModelosDestaques,
  hrefFichaMunicipioDestaques,
  htmlBotaoMeSurpreenda,
  linkAcaoComparar,
  linkAcaoDuelo,
  linkAcaoFicha,
  linkAcaoVerNoMapa,
  modelosInformadosParaAcao,
  separarExclusivosParaAcao,
  sortearMeSurpreenda,
  temDestinosMeSurpreenda,
} from "./destaques-acoes";
import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import { htmlBarraDescobertaDestaques } from "./destaques-descoberta";

function rngFixo(...vals: number[]): () => number {
  let i = 0;
  return () => {
    const v = vals[i] ?? vals[vals.length - 1] ?? 0;
    i += 1;
    return v;
  };
}

const SP = { codigo: "3550308", nome: "São Paulo" };
const RJ = { codigo: "3304557", nome: "Rio de Janeiro" };
const CWB = { codigo: "4106902", nome: "Curitiba" };

const gol = {
  marcaSlug: "volkswagen",
  modeloSlug: "gol",
  nome: "Volkswagen Gol",
};
const uno = {
  marcaSlug: "fiat",
  modeloSlug: "uno",
  nome: "Fiat Uno",
};
const semModelo = {
  marcaSlug: "fiat",
  modeloSlug: SLUG_SEM_MODELO_INFORMADO,
  nome: `Fiat ${NOME_SEM_MODELO_INFORMADO}`,
};
const ferrari = {
  marcaSlug: "ferrari",
  modeloSlug: "488",
  nome: "Ferrari 488",
  grupo: "carros" as const,
};
const ducati = {
  marcaSlug: "ducati",
  modeloSlug: "panigale",
  nome: "Ducati Panigale",
  grupo: "motos" as const,
};

describe("links de ação contextual", () => {
  it("gera Ficha e Ver no mapa para município", () => {
    expect(hrefFichaMunicipioDestaques(SP.codigo, SP.nome)).toBe(
      "#/municipio/3550308-sao-paulo",
    );
    const ficha = linkAcaoFicha(SP.codigo, SP.nome);
    expect(ficha).toContain(CLASSE_ACAO_DESTAQUE);
    expect(ficha).toContain(">Ficha</a>");
    expect(ficha).toContain("#/municipio/3550308-sao-paulo");

    const mapa = linkAcaoVerNoMapa(SP.codigo);
    expect(mapa).toContain(">Ver no mapa</a>");
    expect(mapa).toContain("municipio=3550308");
  });

  it("gera Comparar para pares/rankings de municípios", () => {
    expect(hrefCompararMunicipiosDestaques([SP.codigo])).toBeNull();
    expect(hrefCompararMunicipiosDestaques([SP.codigo, RJ.codigo])).toBe(
      "#/comparar?cidades=3550308,3304557",
    );
    expect(
      hrefCompararMunicipiosDestaques([SP.codigo, RJ.codigo, CWB.codigo]),
    ).toBe("#/comparar?cidades=3550308,3304557,4106902");

    const html = linkAcaoComparar([SP.codigo, RJ.codigo]);
    expect(html).toContain(">Comparar</a>");
    expect(html).toContain("#/comparar?cidades=3550308,3304557");
    expect(linkAcaoComparar([SP.codigo])).toBe("");
  });

  it("gera Duelo e Comparar de modelos sem Sem modelo informado", () => {
    expect(hrefDueloModelosDestaques([gol, semModelo, uno])).toBe(
      "#/comparar/modelos?itens=volkswagen/gol,fiat/uno",
    );
    expect(hrefCompararModelosDestaques([gol, uno, ferrari])).toBe(
      "#/comparar/modelos?itens=volkswagen/gol,fiat/uno,ferrari/488",
    );
    expect(hrefDueloModelosDestaques([gol, semModelo])).toBeNull();
    expect(linkAcaoDuelo([gol, uno])).toContain(">Duelo</a>");
    expect(linkAcaoDuelo([gol, semModelo])).toBe("");
  });
});

describe("ações dos cartões", () => {
  it("município: Ver no mapa + Ficha", () => {
    const acoes = acoesCartaoMunicipioDestaques(SP);
    expect(acoes).toHaveLength(2);
    expect(acoes[0]).toContain("Ver no mapa");
    expect(acoes[1]).toContain("Ficha");
  });

  it("ranking de municípios: Comparar com ≥ 2", () => {
    expect(acoesCartaoRankingMunicipiosDestaques([SP])).toEqual([]);
    const acoes = acoesCartaoRankingMunicipiosDestaques([SP, RJ, CWB]);
    expect(acoes).toHaveLength(1);
    expect(acoes[0]).toContain("Comparar");
    expect(acoes[0]).toContain("#/comparar?cidades=");
  });

  it("modelos: Comparar + Duelo, excluindo Sem modelo informado", () => {
    const acoes = acoesCartaoModelosDestaques([gol, semModelo, uno, ferrari]);
    expect(acoes.some((a) => a.includes(">Comparar</a>"))).toBe(true);
    expect(acoes.some((a) => a.includes(">Duelo</a>"))).toBe(true);
    for (const a of acoes) {
      expect(a).not.toContain(SLUG_SEM_MODELO_INFORMADO);
      expect(a).not.toContain(NOME_SEM_MODELO_INFORMADO);
    }
  });
});

describe("separação carros × motos e Sem modelo informado", () => {
  it("modelosInformadosParaAcao omite Sem modelo informado", () => {
    const limpos = modelosInformadosParaAcao([gol, semModelo, uno]);
    expect(limpos.map((m) => m.modeloSlug)).toEqual(["gol", "uno"]);
  });

  it("separarExclusivosParaAcao mantém grupos distintos", () => {
    const { carros, motos } = separarExclusivosParaAcao(
      [ferrari, semModelo],
      [ducati, { ...ferrari, grupo: "motos" }],
    );
    expect(carros.map((c) => c.modeloSlug)).toEqual(["488"]);
    expect(motos.map((m) => m.modeloSlug)).toEqual(["panigale"]);
    expect(carros.every((c) => c.grupo === "carros")).toBe(true);
    expect(motos.every((m) => m.grupo === "motos")).toBe(true);
  });
});

describe("Me surpreenda", () => {
  it("coleta destinos reais sem Sem modelo informado", () => {
    const destinos = coletarDestinosSurpresaDestaques({
      municipios: [SP, RJ],
      modelos: [gol, semModelo, uno],
      exclusivosCarros: [ferrari, semModelo],
      exclusivosMotos: [ducati],
    });
    expect(destinos.some((d) => d.tipo === "municipio")).toBe(true);
    expect(destinos.some((d) => d.tipo === "modelo")).toBe(true);
    expect(destinos.some((d) => d.tipo === "exclusivo")).toBe(true);
    for (const d of destinos) {
      expect(d.id).not.toContain(SLUG_SEM_MODELO_INFORMADO);
      expect(d.rotulo).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(d.href.startsWith("#/")).toBe(true);
    }
    const exclusivos = destinos.filter((d) => d.tipo === "exclusivo");
    expect(exclusivos.map((d) => d.id).sort()).toEqual([
      "ducati/panigale",
      "ferrari/488",
    ]);
  });

  it("sorteio determinístico e sem repetição imediata", () => {
    const destinos = coletarDestinosSurpresaDestaques({
      municipios: [SP, RJ, CWB],
    });
    expect(destinos.length).toBe(3);
    const a = sortearMeSurpreenda(destinos, undefined, rngFixo(0));
    expect(a?.id).toBe(SP.codigo);
    const b = sortearMeSurpreenda(destinos, a!.id, rngFixo(0));
    expect(b?.id).not.toBe(a!.id);
    for (let i = 0; i < 20; i++) {
      const s = sortearMeSurpreenda(destinos, SP.codigo, rngFixo(i / 20));
      expect(s?.id).not.toBe(SP.codigo);
    }
  });

  it("permite repetir o único destino e nunca sorteia Sem modelo informado", () => {
    const soUm = coletarDestinosSurpresaDestaques({ municipios: [SP] });
    expect(sortearMeSurpreenda(soUm, SP.codigo, rngFixo(0))?.id).toBe(
      SP.codigo,
    );

    const misturados = coletarDestinosSurpresaDestaques({
      modelos: [gol, semModelo, uno],
      exclusivosCarros: [ferrari, semModelo],
      exclusivosMotos: [ducati, { ...ferrari, grupo: "motos" }],
    });
    for (let i = 0; i < 30; i++) {
      const s = sortearMeSurpreenda(misturados, undefined, rngFixo(i / 30));
      expect(s).not.toBeNull();
      expect(s!.id).not.toContain(SLUG_SEM_MODELO_INFORMADO);
      expect(s!.rotulo).not.toContain(NOME_SEM_MODELO_INFORMADO);
    }
    const exclusivos = misturados.filter((d) => d.tipo === "exclusivo");
    expect(exclusivos.map((d) => d.id).sort()).toEqual([
      "ducati/panigale",
      "ferrari/488",
    ]);
    const grupos = exclusivos.map((d) =>
      d.tipo === "municipio" ? "municipio" : d.grupo,
    );
    expect(grupos).toContain("carros");
    expect(grupos).toContain("motos");
  });

  it("botão HTML acessível com data-attr e estado desabilitado", () => {
    const on = htmlBotaoMeSurpreenda(true);
    expect(on).toContain(ATTR_ME_SURPREENDA);
    expect(on).toContain("Me Surpreenda");
    expect(on).toContain(`aria-label="${TITULO_ME_SURPREENDA}"`);
    expect(on).toContain(`title="${TITULO_ME_SURPREENDA}"`);
    expect(on).not.toMatch(/\sdisabled/);

    const off = htmlBotaoMeSurpreenda(false);
    expect(off).toMatch(/\sdisabled/);
    expect(off).toContain('aria-disabled="true"');
    expect(temDestinosMeSurpreenda(0)).toBe(false);
    expect(temDestinosMeSurpreenda(1)).toBe(true);
  });

  it("barra Surpreenda-me inclui Me surpreenda no topo", () => {
    const html = htmlBarraDescobertaDestaques({
      temSurpresa: true,
      temCidade: true,
      temCarro: false,
      temMoto: false,
    });
    expect(html).toContain("Me Surpreenda");
    expect(html).toContain("data-dst-me-surpreenda");
    expect(html.indexOf("data-dst-me-surpreenda")).toBeLessThan(
      html.indexOf("data-dst-cidade-aleatoria"),
    );
  });
});

describe("página e CSS: integração das ações", () => {
  it("pagina-destaques usa o módulo de ações e Me surpreenda", () => {
    const pagina = readFileSync(
      resolve(__dirname, "pagina-destaques.ts"),
      "utf8",
    );
    expect(pagina).toContain('from "./destaques-acoes"');
    expect(pagina).toContain("acoesCartaoMunicipioDestaques");
    expect(pagina).toContain("acoesCartaoRankingMunicipiosDestaques");
    expect(pagina).toContain("acoesCartaoModelosDestaques");
    expect(pagina).toContain("htmlAcoesCartaoDestaques");
    expect(pagina).toContain("sortearMeSurpreenda");
    expect(pagina).toContain('"[data-dst-me-surpreenda]"');
  });

  it("CSS: alvos ≥ 44px, contraste e ocultação em @media print", () => {
    const css = readFileSync(resolve(__dirname, "style.css"), "utf8");
    const ui = readFileSync(
      resolve(__dirname, "destaques-favoritos-ui.css"),
      "utf8",
    );
    const moderno = readFileSync(
      resolve(__dirname, "destaques-favoritos-moderno.css"),
      "utf8",
    );
    const temasModerno = readFileSync(
      resolve(__dirname, "destaques-temas-moderno.css"),
      "utf8",
    );
    const fonteAcoes = readFileSync(
      resolve(__dirname, "destaques-acoes.ts"),
      "utf8",
    );
    expect(css).toMatch(/\.dst-acao-rapida[\s\S]*min-height:\s*44px/);
    expect(css).toMatch(/\.dst-descoberta-btn[\s\S]*min-height:\s*44px/);
    expect(css).toMatch(/\.dst-me-surpreenda/);
    const blocoPrint = css.split("@media print")[1] ?? "";
    expect(blocoPrint).toMatch(/\.dst-acoes/);
    expect(blocoPrint).toMatch(/\.dst-descoberta/);
    expect(blocoPrint).toMatch(/\.dst-me-surpreenda|data-dst-me-surpreenda/);
    expect(blocoPrint).toMatch(/\.dst-acao-rapida/);
    expect(ui).toContain(".df-painel");
    expect(ui).toContain(".df-descoberta");
    expect(ui).toMatch(/@media print[\s\S]*\.df-mais-acoes/);
    expect(moderno).toContain(".dst-cartao");
    expect(moderno).toContain("tabular-nums");
    expect(moderno).toMatch(/@media \(prefers-reduced-motion:\s*reduce\)/);
    expect(moderno).toMatch(/@media print[\s\S]*\.dst-temas/);
    expect(fonteAcoes).toContain('import "./destaques-temas-moderno.css"');
    expect(temasModerno).toContain(".dst-acoes-mais");
    expect(temasModerno).toMatch(/min-height:\s*44px/);
    expect(temasModerno).toMatch(/@media print[\s\S]*\.dst-acoes/);
  });
});
