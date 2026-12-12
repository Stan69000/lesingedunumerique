import { siteSettings } from '../config/site';
import externalPresence from '../data/external-presence.json';

export const ORGANIZATION_ID = `${siteSettings.siteUrl}/#organization`;
export const WEBSITE_ID = `${siteSettings.siteUrl}/#website`;

/** Seulement des profils déjà liés depuis le site (pied de page, page /asso/). */
const sameAs = [
  'https://www.facebook.com/profile.php?id=61596450785542',
  'https://www.instagram.com/lesingedunumerique/',
  ...externalPresence.map((item) => item.url),
];

export const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'NGO',
  '@id': ORGANIZATION_ID,
  name: siteSettings.siteName,
  url: `${siteSettings.siteUrl}/`,
  logo: `${siteSettings.siteUrl}/logo.svg`,
  description:
    'Association loi 1901 d’inclusion numérique : ressources gratuites (guides, BD, alertes arnaques, jeux de sensibilisation, lexique et outils libres) pour comprendre le numérique et se protéger, et appui numérique aux associations locales.',
  identifier: {
    '@type': 'PropertyValue',
    propertyID: 'RNA',
    name: 'Répertoire national des associations',
    value: 'W692012226',
  },
  telephone: '+33771680601',
  areaServed: 'Fleurieux-sur-l’Arbresle et environs',
  founder: {
    '@type': 'Person',
    name: 'Stanislas Bouchet',
    url: 'https://stan-bouchet.com/',
    sameAs: ['https://www.linkedin.com/in/stanislas-bouchet/', 'https://github.com/Stan69000'],
  },
  sameAs,
};

export const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': WEBSITE_ID,
  name: siteSettings.siteName,
  url: `${siteSettings.siteUrl}/`,
  inLanguage: 'fr-FR',
  publisher: { '@id': ORGANIZATION_ID },
  potentialAction: {
    '@type': 'SearchAction',
    target: `${siteSettings.siteUrl}/blog/?search={search_term_string}`,
    'query-input': 'required name=search_term_string',
  },
};

/** Référence courte vers l’association, pour le champ publisher des autres pages. */
export const publisherRef = {
  '@type': 'NGO',
  '@id': ORGANIZATION_ID,
  name: siteSettings.siteName,
  url: `${siteSettings.siteUrl}/`,
};
