/**
 * « La France comparée » : modèle + rendu HTML (pur, sans DOM) partagé entre le build et le navigateur.
 */
import { formatValue } from './format';

export const UNITS = ['PC_PIB', 'EUR_HAB'] as const;
export type Unit = (typeof UNITS)[number];
export const REFERENCE_ZONE = 'FR';
export const DEFAULT_COMPARATOR = 'EU27_2020';

export interface Cell { valeur: number; id: string; statut: string; }
export interface CompareModel {
  annee: string;
  zones: { code: string; libelle: string; avec_article: string }[];
  fonctions: { code: string; libelle: string; libelle_nuls: string }[];
  /** valeurs[zone][code][unite] */
  valeurs: Record<string, Record<string, Partial<Record<Unit, Cell>>>>;
}

interface ObsLike { id: string; zone: string; periode: string; nomenclature: string; code: string; unite: string; valeur: number; statut: string; }

/** Dernière année pour laquelle toutes les zones ont les 10 fonctions dans les deux unités. */
export function latestCompleteYear(observations: ObsLike[], zoneCodes: string[], codes: string[]): string {
  const counts = new Map<string, number>();
  for (const o of observations) {
    if (o.nomenclature === 'cofog' && codes.includes(o.code) && zoneCodes.includes(o.zone) && (UNITS as readonly string[]).includes(o.unite)) {
      counts.set(o.periode, (counts.get(o.periode) ?? 0) + 1);
    }
  }
  const expected = zoneCodes.length * codes.length * UNITS.length;
  const complete = [...counts].filter(([, n]) => n === expected).map(([y]) => y).sort();
  if (!complete.length) throw new Error('Aucune année complète pour la comparaison COFOG');
  return complete.at(-1)!;
}

export function buildModel(
  observations: ObsLike[],
  zones: { code: string; libelle: string; avec_article: string }[],
  fonctions: { code: string; libelle: string; libelle_nuls: string }[],
): CompareModel {
  const codes = fonctions.map((f) => f.code);
  const annee = latestCompleteYear(observations, zones.map((z) => z.code), codes);
  const valeurs: CompareModel['valeurs'] = {};
  for (const o of observations) {
    if (o.nomenclature !== 'cofog' || o.periode !== annee || !codes.includes(o.code)) continue;
    if (!(UNITS as readonly string[]).includes(o.unite)) continue;
    ((valeurs[o.zone] ??= {})[o.code] ??= {})[o.unite as Unit] = { valeur: o.valeur, id: o.id, statut: o.statut };
  }
  return { annee, zones, fonctions, valeurs };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const value = (m: CompareModel, zone: string, code: string, unit: Unit) => m.valeurs[zone]?.[code]?.[unit]?.valeur ?? 0;
const zoneName = (m: CompareModel, code: string) => m.zones.find((z) => z.code === code)?.libelle ?? code;

/** Fonctions triées par valeur française décroissante : l'ordre ne bouge pas quand on change de pays comparé. */
export const sortedFonctions = (m: CompareModel, unit: Unit) =>
  [...m.fonctions].sort((a, b) => value(m, REFERENCE_ZONE, b.code, unit) - value(m, REFERENCE_ZONE, a.code, unit));

export function headline(m: CompareModel, comparator: string, unit: Unit): string {
  const plus = m.fonctions.filter((f) => value(m, REFERENCE_ZONE, f.code, unit) > value(m, comparator, f.code, unit)).length;
  const cible = m.zones.find((z) => z.code === comparator)?.avec_article ?? comparator;
  const mesure = unit === 'PC_PIB' ? 'en part de la richesse nationale (PIB)' : 'par habitant';
  return `${m.annee} : la France dépense plus que ${esc(cible)} sur ${plus} des ${m.fonctions.length} grands postes, ${mesure}.`;
}

export function renderBars(m: CompareModel, comparator: string, unit: Unit): string {
  const rows = sortedFonctions(m, unit);
  const max = Math.max(...rows.flatMap((f) => [value(m, REFERENCE_ZONE, f.code, unit), value(m, comparator, f.code, unit)]));
  const bar = (zone: string, code: string, cls: string) => {
    const v = value(m, zone, code, unit);
    const ratio = max > 0 ? v / max : 0;
    return `<div class="pbars__track"><span class="pbars__bar ${cls}" style="--w:${ratio.toFixed(4)}"></span>` +
      `<span class="pbars__val"><span class="visually-hidden">${esc(zoneName(m, zone))} : </span>${formatValue(v, unit)}</span></div>`;
  };
  return rows.map((f) =>
    `<li class="pbars__row"><span class="pbars__label">${esc(f.libelle)}<span class="pbars__hint">${esc(f.libelle_nuls)}</span></span>` +
    bar(REFERENCE_ZONE, f.code, 'pbars__bar--a') + bar(comparator, f.code, 'pbars__bar--b') + '</li>',
  ).join('');
}

export function renderTable(m: CompareModel, unit: Unit): string {
  const rows = sortedFonctions(m, unit);
  const head = `<tr><th scope="col">Poste</th>${m.zones.map((z) => `<th scope="col" class="num">${esc(z.libelle)}</th>`).join('')}</tr>`;
  const body = rows.map((f) =>
    `<tr><th scope="row">${esc(f.libelle)}</th>${m.zones.map((z) =>
      `<td class="num">${formatValue(value(m, z.code, f.code, unit), unit)}</td>`).join('')}</tr>`).join('');
  return `<thead>${head}</thead><tbody>${body}</tbody>`;
}

export function toCsv(m: CompareModel, sourceId: string): string {
  const lines = ['zone,poste_code,poste,annee,unite,valeur,statut,observation_id,source_id'];
  for (const z of m.zones) for (const f of m.fonctions) for (const unit of UNITS) {
    const cell = m.valeurs[z.code]?.[f.code]?.[unit];
    if (cell) lines.push([z.code, f.code, `"${f.libelle.replace(/"/g, '""')}"`, m.annee, unit, cell.valeur, cell.statut, cell.id, sourceId].join(','));
  }
  return lines.join('\n') + '\n';
}
