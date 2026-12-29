# Images d'Invyra

Ce que le site affiche sans le dessiner lui-même se refait d'ici. Les scripts
se lancent depuis la racine du projet.

| Script | Ce qu'il écrit |
| --- | --- |
| `node design/icons.mjs` | `public/favicon.ico`, `icon.svg`, `apple-icon.png`, `icon-192.png`, `icon-512.png`, depuis le lotus de `lib/brand/lotus.js` |
| `node design/email.mjs` | `public/brand/email-letterhead.jpg` et `email-logo.png`, l'en-tête des e-mails |
| `node design/share.mjs http://localhost:3000` | `public/share/*.jpg` (aperçu des liens) et `public/logo.png`, photographiés dans la salle de l'accueil |
| `node design/3d/stills.mjs http://localhost:3000` | `public/home/*.webp`, les images fixes de l'accueil |

Les deux derniers demandent le site en développement (`pnpm dev`). Les trois
derniers demandent Chrome, cherché à son emplacement habituel sous Windows ou dans
`CHROME_EXECUTABLE_PATH`.

La salle en 3D a sa propre notice : [3d/README.md](3d/README.md).

## Polices des PDF

`lib/pdf/fonts` contient des versions fixes des polices du site : un PDF
n'accepte pas les polices variables de Google Fonts. Elles se refont avec
[fontTools](https://github.com/fonttools/fonttools) :

```bash
fonttools varLib.instancer "Imbue[opsz,wght].ttf" opsz=44 wght=320 -o Imbue-Light.ttf
fonttools varLib.instancer "Commissioner[FLAR,VOLM,slnt,wght].ttf" wght=400 slnt=0 FLAR=0 VOLM=0 -o Commissioner-Regular.ttf
fonttools varLib.instancer "Commissioner[FLAR,VOLM,slnt,wght].ttf" wght=600 slnt=0 FLAR=0 VOLM=0 -o Commissioner-SemiBold.ttf
fonttools varLib.instancer "GeistMono[wght].ttf" wght=500 -o GeistMono-Medium.ttf
```
