import unittest

from pipeline.build import cofog
from pipeline.jsonstat import iter_cells
from pipeline.schema import Observation, Source
from pipeline.sources.eurostat import dataset_url
from pipeline.validate import cofog_sum_errors, validate


def jsonstat(dims: dict[str, list[str]], values: dict[str, float], status: dict[str, str] | None = None) -> dict:
    """Construit un petit document JSON-stat au format de l'API Eurostat."""
    return {
        "id": list(dims),
        "size": [len(v) for v in dims.values()],
        "dimension": {d: {"category": {"index": {c: i for i, c in enumerate(cats)}}} for d, cats in dims.items()},
        "value": values,
        "status": status or {},
        "label": "Test dataset",
        "updated": "2026-10-21T23:00:00+0200",
    }


EXP = jsonstat(
    {"unit": ["MIO_EUR", "PC_GDP"], "cofog99": ["GF07"], "geo": ["DE", "FR"], "time": ["2023", "2024"]},
    # index = unit*4 + geo*2 + time ; DE 2024 PC_GDP absent
    {"0": 400000.0, "1": 410000.0, "2": 249676.4, "3": 255000.0, "4": 9.5, "6": 8.8, "7": 8.9},
    {"3": "p", "7": "p"},
)
POP = jsonstat({"geo": ["DE", "FR"], "time": ["2023", "2024"]}, {"0": 84000.0, "1": 84500.0, "2": 68553.0, "3": 68800.0})


def obs(**kw) -> Observation:
    base = dict(id="fr.cofog.gf07.eur_m.2023", indicateur="depense_publique", zone="FR", periode="2023", secteur="S13",
                valeur=1.0, unite="EUR_M", nomenclature="cofog", code="GF07", source_id="s", statut="definitif",
                methode="api")
    return Observation(**{**base, **kw})


SOURCE = Source(id="s", titre="t", editeur="e", url="https://x", mise_a_jour="2026-01-01", licence="l", methode="api")


class JsonStatTest(unittest.TestCase):
    def test_flat_index_maps_to_dimensions_and_skips_missing(self):
        cells = list(iter_cells(EXP))
        self.assertEqual(len(cells), 7)
        self.assertIn(({"unit": "MIO_EUR", "cofog99": "GF07", "geo": "FR", "time": "2023"}, 249676.4, ""), cells)
        self.assertIn(({"unit": "PC_GDP", "cofog99": "GF07", "geo": "FR", "time": "2024"}, 8.9, "p"), cells)
        self.assertNotIn("DE", [d["geo"] for d, *_ in cells if d["unit"] == "PC_GDP" and d["time"] == "2024"])


class CofogTest(unittest.TestCase):
    def test_eur_par_habitant(self):
        # 249 676,4 M€ pour 68 553 milliers d'habitants ≈ 3 642 €/hab
        self.assertEqual(cofog.eur_par_habitant(249676.4, 68553.0), 3642)

    def test_eur_par_habitant_refuses_zero_population(self):
        with self.assertRaises(ValueError):
            cofog.eur_par_habitant(1.0, 0)

    def test_build_produces_sourced_observations_and_per_capita(self):
        observations, sources = cofog.build(EXP, POP)
        by_id = {o.id: o for o in observations}
        self.assertEqual(by_id["fr.cofog.gf07.pc_pib.2023"].valeur, 8.8)
        self.assertEqual(by_id["fr.cofog.gf07.pc_pib.2024"].statut, "provisoire")
        per_cap = by_id["fr.cofog.gf07.eur_hab.2023"]
        self.assertEqual((per_cap.valeur, per_cap.methode), (3642, "calcul"))
        self.assertTrue(per_cap.formule)
        self.assertEqual({s.id for s in sources}, {cofog.SOURCE_EXP, cofog.SOURCE_POP})
        self.assertEqual(sources[0].mise_a_jour, "2026-10-21")
        self.assertEqual(validate(observations, sources, {"DE", "FR"}, {"GF07"}), [])


class ValidateTest(unittest.TestCase):
    def test_rejects_observation_without_known_source(self):
        errors = validate([obs(source_id="inconnue")], [SOURCE], {"FR"}, {"GF07"})
        self.assertTrue(any("source inconnue" in e for e in errors))

    def test_rejects_calculation_without_formula(self):
        errors = validate([obs(methode="calcul", source_id="s")], [SOURCE], {"FR"}, {"GF07"})
        self.assertTrue(any("formule" in e for e in errors))

    def test_rejects_duplicates_unknown_zone_and_code(self):
        errors = validate([obs(source_id="s", zone="XX", code="GF99")] * 2, [SOURCE], {"FR"}, {"GF07"})
        joined = " ".join(errors)
        for expected in ("double", "zone inconnue", "COFOG inconnu"):
            self.assertIn(expected, joined)

    def test_cofog_sum_must_match_total(self):
        functions = [obs(id=f"f{i}", code=f"GF{i:02d}", valeur=10.0) for i in range(1, 11)]
        self.assertEqual(cofog_sum_errors(functions + [obs(id="t", code="TOTAL", valeur=100.0)]), [])
        self.assertEqual(len(cofog_sum_errors(functions + [obs(id="t", code="TOTAL", valeur=110.0)])), 1)


class EurostatUrlTest(unittest.TestCase):
    def test_url_is_deterministic(self):
        a = dataset_url("ds", {"geo": ["FR", "DE"], "unit": "PC_GDP"})
        b = dataset_url("ds", {"unit": "PC_GDP", "geo": ["DE", "FR"]})
        self.assertEqual(a, b)
        self.assertTrue(a.endswith("ds?geo=DE&geo=FR&unit=PC_GDP"))


if __name__ == "__main__":
    unittest.main()
