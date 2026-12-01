# Design

Principes inspirés du GOV.UK Design System, **sans reprendre son identité** (ni couronne, ni police Transport, ni DSFR français) : le site ne doit jamais passer pour un site officiel.

- **Typo** : pile système (`system-ui`…), corps 19px, h1 32/48px, h2 24/36px, lignes ≤ 40em.
- **Couleurs** : texte `#0b0c0c`, secondaire `#505a5f`, bordures `#b1b4b6`, fond alt `#f3f2f1`, accent/lien `#1d4ed8`, lien visité `#4c2c92`, focus `#ffdd00` (contour jaune + soulignement noir, comme GOV.UK).
- **Mise en page** : une colonne, largeur max 60rem, espacements 4/8/16/24/32/48px.
- **Composants** : bandeau d'en-tête noir avec liseré d'accent, bandeau « Bêta », pied de page avec mention d'indépendance.
- **Graphiques** : la France dans une seule couleur forte, les autres pays en gris ; un tableau équivalent sous chaque graphique.
- Tokens : `site/src/styles/global.css`.
