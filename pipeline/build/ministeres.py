"""Budget de l'État par mission (PLF), plafonds d'emplois (ETPT, LFI) et performance (RAP), Direction du budget."""
from __future__ import annotations

from collections import defaultdict

from ..schema import Observation, Performance, Source
from ..sources.economie import page_url

DATASET_CREDITS = "plf25-depenses-2025-selon-destination"
DATASET_ETPT = "etpt-par-ministere-mission-programme-pour-le-bg-et-les-ba-lfi-2023"
DATASET_RAP = "performance-de-la-depense-rap-2025"
SOURCE_CREDITS = "dbudget-plf25-depenses"
SOURCE_ETPT = "dbudget-lfi23-etpt"
SOURCE_RAP = "dbudget-rap25-performance"

ANNEE_CREDITS = "2025"
ANNEE_ETPT = "2023"
SECTEUR = "S1311"  # État (administration centrale)
TITRE_PERSONNEL = "2"  # titre 2 de la LOLF : dépenses de personnel
TOTAL = "TOTAL"

RESULTATS = {
    "cible atteinte": "atteinte",
    "amélioration": "amelioration",
    "absence amélioration": "sans_amelioration",
}  # tout le reste (non renseignée, non retenue, vide) → non_renseigne


def obs_id(code: str, suffixe: str, periode: str) -> str:
    return f"fr.mission.{code}.{suffixe}.{periode}".lower()


def _obs(code: str, suffixe: str, periode: str, indicateur: str, valeur: float, unite: str, source_id: str,
         formule: str = "") -> Observation:
    return Observation(id=obs_id(code, suffixe, periode), indicateur=indicateur, zone="FR", periode=periode,
                       secteur=SECTEUR, valeur=valeur, unite=unite, nomenclature="mission", code=code,
                       source_id=source_id, statut="prevision", methode="calcul" if formule else "api",
                       formule=formule)


def credits_observations(rows: list[dict]) -> list[Observation]:
    """Crédits de paiement du budget général par mission, total et dépenses de personnel (titre 2), en M€."""
    cp: dict[str, float] = defaultdict(float)
    personnel: dict[str, float] = defaultdict(float)
    for row in rows:
        if row["typebudget"] != "BG" or row["exercice"] != int(ANNEE_CREDITS):
            continue
        montant = (row["credit_de_paiement"] or 0) / 1e6
        cp[row["mission"]] += montant
        if row["titre"] == TITRE_PERSONNEL:
            personnel[row["mission"]] += montant
    somme = f"Somme des crédits de paiement des lignes de {SOURCE_CREDITS} (budget général)"
    observations = [_obs(m, "eur_m", ANNEE_CREDITS, "credits_paiement", round(v, 3), "EUR_M", SOURCE_CREDITS, somme)
                    for m, v in cp.items()]
    observations += [_obs(m, "personnel.eur_m", ANNEE_CREDITS, "credits_paiement_personnel", round(personnel[m], 3),
                          "EUR_M", SOURCE_CREDITS, somme + ", titre 2 (personnel)") for m in cp]
    observations.append(_obs(TOTAL, "eur_m", ANNEE_CREDITS, "credits_paiement", round(sum(cp.values()), 3), "EUR_M",
                             SOURCE_CREDITS, somme + ", toutes missions"))
    observations.append(_obs(TOTAL, "personnel.eur_m", ANNEE_CREDITS, "credits_paiement_personnel",
                             round(sum(personnel.values()), 3), "EUR_M", SOURCE_CREDITS,
                             somme + ", titre 2 (personnel), toutes missions"))
    return observations


def etpt_observations(rows: list[dict]) -> list[Observation]:
    """Plafonds d'emplois votés en ETPT par mission (budget général et budgets annexes)."""
    etpt: dict[str, float] = defaultdict(float)
    for row in rows:
        etpt[row["code_mission"]] += row["etpt_lfi_2023"] or 0
    somme = f"Somme des ETPT LFI des programmes de {SOURCE_ETPT}"
    observations = [_obs(m, "etpt", ANNEE_ETPT, "plafond_emplois", round(v, 2), "ETPT", SOURCE_ETPT, somme)
                    for m, v in etpt.items()]
    observations.append(_obs(TOTAL, "etpt", ANNEE_ETPT, "plafond_emplois", round(sum(etpt.values()), 2), "ETPT",
                             SOURCE_ETPT, somme + ", toutes missions"))
    return observations


def _texte(value) -> str:
    """Valeur publiée → texte d'une ligne (espaces insécables et retours normalisés)."""
    return " ".join(str(value).split()) if value is not None else ""


def _code(value) -> str:
    return str(int(value)) if isinstance(value, float) and value.is_integer() else _texte(value)


def performance_rows(rows: list[dict]) -> list[Performance]:
    """Sous-indicateurs des programmes (les indicateurs de mission reprennent ceux des programmes : exclus)."""
    seen: dict[str, int] = defaultdict(int)
    result = []
    for row in rows:
        if row["type_de_secteur"] != "Programme":
            continue
        base = ".".join(filter(None, [_texte(row["code_externe_indicateur"]), _code(row["ordre_ssi"])])).lower()
        seen[base] += 1
        result.append(Performance(
            id=base if seen[base] == 1 else f"{base}.{seen[base]}",
            mission=row["code_mission"], programme=_code(row["code_programme"]), programme_libelle=_texte(row["programme"]),
            objectif=_texte(row["libelle_objectif"]), indicateur=_texte(row["libelle_indicateur"]),
            sous_indicateur=_texte(row["libelle_sous_indicateur"]) or _texte(row["libelle_indicateur"]), unite=_texte(row["unite"]),
            sens=_texte(row["evolution"]), realise_2024=_texte(row["exec_2024"]), cible_2025=_texte(row["2025_cible"]),
            realise_2025=_texte(row["exec_2025"]),
            resultat=RESULTATS.get(_texte(row["atteinte_de_la_cible_2025"]), "non_renseigne"), source_id=SOURCE_RAP))
    return result


def source_from(meta: dict, source_id: str, dataset: str) -> Source:
    default = meta["metas"]["default"]
    return Source(id=source_id, titre=default["title"], editeur="Direction du budget", url=page_url(dataset),
                  mise_a_jour=default["modified"][:10], licence=default.get("license") or "Licence Ouverte v2.0 (Etalab)",
                  methode="api")


def build(credits: list[dict], etpt: list[dict], rap: list[dict], metas: dict[str, dict]
          ) -> tuple[list[Observation], list[Performance], list[Source]]:
    observations = credits_observations(credits) + etpt_observations(etpt)
    sources = [source_from(metas[DATASET_CREDITS], SOURCE_CREDITS, DATASET_CREDITS),
               source_from(metas[DATASET_ETPT], SOURCE_ETPT, DATASET_ETPT),
               source_from(metas[DATASET_RAP], SOURCE_RAP, DATASET_RAP)]
    return observations, performance_rows(rap), sources
