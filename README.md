# Comptes publics pour les nuls

> Projet citoyen indépendant, open source. Sans lien avec la Cour des comptes ni avec aucune administration.

**Objectif** : permettre à chaque Français de comprendre, avant la présidentielle 2027, ce que deviennent les ~57 % du PIB prélevés chaque année : dette, dépenses par ministère, effectifs, niches fiscales, flux entre l'État, la Sécurité sociale et les collectivités, et comparaison avec les autres pays européens, le Royaume-Uni, les pays nordiques et la Suisse.

## Principes

1. **Chaque chiffre est sourcé** : document, éditeur, millésime, page, lien. Sans source, pas d'affichage.
2. **Neutralité** : des faits et des ordres de grandeur, jamais de verdict partisan.
3. **Reproductible** : tout le pipeline de données est dans ce repo. N'importe qui peut le relancer et obtenir les mêmes chiffres.
4. **Corrigeable** : une erreur ? [Ouvrez une issue](../../issues/new?template=erreur-donnee.md). Toutes les corrections sont publiques.
5. **Respect de la vie privée** : pas de cookies, et le simulateur fiscal tourne entièrement dans le navigateur.

## Comment ça marche

```
Sources ouvertes (Eurostat, OCDE, INSEE, data.economie.gouv.fr)  ──► pipeline Python ──► data/canonical/*.csv ──► site statique (Astro)
PDF (Cour des comptes, PLFSS, Jaunes)  ──► IA locale (Ollama) ──► vérification auto ──► validation humaine ──┘
```

L'IA ne publie jamais seule : elle propose un chiffre et une citation exacte. Le code vérifie que la citation figure mot pour mot dans le PDF, puis un humain valide.

## Relancer le pipeline

```sh
make data      # construit data/canonical (Python 3.10+, aucune dépendance)
make refresh   # re-télécharge les sources
make test
```

Plan détaillé : [docs/PLAN.md](docs/PLAN.md)

## Contribuer

Voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Licences

- Code : [MIT](LICENSE)
- Données : [Licence Ouverte Etalab 2.0](DATA_LICENSE.md), chaque source tierce conservant sa propre attribution.
