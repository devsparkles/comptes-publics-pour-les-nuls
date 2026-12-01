/**
 * Accès aux données canoniques au moment du build. Toute référence inconnue fait échouer le build :
 * le site ne peut pas afficher un chiffre qui n'existe pas dans data/canonical.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseCsv } from './csv';

export interface Source {
  id: string; titre: string; editeur: string; url: string; mise_a_jour: string; licence: string; methode: string;
}
export interface Observation {
  id: string; indicateur: string; zone: string; periode: string; secteur: string; valeur: number; unite: string;
  nomenclature: string; code: string; source_id: string; statut: string; methode: string; formule: string;
}
export interface Correction {
  date: string; observation_id: string; avant: string; apres: string; motif: string; signalement_url: string;
}
export interface Performance {
  id: string; mission: string; programme: string; programme_libelle: string; objectif: string; indicateur: string;
  sous_indicateur: string; unite: string; sens: string; realise_2024: string; cible_2025: string; realise_2025: string;
  resultat: string; source_id: string;
}
export interface Terme { id: string; terme: string; definition: string; }

// Le site est construit depuis site/ ; les données sont à la racine du repo (surchargeable pour Docker).
const ROOT = process.env.DATA_ROOT ?? resolve(process.cwd(), '..');
const read = (path: string) => readFileSync(resolve(ROOT, path), 'utf8');

function indexById<T extends { id: string }>(items: T[], label: string): Map<string, T> {
  const map = new Map<string, T>();
  for (const item of items) {
    if (map.has(item.id)) throw new Error(`${label} en double : ${item.id}`);
    map.set(item.id, item);
  }
  return map;
}

export function buildIndexes(sourcesCsv: string, observationsCsv: string) {
  const sources = indexById(parseCsv(sourcesCsv) as unknown as Source[], 'Source');
  const observations = indexById(
    parseCsv(observationsCsv).map((row) => ({ ...row, valeur: Number(row.valeur) }) as unknown as Observation),
    'Observation',
  );
  for (const obs of observations.values()) {
    if (!sources.has(obs.source_id)) throw new Error(`Observation ${obs.id} : source inconnue ${obs.source_id}`);
    if (!Number.isFinite(obs.valeur)) throw new Error(`Observation ${obs.id} : valeur invalide`);
  }
  return { sources, observations };
}

let cache: ReturnType<typeof buildIndexes> | undefined;
const indexes = () =>
  (cache ??= buildIndexes(read('data/canonical/sources.csv'), read('data/canonical/observations.csv')));

export function getObservation(id: string): Observation {
  const obs = indexes().observations.get(id);
  if (!obs) throw new Error(`Chiffre inconnu : "${id}" n'existe pas dans data/canonical/observations.csv`);
  return obs;
}

export function getSource(id: string): Source {
  const source = indexes().sources.get(id);
  if (!source) throw new Error(`Source inconnue : "${id}"`);
  return source;
}

export const allSources = (): Source[] => [...indexes().sources.values()];

export const observationsBySource = (sourceId: string): Observation[] =>
  [...indexes().observations.values()].filter((o) => o.source_id === sourceId || o.formule.includes(sourceId));

export const corrections = (): Correction[] =>
  parseCsv(read('data/canonical/corrections.csv')) as unknown as Correction[];

let glossaireCache: Map<string, Terme> | undefined;
const glossaire = () => (glossaireCache ??= indexById(JSON.parse(read('content/glossaire.json')) as Terme[], 'Terme'));

export function getTerme(id: string): Terme {
  const terme = glossaire().get(id);
  if (!terme) throw new Error(`Terme de glossaire inconnu : "${id}" (content/glossaire.json)`);
  return terme;
}

export const allTermes = (): Terme[] =>
  [...glossaire().values()].sort((a, b) => a.terme.localeCompare(b.terme, 'fr'));

// ---------- Registres (zones, nomenclature COFOG) ----------

export interface Zone { code: string; libelle: string; groupe: string; avec_article: string; }
export interface Fonction { code: string; libelle: string; libelle_nuls: string; }

export const zones = (): Zone[] => parseCsv(read('data/registry/zones.csv')) as unknown as Zone[];
export const cofogFonctions = (): Fonction[] =>
  (parseCsv(read('data/registry/nomenclatures/cofog.csv')) as unknown as Fonction[]).filter((f) => f.code !== 'TOTAL');

export const allObservations = (): Observation[] => [...indexes().observations.values()];

export const nomenclature = (name: string) =>
  parseCsv(read(`data/registry/nomenclatures/${name}.csv`)) as unknown as Fonction[];

let performanceCache: Performance[] | undefined;
export function allPerformance(): Performance[] {
  if (performanceCache) return performanceCache;
  const rows = parseCsv(read('data/canonical/performance.csv')) as unknown as Performance[];
  for (const row of rows) getSource(row.source_id); // échoue si la source est inconnue
  return (performanceCache = rows);
}
