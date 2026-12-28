/**
 * Le calendrier de l’Avent d’Octet (public/calendrier-avent-octet/, copié
 * depuis l’admin) : mis en avant dans le menu et le bandeau du haut
 * jusqu’au 27 décembre 2026. Le site est reconstruit plusieurs fois par semaine, et le
 * bandeau se masque aussi côté navigateur passé cette date.
 */
export const AVENT_HREF = '/calendrier-avent-octet/';
export const AVENT_FIN = '2026-12-27';

export function aventEnAvant(now = new Date()): boolean {
  return now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Paris' }) <= AVENT_FIN;
}
