/**
 * Droits de l'équipe, en un seul endroit. La page Admin › Permissions les
 * affiche et les règle, chaque action du serveur vérifie le sien
 * (`session.permissions`, voir app/actions/auth.js), et les écrans ne
 * montrent que ce qui est permis.
 *
 *   `editor`     ce que peut un éditeur tant que l'administrateur n'a rien
 *                changé. Seuls ses changements sont en base (RolePermission) :
 *                un droit ajouté ici s'applique sans migration ;
 *   `adminOnly`  jamais confié à un éditeur, qui pourrait sinon se donner tous
 *                les autres.
 *
 * L'administrateur a toujours tous les droits. Les textes de chaque droit sont
 * dans `portal.admin.permissions.items` (locales/).
 *
 * Module pur, lu par le serveur et par le navigateur.
 */
export const PERMISSION_GROUPS = [
  {
    key: "events",
    permissions: [
      { key: "event.create", editor: true },
      { key: "event.edit", editor: true },
      { key: "event.design", editor: true },
      { key: "event.delete", editor: false },
    ],
  },
  {
    key: "guests",
    permissions: [
      { key: "guest.edit", editor: true },
      { key: "guest.delete", editor: true },
      { key: "guest.send", editor: true },
      { key: "guest.link", editor: true },
      { key: "guest.export", editor: true },
    ],
  },
  {
    key: "day",
    permissions: [
      { key: "checkin.manage", editor: true },
      { key: "memories.manage", editor: true },
    ],
  },
  {
    key: "follow",
    permissions: [
      { key: "stats.view", editor: true },
      { key: "stationery.files", editor: false },
    ],
  },
  {
    key: "admin",
    permissions: [
      { key: "template.manage", editor: false },
      { key: "pricing.manage", editor: false },
      { key: "contact.manage", editor: false },
      { key: "campaign.send", editor: false },
      { key: "team.manage", editor: false, adminOnly: true },
    ],
  },
];

const PERMISSIONS = PERMISSION_GROUPS.flatMap((group) => group.permissions);

/** Droits qui ouvrent au moins une page de l'administration (/admin). */
export const ADMIN_AREA = ["team.manage", "contact.manage", "campaign.send", "pricing.manage"];

/** Seuls les droits des éditeurs se règlent, `adminOnly` mis à part. */
export function isConfigurable(role, permission) {
  return (
    role === "editor" &&
    PERMISSIONS.some(({ key, adminOnly }) => key === permission && !adminOnly)
  );
}

/**
 * Tous les droits d'un rôle, sous la forme { "event.edit": true, … }. Un rôle
 * inconnu, ou l'absence de compte, n'en a aucun.
 *
 * @param {string | null | undefined} role
 * @param {Array<{ permission: string, allowed: boolean }>} [changes]  réglages
 *   de l'administrateur, qui l'emportent sur ceux d'origine
 */
export function permissionsFor(role, changes = []) {
  const changed = new Map(
    changes
      .filter(({ permission }) => isConfigurable(role, permission))
      .map(({ permission, allowed }) => [permission, allowed]),
  );
  return Object.fromEntries(
    PERMISSIONS.map(({ key, editor }) => [
      key,
      role === "admin" || (role === "editor" && (changed.get(key) ?? editor)),
    ]),
  );
}
