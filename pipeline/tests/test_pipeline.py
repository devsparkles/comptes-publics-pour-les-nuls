import unittest

from pipeline.build import cofog, dette, ministeres
from pipeline.jsonstat import iter_cells
from pipeline.schema import Observation, Source
from pipeline.sources.eurostat import dataset_url
from pipeline.validate import cofog_sum_errors, holders_sum_errors, performance_errors, validate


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
        self.assertEqual(validate(observations, sources, {"DE", "FR"}, {"cofog": {"GF07"}}), [])


class ValidateTest(unittest.TestCase):
    def test_rejects_observation_without_known_source(self):
        errors = validate([obs(source_id="inconnue")], [SOURCE], {"FR"}, {"cofog": {"GF07"}})
        self.assertTrue(any("source inconnue" in e for e in errors))

    def test_rejects_calculation_without_formula(self):
        errors = validate([obs(methode="calcul", source_id="s")], [SOURCE], {"FR"}, {"cofog": {"GF07"}})
        self.assertTrue(any("formule" in e for e in errors))

    def test_rejects_duplicates_unknown_zone_and_code(self):
        errors = validate([obs(source_id="s", zone="XX", code="GF99")] * 2, [SOURCE], {"FR"}, {"cofog": {"GF07"}})
        joined = " ".join(errors)
        for expected in ("double", "zone inconnue", "cofog inconnu"):
            self.assertIn(expected, joined)

    def test_cofog_sum_must_match_total(self):
        functions = [obs(id=f"f{i}", code=f"GF{i:02d}", valeur=10.0) for i in range(1, 11)]
        self.assertEqual(cofog_sum_errors(functions + [obs(id="t", code="TOTAL", valeur=100.0)]), [])
        self.assertEqual(len(cofog_sum_errors(functions + [obs(id="t", code="TOTAL", valeur=110.0)])), 1)


class DetteTest(unittest.TestCase):
    EDP = jsonstat(
        {"unit": ["MIO_EUR", "PC_GDP"], "na_item": ["GD", "B9"], "geo": ["FR"], "time": ["2024"]},
        {"0": 3305000.0, "1": -169600.0, "2": 113.2, "3": -5.8},
        {"0": "p"},
    )
    GGD = jsonstat(
        {"sector2": ["S1_S2", "S121", "S2"], "geo": ["FR"], "time": ["2024"]},
        {"0": 112.6, "1": 21.7, "2": 59.7},
    )
    POP = jsonstat({"geo": ["FR"], "time": ["2024"]}, {"0": 68800.0})

    def test_build_debt_deficit_holders_and_per_capita(self):
        observations, sources = dette.build(self.EDP, self.GGD, self.POP)
        by_id = {o.id: o for o in observations}
        self.assertEqual(by_id["fr.sec.gd.pc_pib.2024"].valeur, 113.2)
        self.assertEqual(by_id["fr.sec.b9.pc_pib.2024"].indicateur, "solde_public")
        self.assertEqual(by_id["fr.sec.gd.eur_m.2024"].statut, "provisoire")
        self.assertEqual(by_id["fr.sec.gd.eur_hab.2024"].valeur, 48038)  # 3 305 Md€ / 68,8 M hab.
        self.assertNotIn("fr.sec.b9.eur_hab.2024", by_id)  # €/hab seulement pour la dette
        self.assertEqual(by_id["fr.detenteur.s2.pc_pib.2024"].valeur, 59.7)
        self.assertEqual({s.id for s in sources}, {dette.SOURCE_EDP, dette.SOURCE_GGD})

    def test_holders_must_sum_to_total(self):
        def holder(code, v):
            return obs(id=f"h.{code}", nomenclature="detenteur", code=code, unite="PC_PIB", valeur=v)
        parts = [holder(c, v) for c, v in [("S121", 21.7), ("S122_S123", 17.8), ("S124-S129", 12.2), ("S11_S14_S15", 1.2), ("S2", 59.7)]]
        self.assertEqual(holders_sum_errors(parts + [holder("S1_S2", 112.6)]), [])
        self.assertEqual(len(holders_sum_errors(parts + [holder("S1_S2", 120.0)])), 1)


