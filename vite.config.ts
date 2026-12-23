import { defineConfig } from "vite";

// Publicado em https://codykoinabox.github.io/quantos-carros/
// Code-splitting: módulos de página / PNG / atalhos entram via import()
// dinâmico (ver src/bundle-inicial.test.ts). Sem manualChunks — o grafo
// de imports já isola MapLibre, cartao-imagem, minha-cidade etc.
// cssCodeSplit: CSS de chunks dinâmicos (busca-global, páginas, atalhos)
// não entra no index-*.css da Home. modulePreload: só deps diretas do
// entry — evita pré-carregar chunks de rotas secundárias no caminho crítico.
export default defineConfig({
  base: "/quantos-carros/",
  build: {
    cssCodeSplit: true,
    modulePreload: {
      resolveDependencies: (_filename, deps) =>
        deps.filter(
          (d) =>
            !/(?:^|\/)(?:pagina-|busca-global|atalhos-teclado|cartao-|exclusivos|ranking-|presets-mapa|filtros-mapa|onboarding-mapa|minha-cidade|exportar-|csv-botao|offline-banner|pwa-)/.test(
              d,
            ),
        ),
    },
  },
});
