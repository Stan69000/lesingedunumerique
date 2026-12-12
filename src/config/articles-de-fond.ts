/**
 * Les articles de fond du blog : guides longs, à garder en vue. Seuls les
 * identifiants vivent ici ; titres et descriptions sont lus dans les fichiers
 * de l’admin, pour rester à jour quand elle les réécrit.
 */
export const ARTICLES_DE_FOND = {
  securiser: 'comment-bien-securiser-sa-vie-numerique',
  doubleAuthentification: 'activer-la-2fa-sur-vos-comptes',
  seniors: 'cybersecurite-pour-les-seniors-et-leur-entourage',
  enfants: 'proteger-les-enfants-et-les-ados-en-ligne',
  ingenierieSociale: 'pourquoi-arnaques-ligne-jouent-nos-reflexes',
  aiAct: 'ai-act-l-europe-met-des-regles-autour-de-l-intelligence-artificielle-mais-qu-est',
} as const;

export const ORDRE_ARTICLES_DE_FOND: string[] = Object.values(ARTICLES_DE_FOND);
