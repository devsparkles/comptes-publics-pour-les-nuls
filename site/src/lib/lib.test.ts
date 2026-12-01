import { describe, expect, it } from 'vitest';
import { parseCsv } from './csv';
import { buildIndexes } from './data';
import { formatValue } from './format';
import { reportUrl } from './site';

const SOURCES = 'id,titre,editeur,url,mise_a_jour,licence,methode\ns1,"Titre, avec virgule",Eurostat,https://x,2026-10-21,l,api\n';
const obsCsv = (sourceId: string, valeur = '57.3') =>
  'id,indicateur,zone,periode,secteur,valeur,unite,nomenclature,code,source_id,statut,methode,formule\n' +
  `fr.total,dp,FR,2024,S13,${valeur},PC_PIB,cofog,TOTAL,${sourceId},provisoire,api,\n`;

describe('parseCsv', () => {
  it('gère guillemets, virgules et guillemets doublés', () => {
    expect(parseCsv('a,b\n"x, y","il dit ""oui"""\n')).toEqual([{ a: 'x, y', b: 'il dit "oui"' }]);
  });
  it('ignore les lignes vides et les fins de ligne Windows', () => {
    expect(parseCsv('a\r\n1\r\n\r\n')).toEqual([{ a: '1' }]);
  });
});

describe('buildIndexes', () => {
  it('indexe observations et sources', () => {
    const { observations, sources } = buildIndexes(SOURCES, obsCsv('s1'));
    expect(observations.get('fr.total')?.valeur).toBe(57.3);
    expect(sources.get('s1')?.titre).toBe('Titre, avec virgule');
  });
  it('refuse une observation sans source connue', () => {
    expect(() => buildIndexes(SOURCES, obsCsv('absente'))).toThrow(/source inconnue/);
  });
  it('refuse une valeur non numérique', () => {
    expect(() => buildIndexes(SOURCES, obsCsv('s1', 'abc'))).toThrow(/valeur invalide/);
  });
});

describe('formatValue', () => {
  const clean = (s: string) => s.replace(/\s/g, ' ');
  it.each([
    [57.3, 'PC_PIB', '57,3 %'],
    [24308, 'EUR_HAB', '24 308 €'],
    [1670123.4, 'EUR_M', '1 670,1 Md€'],
    [850, 'EUR_M', '850 M€'],
  ])('%s %s → %s', (valeur, unite, attendu) => {
    expect(clean(formatValue(valeur, unite))).toBe(attendu);
  });
});

describe('reportUrl', () => {
  it('préremplit une issue GitHub avec identifiant et valeur', () => {
    const url = new URL(reportUrl('fr.total', '57,3 %', 'https://site/page'));
    expect(url.pathname).toMatch(/\/issues\/new$/);
    expect(url.searchParams.get('title')).toContain('fr.total');
    expect(url.searchParams.get('body')).toContain('57,3 %');
  });
});
