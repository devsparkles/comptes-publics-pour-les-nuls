# Features

Ordre de livraison : une branche `feat/*` par feature, PR puis merge. Le détail technique est dans [PLAN.md](PLAN.md), partie 2.

| # | Feature | Statut | Critères d'acceptation |
|---|---|---|---|
| B0 | Squelette déployé | MVP | `verify` OK ; `noindex` en preview ; CI verte (build + Docker) ; `/healthz` |
| B1 | Socle données + Eurostat COFOG | MVP | 2ᵉ `make data` donne un diff vide ; `validate` échoue sur une observation sans source ; tests parse SDMX + €/hab |
| B2 | Chiffre sourcé, Méthodologie, Corrections, Glossaire | MVP | Build échoue sur un id inconnu ; axe à 0 ; popover au clavier ; fonctionne sans JS |
| B3 | La France comparée (COFOG) | MVP | 10 fonctions, % PIB et €/hab, sélecteur de pays, tableau, export CSV |
| B4 | Moteur IA local + CLI de revue | MVP | Précision ≥ 95 % sur le jeu de référence ; 0 citation introuvable |
| B5 | Dette & déficit | MVP | Stock, charge d'intérêts, comparaison avec les autres pays, tout sourcé |
| B6 | Ton reçu fiscal | MVP | 20 cas Vitest ; aucune requête réseau |
| B7 | Ministères (budget, ETPT, PAP vs RAP) | MVP | 10 ans, ruptures signalées |
| B8 | Niches fiscales | MVP | Filtres, coût, sources |
| B9 | Où vont 100 € (Sankey) | MVP | Chaque lien direct ou calculé, avec sa formule |
| B10 | Durcissement (RGAA, charge, OG, Umami) | MVP | Lighthouse ≥ 95, k6 2 000 req/s |
| — | Devine d'abord, Équilibre le budget, widgets | Plus tard | |
| — | Outre-mer, Cour des comptes, collectivités, programmes | Plus tard | |

Firebase : **non** (pas d'authentification ; analytics sans cookie via Umami).
