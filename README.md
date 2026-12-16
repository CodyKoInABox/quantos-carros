# Quantos Carros

Mapa interativo com a quantidade de veículos registrados em cada município do Brasil, a partir dos dados abertos da SENATRAN.

## Como usar o mapa

O mapa mostra a frota registrada em cada município no mês mais recente (indicado no topo).

- **Tipo de veículo**: escolha Total, Automóvel, Motocicleta, Caminhão etc. na lista acima do mapa.
- **Total / Por 1.000 hab.**: alterna entre a quantidade de veículos e a quantidade por 1.000 habitantes
  (usando a população estimada do IBGE). As faixas de cor são recalculadas a cada seleção.
- Passe o mouse sobre um município (ou toque, no celular) para ver a quantidade do tipo escolhido,
  o valor por 1.000 habitantes e a população.
- A seleção fica na URL, então o link pode ser compartilhado, por exemplo
  `?tipo=motocicleta&metrica=por-1000-habitantes`.

## Como rodar

Requisitos: [Node.js](https://nodejs.org/) 24 ou mais recente (a versão está em `.nvmrc`).

```sh
npm install
npm run dev
```

Depois abra o endereço mostrado no terminal (o site fica em `/quantos-carros/`).

## Scripts

| Comando                | O que faz                                 |
| ---------------------- | ----------------------------------------- |
| `npm run dev`          | Servidor de desenvolvimento               |
| `npm run build`        | Checa os tipos e gera o site em `dist/`   |
| `npm run preview`      | Serve o `dist/` gerado                    |
| `npm run lint`         | Roda o ESLint                             |
| `npm run format`       | Formata os arquivos com o Prettier        |
| `npm run format:check` | Confere a formatação sem alterar arquivos |
| `npm run typecheck`    | Checa os tipos com o TypeScript           |
| `npm test`             | Roda os testes com o Vitest               |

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

ruff check pipeline
python -m pytest pipeline/tests
```

- `pipeline/manifest/senatran.json`: mês → URL de download, nome, formato e data de modificação.
  Os nomes dos arquivos mudam todo mês, por isso o manifesto é versionado no repositório.
- `pipeline/manifest/senatran_ibge_aliases.json`: grafias da SENATRAN que não batem com o nome
  atual do IBGE (37 casos).
- `pipeline/cache/` (downloads) e `pipeline/out/` (CSV intermediário) não são versionados.
- Arquivos `.zip` (2013) e `.rar` (2015–2016) aparecem no manifesto, mas ainda não são lidos.

## Dados do site

O comando `python -m pipeline build --month latest` gera os arquivos que o site carrega,
em `public/data/` (versionados no repositório):

| Arquivo                | Conteúdo                                                                       |
| ---------------------- | ------------------------------------------------------------------------------ |
| `municipios.topo.json` | Malha municipal simplificada (TopoJSON); cada geometria tem `id` = código IBGE |
| `municipios.json`      | Código IBGE → nome, UF e população estimada                                    |
| `frota/AAAA-MM.json`   | Frota do mês: lista de colunas (`TOTAL` + tipos) e valores por código IBGE     |
| `meta.json`            | Mês de referência, fontes, URLs, datas e rótulos dos tipos de veículo          |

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
