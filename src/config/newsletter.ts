/**
 * Ouverture publique des inscriptions. À passer à `true` seulement après avoir
 * vérifié en production le chiffrement, l'envoi et la désinscription : le
 * formulaire promet ces protections. Fermé, aucune invitation n'apparaît sur le
 * site ; les liens des messages déjà envoyés continuent de fonctionner.
 */
const OUVERTE = false;

export const inscriptionsOuvertes: boolean =
  OUVERTE || (import.meta.env.DEV && import.meta.env.PUBLIC_NEWSLETTER_OUVERTE === 'true');
