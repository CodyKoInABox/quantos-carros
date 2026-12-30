import { describe, expect, it } from "vitest";
import {
  CHIPS_GRANDE_REGIAO,
  filtrarLinhasRankingRapido,
  filtroRankingRapidoAtivo,
  htmlCampoBuscaRanking,
  htmlChipsGrandeRegiao,
  htmlContagemFiltroRanking,
  htmlVazioFiltroRanking,
  normalizarSlugGrandeRegiao,
  slugRegiaoDaUf,
  textoMostrandoFiltroRanking,
  ufsDaGrandeRegiao,
} from "./ranking-filtro";

interface LinhaFake {
  uf: string;
  nome: string;
  posicao: number;
  codigo?: string;
}

const LINHAS: LinhaFake[] = [
  { uf: "SP", nome: "São Paulo", posicao: 1, codigo: "3550308" },
  { uf: "MG", nome: "Belo Horizonte", posicao: 2, codigo: "3106200" },
  { uf: "RJ", nome: "Rio de Janeiro", posicao: 3, codigo: "3304557" },
  { uf: "BA", nome: "Salvador", posicao: 4, codigo: "2927408" },
  { uf: "PR", nome: "Curitiba", posicao: 5, codigo: "4106902" },
  { uf: "RS", nome: "Porto Alegre", posicao: 6, codigo: "4314902" },
  { uf: "SC", nome: "Florianópolis", posicao: 7, codigo: "4205407" },
  { uf: "GO", nome: "Goiânia", posicao: 8, codigo: "5208707" },
  { uf: "CE", nome: "Fortaleza", posicao: 9, codigo: "2304400" },
  { uf: "AM", nome: "Manaus", posicao: 10, codigo: "1302603" },
  { uf: "SP", nome: "Campinas", posicao: 11, codigo: "3509502" },
];

describe("CHIPS_GRANDE_REGIAO / normalizarSlugGrandeRegiao", () => {
  it("expõe Todas + 5 regiões na ordem pedida", () => {
    expect(CHIPS_GRANDE_REGIAO.map((c) => c.rotulo)).toEqual([
      "Todas",
      "Norte",
      "Nordeste",
      "Centro-Oeste",
      "Sudeste",
      "Sul",
    ]);
    expect(CHIPS_GRANDE_REGIAO.map((c) => c.slug)).toEqual([
      null,
      "norte",
      "nordeste",
      "centro-oeste",
      "sudeste",
      "sul",
    ]);
  });

  it("normaliza slug válido e rejeita desconhecido", () => {
    expect(normalizarSlugGrandeRegiao("Sul")).toBe("sul");
    expect(normalizarSlugGrandeRegiao("centro-oeste")).toBe("centro-oeste");
    expect(normalizarSlugGrandeRegiao("")).toBeNull();
    expect(normalizarSlugGrandeRegiao(null)).toBeNull();
    expect(normalizarSlugGrandeRegiao("atlantida")).toBeNull();
  });

  it("ufsDaGrandeRegiao devolve o conjunto IBGE", () => {
    expect(ufsDaGrandeRegiao(null)).toBeNull();
    expect(ufsDaGrandeRegiao("sul")).toEqual(new Set(["PR", "RS", "SC"]));
    expect(ufsDaGrandeRegiao("xyz")).toBeNull();
  });

  it("slugRegiaoDaUf resolve UF → região", () => {
    expect(slugRegiaoDaUf("SP")).toBe("sudeste");
    expect(slugRegiaoDaUf("am")).toBe("norte");
    expect(slugRegiaoDaUf("XX")).toBe("");
  });
});

describe("filtrarLinhasRankingRapido", () => {
  it("filtra por Grande Região sem renumerar #N", () => {
    const sul = filtrarLinhasRankingRapido(LINHAS, { regiao: "sul" });
    expect(sul.map((l) => l.uf)).toEqual(["PR", "RS", "SC"]);
    expect(sul.map((l) => l.posicao)).toEqual([5, 6, 7]);
    // Curitiba continua #5 (não vira #1 do recorte).
    expect(sul[0]!.posicao).toBe(5);
  });

  it("busca sem acento por nome/UF e preserva posição oficial", () => {
    const comAcento = filtrarLinhasRankingRapido(LINHAS, {
      consulta: "São Paulo",
    });
    const semAcento = filtrarLinhasRankingRapido(LINHAS, {
      consulta: "sao paulo",
    });
    expect(comAcento.map((l) => l.nome)).toEqual(semAcento.map((l) => l.nome));
    expect(semAcento).toHaveLength(1);
    expect(semAcento[0]!.uf).toBe("SP");
    expect(semAcento[0]!.posicao).toBe(1);

    const campinas = filtrarLinhasRankingRapido(LINHAS, {
      consulta: "campinas",
    });
    expect(campinas).toHaveLength(1);
    expect(campinas[0]!.posicao).toBe(11);

    const porUf = filtrarLinhasRankingRapido(LINHAS, { consulta: "sc" });
    expect(porUf.map((l) => l.uf)).toEqual(["SC"]);
    expect(porUf[0]!.posicao).toBe(7);
  });

  it("combina região + busca e aceita tokens (ex.: porto alegre rs)", () => {
    const ne = filtrarLinhasRankingRapido(LINHAS, {
      regiao: "nordeste",
      consulta: "salvador",
    });
    expect(ne.map((l) => l.uf)).toEqual(["BA"]);
    expect(ne[0]!.posicao).toBe(4);

    const vazio = filtrarLinhasRankingRapido(LINHAS, {
      regiao: "sul",
      consulta: "manaus",
    });
    expect(vazio).toEqual([]);

    const tokens = filtrarLinhasRankingRapido(LINHAS, {
      consulta: "porto alegre rs",
    });
    expect(tokens.map((l) => l.uf)).toEqual(["RS"]);
    expect(tokens[0]!.posicao).toBe(6);
  });

  it("sem filtro devolve cópia; consulta em branco ignora busca", () => {
    const todas = filtrarLinhasRankingRapido(LINHAS, { consulta: "  " });
    expect(todas).toEqual(LINHAS);
    expect(todas).not.toBe(LINHAS);
  });
});

