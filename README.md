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

## Installer sur un téléphone

Mets le dossier en ligne sur un hébergement statique en HTTPS (GitHub Pages, Netlify, Cloudflare Pages, Vercel…), puis ouvre l’adresse sur le téléphone.

- **Android / Chrome** : bouton « Installer » dans l’app, ou menu ⋮ → « Installer l’application ».
- **iPhone / Safari** : bouton Partager → « Sur l’écran d’accueil » → « Ajouter ». Le bouton « Installer » de l’app rappelle ces étapes.

## Bon à savoir

- Les envies et les prénoms sont gardés dans le stockage local du navigateur (`localStorage`). Rien n’est envoyé sur Internet.
- Chaque appareil a donc sa propre liste : si vous installez l’app sur deux téléphones, les listes ne se synchronisent pas encore.
- Effacer les données du site dans le navigateur efface aussi la liste.
- Si tu modifies `styles.css`, `app.js`, `index.html` ou les icônes, pense à changer `VERSION` dans `sw.js` pour que les appareils déjà installés récupèrent la nouvelle version.

## Fichiers

```text
index.html                 page unique (formulaire, liste, dialogues)
styles.css                 mise en page, polices, animations, responsive
app.js                     logique : ajout, coche, filtres, édition, stockage local
manifest.webmanifest       nom, icônes, couleurs, raccourci « Ajouter une envie »
sw.js                      service worker : cache et fonctionnement hors-ligne
assets/fonts/              Fraunces, DM Sans et Caveat (licence SIL OFL)
assets/icons/              icônes de l’app, dont une version « maskable »
```
