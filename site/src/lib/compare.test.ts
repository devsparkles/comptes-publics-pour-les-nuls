import { describe, expect, it } from 'vitest';
import { buildModel, headline, latestCompleteYear, renderBars, renderTable, sortedFonctions, toCsv } from './compare';

const zones = [
  { code: 'FR', libelle: 'France', avec_article: 'la France' },
  { code: 'EU27_2020', libelle: 'Moyenne UE', avec_article: 'la moyenne européenne' },
];
const fonctions = [
  { code: 'GF07', libelle: 'Santé', libelle_nuls: 'Hôpitaux' },
  { code: 'GF10', libelle: 'Protection sociale', libelle_nuls: 'Retraites' },
];
const o = (zone: string, code: string, unite: string, valeur: number, periode = '2024') =>
  ({ id: `${zone}.${code}.${unite}.${periode}`.toLowerCase(), zone, periode, nomenclature: 'cofog', code, unite, valeur, statut: 'provisoire' });

const observations = [
  o('FR', 'GF07', 'PC_PIB', 8.9), o('FR', 'GF10', 'PC_PIB', 23.7), o('FR', 'GF07', 'EUR_HAB', 3797), o('FR', 'GF10', 'EUR_HAB', 10077),
  o('EU27_2020', 'GF07', 'PC_PIB', 9.5), o('EU27_2020', 'GF10', 'PC_PIB', 19.2), o('EU27_2020', 'GF07', 'EUR_HAB', 3600), o('EU27_2020', 'GF10', 'EUR_HAB', 7300),
  o('FR', 'GF07', 'PC_PIB', 9.0, '2025'), // année incomplète
];

describe('compare', () => {
  const m = buildModel(observations, zones, fonctions);

  it('retient la dernière année complète', () => {
    expect(latestCompleteYear(observations, ['FR', 'EU27_2020'], ['GF07', 'GF10'])).toBe('2024');
    expect(m.annee).toBe('2024');
  });

  it('trie les postes selon la France, quel que soit le pays comparé', () => {
    expect(sortedFonctions(m, 'PC_PIB').map((f) => f.code)).toEqual(['GF10', 'GF07']);
  });

  it('compte les postes où la France dépense plus', () => {
    expect(headline(m, 'EU27_2020', 'PC_PIB')).toContain('plus que la moyenne européenne sur 1 des 2 grands postes');
    expect(headline(m, 'EU27_2020', 'EUR_HAB')).toContain('sur 2 des 2 grands postes');
  });

  it('dimensionne les barres par rapport au maximum affiché', () => {
    const html = renderBars(m, 'EU27_2020', 'PC_PIB');
    expect(html).toContain('--w:1.0000'); // FR protection sociale = max
    expect(html.match(/pbars__row/g)).toHaveLength(2);
  });

  it('produit un tableau et un CSV traçables', () => {
    expect(renderTable(m, 'EUR_HAB')).toContain('<th scope="row">Protection sociale</th>');
    const csv = toCsv(m, 'eurostat-gov_10a_exp');
    expect(csv.split('\n')[0]).toContain('observation_id,source_id');
    expect(csv).toContain('fr.gf10.pc_pib.2024,eurostat-gov_10a_exp');
  });

  it('échappe le HTML des libellés', () => {
    const bad = buildModel(observations, zones, [{ ...fonctions[0], libelle: '<b>x</b>' }, fonctions[1]]);
    expect(renderBars(bad, 'EU27_2020', 'PC_PIB')).not.toContain('<b>x</b>');
  });
});
