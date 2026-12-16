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
  limitesParaValores,
} from "./escala";
import {
  formatarData,
  formatarInteiro,
  formatarMes,
  formatarPorMil,
} from "./format";
import { criarMapa } from "./mapa";
import { criarIndice, criarIndiceVeiculos } from "./busca";
import { carregarIndice } from "./mm";
import { criarBusca } from "./busca-ui";
import { renderizarMunicipio } from "./municipio";
import { renderizarMarca, renderizarModelo } from "./pagina-mm";
import { renderizarRanking } from "./pagina-ranking";
import { hashMunicipio, lerRota } from "./rotas";
import {
  escreverSelecao,
  lerSelecao,
  ordenarTipos,
  porMilHabitantes,
  valoresDaSelecao,
} from "./selecao";
import type { Dados } from "./dados";
import type { Metrica, Selecao, Tipo } from "./selecao";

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

/** Rótulo do tipo: "Total", "Automóvel"… */
function rotuloTipo(tipos: Tipo[], coluna: string): string {
  return tipos.find((t) => t.coluna === coluna)?.rotulo ?? coluna;
}

function conteudoMunicipio(
  dados: Dados,
  tipos: Tipo[],
  selecao: Selecao,
  valores: Map<string, number>,
  codigo: string,
  toque: boolean,
): string {
  const m = dados.municipios[codigo];
  if (!m) return "";
  const v = valores.get(codigo);
  const rotulo = rotuloTipo(tipos, selecao.tipo);
  const nome = selecao.tipo === "TOTAL" ? "Veículos (total)" : rotulo;
  const porMil = v === undefined ? null : porMilHabitantes(v, m.populacao);
  const linhas = [
    `<strong>${escapar(m.nome)} – ${escapar(m.uf)}</strong>`,
    `${escapar(nome)}: ${v === undefined ? "sem dados" : formatarInteiro(v)}`,
    `Por 1.000 hab.: ${porMil === null ? "–" : formatarPorMil(porMil)}`,
    `População (${dados.meta.populacao.ano}): ${formatarInteiro(m.populacao)}`,
  ];
  if (!toque) {
    linhas.push(
      `<div class="dica-acao">Clique para ver a página da cidade</div>`,
    );
  }
  return linhas.map((l) => `<div>${l}</div>`).join("");
}

