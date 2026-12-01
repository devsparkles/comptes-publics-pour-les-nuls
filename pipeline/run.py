"""Point d'entrée : `python3 -m pipeline.run [--refresh]` → data/canonical/*.csv + data/raw/manifest.csv."""
from __future__ import annotations

import argparse
import csv

from .build import cofog
from .io import read_codes, write_rows
from .schema import Observation, Source
from .sources import eurostat
from .validate import CANONICAL, REGISTRY, ROOT

RAW = ROOT / "data" / "raw"
MANIFEST = ROOT / "data" / "manifest.csv"  # versionné : prouve quelles données brutes ont servi
DEPUIS = "2014"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--refresh", action="store_true", help="re-télécharger les sources au lieu d'utiliser le cache")
    args = parser.parse_args()

    zones = sorted(read_codes(REGISTRY / "zones.csv", "code"))
    codes = sorted(read_codes(REGISTRY / "nomenclatures" / "cofog.csv", "code"))

    exp_doc, exp_url, exp_sha = eurostat.fetch(cofog.DATASET_EXP, cofog.exp_params(zones, codes, DEPUIS), RAW, args.refresh)
    pop_doc, pop_url, pop_sha = eurostat.fetch(cofog.DATASET_POP, cofog.pop_params(zones, DEPUIS), RAW, args.refresh)
    observations, sources = cofog.build(exp_doc, pop_doc)

    write_rows(CANONICAL / "observations.csv", Observation, observations)
    write_rows(CANONICAL / "sources.csv", Source, sources)
    with MANIFEST.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle, lineterminator="\n")
        writer.writerow(["source_id", "url", "sha256"])
        writer.writerows(sorted([(cofog.SOURCE_EXP, exp_url, exp_sha), (cofog.SOURCE_POP, pop_url, pop_sha)]))

    print(f"OK  {len(observations)} observations, {len(sources)} sources → {CANONICAL.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
