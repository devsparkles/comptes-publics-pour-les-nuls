/** Modèles des pages « Ministères à la loupe » (purs, testables). */

interface ObsLike { id: string; nomenclature: string; code: string; unite: string; periode: string; indicateur: string; valeur: number; }
interface Label { code: string; libelle: string; libelle_nuls: string; }
export interface PerfLike { mission: string; programme: string; programme_libelle: string; objectif: string; resultat: string; }

export const TOTAL = 'TOTAL';
export const RESULTATS = ['atteinte', 'amelioration', 'sans_amelioration', 'non_renseigne'] as const;
export type Resultat = (typeof RESULTATS)[number];

/** Libellés neutres : le texte porte l'information, le symbole ne fait que la répéter. */
export const RESULTAT_LABELS: Record<Resultat, { label: string; court: string; symbole: string }> = {
  atteinte: { label: 'Cible atteinte', court: 'Atteinte', symbole: '✓' },
  amelioration: { label: 'En progrès, cible non atteinte', court: 'En progrès', symbole: '↗' },
  sans_amelioration: { label: 'Ni cible atteinte ni progrès', court: 'Ni l\'un ni l\'autre', symbole: '✗' },
  non_renseigne: { label: 'Résultat non publié', court: 'Non publié', symbole: '–' },
};

export interface Mesure { valeur: number; id: string; }
export interface MissionRow {
  code: string; libelle: string; detail: string;
  credits?: Mesure; personnel?: Mesure; etpt?: Mesure;
  perf: Record<Resultat, number>; indicateurs: number;
}

const emptyCounts = (): Record<Resultat, number> => ({ atteinte: 0, amelioration: 0, sans_amelioration: 0, non_renseigne: 0 });

export function countResults(perf: PerfLike[]): Record<Resultat, number> {
  const counts = emptyCounts();
  for (const p of perf) counts[p.resultat as Resultat] += 1;
  return counts;
}

/** Part des cibles atteintes parmi les indicateurs dont le résultat est publié (undefined si aucun). */
export function partAtteinte(counts: Record<Resultat, number>): number | undefined {
  const publies = counts.atteinte + counts.amelioration + counts.sans_amelioration;
  return publies ? counts.atteinte / publies : undefined;
}

export function missionRows(obs: ObsLike[], missions: Label[], perf: PerfLike[]): MissionRow[] {
  const mesure = (code: string, indicateur: string, unite: string): Mesure | undefined => {
    const o = obs.find((x) => x.nomenclature === 'mission' && x.code === code && x.indicateur === indicateur && x.unite === unite);
    return o && { valeur: o.valeur, id: o.id };
  };
  return missions
    .filter((m) => m.code !== TOTAL)
    .map((m) => {
      const own = perf.filter((p) => p.mission === m.code);
      return {
        code: m.code, libelle: m.libelle, detail: m.libelle_nuls,
        credits: mesure(m.code, 'credits_paiement', 'EUR_M'),
        personnel: mesure(m.code, 'credits_paiement_personnel', 'EUR_M'),
        etpt: mesure(m.code, 'plafond_emplois', 'ETPT'),
        perf: countResults(own), indicateurs: own.length,
      };
    })
    .filter((r) => r.credits || r.etpt || r.indicateurs)
    .sort((a, b) => (b.credits?.valeur ?? -1) - (a.credits?.valeur ?? -1) || a.libelle.localeCompare(b.libelle, 'fr'));
}

export const missionSlug = (code: string) => code.toLowerCase();

export interface ObjectifGroup<P> { objectif: string; items: P[]; }
export interface ProgrammeGroup<P> { programme: string; libelle: string; objectifs: ObjectifGroup<P>[]; }

/** Regroupe les indicateurs d'une mission par programme puis par objectif, dans l'ordre de publication. */
export function groupPerformance<P extends PerfLike>(perf: P[], mission: string): ProgrammeGroup<P>[] {
  const groups: ProgrammeGroup<P>[] = [];
  for (const p of perf.filter((x) => x.mission === mission)) {
    let g = groups.find((x) => x.programme === p.programme);
    if (!g) groups.push((g = { programme: p.programme, libelle: p.programme_libelle, objectifs: [] }));
    let o = g.objectifs.find((x) => x.objectif === p.objectif);
    if (!o) g.objectifs.push((o = { objectif: p.objectif, items: [] }));
    o.items.push(p);
  }
  return groups;
}
