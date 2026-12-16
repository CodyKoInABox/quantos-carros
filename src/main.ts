import "./style.css";

import {
  carregarDados,
  divisasEstaduais,
  municipiosGeoJSON,
  valoresPorCodigo,
} from "./dados";
import {
  CORES_7,
  coresParaClasses,
  expressaoCor,
  faixas,
  limitesQuantis,
} from "./escala";
import {
  formatarData,
  formatarDecimal,
  formatarInteiro,
  formatarMes,
  porHabitante,
} from "./format";
import { criarMapa } from "./mapa";
import type { Dados } from "./dados";

const CLASSES = 7;

function el<T extends HTMLElement>(id: string): T {
  const e = document.getElementById(id);
  if (!e) throw new Error(`Elemento #${id} não encontrado`);
  return e as T;
}

function escapar(texto: string): string {
  return texto.replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]!,
  );
}

function conteudoMunicipio(
  dados: Dados,
  totais: Map<string, number>,
  codigo: string,
): string {
  const m = dados.municipios[codigo];
  const total = totais.get(codigo);
  if (!m) return "";
  const linhas = [
    `<strong>${escapar(m.nome)} – ${escapar(m.uf)}</strong>`,
    `Veículos: ${total === undefined ? "sem dados" : formatarInteiro(total)}`,
    `População (${dados.meta.populacao.ano}): ${formatarInteiro(m.populacao)}`,
  ];
  const razao = total === undefined ? null : porHabitante(total, m.populacao);
  linhas.push(
    `Veículos por habitante: ${razao === null ? "–" : formatarDecimal(razao)}`,
  );
  return linhas.map((l) => `<div>${l}</div>`).join("");
}

function montarLegenda(
  valores: number[],
  limites: number[],
  cores: string[],
  mes: string,
): void {
  const legenda = el("legenda");
  const itens = faixas(valores, limites, cores)
    .map((f) => {
      const texto =
        f.min === f.max
          ? formatarInteiro(f.min)
          : `${formatarInteiro(f.min)} – ${formatarInteiro(f.max)}`;
      return `<li><span class="cor" style="background:${f.cor}"></span>${texto}</li>`;
    })
    .join("");
  legenda.innerHTML =
    `<h2>Total de veículos</h2><ul>${itens}</ul>` +
    `<div class="legenda-nota">${escapar(formatarMes(mes))}</div>`;
}

function montarRodape(dados: Dados): void {
  const { meta } = dados;
  const publicado = meta.senatran.modificado_em
    ? `, modificado em ${formatarData(meta.senatran.modificado_em)}`
    : "";
  const naoInf = meta.senatran.municipio_nao_informado.total;
  el("rodape").innerHTML =
    `<p>Fontes: <a href="${escapar(meta.senatran.url)}" rel="noopener">SENATRAN – frota por município e tipo, ` +
    `${escapar(formatarMes(meta.mes_referencia))}</a>${publicado}. ` +
    `<a href="https://www.ibge.gov.br/geociencias/organizacao-do-territorio/malhas-territoriais.html" rel="noopener">IBGE – malha municipal</a> e ` +
    `<a href="https://sidra.ibge.gov.br/tabela/6579" rel="noopener">estimativa de população ${meta.populacao.ano}</a>.` +
    (naoInf > 0
      ? ` ${formatarInteiro(naoInf)} veículo(s) sem município informado não aparecem no mapa.`
      : "") +
    `</p><p>Código sob licença <a href="https://github.com/CodyKoInABox/quantos-carros/blob/main/LICENSE" rel="noopener">GPL-3.0</a>. ` +
    `Dados: SENATRAN e IBGE.</p>`;
}

async function iniciar(): Promise<void> {
  const carregando = el("carregando");
  try {
    const dados = await carregarDados();
    el("mes-referencia").textContent =
      `Dados de ${formatarMes(dados.meta.mes_referencia)}`;
    montarRodape(dados);

    const totais = valoresPorCodigo(dados.frota, "TOTAL");
    const valores = [...totais.values()];
    const limites = limitesQuantis(valores, CLASSES);
    const cores = coresParaClasses(limites.length + 1, CORES_7);
    montarLegenda(valores, limites, cores, dados.frota.mes);

    const municipios = municipiosGeoJSON(dados.topo);
    const divisas = divisasEstaduais(dados.topo);

    const dica = el("dica");
    const info = el("info");
    const area = el("mapa-area");
    const toque = window.matchMedia("(hover: none)").matches;

    const mapa = await criarMapa({
      container: el("mapa"),
      municipios,
      divisas,
      cor: expressaoCor("total", limites, cores),
      aoApontar: (codigo, x, y) => {
        if (toque) return;
        if (codigo === null) {
          dica.hidden = true;
          return;
        }
        dica.innerHTML = conteudoMunicipio(dados, totais, codigo);
        dica.hidden = false;
        const margem = 12;
        const largura = dica.offsetWidth;
        const altura = dica.offsetHeight;
        let esquerda = x + margem;
        let topo = y + margem;
        if (esquerda + largura > area.clientWidth)
          esquerda = x - largura - margem;
        if (topo + altura > area.clientHeight) topo = y - altura - margem;
        dica.style.left = `${Math.max(0, esquerda)}px`;
        dica.style.top = `${Math.max(0, topo)}px`;
      },
      aoTocar: (codigo) => {
        if (!toque) return;
        if (codigo === null) {
          info.hidden = true;
          return;
        }
        info.querySelector(".info-conteudo")!.innerHTML = conteudoMunicipio(
          dados,
          totais,
          codigo,
        );
        info.hidden = false;
      },
    });
    mapa.definirValores(totais);
    info.querySelector(".info-fechar")!.addEventListener("click", () => {
      info.hidden = true;
      mapa.destacar(null);
    });
    carregando.hidden = true;
  } catch (erro) {
    console.error(erro);
    carregando.textContent =
      "Não foi possível carregar os dados do mapa. Tente recarregar a página.";
  }
}

void iniciar();