function montarLegenda(
  valores: number[],
  limites: number[],
  cores: string[],
  titulo: string,
  metrica: Metrica,
  mes: string,
): void {
  const fmt = metrica === "total" ? formatarInteiro : formatarPorMil;
  const itens = faixas(valores, limites, cores)
    .map((f) => {
      const a = fmt(f.min);
      const b = fmt(f.max);
      const texto = a === b ? a : `${a} – ${b}`;
      return `<li><span class="cor" style="background:${f.cor}"></span>${texto}</li>`;
    })
    .join("");
  el("legenda").innerHTML =
    `<h2>${escapar(titulo)}</h2><ul>${itens}</ul>` +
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

function montarControles(tipos: Tipo[], selecao: Selecao): void {
  const select = el<HTMLSelectElement>("tipo");
  select.innerHTML = tipos
    .map(
      (t) =>
        `<option value="${escapar(t.coluna)}">${escapar(t.rotulo)}</option>`,
    )
    .join("");
  select.value = selecao.tipo;
  for (const r of document.querySelectorAll<HTMLInputElement>(
    'input[name="metrica"]',
  )) {
    r.checked = r.value === selecao.metrica;
  }
}

async function iniciar(): Promise<void> {
  const carregando = el("carregando");
  try {
    const dados = await carregarDados();
    el("mes-referencia").textContent =
      `Dados de ${formatarMes(dados.meta.mes_referencia)}`;
    montarRodape(dados);
    criarBusca(el("busca"), criarIndice(dados.municipios), {
      carregarMais: () => carregarIndice().then(criarIndiceVeiculos),
    });

    const tipos = ordenarTipos(dados.meta.tipos).filter((t) =>
      dados.frota.colunas.includes(t.coluna),
    );
    let selecao = lerSelecao(window.location.search, tipos);
    montarControles(tipos, selecao);

    const porTipo = new Map<string, Map<string, number>>();
    const valoresDoTipo = (coluna: string) => {
      let v = porTipo.get(coluna);
      if (!v) {
        v = valoresPorCodigo(dados.frota, coluna);
        porTipo.set(coluna, v);
      }
      return v;
    };

    const municipios = municipiosGeoJSON(dados.topo);
    const divisas = divisasEstaduais(dados.topo);

    const dica = el("dica");
    const info = el("info");
    const area = el("mapa-area");
    const toque = window.matchMedia("(hover: none)").matches;
    let codigoInfo: string | null = null;

    const conteudoAtual = (codigo: string) =>
      conteudoMunicipio(
        dados,
        tipos,
        selecao,
        valoresDoTipo(selecao.tipo),
        codigo,
        toque,
      );

    const limitesIniciais = limitesParaValores(
      [...valoresDoTipo(selecao.tipo).values()],
      CLASSES,
    );

    const mapa = await criarMapa({
      container: el("mapa"),
      municipios,
      divisas,
      cor: expressaoCor(
        "valor",
        limitesIniciais,
        coresParaClasses(limitesIniciais.length + 1, CORES_7),
      ),
      aoApontar: (codigo, x, y) => {
        if (toque) return;
        if (codigo === null) {
          dica.hidden = true;
          return;
        }
        dica.innerHTML = conteudoAtual(codigo);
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
        if (!toque) {
          if (codigo !== null && dados.municipios[codigo]) {
            window.location.hash = hashMunicipio(
              codigo,
              dados.municipios[codigo]?.nome,
            );
          }
          return;
        }
        codigoInfo = codigo;
        if (codigo === null) {
          info.hidden = true;
          return;
        }
        info.querySelector(".info-conteudo")!.innerHTML =
          conteudoAtual(codigo) +
          `<a class="info-link" href="${hashMunicipio(codigo, dados.municipios[codigo]?.nome)}">Ver página da cidade →</a>`;
        info.hidden = false;
      },
    });

    const aplicar = (atualizarUrl: boolean) => {
      const doTipo = valoresDoTipo(selecao.tipo);
      const valores = valoresDaSelecao(
        doTipo,
        dados.municipios,
        selecao.metrica,
      );
      const lista = [...valores.values()];
      const limites = limitesParaValores(lista, CLASSES);
      const cores = coresParaClasses(limites.length + 1, CORES_7);
      mapa.definirValores(valores);
      mapa.definirCor(expressaoCor("valor", limites, cores));
      const rotulo = rotuloTipo(tipos, selecao.tipo);
      const titulo =
        selecao.metrica === "total"
          ? selecao.tipo === "TOTAL"
            ? "Total de veículos"
            : rotulo
          : `${rotulo} por 1.000 habitantes`;
      montarLegenda(
        lista,
        limites,
        cores,
        titulo,
        selecao.metrica,
        dados.frota.mes,
      );
      if (codigoInfo !== null && !info.hidden) {
        info.querySelector(".info-conteudo")!.innerHTML =
          conteudoAtual(codigoInfo);
      }
      dica.hidden = true;
      if (atualizarUrl) {
        const busca = escreverSelecao(selecao, window.location.search);
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${busca}${window.location.hash}`,
        );
      }
    };

    aplicar(false);

    el<HTMLSelectElement>("tipo").addEventListener("change", (e) => {
      selecao = { ...selecao, tipo: (e.target as HTMLSelectElement).value };
      aplicar(true);
    });
    for (const r of document.querySelectorAll<HTMLInputElement>(
      'input[name="metrica"]',
    )) {
      r.addEventListener("change", () => {
        if (!r.checked) return;
        selecao = { ...selecao, metrica: r.value as Metrica };
        aplicar(true);
      });
    }
    window.addEventListener("popstate", () => {
      selecao = lerSelecao(window.location.search, tipos);
      montarControles(tipos, selecao);
      aplicar(false);
    });

    info.querySelector(".info-fechar")!.addEventListener("click", () => {
      info.hidden = true;
      codigoInfo = null;
      mapa.destacar(null);
    });
    const pagina = el("pagina-municipio");
    const partesMapa = [
      el("mapa-area"),
      document.querySelector<HTMLElement>(".controles")!,
    ];
    let mostrandoMunicipio = false;
    const mostrarRota = () => {
      const rota = lerRota(window.location.hash);
      if (rota.pagina !== "mapa") {
        if (rota.pagina === "municipio")
          renderizarMunicipio(pagina, dados, rota.codigo, municipios);
        else if (rota.pagina === "marca")
          void renderizarMarca(pagina, dados, rota.marca);
        else if (rota.pagina === "modelo")
          void renderizarModelo(pagina, dados, rota.marca, rota.modelo);
        else void renderizarRanking(pagina, dados, rota.uf);
        pagina.hidden = false;
        for (const p of partesMapa) p.hidden = true;
        dica.hidden = true;
        mostrandoMunicipio = true;
        window.scrollTo(0, 0);
      } else {
        pagina.hidden = true;
        for (const p of partesMapa) p.hidden = false;
        document.title = "Quantos Carros";
        if (mostrandoMunicipio) mapa.redimensionar();
        mostrandoMunicipio = false;
      }
    };
    window.addEventListener("hashchange", mostrarRota);
    mostrarRota();

    carregando.hidden = true;
  } catch (erro) {
    console.error(erro);
    carregando.textContent =
      "Não foi possível carregar os dados do mapa. Tente recarregar a página.";
  }
}

void iniciar();
