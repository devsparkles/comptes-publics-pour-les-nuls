export const SITE_NAME = 'Comptes publics pour les nuls';
export const REPO_URL = 'https://github.com/devsparkles/comptes-publics-pour-les-nuls';

/** Lien vers une issue GitHub préremplie pour signaler une erreur sur un chiffre. */
export function reportUrl(observationId: string, displayed: string, pageUrl: string): string {
  const params = new URLSearchParams({
    labels: 'donnees,correction',
    title: `Erreur de donnée : ${observationId}`,
    body: [
      `**Identifiant** : ${observationId}`,
      `**Valeur affichée** : ${displayed}`,
      `**Page** : ${pageUrl}`,
      '',
      '**Valeur correcte** :',
      '',
      '**Source qui le prouve** (lien + page) :',
    ].join('\n'),
  });
  return `${REPO_URL}/issues/new?${params}`;
}

let counter = 0;
/** Identifiant DOM unique et déterministe (le build produit toujours le même HTML). */
export const nextDomId = (prefix: string): string => `${prefix}-${++counter}`;
