.PHONY: data refresh validate test site
PY ?= python3

## Construit data/canonical depuis le cache (télécharge si absent), puis valide
data:
	$(PY) -m pipeline.run
	$(PY) -m pipeline.validate

## Re-télécharge toutes les sources
refresh:
	$(PY) -m pipeline.run --refresh
	$(PY) -m pipeline.validate

validate:
	$(PY) -m pipeline.validate

test:
	$(PY) -m unittest discover -s pipeline/tests -t .

site:
	cd site && npm run build
