# Orchid Pixel Screen — version React

L'écran pixel d'Orchid V (modes Chord et Bliss), piloté par ton Orchid en Web MIDI.
C'est la même page que `orchid-pixel-screen.html`, découpée en petits fichiers avec React et Vite.

## Lancer

Il faut **Node.js** (vérifier dans le Terminal : `node -v`).

```bash
cd "/Users/aurel/Documents/Claude/Projects/Telepathic Instruments/orchid-pixel-screen-react"
npm install        # une seule fois : installe React et Vite dans node_modules/
npm run dev        # lance la page : ouvre http://localhost:5173 dans Chrome
```

Pendant `npm run dev`, chaque fichier que tu modifies et enregistres se met à jour tout de suite dans Chrome.
`Ctrl + C` dans le Terminal arrête le serveur.

```bash
npm run build      # fabrique dist/index.html : un seul fichier, qui s'ouvre d'un double-clic
```

```bash
npm test           # vérifie les noms d'accords et les courbes CCTV (fichiers *.test.js)
npm run lint       # cherche les erreurs et le code inutilisé (ESLint)
npm run format     # remet le code en forme, toujours de la même façon (Prettier)
```

Tes réglages sont gardés dans le navigateur. La page construite (`dist/index.html`) et l'ancienne
(`orchid-pixel-screen.html`) partagent les mêmes réglages. La page de `npm run dev` (adresse localhost)
a les siens.

## Comment ça marche, en bref

Deux parties qui se parlent :

- **Le moteur** (`src/engine/`) : du JavaScript classique, sans React. Il reçoit le MIDI, trouve le nom
  de l'accord, choisit le clip ou le motif, et dessine l'écran 60 fois par seconde. Il doit être rapide,
  donc il ne passe pas par React.
- **L'interface** (`src/components/`) : les composants React. Le menu, les cadres TV / Computer, le fond.

Entre les deux, les **stores** (`src/store/`) : les réglages (sauvegardés) et l'état en direct (liste des
clips, MIDI, journal). Le moteur lit et change ces valeurs ; quand il les change, il appelle `bump()` et
les composants qui les utilisent se redessinent.

Chaque image à l'écran se fait en 3 étapes (`src/engine/screen/render.js`) :

1. **l'image source**, petite (224 × 192 en Fine) : le nom d'accord, le clip ou le motif → sa luminosité
   pixel par pixel (`S.lum`)
2. **l'écran pixel** : chaque pixel allumé ou éteint, dans les couleurs de la vue (ORC-1, N20…)
3. **le tube** (effet CCTV) : un shader WebGL qui dessine l'écran en grand avec la courbure, le balayage,
   les lignes, la lueur…

## Les fichiers

```
index.html                    la page vide où React s'installe
public/                       copié tel quel dans le site : clips/ (vidéos par défaut), robots.txt, _headers
vite.config.js                réglages de Vite (build en un seul fichier)
package.json                  le nom du projet, ses commandes et ses dépendances
eslint.config.js              les règles d'ESLint (npm run lint)
.prettierrc.json              la mise en forme du code (npm run format)

src/
  main.jsx                    démarre React
  App.jsx                     la page entière : fond, écran, coin, menu ; les classes qui changent l'aspect

  store/                      les données partagées
    createStore.js            le petit outil « store » (valeur + bump + use)
    settings.js               tous les réglages, chargés et sauvegardés (localStorage)
    cctv.js                   les curseurs de l'effet CCTV : courbes, valeurs par défaut, libellés
    live.js                   l'état en direct : clips, MIDI, journal, fichiers du fond

  engine/                     le moteur (sans React)
    state.js                  S : l'état commun (taille de l'écran, notes tenues, clips, temps…)
    chords.js                 les noms d'accords, notés comme sur Orchid, et les notes de chaque bouton
    chords.test.js            les tests des noms d'accords (npm test)
    notes.js                  notes reçues → nom d'accord, « nouvel accord », écran allumé / éteint
    clips.js                  vidéos, photos, webcam, et la rotation clips + motifs
    actions.js                ce que font certains boutons du menu (mode, relâchement, taille, ajout de clips…)
    midi.js                   trouver Orchid et écouter ses messages
    keyboard.js               le clavier d'ordinateur comme Orchid V : 1–8 = boutons d'accord, lettres = notes
    log.js                    le journal MIDI du menu
    demo.js                   le bouton Demo
    screen/
      render.js               la boucle d'animation (les 3 étapes)
      resolution.js           Pixels (Off / Fine / Medium / Coarse) et taille à l'écran
      theme.js                les couleurs des vues
      chordText.js            le nom d'accord étiré sur tout l'écran
      picture.js              lit l'image source (couleurs + luminosité)
      crt.js                  envoie l'écran et les réglages au shader
      crt.vert.glsl           le shader (partie sommets : un simple rectangle)
      crt.frag.glsl           le shader (partie pixels) : tout l'effet tube
    motifs/
      index.js                la liste des motifs (pour en ajouter un : voir en haut du fichier)
      helpers.js              outils communs (couleurs, flou, aléatoire fixe…)
      land.js                 la carte des continents (pour la Terre)
      blobs.js … orchid.js    un fichier par motif

  components/                 l'interface React
    ErrorBoundary.jsx         si une partie de l'interface plante : un message à sa place, pas une page blanche
    Screen.jsx                le canvas + démarrage du moteur
    Frames.jsx, frames.css    les cadres TV et Computer
    Corner.jsx                le voyant MIDI et le bouton du menu
    background/
      Background.jsx          le fond : couleur, vidéo, photo, ombrage
      photoDb.js              garde ta photo dans le navigateur (IndexedDB)
    menu/
      Menu.jsx, menu.css      le panneau des réglages
      controls.jsx            les briques : Section, Seg, Switch, Range (curseurs fins)…
      VisualizerSection.jsx   Chord / Bliss, When released
      BlissSection.jsx        ajout de clips, webcam, ordre, contraste
      ClipList.jsx            la liste clips + motifs
      LookSection.jsx         vues, cadre, pixels, bruit
      BackgroundSection.jsx   le fond
      CctvSection.jsx         les curseurs de l'effet CCTV
      KeyboardSection.jsx     clavier d'ordinateur : on/off, QWERTY/AZERTY, octave, vélocité
      MidiSection.jsx         entrée MIDI et journal
      MenuFooter.jsx          Demo, Fullscreen, raccourcis

  hooks/
    useShortcuts.js           raccourcis clavier (Entrée, Espace, Tab, Échap), touches → piano, glisser-déposer
  styles/
    fonts.css                 les polices Geist, servies avec la page (pas de Google Fonts)
    base.css                  couleurs, polices, boîte de l'écran, fond, coin
```

## Exemples pour commencer à modifier

- **Changer un texte du menu** : `src/components/menu/…Section.jsx`
- **Changer une couleur de vue** : `src/engine/screen/theme.js`
- **Changer les réglages CCTV par défaut** : `CCTV_DEFAULT` dans `src/store/cctv.js`
- **Ajouter un motif** : copier un fichier de `src/engine/motifs/`, le renommer, puis l'ajouter dans
  `src/engine/motifs/index.js` (import + une ligne dans `GEN`). Il apparaît tout seul dans le menu.
