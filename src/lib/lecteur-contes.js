// Lecteur de contes : une histoire = un dossier avec histoire.json, pages/ et illus/.
import { creerSuivi } from './contes-mesure.mjs';

const el = (tag, props = {}, ...enfants) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v === true ? '' : v);
  }
  n.append(...enfants.flat().filter((e) => e != null && e !== false));
  return n;
};
const reduit = matchMedia('(prefers-reduced-motion: reduce)');
const TAILLES = [1, 1.15, 1.3, 1.5, 1.75];

const memoire = {
  lire(cle) { try { return JSON.parse(localStorage.getItem(cle)) ?? {}; } catch { return {}; } },
  ecrire(cle, v) { try { localStorage.setItem(cle, JSON.stringify(v)); } catch { /* navigation privée */ } },
};

export async function ouvrirLecteur(racine, base, signaler) {
  const reponse = await fetch(base + 'histoire.json');
  if (!reponse.ok) throw new Error('Histoire introuvable');
  return new Lecteur(racine, base, await reponse.json(), signaler);
}

class Lecteur {
  constructor(racine, base, histoire, signaler) {
    Object.assign(this, { racine, base, h: histoire, cle: 'conte:' + histoire.id, reponses: new Map() });
    const garde = memoire.lire(this.cle);
    const telephone = matchMedia('(max-width: 760px)').matches;
    this.mode = garde.mode ?? (telephone ? 'facile' : 'livre');
    this.taille = TAILLES[garde.taille] ? garde.taille : 1;
    this.i = Math.min(Math.max(garde.page ?? 0, 0), histoire.pages.length - 1);
    this.suivi = creerSuivi(histoire.pages.length, (etape) => signaler?.(histoire.id, etape), this.i);
    this.construire();
    this.reprise.hidden = this.i === 0;
    this.repriseTexte.textContent = `Vous en étiez à : ${this.nom(this.i)}.`;
    this.afficher();
  }

  nom(i) { return this.h.pages[i].nom; }
  get double() { return this.mode === 'livre' && this.racine.clientWidth >= 820; }
  // Comme un vrai livre : la couverture seule, puis pages paires à gauche.
  vue(i) {
    if (!this.double) return [i];
    if (i === 0) return [null, 0];
    const g = i % 2 ? i : i - 1;
    return [g, g + 1 < this.h.pages.length ? g + 1 : null];
  }

