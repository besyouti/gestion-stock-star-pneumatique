# Gestion de Stock — Star Pneumatique

Application web de gestion de stock pour un distributeur de pneumatiques :
suivi des produits, ventes, achats, clients et fournisseurs, avec tableau de
bord analytique, système d'alertes et assistant conversationnel intégré.

> **Consultation uniquement.** Ce dépôt est publié à des fins d'évaluation
> (portfolio). Le code est protégé par le droit d'auteur — voir [LICENSE](LICENSE).
> Toute réutilisation, copie ou adaptation nécessite une autorisation écrite.

## Fonctionnalités

- **Tableau de bord** — indicateurs clés, évolution du chiffre d'affaires et
  graphiques de répartition (Recharts).
- **Produits** — catalogue de pneus avec dimensions (largeur / hauteur /
  diamètre), marques, catégories, prix d'achat et de vente, seuils de stock.
- **Ventes & Achats** — saisie des opérations avec mise à jour automatique du
  stock et calcul des marges.
- **Clients & Fournisseurs** — fiches et historique des opérations associées.
- **Alertes** — détection des ruptures et des stocks sous le seuil défini.
- **Rapports** — export des données en Excel (`xlsx`) et en PDF
  (`jspdf` + `html2canvas`).
- **Assistant IA** — moteur de compréhension du langage naturel écrit sur
  mesure (`src/utils/aiEngine.js`), qui interroge directement les données du
  store pour répondre à des questions métier chiffrées, avec normalisation des
  accents et gestion des variantes de formulation. Disponible en page dédiée et
  en widget flottant.

## Stack technique

| Domaine | Choix |
|---|---|
| UI | React 19, React Router 7, Lucide React |
| Build | Vite 8 |
| État | Zustand 5 (avec persistance `localStorage`) |
| Formulaires | React Hook Form + Zod |
| Graphiques | Recharts |
| Export | SheetJS (`xlsx`), jsPDF, html2canvas |
| Tests E2E | Playwright |
| Lint | Oxlint |

## Démarrage

```bash
npm install
npm run dev
```

L'application est ensuite disponible sur `http://localhost:5173`.

Compte de démonstration (un bouton de remplissage rapide est présent sur la
page de connexion) :

```
admin@star-pneumatique.ma / admin
```

Les données sont fictives et servent uniquement à la démonstration. Elles sont
stockées dans le `localStorage` du navigateur — aucun serveur ni base de
données externe n'est requis.

## Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement (HMR) |
| `npm run build` | Build de production |
| `npm run preview` | Prévisualisation du build |
| `npm run lint` | Analyse statique (Oxlint) |
| `npm run test:e2e` | Tests end-to-end Playwright |
| `npm run test:e2e:ui` | Tests Playwright en mode interactif |

## Structure

```
src/
├── components/     Layout, widget chatbot, rendu de texte enrichi
├── pages/          Dashboard, Produits, Ventes, Achats, Clients,
│                   Fournisseurs, Alertes, Rapports, Assistant IA,
│                   Paramètres, Connexion
├── store/          Store Zustand (données + persistance)
└── utils/          Moteur IA et fonctions utilitaires
tests/              Spécifications Playwright
```

Un rapport de projet détaillé est également inclus à la racine
(`rapport_projet_star_pneumatique.pdf`).

## Auteur

Badr Syouti — badr.syouti@gmail.com
