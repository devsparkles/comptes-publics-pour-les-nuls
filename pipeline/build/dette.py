"""Dette, déficit et charge d'intérêts (Eurostat gov_10dd_edpt1) + détenteurs de la dette (gov_10dd_ggd)."""
from __future__ import annotations

from ..jsonstat import iter_cells
from ..schema import Observation, Source
from .cofog import SECTEUR, SOURCE_POP, eur_par_habitant, source_from, statut

DATASET_EDP = "gov_10dd_edpt1"
DATASET_GGD = "gov_10dd_ggd"
SOURCE_EDP = "eurostat-gov_10dd_edpt1"
SOURCE_GGD = "eurostat-gov_10dd_ggd"

UNITES = {"PC_GDP": "PC_PIB", "MIO_EUR": "EUR_M"}
# Agrégats de comptabilité nationale (SEC 2010) retenus et nom d'indicateur canonique.
AGREGATS = {"GD": "dette_publique", "B9": "solde_public", "D41PAY": "interets_dette"}
# Détenteurs de la dette (secteur créancier) : partition complète du total S1_S2.
DETENTEURS = ["S121", "S122_S123", "S124-S129", "S11_S14_S15", "S2"]
DETENTEUR_TOTAL = "S1_S2"


def edp_params(zones: list[str], since: str) -> dict:
    return {"sector": SECTEUR, "na_item": list(AGREGATS), "unit": list(UNITES), "geo": zones, "sinceTimePeriod": since}


def ggd_params(zones: list[str], since: str) -> dict:
    return {"sector": SECTEUR, "na_item": "GD", "maturity": "TOTAL", "unit": "PC_GDP",
            "sector2": DETENTEURS + [DETENTEUR_TOTAL], "geo": zones, "sinceTimePeriod": since}


def obs_id(zone: str, nomenclature: str, code: str, unite: str, periode: str) -> str:
    return f"{zone}.{nomenclature}.{code}.{unite}.{periode}".lower()


def build(edp_doc: dict, ggd_doc: dict, pop_doc: dict) -> tuple[list[Observation], list[Source]]:
    population = {(d["geo"], d["time"]): v for d, v, _ in iter_cells(pop_doc)}
    observations: list[Observation] = []

    for dims, value, flag in iter_cells(edp_doc):
        zone, code, periode, unite = dims["geo"], dims["na_item"], dims["time"], UNITES[dims["unit"]]
        common = dict(indicateur=AGREGATS[code], zone=zone, periode=periode, secteur=SECTEUR, nomenclature="sec",
                      code=code, source_id=SOURCE_EDP, statut=statut(flag))
        observations.append(Observation(id=obs_id(zone, "sec", code, unite, periode), valeur=value, unite=unite,
                                        methode="api", **common))
        pop = population.get((zone, periode))
        if unite == "EUR_M" and code == "GD" and pop:
            observations.append(Observation(
                id=obs_id(zone, "sec", code, "EUR_HAB", periode), valeur=eur_par_habitant(value, pop), unite="EUR_HAB",
                methode="calcul", formule=f"{SOURCE_EDP} (GD, MIO_EUR) × 10^6 / ({SOURCE_POP} POP_NC THS_PER × 10^3)",
                **common))

    for dims, value, flag in iter_cells(ggd_doc):
        zone, code, periode = dims["geo"], dims["sector2"], dims["time"]
        observations.append(Observation(
            id=obs_id(zone, "detenteur", code, "PC_PIB", periode), indicateur="dette_publique_par_detenteur", zone=zone,
            periode=periode, secteur=SECTEUR, valeur=value, unite="PC_PIB", nomenclature="detenteur", code=code,
            source_id=SOURCE_GGD, statut=statut(flag), methode="api"))

    sources = [source_from(edp_doc, SOURCE_EDP, DATASET_EDP), source_from(ggd_doc, SOURCE_GGD, DATASET_GGD)]
    return observations, sources
