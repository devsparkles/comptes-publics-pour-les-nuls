/** Mise en forme française des valeurs selon leur unité canonique. */
const nf = (digits: number) =>
  new Intl.NumberFormat('fr-FR', { minimumFractionDigits: digits, maximumFractionDigits: digits });

const NBSP = ' ';

/** Complément affiché après la valeur formatée (« 57,3 % » + « du PIB »). */
export const UNIT_SUFFIX: Record<string, string> = {
  PC_PIB: 'du PIB',
  PC_TOT: 'des dépenses publiques',
  EUR_HAB: 'par habitant',
  ETPT: 'emplois en équivalent temps plein',
};

export function formatValue(valeur: number, unite: string): string {
  switch (unite) {
    case 'PC_PIB':
    case 'PC_TOT':
    case 'PCT':
      return `${nf(1).format(valeur)}${NBSP}%`;
    case 'EUR_M':
      return valeur >= 1000 ? `${nf(1).format(valeur / 1000)}${NBSP}Md€` : `${nf(0).format(valeur)}${NBSP}M€`;
    case 'EUR_MD':
      return `${nf(1).format(valeur)}${NBSP}Md€`;
    case 'EUR_HAB':
      return `${nf(0).format(valeur)}${NBSP}€`;
    default:
      return nf(0).format(valeur);
  }
}
