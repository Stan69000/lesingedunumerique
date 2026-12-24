import { envoyer } from './exploratoire-client.mjs';
import { CLE_EXCLUSION } from './observatoire.mjs';
import { creerMesure } from './ondes-mesure.mjs';
import type { Piste } from './ondes';

/**
 * Lecteur commun aux chansons et aux podcasts : un seul élément audio par page,
 * rien de chargé avant un clic. Le site recharge le document à chaque lien : la
 * position est gardée le temps de l'onglet et la reprise est proposée, jamais
 * lancée toute seule.
 */

const CLE = 'ondes-lecture';
const CLE_MESURES = 'ondes-mesures';
const CLE_VOLUME = 'ondes-volume';
const DUREE_REPRISE_MS = 2 * 60 * 60 * 1000;
const ENDPOINT = import.meta.env.PUBLIC_LSDN_ONDES_STATS_ENDPOINT
  ?? (import.meta.env.DEV ? 'http://localhost:3000/api/public/lsdn/ondes-stats' : 'https://admin.stan-bouchet.fr/api/public/lsdn/ondes-stats');

type EtatMesure = { e: string[]; r: [number, number][]; f: boolean };
type Session = { piste: Piste; position: number; boucle: boolean; le: number };
type Mesure = ReturnType<typeof creerMesure>;

export function mesurer(t: string, s: string, e: string): void {
  let exclu = false;
  try { exclu = Boolean(localStorage.getItem(CLE_EXCLUSION)); } catch { /* stockage bloqué */ }
  const a = (window as unknown as { lsdnVisite?: () => string | null }).lsdnVisite?.() ?? undefined;
  envoyer(ENDPOINT, { t, s, e, a }, { exclu, hote: location.hostname, dev: import.meta.env.DEV });
}

export const temps = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const tempsLu = (s: number) => {
  const min = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return [min && `${min} minute${min > 1 ? 's' : ''}`, `${sec} seconde${sec > 1 ? 's' : ''}`].filter(Boolean).join(' ');
};
const cle = (p: Pick<Piste, 't' | 's' | 'v' | 'ed'>) => [p.t, p.s, p.v, p.ed].filter(Boolean).join(':');

/** Adresses acceptées pour le son, comme la CSP : le site, l'admin, et Le Signal Clair pour son seul point du jour. */
function sourceSure(src: string, t: Piste['t']): boolean {
  try {
    const u = new URL(src, location.href);
    if (t === 'actu') return u.origin === 'https://lesignalclair.fr';
    return u.origin === location.origin || u.origin === 'https://admin.stan-bouchet.fr' || (import.meta.env.DEV && u.hostname === 'localhost');
  } catch {
    return false;
  }
}

function lirePiste(brut: string | undefined): Piste | null {
  try {
    const p = JSON.parse(brut ?? '') as Piste;
    return p?.src && p.titre && sourceSure(p.src, p.t) && p.href.startsWith('/') && !p.href.startsWith('//') ? p : null;
  } catch {
    return null;
  }
}

