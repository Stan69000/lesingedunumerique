export const siteSettings = {
  siteUrl: 'https://lesingedunumerique.fr',
  siteName: 'Le Singe Du Numérique',
  // Licence des contenus éditoriaux, annoncée dans les mentions légales.
  contentLicenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
  defaultDescription:
    "Association dédiée à l'inclusion numérique, aux ressources pratiques et à l'accompagnement des associations locales.",
  donUrl: 'https://www.helloasso.com/associations/le-singe-du-numerique/formulaires/1',
  youtubeUrl: 'https://www.youtube.com/channel/UC1gAjnPBbLu6bKknseJrDAA',
  // Mode maintenance côté Astro.
  // Pour une coupure globale côté O2Switch/Apache, utiliser aussi public/.htaccess
  // et public/maintenance.html.
  maintenanceMode: false,
  maintenanceTitle: 'Site temporairement en maintenance',
  maintenanceMessage:
    "Le Singe Du Numérique revient très vite. Le site est momentanément indisponible pendant une intervention technique ou une mise à jour.",
} as const;
