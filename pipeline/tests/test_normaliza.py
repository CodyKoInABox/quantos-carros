import pytest
from pipeline.renavam.normaliza import nome_marca, nome_modelo, normalizar


@pytest.mark.parametrize(
    "bruto, marca, modelo, versao",
    [
        ("VW/GOL 1.0", "VOLKSWAGEN", "GOL", "GOL 1.0"),
        ("VW/NOVO GOL 1.0", "VOLKSWAGEN", "GOL", "NOVO GOL 1.0"),
        ("CHEV/ONIX 10MT LT2", "CHEVROLET", "ONIX", "ONIX 10MT LT2"),
        ("CHEV/ONIX PLUS 10TAT LTZ", "CHEVROLET", "ONIX PLUS", "ONIX PLUS 10TAT LTZ"),
        ("GM/CORSA WIND", "CHEVROLET", "CORSA", "CORSA WIND"),
        ("GM/CHEVROLET C10", "CHEVROLET", "C10", "C10"),
        ("HYUNDAI/HB20 1.0M COMFOR", "HYUNDAI", "HB20", "HB20 1.0M COMFOR"),
        ("HYUNDAI/HB20S 10M COMFOR", "HYUNDAI", "HB20S", "HB20S 10M COMFOR"),
        ("HONDA/CG 160 FAN", "HONDA", "CG", "CG 160 FAN"),
        ("HONDA/CG150 TITAN KS", "HONDA", "CG", "CG150 TITAN KS"),
        ("HONDA/NXR160 BROS ESDD", "HONDA", "BROS", "NXR160 BROS ESDD"),
        ("HONDA/C100 BIZ ES", "HONDA", "BIZ", "C100 BIZ ES"),
        ("HONDA/C100 DREAM", "HONDA", "DREAM", "C100 DREAM"),
        ("YAMAHA/YBR150 FACTOR ED", "YAMAHA", "FACTOR", "YBR150 FACTOR ED"),
        ("YAMAHA/XTZ250 LANDER", "YAMAHA", "LANDER", "XTZ250 LANDER"),
        ("I/TOYOTA HILUX CD4X4 SRV", "TOYOTA", "HILUX", "HILUX CD4X4 SRV"),
        ("I/TOYOTA HILUXSW4 SRV4X4", "TOYOTA", "SW4", "HILUXSW4 SRV4X4"),
        ("TOYOTA/CCROSS XRE 20", "TOYOTA", "COROLLA CROSS", "CCROSS XRE 20"),
        ("M.BENZ/ATEGO 2426", "MERCEDES-BENZ", "ATEGO", "ATEGO 2426"),
        ("MERCEDES BENZ", "MERCEDES-BENZ", "(SEM MODELO)", ""),
        ("JTA/SUZUKI EN125 YES", "SUZUKI", "YES", "EN125 YES"),
        ("JTA/ZONTES 350E", "ZONTES", "350E", "350E"),
        ("CAOACHERY/TIGGO7 SPORT", "CHERY", "TIGGO 7", "TIGGO7 SPORT"),
        ("CAOACHERY/TIGGO 5X TXS", "CHERY", "TIGGO 5X", "TIGGO 5X TXS"),
        ("RE/ROYAL HUNTER 350", "ROYAL ENFIELD", "HUNTER 350", "ROYAL HUNTER 350"),
        ("FORD/F4000", "FORD", "F-4000", "F4000"),
        ('"FORD', "FORD", "(SEM MODELO)", ""),
        ("CITROEN PICASSO II20GLXA", "CITROEN", "C4 PICASSO", "PICASSO II20GLXA"),
        ("I/DODGE JOURNEY R/T", "DODGE", "JOURNEY", "JOURNEY R/T"),
        ("LR/DISC SPT D180 SE", "LAND ROVER", "DISCOVERY SPORT", "DISC SPT D180 SE"),
        ("BMW/320I ACTIVE FLEX", "BMW", "SÉRIE 3", "320I ACTIVE FLEX"),
        ("HARLEY DAVIDSON/FLHX", "HARLEY-DAVIDSON", "FLHX", "FLHX"),
    ],
)
def test_marca_modelo_versao(bruto, marca, modelo, versao):
    v = normalizar(bruto)
    assert (v.marca, v.modelo, v.versao) == (marca, modelo, versao)


def test_atributos_de_prefixo():
    assert normalizar("I/TOYOTA HILUX CD4X4 SRV").importado is True
    assert normalizar("VW/GOL 1.0").importado is False
    r = normalizar("SR/RANDON SR CA")
    assert (r.marca, r.grupo) == ("RANDON", "reboque")
    assert normalizar("REB/RANDON RE").grupo == "reboque"
    assert normalizar("M.A./CASE 580H").grupo == "maquina"
    s = normalizar("Sem Informação")
    assert (s.marca, s.grupo) == ("SEM INFORMACAO", "sem_informacao")
    assert normalizar("Não Identificado").grupo == "sem_informacao"


def test_nomes_para_exibir():
    assert nome_marca("VOLKSWAGEN") == "Volkswagen"
    assert nome_marca("MERCEDES-BENZ") == "Mercedes-Benz"
    assert nome_marca("BMW") == "BMW"
    assert nome_marca("CITROEN") == "Citroën"
    assert nome_marca("SHINERAY") == "Shineray"
    assert nome_modelo("VOLKSWAGEN", "GOL") == "Gol"
    assert nome_modelo("VOLKSWAGEN", "UP") == "up!"
    assert nome_modelo("CHEVROLET", "ONIX PLUS") == "Onix Plus"
    assert nome_modelo("HYUNDAI", "HB20") == "HB20"
    assert nome_modelo("HONDA", "HR-V") == "HR-V"
    assert nome_modelo("FIAT", "STRADA") == "Strada"
    assert nome_modelo("HONDA", "XRE") == "XRE"
    assert nome_modelo("VOLKSWAGEN", "T-CROSS") == "T-Cross"
    assert nome_modelo("FORD", "(SEM MODELO)") == "Sem modelo informado"
