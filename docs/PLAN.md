# « Les comptes pour les nuls » : vision produit + plan technique

## Contexte
L'élection présidentielle a lieu en avril 2027, soit environ 4 mois après aujourd'hui (le 1er décembre 2026). L'objectif est que chaque Français comprenne ce que deviennent les ~57 % du PIB prélevés : dette, ministères, effectifs, niches fiscales, flux croisés (TVA → Sécu), outre-mer, et comparaison avec l'UE, le Royaume-Uni, les pays nordiques et la Suisse. Le ton est pédagogique, le design sobre (principes GOV.UK, sans copier son identité ni le DSFR), l'interface interactive. Le dossier projet est vide.

Moyens disponibles :
- une machine locale avec une RTX 3060 12 Go, 24 cœurs et 23 Go de RAM, avec Ollama installé ;
- le déploiement via `/launch` (Coolify, `https://<nom>.xaviermaximin.com`).

---

## Partie 1 : vision produit (point de vue product lead)

### Pour qui ?
| Persona | Besoin | Implication produit |
|---|---|---|
| **Citoyen indécis** (mobile, arrive depuis les réseaux sociaux, 3 min d'attention) | « Mes impôts, ça sert à quoi ? Est-ce qu'on dépense plus que les autres ? » | Mobile d'abord, une idée par écran, chiffres incarnés (€ par habitant, par foyer) |
| **Journaliste / fact-checker** | Un chiffre fiable, sourcé, citable, tout de suite | Source et millésime sur chaque chiffre, lien permanent, export CSV, widget intégrable |
| **Enseignant / étudiant** | Comprendre les mécanismes | Glossaire, parcours guidés, « comment lire ce graphique » |
| **Élu / militant (tous bords)** | Des arguments | Neutralité stricte : les faits, jamais de verdict |

### Les briques produit, par priorité
**P0, le socle de la crédibilité (sans lui, rien d'autre ne vaut)**
1. **Le « chiffre sourcé »** : chaque nombre affiché est cliquable et montre sa source, son millésime, sa méthode et un lien vers le document original.
2. **Une page Méthodologie, un journal des corrections et un bouton « signaler une erreur ».**
3. **Le glossaire « pour les nuls »** : APU, ASSO, COFOG, ETPT, niche fiscale… en infobulle partout.

**P1, les modules du MVP (avant mi-février 2027, début de la campagne)**
4. **« Ton reçu fiscal »** : tu saisis ton revenu et ta situation familiale, et tu obtiens « tes 8 400 € vont à : 2 100 € retraites, 1 300 € santé… ». C'est la brique la plus virale (il existe un équivalent officiel au Royaume-Uni avec l'*Annual Tax Summary*).
5. **« Où vont 100 € »** : un Sankey des prélèvements vers les caisses (État, Sécu, collectivités) puis vers les fonctions. Il rend visibles les transferts, par exemple la TVA affectée à la Sécu.
6. **« La France comparée »** : chaque poste en % du PIB et en €/hab, comparé avec 12 pays. On choisit « Comparer avec… » et on voit l'écart.
7. **Dette & déficit** : le stock, la charge d'intérêts face aux budgets des ministères (« les intérêts coûtent plus que X »), et qui détient la dette.
8. **Ministères à la loupe** : budget, effectifs, coût par agent, évolution sur 10 ans, et **les indicateurs de performance promis (PAP) comparés aux résultats obtenus (RAP)**. C'est là qu'on repère l'inefficacité avec des faits et non des opinions.
9. **L'explorateur des niches fiscales** : coût, nombre de bénéficiaires, ancienneté, évaluée ou non.

**P2, l'engagement (ce qui fait revenir et partager)**
10. **« Devine d'abord »** : avant de voir un chiffre, l'utilisateur le devine (dessine la courbe, place le curseur). L'écart entre ce qu'on croyait et la réalité, c'est ce qui fait apprendre.
11. **« À toi d'équilibrer le budget »** : un simulateur avec des curseurs sur les dépenses et les recettes, et l'impact sur le déficit et la dette. Les ordres de grandeur sont sourcés. On ne note pas les choix de l'utilisateur.
12. **Une carte de partage par chiffre** : image OG générée automatiquement (« Le saviez-vous ? … — source : Cour des comptes 2026 »).
13. **Des widgets intégrables** pour les médias.

**P3, après le MVP**
14. Le dossier outre-mer (sur-rémunérations, niches DOM, octroi de mer).
15. La recherche dans les rapports de la Cour des comptes (« que dit la Cour sur X ? », avec renvoi au passage exact).
16. Les collectivités locales (OFGL) : « ma commune ».
17. **La mise en regard des programmes des candidats** : chaque promesse chiffrée placée face aux ordres de grandeur (« cette mesure = 0,4 % de la dépense »). Elle a beaucoup de valeur mais présente un fort risque pour la neutralité. Elle demande une méthodologie publique, identique pour tous les candidats.

### Exigences non fonctionnelles
- **Neutralité** : aucun adjectif de jugement, les mêmes règles pour tous les sujets, un repo public (open source) et des données téléchargeables.
- **Mobile d'abord, accessibilité RGAA/WCAG AA, pages en moins de 1 s**, tenue face à un pic de trafic (un passage TV, un tweet viral).
- **Respect de la vie privée** : pas de cookies ni de tracking publicitaire. Analytics sans cookie (Plausible ou Umami auto-hébergé). Le « reçu fiscal » est calculé **dans le navigateur** et rien n'est envoyé.
- **Légal** : licence Etalab/ODbL respectée, mentions légales, mention « projet citoyen indépendant ».
- **Indicateurs de succès** : visiteurs uniques, partages de cartes, reprises par des médias, temps passé sur « Devine d'abord », erreurs signalées puis corrigées.

---

### Open source (décision du 1er décembre 2026)
- **Repo GitHub public**, créé par l'utilisateur. `/launch` crée un repo privé par défaut : on branche Coolify sur le repo public existant au lieu de le recréer.
- Licences : **code sous MIT** (ou EUPL-1.2 si l'on veut une réciprocité adaptée au droit européen), **données publiées sous Licence Ouverte Etalab 2.0**. Chaque source tierce garde sa propre attribution.
- Dès le départ : `README` (mission et méthode), `CONTRIBUTING.md` (comment ajouter une source ou corriger un chiffre), `CODE_OF_CONDUCT`, modèles d'issue « erreur de donnée » et « nouvelle source ».
- Aucun secret dans le repo, puisque toutes les sources sont accessibles sans token (vérifié le 1er décembre 2026 : Eurostat, OCDE, data.economie, INSEE, data.gouv, OFGL). La configuration de Coolify reste hors du repo.
- Les extractions IA validées (`data/curated/`) sont versionnées, donc publiques et auditables. N'importe qui peut contester un chiffre par une PR.

## Partie 2 : plan technique (tech lead)

### Étape 0 : le repo public (dès la validation du plan)
- `git init -b main` dans `/home/xmaximin/code/coursdescomptespourlesnuls`, puis `gh repo create devsparkles/comptes-publics-pour-les-nuls --public --license mit` (ou création du LICENSE MIT en local), puis push de `main`.
- Fichiers initiaux : `README.md`, `LICENSE` (MIT), `DATA_LICENSE.md` (Etalab 2.0), `CONTRIBUTING.md`, `.github/ISSUE_TEMPLATE/{erreur-donnee,nouvelle-source}.md`, `.gitignore` (`.env*`, `data/raw/`, `node_modules`, `.venv`).
- Ensuite, `/launch` (phase 4) branche Coolify sur ce repo existant, sans créer de repo privé.

### Stack
| Brique | Choix |
|---|---|
| Pipeline | Python 3.10, **bibliothèque standard uniquement** (dataclasses, urllib, csv, unittest) ; dépendances ajoutées seulement si indispensables (PDF : PyMuPDF, pdfplumber) |
| Stockage | CSV canoniques versionnés dans `data/canonical/`, validés par `pipeline/validate.py`. Pas de base en prod. |
| Front | Astro 5 en sortie statique + îlots Preact (reçu fiscal, sélecteur de pays, popovers) |
| Visualisation | SVG rendus au build (d3-scale, d3-shape, d3-sankey) + un tableau HTML équivalent par graphique |
| IA | Ollama `qwen2.5:14b-instruct-q4_K_M`, `temperature=0`, `format`=JSON schema, une page par appel, en local seulement |
| Cartes OG | satori + resvg au build |
| Service | Docker multi-stage : node:22-alpine (build), puis nginx-unprivileged (port 8080, `/healthz`) |
| Analytics | Umami auto-hébergé sur Coolify, sans cookie |
| Tests / CI | pytest, Vitest, Playwright + axe-core, Lighthouse CI ; GitHub Actions bloque le merge si une étape échoue |

**Flux** : le pipeline tourne en local (Ollama et PDF) et commit les CSV. La CI ne fait que valider. Le build Docker n'accède pas au réseau. `SITE_URL` et `SITE_ENV` sont passés en build args ; `preview` ajoute `noindex`.

### Arborescence
```
pipeline/{sources,extract,build}/  schema.py  tests/
data/{raw(gitignoré, manifest.csv versionné),registry,extractions/{validated,rejected},canonical}/
content/{glossaire/*.md,methodologie.md}
site/src/{lib/data.ts,lib/fiscal/,components/{Chiffre.astro,Glossaire.astro,charts/},pages/}
Dockerfile  Makefile  .github/workflows/ci.yml
```

### Modèle canonique
- `source(id, titre, editeur, url, millesime, date_consultation, licence, methode api|csv|llm_valide, sha256)`
- `observation(id stable ex. fr.cofog.gf07.pct_pib.2024, indicateur, zone, periode, secteur S13/S1311/S1313/S1314, valeur, unite, nomenclature, code, source_id, page, citation, extraction_id, statut, rupture, partageable)`
- `nomenclature(systeme, code, parent, libelle, libelle_nuls, valide_de, valide_a)` + `correspondance` (LOLF ↔ COFOG, missions renommées)
- `noeud` / `flux(annee, de, vers, valeur, observation_ids[], nature direct|calcule, formule)` pour le Sankey
- `extraction` (YAML : pdf_sha256, page, citation, modele, prompt_version, verif_auto, decision) et `correction` (journal public)

**Règle absolue** : le site n'affiche que des `observation` ou des calculs déclarés à partir d'observations. Le build échoue dans le cas contraire.

### Moteur IA local
1. PyMuPDF (texte page par page) + pdfplumber (tableaux), avec un préfiltre des pages candidates.
2. Ollama renvoie un JSON forcé `{valeur_brute, unite, libelle, annee, citation}`.
3. Vérification déterministe : la citation doit être une sous-chaîne littérale de la page (après normalisation) et le nombre doit figurer dans la citation. La conversion d'unités est faite en Python. Si une vérification échoue, l'extraction est rejetée.
4. `make review` : une CLI qui affiche la citation et ouvre le PDF à la bonne page, puis on accepte, rejette ou corrige. Le résultat va dans `data/extractions/validated/`.
5. Un jeu de référence de 30 chiffres saisis à la main mesure la précision en pytest et sert à choisir le modèle.

### Les briques fondatrices, dans l'ordre (une branche par brique)
| # | Brique | Critères d'acceptation |
|---|---|---|
| B0 | Squelette déployé (Astro vide + Docker + CI + Coolify) | `$L verify` OK, `noindex` en preview, Lighthouse mobile ≥ 95, CI bloquante |
| B1 | Socle données : schéma + Eurostat `gov_10a_exp` pour 13 zones, `make data` | Le 2ᵉ run donne un diff vide. `validate` échoue sur une observation sans source. Tests du parse SDMX et du calcul €/hab. |
| B2 | Chiffre sourcé : `<Chiffre id>` + popover, `/sources/<id>`, Méthodologie, Corrections, « Signaler » (issue préremplie), glossaire | Le build échoue sur un id inconnu. axe : 0 violation. Popover au clavier + Échap. Fonctionne sans JS. |
| B3 | La France comparée (COFOG) | 10 fonctions, en % du PIB et en €/hab, sélecteur de pays, tableau + sources, export CSV |

### Roadmap (jusqu'à mi-février 2027)
| Semaine | Contenu |
|---|---|
| S1 | Étape 0, B0, B1 |
| S2 | B2 |
| S3 | B3 |
| S4–S5 | Moteur IA + CLI de revue + jeu de référence |
| S6 | Dette & déficit |
| S7 | Reçu fiscal (art. 197 CGI, CSG/CRDS, TVA par décile ; 20 cas Vitest) |
| S8 | Ministères : budget, ETPT, 10 ans |
| S9 | Performance PAP vs RAP, niches fiscales |
| S10 | Sankey « Où vont 100 € » |
| S11 | Audit RGAA, test de charge k6, cartes OG, Umami, relecture neutralité, domaine définitif |

### Risques principaux
- **Eurostat (SEC) et chiffres nationaux (LOLF) divergent** : jamais mélangés dans un même graphique, l'écart est expliqué en Méthodologie.
- **Ruptures de séries** : flag `rupture`, tracé en pointillé, aucune interpolation.
- **Sankey** : chaque lien est marqué direct ou calculé, avec sa formule ; le résidu est affiché en « Autres ».
- **Royaume-Uni absent d'Eurostat après 2019** : complété par l'OCDE, avec la source affichée.
- **IA** : elle propose, le code vérifie, l'humain valide.

## Vérification
1. `make data && git diff --exit-code data/canonical` (reproductibilité)
2. `make test` : pytest, Vitest, `validate` (0 observation orpheline)
3. `npm run build` : échoue sur un `<Chiffre>` inconnu
4. Playwright sur `dist/` : mobile 375 px, popover au clavier, axe à 0, le reçu fiscal ne fait aucune requête réseau
5. Lighthouse CI : perf ≥ 95
6. Après le merge : `$L verify` + contrôle manuel de 5 chiffres contre le document source