  construire() {
    const radio = (valeur, texte) => {
      const input = el('input', { type: 'radio', name: 'mode-' + this.h.id, value: valeur, checked: this.mode === valeur, onchange: () => this.changerMode(valeur) });
      return el('label', {}, input, el('span', {}, texte));
    };
    this.moins = el('button', { type: 'button', 'aria-label': 'Réduire le texte', onclick: () => this.changerTaille(-1) }, 'A−');
    this.plus = el('button', { type: 'button', 'aria-label': 'Agrandir le texte', onclick: () => this.changerTaille(1) }, 'A+');
    this.tailles = el('div', { class: 'tailles', role: 'group', 'aria-label': 'Taille du texte' }, this.moins, this.plus);
    this.plein = el('button', { type: 'button', class: 'plein-ecran', 'aria-label': 'Plein écran', onclick: () => this.basculerPlein() }, el('span', { 'aria-hidden': 'true', class: 'coins' }), el('span', { class: 'mot' }, 'Plein écran'));
    this.repriseTexte = el('span');
    this.reprise = el('div', { class: 'reprise' }, this.repriseTexte,
      el('button', { type: 'button', onclick: () => { this.reprise.hidden = true; this.suivi.recommencer(); this.aller(0); } }, 'Reprendre au début'));
    this.scene = el('div', { class: 'scene', tabindex: '-1' });
    this.annonce = el('p', { class: 'invisible', 'aria-live': 'polite' });
    this.prec = el('button', { type: 'button', class: 'tourner', onclick: () => this.tourner(-1) }, el('span', { 'aria-hidden': 'true' }, '←'), el('span', { class: 'mot' }, 'Précédente'));
    this.suiv = el('button', { type: 'button', class: 'tourner suivante', onclick: () => this.tourner(1) }, el('span', { class: 'mot' }, 'Suivante'), el('span', { 'aria-hidden': 'true' }, '→'));
    this.curseur = el('input', { type: 'range', min: 0, max: this.h.pages.length - 1, 'aria-label': 'Aller à une page',
      oninput: () => { this.position.textContent = this.nom(+this.curseur.value); }, onchange: () => this.aller(+this.curseur.value) });
    this.position = el('output');
    this.racine.classList.add('lecteur');
    this.racine.replaceChildren(
      el('div', { class: 'outils' },
        el('fieldset', { class: 'modes' }, el('legend', { class: 'invisible' }, 'Façon de lire'), radio('livre', 'Livre'), radio('facile', 'Lecture facile')),
        this.tailles, this.plein),
      this.reprise, this.scene, this.annonce,
      el('div', { class: 'navigation' }, this.prec, el('div', { class: 'avancee' }, this.curseur, this.position), this.suiv));

    this.racine.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.racine.classList.contains('plein')) return this.basculerPlein(false);
      if (e.target.matches('input, textarea') || e.target.closest('dialog') || e.altKey || e.ctrlKey || e.metaKey) return;
      const pas = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (pas) { e.preventDefault(); this.tourner(pas); }
    });
    // Sans écoute du toucher sur tout le lecteur, Safari iOS prend l'appui qui suit un glissement pour un survol et ignore le clic.
    this.racine.addEventListener('touchstart', () => {}, { passive: true });
    let depart = null;
    this.scene.addEventListener('pointerdown', (e) => { depart = e.isPrimary && e.pointerType === 'touch' ? [e.clientX, e.clientY] : null; });
    this.scene.addEventListener('pointercancel', () => { depart = null; });
    this.scene.addEventListener('pointerup', (e) => {
      if (!depart || (window.visualViewport?.scale ?? 1) > 1.05) return;
      const dx = e.clientX - depart[0], dy = e.clientY - depart[1];
      depart = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > 2 * Math.abs(dy)) this.tourner(dx < 0 ? 1 : -1);
    });
    let etait = null;
    new ResizeObserver(() => { if (etait !== null && etait !== this.double) this.afficher(); etait = this.double; }).observe(this.racine);
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) this.marquerPlein(false); });
  }

  changerMode(mode) { this.mode = mode; this.afficher(); this.garder(); }
  changerTaille(d) { this.taille = Math.min(Math.max(this.taille + d, 0), TAILLES.length - 1); this.regler(); this.garder(); }
  garder() { memoire.ecrire(this.cle, { page: this.i, mode: this.mode, taille: this.taille }); }

  basculerPlein(vers = !this.racine.classList.contains('plein')) {
    this.marquerPlein(vers);
    if (vers) this.racine.requestFullscreen?.().catch(() => {});
    else if (document.fullscreenElement) document.exitFullscreen();
  }
  marquerPlein(oui) {
    this.racine.classList.toggle('plein', oui);
    document.documentElement.classList.toggle('lecteur-ouvert', oui);
    this.plein.lastChild.textContent = oui ? 'Quitter le plein écran' : 'Plein écran';
    this.plein.setAttribute('aria-label', this.plein.lastChild.textContent);
  }

  tourner(sens) {
    const v = this.vue(this.i).filter((x) => x !== null);
    const cible = sens > 0 ? v.at(-1) + 1 : v[0] - 1;
    if (cible >= 0 && cible < this.h.pages.length) this.aller(cible, sens);
  }
  aller(i, sens = 0) {
    const avant = this.vue(this.i);
    this.suivi.commencer();
    this.i = i;
    this.reprise.hidden = true;
    this.afficher();
    this.garder();
    if (sens && !reduit.matches) this.animer(avant, sens);
    const haut = this.racine.classList.contains('plein') ? null : this.racine.getBoundingClientRect().top;
    if (this.mode === 'facile') { this.scene.scrollTop = 0; if (haut !== null && haut < 0) this.racine.scrollIntoView({ block: 'start' }); }
  }

  regler() {
    this.racine.style.setProperty('--taille', TAILLES[this.taille]);
    this.moins.disabled = this.taille === 0;
    this.plus.disabled = this.taille === TAILLES.length - 1;
  }

  afficher() {
    const n = this.h.pages.length, v = this.vue(this.i), vues = v.filter((x) => x !== null);
    this.suivi.voir(vues);
    this.racine.dataset.mode = this.mode;
    this.tailles.hidden = this.mode !== 'facile';
    this.regler();
    this.scene.replaceChildren(this.mode === 'livre' ? this.livre(v) : this.facile(this.i));
    this.curseur.value = this.i;
    const ou = vues.length === 2 && this.h.pages[vues[0]].numero && this.h.pages[vues[1]].numero
      ? `Pages ${this.h.pages[vues[0]].numero} et ${this.h.pages[vues[1]].numero}` : vues.map((x) => this.nom(x)).join(' · ');
    this.position.textContent = ou;
    this.curseur.setAttribute('aria-valuetext', ou);
    this.annonce.textContent = ou;
    this.prec.disabled = vues[0] === 0;
    this.suiv.disabled = vues.at(-1) === n - 1;
    for (const x of [vues.at(-1) + 1, vues.at(-1) + 2].filter((x) => x < n).slice(0, v.length)) this.precharger(x);
  }

  precharger(x) {
    const p = this.h.pages[x];
    if (this.mode === 'livre') this.planche(x);
    else for (const im of p.illustrations) new Image().src = this.base + im.src;
  }

  planche(x) {
    if (x === null || x === undefined) return el('div', { class: 'vide' });
    const p = this.h.pages[x];
    const texte = p.blocs.flatMap((b) => b.lignes ?? [b.question, ...(b.questions ?? []), ...(b.choix ?? []).map((c) => c.texte)]).join(' ');
    return el('img', { srcset: `${this.base + p.planche.petite} 800w, ${this.base + p.planche.src} 1584w`,
      sizes: this.double ? '(min-width: 1100px) 550px, 50vw' : '100vw', src: this.base + p.planche.petite,
      width: 1584, height: 1980, alt: [p.nom, ...p.illustrations.map((im) => im.alt), texte].join('. '), draggable: 'false' });
  }

  livre(v) {
    const jeuDe = (x) => x !== null && this.h.pages[x].blocs.some((b) => b.type === 'jeu');
    const bouton = (x) => el('button', { type: 'button', class: 'a-vous', onclick: () => this.ouvrirJeu(x) }, this.h.mots.bouton);
    const feuille = (x, cote) => {
      const jeu = jeuDe(x);
      return el('div', { class: `page ${cote}` }, this.planche(x),
        v.length === 2 && jeu && bouton(x));
    };
    const cadre = el('div', { class: 'livre' + (v.length === 2 ? ' double' : '') }, v.length === 2 ? [feuille(v[0], 'gauche'), feuille(v[1], 'droite')] : feuille(v[0], 'seule'));
    return el('div', { class: 'livre-zone' }, cadre, v.length === 1 && jeuDe(v[0]) && bouton(v[0]),
      v.length === 1 && el('button', { type: 'button', class: 'conseil', onclick: () => { this.racine.querySelector('input[value=facile]').click(); } }, 'Texte trop petit ? Passer en lecture facile'));
  }

  animer(avant, sens) {
    const livre = this.scene.querySelector('.livre');
    if (!livre) { this.scene.firstElementChild.animate([{ opacity: 0, transform: `translateX(${sens * 24}px)` }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' }); return; }
    const apres = this.vue(this.i);
    if (apres.length !== 2) { livre.animate([{ opacity: .3, transform: `translateX(${sens * 40}px)` }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' }); return; }
    // La feuille porte l'ancienne page au recto et la nouvelle au verso ; dessous, l'ancienne page opposée attend d'être recouverte.
    const [recto, verso, dessous] = sens > 0 ? [avant[1], apres[0], avant[0]] : [avant[0], apres[1], avant[1]];
    const cote = sens > 0 ? 'droite' : 'gauche', autre = sens > 0 ? 'gauche' : 'droite';
    const fond = el('div', { class: `page volante ${autre}` }, this.planche(dessous));
    const feuille = el('div', { class: `feuille ${cote}`, 'aria-hidden': 'true' }, el('div', { class: 'face' }, this.planche(recto)), el('div', { class: 'face verso' }, this.planche(verso)));
    fond.setAttribute('aria-hidden', 'true');
    livre.append(fond, feuille);
    const fin = () => { fond.remove(); feuille.remove(); };
    feuille.animate([{ transform: 'rotateY(0)' }, { transform: `rotateY(${-180 * sens}deg)` }], { duration: 620, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' }).finished.then(fin, fin);
  }

  image(im, classe = '') {
    return el('img', { class: `illustration ${classe}${im.petite ? ' petite' : ''}`, src: this.base + im.src, width: im.width, height: im.height, alt: im.alt, decoding: 'async' });
  }

  facile(x) {
    const p = this.h.pages[x], [premiere, ...autres] = p.illustrations;
    const texte = el('div', { class: 'texte' });
    for (const b of p.blocs) {
      for (const im of autres.filter((im) => im.avant && b.lignes?.some((l) => l.startsWith(im.avant)))) texte.append(this.image(im, 'dans-texte'));
      texte.append(b.type === 'jeu' ? this.jeu(x) : this.bloc(b));
    }
    for (const im of autres.filter((im) => im.fin)) texte.append(this.image(im, 'dans-texte'));
    return el('article', { class: 'facile' + (premiere ? (premiere.width > premiere.height * 1.3 ? ' paysage' : '') : ' sans-image'), 'aria-label': p.nom }, premiere && el('div', { class: 'cote-image' }, this.image(premiere)), texte);
  }

  bloc(b) {
    if (b.type === 'titre') return el('h3', {}, b.lignes[0]);
    if (b.type === 'texte') return el('div', { class: 'paragraphe' }, b.lignes.map((l) => el('p', { class: l.startsWith('—') ? 'replique' : null }, l)));
    const [tete, ...reste] = b.lignes;
    return el('div', { class: `encadre ${b.type} ${b.ton ?? ''}` }, el('p', { class: 'tete' }, tete), reste.map((l) => el('p', {}, l)));
  }

  ouvrirJeu(x) {
    const fermer = el('button', { type: 'button', class: 'fermer', onclick: () => d.close() }, 'Revenir au livre');
    const d = el('dialog', { class: 'jeu-fenetre', 'aria-label': this.h.mots.bouton, onclose: () => d.remove() }, this.jeu(x), fermer);
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
    this.racine.append(d);
    d.showModal();
  }

  imaginer(x, j, bulle, dire) {
    const notes = this.notes ??= new Map();
    let k = -1;
    const champs = j.questions.map((q, n) => {
      const id = `${this.h.id}-${x}-${n}-${Math.random().toString(36).slice(2, 7)}`, cle = `${x}-${n}`;
      const zone = el('textarea', { id, rows: j.questions.length > 1 ? 2 : 5, oninput: (e) => notes.set(cle, e.target.value) });
      zone.value = notes.get(cle) ?? '';
      return el('div', { class: 'champ-libre' }, el('label', { for: id }, q), zone);
    });
    return el('section', { class: 'jeu imaginer' }, el('h3', {}, j.question), champs,
      el('p', { class: 'consigne' }, 'Ce qui est écrit ici reste sur cet écran : rien n’est envoyé, et tout s’efface en quittant la page.'),
      j.pouces && el('button', { type: 'button', class: 'pouce', onclick: () => { k = (k + 1) % j.pouces.length; dire(j.pouces[k]); } }, j.bouton), bulle);
  }

  jeu(x) {
    const p = this.h.pages[x], j = p.blocs.find((b) => b.type === 'jeu');
    if (!this.reponses.has(x)) this.reponses.set(x, new Set());
    const choisis = this.reponses.get(x);
    const parole = el('p', {}, j.invite ?? this.h.mots.invite);
    const bulle = el('div', { class: 'octet' }, el('img', { src: this.base + p.octet.src, width: p.octet.width, height: p.octet.height, alt: 'Octet' }), el('div', { class: 'bulle', 'aria-live': 'polite' }, parole));
    const dire = (t) => { parole.textContent = t; if (!reduit.matches) bulle.lastChild.animate([{ transform: 'scale(.96)', opacity: .5 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' }); };
    if (j.genre === 'imaginer') return this.imaginer(x, j, bulle, dire);
    const plusieurs = j.genre === 'reperer';
    const boutons = j.choix.map((c, k) => el('button', { type: 'button', class: `choix ${c.ton ?? ''}`, 'aria-pressed': choisis.has(k), onclick: () => {
      if (plusieurs && choisis.has(k)) choisis.delete(k);
      else { if (!plusieurs && j.genre !== 'boutons') choisis.clear(); choisis.add(k); }
      boutons.forEach((b, n) => b.setAttribute('aria-pressed', choisis.has(n)));
      dire(plusieurs && !choisis.has(k) ? this.h.mots.changer : c.octet);
      if (troisieme) troisieme.hidden = false;
    } }, c.icone && el('img', { src: this.base + c.icone.src, width: c.icone.width, height: c.icone.height, alt: '' }), c.lettre && el('span', { class: 'lettre' }, c.lettre), el('span', {}, c.texte)));
    const troisieme = j.revele && el('div', { class: 'troisieme', hidden: choisis.size === 0 }, el('p', {}, j.revele.intro),
      el('button', { type: 'button', class: `choix ${j.revele.ton}`, onclick: () => dire(j.revele.octet) }, el('span', {}, j.revele.texte)));
    return el('section', { class: `jeu ${j.genre}` }, el('h3', {}, j.question),
      j.pistes && el('ul', {}, j.pistes.map((t) => el('li', {}, t))),
      j.consigne && el('p', { class: 'consigne' }, j.consigne), j.note && el('p', { class: 'consigne' }, j.note),
      el('div', { class: 'liste-choix' }, boutons), bulle, troisieme);
  }
}
