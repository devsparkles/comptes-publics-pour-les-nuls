"""Téléchargement (avec cache local) des jeux de données Eurostat. Accès libre, sans clé."""
from __future__ import annotations

import hashlib
import json
import urllib.parse
import urllib.request
from pathlib import Path

API = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data"
TIMEOUT_S = 60


def dataset_url(dataset: str, params: dict[str, str | list[str]]) -> str:
    pairs = []
    for key in sorted(params):
        value = params[key]
        for item in sorted(value) if isinstance(value, list) else [value]:
            pairs.append((key, item))
    return f"{API}/{dataset}?{urllib.parse.urlencode(pairs)}"


def fetch(dataset: str, params: dict, raw_dir: Path, refresh: bool = False) -> tuple[dict, str, str]:
    """Retourne (document JSON-stat, url, sha256). Réutilise le cache sauf si refresh=True."""
    url = dataset_url(dataset, params)
    cache = raw_dir / "eurostat" / f"{dataset}-{hashlib.sha1(url.encode()).hexdigest()[:12]}.json"
    if refresh or not cache.exists():
        cache.parent.mkdir(parents=True, exist_ok=True)
        request = urllib.request.Request(url, headers={"User-Agent": "comptes-publics-pour-les-nuls (open data pipeline)"})
        with urllib.request.urlopen(request, timeout=TIMEOUT_S) as response:
            body = response.read()
        doc = json.loads(body)
        if "error" in doc:
            raise RuntimeError(f"Eurostat {dataset}: {doc['error']}")
        cache.write_bytes(body)
    body = cache.read_bytes()
    return json.loads(body), url, hashlib.sha256(body).hexdigest()
