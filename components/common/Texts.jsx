import { ZoneProvider } from "@/lib/i18n/Context";
import { getLocale, getTexts } from "@/lib/i18n/server";

/**
 * Donne aux composants clients d'une zone les textes dont ils ont besoin.
 *
 * Le navigateur ne reçoit au départ que BASE_TEXTS : le dictionnaire entier
 * pèserait sur chaque page, y compris l'invitation ouverte sur un téléphone en
 * connexion lente. Une clé absente de la zone s'affiche telle quelle.
 *
 * @param {string[]} props.names  parties du dictionnaire (« home », « login »…)
 */
export default async function Texts({ names, children }) {
  return <ZoneProvider dictionary={getTexts(await getLocale(), names)}>{children}</ZoneProvider>;
}
