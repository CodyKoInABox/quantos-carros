/**
 * Polimento visual/a11y dos botões de descoberta aleatória:
 * isolamento do CSS, markup consistente e exclusão de "Sem modelo informado".
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  NOME_SEM_MODELO_INFORMADO,
  SLUG_SEM_MODELO_INFORMADO,
} from "./dados-mm";
import { botaoEstadoAleatorio } from "./estado-aleatorio";
import { botaoMarcaAleatoria } from "./marca-aleatoria";
import {
  botaoModeloAleatorio,
  modelosValidosParaSorteio,
  sortearModeloAleatorio,
} from "./modelo-aleatorio";
import { botaoMunicipioAleatorio } from "./municipio-aleatorio";
import { botaoRegiaoAleatoria } from "./regiao-aleatoria";

const ler = (rel: string) =>
  readFileSync(new URL(rel, import.meta.url), "utf8");

describe("descoberta-aleatoria-moderno.css (isolamento)", () => {
  const css = ler("./descoberta-aleatoria-moderno.css");
  const municipio = ler("./municipio-aleatorio.ts");
  const estado = ler("./estado-aleatorio.ts");
  const regiao = ler("./regiao-aleatoria.ts");
  const marca = ler("./marca-aleatoria.ts");
  const modelo = ler("./modelo-aleatorio.ts");
  const style = ler("./style.css");
  const main = ler("./main.ts");

  it("é importado pelos cinco módulos e não por style.css / main.ts", () => {
    const importCss = 'import "./descoberta-aleatoria-moderno.css"';
    expect(municipio).toContain(importCss);
    expect(estado).toContain(importCss);
    expect(regiao).toContain(importCss);
    expect(marca).toContain(importCss);
    expect(modelo).toContain(importCss);
    expect(style).not.toContain("descoberta-aleatoria-moderno");
    expect(main).not.toContain("descoberta-aleatoria-moderno");
    expect(municipio).not.toContain('import "./style.css"');
    expect(estado).not.toContain('import "./style.css"');
    expect(regiao).not.toContain('import "./style.css"');
    expect(marca).not.toContain('import "./style.css"');
    expect(modelo).not.toContain('import "./style.css"');
  });

  it("cobre pílula, contraste escuro, foco, 360px, motion e print", () => {
    expect(css).toContain(".descoberta-aleatoria");
    expect(css).toContain(".descoberta-aleatoria-icone");
    expect(css).toContain("border-radius: 999px");
    expect(css).toMatch(/min-height:\s*44px/);
    expect(css).toContain(":focus-visible");
    expect(css).toContain('data-tema="escuro"');
    expect(css).toContain("@media (max-width: 360px)");
    expect(css).toContain("max-width: 100%");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toMatch(
      /@media print[\s\S]*?\.descoberta-aleatoria[\s\S]*?display:\s*none/,
    );
  });
});

describe("renderização consistente dos botões de descoberta", () => {
  const casos = [
    {
      nome: "município",
      html: botaoMunicipioAleatorio(3, "data-lug-municipio-aleatorio"),
      rotulo: "Município aleatório",
      attr: "data-lug-municipio-aleatorio",
    },
    {
      nome: "estado",
      html: botaoEstadoAleatorio(3, "data-re-estado-aleatorio"),
      rotulo: "Estado aleatório",
      attr: "data-re-estado-aleatorio",
    },
    {
      nome: "região",
      html: botaoRegiaoAleatoria(3, "data-lug-outra-regiao"),
      rotulo: "Região aleatória",
      attr: "data-lug-outra-regiao",
    },
    {
      nome: "marca",
      html: botaoMarcaAleatoria(3, "data-rmm-marca-aleatoria"),
      rotulo: "Marca aleatória",
      attr: "data-rmm-marca-aleatoria",
    },
    {
      nome: "modelo",
      html: botaoModeloAleatorio(3, "data-rmm-modelo-aleatorio"),
      rotulo: "Modelo aleatório",
      attr: "data-rmm-modelo-aleatorio",
    },
  ] as const;

  for (const caso of casos) {
    it(`monta ${caso.nome} com pílula, ícone, title e aria-label`, () => {
      expect(caso.html).toContain('type="button"');
      expect(caso.html).toContain("copiar-link");
      expect(caso.html).toContain("descoberta-aleatoria");
      expect(caso.html).toContain("descoberta-aleatoria-icone");
      expect(caso.html).toContain("<svg");
      expect(caso.html).toContain('aria-hidden="true"');
      expect(caso.html).toContain(`<span>${caso.rotulo}</span>`);
      expect(caso.html).toContain(caso.attr);
      expect(caso.html).toMatch(/title="/);
      expect(caso.html).toMatch(/aria-label="/);
    });
  }
});

describe('exclusão rigorosa de "Sem modelo informado"', () => {
  it("nunca entra no pool válido nem no sorteio", () => {
    const lista = [
      { chave: "vw/gol", nome: "Volkswagen Gol" },
      {
        chave: `vw/${SLUG_SEM_MODELO_INFORMADO}`,
        nome: `Volkswagen ${NOME_SEM_MODELO_INFORMADO}`,
      },
      { chave: "fiat/uno", nome: "Fiat Uno" },
      {
        chave: "x/qualquer",
        nome: NOME_SEM_MODELO_INFORMADO,
      },
    ];
    expect(modelosValidosParaSorteio(lista).map((m) => m.chave)).toEqual([
      "vw/gol",
      "fiat/uno",
    ]);
    for (let i = 0; i < 40; i++) {
      const s = sortearModeloAleatorio(lista);
      expect(s?.chave).not.toContain(SLUG_SEM_MODELO_INFORMADO);
      expect(s?.nome).not.toBe(NOME_SEM_MODELO_INFORMADO);
      expect(s?.nome).not.toContain(NOME_SEM_MODELO_INFORMADO);
      expect(["vw/gol", "fiat/uno"]).toContain(s?.chave);
    }
  });
});
