/** Modèles de la page « Dette & déficit » (purs, testables). */
import type { Point } from './charts/svg';

interface ObsLike { id: string; zone: string; periode: string; nomenclature: string; code: string; unite: string; valeur: number; }
interface Label { code: string; libelle: string; libelle_nuls?: string; }

export const DEBT_COLOR = '#1d4ed8';
export const COMPARATOR_COLOR = '#d97706';

const find = (obs: ObsLike[], zone: string, nomenclature: string, code: string, unite: string, periode: string) =>
  obs.find((o) => o.zone === zone && o.nomenclature === nomenclature && o.code === code && o.unite === unite && o.periode === periode);

export function series(obs: ObsLike[], zone: string, nomenclature: string, code: string, unite: string): Point[] {
  return obs
    .filter((o) => o.zone === zone && o.nomenclature === nomenclature && o.code === code && o.unite === unite)
    .map((o) => ({ x: Number(o.periode), y: o.valeur }))
    .sort((a, b) => a.x - b.x);
}

export function latestYear(obs: ObsLike[], zone: string, nomenclature: string, code: string, unite: string): string {
  const years = series(obs, zone, nomenclature, code, unite).map((p) => p.x);
  if (!years.length) throw new Error(`Aucune donnée ${zone} ${nomenclature}.${code} ${unite}`);
  return String(Math.max(...years));
}

/** Zones disposant de la série (la dette au sens de Maastricht ne couvre que l'UE). */
export const zonesWith = (obs: ObsLike[], zones: Label[], nomenclature: string, code: string, unite: string) =>
  zones.filter((z) => series(obs, z.code, nomenclature, code, unite).length > 0);

export interface BarRow { code: string; libelle: string; valeur: number; id: string; highlight: boolean; }

/** Charge d'intérêts placée parmi les grands postes de dépense (même année, même source comptable). */
export function interestAmongFunctions(obs: ObsLike[], fonctions: Label[], year: string): BarRow[] {
  const interest = find(obs, 'FR', 'sec', 'D41PAY', 'EUR_M', year);
  if (!interest) throw new Error(`Charge d'intérêts ${year} absente`);
  const rows: BarRow[] = fonctions.flatMap((f) => {
    const o = find(obs, 'FR', 'cofog', f.code, 'EUR_M', year);
    return o ? [{ code: f.code, libelle: f.libelle, valeur: o.valeur, id: o.id, highlight: false }] : [];
  });
  rows.push({ code: 'D41PAY', libelle: 'Intérêts de la dette', valeur: interest.valeur, id: interest.id, highlight: true });
  return rows.sort((a, b) => b.valeur - a.valeur);
}

/** Postes de dépense dont le montant est inférieur à la charge d'intérêts. */
export const postesSousInterets = (rows: BarRow[]) => {
  const interest = rows.find((r) => r.highlight)!;
  return rows.filter((r) => !r.highlight && r.valeur < interest.valeur);
};

export interface HolderRow { code: string; libelle: string; detail: string; valeur: number; part: number; id: string; }

export function holders(obs: ObsLike[], labels: Label[], year: string, zone = 'FR'): { total: ObsLike; rows: HolderRow[] } {
  const total = find(obs, zone, 'detenteur', 'S1_S2', 'PC_PIB', year);
  if (!total) throw new Error(`Total des détenteurs ${zone} ${year} absent`);
  const rows = labels.filter((l) => l.code !== 'S1_S2').flatMap((l) => {
    const o = find(obs, zone, 'detenteur', l.code, 'PC_PIB', year);
    return o ? [{ code: l.code, libelle: l.libelle, detail: l.libelle_nuls ?? '', valeur: o.valeur, part: o.valeur / total.valeur, id: o.id }] : [];
  });
  return { total, rows: rows.sort((a, b) => b.valeur - a.valeur) };
}