export function demarrerLecteur(barre: HTMLElement): void {
  const $ = <T extends HTMLElement>(nom: string) => barre.querySelector<T>(`[data-l="${nom}"]`)!;
  const audio = $<HTMLAudioElement>('audio');
  const bouton = $<HTMLButtonElement>('lecture');
  const curseur = $<HTMLInputElement>('curseur');
  const volume = $<HTMLInputElement>('volume');
  const boucle = $<HTMLButtonElement>('boucle');
  const erreur = $('erreur');
  const annonce = $('annonce');

  let piste: Piste | null = null;
  let voulu = false;
  let enReprise = 0;
  let glisse = false;
  const mesures = new Map<string, Mesure>();
  let etats: Record<string, EtatMesure> = {};
  try { etats = JSON.parse(sessionStorage.getItem(CLE_MESURES) ?? '{}'); } catch { /* stockage bloqué */ }

  const mesure = (p: Pick<Piste, 't' | 's' | 'duree' | 'v' | 'ed'>): Mesure | null => {
    if (p.v) return null;
    const id = cle(p);
    let m = mesures.get(id);
    if (!m) {
      m = creerMesure(p.duree, (e: string) => mesurer(p.t, p.s, e), etats[id] ?? null);
      mesures.set(id, m);
    }
    return m;
  };
  const duree = () => (Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : piste?.duree ?? 0);
  const position = () => (enReprise || audio.currentTime);

  function garder() {
    try {
      for (const [id, m] of mesures) etats[id] = m.etat() as EtatMesure;
      if (mesures.size) sessionStorage.setItem(CLE_MESURES, JSON.stringify(etats));
      if (!piste) return sessionStorage.removeItem(CLE);
      const session: Session = { piste, position: position(), boucle: boucle.getAttribute('aria-pressed') === 'true', le: Date.now() };
      sessionStorage.setItem(CLE, JSON.stringify(session));
    } catch { /* stockage bloqué : pas de reprise proposée */ }
  }

  function dessiner() {
    if (!piste) return;
    const joue = voulu && !audio.paused;
    const pos = position();
    const total = duree();
    barre.classList.toggle('joue', joue);
    bouton.setAttribute('aria-label', joue ? 'Mettre en pause' : enReprise ? `Reprendre à ${tempsLu(enReprise)}` : 'Lire');
    curseur.max = String(Math.max(1, Math.round(total)));
    if (!glisse) curseur.value = String(Math.round(pos));
    curseur.style.setProperty('--part', `${total ? (pos / total) * 100 : 0}%`);
    curseur.setAttribute('aria-valuetext', `${tempsLu(pos)} sur ${tempsLu(total)}`);
    $('position').textContent = temps(pos);
    $('duree').textContent = temps(total);
    for (const b of document.querySelectorAll<HTMLButtonElement>('[data-ecouter]')) {
      const p = lirePiste(b.dataset.ecouter);
      const actif = joue && p !== null && cle(p) === cle(piste);
      b.classList.toggle('joue', actif);
      if (b.classList.contains('rond')) b.setAttribute('aria-label', `${actif ? 'Mettre en pause' : 'Écouter'} ${p?.titre ?? ''}`);
      const texte = b.querySelector('[data-libelle]');
      if (texte) texte.textContent = actif ? 'Mettre en pause' : b.dataset.texte ?? 'Écouter';
    }
    document.dispatchEvent(new CustomEvent('ondes:temps', { detail: { t: piste.t, s: piste.v ? '' : piste.s, position: pos, joue } }));
  }

  function montrer(p: Piste) {
    piste = p;
    $<HTMLImageElement>('image').src = p.image;
    const lien = $<HTMLAnchorElement>('titre');
    lien.textContent = p.titre;
    lien.href = p.href;
    $('sous').textContent = p.sous;
    barre.setAttribute('aria-label', `Lecteur audio : ${p.titre}`);
    barre.hidden = false;
    document.documentElement.classList.add('ondes-lecteur');
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: p.titre, artist: p.sous, album: p.t === 'actu' ? 'Le point du jour du Signal Clair' : 'Les Ondes d’Octet', artwork: [{ src: new URL(p.image, location.href).href, sizes: '640x640' }] });
    }
  }

  function echec() {
    voulu = false;
    erreur.hidden = false;
    annonce.textContent = `Lecture impossible de ${piste?.titre ?? 'ce titre'}. Vérifiez votre connexion, puis réessayez.`;
    dessiner();
  }

  async function lire() {
    if (!piste) return;
    voulu = true;
    erreur.hidden = true;
    for (const autre of document.querySelectorAll<HTMLMediaElement>('audio, video')) if (autre !== audio) autre.pause();
    document.dispatchEvent(new CustomEvent('ondes:lecture'));
    if (audio.dataset.src !== piste.src) {
      audio.dataset.src = piste.src;
      audio.src = piste.src;
    }
    if (enReprise) {
      const depart = enReprise;
      const placer = () => { audio.currentTime = depart; enReprise = 0; };
      if (audio.readyState > 0) placer();
      else audio.addEventListener('loadedmetadata', placer, { once: true });
    }
    try {
      await audio.play();
    } catch (e) {
      // AbortError : une autre piste ou une pause a pris la place, ce n'est pas une panne.
      if ((e as DOMException).name !== 'AbortError') echec();
    }
    dessiner();
  }

  function pause() {
    voulu = false;
    audio.pause();
    dessiner();
    garder();
  }
  const basculer = () => (voulu && !audio.paused ? pause() : void lire());

  function choisir(p: Piste) {
    if (piste && cle(p) === cle(piste)) return basculer();
    if (piste) garder();
    audio.pause();
    enReprise = 0;
    montrer(p);
    if (!p.v) mesurer(p.t, p.s, 'clic');
    annonce.textContent = `Lecture de ${p.titre}`;
    void lire();
  }

  function fermer() {
    garder();
    voulu = false;
    audio.pause();
    audio.removeAttribute('src');
    delete audio.dataset.src;
    audio.load();
    dessiner();
    const dernier = piste;
    piste = null;
    enReprise = 0;
    barre.hidden = true;
    document.documentElement.classList.remove('ondes-lecteur');
    try { sessionStorage.removeItem(CLE); } catch { /* stockage bloqué */ }
    // Le focus revient au bouton du titre, sinon il se perdrait avec la barre.
    const retour = [...document.querySelectorAll<HTMLButtonElement>('[data-ecouter]')].find((b) => {
      const p = lirePiste(b.dataset.ecouter);
      return p && dernier && cle(p) === cle(dernier) && b.offsetParent;
    });
    if (retour) retour.focus({ preventScroll: true });
    else {
      const main = document.getElementById('main-content');
      main?.setAttribute('tabindex', '-1');
      main?.focus({ preventScroll: true });
    }
  }

  function aller(vers: number) {
    if (!piste) return;
    const cible = Math.min(Math.max(0, vers), Math.max(0, duree() - 0.25));
    if (audio.readyState > 0) {
      audio.currentTime = cible;
      mesure(piste)?.deplacement(cible);
    } else enReprise = cible;
    dessiner();
  }

  document.addEventListener('click', (e) => {
    const b = (e.target as Element | null)?.closest<HTMLButtonElement>('[data-ecouter]');
    const p = b && lirePiste(b.dataset.ecouter);
    if (p) choisir(p);
  });
  // Un autre son de la page (point du jour, vidéo) met celui-ci en pause.
  document.addEventListener('play', (e) => { if (e.target !== audio && voulu) pause(); }, true);
  document.addEventListener('ondes:pause', () => { if (voulu) pause(); });

  // Les pages du podcast gardent le lecteur du navigateur : même mesure, mêmes règles.
  for (const natif of document.querySelectorAll<HTMLAudioElement>('audio[data-mesure]')) {
    const p = JSON.parse(natif.dataset.mesure!) as Pick<Piste, 't' | 's' | 'duree'>;
    let clic = false;
    natif.addEventListener('play', () => { if (!clic) mesurer(p.t, p.s, 'clic'); clic = true; });
    natif.addEventListener('playing', () => mesure(p)?.lecture(natif.currentTime));
    natif.addEventListener('seeking', () => mesure(p)?.deplacement(natif.currentTime));
    natif.addEventListener('timeupdate', () => { if (!natif.paused && !natif.seeking) mesure(p)?.avance(natif.currentTime); });
    natif.addEventListener('ended', () => mesure(p)?.fin());
    natif.addEventListener('error', () => mesurer(p.t, p.s, 'erreur'));
  }

  bouton.addEventListener('click', basculer);
  $('reessayer').addEventListener('click', () => {
    if (!piste) return;
    enReprise = position();
    delete audio.dataset.src;
    void lire();
    bouton.focus();
  });
  $('fermer').addEventListener('click', fermer);
  curseur.addEventListener('input', () => { glisse = true; $('position').textContent = temps(Number(curseur.value)); });
  curseur.addEventListener('change', () => { glisse = false; aller(Number(curseur.value)); });
  boucle.addEventListener('click', () => boucle.setAttribute('aria-pressed', String(boucle.getAttribute('aria-pressed') !== 'true')));

  // Sur iPhone et iPad, le volume appartient au système : le réglage y est sans effet, il reste masqué.
  audio.volume = 0.5;
  const reglable = audio.volume === 0.5 && !/iPhone|iPad|iPod/.test(navigator.userAgent) && !(navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let niveau = 1;
  try { niveau = Math.min(1, Math.max(0, Number(sessionStorage.getItem(CLE_VOLUME) ?? 1))); } catch { /* stockage bloqué */ }
  audio.volume = niveau;
  const teinter = () => volume.style.setProperty('--part', `${volume.value}%`);
  volume.value = String(Math.round(niveau * 100));
  teinter();
  $('bloc-volume').hidden = !reglable;
  volume.addEventListener('input', () => {
    audio.volume = Number(volume.value) / 100;
    teinter();
    try { sessionStorage.setItem(CLE_VOLUME, String(audio.volume)); } catch { /* stockage bloqué */ }
  });

  audio.addEventListener('playing', () => { if (piste) mesure(piste)?.lecture(audio.currentTime); dessiner(); });
  audio.addEventListener('pause', dessiner);
  audio.addEventListener('seeking', () => { if (piste) mesure(piste)?.deplacement(audio.currentTime); });
  audio.addEventListener('timeupdate', () => {
    if (piste && !audio.paused && !audio.seeking) mesure(piste)?.avance(audio.currentTime);
    dessiner();
  });
  audio.addEventListener('ended', () => {
    if (!piste) return;
    mesure(piste)?.fin();
    if (boucle.getAttribute('aria-pressed') === 'true') {
      audio.currentTime = 0;
      void lire();
    } else {
      voulu = false;
      dessiner();
    }
  });
  audio.addEventListener('error', () => {
    if (!piste || !audio.dataset.src) return;
    if (!piste.v) mesurer(piste.t, piste.s, 'erreur');
    echec();
  });
  window.addEventListener('pagehide', garder);

  if ('mediaSession' in navigator) {
    const actions: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => void lire()], ['pause', pause],
      ['seekbackward', () => aller(position() - 10)], ['seekforward', () => aller(position() + 10)],
      ['seekto', (d) => aller(d.seekTime ?? 0)],
    ];
    for (const [nom, action] of actions) try { navigator.mediaSession.setActionHandler(nom, action); } catch { /* action non gérée */ }
  }

  try {
    const s = JSON.parse(sessionStorage.getItem(CLE) ?? 'null') as Session | null;
    const p = s && Date.now() - s.le < DUREE_REPRISE_MS ? lirePiste(JSON.stringify(s.piste)) : null;
    if (s && p) {
      boucle.setAttribute('aria-pressed', String(Boolean(s.boucle)));
      const fini = s.position >= p.duree - 1;
      montrer(p);
      enReprise = fini ? 0 : Math.max(0, s.position);
      dessiner();
    }
  } catch { /* session illisible : rien à reprendre */ }
}
