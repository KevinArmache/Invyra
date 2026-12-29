const STEPS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * À poser en `onKeyDown` sur un groupe de boutons radio ou d'onglets : Tab
 * atteint l'élément retenu, les flèches passent au voisin et le choisissent.
 * L'élément retenu porte `tabIndex` 0, les autres -1.
 */
export function moveWithArrows(event) {
  const step = STEPS[event.key];
  const role = event.target.getAttribute("role");
  if (!step || !role) return;
  const items = [...event.currentTarget.querySelectorAll(`[role=${role}]`)].filter(
    (item) => item.offsetParent !== null,
  );
  const next = items.at((items.indexOf(event.target) + step) % items.length);
  if (!next) return;
  event.preventDefault();
  next.focus();
  next.click();
}
