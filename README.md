# P’tits Pas

Un petit carnet à deux pour noter vos envies, les cocher quand elles deviennent des souvenirs, et voir votre progression avancer. C’est une PWA : elle s’installe sur l’écran d’accueil et marche sans connexion.

## Lancer l’app

Aucune dépendance à installer. Dans ce dossier :

```bash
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
- Synchroniser la liste entre deux appareils avec un code partagé (sur Cloudflare Pages avec KV).

## Installer sur un téléphone

Mets le dossier en ligne sur un hébergement statique en HTTPS (GitHub Pages, Netlify, Cloudflare Pages, Vercel…), puis ouvre l’adresse sur le téléphone.

- **Android / Chrome** : bouton « Installer » dans l’app, ou menu ⋮ → « Installer l’application ».
- **iPhone / Safari** : bouton Partager → « Sur l’écran d’accueil » → « Ajouter ». Le bouton « Installer » de l’app rappelle ces étapes.

## Synchro à deux (Cloudflare)

La synchro fonctionne seulement si l’app est déployée sur **Cloudflare Pages** avec une base **KV**.

1. Dans Cloudflare : **Workers & Pages → KV → Create a namespace** (nom : `PETITS_PAS_SYNC`).
2. Dans ton projet Pages : **Settings → Functions → KV namespace bindings** → **Add binding** :
   - Variable name : `PETITS_PAS_SYNC`
   - KV namespace : celui créé à l’étape 1.
3. Redéploie le projet.
4. Dans l’app : réglages (⚙️) → **Synchronisation à deux** → crée ou entre un code à 6 caractères → **Activer la synchro**.
5. Sur le second téléphone : entre **le même code** dans les réglages.

La liste se met à jour automatiquement (environ toutes les 12 secondes et après chaque modification). Les suppressions restent « oubliées » pendant 30 jours pour éviter qu’une envie supprimée revienne. Sans synchro, chaque appareil garde sa propre liste locale.

## Bon à savoir

- Par défaut, les envies et les prénoms sont gardés dans le stockage local du navigateur (`localStorage`). Rien n’est envoyé sur Internet.
- Avec la synchro activée, la liste est aussi gardée dans une base Cloudflare KV, accessible seulement avec votre code à 6 caractères. Pas de compte, pas d’e-mail.
- Effacer les données du site dans le navigateur efface la copie locale, mais la liste partagée reste en ligne : elle revient au prochain lancement si la synchro est activée.
- Si tu modifies `styles.css`, `app.js`, `index.html` ou les icônes, pense à changer `VERSION` dans `sw.js` pour que les appareils déjà installés récupèrent la nouvelle version.

## Fichiers

```text
index.html                 page unique (formulaire, liste, dialogues)
styles.css                 mise en page, polices, animations, responsive
app.js                     logique : ajout, coche, filtres, édition, stockage local, synchro
functions/api/sync/[code].js  API Cloudflare Pages + KV (fusion des listes)
manifest.webmanifest       nom, icônes, couleurs, raccourci « Ajouter une envie »
sw.js                      service worker : cache et fonctionnement hors-ligne
assets/fonts/              Fraunces, DM Sans et Caveat (licence SIL OFL)
assets/icons/              icônes de l’app, dont une version « maskable »
```
