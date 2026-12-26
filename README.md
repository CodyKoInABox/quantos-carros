# Quantos Carros

Mapa interativo e explorador da frota registrada nos **5.570 municípios** do Brasil, a partir dos dados abertos da **SENATRAN** (frota, dimensões e RENAVAM) e do **IBGE** (malha e população). Competência atual do site: **outubro de 2026** (`public/data/meta.json`, `dim/meta.json`, `mm/indice.json`).

**Site ao vivo:** [https://codykoinabox.github.io/quantos-carros/](https://codykoinabox.github.io/quantos-carros/)

## Principais recursos e rotas

- **Mapa** (`#/`): coroplético dos 5.570 municípios, hover otimizado (`feature-state`, sem `setFilter` no indicador), zoom por região/UF/município (`?regiao=`, `?uf=`, `?municipio=`), bottom sheet / cartão rápido no mobile, **mini composição** da frota e favoritar no painel da cidade
- **Brasil** (`#/brasil`, também `#/brasil/<tema>`): retrato dinâmico (“Retrato em números”), tabelas das 27 UFs e das 5 regiões, composição e perfil SENATRAN; sub-rotas temáticas (`combustivel`, `cores`, `ano-fabricacao`, `tipos-de-veiculos`, `historico`) rolam até a seção correspondente
- **Regiões** (`#/regiao/<slug>`, também `#/regiao/<slug>/<tema>`): Norte, Nordeste, Sudeste, Sul e Centro-Oeste — composição, municípios, marcas/modelos e exclusivos; sub-rotas temáticas (`marcas`, `modelos`, `combustivel`, `cores`, `ano-fabricacao`, `tipos-de-veiculos`, `exclusivos`, `historico`) abrem a mesma página com scroll
- **Estados** (`#/estado/<UF>`, também `#/estado/<UF>/<tema>`): as 27 UFs com municípios, perfil SENATRAN e atalhos para ranking / mapa / comparar; as mesmas 8 sub-rotas temáticas da região
- **Municípios** (`#/municipio/<codigo>-<slug>`, também `#/municipio/<codigo>-<slug>/<tema>`): ficha da cidade (tipos, marcas/modelos, dimensões, evolução 2013–2026); temas (`exclusivos`, `marcas`, `modelos`, `combustivel`, `cores`, `ano-fabricacao`, `tipos-de-veiculos`, `historico`)
- **Rankings** (`#/ranking*`): `#/ranking` (marcas e modelos; também `#/ranking/<uf>`), `#/ranking/estados`, `#/ranking/municipios` (chips de Grande Região + busca sem acento, posição oficial `#N`)
- **Comparativos** (`#/comparar*`): `#/comparar`, `/estados`, `/regioes`, `/marcas`, `/modelos` — lado a lado com **resumo automático** (“Em resumo”) e **Exportar CSV** nas abas geográficas; **Duelo de Modelos** é `#/comparar/modelos` (não existe `#/duelo`)
- **Pesquisa** (`#/pesquisa`) e busca global (`Ctrl+K` / `⌘K` e Home): linguagem natural (PT-BR) sobre frota, marcas, modelos, exclusivos (carros e motos separados), cores, combustíveis e evolução histórica por cidade, estado, região e Brasil; também comparações (`"comparar sp e rj"`, `"comparar campinas e curitiba"`, `"norte vs nordeste"`), duelos de marcas/modelos (`"ferrari vs porsche"`, `"toyota x honda"`) e rankings filtrados (`"cidades com mais carros por habitante"`, `"estados com mais carros"`, `"marcas mais populares"`); filtros, exemplos clicáveis, histórico local (`qc-pesquisa-recentes`), cartograma das 27 UFs e totais oficiais por planilha (sem cruzamentos inventados)
- **Marcas** (`#/marca/<slug>`) e **Modelos** (`#/modelo/<marca>/<modelo>`): páginas sob demanda (não há rotas hash `#/marcas` / `#/modelos`)
- **Exclusivos** (`#/exclusivos`): **Carros exclusivos** e **Motos exclusivas** sempre separados (abas, totais, CSV, cartão PNG e duelos nunca misturam os dois), com cor, ano, localização, cartograma de UFs e ficha detalhada (`?detalhe=`)
- **Destaques** (`#/destaques`): recordes e cartões temáticos (região/UF, tema, busca)
- **Favoritos** (`#/favoritos`): até 20 favoritos tipados no `localStorage` (municípios, estados, regiões, marcas, modelos e pesquisas)
- **Sobre** (`#/sobre`): fontes SENATRAN + IBGE, metodologia, cuidados de leitura e privacidade

## Experiência, performance, acessibilidade e SEO

- Mobile-first com **barra de navegação inferior fixa** (Mapa, Pesquisa, Rankings, Exclusivos, Favoritos, Buscar)
- Busca global `Ctrl+K` / `⌘K` (e Home): perguntas em PT-BR sobre frota, marcas, modelos, exclusivos, cores, combustíveis e histórico, além de comparações entre estados/regiões, duelos de marcas/modelos e rankings filtrados; atalhos `?` (ajuda), `+` / `-` / `0` (zoom do mapa), além de `/`, `f`, `Esc`, `a`, `t`, `l`, `r`, `c`, `p`, `i`, `s`, `m`, `v` e `g` + tecla
- Temas claro/escuro com contraste **WCAG AA**; **skip-link** “Ir para o conteúdo principal” (`#conteudo-principal`); anúncio `aria-live` ao trocar de rota
- PWA instalável (`public/manifest.webmanifest`); cartões PNG 1200×630 compartilháveis; exportação CSV; impressão/PDF limpa (`@media print`)
- SEO na SPA: JSON-LD (`WebSite`/`SearchAction`, `Dataset`, `FAQPage` em `#/sobre`, `BreadcrumbList`) e metadados por rota hash (`seo-meta.ts`)
- SEO estático no build: `scripts/gerar-seo-estatico.mjs` gera HTML indexável + `sitemap.xml` em `dist/` (ver seção abaixo)

## Fontes de dados e transparência

- **SENATRAN**: frota por município/tipo, dimensões (cor, combustível, potência, ano, espécie/eixos, restrição) e RENAVAM (marca/modelo)
- **IBGE**: malha municipal e população estimada
- Cada dimensão chega em **planilha separada**, sem microdado individual cruzado — a Pesquisa e os painéis mostram o total oficial de cada critério lado a lado, **sem inventar interseções**
- Detalhes, cuidados de leitura e privacidade: `#/sobre` (datas lidas de `meta.json` / `dim/meta.json`)

## Visão geral (detalhes)

- Mapa coroplético por município (frota, por 1.000 hab., % da frota, crescimento 2013 → 2026), com **presets rápidos** de um clique
- Páginas de Brasil, região, estado, município, marca e modelo, com barra de **Composição da frota** e seções **Carros exclusivos** / **Motos exclusivas** na hierarquia geográfica
- Rankings (marcas/modelos, municípios e estados) com **presets rápidos**, ordenação clicável nos cabeçalhos (`aria-sort`), filtro por **Tipo de veículo** (SENATRAN), **Só carros exclusivos** / **Só motos exclusivas** (`?exclusivas=1` / `?exclusivas=motos`) e **Ignorar "Sem modelo informado"** (`?com_modelo=1`) no ranking de marcas/modelos e no comparador de marcas, **Marca aleatória** / **Modelo aleatório**, **Sortear duelo** (nas 3 páginas de ranking), **Cidade aleatória** em `#/ranking/municipios`, **Estado aleatório** (respeitando o filtro ativo), resumo agregado do recorte e ponte bidirecional com o Mapa (**Ver no mapa** / **Ver ranking**); comparador (cidades, estados, regiões, marcas, modelos) com **Sortear comparação** / **Sortear duelo** e **Inverter ordem** (preservando parâmetros de URL; em modelos nunca sorteia `"Sem modelo informado"`), destaque visual do líder por linha (em `#/comparar/regioes`, até 5 regiões e atalho **Todas as 5 regiões**), links contextuais de **escalonamento** (cidades → estados, estados → regiões / **capitais**, regiões → **estados líderes**, modelos → marcas e marcas → **modelos líderes** — sempre sem `"Sem modelo informado"`, preservando `?com_modelo=1`), e destaques com **chips de região**, **chips de tema** (`?tema=`, com contagem e `aria-pressed`), **busca instantânea** nos cartões (NFD, `?q=` via `replaceState`, combinada com `?tema=`; **Baixar CSV**, **Copiar resumo** e **Cartão PNG** sincronizados com tema e busca — slug no arquivo, filtro no título; botões desabilitados com 0 resultados), filtro por região/UF, cartões **Carros exclusivos** / **Motos exclusivas**, cartões de **caminhões**, **ônibus** e **caminhonetes** (por 1.000 hab. e fatia), **Maior fatia de automóveis**, **Menos veículos por 1.000 hab.**, **Maior** / **Menor crescimento 2013 → 2026**, **Diesel (%)**, **GNV (%)**, **Flex (%)**, **Etanol (%)**, **Gasolina (%)**, **Mais veículos híbridos gasolina/elétrico (%)**, **Mais veículos híbridos flex (%)**, **Mais veículos híbridos plug-in (%)**, **Mais veículos flex + GNV (%)**, **Mais veículos gasolina + GNV (%)**, **Mais veículos híbridos (%)**, **Mais veículos híbridos diesel/elétrico (%)**, **Mais veículos álcool + GNV (%)**, **Mais veículos elétricos (fonte externa) (%)**, **Mais veículos elétricos (fonte interna) (%)**, **Mais veículos gasolina / gás natural (%)**, **Mais veículos a gás metano (%)**, **Mais veículos álcool / gás natural (%)**, **Mais veículos diesel + GNV (%)**, **Mais veículos a gasogênio (%)**, **Mais veículos a GNL (%)**, **Mais veículos diesel / gás natural (%)**, **Mais veículos a célula de combustível (%)**, **Mais veículos etanol / elétrico (%)**, **Mais veículos híbrido + GNV (%)**, **Alta potência 200+ cv (%)**, **Veículos de coleção / placa preta**, **Alienação fiduciária (financiados, %)**, **Restrição judicial (%)**, **Restrição de roubo/furto (%)**, **Mais veículos sem restrição (%)**, **Mais benefício tributário (%)**, **Mais veículos em leasing (%)**, **Mais veículos com restrição administrativa (%)**, **Mais veículos de carga (%)**, **Mais veículos mistos (%)**, **Mais veículos de tração (%)**, **Cor branca (%)**, **Cor preta (%)**, **Cor prata (%)**, **Cor vermelha (%)**, **Cor cinza (%)**, **Cor azul (%)**, **Mais veículos especiais (%)**, **Mais veículos verdes (%)**, **Mais veículos com reserva de domínio (%)**, **Mais veículos amarelos (%)**, **Mais veículos com penhor (%)**, **Mais veículos de corrida (%)**, **Mais veículos marrons (%)**, **Mais veículos laranjas (%)**, **Mais veículos beges (%)**, **Mais veículos dourados (%)**, **Mais veículos roxos (%)**, **Mais veículos rosas (%)**, **Mais veículos grená (%)**, **Mais veículos fantasia (%)**, **Mais veículos de passageiros (%)**, **Mais veículos com baixa de alienação judicial (%)**, **Mais veículos de 151 a 200 cv (%)**, **Mais veículos de 126 a 150 cv (%)**, **Mais veículos de 101 a 125 cv (%)**, **Mais veículos de 76 a 100 cv (%)**, **Mais veículos de 51 a 75 cv (%)**, **Mais veículos de 21 a 50 cv (%)**, **Mais veículos de até 20 cv (%)**, **Mais veículos acima de 500 cv (%)**, **Mais veículos de 301 a 500 cv (%)**, **Mais veículos de 201 a 300 cv (%)**, **Mais veículos de 2 eixos (%)**, **Mais veículos de 1 eixo (%)**, **Mais veículos de 3 eixos (%)**, **Mais veículos de 4 eixos (%)**, **Mais veículos de 5 ou mais eixos (%)** e **Pesados 3+ eixos (%)**, cartões nacionais de marcas/modelos (frota **mais nova**, **mais antiga**, **mais importados** e **mais espalhados**), **Município aleatório** e **Baixar CSV** completo
- **Filtro instantâneo** (`type="search"`, insensível a acentos, contagem ao vivo, estado vazio com **Limpar filtro**, CSV/ordenação sincronizados — o nome do arquivo CSV inclui o slug do termo buscado e o botão **Baixar CSV** fica desabilitado com 0 linhas; em `#/destaques`, nas 3 páginas de ranking, em `#/brasil` / `#/estado` / `#/regiao`, em `#/marca` / `#/modelo` (lista completa de cidades) e em `#/exclusivos` (aba ativa) o texto persiste em `?q=` via `replaceState`; em `#/municipio` as tabelas de marcas/modelos usam `?q_marcas=` / `?q_modelos=` via `replaceState`; atalho `f`; `Esc` limpa o campo ou tira o foco) nas tabelas de `#/brasil`, `#/regiao`, `#/estado`, `#/municipio` (marcas/modelos), `#/ranking`, `#/ranking/estados`, `#/ranking/municipios` (preserva a posição real no ranking), `#/exclusivos` (mantém Carros e Motos separados), `#/marca`, `#/modelo` e nos cartões de `#/destaques`
- **Ordenação na URL**: tabelas clicáveis persistem a coluna/direção em `?ord=` (ou `?ord_marcas=` / `?ord_modelos=` em `#/municipio/<ibge>`; `?ord_cidades=` / `?ord_modelos=` na aba ativa de `#/exclusivos`, Carros e Motos separados), preservando `?q=` e `?com_modelo=1`, em `#/brasil`, `#/estado/<uf>`, `#/regiao/<slug>`, `#/ranking`, `#/ranking/estados`, `#/ranking/municipios`, `#/marca/<slug>`, `#/modelo/<slug>`, `#/municipio/<ibge>` e `#/exclusivos`
- **Exclusivos** (`#/exclusivos`): abas **Carros exclusivos** e **Motos exclusivas** estritamente separadas (50 marcas · 11 países; totais, gráficos, rankings, CSV, cartão PNG, **Marca aleatória**, **Sortear duelo** e **Copiar resumo** nunca misturam os dois), filtros sincronizados na URL (`?cat=` / `?pais=` / `?com_modelo=1`, propagados nos links para `#/marca/<slug>` e `#/comparar/marcas`), busca no catálogo de marcas (`?q=` via `replaceState` na aba ativa; contagem ao vivo **Mostrando X de Y marcas**, **Limpar filtro**; **Baixar CSV**, **Copiar resumo** e **Cartão PNG** sincronizados com a busca — slug no arquivo, filtro no título; botões desabilitados com 0 marcas; Carros e Motos separados), filtro instantâneo nas tabelas de modelos e de cidades (CSV com slug da busca; botão desabilitado com 0 linhas), ordenação clicável nos cabeçalhos das tabelas de marcas, modelos e estados (com `?ord_cidades=` / `?ord_modelos=` na aba ativa), Só raridades, **Comparar top 2/3**, painel detalhado com **cartograma de 27 UFs**, perfil local SENATRAN (cor, combustível, potência, ano) e ficha com localização, seção **Modelos mais comuns neste recorte** com top 10/25, **Modelo aleatório** / **Sortear duelo** (Carros vs. Motos separados; sempre sem `"Sem modelo informado"`) e **Baixar CSV (modelos)** na ordem ativa (slug da busca no arquivo), e **Onde estão no Brasil?** com **Cidades líderes** (**Cidade aleatória**, **Sortear duelo**, **Comparar top 2/3 cidades** acompanhando filtro e ordenação; **Baixar CSV (cidades)** com slug da busca) e estados ordenáveis pelos cabeçalhos, **Total** ↔ **Por 100 mil hab.**, **Baixar CSV (cidades)** / **(estados)** na ordem ativa, **Por região** e **Anos de fabricação neste recorte**
- Navegação aleatória: **Cidade aleatória** no mapa (`#/`, atalho `a`), **Município aleatório** em `#/destaques`, `#/brasil`, `#/regiao/<regiao>` e `#/estado/<uf>` (omitido em UFs com 1 município, como o DF), **Outro município** em `#/municipio/<codigo>-<slug>`, **Cidade aleatória** e **Sortear duelo** em `#/ranking/municipios` e nas tabelas de municípios de `#/estado/<uf>`, `#/regiao/<slug>`, `#/marca/<slug>`, `#/modelo/<slug>` e `#/exclusivos`, **Estado aleatório** e **Sortear duelo** em `#/ranking/estados` (respeitando o filtro ativo) e nas tabelas de estados de `#/exclusivos`, `#/regiao/<slug>`, `#/marca/<slug>`, `#/modelo/<slug>` e `#/brasil`, **Região aleatória** e **Sortear duelo** na seção de regiões de `#/brasil`, **Outro estado** em `#/estado/<uf>`, **Outra região** em `#/regiao/<regiao>`, **Marca aleatória** / **Modelo aleatório** e **Sortear duelo** em `#/ranking` (abas marcas/modelos; modelos sempre sem `"Sem modelo informado"`), **Modelo aleatório** / **Sortear duelo** na seção Modelos de `#/exclusivos` (Carros vs. Motos separados; sempre sem `"Sem modelo informado"`), **Modelo aleatório** / **Sortear duelo** na seção Modelos da marca em `#/marca/<slug>` (sempre sem `"Sem modelo informado"`; duelo oculto com menos de 2 modelos válidos), **Sortear duelo** no painel de cidades favoritas da busca do topo (com ≥ 3 favoritas distintas; abre `#/comparar?cidades=...` com duas delas) e **Outra marca** / **Outro modelo** em `#/marca/<slug>` e `#/modelo/<marca>/<modelo>`
- Busca do topo (inclui `#/exclusivos`, categorias e países de origem) com **Recentes** (`qc-busca-recentes`) e até 20 **Favoritos** tipados — municípios, estados, regiões, marcas, modelos e consultas de `#/pesquisa` — (`qc-favoritos`), só no `localStorage`; estrela compacta de favoritar/desfavoritar (`soIcone`, `aria-label` contextual, oculta em `@media print`) nas listas de cidades (`#/comparar`, `#/ranking/municipios`, `#/estado/<uf>`, `#/regiao/<slug>`, `#/marca/<slug>`, `#/modelo/<slug>`, `#/exclusivos`, **Cidades de porte parecido**, cartões de `#/destaques` e sugestões de município da busca) e **Compartilhar** / **Copiar link** no painel **Favoritas** (`#/municipio/...` ou `#/comparar?cidades=...`); página dedicada `#/favoritos`
- **Copiar resumo**: texto curto pronto para compartilhar + link direto em `#/brasil`, `#/regiao`, `#/estado`, `#/municipio`, `#/marca`, `#/modelo`, `#/exclusivos`, nas 5 abas do Comparador, nas 3 páginas de ranking, em `#/destaques`, no cartão do município selecionado no mapa (`#/`) e no painel **Favoritas** do mapa (respeita `?com_modelo=1` e a separação Carros vs. Motos em `#/exclusivos`)
- **Baixar CSV** em todas as páginas de dados (UTF-8 com BOM, separado por `;`), inclusive **Por região** em marca/modelo (respeitando `?com_modelo=1`), as tabelas principais de `#/brasil` e `#/regiao` / `#/estado` (tipos, marcas e modelos), em `#/municipio/<codigo>-<slug>` as tabelas de composição por tipo, de histórico e de **Marcas e modelos mais comuns**, o **Perfil da frota** em município / estado / região / Brasil e nos comparadores de cidades, estados e regiões, o painel **Favoritas** do mapa e o CSV completo de `#/destaques`; nas tabelas filtráveis (`#/brasil`, `#/estado/<uf>`, `#/regiao/<slug>`, `#/ranking`, `#/ranking/estados`, `#/ranking/municipios`, `#/marca/<slug>`, `#/modelo/<slug>`, `#/municipio/<ibge>`, `#/exclusivos`), o nome do arquivo inclui o slug do termo buscado e o botão fica desabilitado com 0 linhas; nas tabelas com ordenação clicável nos cabeçalhos, o CSV sai na ordem ativa
- **Salvar imagem** / **Copiar imagem** (PNG do mapa), **Salvar gráfico** / **Copiar imagem** (gráficos de evolução 2013–2026) e **Baixar cartão PNG** / **Copiar imagem** (1200×630 em 2×, tema claro/escuro) nas páginas de município, estado, região, Brasil, marca, modelo, destaques (com recorte região/UF), exclusivos, rankings (municípios, estados e marcas/modelos, com top 5 do recorte), nas 5 abas do Comparador e no painel **Favoritas** do mapa (**Cartão PNG**); Copiar imagem faz fallback para download se a Clipboard API falhar
- **Ir para o conteúdo principal**: skip link que foca `#conteudo-principal` sem alterar o hash SPA; anúncio `aria-live` ao trocar de rota
- **Voltar ao topo**: botão flutuante nas páginas roladas fora do mapa (`scrollY > 400px`), respeitando `prefers-reduced-motion` e oculto na impressão
- **Imprimir / PDF**: layout A4 limpo (`@media print`) nas páginas de relatório
- **Minha cidade**: geolocalização 100% no navegador (Haversine + centróides da malha; sem API externa)
- Foto de modelo sob demanda via Wikidata/Wikimedia Commons quando não está no catálogo
- MapLibre GL JS em **chunk separado** (JS, CSS e worker), carregado só quando o mapa aparece (`src/mapa-preguicoso.ts`)
- **Pesquisa avançada** (`#/pesquisa`): linguagem natural em PT-BR com autocomplete e chips removíveis, comparação de 2 locais, cartograma das 27 UFs e ponte **Ver no mapa**; combine localização com tipo, marca e as dimensões oficiais da SENATRAN (cor, combustível, ano, potência, espécie, restrição); totais por planilha, sem cruzamentos inventados; galeria de **exemplos** e **histórico** de pesquisas recentes (`qc-pesquisa-recentes`)
- **Busca global** (`Ctrl+K` / `⌘K` e Home): entende perguntas em português sobre frota, marcas, modelos, exclusivos (carros ≠ motos), cores, combustíveis e evolução histórica por cidade, estado, região e Brasil; comparações (`"comparar sp e rj"`, `"comparar campinas e curitiba"`, `"norte vs nordeste"`), duelos (`"ferrari vs porsche"`, `"toyota x honda"`) e rankings filtrados (`"cidades com mais carros por habitante"`, `"estados com mais carros"`, `"marcas mais populares"`); também municípios, estados, marcas, páginas e consultas prontas de `#/pesquisa`
- Prefetch inteligente de rotas (hover/foco no nav) e skeletons de carregamento no lugar de «Carregando…»
- Mapa colorido via **feature-state** do MapLibre (sem `setFilter` para o indicador; hover otimizado por quadro), com overhaul mobile (nav compacta + filtros em gaveta / bottom sheet, **barra inferior fixa**, **cartão rápido** no toque, mini composição e favoritar no painel)
- Visual moderno das 6 dimensões SENATRAN (amostras reais de cor e resumo de idade da frota); rankings com busca que preserva a posição oficial e mini-barras proporcionais
- Recuperação de erro de rede com **Tentar novamente**; **Compartilhar** via Web Share API (fallback para copiar o link); cartão PNG 1200×630
- SEO estático (`index.html`, Open Graph, JSON-LD `WebSite`/`SearchAction`, `Dataset`, `FAQPage`, `BreadcrumbList`, `seo-meta.ts`, `sitemap.xml`) atualizado a cada rota hash
- Temas claro/escuro (WCAG AA), atalhos `/` ou `Ctrl+K` / `⌘K` (busca global), `f` (filtro da página ou busca dos presets do mapa), `Esc` (limpa filtro / fecha), `?` (ajuda), `+` / `-` / `0` (zoom do mapa), `a` (cidade aleatória no mapa), `t` (tema), `l` (copiar link / compartilhar), `r` (copiar resumo), `c` (baixar CSV), `p` (baixar cartão PNG; cede a `g p` Pesquisa), `i` (**Inverter ordem**), `s` (**Sortear duelo**; no mapa, **Aleatório** dos presets rápidos), `m` (**Ignorar "Sem modelo informado"**; cede a `g m` Mapa), `v` (favoritar/desfavoritar a cidade atual) e `g` + tecla (navegação, inclusive `g x` Exclusivos e `g p` Pesquisa), manifesto PWA (`public/manifest.webmanifest`)

## Rotas

| Rota                               | Página                                                                                                                                      |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `#/`                               | Mapa                                                                                                                                        |
| `#/pesquisa`                       | Pesquisa avançada da frota                                                                                                                  |
| `#/brasil`                         | Visão geral do Brasil                                                                                                                       |
| `#/brasil/<tema>`                  | Mesma página, rolando à seção (`combustivel`, `cores`, `ano-fabricacao`, `tipos-de-veiculos`, `historico`)                                  |
| `#/regiao/<slug>`                  | Região (ex.: `nordeste`, `centro-oeste`)                                                                                                    |
| `#/regiao/<slug>/<tema>`           | Região + scroll temático (`marcas`, `modelos`, `combustivel`, `cores`, `ano-fabricacao`, `tipos-de-veiculos`, `exclusivos`, `historico`)    |
| `#/estado/<UF>`                    | Estado (ex.: `SP`)                                                                                                                          |
| `#/estado/<UF>/<tema>`             | Estado + scroll temático (mesmos 8 temas da região)                                                                                         |
| `#/municipio/<code>-<slug>`        | Município (ex.: `3550308-sao-paulo`)                                                                                                        |
| `#/municipio/<code>-<slug>/<tema>` | Município + scroll temático (`exclusivos`, `marcas`, `modelos`, `combustivel`, `cores`, `ano-fabricacao`, `tipos-de-veiculos`, `historico`) |
| `#/marca/<slug>`                   | Marca                                                                                                                                       |
| `#/modelo/<marca>/<modelo>`        | Modelo                                                                                                                                      |
| `#/ranking`                        | Ranking de marcas e modelos (também `#/ranking/<uf>`)                                                                                       |
| `#/ranking/municipios`             | Ranking de municípios                                                                                                                       |
| `#/ranking/estados`                | Ranking de estados                                                                                                                          |
| `#/comparar`                       | Comparar cidades                                                                                                                            |
| `#/comparar/estados`               | Comparar estados                                                                                                                            |
| `#/comparar/regioes`               | Comparar regiões                                                                                                                            |
| `#/comparar/marcas`                | Comparar marcas                                                                                                                             |
| `#/comparar/modelos`               | Duelo / comparar modelos                                                                                                                    |
| `#/destaques`                      | Destaques e recordes                                                                                                                        |
| `#/exclusivos`                     | Marcas exclusivas e superesportivos                                                                                                         |
| `#/favoritos`                      | Favoritos tipados (localStorage)                                                                                                            |
| `#/sobre`                          | Sobre os dados e metodologia                                                                                                                |

## Páginas estáticas de SEO

No `npm run build`, depois do Vite, o script [`scripts/gerar-seo-estatico.mjs`](scripts/gerar-seo-estatico.mjs) gera HTML indexável e um `sitemap.xml` em `dist/` (base GitHub Pages: `https://codykoinabox.github.io/quantos-carros/`). Os números e o `lastmod` saem de `public/data/meta.json`, `dim/meta.json` e `mm/indice.json` — competência atual **outubro de 2026** (SENATRAN frota/dimensões + RENAVAM marca/modelo; IBGE malha e população 2026). O sitemap atual tem **3.423 URLs**.

Principais famílias de URLs (caminhos reais, sem hash):

| Família        | Exemplos                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Brasil         | `/brasil/` + 5 temáticas: `/brasil/{combustivel,cores,ano-fabricacao,tipos-de-veiculos,historico}/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| Região         | `/regiao/<slug>/` (5 hubs) + **35** temáticas: `/regiao/<slug>/{marcas,modelos,combustivel,cores,ano-fabricacao,tipos-de-veiculos,historico}/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| Estado         | `/estado/<uf>/` (27 hubs) + **189** temáticas: `/estado/<uf>/{marcas,modelos,combustivel,cores,ano-fabricacao,tipos-de-veiculos,historico}/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Cidade         | `/cidade/<slug>/` (top municípios por frota)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| Marca / modelo | `/marca/<slug>/`, `/marca/<slug>/<uf>/`, `/marca/<slug>/<cidade>/`, `/marca/<slug>/regiao/<regiao>/`, `/modelo/<marca>/<modelo>/` (e variantes por UF/cidade)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| Exclusivos     | `/exclusivos/carros/`, `/exclusivos/motos/` (sempre separados), com `/regiao/`, `/<uf>/` e `/<cidade>/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| Rankings       | `/rankings/`, `/rankings/cidades-mais-carros/`, `/cidades-menos-carros/`, `/carros-por-habitante/`, `/estados-mais-carros/`, `/estados-menos-carros/`, `/estados-carros-por-habitante/`, `/estados-veiculos-por-habitante/`, `/cidades-veiculos-por-habitante/`, `/cidades-mais-motos/`, `/motos-por-habitante/`, `/estados-mais-motos/`, `/estados-motos-por-habitante/`, `/estados-proporcao-motos/`, `/cidades-proporcao-motos/`, `/cidades-mais-caminhoes/`, `/estados-mais-caminhoes/`, `/estados-proporcao-caminhoes/`, `/cidades-proporcao-caminhoes/`, `/cidades-mais-caminhonetes/`, `/estados-mais-caminhonetes/`, `/cidades-mais-onibus/`, `/estados-mais-onibus/`, `/cidades-veiculos-eletricos/`, `/estados-veiculos-eletricos/`, `/cidades-crescimento-frota/`, `/estados-crescimento-frota/`, `/marcas-mais-registradas/`, `/modelos-mais-registrados/` |
| Hubs           | `/marcas/`, `/modelos/`, `/pesquisa/`, `/comparar/`, `/mapa-do-site/` (índice navegável das seções, regiões, estados e temas)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

Cada página estática aponta para a rota hash correspondente da SPA (ex.: `/cidade/sao-paulo/` → `#/municipio/3550308-sao-paulo`; `/regiao/sudeste/combustivel/` → `#/regiao/sudeste/combustivel`; `/estado/sp/marcas/` → `#/estado/SP/marcas`; `/brasil/historico/` → `#/brasil/historico`). A evolução histórica tem páginas SEO estáticas em `/brasil/historico/`, `/regiao/<slug>/historico/` (5) e `/estado/<uf>/historico/` (27). Na SPA, região/estado ainda aceitam `exclusivos` só como scroll; no município, `#/municipio/<cod>/<tema>` (`exclusivos`, `marcas`, `modelos`, `combustivel`, `cores`, `ano-fabricacao`, `tipos-de-veiculos`, `historico`) rola até a seção — sem páginas estáticas extras além das famílias acima. Carros e motos exclusivos nunca compartilham a mesma URL de família.

## Como usar o mapa

O mapa mostra a frota registrada em cada município no mês mais recente (indicado no topo). O
MapLibre GL JS (JS, CSS e worker) fica em chunk separado e só é baixado quando o mapa aparece.

- **No celular**: o cabeçalho fica compacto (navegação rolável + busca), há uma **barra de navegação
  inferior fixa** (Mapa, Pesquisa, Rankings, Exclusivos, Favoritos, Buscar), o toque no mapa abre um **cartão
  rápido** (com **mini composição** da frota e favoritar), e os filtros/presets ficam atrás do botão
  **Filtros** (gaveta / bottom sheet) com badge e resumo dos filtros ativos — o mapa ocupa a maior parte
  da tela desde o primeiro carregamento. `Esc` fecha a gaveta.
- **Presets rápidos**: faixa de um clique no topo do mapa — **Frota total**, **Carros / 1.000 hab.**,
  **Motos (% da frota)**, **Caminhonetes (% da frota)**, **Caminhões (% da frota)**, **Ônibus (% da
  frota)**, **Crescimento 2013→2026**, **Elétricos e híbridos**, **Diesel (% da frota)**, **Alta
  potência (200+ cv)**, **> 500 cv (%)**, **301–500 cv (%)**, **151–200 cv (%)**, **126–150 cv (%)**, **101–125 cv (%)**, **76–100 cv (%)**, **51–75 cv (%)**, **21–50 cv (%)**, **Até 20 cv (%)**, **Flex (%)**, **Gasolina (%)**, **Etanol (%)**, **GNV (%)**, **Financiados
  (%)**, **Coleção (%)**, **Roubo/furto (%)**, **Sem restrição (%)**, **Judicial (%)**,
  **Benefício tributário (%)**, **Leasing (%)**, **Administrativa (%)**, **Reserva de domínio (%)**, **Penhor (%)**, **Baixa alienação judicial (%)**, **Brancos (%)**,
  **Pretos (%)**, **Prata (%)**, **Vermelhos (%)**, **Cinza (%)**, **Azuis (%)**, **Verdes (%)**,
  **Amarelos (%)**, **Marrons (%)**, **Laranjas (%)**, **Beges (%)**, **Dourados (%)**, **Roxos (%)**, **Rosas (%)**, **Grená (%)**,
  **Fantasia (%)**, **Carga (%)**,
  **Mistos (%)**, **Tração (%)**, **Especiais (%)**, **Corrida (%)**, **Passageiros (%)**, **5+ eixos (%)**, **4 eixos (%)**,
  **3 eixos (%)**, **2 eixos (%)**, **1 eixo (%)**, **Híbrido gasolina/elétrico (%)**, **Híbrido flex (%)**, **Híbrido plug-in (%)**, **Flex + GNV (%)**, **Gasolina + GNV (%)**, **Híbrido (%)**, **Híbrido diesel/elétrico (%)**, **Álcool + GNV (%)**, **Elétrico fonte externa (%)**, **Elétrico fonte interna (%)**, **Gasolina / gás natural (%)**, **Gás metano (%)**, **Álcool / gás natural (%)**, **Diesel + GNV (%)**, **Gasogênio (%)**, **GNL (%)**, **Diesel / gás natural (%)**, **Célula de combustível (%)**, **Etanol / elétrico (%)** e **Híbrido + GNV (%)** (81 presets, validados contra `dim/meta.json`). O foco geográfico
  (`?uf=`, `?regiao=` ou `?municipio=`) é preservado.
  A barra tem **pílulas de grupo** com contagem — **Todos** (81), **Geral** (7), **Combustível** (26),
  **Cor** (16), **Espécie** (7), **Restrição** (10), **Potência** (10) e **Eixos** (5) — e uma busca
  (**Filtrar presets…**) que filtra em tempo real, sem diferenciar acentos nem maiúsculas (vários
  termos precisam casar todos). Com grupo ou busca ativos, um contador mostra "N de 81"; sem
  resultados, aparece **Nenhum preset encontrado** com **Limpar filtro**. No mapa, o atalho `f` foca
  essa busca, e `Esc` nela limpa o texto (ou tira o foco se já estiver vazia). O botão
  **Aleatório** sorteia um preset entre os visíveis (respeitando grupo e busca) sem repetir o
  preset atual, e fica desabilitado quando não há outro preset para sortear. O atalho `s`
  também aciona esse botão **Aleatório** no mapa.
- **Tipo de veículo**: escolha Total, Automóvel, Motocicleta, Caminhão etc. na lista acima do mapa.
- **Marca ou modelo**: digite uma marca (ex.: Fiat) ou um modelo (ex.: Volkswagen Gol) no campo
  **Marca ou modelo** para colorir o mapa por esse veículo. Com o filtro ativo aparece também a métrica
  **% da frota** (participação do veículo na frota do município), e o tipo de veículo fica desativado.
  Os dados de cada marca são carregados só quando o filtro é usado. As páginas de marca e de modelo
  têm o link **Ver no mapa**.
- **Mais filtros**: abre dois campos, **Característica** (combustível, cor, potência, espécie, eixos ou
  restrição) e **Valor** (ex.: Elétrico, Vermelha, Acima de 500 cv). O mapa passa a mostrar essa
  categoria, e o arquivo da dimensão só é baixado quando ela é escolhida. Esse filtro é exclusivo com o
  tipo de veículo e com marca/modelo; com ele ativo aparecem as métricas **Total**, **Por 1.000 hab.** e
  **% da frota**, e a linha "Mostrando … · Limpar filtro". Na restrição, "% da frota" usa a frota total
  do município.
- **Total / Por 1.000 hab. / % da frota**: alterna entre a quantidade de veículos, a quantidade por 1.000
  habitantes (população estimada do IBGE) e a participação do tipo escolhido na frota do município
  (`?tipo=motocicleta&metrica=pct` ou `?tipo=caminhonete&metrica=pct`). Legenda, balão e **Salvar
  imagem** usam `%`. Com **Total** selecionado (sem marca/modelo nem dimensão), **% da frota** fica
  desabilitada. As faixas de cor são recalculadas a cada seleção.
- **Período**: para Total, Automóvel, Motocicleta, Caminhão e Ônibus, abre uma linha do tempo com um
  controle deslizante (dezembro de cada ano, de 2013 a 2025, e os meses de nov/2025 a out/2026) e um
  botão ▶ que anima ano a ano. A opção **Crescimento 2013 → 2026** colore o mapa pelo crescimento
  percentual da frota, numa escala divergente (vermelho = queda). Municípios sem dados no período
  (Boa Esperança do Norte/MT antes de nov/2025) ficam cinza, com "sem dados neste período" no balão.
  Os arquivos históricos só são baixados quando o período é aberto ou vem na URL (`?mes=2015-12` ou
  `?comparar=2013-12`).
- **Recorte**: aproxima o mapa de uma região ou de um estado (ou volta para **Brasil todo**). O recorte
  fica na URL (`?uf=SP`, `?regiao=nordeste` ou `?municipio=3550308`) e pode ser combinado com os outros
  filtros. Com um município em foco, ele ganha um contorno escuro; com um estado ou região, o resto do
  país fica esmaecido. O banner de foco (`.foco-mapa`) mostra o lugar, um resumo compacto da frota
  (veículos, por 1.000 hab. e, em UF/região, nº de municípios e % do Brasil), link para a página dele e
  **Ver Brasil todo**, que volta à visão do país inteiro. O atalho **Ver ranking** abre
  `#/ranking/municipios` preservando tipo de veículo, métrica, crescimento/elétricos e o foco
  geográfico (com município em foco, usa a UF da cidade). As páginas de cidade, estado, região e os
  Rankings têm o link **Ver no mapa**, que abre o mapa já com os mesmos filtros.
- **Minha cidade**: sob o seu clique (Mapa, Busca Global `Ctrl+K` e `#/pesquisa`), pede a localização
  ao navegador e encontra o município brasileiro mais próximo pelos centróides da malha local
  (Haversine em `src/minha-cidade.ts`, carregado sob demanda). As coordenadas não saem do dispositivo
  e não há API externa de geocodificação; posições a mais de 250 km do Brasil são rejeitadas.
- **Cidade aleatória**: na barra de ações do mapa, sorteia um município (evita o do painel aberto
  ou em foco), abre o painel e dá zoom — o mesmo fluxo de Minha cidade. Atalho de teclado **`a`**.
  No cartão do município selecionado (desktop e mobile) há **mini composição** da frota (barra
  empilhada compacta), **Favoritar**, **Copiar resumo** e, quando não é a própria capital do
  estado, o atalho **Comparar com \<Capital\>**.
- **Zoom do mapa**: atalhos `+` / `=` (aproximar), `-` (afastar) e `0` (voltar à visão do Brasil),
  além do zoom por recorte de região/UF/município.
- **Salvar imagem** / **Copiar imagem**: exporta o mapa atual em PNG (título, legenda e fonte) ou
  copia para a área de transferência (com fallback automático para download). **Copiar link** copia
  a URL com o estado completo dos filtros.
- **Modo escuro**: o botão de sol/lua no canto direito do cabeçalho alterna entre o tema claro e o
  escuro. Sem escolha, o site segue a preferência do sistema (`prefers-color-scheme`) e acompanha
  mudanças dela ao vivo. A escolha fica salva no navegador (`localStorage`, chave `qc-tema`), e um
  script no `<head>` aplica o tema e a `theme-color` antes da primeira pintura, sem piscar. O mapa,
  os gráficos e todas as páginas usam o mesmo tema.
- **Atalhos**: `/` ou `Ctrl+K` / `⌘K` abre a busca global (também na Home; perguntas em PT-BR sobre frota, marcas, modelos, exclusivos, cores, combustíveis, evolução histórica, comparações entre estados/regiões, duelos de marcas/modelos e rankings filtrados); `f` foca o filtro da página atual (`#/brasil`,
  `#/municipio`, rankings, estado, região, exclusivos, marca, modelo, `#/destaques`) ou, no mapa,
  a busca dos presets rápidos; `Esc` limpa
  o filtro de tabela com texto (ou tira o foco se já estiver vazio) e, fora dele, fecha a janela
  de ajuda, a lista da busca, os painéis do mapa (Mais filtros / Período) e o cartão da cidade,
  nessa ordem; `?` abre ou fecha a ajuda de atalhos (também pelo link **Atalhos (?)** no rodapé);
  `+` / `=` aproximam o mapa, `-` afasta e `0` reseta a visão para o Brasil; `a` sorteia uma
  **Cidade aleatória** no mapa; `t` alterna o tema claro/escuro; `l` copia o link da página; `r`
  copia o resumo da página ou da cidade selecionada no mapa; `c` baixa o CSV da visão atual; `p`
  baixa o cartão PNG da visão atual (cede a `g p` Pesquisa); `i` aciona **Inverter ordem** e `s` aciona **Sortear duelo**
  (nos 5 comparadores e em `#/exclusivos`, quando o botão está visível) ou, no
  mapa, o botão **Aleatório** dos presets rápidos; `m`
  alterna **Ignorar "Sem modelo informado"** (`?com_modelo=1`; cede ao acorde `g m` Mapa); `v`
  favorita ou desfavorita a cidade atual (`#/municipio/<ibge>` ou a seleção do mapa); `g` +
  tecla navega em ~0,8 s — `g m` mapa, `g b` Brasil, `g r` ranking de marcas e modelos,
  `g u` ranking de municípios, `g e` ranking de estados, `g c` comparador, `g d` destaques,
  `g x` exclusivos, `g p` pesquisa, `g s` sobre.
- Passe o mouse sobre um município (ou toque, no celular) para ver a quantidade do tipo escolhido,
  o valor por 1.000 habitantes e a população.
- A seleção fica na URL, então o link pode ser compartilhado, por exemplo
  `?tipo=motocicleta&metrica=por-1000-habitantes`,
  `?tipo=motocicleta&metrica=pct` (% da frota) ou
  `?marca=volkswagen&modelo=gol&metrica=pct`. O filtro de característica usa
  `?dim=combustivel&valor=eletrico&metrica=pct`, e os links **Ver no mapa** da página da cidade
  levam a ele. O slug antigo `metrica=percentual-da-frota` continua sendo aceito.

Ao clicar em um município abre a página da cidade, com veículos por tipo (cada tipo liga ao Ranking
de municípios filtrado por `&uf=` e `&tipo=`), **Marcas e modelos mais comuns** (filtro
instantâneo `type="search"` por marca/modelo, insensível a acentos, contagem ao vivo, **Limpar
filtro**, CSV do recorte (slug da busca no arquivo; botão desabilitado com 0 linhas) e atalho `f`;
persiste em `?q_marcas=` / `?q_modelos=` via `replaceState`; ordenáveis pelos cabeçalhos, com
**Baixar CSV** na ordem ativa, `?ord_marcas=` / `?ord_modelos=` na URL e **Comparar top 3** em
cada lista;
nas listas completas **Ver todas as marcas** e **Ver todos os modelos**, filtro **Exclusivas** —
**Carros exclusivos** / **Motos exclusivas** — quando há alguma no catálogo), seções **Carros
exclusivos** e **Motos exclusivas** na cidade (chips com
quantidade, **Comparar top 3** / **Comparar as 2** quando há ≥ 2 e link para `#/exclusivos`; some
o grupo vazio), idade da frota, ano de fabricação e
ano do modelo, combustível, cor, potência, espécie, eixos e restrições. As seções de combustível,
cor e demais características comparam a cidade com o estado e o Brasil; o **Perfil da frota**
(combustível, cor, idade, potência, espécie, eixos e restrições) tem **Baixar CSV**. Há também a barra empilhada de **Composição da
frota** (cinco grupos SENATRAN: Automóveis, Motos e motonetas, Caminhonetes e utilitários,
Caminhões e ônibus, Outros), a tabela **Veículos por tipo** (ordenável pelos cabeçalhos, com
**Baixar CSV** na ordem ativa), a tabela **Posição no ranking** (total, veículos e **Automóveis
por 1.000 hab.**; cada posição abre `#/ranking/municipios` no estado ou no Brasil), **Frota
parecida no estado** (até 6 chips de municípios vizinhos por frota, com atalho **Comparar com
semelhantes**), **Cidades de porte parecido** (até 4 municípios próximos em população ou frota,
com estrela compacta `soIcone`), **Favoritar** (estrela, até 20 favoritos tipados em `qc-favoritos`),
**Outro município** (sorteia outra cidade do Brasil), **Comparar com \<Capital\>** (omitido na
própria capital do estado; também no painel do mapa), **Copiar resumo**, **Baixar CSV** e
**Baixar cartão PNG** / **Copiar imagem** (1200×630). O cartão do mapa também permite favoritar. Esses arquivos (`public/data/dim/`) só são
baixados quando uma página de cidade é aberta. A seção **Evolução da frota (2013–2026)** mostra um
gráfico da série histórica, com visão anual ou dos últimos 12 meses, escolha do tipo, crescimento
comparado com o estado e o Brasil, **Salvar gráfico** / **Copiar imagem** (PNG) e a tabela de
números ordenável pelos cabeçalhos com **Baixar CSV** na ordem ativa (o gráfico permanece
cronológico); ela baixa `historico/meta.json`, `historico/nacional.json` e o arquivo da UF só na
página da cidade.

## Busca, Recentes e Favoritas

A busca do topo acha municípios, estados, regiões, marcas, modelos, Brasil, destaques e
**Marcas exclusivas** (`#/exclusivos`), além das cinco categorias (`#/exclusivos?cat=`) e dos
países de origem (`#/exclusivos?pais=<slug>`), por termos como "exclusivos", "superesportivos",
"alto luxo", "luxo", "raridades" e aliases como "italianos", "britânicos", "alemães",
"americanos", "chineses", "franceses", "holanda", "brasileiros", "japoneses" e "coreanos".
Com o campo vazio e focado aparecem:

- **Favoritas**: até 20 favoritos tipados (municípios, estados, regiões, marcas, modelos e consultas
  de `#/pesquisa`) salvos no navegador (`localStorage`, chave `qc-favoritos`), com estrela na página
  da cidade ou no painel do mapa; estrela compacta (`soIcone`, `aria-label` contextual, oculta em
  `@media print`) também nas fichas de `#/comparar`, na tabela de `#/ranking/municipios`, nas
  tabelas de municípios em `#/estado/<uf>`, `#/regiao/<slug>`, `#/marca/<slug>`, `#/modelo/<slug>`,
  `#/exclusivos` (Carros e Motos separados), em **Cidades de porte parecido**, nas linhas de
  municípios dos cartões de `#/destaques` e nas sugestões de município da busca do topo; com 2 ou
  mais, o botão **Comparar** abre o comparador com até 3 delas; com 3 ou mais favoritas distintas,
  **Sortear duelo** sorteia duas delas e abre `#/comparar?cidades=...`; no painel, **Compartilhar** /
  **Copiar link** (1 cidade → `#/municipio/...`; 2–3 → `#/comparar?cidades=...`), **Copiar resumo**,
  **Cartão PNG** (1200×630), **Baixar CSV** e **Limpar** (confirmação inline de dois cliques:
  **Limpar** → **Confirmar?**, sem `window.confirm`; só com 2+ favoritas) exportam ou limpam a lista
  de favoritos.
- **Recentes**: até 6 destinos visitados pela busca (`qc-busca-recentes`), também só no aparelho.
- **Sugestões rápidas**: atalhos curados quando ainda não há recentes.

Nada disso sai do navegador (ver Privacidade em `#/sobre`). A página **`#/favoritos`** lista e
filtra todos os favoritos tipados (municípios, estados, regiões, marcas/modelos e pesquisas), com
atalhos para comparar, duelar e limpar — sem baixar dados da rede.

Nas páginas de marca (`#/marca/<slug>`) e de modelo (`#/modelo/<marca>/<slug>`), marcas do catálogo
de exclusivos ganham o selo clicável **Exclusivos · categoria** (com origem clicável para
`#/exclusivos?pais=<slug>` e, se a frota nacional for < 10, o badge **Raridade no Brasil**). Na
página da marca, a faixa **Outras marcas** da mesma categoria lista rivais com frota > 0, com
**Comparar com concorrentes** e link para o catálogo; no topo há também **Outra marca exclusiva**
(sorteia outra do catálogo) e, fora do catálogo, **Outra marca** (sorteia outra do Brasil); na
seção de modelos, **Ignorar "Sem modelo informado"** (`?com_modelo=1` ligado por padrão; `?com_modelo=0`
mostra todos; o total SENATRAN da marca permanece intacto nos KPIs; só aparece quando a marca tem
entradas genéricas) atualiza tabela, resumo, Comparar top 3, CSV e cartão PNG e propaga o filtro
nos links para `#/comparar/marcas` e de volta a `#/exclusivos`; marcas fora do catálogo ganham **Marcas de porte
parecido** (até 6 chips, **Comparar com marcas vizinhas** e link para `#/ranking`). Nas duas
páginas, **Por estado** e **Por região** são ordenáveis pelos cabeçalhos (com **Baixar CSV** na
ordem ativa e `?ord=` na URL, preservando `?q=` / `?com_modelo=1`; o seletor **Ordenar por**
continua para métricas avançadas) e **Estado aleatório**, **Sortear duelo**, **Comparar top 3
estados** / **Comparar top 3 regiões** acompanham a ordenação; **Por região** lista as 5
macrorregiões (total, %, por 100 mil hab., respeitando `?com_modelo=1`). Na página da marca, a
tabela de modelos também é ordenável pelos cabeçalhos (com **Baixar CSV** na ordem ativa e
`?ord=`), e a seção **Modelos da marca** tem **Modelo aleatório** (abre um modelo do recorte)
e **Sortear duelo** (dois modelos distintos para `#/comparar/modelos`; oculto com menos de 2
modelos válidos), sempre sem `"Sem modelo informado"` e acompanhando o recorte filtrado da lista. Na página do modelo, **Outro modelo** (sorteia outro do Brasil, sempre sem `"Sem modelo
informado"`), **Outros modelos da marca** (até 6 mais populares, **Comparar modelos da marca** e
link para `#/marca/<slug>`) e **Modelos de porte parecido** (outras marcas, ignorando `"Sem
modelo informado"`, com **Comparar com semelhantes**). As duas páginas têm **Copiar resumo**
(respeitando `?com_modelo=1` na marca). A lista completa **Ver todas as N cidades** nessas páginas
tem filtro instantâneo por cidade/UF (`type="search"`, insensível a acentos, contagem ao vivo e
**Limpar filtro**; `?q=` via `replaceState`, preservando `?com_modelo=1`), ordenação clicável nos
cabeçalhos (com **Cidade aleatória**, **Sortear duelo**, **Comparar top 3 cidades** / **Comparar
top 2 cidades** e **Baixar CSV** na ordem ativa — slug da busca no arquivo; botão desabilitado com
0 linhas —, respeitando `?com_modelo=1`; `?ord=` na URL; no celular, **Ordenar por**), estrela
compacta (`soIcone`) ao lado de cada município, filtros por **Estado (UF)** (UFs presentes, A–Z,
padrão “Todos os estados”) e **Só favoritas** (via `qc-favoritos`).

A página do modelo mostra uma foto do modelo (quando há), com autor e licença e link para o
Wikimedia Commons. As listas de modelos nas páginas de marca, de ranking e da cidade mostram
miniaturas. O arquivo `mm/fotos.json` só é baixado nessas páginas, depois que o conteúdo aparece,
e a página inicial não o baixa.
Quando o modelo não está em `mm/fotos.json`, só a página do modelo procura uma foto na hora no
Wikidata (item do modelo e imagem P18) e no Wikimedia Commons (autor e licença), direto do
navegador (`src/fotos-runtime.ts`), com as mesmas regras do pipeline: o item precisa ser um modelo
de veículo com o nome da marca e do modelo, e a foto precisa ser JPG, PNG ou WebP com licença
livre. O resultado (inclusive quando não há foto) fica guardado no navegador por alguns dias. Se
não houver foto válida ou a consulta falhar, a página aparece sem foto. Não há backend nem
rastreamento nessa consulta.

## Rankings

O link **Rankings** no topo leva a `#/ranking`, com três abas:

- **Marcas e modelos** (`#/ranking` e `#/ranking/sp` para um estado): marcas e modelos mais comuns no
  Brasil ou em cada estado. Na visão geral, **Comparar top 3** ao lado de Marcas/Modelos mais comuns.
  A seção **Explorar o ranking** tem **presets rápidos** acima dos filtros (**Marcas mais comuns**,
  **Modelos mais comuns**, **Modelos mais novos**, **mais antigos**, **mais importados** e **mais
  espalhados**; em UF só os 2 por quantidade) e permite escolher marcas ou modelos, ordenar por
  mais comuns, mais novos ou mais antigos (idade média), mais importados (% importados) e mais
  espalhados (nº de municípios), filtrar por frota mínima (1.000, 10.000 ou 50.000 veículos),
  escolher **Todas** / **Só carros exclusivos** (`?exclusivas=1`, legado) / **Só motos exclusivas**
  (`?exclusivas=motos`; o piso automático de 10 mil fica desligado para não esconder marcas raras),
  na aba Modelos marcar **Ignorar "Sem modelo informado"** (`?com_modelo=1`, desligado por padrão)
  e filtrar pelo nome sem acentos (`type="search"`, contagem ao vivo, **Limpar filtro**, CSV na
  ordem filtrada, `?q=` via `replaceState` e posição real mantida no ranking completo). A tabela
  mostra 50 itens, com **Mostrar mais** (100, 200 e depois todos). Acima dela, uma faixa de
  **resumo agregado do recorte** (`.rm-resumo-recorte`) mostra total de itens, veículos somados,
  `%` da frota e (no Brasil com detalhes carregados) idade média ponderada e `%` de importados. A
  tabela é ordenável pelos cabeçalhos (`aria-sort`; **Baixar CSV** na ordem ativa — slug da busca
  `?q=` no nome do arquivo; botão desabilitado com 0 linhas; ordenação em `?ord=`). **Comparar top
  2/3** (rótulo dinâmico; acompanha filtro e ordenação; em modelos nunca inclui `"Sem modelo
informado"`) abre o comparador com os primeiros do ranking filtrado, **Copiar resumo** monta um
  texto curto com o top do recorte, **Baixar CSV** salva o ranking filtrado inteiro, **Marca
  aleatória** (aba marcas) / **Modelo aleatório** (aba modelos; sempre exclui `"Sem modelo
informado"`) sorteiam um item do recorte filtrado, **Sortear duelo** abre o comparador com 2
  itens distintos do recorte (em modelos nunca inclui `"Sem modelo informado"`; oculto com menos
  de 2 elegíveis), e **Baixar cartão PNG** / **Copiar imagem** (1200×630) mostra o top 5 do
  recorte com barras proporcionais, filtros e resumo — resumo, CSV, cartão e Comparar top 2/3
  refletem o filtro de exclusivas e o `?com_modelo=1` quando ativos (sem misturar carros e motos). Os filtros ficam na URL, por exemplo
  `#/ranking?tipo=modelos&ord=idade&min=10000&q=volkswagen`,
  `#/ranking?tipo=marcas&exclusivas=1`, `#/ranking?tipo=marcas&exclusivas=motos` ou
  `#/ranking?tipo=modelos&com_modelo=1`. Nas ordens por idade ou importados, a frota mínima
  automática é 10.000 veículos se você não escolher outra. Idade, importados e municípios vêm dos
  arquivos de marca (`mm/marcas/`), baixados só quando uma dessas ordens é escolhida; no ranking
  de um estado só a ordem por quantidade está disponível, porque os arquivos por estado não trazem
  esses dados. Sem parâmetros na URL, a página continua igual.
- **Municípios** (`#/ranking/municipios`): ranking de todos os 5.571 municípios por total de veículos,
  veículos, automóveis ou motocicletas por 1.000 habitantes, **% de motocicletas na frota**
  (`motos-pct`), crescimento da frota de 2013 a 2026 (%) ou participação de elétricos e híbridos na
  frota (%). **Presets rápidos** acima dos filtros (**Maior frota**, **Carros / 1.000 hab.**,
  **Motos (% da frota)**, **Caminhões (% da frota)**, **Crescimento 2013–2026**, **Elétricos e
  híbridos**) preservam região, UF e porte. Chips de **Grande Região** (Todas, Norte, Nordeste,
  Centro-Oeste, Sudeste, Sul) e busca instantânea sem acento preservam a posição oficial `#N`.
  Filtro **Tipo de veículo** (os 22 tipos SENATRAN, incluindo Total): com um tipo específico, os
  indicadores viram total daquele tipo, por 1.000 hab. ou **% da frota** (`tipo-pct`,
  `&tipo=caminhao`). Demais filtros: **Região** (`&regiao=nordeste`), estado, **Porte** / faixa
  populacional (`&porte=ate-20k|20k-100k|100k-500k|acima-500k`), população mínima
  (`&pop=10000|50000|100000|500000`), filtro instantâneo por município/UF (`type="search"`,
  insensível a acentos, contagem ao vivo, **Limpar filtro**, CSV sincronizado; `?q=` via
  `replaceState`; preserva a posição real `#N`) e **Só favoritas**. Cada município tem estrela
  compacta de favoritar (`soIcone`). A tabela mostra 50 municípios por vez, com **Mostrar mais**. Acima dela, uma faixa de **resumo agregado do recorte** soma
  população, frota total ou do tipo selecionado, taxa agregada real por 1.000 hab. e `%` da frota
  do Brasil conforme os filtros ativos. A tabela é ordenável pelos cabeçalhos (`aria-sort`;
  **Baixar CSV** na ordem ativa — slug da busca `?q=` no nome do arquivo; botão desabilitado com 0
  linhas; ordenação em `?ord=`). **Comparar top 2/3 cidades** (acompanha filtro e ordenação),
  **Cidade aleatória**, **Sortear duelo** (2 municípios distintos do recorte; oculto com menos de
  2 elegíveis), **Copiar resumo**, **Ver no mapa** (URL canônica do mapa com tipo/foco), **Baixar
  CSV** e **Baixar cartão PNG** / **Copiar imagem** (1200×630, top 5 do recorte com barras
  proporcionais, filtros e resumo) usam o ranking filtrado (UTF-8 com BOM, separado por `;`; o CSV
  inclui o tipo quando ≠ Total). Exemplo:
  `#/ranking/municipios?tipo=caminhao&indicador=tipo-pct&regiao=sudeste&porte=acima-500k&ord=municipio&q=curitiba`.
- **Estados** (`#/ranking/estados`): os 27 UFs pelos mesmos indicadores (incluindo `% de motocicletas
na frota` e o filtro **Tipo de veículo** com total / por 1.000 hab. / `% da frota`), com os mesmos
  **presets rápidos** (preservam a região), chips de **Grande Região**, filtro por região e ordem
  crescente/decrescente, e filtro instantâneo por estado/UF (`type="search"`, insensível a acentos,
  contagem ao vivo, **Limpar filtro**, CSV sincronizado; `?q=` via `replaceState`; preserva a
  posição real no ranking). Também há **resumo agregado do recorte** (atualiza com Região,
  Indicador e Tipo). A tabela é ordenável pelos cabeçalhos (`aria-sort`; **Baixar CSV** na ordem
  ativa — slug da busca `?q=` no nome do arquivo; botão desabilitado com 0 linhas; ordenação em
  `?ord=`). **Comparar top 2/3 estados** (acompanha filtro e ordenação), **Copiar resumo**,
  **Estado aleatório** (respeitando o filtro ativo; só com ≥ 2 estados no recorte), **Sortear
  duelo** (2 UFs distintas do recorte; oculto com menos de 2 elegíveis), **Ver no mapa**, **Baixar
  CSV** e **Baixar cartão PNG** / **Copiar imagem** (1200×630, top 5 do recorte) usam o ranking
  filtrado. Exemplo: `#/ranking/estados?tipo=onibus&indicador=tipo-pct&regiao=nordeste&ord=valor-asc&q=rio`.

Os filtros da URL (indicador, tipo, região, UF, porte, pop, `?ord=` e busca `?q=`) podem ser
compartilhados; **Só favoritas** fica só na interface. Não há arquivos de dados novos: o crescimento
só baixa `historico/tipo/total.json` (ou a série nacional, na aba Estados) quando é escolhido, e
elétricos e híbridos só baixam `dim/meta.json` e `dim/mapa/combustivel.json`. Boa Esperança do Norte
(MT), criado depois de 2013, fica fora do ranking de crescimento de municípios, com uma nota.

## Comparar

A página **Comparar** (`#/comparar`), com link no topo, tem cinco abas: **Cidades**, **Estados**
(`#/comparar/estados`), **Regiões** (`#/comparar/regioes`), **Marcas** (`#/comparar/marcas`) e
**Modelos** (`#/comparar/modelos` — também chamado **Duelo de Modelos**). Nas abas geográficas
(cidades, estados e regiões), com 2+ itens, há **resumo automático** (“Em resumo”) e **Exportar
CSV** da tabela comparativa (frota, população, por 1.000 hab., tipos principais e mês de
referência).

**Cidades** coloca até 3 municípios lado a lado: resumo geral (total, população, por 1.000
habitantes e posição no estado e no Brasil), **Composição da frota** comparativa (barra empilhada
por cidade, com legenda compartilhada), distribuição por tipo de veículo (cada tipo abre o Ranking
de municípios filtrado, com o recorte geográfico da comparação quando há), evolução da frota de
2013 a 2026 num mesmo gráfico (em índice 2013 = 100 ou em total absoluto, com o crescimento de cada
cidade e **Salvar gráfico** / **Copiar imagem**), marcas, modelos e idade da frota, tabelas lado a
lado de **Carros exclusivos** e **Motos exclusivas** (total, marcas distintas e até 12 marcas de
cada grupo, com destaque do líder e link para `#/exclusivos`; some o grupo vazio) e a seção
**Perfil da frota**, que compara todas as 6 dimensões da SENATRAN (combustível, cor, potência,
espécie, eixos e restrições), com **Baixar CSV** lado a lado. As tabelas numéricas destacam o **líder por linha** (`cmp-lider`).
As cidades ficam na URL, por exemplo `#/comparar?cidades=3550308,3304557`. Nas fichas, estrela
compacta de favoritar/desfavoritar (`soIcone`, `aria-label` contextual). Com favoritas salvas, chips **Suas
favoritas** adicionam cidades à comparação (e **Comparar favoritas** quando nenhuma está
escolhida).
**Sortear municípios** escolhe 2 distintas; **Inverter ordem** (com ≥ 2) reverte a lista na URL
preservando os demais parâmetros. Com ≥ 2 UFs distintas na seleção, o atalho **Comparar os
estados (UF × …)** sobe a comparação para `#/comparar/estados`. A página de cada cidade tem o
botão **Comparar com outra cidade** e, quando não é a própria capital do estado, **Comparar com
\<Capital\>** (também no painel do mapa).

**Estados** compara até 3 UFs: resumo (região, municípios, população, total, por 1.000 hab.,
crescimento 2013 → 2026), **Composição da frota** comparativa, evolução multi-linha, frota por tipo
(cada tipo abre o Ranking de estados filtrado), top 5 marcas/modelos, as mesmas tabelas de
**Carros exclusivos** / **Motos exclusivas** lado a lado, com o mesmo destaque do líder por linha,
e a seção **Perfil da frota** com todas as 6 dimensões da SENATRAN (combustível, cor, potência,
espécie, eixos e restrições) e a idade da frota, com **Baixar CSV** lado a lado.
**Sortear estados** escolhe 2 UFs distintas; **Inverter ordem** (com ≥ 2) reverte a lista na URL.
Com ≥ 2 regiões distintas na seleção, o atalho **Comparar as regiões (…)** sobe a comparação para
`#/comparar/regioes`. Com ≥ 2 capitais resolvidas na seleção, o atalho **Comparar as capitais (…)**
desce a comparação para `#/comparar`. Exemplo: `#/comparar/estados?itens=SP,RJ,MG`. A página do
estado tem o link **Comparar**.

**Regiões** compara até 5 macrorregiões: resumo (UFs, municípios, população, total, por 1.000 hab.,
participação no Brasil, crescimento), **Composição da frota** comparativa, evolução multi-linha,
frota por tipo (cada tipo abre o Ranking de estados filtrado), top marcas/modelos, as mesmas
tabelas de **Carros exclusivos** / **Motos exclusivas** lado a lado, com destaque do líder por
linha, e a seção **Perfil da frota** com todas as 6 dimensões da SENATRAN (combustível, cor,
potência, espécie, eixos e restrições) e a idade da frota, com **Baixar CSV** lado a lado. **Sortear regiões** escolhe 2 distintas;
**Inverter ordem** (com ≥ 2) reverte a lista na URL; o atalho **Todas as 5 regiões** preenche a comparação com as cinco macrorregiões. Com ≥ 2
estados líderes distintos na seleção, o atalho **Comparar estados líderes (…)** desce a
comparação para `#/comparar/estados`. Exemplo: `#/comparar/regioes?itens=sudeste,nordeste`. A
página da região tem o link **Comparar**.

**Marcas** e **Modelos** comparam até 3 itens lado a lado: fotos dos modelos (quando há no
catálogo), resumo geral (total, % da frota brasileira, por 1.000 habitantes, posição no ranking
nacional, idade média, % importados e municípios onde aparece), distribuição por região e os 5
estados e 5 municípios com mais veículos de cada um, com destaque do líder por linha. Marcas do
catálogo de exclusivos ganham selo clicável de categoria e país de origem (o país leva a
`#/exclusivos?pais=<slug>`); há exemplos prontos (Ferrari × Lamborghini × Porsche; Porsche 911 ×
Ferrari 458), **Sortear duelo** (2 marcas ou 2 modelos distintos, preferindo frota relevante; em
marcas preserva `?com_modelo=1` e os demais parâmetros da URL; em modelos nunca sorteia `"Sem
modelo informado"`), **Inverter ordem** (com ≥ 2, preservando os query params) e link para
`#/exclusivos` quando a comparação inclui algum exclusivo. Em **Modelos**, com ≥ 2 marcas
distintas na seleção, o atalho **Comparar as marcas (…)** sobe a comparação para
`#/comparar/marcas` (preservando `?com_modelo=1`). Em **Marcas**, com ≥ 2 modelos líderes reais
(sempre sem `"Sem modelo informado"`), o atalho **Comparar modelos líderes (…)** desce a
comparação para `#/comparar/modelos` (preservando `?com_modelo=1`). Em **Marcas**, com ≥ 2 itens
e alguma entrada genérica, **Ignorar "Sem modelo informado"** (`?com_modelo=1`, desligado por
padrão) recalcula totais, participação, geografia e tops e fica refletido no **Baixar CSV** e no
**Baixar cartão PNG**; o filtro propaga automaticamente nos links entre `#/exclusivos`,
`#/marca/<slug>` e `#/comparar/marcas`. Exemplo: `#/comparar/marcas?itens=volkswagen,fiat,chevrolet`,
`#/comparar/marcas?itens=bugatti,ferrari&com_modelo=1` e
`#/comparar/modelos?itens=volkswagen/gol,fiat/uno,chevrolet/onix`. As páginas de marca e de modelo
têm **Comparar com outra marca** / **Comparar com outro modelo**; nas tabelas **Por estado** e
**Por região**, cabeçalhos clicáveis (com **Baixar CSV** na ordem ativa; o seletor **Ordenar por**
continua para métricas avançadas) e **Estado aleatório**, **Sortear duelo**, **Comparar top 3
estados** / **Comparar top 3 regiões** (ou 2) acompanham a ordenação; em **Cidades com mais**,
**Comparar top 3** (Em quantidade e Por 1.000 habitantes) e, na lista completa, filtros **Estado
(UF)** e **Só favoritas** (CSV da lista completa com slug da busca `?q=` e botão desabilitado com
0 linhas); na página da marca, a tabela de modelos é ordenável pelos cabeçalhos e **Comparar top
3 modelos** (ou 2) na seção Modelos da marca.

Com 2 ou mais itens, **Copiar resumo**, **Baixar CSV** e **Baixar cartão PNG** / **Copiar imagem**
(1200×630) exportam a comparação (incluindo o filtro `com_modelo` quando ativo na aba Marcas). Os
atalhos `i` (**Inverter ordem**) e `s` (**Sortear duelo** / sorteio equivalente) funcionam nas 5
abas quando o botão correspondente está visível. Não há arquivos de dados novos: o comparador
reusa os arquivos das outras páginas, baixados só quando aberto, e o código fica em chunks
separados que a página inicial não baixa.

## Páginas de estado e de região

Cada estado tem uma página (`#/estado/SP`, `#/estado/CE`…) e cada região também
(`#/regiao/norte`, `#/regiao/nordeste`, `#/regiao/sudeste`, `#/regiao/sul`, `#/regiao/centro-oeste`).
A sigla do estado e o nome da região não diferenciam maiúsculas. As páginas mostram:

- resumo com comparação com o Brasil (total, população, por 1.000 habitantes, participação na frota
  brasileira, posições clicáveis — no estado, nacional e na própria região abrem
  `#/ranking/estados`; na região, entre regiões abrem `#/brasil` — e número de municípios) e um
  "Em resumo" em frases curtas;
- barra empilhada de **Composição da frota** (Automóveis, Motos e motonetas, Caminhonetes e
  utilitários, Caminhões e ônibus, Outros);
- distribuição pelos 21 tipos de veículo (ordenável pelos cabeçalhos, com **Baixar CSV** na ordem
  ativa; cada tipo abre o Ranking de municípios já filtrado por tipo e, na região/estado, pelo
  escopo geográfico), comparada com o Brasil;
- evolução da frota de 2013 a 2026, com visão anual ou dos últimos 12 meses, escolha do tipo,
  comparação com o Brasil (em índice ou em total) e **Salvar gráfico** / **Copiar imagem**;
- os 10 municípios com mais veículos e os 10 com mais veículos por 1.000 habitantes, com atalho
  **Comparar top 3** (ou 2) separado em **Em quantidade** e **Por 1.000 habitantes**;
- tabela com filtro instantâneo e ordenável de **todos** os municípios (nome + estrela compacta
  `soIcone`, veículos, por 1.000 hab., população; `type="search"`, insensível a acentos, contagem
  ao vivo e **Limpar filtro**; `?q=` via `replaceState`; ordenação em `?ord=`), com filtro por
  **Porte** populacional (Até 20 mil, 20–100 mil, 100–500 mil, Acima de 500 mil) e **Só favoritas
  (N)** quando há favoritas no lugar; na região, também filtro por UF e a tabela **Estados da
  região** (ordenável, com **Estado aleatório**, **Sortear duelo** e **Comparar top 3 estados**
  acompanhando a ordenação);
  com filtro ativo (busca, UF, porte ou favoritas), uma faixa de **resumo agregado do recorte**
  soma população, frota, taxa real por 1.000 hab. e `%` da frota do estado/região;
  **Cidade aleatória**, **Sortear duelo**, **Comparar top 3 cidades** / **Comparar top 2 cidades**
  e **Baixar CSV** usam a lista filtrada/ordenada ao vivo (slug da busca `?q=` no nome do arquivo;
  botão desabilitado com 0 linhas);
- marcas e modelos mais comuns (ordenáveis pelos cabeçalhos, com **Baixar CSV** na ordem ativa),
  com miniaturas e **Comparar top 3** em cada lista;
- seções **Carros exclusivos** e **Motos exclusivas** no estado / na região (mesma seção compacta
  da cidade: chips, **Comparar top 3** / **Comparar as 2** e link para `#/exclusivos`; some o
  grupo vazio);
- na página do estado, **Outros estados da região** (até 4, ordenados por porte populacional),
  com comparação 1×1 e atalho 1-clique para `#/comparar/estados`, **Estados de frota parecida**
  (até 6 chips no ranking nacional, com **Comparar com semelhantes**) e **Outro estado** (sorteia
  outra UF do Brasil);
- na página da região, **Outras regiões do Brasil** (chips das outras 4 ordenadas por frota
  total), atalho **Comparar regiões** para `#/comparar/regioes` (atual + 2 mais próximas em
  frota, no limite do comparador) e **Outra região** (sorteia outra macrorregião);
- **Município aleatório** na barra de ações (sorteia um município do estado ou da região; omitido
  em UFs com 1 município, como o DF);
- **Perfil da frota** (combustível, cor, idade, potência, espécie, eixos e restrições — todas as 6 dimensões da SENATRAN mais a idade —, comparados com o Brasil), com **Baixar CSV** das 6 dimensões e da idade;
- **Copiar resumo**, **Baixar CSV**, **Baixar cartão PNG** / **Copiar imagem**, link **Comparar**
  (estado → `#/comparar/estados`; região → `#/comparar/regioes`) e atalho para **Destaques do
  estado** / **Destaques da região**.

No topo de cada página há links para as 5 regiões e para os estados da região. A busca do topo também
acha estados (pelo nome ou pela sigla) e regiões. As páginas de cidade, de ranking e de marca/modelo
têm links para o estado e a região. Não há arquivos de dados novos: as páginas usam os arquivos já
existentes, baixados só quando a página é aberta, e o código fica num arquivo separado que a página
inicial não baixa.

## Página do Brasil

A página **Brasil** (`#/brasil`), com link no topo, é a visão geral do país e completa a hierarquia
Brasil → região → estado → município. Ela mostra:

- **Retrato em números**: insights dinâmicos (habitantes por veículo, equilíbrio carros/motos,
  UF com maior frota e maior motorização), calculados a partir da frota já carregada;
- resumo geral (total de veículos, população, veículos, automóveis e motocicletas por 1.000
  habitantes, municípios e estados) e um "Em resumo" em frases curtas;
- barra empilhada de **Composição da frota** (os mesmos cinco grupos das páginas de cidade, estado
  e região);
- as 5 regiões e os 27 estados, com frota, participação no Brasil, por 1.000 habitantes e
  crescimento de 2013 a 2026; tabelas ordenáveis pelos cabeçalhos (Estados também pelo seletor no
  celular; ordenação em `?ord=`), filtro instantâneo na tabela de estados (`type="search"` por
  nome/UF/região, contagem ao vivo, **Limpar filtro**, CSV sincronizado; `?q=` via `replaceState`;
  slug da busca no arquivo; botão desabilitado com 0 linhas), **Região aleatória**, **Sortear
  duelo**, **Comparar top 3 regiões** (pelas 3 maiores em frota), **Estado aleatório**, **Sortear
  duelo**, **Comparar top 3 estados** / **Comparar top 2 estados** (acompanhando filtro e ordenação)
  e **Baixar CSV** na ordem ativa em cada tabela;
- distribuição pelos 21 tipos de veículo (ordenável pelos cabeçalhos; cada tipo abre o Ranking de
  municípios filtrado por `&tipo=<slug>`; **Baixar CSV** na ordem ativa);
- evolução da frota brasileira de 2013 a 2026, com visão anual ou dos últimos 12 meses, escolha do
  tipo, crescimento desde dezembro de 2013 e nos últimos 12 meses, e **Salvar gráfico** /
  **Copiar imagem**;
- as 10 marcas e os 10 modelos mais comuns no Brasil (ordenáveis pelos cabeçalhos), com
  miniaturas, **Comparar top 3** e **Baixar CSV** na ordem ativa em cada lista;
- seções **Carros exclusivos** e **Motos exclusivas** no Brasil (mesma seção compacta da hierarquia
  geográfica, sem request extra);
- **Perfil da frota** (combustível, cor, idade, potência, espécie, eixos e restrições — todas as 6 dimensões da SENATRAN
  mais a idade), com **Baixar CSV** das 6 dimensões e da idade;
- **Município aleatório** na barra de ações (sorteia um município do Brasil);
- **Copiar resumo**, **Baixar CSV** (também nas tabelas principais acima), **Baixar cartão PNG** /
  **Copiar imagem** e link para **Destaques e recordes**.

A busca do topo leva a `#/brasil` quando se digita "Brasil". Nas páginas de estado e de região, o
link **Brasil** do caminho no topo abre esta página, e a página da cidade também ganhou esse link.
Não há arquivos de dados novos: a página usa os arquivos já existentes, e o código fica num arquivo
separado que a página inicial não baixa.

## Destaques

A página **Destaques e recordes** (`#/destaques`) reúne recordes do Brasil: municípios com maior
frota, por 1.000 habitantes, **Maior** / **Menor crescimento 2013 → 2026** (municípios ≥ 50 mil
hab.), participação de elétricos/híbridos e **maior fatia de motocicletas** (`motos-pct`); cartões
de **caminhões**, **ônibus** e **caminhonetes** (por 1.000 hab. e fatia da frota), **Maior fatia de
automóveis** e **Menos veículos por 1.000 hab.** (todos com **Baixar CSV** e **Comparar top 3**);
**Mais veículos a diesel (%)**, **Mais veículos a GNV (%)**, **Mais veículos flex (%)**, **Mais
veículos a etanol (%)**, **Mais veículos a gasolina (%)**, **Mais veículos híbridos gasolina/elétrico (%)**, **Mais veículos híbridos flex (%)**, **Mais veículos híbridos plug-in (%)**, **Mais veículos flex + GNV (%)**, **Mais veículos gasolina + GNV (%)**, **Mais veículos híbridos (%)**, **Mais veículos híbridos diesel/elétrico (%)**, **Mais veículos álcool + GNV (%)**, **Mais veículos elétricos (fonte externa) (%)**, **Mais veículos elétricos (fonte interna) (%)**, **Mais veículos gasolina / gás natural (%)**, **Mais veículos a gás metano (%)**, **Mais veículos álcool / gás natural (%)**, **Mais veículos diesel + GNV (%)**, **Mais veículos a gasogênio (%)**, **Mais veículos a GNL (%)**, **Mais veículos diesel / gás natural (%)**, **Mais veículos a célula de combustível (%)**, **Mais veículos etanol / elétrico (%)**, **Mais veículos híbrido + GNV (%)**, **Mais veículos de alta potência
(200+ cv, %)**, **Mais veículos de coleção (por 100 mil hab. / placa preta)**, **Mais veículos de
carga (%)**, **Mais veículos financiados (alienação fiduciária, %)**, **Mais veículos com restrição
judicial (%)**, **Mais veículos com restrição de roubo/furto (%)**, **Mais veículos sem restrição
(%)**, **Mais benefício tributário (%)**, **Mais veículos em leasing (%)**, **Mais veículos com
restrição administrativa (%)**, **Mais veículos mistos (%)**, **Mais veículos de tração (%)**,
**Mais veículos brancos (%)**, **Mais veículos pretos (%)**, **Mais veículos prata (%)**, **Mais
veículos vermelhos (%)**, **Mais veículos cinza (%)**, **Mais veículos azuis (%)**, **Mais veículos especiais (%)**, **Mais
veículos verdes (%)**, **Mais veículos com reserva de domínio (%)**, **Mais veículos amarelos (%)**, **Mais veículos com penhor (%)**, **Mais veículos de corrida (%)**, **Mais veículos marrons (%)**, **Mais veículos laranjas (%)**, **Mais veículos beges (%)**,
**Mais veículos dourados (%)**, **Mais veículos roxos (%)**, **Mais veículos rosas (%)**, **Mais veículos grená (%)**,
**Mais veículos fantasia (%)**,
**Mais veículos de passageiros (%)**, **Mais veículos com baixa de alienação judicial (%)**, **Mais veículos de 151 a 200 cv (%)**, **Mais veículos de 126 a 150 cv (%)**, **Mais veículos de 101 a 125 cv (%)**, **Mais veículos de 76 a 100 cv (%)**, **Mais veículos de 51 a 75 cv (%)**, **Mais veículos de 21 a 50 cv (%)**, **Mais veículos de até 20 cv (%)**, **Mais veículos acima de 500 cv (%)**, **Mais veículos de 301 a 500 cv (%)**, **Mais veículos de 201 a 300 cv (%)**, **Mais veículos de 2 eixos (%)**, **Mais veículos de 1 eixo (%)**, **Mais veículos de 3 eixos (%)**, **Mais veículos de 4 eixos (%)**, **Mais veículos de 5 ou mais eixos (%)** (tema
`perfil-restricoes`; busca, **Ver no mapa**, **Comparar top 3**, CSV e Cartão PNG) e **Mais
veículos pesados (3+ eixos, %)**; marcas e modelos em destaque; e atalhos para o ranking e o
comparador. Nos cartões **Marcas líderes** e **Modelos líderes**, **Comparar top 3** abre o
comparador; **Ver ranking** de Modelos líderes abre direto na aba de modelos. Na visão nacional
(sem recorte região/UF), há também cartões de **Marcas** e **Modelos** com frota **mais nova**,
**mais antiga**, **mais importados** e **mais espalhados no Brasil** (mesmo critério do ranking,
com piso de frota; modelos sempre sem `"Sem modelo informado"`). Há ainda os cartões **Carros
exclusivos** e **Motos exclusivas** (top 5 de cada grupo, com **Comparar top 3** independente e
link para `#/exclusivos`), calculados a partir do `IndiceMM` já carregado — sem requests extras e
sem misturar os dois tipos. Chips rápidos de região (**Brasil**, **Norte**, **Nordeste**,
**Centro-Oeste**, **Sudeste**, **Sul**) e chips de filtro por tema (`?tema=`: Todos, Frota e
motorização, Tipos de veículo, Combustível, Perfil e restrições, Marcas e modelos), com contagem
de cartões e `aria-pressed`, ficam acima dos filtros;
dá para filtrar por **Região** (`#/destaques?regiao=nordeste`) ou **Estado (UF)**
(`#/destaques?uf=PR`; a UF tem precedência). Há também **busca instantânea** nos cartões
(`type="search"`, NFD / case-insensitive, por título, sinônimos, tema, município/UF ou
marca/modelo; combinada com `?tema=`; persiste em `?q=` via `replaceState`), com contagem ao
vivo (**Mostrando X de Y destaques**), estado vazio com **Limpar filtro** (e **Limpar tema**
quando há `?tema=` ativo) e atalhos `f` / `Esc`. Com o recorte ativo, os recordes municipais, o
título e os links para Ranking e Mapa acompanham o foco, e a faixa de **resumo do recorte**
(`.rm-resumo-recorte`) mostra municípios, veículos, por 1.000 hab. e `%` da frota do Brasil, com
link direto para a página do estado ou da região. Há **Município aleatório** (respeita o recorte
região/UF), **Copiar resumo**, **Baixar CSV** completo (todas as seções não vazias do escopo
ativo — municípios, marcas, modelos e exclusivos —, mantendo **Carros exclusivos** e **Motos
exclusivas** em categorias separadas; com `?tema=` e/ ou busca ativos, CSV, resumo e cartão PNG
ficam restritos ao recorte — slug no arquivo, filtro no título; com 0 cartões, os botões ficam
desabilitados) e **Baixar cartão PNG** / **Copiar imagem** (1200×630) com os principais recordes
do recorte (tema e / ou busca). As páginas de estado e região têm atalho para os destaques do
lugar. Usa os mesmos arquivos de frota, histórico, dimensões e marca/modelo, baixados só quando a
página é aberta.

## Exclusivos

A página **Marcas exclusivas e superesportivos** (`#/exclusivos`), no menu superior e pelo atalho
`g x`, separa **Carros exclusivos** (`#/exclusivos`) e **Motos exclusivas**
(`#/exclusivos?cat=motos-exclusivas`) em abas e recortes independentes — totais, gráficos,
rankings, modelos, raridades, estados/regiões, CSV, cartão PNG, **Copiar resumo**, **Marca
aleatória** e **Sortear duelo** nunca misturam carros e motos (o resumo respeita `?com_modelo=1`).
Filtros (`?cat=`, `?pais=`, `?q=`, `?com_modelo=1`, ordenação) ficam sincronizados na URL. Cada marca
ou modelo abre um **painel detalhado** (`?detalhe=`) com ficha (unidades, raridade, cidades e
estados), localização (cidade líder e Ver no mapa), **cartograma das 27 UFs**, perfil local
SENATRAN (cor, combustível, potência, ano — amostras de cor e resumo de idade) e atalhos para a
Pesquisa. Reúne **50 marcas** curadas do RENAVAM e **11 países de origem** —
incluindo raridades como Ruf, Wiesmann, Fisker, Jensen, Abarth e Genesis, além de Lincoln,
Infiniti, Acura, Lancia e fora-de-série brasileiros como Miura, MP Lafer, Puma, Santa Matilde e
Lobini. Os totais vêm do `mm/indice.json` (sem inventar números).

Na aba **Carros**, chips de subcategoria (Todos os carros, Superesportivos, Alto luxo, Esportivos
icônicos, Elétricos exclusivos) e barra empilhada que alterna **Por categoria** / **Por país de
origem**; na aba **Motos**, composição direto por país de origem (sem chips de subcategoria de
carros). Dá para filtrar por categoria (`?cat=`), por **País de origem** (`?pais=<slug>`), buscar
por marca/modelo/origem (`?q=` via `replaceState` só na aba ativa; contagem ao vivo **Mostrando X
de Y marcas**, estado vazio com **Limpar filtro**; Carros e Motos permanecem separados), ordenar
pelos cabeçalhos da tabela de marcas (Marca, País, Veículos, % do segmento, Modelos, Raridade;
**Baixar CSV** na ordem ativa), marcar **Só raridades (< 10)**,
**Ignorar "Sem modelo informado"** (`?com_modelo=1`, desligado por padrão para preservar o total
oficial da SENATRAN), usar **Marca aleatória** (respeitando o tipo ativo) e **Sortear duelo**
(2 marcas distintas da aba ativa — carros ou motos — para `#/comparar/marcas`, preservando
`?com_modelo=1`; oculto com menos de 2 elegíveis). O filtro de país combina com categoria, busca,
raridades, `com_modelo` e ordenação; **Copiar resumo**, **Baixar CSV**, **Cartão PNG**,
**Comparar top 3** e **Onde estão no Brasil?** acompanham o recorte (com busca ativa: slug no
arquivo, `— filtro: "…"` no título; botões desabilitados com 0 marcas); com `?com_modelo=1`
ativo, os links de marca, Comparar top 3, comparativos prontos, **Marca aleatória** e **Sortear
duelo** preservam o filtro até `#/marca/<slug>` e `#/comparar/marcas`. Clique no segmento ou na
legenda filtra via `?cat=` / `?pais=<slug>`. Cada cartão mostra até 3 modelos clicáveis da marca;
há comparativos prontos por tipo em 1 clique (ex.: Harley-Davidson × Triumph × Ducati nas motos),
**Comparar top 3** com as primeiras do recorte, **Baixar CSV** e **Baixar cartão PNG** / **Copiar
imagem** (1200×630) com títulos **Carros exclusivos** / **Motos exclusivas**.

A seção **Modelos mais comuns neste recorte** lista o top 10 modelos das marcas filtradas (por
categoria, país, busca, raridades ou `com_modelo`), com filtro instantâneo por modelo/marca
(`type="search"`, contagem ao vivo e **Limpar filtro**; Carros e Motos permanecem separados),
tabela ordenável pelos cabeçalhos (Modelo, Marca, Veículos; `?ord_modelos=` na aba ativa),
miniaturas alinhadas, **Modelo aleatório** e **Sortear duelo** (Carros vs. Motos separados;
sempre exclui `"Sem modelo informado"`; duelo oculto com menos de 2 elegíveis), atalho 1-clique
**Comparar top 3 modelos**, expansão para **top 25** e **Baixar CSV (modelos)** na ordem ativa
(slug da busca no nome do arquivo; botão desabilitado com 0 linhas).

A seção sob demanda **Onde estão no Brasil?** carrega (sob clique, com cache em memória) a tabela
de **Cidades líderes** com filtro instantâneo por cidade/UF (`type="search"`, contagem ao vivo e
**Limpar filtro**) e ordenável pelos cabeçalhos (Município + estrela compacta `soIcone`, UF,
Veículos, Por 100 mil hab., % do recorte; chips **Total** / **Por 100 mil hab.** sincronizados;
seletor **Ordenar por** no celular; piso de 20 mil hab. no per capita; `?ord_cidades=` na aba
ativa, Carros e Motos separados) e a tabela de estados ordenável pelos cabeçalhos (Estado,
Veículos, Por 100 mil hab., % do recorte, População), com barras e atalho **Cidade aleatória**,
**Sortear duelo**, **Comparar top 3 cidades** / **Comparar top 2 cidades** (acompanha filtro e
ordenação) nas cidades e **Estado aleatório**, **Sortear duelo**, **Comparar top 3** nos estados
(**Baixar CSV (cidades)** / **(estados)** na ordem ativa — nas cidades, slug da busca no arquivo e
botão desabilitado com 0 linhas); dá para expandir para **Ver top 25** cidades e **Ver todos os
estados**; também mostra **Por região** (Sudeste, Sul, Nordeste, Centro-Oeste e Norte, com taxa
por 100 mil hab., % do recorte e Comparar top 3) e **Anos de fabricação neste recorte** (idade
média vs frota do Brasil, ano mais comum, % até 5 / mais de 20 anos e faixas de 5 anos),
reaproveitando os dados já carregados; se o recorte mudar depois de ativada, a seção atualiza
sozinha (e a expansão volta ao top 10). Carros e Motos permanecem estritamente separados em
`?ord_cidades=` / `?ord_modelos=`.

O catálogo também aparece fora de `#/exclusivos`: selo de categoria nas páginas de marca e modelo
e nos comparadores `#/comparar/marcas` e `#/comparar/modelos` (país de origem clicável para
`#/exclusivos?pais=<slug>`, também nos cartões de `#/exclusivos`); seções **Carros exclusivos** /
**Motos exclusivas** em `#/brasil`, `#/regiao/<slug>`, `#/estado/<uf>` e `#/municipio/<codigo>`;
cartões dedicados em `#/destaques`; tabelas lado a lado nos comparadores geográficos
(`#/comparar`, `#/comparar/estados` e `#/comparar/regioes`); filtro **Só carros exclusivos** /
**Só motos exclusivas** no ranking de marcas/modelos; e indexação na busca do topo (seção,
categorias e países de origem). O código fica em chunk separado, baixado só quando a página é
aberta.

## Exportações e impressão

- **Baixar CSV**: disponível nas páginas de município (também nas tabelas de composição por tipo,
  de histórico/evolução, de **Marcas e modelos mais comuns** e no **Perfil da frota**), estado,
  região e Brasil (também nas tabelas de regiões, estados, tipos, marcas e modelos e no **Perfil
  da frota**), marca, modelo (incluindo **Por estado**, **Por região** e modelos da marca,
  respeitando `?com_modelo=1`), destaques (CSV completo do escopo Brasil / região / UF, com
  **Carros exclusivos** e **Motos exclusivas** separados; respeita `?tema=` e a busca textual —
  slug no arquivo; botões desabilitados com 0 cartões), exclusivos (CSV do catálogo de marcas,
  de modelos e de **Cidades líderes** acompanham a busca), rankings (marcas/modelos, municípios e
  estados). Em todas as páginas filtráveis (`#/brasil`, `#/estado/<uf>`, `#/regiao/<slug>`,
  `#/ranking`, `#/ranking/estados`, `#/ranking/municipios`, `#/marca/<slug>`, `#/modelo/<slug>`,
  `#/municipio/<ibge>`, `#/exclusivos`), o nome do arquivo inclui o slug do termo buscado e o
  botão fica desabilitado com 0 linhas. Também no comparador (cidades, estados, regiões, marcas e
  modelos, com ≥ 2 itens) e no painel **Favoritas** do mapa. Nas tabelas com ordenação clicável
  nos cabeçalhos, o CSV sai na ordem ativa (e a ordenação persiste em `?ord=` / `?ord_*=`,
  preservando `?q=` e `?com_modelo=1`). UTF-8 com BOM e separador `;`, para abrir no Excel com os
  acentos certos.
- **Ir para o conteúdo principal**: skip link que foca `#conteudo-principal` sem gravar esse id no
  hash SPA; região `aria-live` anuncia o título ao navegar entre rotas internas.
- **Voltar ao topo**: botão flutuante nas páginas longas fora do mapa (`scrollY > 400px`); respeita
  `prefers-reduced-motion` e some em `@media print`.
- **Copiar resumo**: texto curto (números + link) nas páginas de Brasil, região, estado, município,
  marca, modelo, exclusivos, nas 5 abas do Comparador, nas 3 páginas de ranking, em `#/destaques`,
  no cartão do município selecionado no mapa e no painel **Favoritas** do mapa; respeita
  `?com_modelo=1`, `?tema=` e a busca em `#/destaques` (filtro no título) e a separação Carros vs.
  Motos em `#/exclusivos`.
- **Salvar imagem** / **Copiar imagem**: PNG do mapa com título, legenda e fonte
  (`src/exportar-mapa-png.ts`); Copiar imagem usa a Clipboard API e, se não estiver disponível ou
  falhar, baixa o arquivo automaticamente (`src/cartao-clipboard.ts`).
- **Salvar gráfico** / **Copiar imagem**: PNG dos gráficos de evolução 2013–2026
  (`src/exportar-grafico-png.ts`), nas páginas que têm a série histórica (município, estado,
  região, Brasil e comparador geográfico), com o mesmo fallback de download.
- **Baixar cartão PNG** / **Copiar imagem**: cartão compartilhável 1200×630 renderizado em 2×
  (tema claro/escuro) nas páginas de município, estado, região, Brasil, marca, modelo, destaques
  (Brasil / região / UF; respeita `?tema=` e a busca — filtro no título, slug no arquivo) e
  exclusivos, nos rankings (municípios, estados e marcas/modelos: top 5 do recorte, barras
  proporcionais, filtros e resumo), nas 5 abas do Comparador (cidades, estados, regiões, marcas e
  modelos, com ≥ 2 itens) e no painel **Favoritas** do mapa (**Cartão PNG**). Módulos em
  `src/cartao-resumo-png.ts`,
  `src/cartao-comparacao-png.ts`, `src/cartao-mm-png.ts`, `src/cartao-comparacao-mm-png.ts`,
  `src/cartao-destaques-png.ts`, `src/cartao-exclusivos-png.ts`, `src/cartao-ranking-png.ts` e
  `src/cartao-favoritas-png.ts`; botões em `src/cartao-resumo-botao.ts`.
- **Imprimir / PDF**: botão nas páginas de relatório; usa o diálogo nativo do navegador e o
  stylesheet A4 em `@media print` (sem chrome da UI).

## Pesquisa avançada

A página **Pesquisa avançada** (`#/pesquisa`) combina localização (Brasil, região, estado ou
município) com tipo, marca/modelo e as dimensões oficiais da SENATRAN. A **busca rápida** aceita
linguagem natural em PT-BR (ex.: “motos vermelhas em SP”), com autocomplete, chips removíveis e
comparação de **2 locais** (`?comparar=`). Há galeria de **exemplos** clicáveis, **histórico** de
pesquisas recentes (`qc-pesquisa-recentes`, só no navegador), **cartograma das 27 UFs**, gráfico
inline da dimensão filtrada, **Minha cidade** (100% no cliente), **Compartilhar** / cartão PNG
1200×630 e a ponte **Ver no mapa**. Como cada dimensão chega em planilha separada — sem microdado
individual cruzado —, a página mostra o total oficial de cada critério lado a lado (sem inventar
interseções). A busca global (`Ctrl+K` / `⌘K`) também oferece consultas prontas para essa rota.

## Sobre os dados e metodologia

A página **Sobre os dados e metodologia** (`#/sobre`), com link no topo e no rodapé, traz atalhos
escaneáveis para explorar o site (mapa `#/`, Brasil, regiões, estados, municípios, rankings
`#/ranking*`, comparativos `#/comparar*`, pesquisa `#/pesquisa` + `Ctrl+K`, marcas, modelos,
exclusivos com **Carros exclusivos** e **Motos exclusivas** separados, destaques, favoritos e o
Duelo de Modelos), explica de onde vêm os números (SENATRAN, RENAVAM, IBGE, Wikidata/Wikimedia
Commons) com as datas lidas de `meta.json`, `dim/meta.json` e `mm/indice.json` (competência
**outubro de 2026**), a transparência das planilhas por dimensão (sem cruzamento individual por
veículo), o gerador de páginas estáticas de SEO (`scripts/gerar-seo-estatico.mjs` e as famílias
`/brasil/*` com 5 temáticas (inclusive `/brasil/historico/`), `/regiao/*` com 35 temáticas
regionais (inclusive histórico), `/estado/<uf>/*` com 189 temáticas estaduais (inclusive
histórico), `/cidade/*`, `/marca/*`, `/modelo/*`, `/exclusivos/{carros,motos}/*`,
`/rankings/*`, `/marcas/`, `/modelos/`, `/pesquisa/`, `/comparar/` — e as sub-rotas SPA
`#/brasil/<tema>`, `#/regiao/<slug>/<tema>`, `#/estado/<uf>/<tema>`),
os cuidados na leitura (locadoras e frotistas, Boa Esperança do Norte (MT), o distrito de Ibitiúva
(SP), veículos sem município informado e a normalização de marcas e modelos) e a seção de
privacidade: **Minha cidade** e o fallback de fotos ficam no cliente; Recentes
(`qc-busca-recentes`), histórico da Pesquisa (`qc-pesquisa-recentes`), Favoritos tipados
(`qc-favoritos`, até 20, gerenciáveis em `#/favoritos`) e o tema (`qc-tema`) ficam 100% no
`localStorage`. Layout centralizado (`64rem`), temas claro/escuro, mobile `360px` sem overflow e
`@media print` limpo. Ela é carregada só quando aberta (com **Compartilhar** / **Copiar link** e
**Imprimir / PDF**).

As páginas de cidade, estado, região, Brasil, marca, modelo, rankings, comparador, destaques,
exclusivos, pesquisa, favoritos e sobre têm um botão discreto **Compartilhar** (Web Share API,
quando disponível) ou **Copiar link**, que copia o endereço atual (com os filtros) e mostra
feedback via toast. Nas páginas de dados (exceto `#/sobre`), **Copiar resumo** monta um texto
curto pronto para colar em apps de mensagem, com o link direto da página — também no cartão do
município selecionado no mapa. Em falha de rede, as páginas oferecem **Tentar novamente**. O
título da aba e os metadados SEO (`seo-meta.ts`, JSON-LD `WebSite`/`SearchAction`, `Dataset`,
`FAQPage`, `BreadcrumbList`) mudam conforme a página (por exemplo, "São Paulo (SP) – Quantos
Carros").

## Manifesto PWA

O arquivo `public/manifest.webmanifest` (referenciado em `index.html`; há cópia equivalente
`public/site.webmanifest`) permite instalar o site como aplicativo: nome completo, ícones PNG
(`icon-192.png`, `icon-512.png`, variantes maskable e `apple-touch-icon.png`),
`display: standalone`, `start_url`/`scope` relativos ao base path do GitHub Pages e
`theme_color` alinhado ao tema claro (`#1d68b2`). Sem service worker — os dados mensais em
`public/data/` continuam a ser buscados pela rede.

## Como rodar

Requisitos: [Node.js](https://nodejs.org/) 24 ou mais recente (a versão está em `.nvmrc`).

```sh
npm install
npm run dev
```

Depois abra o endereço mostrado no terminal (o site fica em `/quantos-carros/`).

## Scripts

| Comando                | O que faz                                                                                       |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `npm run dev`          | Servidor de desenvolvimento                                                                     |
| `npm run build`        | Typecheck + Vite + `scripts/gerar-seo-estatico.mjs` (HTML indexável e `sitemap.xml` em `dist/`) |
| `npm run preview`      | Serve o `dist/` gerado                                                                          |
| `npm run lint`         | Roda o ESLint                                                                                   |
| `npm run format`       | Formata os arquivos com o Prettier                                                              |
| `npm run format:check` | Confere a formatação sem alterar arquivos                                                       |
| `npm run typecheck`    | Checa os tipos com o TypeScript                                                                 |
| `npm test`             | Roda os testes com o Vitest                                                                     |
| `npm run test:watch`   | Vitest em modo watch                                                                            |
| `npm run check:data`   | Confere limites e consistência de `public/data/`                                                |

## Publicação

O site é publicado no GitHub Pages pelo workflow `deploy.yml` a cada push na `main`. Para isso, em **Settings → Pages**, a fonte (**Source**) precisa estar como **GitHub Actions**.

## Licença

[GPL-3.0](LICENSE)

## Pipeline de dados

O pipeline em Python fica em `pipeline/` e transforma os dados abertos da SENATRAN
(frota por município e tipo) em arquivos intermediários com o código IBGE de cada município.

```sh
python -m venv .venv
. .venv/bin/activate
pip install -r pipeline/requirements-dev.txt

python -m pipeline manifest                 # atualiza pipeline/manifest/senatran.json
python -m pipeline senatran --month latest  # gera pipeline/out/frota_AAAA-MM.csv

npm ci                                       # instala o mapshaper (versão fixa)
python -m pipeline build --month latest     # gera os dados do site em public/data/

python -m pipeline renavam-manifest         # atualiza pipeline/manifest/renavam.json (CKAN)
python -m pipeline renavam --month latest   # baixa (~140 MB) e lê a frota por marca/modelo
python -m pipeline marca-modelo             # gera public/data/mm/ (marca/modelo do site)

python -m pipeline dimensoes-manifest       # atualiza pipeline/manifest/dimensoes.json
python -m pipeline dimensoes --month latest # baixa e lê cor, combustível, potência, ano, espécie e restrição
python -m pipeline build-dim --month latest   # gera public/data/dim/ (dimensões por município do site)

python -m pipeline fotos                    # gera public/data/mm/fotos.json (fotos dos modelos)

python -m pipeline build-historico          # gera public/data/historico/ (série histórica)

ruff check pipeline
python -m pytest pipeline/tests
```

### Atualizando os dados

Quando sai um mês novo da SENATRAN, `pipeline/atualizar.py` confere e atualiza tudo de uma vez:

```sh
python -m pipeline.atualizar --check           # compara public/data/meta.json com o manifesto local
python -m pipeline.atualizar --check --remote  # consulta a listagem do gov.br (sem salvar o manifesto)
python -m pipeline.atualizar --check --json    # mesma verificação, com o resultado em JSON
python -m pipeline.atualizar --dry-run         # mostra os comandos que rodariam, sem alterar nada
python -m pipeline.atualizar --apply           # roda os passos e termina com npm run check:data
```

- `--check` sai com código `0` se o site está em dia e `2` se há mês novo da SENATRAN (ou alguma
  parte atrasada: série histórica, dimensões ou marca/modelo), o que serve para automação.
- `--dry-run` e `--apply` aceitam `--mes AAAA-MM` (padrão: o mês mais novo da SENATRAN).
- Os passos seguem a ordem manifestos, `senatran`, `build` (site), `build-historico`,
  dimensões e RENAVAM (marca/modelo). Se as dimensões ou o RENAVAM do mês ainda não foram
  publicados, esse passo é pulado e aparece como "aguardando".
- `--json` (só com `--check`) escreve um objeto JSON com `mes_local` (mês do site), `mes_remoto`
  (último mês da SENATRAN), `atualizado` (`true` se o site está em dia), `mes_novo`, `fonte`,
  `fontes` (mês de cada parte: série histórica, marca/modelo, RENAVAM e dimensões) e `passos`.
- O workflow [`.github/workflows/checar-dados.yml`](.github/workflows/checar-dados.yml) roda
  `python -m pipeline.atualizar --check --remote --json` nos dias 18 e 28 de cada mês (12:00 UTC,
  09:00 em Brasília) e também manualmente pela aba Actions. Se houver mês novo da SENATRAN, ele abre
  uma issue `Nova base SENATRAN disponível: AAAA-MM` (sem duplicar se já existir uma aberta); se o
  site estiver em dia, só registra isso no log.

- `pipeline/manifest/senatran.json`: mês → URL de download, nome, formato e data de modificação.
  Os nomes dos arquivos mudam todo mês, por isso o manifesto é versionado no repositório.
- `pipeline/manifest/senatran_ibge_aliases.json`: grafias da SENATRAN que não batem com o nome
  atual do IBGE (44 casos, incluindo grafias antigas como GOUVEA, EMBU e CAMPO DE SANTANA).
- `pipeline/cache/` (downloads) e `pipeline/out/` (CSV intermediário) não são versionados.
- `pipeline/manifest/renavam.json`: mês → URL do arquivo "I – Frota por UF, município, marca e
  modelo" no [CKAN do Ministério dos Transportes](https://dados.transportes.gov.br/dataset/registro-nacional-de-veiculos-automotores-renavam).
  O comando `renavam` baixa o zip, extrai o TXT (1,2 GB, 22,9 milhões de linhas), lê com DuckDB
  (cerca de 15 s), casa os municípios com o mesmo casador e apelidos da frota por tipo e grava
  `pipeline/cache/renavam/AAAA-MM.parquet` (`codigo, marca_modelo, ano, qtd`) e um `.stats.json`
  com os totais. Ele falha se algum município ficar sem código IBGE ou se as somas não baterem.
- Arquivos `.zip` (2013) são extraídos com o `zipfile` do Python. Arquivos `.rar` (2015–2016)
  precisam do programa `unar` (`sudo apt-get install unar`); sem ele, a leitura falha com uma
  mensagem dizendo o que instalar. O 7-Zip do Debian não abre esses rar ("Unsupported Method").
- `pipeline/manifest/senatran_ibge_aliases.json` também lista, em `distritos`, distritos que a
  SENATRAN às vezes publica como município (Ibitiúva, distrito de Pitangueiras/SP, de 2024-11 a
  2025-05). Os veículos do distrito são somados ao município.
- `pipeline/manifest/dimensoes.json`: mês → arquivos da SENATRAN por UF e município com outros
  recortes, de 2024-01 em diante: cor (C), combustível (D), potência (E), ano de fabricação/modelo (F),
  tipo/espécie/eixos (G) e restrição (H). O CEP (A) fica de fora (22 mil valores, a maioria inválida) e
  não há arquivo de cilindrada. O comando `dimensoes` grava um Parquet por dimensão em
  `pipeline/cache/dimensoes/AAAA-MM/` (`codigo`, colunas da dimensão, `qtd`) e um `.stats.json`.
  Ele falha se algum município ficar sem código IBGE, se um município do IBGE não aparecer, se houver
  chave repetida ou se os totais por município não baterem entre as dimensões (na restrição, que pode
  contar um veículo mais de uma vez, o total só precisa ser maior ou igual).

## Dados do site

O comando `python -m pipeline build --month latest` gera os arquivos que o site carrega,
em `public/data/` (versionados no repositório):

| Arquivo                | Conteúdo                                                                       |
| ---------------------- | ------------------------------------------------------------------------------ |
| `municipios.topo.json` | Malha municipal simplificada (TopoJSON); cada geometria tem `id` = código IBGE |
| `municipios.json`      | Código IBGE → nome, UF e população estimada                                    |
| `frota/AAAA-MM.json`   | Frota do mês: lista de colunas (`TOTAL` + tipos) e valores por código IBGE     |
| `meta.json`            | Mês de referência, fontes, URLs, datas e rótulos dos tipos de veículo          |

Os arquivos de marca/modelo ficam em `public/data/mm/` (só o mês mais recente) e são
carregados sob demanda:

| Arquivo                    | Conteúdo                                                                                  | Tamanho (gzip)        |
| -------------------------- | ----------------------------------------------------------------------------------------- | --------------------- |
| `mm/indice.json`           | Marcas e modelos (nome, slug, grupo, total no Brasil), anos de fabricação e fonte         | ~170 KB               |
| `mm/uf/<UF>.json`          | Total por modelo e por ano de fabricação na UF                                            | 1–14 KB               |
| `mm/cidades/<UF>-<n>.json` | Por município: modelos, quantidade, idade média (10+ veículos) e anos de fabricação       | até ~90 KB por pedaço |
| `mm/marcas/<slug>.json`    | Por modelo da marca: quantidade em cada município, anos, importados e versões             | até ~320 KB           |
| `mm/fotos.json`            | Fotos dos modelos mais comuns (Wikimedia Commons), com autor, licença e página do arquivo | ~15 KB                |

Marcas com menos de 1.000 veículos dividem arquivos `mm/marcas/outras-<n>.json`.

As fotos vêm do Wikimedia Commons. `pipeline/fotos/selecao.json` guarda, para cada modelo
(`marca/modelo`, pelos slugs), o item do Wikidata e, quando a imagem principal (P18) não serve,
o arquivo do Commons escolhido. Cada escolha foi conferida à mão. `python -m pipeline fotos`
confere se o item é um modelo de veículo, se a licença é livre (CC0, domínio público, CC BY ou
CC BY-SA) e se a miniatura carrega, e só então grava `mm/fotos.json`. As fotos continuam
hospedadas no Wikimedia; o site só as carrega quando uma página precisa delas. Ids de marca e
modelo são posições nas listas do `indice.json`; municípios, posições na lista ordenada de códigos
de `municipios.json`; listas de ids vêm em delta. `npm run check:data` confere os limites de
tamanho (também no CI). O comando falha se as somas por marca, modelo, UF, município e ano não
baterem com o total dos municípios do RENAVAM.

As dimensões por município (cor, combustível, potência, ano, espécie/eixos e restrição) ficam em
`public/data/dim/` (só o mês mais recente), também carregadas sob demanda:

| Arquivo               | Conteúdo                                                                                                    | Tamanho (gzip)           |
| --------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------ |
| `dim/meta.json`       | Mês, fontes (URL e data de modificação), categorias ordenadas (slug, rótulo, valor bruto)                   | ~2 KB                    |
| `dim/nacional.json`   | Totais do Brasil, das regiões e das UFs em cada categoria                                                   | ~24 KB                   |
| `dim/uf/<UF>.json`    | Todas as dimensões de cada município da UF (página da cidade)                                               | 1–240 KB, mediana ~42 KB |
| `dim/mapa/<dim>.json` | Uma dimensão em todos os municípios (filtro do mapa): cor, combustível, potência, espécie, eixos, restrição | 69–156 KB                |

As dimensões categóricas vêm como listas densas de quantidades, na ordem das categorias do
`dim/meta.json`. Os anos vêm como sequências `[início, tamanho, qtd, ...]`, e o ano 0 junta os
veículos sem ano ou com ano inválido. A potência é agrupada em 11 faixas (de "Não informada" a
"Acima de 500 cv") e os eixos em 6 (de "Não informado" a "5 ou mais eixos"). No total,
`public/data/dim/` tem ~2,2 MB com gzip; `npm run check:data` limita esse total a 2,5 MB. O
comando `build-dim` falha se as somas por Brasil, região, UF, município e mapa não baterem com os
totais dos municípios de cada dimensão.

A série histórica da frota por município e tipo fica em `public/data/historico/`, gerada por
`python -m pipeline build-historico`. Os recortes são dezembro de cada ano, de 2013 a 2025, e
todos os meses de 2025-11 a 2026-10 (24 recortes):

| Arquivo                      | Conteúdo                                                                                                             | Tamanho (gzip)             |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| `historico/meta.json`        | Recortes em ordem (anual e/ou mensal), arquivo, URL e data de cada publicação, fontes e observações                  | ~2 KB                      |
| `historico/nacional.json`    | Brasil, regiões e UFs em cada recorte, para o total e os 21 tipos (valores absolutos)                                | ~44 KB                     |
| `historico/tipo/<tipo>.json` | Um tipo em todos os municípios e recortes (linha do tempo do mapa): total, automóvel, motocicleta, caminhão e ônibus | 92–209 KB                  |
| `historico/uf/<UF>.json`     | Os mesmos 5 tipos de cada município da UF, em todos os recortes (evolução na página da cidade)                       | 0,5–114 KB, mediana ~21 KB |

Nos arquivos `tipo/` e `uf/`, cada série vem como diferenças em relação ao recorte anterior (o
primeiro valor é o próprio valor), o que reduz o tamanho com gzip em cerca de 35%. Para ler, some
acumulando. `null` indica município que ainda não existia no recorte (Boa Esperança do Norte/MT,
antes de 2025-07). Os totais são a soma dos municípios, sem os veículos sem município informado.
No total, `public/data/historico/` tem ~1,6 MB com gzip; `npm run check:data` limita esse total a
1,8 MB. Motoneta e caminhonete por município ficaram de fora por causa desse limite; os totais
delas por UF, região e Brasil estão no `nacional.json`.

O build falha se a malha, os nomes, a população e a frota não cobrirem exatamente os mesmos
5.571 municípios. Rodar de novo com os mesmos dados gera arquivos idênticos (não há data de
geração gravada).

## Fontes de dados

- **Frota de veículos por município e tipo**: SENATRAN (antigo DENATRAN), dados abertos no
  [gov.br](https://www.gov.br/transportes/pt-br/assuntos/transito/conteudo-Senatran). O mês de
  referência e a URL do arquivo usado, com a data de modificação, ficam em `public/data/meta.json`.
- **Malha municipal**: IBGE, [API de malhas v4](https://servicodados.ibge.gov.br/api/v4/malhas/paises/BR?intrarregiao=municipio&qualidade=maxima&formato=application/json),
  qualidade máxima, simplificada com o mapshaper. A v4 inclui Boa Esperança do Norte (MT), que a v3
  não tem. A API não informa o ano da malha.
- **População**: IBGE, estimativas da população residente, [SIDRA tabela 6579](https://sidra.ibge.gov.br/tabela/6579),
  último ano disponível (registrado em `meta.json`).
- **Nomes e UF dos municípios**: IBGE, [API de localidades](https://servicodados.ibge.gov.br/api/v1/localidades/municipios).

Veículos registrados como "município não informado" não aparecem no mapa; a quantidade fica em
`meta.json`.
