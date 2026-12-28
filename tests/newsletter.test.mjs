import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { emplacement, lireFragment, texteLettre, trierEditions } from '../src/lib/newsletter.mjs';

const lire = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const edition = (slug) => ({ version: 1, slug, number: 1, title: 'T', description: '', theme: '', date: '2027-01-06', minutes: 3, blocks: [] });

test('le texte d’une lettre n’interprète aucun HTML et n’accepte que des liens https', () => {
  assert.equal(texteLettre('Bonjour <script>x</script>'), '<p>Bonjour &lt;script&gt;x&lt;/script&gt;</p>');
  assert.equal(texteLettre('**gras** et *doux* [BD](https://lesingedunumerique.fr/bd/)'), '<p><strong>gras</strong> et <em>doux</em> <a href="https://lesingedunumerique.fr/bd/">BD</a></p>');
  assert.doesNotMatch(texteLettre('[x](javascript:alert(1)) [y](https://a:b@exemple.fr/)'), /<a /);
  assert.equal(texteLettre('- un\n- deux\n\n1. trois'), '<ul><li>un</li><li>deux</li></ul><ol><li>trois</li></ol>');
});

test('les éditions sont triées, et un fichier inattendu arrête la construction', () => {
  assert.deepEqual(trierEditions([edition('2027-01'), edition('2027-02')]).map((e) => e.slug), ['2027-02', '2027-01']);
  assert.throws(() => trierEditions([edition('../x')]));
  assert.throws(() => trierEditions([{ ...edition('2027-01'), version: 2 }]));
});

test('le fragment des liens d’e-mail est lu strictement', () => {
  const jeton = 'abcDEF123_-.'.repeat(3);
  assert.deepEqual(lireFragment(`#${jeton}~2027-01`), { jeton, campagne: '2027-01' });
  assert.deepEqual(lireFragment('#<img src=x>~zzz'), { jeton: '', campagne: '' });
});

test('l’origine d’une inscription vient d’une liste fermée', () => {
  assert.equal(emplacement('footer', 'page'), 'footer');
  assert.equal(emplacement('marie@exemple.fr', 'page'), 'page');
});

test('le formulaire : un seul champ demandé, rien de précoché, texte de consentement versionné', () => {
  const source = lire('src/components/newsletter/LettreFormulaire.astro');
  assert.equal((source.match(/<input /g) || []).length, 2);
  assert.doesNotMatch(source, /checkbox|checked/);
  const consentement = JSON.parse(lire('src/data/newsletter-consentement.json'));
  assert.match(consentement.version, /^\d{4}-\d{2}-\d{2}(-\d+)?$/);
  assert.ok(consentement.text.length > 40);
});

test('confirmer ou se désinscrire demande un clic : rien ne part à l’ouverture de la page', () => {
  for (const page of ['confirmation', 'desinscription']) {
    const source = lire(`src/pages/newsletter/${page}.astro`);
    assert.ok(source.indexOf("addEventListener('click'") < source.indexOf('await appelLettre'), page);
    assert.equal((source.match(/appelLettre(?:<[^(]*>)?\(/g) || []).length, 1, page);
    assert.match(source, /noindex/);
  }
});

test('les éditions publiées ne contiennent aucune adresse e-mail personnelle', () => {
  for (const f of readdirSync(new URL('../src/data/newsletter/', import.meta.url)).filter((n) => n.endsWith('.json'))) {
    const adresses = lire(`src/data/newsletter/${f}`).match(/[\w.+-]+@[\w-]+\.[\w.]+/g) ?? [];
    assert.deepEqual(adresses.filter((a) => !a.endsWith('@lesingedunumerique.fr')), [], f);
  }
});

test('le formulaire arrive juste après la lecture, avant les suggestions et le partage', () => {
  const ordre = (page, ...reperes) => {
    const source = lire(page).split(/^---$/m).slice(2).join('---');
    const places = reperes.map((r) => source.indexOf(r));
    assert.ok(places.every((p) => p >= 0), page);
    assert.deepEqual(places, [...places].sort((a, b) => a - b), page);
  };
  ordre('src/pages/blog/[article]/index.astro', '<Content', '<LettreInvitation', '<ProjectRelated', '<ShareButtons');
  ordre('src/pages/bd/[bd]/index.astro', '<Content', '<LettreInvitation', '<ProjectRelated');
  ordre('src/pages/podcast/[episode]/index.astro', '<Content', '<LettreInvitation', 'class="ep-nav"');
});

test('sur l’accueil, le bandeau du haut mène à l’inscription', () => {
  assert.match(lire('src/components/SiteHeader.astro'), /event-lettre"><a href="\/newsletter\/">/);
  assert.equal(lire('src/pages/index.astro').includes('<LettreInvitation'), false);
});
