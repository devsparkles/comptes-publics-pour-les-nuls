/** Données de la page dette, assemblées au build depuis data/canonical. */
import { allObservations, cofogFonctions, nomenclature, zones } from './data';
import { latestCompleteYear } from './compare';

export function detteContext() {
  const observations = allObservations();
  const fonctions = cofogFonctions();
  const allZones = zones();
  const cofogYear = latestCompleteYear(observations, allZones.map((z) => z.code), fonctions.map((f) => f.code));
  return { observations, fonctions, zones: allZones, cofogYear, detenteurs: nomenclature('detenteur') };
}
