/** Mapa pequeno em SVG com a UF e o município destacado (sem WebGL). */

import type { MunicipioFeature } from "./dados";

type Anel = number[][];
type Feat = MunicipioFeature["features"][number];

function aneis(geom: Feat["geometry"]): Anel[] {
  return geom.type === "Polygon"
    ? (geom.coordinates as Anel[])
    : (geom.coordinates as Anel[][]).flat();
}

/**
 * SVG com os municípios da mesma UF do código, destacando o município.
 * Projeção equiretangular simples, com correção pelo cosseno da latitude média.
 */
export function svgLocalizador(
  fc: MunicipioFeature,
  codigo: string,
  largura = 320,
): string {
  const uf = codigo.slice(0, 2);
  const feats = fc.features.filter((f) => String(f.id).slice(0, 2) === uf);
  if (feats.length === 0) return "";
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const f of feats) {
    for (const anel of aneis(f.geometry)) {
      for (const p of anel) {
        const x = p[0]!;
        const y = p[1]!;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  const kx = Math.cos((((minY + maxY) / 2) * Math.PI) / 180);
  const margem = 4;
  const escala = (largura - 2 * margem) / ((maxX - minX) * kx || 1);
  const altura = Math.ceil((maxY - minY) * escala + 2 * margem);
  const px = (x: number) => (margem + (x - minX) * kx * escala).toFixed(1);
  const py = (y: number) => (margem + (maxY - y) * escala).toFixed(1);
  const caminho = (f: Feat) =>
    aneis(f.geometry)
      .map(
        (anel) =>
          anel
            .map((p, i) => `${i === 0 ? "M" : "L"}${px(p[0]!)} ${py(p[1]!)}`)
            .join("") + "Z",
      )
      .join("");
  const outros = feats
    .filter((f) => String(f.id) !== codigo)
    .map((f) => caminho(f))
    .join("");
  const alvo = feats.find((f) => String(f.id) === codigo);
  return (
    `<svg class="localizador" viewBox="0 0 ${largura} ${altura}" width="${largura}" height="${altura}" role="img" aria-label="Localização do município na UF">` +
    `<path d="${outros}" fill="#dbe4ee" stroke="#ffffff" stroke-width="0.4"/>` +
    (alvo
      ? `<path d="${caminho(alvo)}" fill="#d9480f" stroke="#7a2808" stroke-width="0.8"/>`
      : "") +
    `</svg>`
  );
}
