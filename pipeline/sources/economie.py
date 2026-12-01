"""Téléchargement (avec cache local) des jeux de data.economie.gouv.fr (Opendatasoft). Accès libre, sans clé."""
from __future__ import annotations

import hashlib
import json
import urllib.request
from pathlib import Path

API = "https://data.economie.gouv.fr/api/explore/v2.1/catalog/datasets"
PAGE = "https://data.economie.gouv.fr/explore/dataset"
TIMEOUT_S = 120


def _get(url: str) -> bytes:
    request = urllib.request.Request(url, headers={"User-Agent": "comptes-publics-pour-les-nuls (open data pipeline)"})
    with urllib.request.urlopen(request, timeout=TIMEOUT_S) as response:
        return response.read()


def fetch(dataset: str, raw_dir: Path, refresh: bool = False) -> tuple[list[dict], dict, str, str]:
    """Retourne (lignes, métadonnées du catalogue, url d'export, sha256 des lignes). Réutilise le cache sauf refresh."""
    url = f"{API}/{dataset}/exports/json"
    cache = raw_dir / "economie" / f"{dataset}.json"
    meta_cache = raw_dir / "economie" / f"{dataset}.meta.json"
    if refresh or not cache.exists() or not meta_cache.exists():
        cache.parent.mkdir(parents=True, exist_ok=True)
        body = _get(url)
        if not isinstance(json.loads(body), list):
            raise RuntimeError(f"data.economie {dataset}: export inattendu")
        cache.write_bytes(body)
        meta_cache.write_bytes(_get(f"{API}/{dataset}"))
    body = cache.read_bytes()
    meta = json.loads(meta_cache.read_bytes())
    return json.loads(body), meta, url, hashlib.sha256(body).hexdigest()


def page_url(dataset: str) -> str:
    return f"{PAGE}/{dataset}/"
