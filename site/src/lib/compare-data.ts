/** Modèle de comparaison construit au build depuis les données canoniques. */
import { allObservations, cofogFonctions, zones } from './data';
import { buildModel, type CompareModel } from './compare';

export const COMPARE_SOURCE_ID = 'eurostat-gov_10a_exp';

let cache: CompareModel | undefined;
export const compareModel = (): CompareModel => (cache ??= buildModel(allObservations(), zones(), cofogFonctions()));
