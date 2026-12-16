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
