/**
 * Link "Voltar ao mapa" + marcador UX isolado.
 */
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { attrsLinkMapaUx, CLASSE_LINK_MAPA_UX, linkMapa } from "./link-mapa";

const fonte = readFileSync(new URL("./link-mapa.ts", import.meta.url), "utf8");

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("link-mapa", () => {
  it("importa pagina-regiao-ux-moderno.css e exporta classe UX", () => {
    expect(fonte).toContain('import "./pagina-regiao-ux-moderno.css"');
    expect(CLASSE_LINK_MAPA_UX).toBe("link-mapa-ux");
  });

  it("linkMapa devolve pathname + busca guardada", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "" },
    });
    expect(linkMapa()).toBe("/quantos-carros/");
  });

  it("attrsLinkMapaUx combina href e classe", () => {
    vi.stubGlobal("window", {
      location: { pathname: "/quantos-carros/", search: "" },
    });
    const a = attrsLinkMapaUx();
    expect(a.href).toBe(linkMapa());
    expect(a.className).toBe(CLASSE_LINK_MAPA_UX);
    expect(attrsLinkMapaUx("copiar-link").className).toBe(
      "link-mapa-ux copiar-link",
    );
  });
});
