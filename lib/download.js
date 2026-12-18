/**
 * Fichiers générés par une route (PDF…), récupérés côté navigateur.
 *
 * Le fichier est récupéré puis enregistré ou partagé, plutôt qu'ouvert par
 * un simple lien : la page peut montrer la génération en cours et signaler
 * un échec au lieu de télécharger une page d'erreur. Le nom vient de
 * l'en-tête Content-Disposition de la réponse, sinon de `fallbackName`.
 */

/**
 * @throws {Error} si la réponse n'est pas un succès
 * @returns {Promise<{ blob: Blob, filename: string }>}
 */
async function fetchFile(url, fallbackName, init) {
  const response = await fetch(url, init);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);

  const blob = await response.blob();
  const filename =
    /filename="([^"]+)"/.exec(response.headers.get("content-disposition") ?? "")?.[1] ??
    fallbackName;
  return { blob, filename };
}

function saveBlob(blob, filename) {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Laisse au navigateur le temps de lancer le téléchargement.
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

/**
 * Télécharge le fichier.
 *
 * `init` : options de fetch (méthode, corps…), pour une route qui reçoit
 * plus que ce qu'une adresse peut porter.
 *
 * @throws {Error} si la réponse n'est pas un succès
 */
export async function downloadFile(url, fallbackName, init = undefined) {
  const { blob, filename } = await fetchFile(url, fallbackName, init);
  saveBlob(blob, filename);
}

/**
 * Ouvre la feuille de partage du téléphone (WhatsApp, e-mail…) avec le
 * fichier. Un navigateur qui ne sait pas partager de fichier (la plupart des
 * ordinateurs) le télécharge à la place, de même quand le partage est refusé
 * parce que la génération a duré trop longtemps après le geste de
 * l'utilisateur.
 *
 * @throws {Error} si la réponse n'est pas un succès
 * @returns {Promise<"shared" | "downloaded" | "cancelled">}
 */
export async function shareFile(url, fallbackName, title) {
  const { blob, filename } = await fetchFile(url, fallbackName);
  const file = new File([blob], filename, { type: blob.type || "application/octet-stream" });

  if (typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title });
      return "shared";
    } catch (error) {
      if (error?.name === "AbortError") return "cancelled";
    }
  }

  saveBlob(blob, filename);
  return "downloaded";
}
