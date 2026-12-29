/**
 * À poser en `ref` sur une rangée de filtres ou d'onglets qui défile sur
 * téléphone : à l'ouverture de la page, elle montre le choix retenu au lieu
 * de le laisser hors de l'écran.
 */
export function showChosen(row) {
  const chosen = row?.querySelector("[aria-current], [aria-checked=true], [aria-selected=true]");
  if (!chosen || row.scrollWidth <= row.clientWidth) return;
  const [frame, box] = [row, chosen].map((element) => element.getBoundingClientRect());
  row.scrollLeft += box.left + box.width / 2 - (frame.left + frame.width / 2);
}