class EurostatUrlTest(unittest.TestCase):
    def test_url_is_deterministic(self):
        a = dataset_url("ds", {"geo": ["FR", "DE"], "unit": "PC_GDP"})
        b = dataset_url("ds", {"unit": "PC_GDP", "geo": ["DE", "FR"]})
        self.assertEqual(a, b)
        self.assertTrue(a.endswith("ds?geo=DE&geo=FR&unit=PC_GDP"))


def credit(mission: str, titre: str, cp: float, typebudget: str = "BG") -> dict:
    return {"typebudget": typebudget, "exercice": 2025, "mission": mission, "titre": titre, "credit_de_paiement": cp}


def rap(code: str, ordre, sous: str | None, atteinte: str | None, secteur: str = "Programme") -> dict:
    return {"type_de_secteur": secteur, "code_externe_indicateur": code, "ordre_ssi": ordre, "code_mission": "JA",
            "code_programme": 101.0, "programme": "Accès au droit", "libelle_objectif": "Objectif",
            "libelle_indicateur": "Délai de traitement", "libelle_sous_indicateur": sous, "unite": "jours",
            "evolution": "Baisse", "exec_2024": "52,9", "2025_cible": "<45", "exec_2025": "50\u202f000",
            "atteinte_de_la_cible_2025": atteinte}


class MinisteresTest(unittest.TestCase):
    def test_credits_by_mission_with_personnel_and_total_in_millions(self):
        rows = [credit("EC", "2", 80e9), credit("EC", "3", 8e9), credit("DA", "5", 10e9),
                credit("XC", "2", 1e9, typebudget="BA")]
        obs = {o.id: o for o in ministeres.credits_observations(rows)}
        self.assertEqual(obs["fr.mission.ec.eur_m.2025"].valeur, 88000)
        self.assertEqual(obs["fr.mission.ec.personnel.eur_m.2025"].valeur, 80000)
        self.assertEqual(obs["fr.mission.da.personnel.eur_m.2025"].valeur, 0)
        self.assertEqual(obs["fr.mission.total.eur_m.2025"].valeur, 98000)  # budget annexe exclu
        self.assertTrue(all(o.statut == "prevision" and o.formule for o in obs.values()))

    def test_etpt_sums_programmes(self):
        rows = [{"code_mission": "EC", "etpt_lfi_2023": 1000.5}, {"code_mission": "EC", "etpt_lfi_2023": 0.25}]
        obs = {o.id: o.valeur for o in ministeres.etpt_observations(rows)}
        self.assertEqual(obs, {"fr.mission.ec.etpt.2023": 1000.75, "fr.mission.total.etpt.2023": 1000.75})

    def test_performance_keeps_programmes_maps_results_and_dedupes(self):
        rows = [rap("P101-1-1", 500.0, "Délai moyen", "cible atteinte"),
                rap("P101-1-1", 500.0, "Délai moyen (bis)", "absence amélioration"),
                rap("P101-1-2", None, None, "donnée non retenue"),
                rap("P101-1-1", 500.0, "Délai moyen", "amélioration", secteur="Mission")]
        perf = ministeres.performance_rows(rows)
        self.assertEqual([p.id for p in perf], ["p101-1-1.500", "p101-1-1.500.2", "p101-1-2"])
        self.assertEqual([p.resultat for p in perf], ["atteinte", "sans_amelioration", "non_renseigne"])
        self.assertEqual(perf[2].sous_indicateur, "Délai de traitement")  # repli sur l'indicateur
        self.assertEqual(perf[0].programme, "101")
        self.assertEqual(perf[0].realise_2025, "50 000")

    def test_performance_validation(self):
        perf = ministeres.performance_rows([rap("P1-1-1", 1.0, "x", "cible atteinte")])
        self.assertEqual(performance_errors(perf, {ministeres.SOURCE_RAP}, {"JA"}), [])
        self.assertTrue(performance_errors(perf, set(), {"XX"}))


if __name__ == "__main__":
    unittest.main()
