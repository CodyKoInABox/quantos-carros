import { defineConfig } from "vite";

// Publicado em https://codykoinabox.github.io/quantos-carros/
// Code-splitting: módulos de página / PNG / atalhos entram via import()
// dinâmico (ver src/bundle-inicial.test.ts). Sem manualChunks — o grafo
// de imports já isola MapLibre, cartao-imagem, minha-cidade etc.
export default defineConfig({
  base: "/quantos-carros/",
});
