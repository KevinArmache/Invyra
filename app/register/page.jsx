import { permanentRedirect } from "next/navigation";

/**
 * L'inscription n'existe plus : l'administrateur crée les comptes. Les
 * anciens liens et les moteurs de recherche sont renvoyés vers la connexion.
 */
export default function RegisterPage() {
  permanentRedirect("/login");
}
