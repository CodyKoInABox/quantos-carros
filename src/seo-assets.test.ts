/**
 * Integridade dos assets SEO/sociais referenciados por index.html,
 * public/manifest.webmanifest, public/robots.txt e public/sitemap.xml.
 *
 * Garante que ícones / og:image existem, theme-color cobre claro+escuro,
 * og:image é URL https absoluta e robots aponta o sitemap oficial.
 */
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { URL_CANONICA, URL_OG_IMAGE } from "./seo-meta";
import { COR_BARRA_CLARO, COR_BARRA_ESCURO } from "./tema";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const dirPublic = join(raiz, "public");

function ler(rel: string): string {
  return readFileSync(join(raiz, rel), "utf8");
}

/** Extrai content/href de tags com atributo dado (property|name|rel). */
function attrsDe(
  html: string,
  tag: "meta" | "link",
  atr: string,
  valor: string,
): string[] {
  const re =
    tag === "meta"
      ? new RegExp(
          `<meta\\s+[^>]*?(?:${atr}="${valor}"[^>]*?content="([^"]+)"|content="([^"]+)"[^>]*?${atr}="${valor}")[^>]*?/?>`,
          "gi",
        )
      : new RegExp(
          `<link\\s+[^>]*?(?:${atr}="${valor}"[^>]*?href="([^"]+)"|href="([^"]+)"[^>]*?${atr}="${valor}")[^>]*?/?>`,
          "gi",
        );
  const out: string[] = [];
  for (const m of html.matchAll(re)) {
    out.push((m[1] ?? m[2])!);
  }
  return out;
}

