/**
 * Données structurées d'une page publique.
 *
 * @param {object[]} props.graph  objets schema.org
 */
export default function JsonLd({ graph }) {
  // `<` échappé : une chaîne « </script> » dans un texte fermerait la balise.
  const json = JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(
    /</g,
    "\\u003c",
  );
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
