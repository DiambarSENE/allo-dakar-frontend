# Suivi des tests

État au 3 décembre 2026. **Aucun build ni test n'a été exécuté** dans l'environnement de l'audit (pas de réseau pour npm / Maven).

## À lancer sur le poste de développement (baseline, phase 2)

| Commande | Dossier | Résultat | Date |
| --- | --- | --- | --- |
| `npm ci` | frontend | à remplir | |
| `ng build` | frontend | à remplir | |
| `ng test` | frontend | à remplir | |
| `mvn clean test` (Docker démarré, Testcontainers) | backend | à remplir | |
| Démarrage de l'API après passage à `spring-boot-starter-flyway` | backend | à remplir | |

Inventaire de départ : 6 fichiers de tests côté web (144 lignes).

## Phase 4a — design system (palette Sénégal)

Non compilé, non testé. Contrôles faits : syntaxe TypeScript des 27 fichiers modifiés (transpilation) et équilibre des accolades / parenthèses SCSS. **À faire chez vous : `ng build`, puis parcourir visuellement accueil, recherche, détail trajet, réservation, profil, un tableau admin, les toasts.**

## Lots 4b à 4d

Non compilés, non testés. À vérifier à la main après `ng build` :

1. Accueil sans connexion : la section « Prochains départs » apparaît s'il existe des trajets publiés, disparaît sinon, sans message d'erreur.
2. `/disputes` connecté en passager : création d'un litige (avec et sans réservation), apparition dans l'historique.
3. `/customer-service/disputes` en ADMIN : boutons Résoudre / Rejeter, litige mis à jour ; en CUSTOMER_SERVICE : aucun bouton.
4. Détail d'une réservation : lien « Ouvrir un litige » pré-sélectionne la réservation.
5. Détail d'un trajet : message « déjà réservé » inchangé.
