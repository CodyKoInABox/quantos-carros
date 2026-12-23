import { describe, expect, it } from "vitest";
import {
  botaoMunicipioAleatorio,
  codigoExcluirSorteioMapa,
  sortearMunicipioAleatorio,
  temMunicipiosParaSortear,
} from "./municipio-aleatorio";
import { agregarLugar } from "./regiao-estado";
import type { Dados } from "./dados";

describe("codigoExcluirSorteioMapa", () => {
  it("prioriza o município do painel aberto", () => {
    expect(
      codigoExcluirSorteioMapa({
        codigoInfo: "3550308",
        infoVisivel: true,
        focoMunicipio: "3304557",
      }),
    ).toBe("3550308");
  });

  it("usa o município em foco quando o painel está fechado", () => {
    expect(
      codigoExcluirSorteioMapa({
        codigoInfo: "3550308",
        infoVisivel: false,
        focoMunicipio: "3304557",
      }),
    ).toBe("3304557");
    expect(
      codigoExcluirSorteioMapa({
        codigoInfo: null,
        infoVisivel: false,
        focoMunicipio: "1100015",
      }),
    ).toBe("1100015");
  });

  it("não exclui ninguém sem painel nem foco em município", () => {
    expect(
      codigoExcluirSorteioMapa({
        codigoInfo: null,
        infoVisivel: false,
        focoMunicipio: null,
      }),
    ).toBeUndefined();
    expect(
      codigoExcluirSorteioMapa({
        codigoInfo: "3550308",
        infoVisivel: false,
        focoMunicipio: null,
      }),
    ).toBeUndefined();
  });
});

describe("sorteio no mapa (seleção)", () => {
  it("não repete o município selecionado quando há alternativas", () => {
    const mun = [
      { codigo: "1100015", nome: "A" },
      { codigo: "3550308", nome: "B" },
      { codigo: "3304557", nome: "C" },
    ];
    const excluir = codigoExcluirSorteioMapa({
      codigoInfo: "3550308",
      infoVisivel: true,
      focoMunicipio: null,
    });
    for (let i = 0; i < 30; i++) {
      const sorteado = sortearMunicipioAleatorio(mun, excluir);
      expect(sorteado?.codigo).not.toBe("3550308");
    }
  });
});

describe("sortearMunicipioAleatorio", () => {
  const lista = (
    codigos: readonly string[],
  ): readonly { codigo: string; nome: string }[] =>
    codigos.map((codigo) => ({ codigo, nome: codigo }));

  it("retorna null para lista vazia", () => {
    expect(sortearMunicipioAleatorio([])).toBeNull();
    expect(sortearMunicipioAleatorio([], "3550308")).toBeNull();
  });

  it("devolve o único município quando não há exclusão", () => {
    expect(sortearMunicipioAleatorio(lista(["3550308"]))?.codigo).toBe(
      "3550308",
    );
    expect(
      sortearMunicipioAleatorio(lista(["3550308"]), "1100015")?.codigo,
    ).toBe("3550308");
  });

  it("permite repetir o único município quando ele é o excluído", () => {
    expect(
      sortearMunicipioAleatorio(lista(["3550308"]), "3550308")?.codigo,
    ).toBe("3550308");
  });

  it("exclui excluirCodigo entre várias opções (sem repetição consecutiva)", () => {
    const mun = lista(["1100015", "3550308", "3304557"]);
    for (let i = 0; i < 40; i++) {
      const sorteado = sortearMunicipioAleatorio(mun, "3550308");
      expect(sorteado?.codigo).not.toBe("3550308");
      expect(["1100015", "3304557"]).toContain(sorteado?.codigo);
    }
  });

  it("é determinístico com aleatorio customizado e clampeia >= 1", () => {
    const mun = lista(["a", "b", "c"]);
    expect(sortearMunicipioAleatorio(mun, undefined, () => 0)?.codigo).toBe(
      "a",
    );
    expect(sortearMunicipioAleatorio(mun, undefined, () => 0.5)?.codigo).toBe(
      "b",
    );
    expect(
      sortearMunicipioAleatorio(mun, undefined, () => 0.9999)?.codigo,
    ).toBe("c");
    expect(sortearMunicipioAleatorio(mun, undefined, () => 1)?.codigo).toBe(
      "c",
    );
    expect(sortearMunicipioAleatorio(mun, undefined, () => 2)?.codigo).toBe(
      "c",
    );
    expect(sortearMunicipioAleatorio(mun, undefined, () => -0.5)?.codigo).toBe(
      "a",
    );
  });
});

