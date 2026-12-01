"""Modèle canonique : toute donnée affichée sur le site est une Observation rattachée à une Source."""
from __future__ import annotations

import math
from dataclasses import dataclass, fields

UNITES = frozenset({"PC_PIB", "PC_TOT", "EUR_MD", "EUR_M", "EUR_HAB", "ETPT", "NB", "PCT"})
METHODES = frozenset({"api", "csv", "llm_valide", "calcul"})
STATUTS = frozenset({"provisoire", "definitif", "prevision"})  # prevision : montant voté ou proposé, pas encore exécuté


@dataclass(frozen=True)
class Source:
    id: str
    titre: str
    editeur: str
    url: str
    mise_a_jour: str  # date de mise à jour annoncée par l'éditeur (pas la date de téléchargement : garantit la reproductibilité)
    licence: str
    methode: str


@dataclass(frozen=True)
class Observation:
    id: str
    indicateur: str
    zone: str
    periode: str
    secteur: str
    valeur: float
    unite: str
    nomenclature: str
    code: str
    source_id: str
    statut: str
    methode: str
    formule: str = ""


RESULTATS = frozenset({"atteinte", "amelioration", "sans_amelioration", "non_renseigne"})


@dataclass(frozen=True)
class Performance:
    """Un sous-indicateur de performance tel que publié (valeurs textuelles : unités et formats hétérogènes)."""
    id: str
    mission: str
    programme: str
    programme_libelle: str
    objectif: str
    indicateur: str
    sous_indicateur: str
    unite: str
    sens: str
    realise_2024: str
    cible_2025: str
    realise_2025: str
    resultat: str
    source_id: str


def columns(cls) -> list[str]:
    return [f.name for f in fields(cls)]


def observation_errors(obs: Observation, source_ids: set[str]) -> list[str]:
    """Retourne la liste des problèmes d'une observation (vide si valide)."""
    errors = []
    for name in ("id", "indicateur", "zone", "periode", "unite", "source_id", "statut", "methode"):
        if not getattr(obs, name):
            errors.append(f"{obs.id or '?'}: champ '{name}' vide")
    if obs.source_id not in source_ids:
        errors.append(f"{obs.id}: source inconnue '{obs.source_id}'")
    if not isinstance(obs.valeur, (int, float)) or not math.isfinite(obs.valeur):
        errors.append(f"{obs.id}: valeur invalide {obs.valeur!r}")
    if obs.unite not in UNITES:
        errors.append(f"{obs.id}: unité inconnue '{obs.unite}'")
    if obs.statut not in STATUTS:
        errors.append(f"{obs.id}: statut inconnu '{obs.statut}'")
    if obs.methode not in METHODES:
        errors.append(f"{obs.id}: méthode inconnue '{obs.methode}'")
    if obs.methode == "calcul" and not obs.formule:
        errors.append(f"{obs.id}: une valeur calculée doit déclarer sa formule")
    return errors
