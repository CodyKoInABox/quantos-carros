import { defineConfig } from "vite";

// Publicado em https://codykoinabox.github.io/quantos-carros/
// Code-splitting: módulos de página / PNG / atalhos entram via import()
// dinâmico (ver src/bundle-inicial.test.ts). MapLibre (e @maplibre/*)
// saem em chunk vendor dedicado via codeSplitting — o grafo de imports
// já isola o resto (cartao-imagem, minha-cidade etc.).
// cssCodeSplit: CSS de chunks dinâmicos (busca-global, páginas, atalhos)
// não entra no index-*.css da Home. modulePreload: só deps diretas do
// entry — evita pré-carregar chunks de rotas secundárias / MapLibre
// no caminho crítico.
export default defineConfig({
  base: "/quantos-carros/",
  build: {
    cssCodeSplit: true,
    modulePreload: {
      resolveDependencies: (_filename, deps) =>
        deps.filter(
          (d) =>
            !/(?:^|\/)(?:pagina-|busca-global|atalhos-teclado|cartao-|exclusivos|ranking-|presets-mapa|filtros-mapa|onboarding-mapa|minha-cidade|exportar-|csv-botao|offline-banner|pwa-|maplibre)/.test(
              d,
            ),
        ),
    },
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "maplibre-gl",
              test: /node_modules[/\\](?:maplibre-gl|@maplibre)[/\\]/,
              priority: 20,
              // Sem recursão: só o pacote MapLibre e @maplibre/*,
              // evitando engolir helpers compartilhados do Vite.
              includeDependenciesRecursively: false,
            },
          ],
        },
      },
    },
  },
});
