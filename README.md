# P’tits Pas

Un petit carnet à deux pour noter vos envies, les cocher quand elles deviennent des souvenirs, et voir votre progression avancer. C’est une PWA : elle s’installe sur l’écran d’accueil et marche sans connexion.

## Lancer l’app

Aucune dépendance à installer. Dans le dossier `public/` :

```bash
cd public
python3 -m http.server 4173
```

Ouvre ensuite [http://localhost:4173](http://localhost:4173). Le service worker et l’installation demandent `localhost` ou HTTPS.

## Ce que l’app sait faire

- Ajouter une envie pour « Nous deux », toi ou ta copine, avec une catégorie (Sortie, Cocooning, Voyage, Surprise) et 90 caractères maximum.
- Cocher « C’est vécu ! » : la carte passe dans « Déjà vécues », l’anneau de progression avance et une pluie de petits cœurs fête ça.
- Trier avec les onglets Toutes / À vivre / Vécues et le filtre par personne.
- Modifier ou supprimer une envie. Une suppression peut être annulée tout de suite avec le bouton « Annuler ».
- Choisir vos deux prénoms dans les réglages (icône en haut à droite).
- Retrouver la liste après fermeture, et l’utiliser hors-ligne.
- Installer l’app depuis le bouton « Installer ».
- Synchroniser la liste entre deux appareils avec un code partagé (sur Cloudflare Workers avec KV).

## Déployer sur Cloudflare (recommandé)

Le dépôt contient un **Worker Cloudflare** qui sert les fichiers de `public/` et fournit l’API de synchro. La commande de build/déploiement est :

```bash
npx wrangler deploy
```

Avant le premier déploiement, crée le namespace KV et mets son ID dans `wrangler.toml` :

```bash
npx wrangler kv namespace create PETITS_PAS_SYNC
```

Remplace `REMPLACE_PAR_TON_ID_KV` par l’ID renvoyé, puis redéploie.

## Installer sur un téléphone

Ouvre l’URL HTTPS du déploiement sur le téléphone.

- **Android / Chrome** : bouton « Installer » dans l’app, ou menu ⋮ → « Installer l’application ».
- **iPhone / Safari** : bouton Partager → « Sur l’écran d’accueil » → « Ajouter ». Le bouton « Installer » de l’app rappelle ces étapes.

## Synchro à deux

La synchro fonctionne seulement si le Worker est déployé avec le binding KV `PETITS_PAS_SYNC` (voir `wrangler.toml`).

1. Dans l’app : réglages (⚙️) → **Synchronisation à deux** → crée ou entre un code à 6 caractères → **Activer la synchro**.
2. Sur le second téléphone : entre **le même code** dans les réglages.

La liste se met à jour automatiquement (environ toutes les 12 secondes et après chaque modification). Les suppressions restent « oubliées » pendant 30 jours pour éviter qu’une envie supprimée revienne. Sans synchro, chaque appareil garde sa propre liste locale.

## Bon à savoir

- Par défaut, les envies et les prénoms sont gardés dans le stockage local du navigateur (`localStorage`). Rien n’est envoyé sur Internet.
- Avec la synchro activée, la liste est aussi gardée dans une base Cloudflare KV, accessible seulement avec votre code à 6 caractères. Pas de compte, pas d’e-mail.
- Effacer les données du site dans le navigateur efface la copie locale, mais la liste partagée reste en ligne : elle revient au prochain lancement si la synchro est activée.
- Si tu modifies un fichier dans `public/`, pense à changer `VERSION` dans `public/sw.js` pour que les appareils déjà installés récupèrent la nouvelle version.

## Fichiers

```text
worker.js                  Worker Cloudflare : assets statiques + API de synchro
wrangler.toml              configuration du Worker et binding KV
public/index.html          page unique (formulaire, liste, dialogues)
public/styles.css          mise en page, polices, animations, responsive
public/app.js              logique : ajout, coche, filtres, édition, stockage local, synchro
public/manifest.webmanifest nom, icônes, couleurs, raccourci « Ajouter une envie »
public/sw.js               service worker : cache et fonctionnement hors-ligne
public/assets/fonts/       Fraunces, DM Sans et Caveat (licence SIL OFL)
public/assets/icons/       icônes de l’app, dont une version « maskable »
```
