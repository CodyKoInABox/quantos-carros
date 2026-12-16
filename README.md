# Quantos Carros

Mapa interativo com a quantidade de veículos registrados em cada município do Brasil, a partir dos dados abertos da SENATRAN.

> Em construção.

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

ruff check pipeline
python -m pytest pipeline/tests
```

- `pipeline/manifest/senatran.json`: mês → URL de download, nome, formato e data de modificação.
  Os nomes dos arquivos mudam todo mês, por isso o manifesto é versionado no repositório.
- `pipeline/manifest/senatran_ibge_aliases.json`: grafias da SENATRAN que não batem com o nome
  atual do IBGE (37 casos).
- `pipeline/cache/` (downloads) e `pipeline/out/` (CSV intermediário) não são versionados.
- Arquivos `.zip` (2013) e `.rar` (2015–2016) aparecem no manifesto, mas ainda não são lidos.