/** Caminho local em public/ a partir de URL absoluta do site ou caminho relativo. */
function caminhoLocalDeUrl(ref: string): string | null {
  const base = URL_CANONICA.replace(/\/$/, "");
  if (ref.startsWith("https://")) {
    if (!ref.startsWith(base + "/") && ref !== base && ref !== base + "/") {
      return null;
    }
    const resto = ref.slice(base.length).replace(/^\//, "").split("#")[0] ?? "";
    if (!resto || resto.includes("..")) return null;
    return join(dirPublic, resto);
  }
  if (ref.startsWith("./") || ref.startsWith("/")) {
    const limpo = ref.replace(/^\.\//, "").replace(/^\//, "");
    if (!limpo || limpo.includes("..")) return null;
    return join(dirPublic, limpo);
  }
  return null;
}

function assertArquivoNaoVazio(caminho: string, rotulo: string): void {
  expect(existsSync(caminho), `${rotulo} existe (${caminho})`).toBe(true);
  expect(statSync(caminho).size, `${rotulo} tamanho > 0`).toBeGreaterThan(0);
}

function dimensoesPng(buf: Buffer): { w: number; h: number } {
  expect(
    buf
      .subarray(0, 8)
      .equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  ).toBe(true);
  return { w: buf.readUInt32BE(16), h: buf.readUInt32BE(20) };
}

describe("seo-assets — integridade", () => {
  const html = ler("index.html");
  const robots = ler("public/robots.txt");
  const sitemap = ler("public/sitemap.xml");
  const manifestRaw = ler("public/manifest.webmanifest");
  const manifest = JSON.parse(manifestRaw) as {
    theme_color: string;
    background_color: string;
    icons: { src: string; sizes: string; type: string; purpose: string }[];
  };

  it("theme-color cobre light e dark alinhados a COR_BARRA_*", () => {
    const metas = [...html.matchAll(/<meta\s+[^>]*name="theme-color"[^>]*>/gi)];
    expect(metas.length).toBeGreaterThanOrEqual(3);

    const comMedia = (esquema: "light" | "dark") =>
      metas.find((m) =>
        m[0]!.includes(`media="(prefers-color-scheme: ${esquema})"`),
      )?.[0];

    const light = comMedia("light");
    const dark = comMedia("dark");
    expect(light).toBeTruthy();
    expect(dark).toBeTruthy();
    expect(light).toContain(`content="${COR_BARRA_CLARO}"`);
    expect(dark).toContain(`content="${COR_BARRA_ESCURO}"`);

    // Meta sem media (atualizada pelo script inline / tema.ts).
    const semMedia = metas.find(
      (m) => !m[0]!.includes("prefers-color-scheme"),
    )?.[0];
    expect(semMedia).toContain(`content="${COR_BARRA_CLARO}"`);
  });

  it("og:image usa URL https absoluta PNG e twitter:card é summary_large_image", () => {
    const ogImages = attrsDe(html, "meta", "property", "og:image");
    expect(ogImages.length).toBeGreaterThanOrEqual(1);
    expect(ogImages[0]).toBe(URL_OG_IMAGE);
    expect(ogImages[0]!.startsWith("https://")).toBe(true);
    expect(ogImages[0]!.endsWith(".png")).toBe(true);
    expect(ogImages[0]!.endsWith(".svg")).toBe(false);

    expect(attrsDe(html, "meta", "property", "og:image:width")).toEqual([
      "1200",
    ]);
    expect(attrsDe(html, "meta", "property", "og:image:height")).toEqual([
      "630",
    ]);
    expect(attrsDe(html, "meta", "property", "og:image:alt")[0]).toMatch(
      /Quantos Carros/,
    );

    expect(attrsDe(html, "meta", "name", "twitter:card")).toEqual([
      "summary_large_image",
    ]);
    expect(attrsDe(html, "meta", "name", "twitter:image")).toEqual([
      URL_OG_IMAGE,
    ]);
    expect(attrsDe(html, "meta", "name", "twitter:image:alt")[0]).toMatch(
      /Quantos Carros/,
    );
  });

  it("todos os assets locais do index.html existem e não estão vazios", () => {
    const refs = [
      ...attrsDe(html, "link", "rel", "icon"),
      ...attrsDe(html, "link", "rel", "apple-touch-icon"),
      ...attrsDe(html, "link", "rel", "manifest"),
      ...attrsDe(html, "meta", "property", "og:image"),
      ...attrsDe(html, "meta", "name", "twitter:image"),
    ];
    expect(refs.length).toBeGreaterThanOrEqual(5);

    for (const ref of refs) {
      const local = caminhoLocalDeUrl(ref);
      expect(local, `resolve ${ref}`).not.toBeNull();
      // Segurança: ficar sob public/
      expect(resolve(local!).startsWith(resolve(dirPublic) + "/")).toBe(true);
      assertArquivoNaoVazio(local!, ref);
    }
  });

  it("og-image.png é PNG 1200×630 com tamanho plausível", () => {
    const caminho = join(dirPublic, "og-image.png");
    assertArquivoNaoVazio(caminho, "og-image.png");
    const buf = readFileSync(caminho);
    const { w, h } = dimensoesPng(buf);
    expect(w).toBe(1200);
    expect(h).toBe(630);
    expect(buf.byteLength).toBeGreaterThan(2_000);
    expect(buf.byteLength).toBeLessThan(80_000);
  });

  it("ícones do manifest.webmanifest existem e têm tamanho > 0", () => {
    expect(manifest.theme_color).toBe(COR_BARRA_CLARO);
    expect(manifest.icons.length).toBeGreaterThanOrEqual(4);

    for (const icone of manifest.icons) {
      const local = caminhoLocalDeUrl(icone.src);
      expect(local, icone.src).not.toBeNull();
      assertArquivoNaoVazio(local!, icone.src);

      if (icone.type === "image/png") {
        const buf = readFileSync(local!);
        const { w, h } = dimensoesPng(buf);
        const [sw, sh] = icone.sizes.split("x").map(Number);
        if (sw && sh && icone.sizes !== "any") {
          expect(w, icone.src).toBe(sw);
          expect(h, icone.src).toBe(sh);
        }
      }
    }

    // apple-touch-icon também referenciado no HTML
    assertArquivoNaoVazio(
      join(dirPublic, "apple-touch-icon.png"),
      "apple-touch-icon.png",
    );
    const apple = dimensoesPng(
      readFileSync(join(dirPublic, "apple-touch-icon.png")),
    );
    expect(apple).toEqual({ w: 180, h: 180 });
  });

  it("robots.txt referencia o sitemap.xml oficial com URL https", () => {
    expect(robots).toMatch(/User-agent:\s*\*/i);
    expect(robots).toMatch(/Allow:\s*\//i);
    const sitemapUrl = `${URL_CANONICA.replace(/\/$/, "")}/sitemap.xml`;
    expect(robots).toContain(`Sitemap: ${sitemapUrl}`);

    assertArquivoNaoVazio(join(dirPublic, "sitemap.xml"), "sitemap.xml");
    expect(sitemap).toContain(
      'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
    );
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
      (m) => m[1]!,
    );
    expect(locs.length).toBeGreaterThanOrEqual(10);
    for (const loc of locs) {
      expect(
        loc.startsWith("https://codykoinabox.github.io/quantos-carros"),
      ).toBe(true);
    }
    expect(locs).toContain(URL_CANONICA);
  });

  it("site.webmanifest espelha manifest.webmanifest (cópia de compatibilidade)", () => {
    const copia = JSON.parse(ler("public/site.webmanifest"));
    expect(copia).toEqual(manifest);
  });
});
