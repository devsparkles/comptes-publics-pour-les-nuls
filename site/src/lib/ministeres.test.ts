import { describe, expect, it } from 'vitest';
import { countResults, groupPerformance, missionRows, partAtteinte } from './ministeres';

const o = (code: string, indicateur: string, unite: string, valeur: number) =>
  ({ id: `fr.mission.${code}.${indicateur}`, nomenclature: 'mission', code, unite, periode: '2025', indicateur, valeur });
const p = (mission: string, programme: string, objectif: string, resultat: string) =>
  ({ mission, programme, programme_libelle: `Programme ${programme}`, objectif, resultat });

describe('ministères', () => {
  const missions = [
    { code: 'TOTAL', libelle: 'Toutes', libelle_nuls: '' },
    { code: 'JA', libelle: 'Justice', libelle_nuls: 'Tribunaux' },
    { code: 'EC', libelle: 'Enseignement scolaire', libelle_nuls: 'Écoles' },
    { code: 'XC', libelle: 'Contrôle aérien', libelle_nuls: '' },
    { code: 'ZZ', libelle: 'Sans données', libelle_nuls: '' },
  ];
  const obs = [
    o('JA', 'credits_paiement', 'EUR_M', 12500), o('EC', 'credits_paiement', 'EUR_M', 88800),
    o('EC', 'credits_paiement_personnel', 'EUR_M', 83300), o('XC', 'plafond_emplois', 'ETPT', 10421),
    o('TOTAL', 'credits_paiement', 'EUR_M', 101300),
  ];
  const perf = [p('JA', '101', 'A', 'atteinte'), p('JA', '101', 'A', 'non_renseigne'), p('JA', '107', 'B', 'sans_amelioration')];

  it('trie les missions par crédits, exclut le total et les missions sans donnée', () => {
    const rows = missionRows(obs, missions, perf);
    expect(rows.map((r) => r.code)).toEqual(['EC', 'JA', 'XC']);
    expect(rows[0].personnel?.valeur).toBe(83300);
    expect(rows[1].perf).toEqual({ atteinte: 1, amelioration: 0, sans_amelioration: 1, non_renseigne: 1 });
    expect(rows[2].etpt?.valeur).toBe(10421);
  });

  it('calcule la part des cibles atteintes sur les seuls résultats publiés', () => {
    expect(partAtteinte(countResults(perf))).toBe(0.5);
    expect(partAtteinte(countResults([p('JA', '1', 'A', 'non_renseigne')]))).toBeUndefined();
  });

  it('regroupe par programme puis objectif, dans l\'ordre de publication', () => {
    const groups = groupPerformance(perf, 'JA');
    expect(groups.map((g) => [g.programme, g.objectifs.map((x) => [x.objectif, x.items.length])])).toEqual([
      ['101', [['A', 2]]], ['107', [['B', 1]]],
    ]);
  });
});