describe("filtroRankingRapidoAtivo / textoMostrandoFiltroRanking", () => {
  it("detecta região ou busca ativa", () => {
    expect(filtroRankingRapidoAtivo({})).toBe(false);
    expect(filtroRankingRapidoAtivo({ regiao: null, consulta: "" })).toBe(
      false,
    );
    expect(filtroRankingRapidoAtivo({ regiao: "sul" })).toBe(true);
    expect(filtroRankingRapidoAtivo({ consulta: "campinas" })).toBe(true);
  });

  it("formata Mostrando X de Y e mensagem vazia", () => {
    expect(
      textoMostrandoFiltroRanking(2, 11, true, "município", "municípios"),
    ).toBe("Mostrando 2 de 11 municípios");
    expect(textoMostrandoFiltroRanking(1, 1, true, "estado", "estados")).toBe(
      "Mostrando 1 de 1 estado",
    );
    expect(
      textoMostrandoFiltroRanking(0, 11, true, "município", "municípios"),
    ).toBe("Nenhum município corresponde a este filtro");
    expect(
      textoMostrandoFiltroRanking(11, 11, false, "município", "municípios"),
    ).toBe("11 municípios");
  });
});

describe("HTML dos chips, busca e vazio", () => {
  it("renderiza chips com aria-pressed e data-attr", () => {
    const html = htmlChipsGrandeRegiao({
      ativo: "sudeste",
      dataPrefixo: "re",
    });
    expect(html).toContain('aria-label="Filtrar por Grande Região"');
    expect(html).toContain("reux-filtro-regiao");
    expect(html).toContain("rf-chips");
    expect(html).toContain("mun-nav-secoes-rolagem");
    expect(html).toContain('data-re-regiao-chip="sudeste"');
    expect(html).toContain('data-re-regiao-chip=""');
    expect(html).toMatch(/<details class="reux-filtro-regiao" open/);
    expect(html).toMatch(
      /data-re-regiao-chip="sudeste"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*data-re-regiao-chip="sudeste"/,
    );
    expect(html).toMatch(
      /data-re-regiao-chip=""[^>]*aria-pressed="false"|aria-pressed="false"[^>]*data-re-regiao-chip=""/,
    );
    expect(htmlChipsGrandeRegiao({ dataPrefixo: "!!" })).toBe("");
  });

  it("campo de busca com × e hidden quando vazio", () => {
    const vazio = htmlCampoBuscaRanking({
      id: "re-busca",
      dataPrefixo: "re",
      ariaLabel: "Filtrar estado ou UF",
      placeholder: "Filtrar estado ou UF...",
    });
    expect(vazio).toContain("rf-busca-wrap");
    expect(vazio).toContain("reux-busca");
    expect(vazio).toContain('id="re-busca"');
    expect(vazio).toContain("data-re-busca-limpar");
    expect(vazio).toContain(" hidden");
    expect(vazio).toContain("×");

    const preenchido = htmlCampoBuscaRanking({
      id: "rm-busca",
      dataPrefixo: "rm",
      valor: "Campinas",
      ariaLabel: "Filtrar município ou UF",
    });
    expect(preenchido).toContain('value="Campinas"');
    expect(preenchido).not.toMatch(/data-rm-busca-limpar[^>]* hidden/);
  });

  it("estado vazio com botão Limpar filtros", () => {
    const html = htmlVazioFiltroRanking("data-re-limpar");
    expect(html).toContain("rf-vazio");
    expect(html).toContain("Limpar filtros");
    expect(html).toContain("frm-limpar-filtros");
    expect(html).toContain("data-re-limpar");
    expect(htmlVazioFiltroRanking("onclick")).toBe("");
  });

  it("contador com nota de posição e limpar", () => {
    const html = htmlContagemFiltroRanking({
      texto: "Mostrando 1 de 11 municípios",
      mostrarLimpar: true,
      dataAttrLimpar: "data-rm-limpar",
      notaPosicao: true,
    });
    expect(html).toContain("Mostrando 1 de 11 municípios");
    expect(html).toContain("posição mantida no ranking completo");
    expect(html).toContain("Limpar filtros");
    expect(html).toContain("frm-limpar-filtros");
    expect(html).toContain("data-rm-limpar");
    expect(html).toContain("reux-mostrando");
    expect(html).toContain('aria-live="polite"');
  });
});
