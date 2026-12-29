# Invyra

Plateforme de création et d'envoi d'invitations d'événement. L'équipe choisit
un modèle de la galerie, le personnalise sans code (textes, photos, couleurs,
écran d'ouverture, musique), l'envoie par e-mail ou WhatsApp, au nom de chaque
invité ou par un lien unique, et suit les ouvertures et les réponses. L'invité
qui confirme reçoit un billet à QR code, scanné à l'entrée le jour J ; il
retrouve l'itinéraire sur une carte et laisse ses photos, ses vidéos et un mot
dans le livre d'or. Les modèles eux-mêmes sont écrits en HTML, CSS et
JavaScript par les administrateurs.

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-61dafb?logo=react)](https://react.dev/)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?logo=prisma)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-38B2AC?logo=tailwind-css)](https://tailwindcss.com/)
[![Better Auth](https://img.shields.io/badge/Better_Auth-1.7-black)](https://better-auth.com/)

---

## Fonctionnalités

**Site public**

- Accueil (`/`) : la soirée d'un mariage racontée au fil du défilement, en 3D
  ou en images fixes selon l'appareil. Le carton-réponse y calcule le prix et
  prépare la demande, qui part sur WhatsApp.
- Trois catalogues sur le même patron : invitations en ligne (`/templates`),
  invitations papier (`/stationery`) et cartes de visite (`/business-cards`),
  avec une page par modèle publié. Toutes ouvertes sans compte.
- Une carte de visite se remplit en ligne (textes, logo, photo) et se commande
  sur WhatsApp ; une invitation papier se feuillette et son bon à tirer se
  télécharge.
- Aucune inscription : les accès sont créés par l'administrateur.

**Équipe** (`/dashboard`) : l'administrateur et les éditeurs, sur tous les
événements de la plateforme

- Accueil : le prochain événement, ce qui reste à faire, l'activité récente et
  les chiffres de l'ensemble (droit « Voir les statistiques »).
- Événements : une seule liste, en cartes ou en tableau, avec recherche et
  filtre par état. La création se fait en deux temps, l'événement puis son
  invitation.
- Fiche d'un événement, un onglet par sujet (`?tab=…`) : résumé, invités,
  jour J, souvenirs, papier.
- Invités, de deux façons qui ne se mélangent pas : une liste (un par un ou en
  CSV, `nom,e-mail,téléphone,places`), ou un lien unique où chacun s'inscrit,
  jusqu'à la limite fixée.
- Envoi par e-mail, individuel ou groupé, ou par WhatsApp ; suivi des
  ouvertures et des réponses ; export PDF de la liste, ou lien de lecture
  seule (`/guest-list/[token]`) pour le protocole et la famille.
- Galerie de modèles classés par occasion, personnalisation sans code.

**Invité** (`/invite/[token]`, sans compte)

- Invitation animée, avec écran d'ouverture et musique, téléchargeable en PDF.
- Réponse (présent, absent, peut-être), nombre de personnes, régime
  alimentaire, mot pour les hôtes.
- Billet d'entrée : page avec QR code, PDF, et e-mail envoyé à la
  confirmation.
- Itinéraire : carte des étapes et liens vers Google Maps, Waze ou Plans.
- Souvenirs : livre d'or, photos et vidéos partagées avec les autres invités.

**Jour J** (`/check-in/[token]`)

- Lien secret confié à l'équipe d'accueil, qui n'a pas besoin de compte.
- Lecture du QR code à la caméra, saisie du code à la main ou recherche par
  nom.
- Compteurs d'arrivées, correction du nombre de personnes, annulation d'une
  arrivée.

**Administration** (`/admin`), fermée aux éditeurs sauf droit confié

- *Équipe* : création des accès (mot de passe généré ou lien d'activation),
  rôles, suspension, suppression. Supprimer un compte garde ses événements.
  L'onglet *Permissions* réunit tous les droits ; ceux des éditeurs s'ouvrent
  ou se ferment d'un clic. Au départ, un éditeur gère un événement de bout en
  bout mais ne peut pas le supprimer.
- *Contacts* : e-mail et téléphone de chaque invité, avec l'événement où ils
  ont été obtenus ; recherche, export CSV, suppression d'une fiche. L'onglet
  *E-mails d'annonce* écrit à l'équipe, à une personne, ou aux contacts des
  invités choisis selon leur origine. Chaque type d'e-mail (remerciement,
  nouveau modèle, nouveauté, maintenance, vœux) a son texte déjà écrit
  (`READY_EMAILS`, `lib/email/campaign.js`).
- *Tarifs* : le prix d'une invitation en ligne, celui d'une invitation papier
  avec sa commande minimum, et celui de chaque quantité de cartes de visite. Le
  site affiche aussitôt ce qui est enregistré ; un prix laissé vide devient
  « Sur devis ».
- Les modèles se créent et se modifient, en code, depuis *Modèles*.

---

## Démarrer

```bash
pnpm install              # génère aussi le client Prisma (postinstall)
cp .env.example .env      # puis remplissez les valeurs
npx prisma db push        # crée le schéma sur une base vide
node --env-file=.env prisma/scripts/create-admin.mjs vous@exemple.com "Votre nom"
pnpm dev                  # http://localhost:3000
```

`create-admin.mjs` crée le premier compte et affiche son mot de passe ; les
suivants se créent depuis *Équipe*. Il rend aussi son accès à un
administrateur seul qui a perdu son mot de passe.

Sur une base existante, n'utilisez pas `db push` : appliquez les migrations
de `prisma/migrations-sql/` (voir [Base de données](#base-de-données)).

### Variables d'environnement

| Variable | Rôle |
|---|---|
| `DATABASE_URL` | Chaîne de connexion PostgreSQL (NeonDB) |
| `BETTER_AUTH_SECRET` | Clé de signature des sessions, 32 caractères ou plus (`openssl rand -base64 32`) |
| `NEXT_PUBLIC_APP_URL` | URL publique, utilisée pour les liens d'invitation, le sitemap et l'Open Graph |
| `SMTP_HOST` `SMTP_PORT` `SMTP_USER` `SMTP_PASS` | Envoi des e-mails (Nodemailer) ; port 465 en SSL, 587 en STARTTLS |
| `BLOB_READ_WRITE_TOKEN` | Store Vercel Blob **public** pour les photos, la musique et les souvenirs. Sans lui, seul le collage d'un lien d'image fonctionne |
| `CRON_SECRET` | Facultatif. Protège la tâche planifiée `/api/cron/keepalive` |
| `CHROME_EXECUTABLE_PATH` | Facultatif, en local. Chrome ou Edge qui imprime les PDF, s'il n'est pas à son emplacement habituel |

⚠️ Avec un `.env` qui porte les accès de production, tout ce que vous lancez en
local écrit dans les données réelles et envoie de vrais e-mails. Pour essayer
sans risque, remplacez au moins `DATABASE_URL` et `SMTP_*`.

Sur Vercel, si `NEXT_PUBLIC_APP_URL` est absente, l'URL publique retombe sur
`VERCEL_PROJECT_PRODUCTION_URL` côté serveur (`lib/site.js`).

---

## Architecture

### Rendu

Les pages sont des **Server Components** : elles appellent directement la
couche `app/actions/*` et arrivent peuplées. Les composants clients sont
réduits à ce qui a besoin d'état (formulaires, dialogues, onglets) et
reçoivent leurs données en propriétés.

Concrètement, une page ne va pas chercher ses données dans un `useEffect`. Si
vous ajoutez un écran, chargez ses données dans le composant serveur et passez
le résultat à un enfant client.

Une server action qui refuse (adresse déjà prise, limite trop basse…) ne lève
pas une erreur : en production, Next en masque le message. Elle renvoie un code
(`refusable` et `Refusal`, `lib/refusal.js`), traduit à l'écran par
`useAction` (`hooks/useAction.js`) depuis les textes `errors.*`.

Une panne (la base ne répond pas, le réseau coupe) ne se fait jamais passer
pour autre chose :

- Une lecture renvoie `null` pour ce qui n'existe pas et laisse remonter le
  reste, jusqu'à l'écran d'erreur (`error.jsx` dans `app/`, `app/dashboard/` et
  `app/admin/`) dont le bouton redemande la page au serveur.
- Les pages de l'invité disent que le lien est bon (`Unavailable`) ; les
  catalogues, que les modèles n'ont pas pu s'afficher. Ils restent indexés.
- Un champ ne se vide qu'après une réussite, et une recherche distingue
  « aucun résultat » de « pas de réponse ».
- Une action passée à `useActionState` attrape elle-même la coupure du réseau
  (voir `JoinExperience`), sans quoi React remplacerait toute la page.
- `Input` et `Textarea` reprennent ce qui a été écrit avant l'arrivée du
  JavaScript (`hooks/useEarlyTyping.js`) ; un champ écrit à la main doit le
  faire aussi.
- Sans réseau, `router.refresh()` remplace la page par l'écran d'erreur du
  navigateur : un rafraîchissement automatique vérifie d'abord que le site
  répond (voir `components/guests/SharedGuestList.jsx`).

⚠️ Ne revenez pas à une version de Next antérieure à la 16.2 : sur un téléphone
lent, React pouvait y perdre sa place pendant que la page arrivait, puis la
redessiner en entier (erreur d'hydratation #418). Les correctifs de sécurité
sortent d'ailleurs pour les versions récentes seulement : suivez-les.

### Authentification

Gérée par [better-auth](https://better-auth.com) (`lib/auth/server.js`).

- **Deux rôles** (`User.role`) : `admin`, et `editor` en dessous. Toute autre
  valeur, dont `user` (celle que la base donne par défaut), n'ouvre rien.
- **Permissions** : la liste des droits et ce qu'un éditeur peut faire au
  départ sont dans `lib/auth/permissions.js`. L'administrateur a toujours tous
  les droits ; il règle ceux des éditeurs depuis *Équipe › Permissions*, et
  seuls ces changements sont en base (table `role_permissions`), relus à chaque
  requête. La gestion de l'équipe ne se confie pas. Pour ajouter un droit :
  une ligne dans ce fichier, ses textes dans
  `portal.admin.permissions.items`, puis sa vérification dans l'action. Le menu
  (`components/shell/navigation.js`) ne montre que les pages permises.
- **Pas d'inscription** : `disableSignUp` ferme aussi l'API publique. L'admin
  crée l'accès (`createAccess`, `app/actions/admin.js`) et le transmet par un
  mot de passe généré, montré une seule fois, ou par un lien
  `/activate/<jeton>` valable 7 jours et utilisable une fois, enregistré haché
  (`lib/auth/access.js`). Le même geste sert pour un mot de passe oublié.
- Sessions en base, table `sessions`. better-auth en garde une copie 5 minutes
  dans un cookie : `getActiveUser` (`lib/auth/session.js`) relit donc la
  session et le compte, une fois par requête. Une suspension, un changement de
  rôle ou un nouveau mot de passe agissent aussitôt.
- Les mots de passe sont hachés en **bcrypt** et non en scrypt : le hasher par
  défaut de better-auth est surchargé pour que les comptes créés avant la
  bascule restent valides.
- `app/actions/auth.js` expose `getSession()` sous la forme historique
  `{ userId, email, name, role, permissions }`, ce qui permet au reste des
  actions de ne rien savoir de better-auth.
- `proxy.js` (le middleware de Next 16) ne vérifie que la **présence** du
  cookie. L'autorisation réelle (rôle, droits, suspension) est faite côté
  serveur par `requireAuth`, `requirePermission`, `requireAdmin` et
  `canAccessEvent(eventId, permission)`, seule règle d'accès aux événements.
  Les écrans cachent les boutons interdits, ce qui ne remplace pas ce contrôle.
- Chaque page de `/dashboard` appelle `requireAuth` elle-même : le layout
  n'est pas rejoué quand on passe d'une page à l'autre.

#### Migration depuis l'authentification JWT

Les comptes existants ont leur hash bcrypt dans `users.password`, exposé en
`legacyPassword`. better-auth l'attend dans `accounts.password`.

La bascule se fait automatiquement à la première connexion de chaque
utilisateur. Pour tout migrer d'un coup :

```bash
node --env-file=.env prisma/scripts/migrate-passwords.mjs --dry   # aperçu
node --env-file=.env prisma/scripts/migrate-passwords.mjs         # application
```

Une fois tous les comptes migrés, `legacyPassword` peut être retiré du schéma.

### Internationalisation

Français et anglais, dictionnaires dans `locales/`. Les deux fichiers ont
exactement les mêmes clés.

La langue vient du cookie `invyra_locale`, sinon de celle du navigateur,
résolue **sur le serveur** (`lib/i18n/server.js`) : le HTML part déjà traduit
et `<html lang>` est correct.

- Composant serveur : `const { t, locale } = await getTranslations()`
- Composant client : `const { t, locale } = useTranslation()`

Le navigateur ne reçoit pas tout le dictionnaire. Le layout racine envoie
`BASE_TEXTS` (`common`, `errors`, `share`) ; chaque partie du site ajoute les
siens avec `<Texts names={["portal"]}>` (`components/common/Texts.jsx`). Une
clé qui s'affiche telle quelle à l'écran manque à cette liste, ou n'existe pas.

Les textes s'écrivent comme au clavier, avec `'` et des espaces ordinaires :
l'apostrophe courbe et les espaces insécables du français sont posées au
chargement (`lib/i18n/typography.js`), pour le site, les PDF et les e-mails.
Des faits courts à la suite (« Mariage · 12 mai ») s'assemblent avec `dotted`,
du même fichier ; une quantité s'écrit avec `formatCount`
(`lib/i18n/config.js`), un prix avec `formatUsd` (`lib/pricing/prices.js`).

Les jours et les heures passent tous par `lib/invitation/dates.js`. Un jour
d'événement est enregistré à minuit UTC et se lit en UTC ; un instant (réponse,
arrivée, envoi) se lit à l'heure de Kinshasa sur le serveur
(`BUSINESS_TIME_ZONE`, `lib/site.js`) et à celle de l'appareil dans le
navigateur.

### SEO

- Chaque page déclare ses métadonnées (`generateMetadata`) ; les pages
  publiques passent par `pageMetadata` (`lib/seo.js`) : titre, description,
  adresse canonique, Open Graph.
- L'image de partage vient de `public/share/` : une par catalogue et une pour
  le reste du site (`shareImage`). La page d'un modèle en ligne montre sa
  photo.
- Les données structurées (organisation, questions fréquentes, collections,
  produits, fil d'Ariane) sont écrites par `components/site/JsonLd.jsx`.
- `app/sitemap.js` liste l'accueil, les catalogues ouverts, les modèles publiés
  et la connexion. `/register` redirige définitivement vers `/login`.
- `app/robots.js` exclut l'espace connecté, l'API, l'accueil des invités et les
  listes partagées.
- Les pages d'invitation (`/invite/…`) portent `noindex` mais restent
  ouvertes aux robots : certains réseaux lisent `robots.txt` pour construire
  l'aperçu d'un lien partagé.
- Un catalogue se filtre par occasion (`?category=…`) ; vide, il passe en
  `noindex`.

### Page d'accueil

Huit scènes, de l'enveloppe au lotus de bougies (`components/home/`). Tout le
texte est rendu par le serveur et se lit sans la 3D ; une image fixe de la même
scène tient sa place jusqu'à ce que la salle soit prête.

- `lib/home/story.js` : le déroulé et les chiffres de la soirée, lus par la
  page et par la salle.
- `lib/home/level.js` : trois niveaux, choisis avant le premier affichage
  d'après l'appareil et la connexion. `full` montre la salle en 3D, `light` les
  images fixes sans télécharger de code 3D, `calm` les images sans mouvement.
- `components/home/stage/` : la salle (Three.js, React Three Fiber, GSAP
  ScrollTrigger), importée seulement au niveau `full`. Chaque objet est un
  module `createX()` qui renvoie `{ object, update }` ; aucun rendu React
  pendant le défilement. En développement, `window.invyraStage` donne accès à
  la scène.
- Les modèles 3D, leur lumière précalculée et les images fixes se refont avec
  les scripts de `design/3d/` (voir [design/README.md](design/README.md)).

### Rendu des invitations

`components/invitation/InvitationPreview.jsx` exécute du code écrit par
l'utilisateur dans une **iframe en bac à sable**.

⚠️ `allow-same-origin` est délibérément absent de l'attribut `sandbox`. Combiné
à `allow-scripts`, il annulerait l'isolation : le modèle obtiendrait l'origine
de la page hôte et pourrait en lire les cookies. Ne l'ajoutez pas.

Conséquence : l'`origin` des messages venant de l'iframe vaut `"null"` et ne
peut pas authentifier l'émetteur. Le parent compare `event.source` à la
`contentWindow` de son iframe (voir `InvitationExperience`).

Une invitation n'est montrée qu'une fois dessinée : elle signale que son
document et ses polices sont prêts (`INVITATION_READY`), sans attendre les
photos. Jusque-là, la page de l'invité garde la couleur du modèle, l'accueil sa
carte ivoire (`hooks/useInvitationReady.js`), et un aperçu le lotus d'attente
(`.preview-wait`) sur la couleur de son cadre.

### Espace invité

Tout passe par le jeton de l'invitation (`Guest.invitationToken`), sans
compte :

| Route | Contenu |
|---|---|
| `/invite/[token]` | L'invitation, et par-dessus le panneau de réponse (`RsvpDetailsSheet`) et les pages de l'invité (`GuestDock`) |
| `/invite/[token]/pdf` | L'invitation en PDF, fidèle à son modèle |
| `/invite/[token]/ticket` | Billet d'entrée : QR code, code lisible, informations pratiques |
| `/invite/[token]/ticket/pdf` | Le même billet en PDF |
| `/invite/[token]/directions` | Itinéraire sur une carte |
| `/invite/[token]/memories` | Livre d'or, photos et vidéos |

- Seule la première page compte comme une ouverture de l'invitation.
- Les pages secondaires partagent une même enveloppe, avec la photo du modèle
  (`templateLook`, `lib/templates/look.js`).
- `GuestDock` n'apparaît qu'une fois l'écran d'ouverture passé : l'iframe
  envoie `{ type: "INVITATION_OPENED" }` au parent. Ses liens dépendent de
  l'état de l'invité (billet si confirmé, itinéraire si l'événement a un
  lieu, souvenirs si l'hôte les a ouverts : `lib/invitation/guest-space.js`).
- Avec le lien unique, l'invité s'inscrit sur `/join/[slug]` et arrive sur son
  invitation personnelle, comme les autres.
- Le panneau de réponse vit hors de l'iframe : il fonctionne avec tous les
  modèles, sans qu'ils aient à le prévoir.

### Billets et accueil le jour J

Le billet est porté par `Guest.ticketCode`, **distinct** du jeton
d'invitation : le billet se montre à l'entrée, le jeton permet de modifier sa
réponse. Le QR code ne contient que ce code, sans adresse ni nom.

- Code de 12 caractères sur un alphabet sans caractères ambigus (ni 0, O, 1,
  I, L), affiché par groupes de quatre (`7K3M-Q9PX-2HTA`) pour pouvoir le
  taper à la main (`lib/tickets.js`).
- Créé à la première confirmation ; l'e-mail du billet part alors dans
  `after()`, avec le QR code en pièce jointe en ligne (`cid:`) pour ne pas
  être bloqué comme une image distante.
- QR codes générés côté serveur (`lib/qr.js`) : modules sombres sur fond
  blanc quel que soit le thème, correction d'erreur « M ».
- `Guest.seats` : places réservées par l'hôte (de 1 à 20).
  `Guest.attendingCount` : personnes annoncées par l'invité. On ne compte
  qu'avec `lib/guests/people.js` : la réponse de l'invité, sinon ses places.

L'accueil (`app/actions/checkin.js`, `components/checkin/CheckInStation.jsx`) :

- L'équipe crée le lien `/check-in/<jeton>` (`Event.checkInToken`) depuis
  l'onglet *Jour J* de l'événement. Le régénérer coupe l'ancien
  aussitôt, même sur une page déjà ouverte : chaque action relit l'événement
  à partir du jeton.
- Le scan renvoie `ok`, `already` (déjà entré), `not_confirmed` (billet
  valide sans confirmation, l'agent décide) ou `unknown`. L'écran de résultat
  occupe tout l'écran, avec un son et une vibration.
- L'arrivée est enregistrée avec la condition `checkedInAt: null` vérifiée
  par la base : deux agents qui scannent le même billet en même temps ne la
  comptent qu'une fois.
- Le réseau est souvent faible à la porte : le code tapé reste dans le champ
  tant qu'il n'est pas passé, et un billet tenu devant la caméra est relu
  toutes les deux secondes jusqu'à la réponse.
- `qr-scanner` n'est chargé qu'à l'ouverture de la caméra.

### Répertoire des contacts

L'e-mail et le téléphone de chaque invité, ajouté par l'hôte, importé en CSV
ou inscrit par le lien unique, sont copiés dans la table `contacts`
(`recordContact`, `lib/guests/contacts.js`), dans la même transaction que
l'invité. Tout nouveau code qui crée un invité ou change ses coordonnées doit
l'appeler aussi.

- Une fiche survit à la suppression de l'invité, de l'événement et du compte
  de l'hôte. Elle garde l'événement où le contact a été obtenu
  (`eventId`, plus son titre et sa date copiés).
- Une fiche par couple e-mail et numéro ; un numéro est comparé sur ses neuf
  derniers chiffres. Une coordonnée n'est jamais écrasée par une autre.
- Un admin peut leur écrire depuis *Contacts › E-mails d'annonce*, selon l'événement et la
  façon dont ils ont été obtenus (`lib/email/contact-audience.js`). Une adresse
  ne reçoit un envoi qu'une fois. Le formulaire du lien unique l'annonce
  (`join.privacy`), et le pied de chaque e-mail nomme l'événement d'origine.
- Le désabonnement se fait par adresse (table `email_optouts`,
  `lib/email/subscription.js`) : il tient même si la fiche est supprimée puis
  recréée, et vaut aussi pour le compte Invyra de même adresse.

### Itinéraire et cartes

Les étapes d'un événement (cérémonie, réception…) sont stockées dans
`Event.itinerary` (JSONB), dix au plus. Forme, validation et liens de
navigation dans `lib/itinerary.js` :

```js
{ id, title, time, place, address, lat, lng }   // lat/lng null si saisie à la main
```

- `Event.location` reste rempli avec le lieu de la première étape
  (`deriveLocation`) : les e-mails, les PDF, les modèles et les listes le
  lisent toujours. Un événement créé avant l'itinéraire n'a que ce texte, que
  `stopsOf` transforme en étape.
- Carte **Leaflet** sur tuiles OpenStreetMap (attribution obligatoire et
  visible), chargée seulement dans le navigateur (`ItineraryMap`,
  `ssr: false`). Le style de la carte est dans `app/globals.css`, sous
  `.itinerary-map`.
- Recherche de lieux et adresse d'un point touché avec **Photon** (komoot),
  gratuit et sans clé (`lib/geocoding.js`). Appelé depuis le navigateur de
  l'hôte, avec attente après la frappe, annulation et petit cache. Changer de
  service ne touche que ce fichier.
- Le tracé entre les étapes est à vol d'oiseau : le trajet réel est laissé à
  Google Maps, Waze ou Plans, avec un lien par étape.

### Souvenirs

Livre d'or (`guestbook_messages`) et photos et vidéos des invités
(`event_photos`, `kind` = `"photo"` ou `"video"`), dans
`app/actions/memories.js`.

- Seuls les invités écrivent, chacun ne supprime que ce qu'il a publié, et
  tous les invités voient tout sauf ce que l'hôte a masqué.
- L'équipe masque, supprime, et ouvre ou ferme le livre d'or et le partage
  (`Event.guestbookEnabled`, `Event.photosEnabled`).
- Limites par invité dans `lib/site.js` : 30 médias dont 5 vidéos au plus,
  20 messages.
- Supprimer un message ou un média le retire aussi de Vercel Blob (fichier et
  aperçu). Supprimer un événement ou un invité supprime ses lignes en
  cascade, mais ses fichiers restent dans le store.

### Fichiers (Vercel Blob)

Les fichiers partent **directement du navigateur** vers Vercel Blob :
`app/api/upload/route.js` ne fait que délivrer un jeton d'upload signé après
avoir vérifié l'émetteur (le corps des fonctions Vercel est limité à 4,5 Mo).

| Dossier | Émetteur | Types | Poids max |
|---|---|---|---|
| `invitations/audio/` | Équipe connectée | Audio | 15 Mo |
| `invitations/` | Équipe connectée | Images | 5 Mo |
| `memories/<eventId>/` | Invité (jeton dans `clientPayload`), partage ouvert, limite non atteinte | Images | 5 Mo |
| `memories/<eventId>/videos/` | Idem | MP4, MOV, WebM | 50 Mo |
| `memories/<eventId>/posters/` | Idem | JPEG (aperçu d'une vidéo) | 1 Mo |

- Les photos sont préparées dans le navigateur avant l'envoi
  (`lib/media/prepare-image.js`) : grand côté ramené à 2000 px, ré-encodage
  en JPEG (lu partout, Outlook compris), orientation EXIF appliquée. Un GIF
  n'est jamais retouché.
- Les vidéos partent telles quelles ; le navigateur en tire une image
  d'aperçu quand il le peut (`lib/media/prepare-video.js`). Une vidéo HEVC
  d'iPhone dans Chrome ou Firefox s'envoie sans aperçu.
- Les règles (types, poids, emplacements) sont dans `lib/media/memories.js`,
  partagé entre le client et le serveur.

### E-mails

Tous les e-mails passent par `lib/email/transport.js` : `sendMail` pour un
e-mail isolé, `withMailSession` pour un envoi en nombre. La session garde une
seule connexion : Gmail bloque un compte qui s'identifie trop souvent
(« 454 4.7.0 Too many login attempts »). Quand le serveur refuse tout envoi
(`blockingMailError`), la série s'arrête sans mettre les destinataires en
échec, et reprend plus tard là où elle en était.

⚠️ Ce module n'est volontairement **pas** `"use server"` : ses exports
deviendraient des points d'entrée appelables depuis le navigateur, et
n'importe qui pourrait envoyer des e-mails au nom d'Invyra. Ne l'importez
que depuis du code serveur.

| Fichier | E-mail |
|---|---|
| `invitation-email.js` | Invitation, avec le programme et le lien vers la carte |
| `ticket-email.js` | Billet d'entrée, envoyé à la confirmation |
| `access-email.js` | Lien d'activation d'un accès de l'équipe, jamais de mot de passe |
| `announcement-email.js` | E-mail d'annonce, avec son lien de désabonnement |
| `event-details.js` | Quand et où, communs à l'invitation et au billet |
| `layout.js` | Socle commun : en-tête Invyra, feuille blanche, tableaux, styles en ligne, bouton compatible Outlook |

Les clients mail ne comprennent pas les variables CSS : les couleurs viennent
de `lib/brand/palette.js`, comme celles des PDF. Gmail et Outlook ne chargent
pas non plus les polices web : les textes utilisent celles de l'appareil, et le
nom d'Invyra est une image de `public/brand` (`node design/email.mjs`). Tout ce
qui vient d'un utilisateur est échappé par l'appelant.

### PDF

Deux moteurs, selon ce qu'il faut imprimer.

- **`@react-pdf/renderer`** (`lib/pdf/*.jsx`) pour nos documents : la liste des
  invités (`/dashboard/events/[id]/guests/pdf`) et le billet
  (`/invite/[token]/ticket/pdf`). Ils portent les polices du site
  (`lib/pdf/fonts/`, versions fixes) et retombent sur les polices standard si
  elles manquent.
- **Chrome sans interface** (`lib/pdf/browser.js`) pour ce qui doit être fidèle
  à un modèle : l'invitation en PDF (`invitation-pdf.js`) et tout le papier
  (`lib/print/render.js`). Sur Vercel, le navigateur vient de
  `@sparticuz/chromium`. Une nouvelle route qui s'en sert s'ajoute à
  `outputFileTracingIncludes` (`next.config.mjs`).

### Papier et cartes de visite

Un modèle a un support (`Template.medium`) : `digital`, `print` (invitation
papier) ou `card` (carte de visite). Les deux derniers se dessinent face par
face, à la taille réelle, en millimètres.

- `lib/print/formats.js` : formats, fond perdu, marges ; `options.js` : papiers
  et finitions ; `config.js` : lecture d'une configuration.
- `lib/print/document.js` écrit une face seule pour les aperçus, ou les
  feuilles imposées : le bon à tirer, en filigrane, ouvert à toute l'équipe et
  sur les pages publiques ; les fichiers de l'imprimeur, avec un calque par
  finition, pour le droit « Télécharger les fichiers pour l'imprimerie ».
- `lib/cards/` : les champs qu'un visiteur remplit sur une carte de visite et
  sa demande WhatsApp.

### Tarifs

Réglés dans *Administration › Tarifs* (droit « Gérer les tarifs »), ils tiennent
sur une ligne de la table `settings` et chaque page les relit. Tant que rien
n'est enregistré, ceux de `DEFAULT_PRICES` s'appliquent.

- `lib/pricing/prices.js` : leur forme, leurs limites, et `readPrices`, qui lit
  de la même façon la saisie, l'envoi du formulaire et la base.
- Un prix vaut `null` quand il est sur devis, ou quand la base ne répond pas :
  la demande WhatsApp pose alors la question, plutôt que de citer un ancien
  prix.
- Un texte cite un tarif par son nom : `{digital_price}`, `{print_price}`,
  `{print_min}`, `{card_price}`, `{card_quantity}`. Donnez-lui une phrase à lui,
  car elle n'est pas écrite quand le tarif est inconnu (`fillPrices`,
  `lib/pricing/texts.js`).
- Une page serveur prend `getPricedTranslations()` à la place de
  `getTranslations()` : `t` écrit les tarifs, `prices` les donne aux composants.
  Un composant client appelle `fillPrices(t("…"), prices, locale)`.

### Tâche planifiée

`/api/cron/keepalive`, déclarée dans `vercel.json`, tourne chaque jour à
minuit et fait une lecture légère pour garder la base éveillée. Si
`CRON_SECRET` est défini, l'appel doit porter `Authorization: Bearer <secret>`
(Vercel l'ajoute de lui-même).

### Système de design

« Nuit de réception » : une salle la nuit, des bougies, du papier. Les jetons
sont dans `app/globals.css`, les mêmes couleurs en JavaScript dans
`lib/brand/palette.js` (e-mails, PDF, 3D). Quatre règles :

1. La nuit (`ink-950` à `ink-500`) est la salle : nos pages, nos outils.
2. L'ivoire est le papier : tout ce que l'invité reçoit, et rien d'autre. La
   classe `.paper` retourne les couleurs de ce qu'elle contient.
3. La flamme (`flame`) désigne ce qui est allumé : une action, une sélection,
   une présence. Une seule zone éclairée par écran (`lit`).
4. L'or vieilli (`metal`) se grave en filets, il ne s'écrit pas.

Titres en Imbue, dès 28 px (`display-1` à `display-4`) ; interface en
Commissioner ; Pinyon Script (`script`) pour un prénom, sur un objet adressé à
l'invité ; Geist Mono (`font-mono`) pour les codes. L'interface est sombre
uniquement, le papier est clair.

- **Le lotus** (`lib/brand/lotus.js`) est la marque. Dans l'espace connecté,
  `GuestLotus` le dessine avec un point par invité, allumé s'il vient. Une
  place reste libre : on n'éteint jamais une bougie pour dire « absent ».
- **Réponses** : une seule façon de les nommer et de les montrer
  (`lib/guests/answers.js`, `components/common/Rsvp.jsx`). La couleur ne suffit
  jamais : le mot est toujours écrit.
- **Composants** : primitives dans `components/ui/`, pièces partagées dans
  `components/common/` (champ, choix, tableau, lien à copier, confirmation…),
  structure d'écran dans `components/shell/primitives.jsx` (`PageHeader`,
  `Panel`, `EmptyState`…) et `components/site/` pour les pages publiques. Une
  vérification avant d'en créer un évite un doublon.
- **Logo, icônes et images de partage** : `public/`, écrits par les scripts de
  `design/`. `public/brand/` garde l'ancien logo et ses déclinaisons pour les
  réseaux.

#### Mouvement

Seuls la lumière et le papier bougent, et vite : 200 ms pour un retour, 600 ms
au plus pour une entrée. Rien n'attend une animation pour être lu.

- En CSS (`app/globals.css`) : `animate-arrive`, `animate-appear`,
  `animate-light-up` (cascade par `--i`), `animate-grow-x`, et `data-reveal`,
  qui suit le défilement là où le navigateur le permet.
- GSAP ne sert qu'à l'accueil.
- `prefers-reduced-motion` coupe tout, et la 3D ne se charge pas.

---

## Organisation

Le code suit le parcours de l'application : un dossier par domaine, avec les
mêmes noms que les routes (`events`, `templates`, `memories`, `settings`…).

```
app/                      Routes uniquement (pages, layouts, API) et actions
  actions/                Server actions : logique métier et accès à la base
  templates/  stationery/  business-cards/   Les trois catalogues publics
  dashboard/  admin/      Espace connecté et administration
  login/  activate/[token]/   Connexion, choix du mot de passe
  invite/[token]/         Invitation, billet, itinéraire, souvenirs, PDF
  join/[slug]/            Inscription par le lien unique
  guest-list/[token]/     Liste des invités en lecture seule
  check-in/[token]/       Accueil des invités le jour J
  unsubscribe/            Désabonnement des e-mails d'annonce
  api/                    better-auth, envoi de fichiers, tâche planifiée
  sitemap.js  robots.js  manifest.js
components/
  ui/                     Primitives shadcn/ui (seulement celles utilisées)
  common/                 Partagés partout : lotus, champs, choix, tableaux,
                          liens à copier, confirmation, langue, pagination
  site/                   Enveloppe des pages publiques et de l'invité
  home/                   Les scènes de l'accueil ; stage/ : la salle en 3D
  catalog/                Patron commun des trois catalogues
  stationery/  cards/     Page d'une invitation papier, d'une carte de visite
  shell/                  Coquille de l'espace connecté : menu, onglets,
                          primitives d'écran
  dashboard/  admin/  settings/  auth/
  events/                 Liste, création, modification
    form/                 Champs de l'événement et de l'itinéraire
    detail/               Les onglets de la fiche d'un événement
  templates/              Galerie de l'équipe
  editor/                 Éditeur visuel, éditeur de code, ouverture, musique
  invitation/             Aperçu (iframe), page de l'invité, réponse, billet
  guests/                 Liste partagée
  checkin/                Écran de l'équipe d'accueil (scan, recherche)
  itinerary/              Carte Leaflet, recherche de lieux, vue invité
  memories/               Livre d'or, mur de photos et vidéos, visionneuse
hooks/                    Hooks partagés (useAction, useMediaUpload…)
lib/
  invitation/             Construction de l'invitation que voit l'invité
    document.js           Document HTML complet (point d'entrée du rendu)
    opening.js            Écran d'ouverture standard et ses réglages
    dates.js              Tous les jours et toutes les heures affichés
  templates/              Modèles enregistrés en base
    config.js             Format des modèles
    validation.js         Validation avant écriture, configuration éditable
    visual-edit.js        Édition sans code (textes, images, liens, couleurs)
    look.js               Fond, photo et accent d'un modèle
  print/  cards/          Invitations papier et cartes de visite
  catalog/                Ce que montrent les catalogues publics
  guests/                 Réponses, personnes, import CSV, lien unique,
                          contacts
  events/                 État d'un événement, jours déjà pris, suivi
  auth/                   Configuration better-auth, compte connecté, droits,
                          accès de l'équipe
  email/                  Transport SMTP, socle commun, chaque e-mail
  pdf/                    Liste des invités, billet, Chrome sans interface
  media/                  Règles d'upload, préparation des photos et vidéos
  pricing/                Tarifs : lecture, limites, écriture dans les textes
  home/                   Récit, niveaux d'affichage et montant estimé
  brand/                  Couleurs et lotus en JavaScript
  i18n/                   Langue, textes, typographie
  seo.js  site.js         Métadonnées ; adresse publique, contacts, limites
  refusal.js              Refus attendus d'une server action
  tickets.js  qr.js  itinerary.js  geocoding.js  prisma.js  utils.js
locales/                  Dictionnaires fr / en (mêmes clés)
design/                   Scripts des images : 3D, partage, icônes
prisma/
  schema.prisma
  generated/              Client Prisma généré (ne pas modifier)
  migrations-sql/         Migrations SQL rejouables
  scripts/                Scripts Node ponctuels (migrations, premier
                          administrateur, modèles)
  templates/              Sources des modèles ajoutés par script
public/
  3d/  home/              Modèles et images fixes de l'accueil
  share/                  Images de partage
  brand/                  Ancien logo et visuels des réseaux sociaux
```

### Base de données

`prisma/schema.prisma` décrit le schéma ; le client est généré dans
`prisma/generated/` à l'installation.

Les évolutions de la base de production sont des fichiers SQL **rejouables**
(`IF NOT EXISTS`, reprises ciblées) dans `prisma/migrations-sql/`, à
appliquer dans l'ordre. Chaque fichier passe dans une transaction : tout est
écrit, ou rien.

```bash
node --env-file=.env prisma/scripts/apply-sql.mjs prisma/migrations-sql/008-template-feedback.sql
```

| Fichier | Contenu |
|---|---|
| `001-better-auth.sql` | Passage de l'authentification JWT à better-auth |
| `002-template-category.sql` | Catégorie des modèles |
| `003-event-contact-phone.sql` | Numéro de contact de l'événement |
| `004-guest-ticket-checkin.sql` | Places, code de billet, arrivée, lien d'accueil |
| `005-guestbook-photos.sql` | Livre d'or et photos des invités |
| `006-event-photo-videos.sql` | Vidéos des invités |
| `007-event-itinerary.sql` | Itinéraire de l'événement |
| `008-template-feedback.sql` | J'aime / je n'aime pas sur les modèles (retirés de l'interface, la table reste) |
| `009-email-campaigns.sql` | E-mails d'annonce et consentement des comptes |
| `010-public-link.sql` | Lien unique d'inscription |
| `011-template-medium.sql` | Support d'un modèle : en ligne, papier, carte de visite |
| `012-public-link-limit.sql` | Limite d'inscriptions du lien unique |
| `013-guest-list-link.sql` | Lien de la liste des invités |
| `014-contacts.sql` | Répertoire des contacts invités, à appliquer avant le déploiement |
| `015-contacts-backfill.sql` | Reprise des invités existants, une seule fois, après le déploiement |
| `016-team-accounts.sql` | Comptes d'avant l'équipe : essai suspendu, formule activée en éditeur. Juste après le déploiement, liste des comptes vérifiée |
| `017-contact-emails.sql` | E-mails aux contacts : origine choisie, adresses désabonnées |
| `018-role-permissions.sql` | Droits des éditeurs réglés par l'administrateur, à appliquer avant le déploiement |
| `019-settings.sql` | Réglages du site, dont les tarifs, à appliquer avant le déploiement |

Pour une nouvelle évolution : modifiez `schema.prisma`, écrivez le fichier
SQL suivant en le rendant rejouable, appliquez-le, puis relancez
`npx prisma generate`.

### Modèles d'invitation

Les modèles vivent **en base** (table `templates`) : l'application les lit avec
`getTemplates()` et aucun écran n'est propre à un modèle. Supprimer un modèle
supprime sa ligne, rien d'autre. `prisma/templates/` garde les sources de ceux
qui sont ajoutés par script, dont tous les modèles papier et les cartes de
visite :

```bash
node --env-file=.env prisma/scripts/seed-code-template.mjs prisma/templates/kitenge --dry
```

Ceux des invitations en ligne ont tous le même format, du HTML, du CSS et du
JavaScript :

```js
{ type: "code", html, css, js, opening, openingCode, fonts, music }
```

- **Création** : avec le droit « Gérer les modèles » (l'administrateur seul, au
  départ), depuis *Modèles › Nouveau* (l'éditeur de code démarre avec le code
  de départ, `lib/templates/code-starter.js`) ou en dupliquant un modèle
  existant.
- **Modification** : avec le même droit, dans l'éditeur de code.
- **Événements** : choisir un modèle pour un événement en copie la config
  dans une ligne rattachée à l'événement. Personnaliser l'invitation modifie
  cette copie, jamais le modèle d'origine. Sans ce droit, on a l'éditeur visuel, qui
  ne change que les textes, les images, les liens et les couleurs (contrôlé
  côté serveur par `isVisualEdit`).
- **Partage** : un modèle publié (terminé) ou mis en avant a une page
  publique (`/templates/[id]`, `/stationery/[id]` ou `/business-cards/[id]`
  selon son support), ouverte sans compte et listée dans le
  sitemap. Le bouton de partage de cette page en donne le lien ; les autres
  brouillons et les copies d'événement n'en ont jamais (`getPublicTemplate`,
  `lib/catalog/data.js`).
- **Catalogue public** : il montre les modèles qu'un admin y a ajoutés
  (`Template.featured`, l'étoile de la galerie), quel que soit leur
  avancement. Tant qu'il n'y en a aucun, il montre ceux qui sont terminés
  (`getCatalog`).

Ce qu'un modèle peut utiliser (voir `lib/invitation/document.js`) :

- **Jetons**, remplacés par les valeurs de l'événement : `{{GUEST_NAME}}`,
  `{{EVENT_TITLE}}`, `{{EVENT_DATE}}`, `{{TIME}}`, `{{EVENT_LOCATION}}` (ou
  `{{LOCATION}}`, le lieu de la première étape de l'itinéraire),
  `{{DRESS_CODE}}`, `{{EVENT_DESCRIPTION}}`, `{{CUSTOM_MESSAGE}}`,
  `{{CONTACT_PHONE}}`, `{{COUNTDOWN_DATE}}` (pour un compte à rebours) et
  `{{MONOGRAM}}`.
- **Numéro de contact** : s'il est renseigné sur l'événement, il est ajouté
  au pied de chaque invitation, au-dessus de la signature, avec un lien
  `tel:`. Un modèle qui place lui-même `{{CONTACT_PHONE}}` ne le reçoit pas
  une seconde fois.
- **`data-if="DRESS_CODE"`** : l'élément n'est affiché que si l'événement
  renseigne cette valeur. Plusieurs noms : il suffit que l'un soit renseigné.
  `data-if="!TIME"` inverse la condition.
- **`<script data-static>`** dans le HTML : script qui tourne aussi dans les
  vignettes (compte à rebours, mise en page). Les autres scripts n'y tournent
  pas.
- **`data-thumbnail-skip`** : élément absent des vignettes, pour ne pas y
  charger les photos du bas de page.
- **Ouverture** : l'ouverture standard, réglée par `opening`, ou une ouverture
  écrite en code (`openingCode`, avec un élément `[data-opening]`). Avec
  `data-opening-manual`, c'est le modèle qui appelle `window.openInvitation()`.
  Un script peut attendre l'ouverture avec `window.whenOpened(fn)`.
- **Réponse RSVP** : envoyée à la page par `postMessage` ; le code de départ
  montre comment. Le nombre de personnes, le régime et le mot pour les hôtes
  sont demandés ensuite par la plateforme, hors du modèle.
- **Photos importées** : un filet de sécurité de spécificité nulle
  (`:where(img, video)`) les empêche de déborder et les recadre au lieu de
  les déformer. La moindre règle du modèle l'emporte.
- **Signature** : la plateforme ajoute « Développé par Invyra » (lien vers le
  site) dans le dernier `<footer>` du modèle, dont elle prend la police et la
  couleur, avec `--c-accent` et `--c-accent2` pour ses touches de couleur.
  Sans `<footer>`, elle est ajoutée en fin de page. Les vignettes n'en ont
  pas. Un modèle n'a donc pas à écrire sa propre mention.

Les sauvegardes de la table `templates` sont écrites dans `prisma/backups/`
(ignoré par git, elles contiennent des données de production). Pour revenir à
une sauvegarde :

```bash
node --env-file=.env prisma/scripts/restore-templates.mjs prisma/backups/<fichier>.json --dry   # aperçu
node --env-file=.env prisma/scripts/restore-templates.mjs prisma/backups/<fichier>.json
```

### Conventions

- Les accès à la base passent par `app/actions/*`, jamais depuis un composant.
- Chaque action vérifie ses droits elle-même : ne vous fiez pas à l'appelant.
  Côté invité et accueil, le jeton reçu est revérifié à chaque appel.
- En production, le message d'une exception n'atteint pas le navigateur. Un
  refus attendu se renvoie donc sous forme de code (`{ error: "exists" }`),
  que l'écran traduit (voir `app/actions/admin.js`).
- Après une mutation depuis un composant client, appelez `router.refresh()`
  plutôt que de maintenir une copie locale de l'état serveur.
- Pour changer de page juste après une Server Action, passez par
  `useLeaveAfterAction()` : enchaîner `router.push()` et `router.refresh()`
  figerait l'écran (voir `hooks/useLeaveAfterAction.js`).
- Les confirmations destructrices passent par `ConfirmDialog` ou
  `ConfirmButton` (`components/common/`), jamais par `confirm()`.
- Un module partagé entre client et serveur (`lib/tickets.js`,
  `lib/itinerary.js`, `lib/media/memories.js`…) reste pur : pas d'accès à la
  base ni au navigateur. Ce qui est réservé au serveur importe
  `server-only` (`lib/qr.js`).
- Les envois lents (e-mails après une réponse ou une inscription) passent par
  `after()` : la réponse à l'utilisateur ne les attend pas.

---

## Commandes

```bash
pnpm dev      # serveur de développement
pnpm build    # build de production
pnpm start    # démarrage du build
pnpm lint     # ESLint
```
