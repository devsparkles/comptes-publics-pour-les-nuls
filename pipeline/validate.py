"""Contrôles bloquants sur data/canonical : aucune observation sans source, codes connus, cohérence des totaux."""
from __future__ import annotations

import sys
from collections import defaultdict
from pathlib import Path

from .io import read_codes, read_observations, read_sources
from .schema import Observation, Source, observation_errors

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


def validate(observations: list[Observation], sources: list[Source], zones: set[str], cofog_codes: set[str]) -> list[str]:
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
        if obs.nomenclature == "cofog" and obs.code not in cofog_codes:
            errors.append(f"{obs.id}: code COFOG inconnu '{obs.code}'")

    errors.extend(cofog_sum_errors(observations))
    return errors


def main() -> int:
    errors = validate(
        read_observations(CANONICAL / "observations.csv"),
        read_sources(CANONICAL / "sources.csv"),
        read_codes(REGISTRY / "zones.csv", "code"),
        read_codes(REGISTRY / "nomenclatures" / "cofog.csv", "code"),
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
