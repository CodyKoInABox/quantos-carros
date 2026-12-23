import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  cartaoFoto,
  chaveModelo,
  fotoDoModelo,
  legendaFoto,
  miniaturaFoto,
  proporcaoFoto,
  tituloFoto,
} from "./fotos";
import type { Foto, Fotos } from "./fotos";
import type { IndiceMM } from "./mm";

const indice = {
  marcas: [
    { id: 0, nome: "Volkswagen", slug: "volkswagen" },
    { id: 1, nome: "Chevrolet", slug: "chevrolet" },
  ],
  modelos: [
    { id: 0, marca: 0, nome: "Gol", slug: "gol" },
    { id: 1, marca: 1, nome: "Onix", slug: "onix" },
    { id: 2, marca: 0, nome: "Fusca", slug: "fusca" },
  ],
} as unknown as IndiceMM;

const gol: Foto = {
  url: "https://thumb.wikimedia.org/wikipedia/commons/thumb/a/ab/Gol.jpg/500px-Gol.jpg",
  largura: 500,
  altura: 300,
  autor: "Fulano",
  licenca: "CC BY-SA 4.0",
  licencaUrl: "https://creativecommons.org/licenses/by-sa/4.0",
  fonte: "https://commons.wikimedia.org/wiki/File:Gol.jpg",
  arquivo: "Gol.jpg",
};

const fotos: Fotos = { mes: "2026-10", modelos: { "volkswagen/gol": gol } };

describe("busca de fotos", () => {
  it("monta a chave marca/modelo pelos slugs", () => {
    expect(chaveModelo(indice, 0)).toBe("volkswagen/gol");
    expect(chaveModelo(indice, 1)).toBe("chevrolet/onix");
  });

  it("acha a foto do modelo e devolve null quando não há", () => {
    expect(fotoDoModelo(fotos, indice, 0)).toBe(gol);
    expect(fotoDoModelo(fotos, indice, 2)).toBeNull();
    expect(fotoDoModelo(null, indice, 0)).toBeNull();
  });
});

describe("legenda de atribuição", () => {
  it("mostra autor e licença com links para o Commons e para a licença", () => {
    expect(legendaFoto(gol)).toBe(
      'Foto: <a href="https://commons.wikimedia.org/wiki/File:Gol.jpg" rel="noopener">Fulano</a>' +
        ' · <a href="https://creativecommons.org/licenses/by-sa/4.0" rel="noopener license">CC BY-SA 4.0</a>' +
        ' · <a href="https://commons.wikimedia.org/wiki/File:Gol.jpg" rel="noopener">Wikimedia Commons</a>',
    );
  });

  it("mostra a licença sem link quando não há URL da licença", () => {
    const pd: Foto = { ...gol, licenca: "Domínio público" };
    delete pd.licencaUrl;
    const html = legendaFoto(pd);
    expect(html).toContain(" · Domínio público · ");
    expect(html).not.toContain("license");
  });

  it("escapa o nome do autor", () => {
    const html = legendaFoto({ ...gol, autor: 'A <b>"x"</b> & cia' });
    expect(html).toContain("A &lt;b&gt;&quot;x&quot;&lt;/b&gt; &amp; cia");
    expect(html).not.toContain("<b>");
  });
});

describe("HTML das fotos", () => {
  const obrigatorios = [
    'loading="lazy"',
    'decoding="async"',
    'referrerpolicy="no-referrer"',
    "data-foto-img",
    'width="500"',
    'height="300"',
  ];

  it("cartão tem imagem preguiçosa, texto alternativo e legenda", () => {
    const html = cartaoFoto(gol, "Volkswagen Gol");
    expect(html.startsWith('<figure class="foto-modelo foto-ux">')).toBe(true);
    expect(html).toContain('class="foto-quadro"');
    expect(html).toContain(`style="--foto-ar:${proporcaoFoto(gol)}"`);
    for (const a of obrigatorios) expect(html).toContain(a);
    expect(html).toContain(`src="${gol.url}"`);
    expect(html).toContain('alt="Volkswagen Gol"');
    expect(html).toContain("<figcaption>Foto: ");
    expect(html).toContain(`style="aspect-ratio:${proporcaoFoto(gol)}"`);
  });

  it("título da miniatura traz autor, licença e Commons", () => {
    expect(tituloFoto(gol)).toBe(
      "Foto: Fulano · CC BY-SA 4.0 · Wikimedia Commons",
    );
    expect(miniaturaFoto(gol)).toContain(
      'title="Foto: Fulano · CC BY-SA 4.0 · Wikimedia Commons"',
    );
  });

  it("miniatura é decorativa (alt vazio) e usa os mesmos atributos", () => {
    const html = miniaturaFoto(gol);
    expect(html).toContain('class="foto-mini foto-ux"');
    expect(html).toContain('alt=""');
    for (const a of obrigatorios) expect(html).toContain(a);
  });
});

describe("mm/fotos.json versionado", () => {
  const dados = JSON.parse(
    readFileSync("public/data/mm/fotos.json", "utf8"),
  ) as Fotos;
  const entradas = Object.entries(dados.modelos);

  it("tem fotos e chaves no formato marca/modelo", () => {
    expect(entradas.length).toBeGreaterThan(0);
    for (const [chave] of entradas)
      expect(chave).toMatch(/^[a-z0-9-]+\/[a-z0-9-]+$/);
  });

  it("toda foto vem do Wikimedia, com autor, licença e página no Commons", () => {
    for (const [chave, f] of entradas) {
      expect(f.url, chave).toMatch(
        /^https:\/\/(thumb|upload)\.wikimedia\.org\//,
      );
      expect(f.fonte, chave).toMatch(
        /^https:\/\/commons\.wikimedia\.org\/wiki\/File:/,
      );
      expect(f.autor.trim(), chave).not.toBe("");
      expect(f.licenca.trim(), chave).not.toBe("");
      expect(f.largura, chave).toBeGreaterThan(0);
      expect(f.altura, chave).toBeGreaterThan(0);
    }
  });

  it("todas as chaves existem no índice de marcas e modelos", () => {
    const ind = JSON.parse(
      readFileSync("public/data/mm/indice.json", "utf8"),
    ) as {
      marcas: { slug: string[] };
      modelos: { marca: number[]; slug: string[] };
    };
    const chaves = new Set(
      ind.modelos.slug.map(
        (s, i) => `${ind.marcas.slug[ind.modelos.marca[i]!]}/${s}`,
      ),
    );
    const faltando = entradas.map(([k]) => k).filter((k) => !chaves.has(k));
    expect(faltando).toEqual([]);
  });
});
