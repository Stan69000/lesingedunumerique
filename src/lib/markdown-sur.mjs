import { Marked } from 'marked';

// Markdown saisi dans l'admin et publié en set:html. Le HTML brut est affiché
// comme du texte et les liens javascript:, data: ou vbscript: sont neutralisés :
// un compte de l'admin compromis ne peut pas faire exécuter de script aux visiteurs.
const escapeHtml = (text) => text.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const UNSAFE_HREF = /^\s*(javascript|data|vbscript):/i;

const marked = new Marked({
  walkTokens(token) {
    if ((token.type === 'link' || token.type === 'image') && UNSAFE_HREF.test(token.href)) token.href = '#';
  },
  renderer: {
    html({ text }) { return escapeHtml(text); },
  },
});

export function markdownSur(markdown) {
  const text = (markdown ?? '').trim();
  return text ? marked.parse(text, { async: false }) : '';
}

// Contenu d'un <script type="application/ld+json"> : un « </script> » dans un
// titre fermerait la balise, d'où l'échappement de <.
export function jsonLd(data) {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
