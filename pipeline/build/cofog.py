"""Dépense publique par fonction (COFOG), Eurostat gov_10a_exp, + €/habitant calculé avec nama_10_pe."""
from __future__ import annotations

from ..jsonstat import iter_cells
from ..schema import Observation, Source

DATASET_EXP = "gov_10a_exp"
DATASET_POP = "nama_10_pe"
SOURCE_EXP = "eurostat-gov_10a_exp"
SOURCE_POP = "eurostat-nama_10_pe"
SECTEUR = "S13"  # administrations publiques (État + Sécu + collectivités)

UNITES_EUROSTAT = {"PC_GDP": "PC_PIB", "PC_TOT": "PC_TOT", "MIO_EUR": "EUR_M"}


def statut(flag: str) -> str:
    return "provisoire" if "p" in flag else "definitif"


def exp_params(zones: list[str], codes: list[str], since: str) -> dict:
    return {
        "sector": SECTEUR, "na_item": "TE", "unit": list(UNITES_EUROSTAT),
        "cofog99": codes, "geo": zones, "sinceTimePeriod": since,
    }


def pop_params(zones: list[str], since: str) -> dict:
    return {"na_item": "POP_NC", "unit": "THS_PER", "geo": zones, "sinceTimePeriod": since}


def obs_id(zone: str, code: str, unite: str, periode: str) -> str:
    return f"{zone}.cofog.{code}.{unite}.{periode}".lower()


def eur_par_habitant(millions_eur: float, milliers_habitants: float) -> float:
    if milliers_habitants <= 0:
        raise ValueError("population nulle ou négative")
    return round(millions_eur * 1_000_000 / (milliers_habitants * 1_000))


def source_from(doc: dict, source_id: str, dataset: str) -> Source:
    return Source(
        id=source_id,
        titre=doc.get("label", dataset),
        editeur="Eurostat",
        url=f"https://ec.europa.eu/eurostat/databrowser/view/{dataset}/default/table",
        mise_a_jour=doc.get("updated", "")[:10],
        licence="Eurostat — réutilisation libre avec mention de la source",
        methode="api",
    )


def build(exp_doc: dict, pop_doc: dict) -> tuple[list[Observation], list[Source]]:
    population = {(d["geo"], d["time"]): v for d, v, _ in iter_cells(pop_doc)}
    observations: list[Observation] = []

    for dims, value, flag in iter_cells(exp_doc):
        zone, code, periode = dims["geo"], dims["cofog99"], dims["time"]
        unite = UNITES_EUROSTAT[dims["unit"]]
        common = dict(indicateur="depense_publique", zone=zone, periode=periode, secteur=SECTEUR,
                      nomenclature="cofog", code=code, source_id=SOURCE_EXP, statut=statut(flag))
        observations.append(Observation(id=obs_id(zone, code, unite, periode), valeur=value, unite=unite,
                                        methode="api", **common))

        pop = population.get((zone, periode))
        if unite == "EUR_M" and pop:
            observations.append(Observation(
                id=obs_id(zone, code, "EUR_HAB", periode), valeur=eur_par_habitant(value, pop), unite="EUR_HAB",
                methode="calcul", formule=f"{SOURCE_EXP} (MIO_EUR) × 10^6 / ({SOURCE_POP} POP_NC THS_PER × 10^3)",
                **common))

    sources = [source_from(exp_doc, SOURCE_EXP, DATASET_EXP), source_from(pop_doc, SOURCE_POP, DATASET_POP)]
    return observations, sources
