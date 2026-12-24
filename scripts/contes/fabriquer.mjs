// Prépare une histoire pour le lecteur du site : public/histoires/<histoire>/.
// node scripts/contes/fabriquer.mjs <histoire> <dossier des pages PNG 01.png, 02.png… en 1600x2000> <chemin de sharp>
// Le texte et la recette (découpes, jeux, réponses d’Octet) sont dans scripts/contes/<histoire>/.
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const [id, png, cheminSharp] = process.argv.slice(2);
const sharp = createRequire(import.meta.url)(cheminSharp);
const source = path.join(import.meta.dirname, id);
const dossier = path.resolve(import.meta.dirname, '../../public/histoires', id);
const r = await import(path.join(source, 'recette.mjs'));
for (const d of ['pages', 'illus']) { rmSync(path.join(dossier, d), { recursive: true, force: true }); mkdirSync(path.join(dossier, d)); }

let texte = readFileSync(path.join(source, 'texte.txt'), 'utf8').replace(/\r/g, '');
for (const [avant, apres] of r.raccords) {
  if (!texte.includes(avant)) throw new Error('raccord introuvable : ' + avant);
  texte = texte.replace(avant, apres);
}
const sections = texte.split(/^— (\d+) —(.*)$/m).slice(1);
const nn = (n) => String(n).padStart(2, '0');
const taches = [];

async function decouper(physique, [x, y, w, h], nom, largeurMax, blanchir = false) {
  const src = sharp(path.join(png, nn(physique) + '.png'));
  const { width: W, height: H } = await src.metadata();
  const zone = { left: Math.round(x * W / 100), top: Math.round(y * H / 100), width: Math.round(w * W / 100), height: Math.round(h * H / 100) };
  const largeur = Math.min(largeurMax, zone.width);
  await src.extract(zone).resize(largeur).linear(blanchir ? 1.09 : 1, 0).webp({ quality: 82 }).toFile(path.join(dossier, 'illus', nom));
  return { src: 'illus/' + nom, width: largeur, height: Math.round(zone.height * largeur / zone.width) };
}
const decouperTout = (physique, liste = []) => Promise.all(liste.map(async ({ decoupe, depuis, ...reste }, k) => ({ ...await decouper(depuis ?? physique, decoupe, `${nn(physique)}-${k + 1}.webp`, 1100), ...reste })));

function enBlocs(brut, conf, numero) {
  const lignes = brut.trim().replace(/\n/g, r.uneLigneParParagraphe ? '\n\n' : '\n').split('\n');
  const blocs = [];
  const encadres = [...(conf.encadres ?? [])];
  let courant = null;
  const fermer = () => { if (courant) blocs.push(courant); courant = null; };
  for (let i = 0; i < lignes.length; i++) {
    const l = lignes[i].trim();
    if (!l) { fermer(); continue; }
    if (encadres.length && l.startsWith(encadres[0][0])) {
      const [, n, type, ton] = encadres.shift();
      fermer();
      const prises = lignes.slice(i, i + n).map((x) => x.trim());
      // « STOP Je fais une pause. » sur une seule ligne : le mot-clé devient le titre.
      blocs.push({ type, ...(ton && { ton }), lignes: type === 'regle' && n === 1 ? prises[0].split(/ (.*)/).slice(0, 2) : prises });
      i += n - 1; continue;
    }
    (courant ??= { type: 'texte', lignes: [] }).lignes.push(l);
  }
  fermer();
  if (encadres.length) throw new Error(`page ${numero} : encadré introuvable ${encadres[0][0]}`);
  if (!conf.jeu) return blocs;
  const contient = (m) => blocs.findIndex((b) => b.lignes.some((l) => l.includes(m)));
  const de = contient(conf.jeu.de), a = contient(conf.jeu.a);
  if (de < 0 || a < de) throw new Error(`page ${numero} : bornes du jeu introuvables`);
  const { de: _d, a: _a, type: genre, ...jeu } = conf.jeu;
  const plat = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const dansJeu = plat(JSON.stringify(jeu));
  for (const l of blocs.slice(de, a + 1).flatMap((b) => b.lignes)) if (!dansJeu.includes(plat(l.replace(/^☐ /, '').replace(/^[A-E]\. /, '')))) console.log(`  page ${numero}, absent du jeu : ${l}`);
  blocs.splice(de, a - de + 1, { type: 'jeu', genre, ...jeu });
  return blocs.filter((b) => !['À VOUS', 'LE DÉFI D’OCTET'].includes(b.lignes?.[0]));
}

const pages = [];
const page = async (physique, base, conf) => {
  const illustrations = await decouperTout(physique, conf.illustrations);
  const p = { ...base, planche: { src: `pages/${nn(physique)}.webp`, petite: `pages/${nn(physique)}-800.webp` }, illustrations };
  if (conf.octet?.commun) { const { width, height } = await sharp(path.join(dossier, '../communs', conf.octet.commun)).metadata(); p.octet = { src: '../communs/' + conf.octet.commun, width, height }; }
  else if (conf.octet) p.octet = (await decouper(conf.octet.depuis ?? physique, conf.octet.decoupe, `${nn(physique)}-octet.webp`, 420, true));
  const jeu = p.blocs.find((b) => b.type === 'jeu');
  if (jeu) await Promise.all((jeu.choix ?? []).map(async (c, k) => { if (c.icone) c.icone = await decouper(physique, c.icone, `${nn(physique)}-icone-${k + 1}.webp`, 200); }));
  for (const im of illustrations) if (im.avant && !p.blocs.some((b) => b.lignes?.some((l) => l.startsWith(im.avant)))) throw new Error('repère introuvable : ' + im.avant);
  pages[physique - 1] = p;
};
r.liminaires.forEach((l, i) => taches.push(page(i + 1, { nom: l.nom, blocs: l.blocs }, l)));
for (let i = 0; i < sections.length; i += 3) {
  const n = +sections[i], conf = r.pages[n], titre = sections[i + 1].trim();
  taches.push(page(r.premierePage + n - 1, { nom: `Page ${n}`, numero: n, blocs: [...(titre ? [{ type: 'titre', lignes: [titre] }] : []), ...enBlocs(sections[i + 2], conf, n)] }, conf));
}
(r.finales ?? []).forEach((f, i) => taches.push(page(r.premierePage + sections.length / 3 + i, { nom: f.nom, blocs: f.blocs }, f)));
await Promise.all(taches);
await Promise.all(pages.map(async (_, i) => {
  const src = path.join(png, nn(i + 1) + '.png');
  // Les pages exportées portent un filet gris de quelques pixels au bord.
  const net = await sharp(src).extract({ left: 8, top: 10, width: 1584, height: 1980 }).toBuffer();
  await sharp(net).webp({ quality: 82 }).toFile(path.join(dossier, 'pages', nn(i + 1) + '.webp'));
  await sharp(net).resize(800).webp({ quality: 80 }).toFile(path.join(dossier, 'pages', nn(i + 1) + '-800.webp'));
}));
writeFileSync(path.join(dossier, 'histoire.json'), JSON.stringify({ ...r.infos, pages }, (_, v) => typeof v === 'string' ? v.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/([«—]) /g, '$1\u00a0') : v, 1));
console.log(`${pages.length} pages, ${pages.flatMap((p) => p.illustrations).length} illustrations`);
