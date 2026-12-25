# Atelier Manager

Gestionnaire d'atelier : inventaire des **outils** et des **consommables**, suivi des
mouvements de stock (entrées, sorties, emprunts, retours) et alertes de réapprovisionnement.

## Fonctionnalités

- **Inventaire** : outils et consommables avec référence, sous-catégorie, emplacement,
  quantité, unité, prix unitaire, statut (disponible, emprunté, en maintenance, hors service) et notes.
- **Mouvements de stock** : entrée, sortie, emprunt et retour, avec personne concernée et date.
  Un emprunt qui épuise le stock passe l'outil en « emprunté », un retour le repasse en « disponible ».
- **Alertes** : chaque article possède un seuil d'alerte ; une bandeau signale les articles à réapprovisionner.
- **Historique** : journal filtrable des mouvements par type et par article.
- **Tableau de bord** : nombre d'outils, de consommables, unités en stock, alertes,
  articles indisponibles et valeur du stock.
- **Recherche et filtres** : par nom, référence, sous-catégorie, emplacement, statut (insensible aux accents).
- **Export / import** : export CSV de l'inventaire, sauvegarde et restauration JSON.

## Utilisation en ligne

L'application est hébergée sur GitHub Pages :

**https://baggedbb9.github.io/atelier-manager/**

Les données sont conservées dans le stockage local (**localStorage**) de votre navigateur,
sur votre appareil uniquement. Rien n'est envoyé sur un serveur. Pensez à faire une
**sauvegarde JSON** régulièrement (bouton dans l'application) avant de changer de navigateur
ou de vider les données de navigation.

## Lancer en local

Prérequis : Node.js 20 ou plus récent.

```bash
npm install
npm run dev
```

Puis ouvrez http://localhost:3000.

## Construction et vérifications

```bash
npm run type-check   # vérification des types TypeScript
npm test             # tests unitaires et composants (Vitest)
npm run build        # construction statique dans ./out
```

L'application est exportée en site statique (`output: "export"`), ce qui permet de l'héberger
sur GitHub Pages. La construction pour GitHub Pages s'effectue avec :

```bash
NEXT_PUBLIC_BASE_PATH=/atelier-manager npm run build
```

## Structure du projet

```
src/
  app/          page, mise en page, styles globaux (Tailwind CSS v4)
  components/   interface (inventaire, historique, formulaires, modales)
  lib/          types, logique de stock, persistance, utilitaires
tests/          tests unitaires et composants (Vitest)
```

## Déploiement automatique

Le workflow `.github/workflows/deploy.yml` construit et publie l'application sur
GitHub Pages à chaque push sur la branche `main`.

Si vous renommez le dépôt ou le publiez sous un autre nom d'utilisateur,
`NEXT_PUBLIC_BASE_PATH` est calculé automatiquement à partir du nom du dépôt.
