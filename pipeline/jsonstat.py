"""Lecture du format JSON-stat 2.0 renvoyé par l'API Eurostat."""
from __future__ import annotations

from collections.abc import Iterator
from itertools import product


def iter_cells(doc: dict) -> Iterator[tuple[dict[str, str], float, str]]:
    """Produit (dimensions, valeur, statut) pour chaque cellule renseignée.

    Les valeurs sont indexées à plat (ordre row-major selon `id` / `size`) ; les cellules absentes sont ignorées.
    """
    dim_ids: list[str] = doc["id"]
    categories = []
    for dim in dim_ids:
        index = doc["dimension"][dim]["category"]["index"]
        ordered = sorted(index, key=index.get) if isinstance(index, dict) else list(index)
        categories.append(ordered)

    values = doc.get("value", {})
    statuses = doc.get("status", {}) or {}
    if isinstance(values, list):
        values = {str(i): v for i, v in enumerate(values) if v is not None}
    if isinstance(statuses, list):
        statuses = {str(i): s for i, s in enumerate(statuses) if s}

    for flat, combo in enumerate(product(*categories)):
        key = str(flat)
        if key in values and values[key] is not None:
            yield dict(zip(dim_ids, combo)), float(values[key]), statuses.get(key, "")
