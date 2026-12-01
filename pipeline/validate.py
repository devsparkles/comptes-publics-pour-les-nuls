"""Contrôles bloquants sur data/canonical : aucune observation sans source, codes connus, cohérence des totaux."""
from __future__ import annotations

import sys
from collections import defaultdict
from pathlib import Path

from .io import read_codes, read_observations, read_performance, read_sources
from .schema import RESULTATS, Observation, Performance, Source, observation_errors

ROOT = Path(__file__).resolve().parent.parent
CANONICAL = ROOT / "data" / "canonical"
REGISTRY = ROOT / "data" / "registry"

# La somme des 10 fonctions COFOG doit égaler le total publié, à cette tolérance près (arrondis Eurostat).
TOLERANCE_SOMME_COFOG = 0.005
FONCTIONS_COFOG = {f"GF{i:02d}" for i in range(1, 11)}


def cofog_sum_errors(observations: list[Observation]) -> list[str]:
    totals: dict[tuple[str, str], float] = {}
    sums: dict[tuple[str, str], float] = defaultdict(float)
    counts: dict[tuple[str, str], int] = defaultdict(int)
    for obs in observations:
        if obs.nomenclature != "cofog" or obs.unite != "EUR_M":
            continue
        key = (obs.zone, obs.periode)
        if obs.code == "TOTAL":
            totals[key] = obs.valeur
        elif obs.code in FONCTIONS_COFOG:
            sums[key] += obs.valeur
            counts[key] += 1

    errors = []
    for key, total in sorted(totals.items()):
        if counts[key] != len(FONCTIONS_COFOG) or total == 0:
            continue  # série incomplète : signalée ailleurs si besoin, pas une incohérence
        gap = abs(sums[key] - total) / total
        if gap > TOLERANCE_SOMME_COFOG:
            errors.append(f"COFOG {key[0]} {key[1]} : somme des fonctions {sums[key]:.0f} ≠ total {total:.0f} ({gap:.2%})")
    return errors


DETENTEURS = {"S121", "S122_S123", "S124-S129", "S11_S14_S15", "S2"}
TOLERANCE_DETENTEURS_PTS = 0.3  # points de PIB (valeurs publiées arrondies à 0,1)


def holders_sum_errors(observations: list[Observation]) -> list[str]:
    totals: dict[tuple[str, str], float] = {}
    sums: dict[tuple[str, str], float] = defaultdict(float)
    counts: dict[tuple[str, str], int] = defaultdict(int)
    for obs in observations:
        if obs.nomenclature != "detenteur":
            continue
        key = (obs.zone, obs.periode)
        if obs.code == "S1_S2":
            totals[key] = obs.valeur
        elif obs.code in DETENTEURS:
            sums[key] += obs.valeur
            counts[key] += 1
    return [
        f"Détenteurs {k[0]} {k[1]} : somme {sums[k]:.1f} ≠ total {t:.1f}"
        for k, t in sorted(totals.items())
        if counts[k] == len(DETENTEURS) and abs(sums[k] - t) > TOLERANCE_DETENTEURS_PTS
    ]


def performance_errors(rows: list[Performance], source_ids: set[str], missions: set[str]) -> list[str]:
    errors = []
    seen: set[str] = set()
    for row in rows:
        if row.id in seen:
            errors.append(f"performance {row.id}: identifiant en double")
        seen.add(row.id)
        if row.source_id not in source_ids:
            errors.append(f"performance {row.id}: source inconnue '{row.source_id}'")
        if row.mission not in missions:
            errors.append(f"performance {row.id}: mission inconnue '{row.mission}'")
        if row.resultat not in RESULTATS:
            errors.append(f"performance {row.id}: résultat inconnu '{row.resultat}'")
        if not row.sous_indicateur:
            errors.append(f"performance {row.id}: libellé vide")
    return errors


def validate(observations: list[Observation], sources: list[Source], zones: set[str],
             nomenclatures: dict[str, set[str]], performance: list[Performance] = ()) -> list[str]:
    errors: list[str] = []
    source_ids = {s.id for s in sources}

    if len(source_ids) != len(sources):
        errors.append("identifiants de source en double")
    for source in sources:
        if not (source.titre and source.editeur and source.url.startswith("https://")):
            errors.append(f"source {source.id} incomplète (titre, éditeur, url https)")

    seen: set[str] = set()
    for obs in observations:
        if obs.id in seen:
            errors.append(f"{obs.id}: identifiant en double")
        seen.add(obs.id)
        errors.extend(observation_errors(obs, source_ids))
        if obs.zone not in zones:
            errors.append(f"{obs.id}: zone inconnue '{obs.zone}'")
        known = nomenclatures.get(obs.nomenclature)
        if known is None:
            errors.append(f"{obs.id}: nomenclature sans registre '{obs.nomenclature}'")
        elif obs.code not in known:
            errors.append(f"{obs.id}: code {obs.nomenclature} inconnu '{obs.code}'")

    errors.extend(cofog_sum_errors(observations))
    errors.extend(holders_sum_errors(observations))
    errors.extend(performance_errors(list(performance), source_ids, nomenclatures.get("mission", set())))
    return errors


def main() -> int:
    errors = validate(
        read_observations(CANONICAL / "observations.csv"),
        read_sources(CANONICAL / "sources.csv"),
        read_codes(REGISTRY / "zones.csv", "code"),
        {path.stem: read_codes(path, "code") for path in (REGISTRY / "nomenclatures").glob("*.csv")},
        read_performance(CANONICAL / "performance.csv"),
    )
    for error in errors[:50]:
        print(f"ERREUR  {error}", file=sys.stderr)
    if errors:
        print(f"{len(errors)} erreur(s)", file=sys.stderr)
        return 1
    print("OK  données canoniques valides")
    return 0


if __name__ == "__main__":
    sys.exit(main())
