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
import { camadaDoTipo, carregarCamadaVeiculo, tituloDaLegenda } from "./camada";
import type { Camada } from "./camada";
import {
  escreverSelecao,
  lerSelecao,
  ordenarTipos,
  porMilHabitantes,
  valoresDaSelecao,
} from "./selecao";
import type { Dados } from "./dados";
import type { Metrica, Selecao, Tipo } from "./selecao";
import { carregarCamadaDimensao } from "./dim-mapa";
import { carregarMetaDim } from "./dim";
import type { MetaDim } from "./dim";
import { DIMENSOES_MAPA } from "./selecao";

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
  camada: Camada,
  frotaTotal: Map<string, number>,
  codigo: string,
  toque: boolean,
): string {
  const m = dados.municipios[codigo];
  if (!m) return "";
  const v = camada.base.get(codigo);
  const porMil = v === undefined ? null : porMilHabitantes(v, m.populacao);
  const linhas = [
    `<strong>${escapar(m.nome)} – ${escapar(m.uf)}</strong>`,
    `${escapar(camada.nome)}: ${v === undefined ? "sem dados" : formatarInteiro(v)}`,
    `Por 1.000 hab.: ${porMil === null ? "–" : formatarPorMil(porMil)}`,
  ];
  if (camada.pagina || camada.participacao) {
    const t = frotaTotal.get(codigo);
    linhas.push(
      "% da frota: " +
        (v === undefined || !t ? "–" : formatarPorMil((v / t) * 100) + "%"),
    );
  }
  linhas.push(
    `População (${dados.meta.populacao.ano}): ${formatarInteiro(m.populacao)}`,
  );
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
  const fmt =
    metrica === "total"
      ? formatarInteiro
      : metrica === "por1000"
        ? formatarPorMil
        : (v: number) => `${formatarPorMil(v)}%`;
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
  select.disabled = selecao.veiculo !== null || !!selecao.dimensao;
  el("metrica-participacao").hidden =
    selecao.veiculo === null && !selecao.dimensao;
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

    let camadaAtual: Camada = camadaDoTipo(
      tipos,
      selecao.tipo,
      valoresDoTipo(selecao.tipo),
    );
    const conteudoAtual = (codigo: string) =>
      conteudoMunicipio(
        dados,
        camadaAtual,
        valoresDoTipo("TOTAL"),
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

    const filtroAtivo = el("filtro-ativo");
    const limparFiltro = () => {
      selecao = {
        ...selecao,
        veiculo: null,
        dimensao: null,
        metrica: selecao.metrica === "participacao" ? "total" : selecao.metrica,
      };
      montarControles(tipos, selecao);
      sincronizarMaisFiltros();
      void aplicar(true);
    };
    const mostrarFiltro = () => {
      if (selecao.dimensao && camadaAtual.participacao) {
        filtroAtivo.hidden = false;
        filtroAtivo.innerHTML =
          `Mostrando <strong>${escapar(camadaAtual.nome)}</strong> · ` +
          `<button type="button" class="filtro-limpar">Limpar filtro</button>`;
        filtroAtivo
          .querySelector("button")!
          .addEventListener("click", limparFiltro);
        return;
      }
      if (!selecao.veiculo || !camadaAtual.pagina) {
        filtroAtivo.hidden = true;
        filtroAtivo.innerHTML = "";
        return;
      }
      filtroAtivo.hidden = false;
      filtroAtivo.innerHTML =
        `Mostrando <strong>${escapar(camadaAtual.nome)}</strong> · ` +
        `<a href="${camadaAtual.pagina}">ver página</a> · ` +
        `<button type="button" class="filtro-limpar">Limpar filtro</button>`;
      filtroAtivo
        .querySelector("button")!
        .addEventListener("click", limparFiltro);
    };

    let seq = 0;
    const aplicar = async (atualizarUrl: boolean) => {
      const n = ++seq;
      if (selecao.dimensao) {
        filtroAtivo.hidden = false;
        filtroAtivo.textContent = "Carregando filtro…";
        let c: Camada | null = null;
        try {
          c = await carregarCamadaDimensao(dados, selecao.dimensao);
        } catch (e) {
          console.error(e);
        }
        if (n !== seq) return;
        if (c) camadaAtual = c;
        else {
          selecao = {
            ...selecao,
            dimensao: null,
            metrica:
              selecao.metrica === "participacao" ? "total" : selecao.metrica,
          };
          montarControles(tipos, selecao);
          atualizarUrl = true;
          camadaAtual = camadaDoTipo(
            tipos,
            selecao.tipo,
            valoresDoTipo(selecao.tipo),
          );
        }
        sincronizarMaisFiltros();
      } else if (selecao.veiculo) {
        filtroAtivo.hidden = false;
        filtroAtivo.textContent = "Carregando marca/modelo…";
        let c: Camada | null = null;
        try {
          c = await carregarCamadaVeiculo(dados, selecao.veiculo);
        } catch (e) {
          console.error(e);
        }
        if (n !== seq) return;
        if (c) camadaAtual = c;
        else {
          selecao = {
            ...selecao,
            veiculo: null,
            metrica:
              selecao.metrica === "participacao" ? "total" : selecao.metrica,
          };
          montarControles(tipos, selecao);
          atualizarUrl = true;
          camadaAtual = camadaDoTipo(
            tipos,
            selecao.tipo,
            valoresDoTipo(selecao.tipo),
          );
        }
      } else {
        camadaAtual = camadaDoTipo(
          tipos,
          selecao.tipo,
          valoresDoTipo(selecao.tipo),
        );
      }
      const valores = valoresDaSelecao(
        camadaAtual.base,
        dados.municipios,
        selecao.metrica,
        valoresDoTipo("TOTAL"),
      );
      const lista = [...valores.values()];
      const limites = limitesParaValores(lista, CLASSES);
      const cores = coresParaClasses(limites.length + 1, CORES_7);
      mapa.definirValores(valores);
      mapa.definirCor(expressaoCor("valor", limites, cores));
      montarLegenda(
        lista,
        limites,
        cores,
        tituloDaLegenda(camadaAtual, selecao.metrica),
        selecao.metrica,
        dados.frota.mes,
      );
      if (codigoInfo !== null && !info.hidden) {
        info.querySelector(".info-conteudo")!.innerHTML =
          conteudoAtual(codigoInfo);
      }
      dica.hidden = true;
      mostrarFiltro();
      if (atualizarUrl) {
        const busca = escreverSelecao(selecao, window.location.search);
        window.history.replaceState(
          null,
          "",
          `${window.location.pathname}${busca}${window.location.hash}`,
        );
      }
    };

    criarBusca(el("filtro-veiculo"), [], {
      id: "filtro-veiculo-campo",
      rotulo: "Filtrar por marca ou modelo",
      carregarMais: () => carregarIndice().then(criarIndiceVeiculos),
      aoEscolher: (item) => {
        const r = lerRota(item.hash);
        if (r.pagina === "marca")
          selecao = {
            ...selecao,
            veiculo: { marca: r.marca, modelo: null },
            dimensao: null,
          };
        else if (r.pagina === "modelo")
          selecao = {
            ...selecao,
            veiculo: { marca: r.marca, modelo: r.modelo },
            dimensao: null,
          };
        else return;
        montarControles(tipos, selecao);
        void aplicar(true);
      },
    });

    // ----- Mais filtros (dimensões) -----
    const maisFiltros = el<HTMLDetailsElement>("mais-filtros");
    const selDim = el<HTMLSelectElement>("dimensao");
    const selValor = el<HTMLSelectElement>("dimensao-valor");
    let metaDim: MetaDim | null = null;
    let metaDimPromise: Promise<void> | null = null;

    const prepararMaisFiltros = () => {
      if (!metaDimPromise) {
        metaDimPromise = carregarMetaDim().then((m) => {
          metaDim = m;
          selDim.innerHTML =
            `<option value="">Escolha…</option>` +
            DIMENSOES_MAPA.filter((d) => m.dimensoes[d])
              .map(
                (d) =>
                  `<option value="${d}">${escapar(m.dimensoes[d]!.nome)}</option>`,
              )
              .join("");
          sincronizarMaisFiltros();
        });
        metaDimPromise.catch(() => {
          metaDimPromise = null;
        });
      }
      return metaDimPromise;
    };

    const preencherValores = (dim: string, valor: string | null) => {
      const cats = metaDim?.dimensoes[dim]?.categorias ?? [];
      selValor.disabled = !dim;
      selValor.innerHTML =
        `<option value="">Escolha…</option>` +
        cats
          .filter((c) => !(dim === "restricao" && c.slug === "sem-restricao"))
          .map(
            (c) =>
              `<option value="${escapar(c.slug)}">${escapar(c.rotulo)}</option>`,
          )
          .join("");
      selValor.value = valor ?? "";
    };

    /** Deixa os selects de acordo com a seleção atual. */
    function sincronizarMaisFiltros(): void {
      const d = selecao.dimensao ?? null;
      maisFiltros.classList.toggle("ativo", d !== null);
      if (!metaDim) {
        if (d) void prepararMaisFiltros();
        return;
      }
      selDim.value = d?.dim ?? "";
      preencherValores(d?.dim ?? selDim.value, d?.valor ?? null);
      if (!d && !selDim.value) preencherValores("", null);
    }

    maisFiltros.addEventListener("toggle", () => {
      if (maisFiltros.open) void prepararMaisFiltros();
    });
    selDim.addEventListener("change", () => {
      preencherValores(selDim.value, null);
    });
    selValor.addEventListener("change", () => {
      if (!selDim.value || !selValor.value) return;
      selecao = {
        ...selecao,
        tipo: "TOTAL",
        veiculo: null,
        dimensao: { dim: selDim.value, valor: selValor.value },
      };
      maisFiltros.open = false;
      montarControles(tipos, selecao);
      void aplicar(true);
    });
    document.addEventListener("click", (e) => {
      if (maisFiltros.open && !maisFiltros.contains(e.target as Node))
        maisFiltros.open = false;
    });
    sincronizarMaisFiltros();

    void aplicar(false);

    el<HTMLSelectElement>("tipo").addEventListener("change", (e) => {
      selecao = {
        ...selecao,
        tipo: (e.target as HTMLSelectElement).value,
        dimensao: null,
      };
      sincronizarMaisFiltros();
      void aplicar(true);
    });
    for (const r of document.querySelectorAll<HTMLInputElement>(
      'input[name="metrica"]',
    )) {
      r.addEventListener("change", () => {
        if (!r.checked) return;
        selecao = { ...selecao, metrica: r.value as Metrica };
        void aplicar(true);
      });
    }
    window.addEventListener("popstate", () => {
      selecao = lerSelecao(window.location.search, tipos);
      montarControles(tipos, selecao);
      sincronizarMaisFiltros();
      void aplicar(false);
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
