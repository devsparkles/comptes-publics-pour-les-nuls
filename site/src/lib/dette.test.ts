import { describe, expect, it } from 'vitest';
import { renderColumns, renderLines, niceTicks } from './charts/svg';
import { holders, interestAmongFunctions, latestYear, postesSousInterets, series, zonesWith } from './dette';

const o = (zone: string, nomenclature: string, code: string, unite: string, periode: string, valeur: number) =>
  ({ id: `${zone}.${nomenclature}.${code}.${unite}.${periode}`.toLowerCase(), zone, nomenclature, code, unite, periode, valeur });

const obs = [
  o('FR', 'sec', 'GD', 'PC_PIB', '2024', 112.6), o('FR', 'sec', 'GD', 'PC_PIB', '2023', 109.8), o('FR', 'sec', 'GD', 'PC_PIB', '2025', 115.7),
  o('FR', 'sec', 'D41PAY', 'EUR_M', '2024', 60131),
  o('FR', 'cofog', 'GF02', 'EUR_M', '2024', 54199), o('FR', 'cofog', 'GF09', 'EUR_M', '2024', 148640), o('FR', 'cofog', 'GF03', 'EUR_M', '2024', 52000),
  o('FR', 'detenteur', 'S1_S2', 'PC_PIB', '2025', 115.7), o('FR', 'detenteur', 'S2', 'PC_PIB', '2025', 62.9), o('FR', 'detenteur', 'S121', 'PC_PIB', '2025', 19.1),
];

describe('dette', () => {
  it('construit une série triée et trouve la dernière année', () => {
    expect(series(obs, 'FR', 'sec', 'GD', 'PC_PIB').map((p) => p.x)).toEqual([2023, 2024, 2025]);
    expect(latestYear(obs, 'FR', 'sec', 'GD', 'PC_PIB')).toBe('2025');
  });

  it('ne garde que les zones qui ont la série', () => {
    expect(zonesWith(obs, [{ code: 'FR', libelle: 'France' }, { code: 'NO', libelle: 'Norvège' }], 'sec', 'GD', 'PC_PIB').map((z) => z.code)).toEqual(['FR']);
  });

  it('place les intérêts parmi les postes et liste ceux qui coûtent moins', () => {
    const fonctions = [{ code: 'GF02', libelle: 'Défense' }, { code: 'GF09', libelle: 'Enseignement' }, { code: 'GF03', libelle: 'Sécurité' }];
    const rows = interestAmongFunctions(obs, fonctions, '2024');
    expect(rows.map((r) => r.code)).toEqual(['GF09', 'D41PAY', 'GF02', 'GF03']);
    expect(postesSousInterets(rows).map((r) => r.libelle)).toEqual(['Défense', 'Sécurité']);
  });

  it('calcule la part de chaque détenteur', () => {
    const { rows } = holders(obs, [{ code: 'S1_S2', libelle: 'Total' }, { code: 'S2', libelle: 'Reste du monde' }, { code: 'S121', libelle: 'Banque centrale' }], '2025');
    expect(rows[0].code).toBe('S2');
    expect(rows[0].part).toBeCloseTo(62.9 / 115.7);
  });
});

describe('charts', () => {
  it('produit des graduations rondes couvrant le domaine', () => {
    expect(niceTicks(0, 115.7)).toEqual([0, 25, 50, 75, 100, 125]);
    expect(niceTicks(-8.9, 0)[0]).toBeLessThanOrEqual(-8.9);
  });

  it('renvoie SVG et métadonnées cohérentes pour le survol', () => {
    const lines = renderLines([{ key: 'FR', label: 'France', color: '#000', points: series(obs, 'FR', 'sec', 'GD', 'PC_PIB') }], { unit: 'PC_PIB', label: 'Dette' });
    expect(lines.svg).toContain('<path');
    expect(lines.meta.yDomain).toEqual([0, 125]);
    const cols = renderColumns([{ x: 2024, y: -5.8 }, { x: 2025, y: -5.1 }], { unit: 'PC_PIB', label: 'Déficit', seriesLabel: 'Solde', color: '#000', reference: { y: -3, label: 'Seuil' } });
    expect(cols.svg.match(/data-x=/g)).toHaveLength(2);
    expect(cols.meta.kind).toBe('columns');
  });
});
