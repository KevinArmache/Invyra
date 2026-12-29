# La salle de la page d'accueil

Tout ce que montre la 3D de `/` se refait d'ici. Les scripts écrivent dans
`public/3d` (modèles et lumière), `public/home` (images fixes) et
`design/3d/build` (intermédiaires, hors du dépôt).

La scène elle-même est dans `components/home/stage`, son déroulé dans
`lib/home/story.js`.

## Refaire un modèle

Blender 5, sans interface, depuis la racine du projet :

```bash
BLENDER="/c/Program Files/Blender Foundation/Blender 5.3/blender.exe"
RUN="--background --factory-startup --python-exit-code 1 --python"

"$BLENDER" $RUN design/3d/bake_welcome.py -- 160 1.0   # table, enveloppe, bougie : 10 min
"$BLENDER" $RUN design/3d/hall.py                      # tables et chaises : quelques secondes
"$BLENDER" $RUN design/3d/doors.py -- 192 100          # porte d'entrée : 3 min
node design/3d/optimize.mjs                            # compresse vers public/3d
```

| Script | Réglages après `--` |
| --- | --- |
| `bake_welcome.py` | échantillons (`24` pour un essai, `0` pour la géométrie seule), échelle des images (`0.5` pour un essai), `objets` pour ne pas refaire les plateaux |
| `doors.py` | échantillons, taille du rendu en % |

`common.py` porte les outils partagés et la conversion de la lumière en
couleurs. La même formule est dans `components/home/stage/shaders.js` : changer
l'une sans l'autre décale les teintes entre ce qui est cuit et ce qui est
éclairé en direct.

Les reflets du plateau sont cuits depuis la caméra. Si le premier cadrage de
`components/home/stage/track.js` change beaucoup, refaire `bake_welcome.py`.

## Les papiers et les photos

`papers/` contient les faces des modèles de la galerie, capturées depuis le
moteur d'impression, leur calque de dorure (`*.foil.webp`, noir sur blanc), et
six photos Unsplash déjà utilisées par les modèles. Les places et les tailles
sont dans `components/home/stage/atlas.js`.

```bash
node design/3d/atlas.mjs
```

## Les images fixes

Elles tiennent la place de la 3D pendant son chargement et la remplacent sur
les appareils modestes. À refaire dès qu'une scène, un cadrage ou une texture
change, avec le site lancé en développement :

```bash
node design/3d/stills.mjs http://localhost:3000
```

Le script photographie les huit scènes, debout et couchées, et mesure la place
du prénom sur l'enveloppe (`lib/home/envelope-name.js`).

## Budgets

| | Limite |
| --- | --- |
| Première scène (modèle et lumière) | 500 Ko |
| Toute la salle | 1,5 Mo |
| Appels de dessin | 60 |
| Triangles | 150 000 |

# Les invitations immersives

« Ebale », la descente du fleuve, est la première. Son code est à trois
endroits :

| Où | Quoi |
| --- | --- |
| `prisma/templates/ebale` | la page elle-même (textes, photos, couleurs, RSVP). C'est ce que la base enregistre, dans `templates.config` |
| `design/immersive/ebale` | la scène Three.js, compilée dans `public/immersive/ebale/v1/scene.js` |
| `design/3d/ebale` | les modèles Blender, compressés dans `public/immersive/ebale/v1` |

La page trouve ses fichiers avec `{{ASSETS_URL}}/immersive/ebale/v1/`. Le jeton
est vide dans le navigateur et vaut l'adresse du site dans le PDF.

**Un dossier publié ne change plus.** Les fichiers de `/immersive` restent un an
dans le cache des téléphones (`next.config.mjs`) et des invitations déjà
envoyées s'en servent. Une évolution va dans `v2`, avec le modèle qui pointe
dessus ; `v1` reste en ligne.

## Refaire la scène

```bash
"$BLENDER" $RUN design/3d/ebale/plants.py -- 96 1.0   # végétation, photographiée une fois
"$BLENDER" $RUN design/3d/ebale/models.py             # pirogues, pontons, pavillon
python design/3d/ebale/pack.py                        # range les plantes et les flammes (numpy, pillow)
node design/3d/optimize.mjs --immersive=ebale         # compresse les modèles
node design/immersive/build.mjs ebale                 # compile la scène
node design/immersive/stills.mjs ebale                # images fixes, à refaire en dernier
```

`build.mjs` et `stills.mjs` prennent la version en second : `… ebale v2`.

La scène lit la page : noms, photo du couple, nombre d'étapes, couleurs. Changer
un texte ou une couleur ne demande donc aucune compilation.

## Trois niveaux

`script.js` choisit : la 3D, les images fixes (2G et 3G, économie de données, peu
de mémoire, pas de WebGL 2, erreur de chargement), ou les images sans mouvement
si l'appareil le demande. L'invitation doit rester complète dans les trois.

## Budgets d'une invitation

Composer et vérifier d'abord à 390 × 844.

| | Limite | Ebale |
| --- | --- | --- |
| Code compressé | 260 Ko | 160 Ko |
| Modèles et textures | 650 Ko | 625 Ko |
| Une image fixe | 35 Ko | 15 à 34 Ko |
| Appels de dessin, reflet compris | 60 | 13 à 23 |
| Triangles, reflet compris | 100 000 | 55 000 à 96 000 |
