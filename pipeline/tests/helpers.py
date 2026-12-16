"""Monta planilhas pequenas no layout da SENATRAN para os testes."""

from __future__ import annotations

import io

TIPOS = ["AUTOMOVEL", "MOTOCICLETA", "CAMINHAO"]
HEADER = ["UF", "MUNICIPIO", "TOTAL", *TIPOS]

DADOS = [
    ["AC", "ACRELANDIA", 10, 6, 3, 1],
    ["SP", "SAO PAULO", 100, 70, 20, 10],
    ["SP", "MUNICIPIO NAO INFORMADO", 4, 4, 0, 0],
    ["RJ", "PARATI", 7, 2, 5, 0],
]


def linhas(dados=None, cabecalho_duplicado=True, total_nacional=None):
    dados = DADOS if dados is None else dados
    if total_nacional is None:
        total_nacional = sum(r[2] for r in dados)
    rows = [
        ["Frota de veículos ... - OUTUBRO/2026", None, None, None, None, None],
        [None, None, total_nacional, None, None, None],
        list(HEADER),
    ]
    if cabecalho_duplicado:
        rows.append(list(HEADER))
    rows.extend(list(r) for r in dados)
    return rows


def xlsx_bytes(rows, titulo_aba="OUTUBRO_2026", aba_extra=False) -> bytes:
    import openpyxl

    wb = openpyxl.Workbook()
    if aba_extra:
        ws0 = wb.active
        ws0.title = "Glossário"
        ws0.append(["Termos e Definições"])
        ws = wb.create_sheet(titulo_aba)
    else:
        ws = wb.active
        ws.title = titulo_aba
    for r in rows:
        ws.append(r)
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