describe("temMunicipiosParaSortear / botaoMunicipioAleatorio", () => {
  it("só libera o atalho com pelo menos 2 municípios", () => {
    expect(temMunicipiosParaSortear(0)).toBe(false);
    expect(temMunicipiosParaSortear(1)).toBe(false);
    expect(temMunicipiosParaSortear(2)).toBe(true);
    expect(temMunicipiosParaSortear(27)).toBe(true);
    expect(temMunicipiosParaSortear(Number.NaN)).toBe(false);
  });

  it("omite o botão no Distrito Federal (1 município)", () => {
    const dadosDf = {
      municipios: {
        "5300108": { nome: "Brasília", uf: "DF", populacao: 1000 },
      },
      frota: {
        mes: "2026-10",
        colunas: ["TOTAL"],
        municipios: { "5300108": [100] },
      },
    } as unknown as Dados;
    const df = agregarLugar(dadosDf, ["DF"]);
    expect(df.municipios).toBe(1);
    expect(temMunicipiosParaSortear(df.municipios)).toBe(false);
    expect(
      botaoMunicipioAleatorio(df.municipios, "data-lug-municipio-aleatorio"),
    ).toBe("");
  });

  it("mostra o botão em estado/região/Brasil com 2+ municípios", () => {
    const dados = {
      municipios: {
        "3550308": { nome: "São Paulo", uf: "SP", populacao: 1000 },
        "3509502": { nome: "Campinas", uf: "SP", populacao: 500 },
        "3304557": { nome: "Rio de Janeiro", uf: "RJ", populacao: 800 },
      },
      frota: {
        mes: "2026-10",
        colunas: ["TOTAL"],
        municipios: {
          "3550308": [800],
          "3509502": [300],
          "3304557": [600],
        },
      },
    } as unknown as Dados;
    const sp = agregarLugar(dados, ["SP"]);
    const sudeste = agregarLugar(dados, ["SP", "RJ"]);
    const brasil = agregarLugar(dados, null);
    expect(sp.municipios).toBe(2);
    expect(sudeste.municipios).toBe(3);
    expect(brasil.municipios).toBe(3);

    const htmlSp = botaoMunicipioAleatorio(
      sp.municipios,
      "data-lug-municipio-aleatorio",
      "Abrir um município aleatório deste estado",
    );
    expect(htmlSp).toContain('type="button"');
    expect(htmlSp).toContain("copiar-link");
    expect(htmlSp).toContain("descoberta-aleatoria");
    expect(htmlSp).toContain("descoberta-aleatoria-icone");
    expect(htmlSp).toContain("<svg");
    expect(htmlSp).toContain('aria-hidden="true"');
    expect(htmlSp).toContain("<span>Município aleatório</span>");
    expect(htmlSp).toContain("data-lug-municipio-aleatorio");
    expect(htmlSp).toContain(
      'title="Abrir um município aleatório deste estado"',
    );
    expect(htmlSp).toContain(
      'aria-label="Abrir um município aleatório deste estado"',
    );

    expect(
      botaoMunicipioAleatorio(
        sudeste.municipios,
        "data-lug-municipio-aleatorio",
      ),
    ).toContain("data-lug-municipio-aleatorio");
    expect(
      botaoMunicipioAleatorio(
        brasil.municipios,
        "data-br-municipio-aleatorio",
        'Abrir um município aleatório do Brasil <&">',
      ),
    ).toContain(
      'title="Abrir um município aleatório do Brasil &lt;&amp;&quot;&gt;"',
    );
  });

  it("ignora dataAttr inválido", () => {
    expect(botaoMunicipioAleatorio(5, "onclick=alert(1)")).toBe("");
    expect(botaoMunicipioAleatorio(5, "data-ok data-outro")).toBe("");
    expect(botaoMunicipioAleatorio(5, "")).toBe("");
  });

  it("sorteia dentro do recorte do estado/região", () => {
    const munSp = [
      { codigo: "3550308", nome: "São Paulo" },
      { codigo: "3509502", nome: "Campinas" },
    ];
    for (let i = 0; i < 20; i++) {
      const s = sortearMunicipioAleatorio(munSp);
      expect(["3550308", "3509502"]).toContain(s?.codigo);
    }
  });
});
