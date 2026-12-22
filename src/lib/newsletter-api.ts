import { ADMIN_URL } from './observatoire-api';

const BASE = `${ADMIN_URL}/api/public/lsdn/newsletter`;
export const API_LETTRE_ABONNEMENT = `${BASE}/abonnement`;
export const API_LETTRE_CONFIRMATION = `${BASE}/confirmation`;
export const API_LETTRE_GESTION = `${BASE}/gestion`;

export type ReponseLettre<T> = { ok: boolean; statut: number; message: string; donnees: T };

/** Appel à l'admin ; les messages d'erreur reviennent déjà rédigés. */
export async function appelLettre<T = Record<string, unknown>>(url: string, corps: unknown): Promise<ReponseLettre<T>> {
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(corps),
      signal: AbortSignal.timeout(15_000),
    });
    const donnees = (await r.json().catch(() => ({}))) as T & { message?: string; error?: string };
    return { ok: r.ok, statut: r.status, donnees, message: (r.ok ? donnees.message : donnees.error) ?? (r.ok ? 'C’est fait.' : 'Le service n’a pas répondu correctement. Réessayez dans un instant.') };
  } catch {
    return { ok: false, statut: 0, donnees: {} as T, message: 'La connexion a été interrompue. Réessayez dans un instant.' };
  }
}
