"""Lecture / écriture des CSV canoniques (tri stable => diff git lisible et reproductible)."""
from __future__ import annotations

import csv
from dataclasses import asdict
from pathlib import Path

from .schema import Observation, Performance, Source, columns


def _fmt(value) -> str:
    if isinstance(value, float):
        return str(int(value)) if value.is_integer() else repr(value)
    return str(value)


def write_rows(path: Path, cls, rows) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle, lineterminator="\n")
        writer.writerow(columns(cls))
        for row in sorted(rows, key=lambda r: r.id):
            writer.writerow(_fmt(v) for v in asdict(row).values())


def read_sources(path: Path) -> list[Source]:
    with path.open(encoding="utf-8") as handle:
        return [Source(**row) for row in csv.DictReader(handle)]


def read_observations(path: Path) -> list[Observation]:
    with path.open(encoding="utf-8") as handle:
        return [Observation(**{**row, "valeur": float(row["valeur"])}) for row in csv.DictReader(handle)]


def read_performance(path: Path) -> list[Performance]:
    with path.open(encoding="utf-8") as handle:
        return [Performance(**row) for row in csv.DictReader(handle)]


def read_codes(path: Path, column: str) -> set[str]:
    with path.open(encoding="utf-8") as handle:
        return {row[column] for row in csv.DictReader(handle)}
